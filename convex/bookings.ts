import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import { internalMutation, internalQuery, mutation, query, type QueryCtx } from './_generated/server';
import { requireSession } from './adminSession';
import {
  MAX_UPCOMING_PER_PHONE,
  REMIND_BEFORE_MINUTES,
  SERVICE_NAMES,
  SLOT_CAPACITY,
  checkBookable,
  clinicNow,
  isValidDate,
  normalizePhone,
  slotMinutes,
  visitStartMs,
} from './shared';

function fail(code: string, message: string, field?: string): never {
  throw new ConvexError({ code, message, field });
}

/** The clinic's "remind me before every visit" setting, in minutes (0 = off). */
async function defaultRemindMinutes(ctx: QueryCtx): Promise<number> {
  const row = await ctx.db.query('adminSettings').first();
  return row?.defaultRemindMinutes ?? 0;
}

const REF_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L: easy to read out over the phone
function makeRef() {
  let r = '';
  for (let i = 0; i < 6; i++) r += REF_CHARS[Math.floor(Math.random() * REF_CHARS.length)];
  return r;
}

/** Times already full on a given day. Public and live: the website updates the moment a slot is taken. */
export const takenSlots = query({
  args: { date: v.string() },
  handler: async (ctx, { date }) => {
    if (!isValidDate(date)) return [];
    const rows = await ctx.db
      .query('bookings')
      .withIndex('by_slot', (q) => q.eq('date', date))
      .collect();
    const counts = new Map<string, number>();
    for (const r of rows) {
      if (r.status === 'confirmed') counts.set(r.time, (counts.get(r.time) ?? 0) + 1);
    }
    return [...counts].filter(([, n]) => n >= SLOT_CAPACITY).map(([time]) => time);
  },
});

/**
 * Creates a booking. Convex runs a mutation as one transaction, so two people clicking
 * the same slot at the same moment cannot both succeed: the second one gets SLOT_TAKEN.
 */
export const create = mutation({
  args: {
    name: v.string(),
    phone: v.string(),
    email: v.optional(v.string()),
    service: v.string(),
    date: v.string(),
    time: v.string(),
    address: v.string(),
    lat: v.optional(v.number()),
    lng: v.optional(v.number()),
    notes: v.optional(v.string()),
    consent: v.boolean(),
    /** bot traps: a hidden field real people never fill, and how long the form was open */
    website: v.optional(v.string()),
    fillMs: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    if (args.website) fail('BOT', 'Something went wrong. Please try again.');
    if (args.fillMs === undefined || args.fillMs < 3000) {
      fail('BOT', 'That was very quick. Please check your details and press the button again.');
    }

    const name = args.name.trim().replace(/\s+/g, ' ');
    if (name.length < 2 || name.length > 80) fail('INVALID', 'Please enter your name.', 'name');

    const phone = normalizePhone(args.phone);
    if (!phone) fail('INVALID', 'Please enter a valid phone number.', 'phone');

    const email = args.email?.trim() || undefined;
    if (email && (email.length > 120 || !/^\S+@\S+\.\S+$/.test(email))) {
      fail('INVALID', 'Please enter a valid email.', 'email');
    }

    if (!(SERVICE_NAMES as readonly string[]).includes(args.service)) {
      fail('INVALID', 'Please choose a service.', 'service');
    }

    const address = args.address.trim().replace(/\s+/g, ' ');
    if (address.length < 8 || address.length > 250) {
      fail('INVALID', 'Please enter the full address for the visit.', 'address');
    }

    if (args.consent !== true) {
      fail('INVALID', 'Please agree to the Privacy Policy to continue.', 'consent');
    }

    const notes = args.notes?.trim().slice(0, 500) || undefined;

    const bookable = checkBookable(args.date, args.time);
    if (!bookable.ok) {
      const messages = {
        INVALID: 'That time is not available. Please pick another.',
        CLOSED: 'We are not available that day. Please pick another.',
        PAST: 'That time has already passed or is too soon. Please pick a later slot.',
        TOO_FAR: 'Please pick a date within the next two months.',
      } as const;
      fail(bookable.reason, messages[bookable.reason], bookable.reason === 'INVALID' ? 'time' : 'date');
    }

    const sameDay = await ctx.db
      .query('bookings')
      .withIndex('by_slot', (q) => q.eq('date', args.date))
      .collect();
    const sameSlot = sameDay.filter((b) => b.time === args.time && b.status === 'confirmed');
    if (sameSlot.length >= SLOT_CAPACITY) {
      fail('SLOT_TAKEN', 'Sorry, that time was just booked. Please pick another.', 'time');
    }

    const today = clinicNow().date;
    const mine = await ctx.db
      .query('bookings')
      .withIndex('by_phone', (q) => q.eq('phone', phone))
      .collect();
    if (mine.filter((b) => b.status === 'confirmed' && b.date >= today).length >= MAX_UPCOMING_PER_PHONE) {
      fail(
        'LIMIT',
        'You already have several upcoming appointments. Please message us on WhatsApp to change them.',
      );
    }

    // flood control: a burst of bookings is almost never real patients (the per-phone cap is above)
    const recent = await ctx.db.query('bookings').order('desc').take(20);
    const burst = recent.filter((b) => b._creationTime > Date.now() - 10 * 60_000);
    if (burst.length >= 6) {
      fail('LIMIT', 'We are getting a lot of requests right now. Please try again in a few minutes or message us on WhatsApp.');
    }

    let ref = makeRef();
    for (let i = 0; i < 5; i++) {
      const clash = await ctx.db.query('bookings').withIndex('by_ref', (q) => q.eq('ref', ref)).first();
      if (!clash) break;
      ref = makeRef();
    }

    // keep the pin only if it is a real position inside Pakistan; otherwise ignore it
    const pin =
      typeof args.lat === 'number' && typeof args.lng === 'number' &&
      args.lat >= 23 && args.lat <= 37.5 && args.lng >= 60 && args.lng <= 77.5
        ? { lat: Math.round(args.lat * 1e6) / 1e6, lng: Math.round(args.lng * 1e6) / 1e6 }
        : undefined;

    const remindMin = await defaultRemindMinutes(ctx);
    const remindWhen = remindMin > 0 ? visitStartMs(args.date, args.time) - remindMin * 60_000 : 0;
    const remindAt = remindWhen > Date.now() + 30_000 ? remindWhen : undefined;

    const id = await ctx.db.insert('bookings', {
      ref,
      name,
      phone,
      email,
      service: args.service,
      date: args.date,
      time: args.time,
      address,
      ...(pin ? { lat: pin.lat, lng: pin.lng } : {}),
      notes,
      consentAt: Date.now(),
      status: 'confirmed',
      patientMessage: 'pending',
      clinicMessage: 'pending',
      ...(remindAt ? { remindAt } : {}),
    });

    if (remindAt) await ctx.scheduler.runAt(remindAt, internal.push.notifyReminder, { bookingId: id, remindAt });
    await ctx.scheduler.runAfter(0, internal.notify.sendConfirmations, { bookingId: id });
    await ctx.scheduler.runAfter(0, internal.push.notifyNewBooking, { bookingId: id });
    return { id, ref };
  },
});

/** What the success screen needs. Returns no personal details; the booking id is the secret. */
export const get = query({
  args: { id: v.id('bookings') },
  handler: async (ctx, { id }) => {
    const b = await ctx.db.get(id);
    if (!b) return null;
    return {
      service: b.service,
      date: b.date,
      time: b.time,
      status: b.status,
      ref: b.ref,
      patientMessage: b.patientMessage,
    };
  },
});

/** Run from the Convex dashboard (Functions > bookings:cancel) to free a slot. */
export const cancel = internalMutation({
  args: { id: v.id('bookings') },
  handler: async (ctx, { id }) => {
    await ctx.db.patch(id, { status: 'cancelled' });
  },
});

export const getInternal = internalQuery({
  args: { id: v.id('bookings') },
  handler: async (ctx, { id }) => ctx.db.get(id),
});

const messageStatus = v.union(v.literal('sent'), v.literal('failed'), v.literal('skipped'));

export const setNotifyResult = internalMutation({
  args: {
    id: v.id('bookings'),
    patientMessage: messageStatus,
    clinicMessage: messageStatus,
    messageError: v.optional(v.string()),
  },
  handler: async (ctx, { id, ...patch }) => {
    await ctx.db.patch(id, patch);
  },
});

/* ---- patient cancel: needs the booking code AND the phone number used to book ---- */
const CANCEL_MAX_FAILS = 5;
const CANCEL_LOCK_MS = 15 * 60_000;

type CancelResult =
  | { ok: true; already: boolean; service: string; date: string; time: string }
  | { ok: false; code: 'NOT_FOUND' | 'LOCKED' | 'TOO_LATE'; message: string };

/**
 * Returns a result instead of throwing for wrong guesses: a thrown error would roll back the
 * database, and the failed-attempt counter has to be saved.
 */
export const cancelByPatient = mutation({
  args: { ref: v.string(), phone: v.string() },
  handler: async (ctx, { ref, phone }): Promise<CancelResult> => {
    const code = ref.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const num = normalizePhone(phone);
    const notFound: CancelResult = {
      ok: false,
      code: 'NOT_FOUND',
      message: 'We could not find a booking with that code and phone number. Please check both.',
    };
    if (!num || code.length !== 6) return notFound;

    const lock = await ctx.db.query('cancelFails').withIndex('by_phone', (q) => q.eq('phone', num)).first();
    if (lock && lock.lockedUntil > Date.now()) {
      return {
        ok: false,
        code: 'LOCKED',
        message: `Too many wrong tries. Please wait ${Math.ceil((lock.lockedUntil - Date.now()) / 60000)} minutes, or call or message us.`,
      };
    }

    const b = await ctx.db.query('bookings').withIndex('by_ref', (q) => q.eq('ref', code)).first();
    // same answer for "no such code" and "wrong phone", so codes can't be guessed
    if (!b || b.phone !== num) {
      const fails = (lock?.fails ?? 0) + 1;
      const patch = fails >= CANCEL_MAX_FAILS ? { fails: 0, lockedUntil: Date.now() + CANCEL_LOCK_MS } : { fails, lockedUntil: 0 };
      if (lock) await ctx.db.patch(lock._id, patch);
      else await ctx.db.insert('cancelFails', { phone: num, ...patch });
      return notFound;
    }
    if (lock) await ctx.db.patch(lock._id, { fails: 0, lockedUntil: 0 });

    if (b.status === 'cancelled') return { ok: true, already: true, service: b.service, date: b.date, time: b.time };
    const now = clinicNow();
    const minutesUntil =
      (Date.parse(`${b.date}T00:00:00Z`) - Date.parse(`${now.date}T00:00:00Z`)) / 60000 + slotMinutes(b.time) - now.minutes;
    if (minutesUntil < 60) {
      return {
        ok: false,
        code: 'TOO_LATE',
        message: 'This visit is less than an hour away, so it cannot be cancelled online. Please call or message us.',
      };
    }
    await ctx.db.patch(b._id, { status: 'cancelled', cancelledBy: 'patient', cancelledAt: Date.now() });
    await ctx.scheduler.runAfter(0, internal.push.notifyCancel, { bookingId: b._id });
    return { ok: true, already: false, service: b.service, date: b.date, time: b.time };
  },
});

/* ---- clinic admin: needs a signed-in session (see adminAuth.ts) ---- */
export const adminList = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireSession(ctx, token);
    const rows = await ctx.db.query('bookings').order('desc').take(300);
    return rows.map((b) => ({
      id: b._id,
      ref: b.ref,
      name: b.name,
      phone: b.phone,
      email: b.email,
      service: b.service,
      date: b.date,
      time: b.time,
      address: b.address,
      lat: b.lat,
      lng: b.lng,
      notes: b.notes,
      status: b.status,
      cancelledBy: b.cancelledBy,
      confirmSentAt: b.confirmSentAt,
      remindAt: b.remindAt,
      remindedAt: b.remindedAt,
      created: b._creationTime,
    }));
  },
});

export const adminCancel = mutation({
  args: { token: v.string(), id: v.id('bookings') },
  handler: async (ctx, { token, id }) => {
    await requireSession(ctx, token);
    const b = await ctx.db.get(id);
    if (!b || b.status === 'cancelled') return; // already cancelled (for example by the patient): keep who cancelled it
    await ctx.db.patch(id, { status: 'cancelled', cancelledBy: 'clinic', cancelledAt: Date.now() });
  },
});

/** The clinic pressed "Confirm on WhatsApp": remember it, so the card shows the patient was messaged. */
export const adminMarkConfirmed = mutation({
  args: { token: v.string(), id: v.id('bookings') },
  handler: async (ctx, { token, id }) => {
    await requireSession(ctx, token);
    const b = await ctx.db.get(id);
    if (!b) fail('NOT_FOUND', 'Booking not found.');
    await ctx.db.patch(id, { confirmSentAt: Date.now() });
  },
});

/**
 * Sets, changes or removes the reminder for one visit. Give either minutesBefore (for example 60)
 * or at (an exact time in ms); give neither to remove it.
 */
export const adminSetReminder = mutation({
  args: { token: v.string(), id: v.id('bookings'), minutesBefore: v.optional(v.number()), at: v.optional(v.number()) },
  handler: async (ctx, { token, id, minutesBefore, at }) => {
    await requireSession(ctx, token);
    const b = await ctx.db.get(id);
    if (!b || b.status !== 'confirmed') fail('INVALID', 'Only confirmed visits can have a reminder.');
    if (minutesBefore === undefined && at === undefined) {
      await ctx.db.patch(id, { remindAt: undefined, remindedAt: undefined });
      return null;
    }
    const start = visitStartMs(b.date, b.time);
    const when = at ?? start - (minutesBefore as number) * 60_000;
    if (!Number.isFinite(when) || when <= Date.now() + 30_000) fail('INVALID', 'That reminder time has already passed. Pick a later time.');
    if (when > start) fail('INVALID', 'Pick a time before the visit starts.');
    await ctx.db.patch(id, { remindAt: when, remindedAt: undefined });
    await ctx.scheduler.runAt(when, internal.push.notifyReminder, { bookingId: id, remindAt: when });
    return { remindAt: when };
  },
});

export const adminGetSettings = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireSession(ctx, token);
    return { defaultRemindMinutes: await defaultRemindMinutes(ctx) };
  },
});

/** "Remind me before every visit": saves the setting and applies it to upcoming visits that have no reminder yet. */
export const adminSetDefaultReminder = mutation({
  args: { token: v.string(), minutes: v.number() },
  handler: async (ctx, { token, minutes }) => {
    await requireSession(ctx, token);
    if (minutes !== 0 && !(REMIND_BEFORE_MINUTES as readonly number[]).includes(minutes)) {
      fail('INVALID', 'Please pick one of the listed times.');
    }
    const row = await ctx.db.query('adminSettings').first();
    if (row) await ctx.db.patch(row._id, { defaultRemindMinutes: minutes });
    else await ctx.db.insert('adminSettings', { defaultRemindMinutes: minutes });

    let applied = 0;
    if (minutes > 0) {
      const rows = await ctx.db.query('bookings').order('desc').take(300);
      for (const b of rows) {
        if (b.status !== 'confirmed' || b.remindAt || b.remindedAt) continue;
        const when = visitStartMs(b.date, b.time) - minutes * 60_000;
        if (when <= Date.now() + 30_000) continue;
        await ctx.db.patch(b._id, { remindAt: when });
        await ctx.scheduler.runAt(when, internal.push.notifyReminder, { bookingId: b._id, remindAt: when });
        applied++;
      }
    }
    return { applied };
  },
});

/** Called by the reminder job once the phone has been notified. */
export const markReminded = internalMutation({
  args: { id: v.id('bookings'), remindAt: v.number() },
  handler: async (ctx, { id, remindAt }) => {
    const b = await ctx.db.get(id);
    if (b && b.remindAt === remindAt) await ctx.db.patch(id, { remindedAt: Date.now() });
  },
});
