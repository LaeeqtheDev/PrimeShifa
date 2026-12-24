import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import { internalMutation, internalQuery, mutation, query, type QueryCtx } from './_generated/server';
import { requireSession } from './adminSession';
import { staffReadiness } from './staffAccess';
import {
  GLOBAL_BURST_LIMIT,
  MAX_CREATED_PER_PHONE_PER_HOUR,
  MAX_UNCONFIRMED_PER_PHONE,
  MAX_UPCOMING_PER_PHONE,
  REMIND_BEFORE_MINUTES,
  SLOT_CAPACITY,
  checkBookable,
  clinicNow,
  holdUntilMs,
  isKnownService,
  isLive,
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
    const now = Date.now();
    for (const r of rows) {
      if (isLive(r, now)) counts.set(r.time, (counts.get(r.time) ?? 0) + 1);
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

    if (!isKnownService(args.service)) {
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
    const now = Date.now();
    const sameSlot = sameDay.filter((b) => b.time === args.time && isLive(b, now));
    if (sameSlot.length >= SLOT_CAPACITY) {
      fail('SLOT_TAKEN', 'Sorry, that time was just booked. Please pick another.', 'time');
    }

    const today = clinicNow().date;
    const mine = await ctx.db
      .query('bookings')
      .withIndex('by_phone', (q) => q.eq('phone', phone))
      .collect();
    const upcoming = mine.filter((b) => isLive(b, now) && b.date >= today);
    if (upcoming.length >= MAX_UPCOMING_PER_PHONE) {
      fail(
        'LIMIT',
        'You already have several upcoming appointments. Please message us on WhatsApp to change them.',
      );
    }
    // limits are per phone number, so one person spamming can never stop other patients from booking
    if (upcoming.filter((b) => !b.verifiedAt && b.holdUntil).length >= MAX_UNCONFIRMED_PER_PHONE) {
      fail('LIMIT', 'You already have requests waiting for our confirmation. Please wait for our WhatsApp message first.');
    }
    if (mine.filter((b) => b._creationTime > now - 3_600_000).length >= MAX_CREATED_PER_PHONE_PER_HOUR) {
      fail('LIMIT', 'Too many requests from this number. Please try again later or message us on WhatsApp.');
    }
    // only a sanity ceiling for the whole site, far above what real patients ever send
    const recent = await ctx.db.query('bookings').order('desc').take(GLOBAL_BURST_LIMIT + 1);
    if (recent.filter((b) => b._creationTime > now - 10 * 60_000).length >= GLOBAL_BURST_LIMIT) {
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

    const holdUntil = holdUntilMs(now, args.date, args.time);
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
      consentAt: now,
      status: 'confirmed',
      holdUntil,
      patientMessage: 'pending',
      clinicMessage: 'pending',
      ...(remindAt ? { remindAt } : {}),
    });

    if (remindAt) await ctx.scheduler.runAt(remindAt, internal.push.notifyReminder, { bookingId: id, remindAt });
    await ctx.scheduler.runAt(holdUntil, internal.bookings.expireHold, { id });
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
      /** true until the clinic has contacted the patient; the slot is only held until holdUntil */
      awaitingConfirmation: b.status === 'confirmed' && !b.verifiedAt && !!b.holdUntil,
      holdUntil: b.holdUntil,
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

/** Scheduled at creation: frees the slot if the clinic never contacted the patient on that number. */
export const expireHold = internalMutation({
  args: { id: v.id('bookings') },
  handler: async (ctx, { id }) => {
    const b = await ctx.db.get(id);
    if (!b || b.status !== 'confirmed' || b.verifiedAt || !b.holdUntil || b.holdUntil > Date.now() + 1000) return;
    await ctx.db.patch(id, { status: 'cancelled', cancelledBy: 'expired', cancelledAt: Date.now() });
    await ctx.scheduler.runAfter(0, internal.push.notifyExpired, { bookingId: id });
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
// A wrong code costs a guess at one of ~1 billion codes, so 10 tries then a short pause is plenty against
// guessing, and a stranger typing someone's number can only delay them by two minutes, never lock them out.
const CANCEL_MAX_FAILS = 10;
const CANCEL_LOCK_MS = 2 * 60_000;
/** Wrong tries older than this no longer count. */
const CANCEL_FAIL_WINDOW_MS = 10 * 60_000;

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
        message: `Too many wrong tries. Please wait ${Math.ceil((lock.lockedUntil - Date.now()) / 60000)} minute(s), or call or message us.`,
      };
    }

    const b = await ctx.db.query('bookings').withIndex('by_ref', (q) => q.eq('ref', code)).first();
    // same answer for "no such code" and "wrong phone", so codes can't be guessed
    if (!b || b.phone !== num) {
      const nowMs = Date.now();
      const recentFails = lock && nowMs - (lock.lastFailAt ?? 0) < CANCEL_FAIL_WINDOW_MS ? lock.fails : 0;
      const fails = recentFails + 1;
      const patch =
        fails >= CANCEL_MAX_FAILS
          ? { fails: 0, lockedUntil: nowMs + CANCEL_LOCK_MS, lastFailAt: nowMs }
          : { fails, lockedUntil: 0, lastFailAt: nowMs };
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
    const people = new Map<string, { name: string; phone: string }>();
    for (const b of rows) {
      if (!b.staffId || people.has(b.staffId)) continue;
      const s = await ctx.db.get(b.staffId);
      if (s) people.set(b.staffId, { name: s.name, phone: s.phone });
    }
    return rows.map((b) => ({
      id: b._id,
      staffId: b.staffId && people.has(b.staffId) ? b.staffId : undefined,
      staffName: b.staffId ? people.get(b.staffId)?.name : undefined,
      staffPhone: b.staffId ? people.get(b.staffId)?.phone : undefined,
      staffToldAt: b.staffToldAt,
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
      cancelNoticeSentAt: b.cancelNoticeSentAt,
      verifiedAt: b.verifiedAt,
      holdUntil: b.holdUntil,
      remindAt: b.remindAt,
      remindedAt: b.remindedAt,
      created: b._creationTime,
    }));
  },
});

export const adminCancel = mutation({
  args: { token: v.string(), id: v.id('bookings'), notified: v.optional(v.boolean()) },
  handler: async (ctx, { token, id, notified }) => {
    await requireSession(ctx, token);
    const b = await ctx.db.get(id);
    if (!b || b.status === 'cancelled') return; // already cancelled (for example by the patient): keep who cancelled it
    const now = Date.now();
    // `notified`: the admin screen opens WhatsApp with the cancel message right after this call
    await ctx.db.patch(id, { status: 'cancelled', cancelledBy: 'clinic', cancelledAt: now, ...(notified ? { cancelNoticeSentAt: now } : {}) });
  },
});

/** The clinic pressed "Tell patient" on a cancelled booking: remember it, so the button stops asking again. */
export const adminMarkCancelNotified = mutation({
  args: { token: v.string(), id: v.id('bookings') },
  handler: async (ctx, { token, id }) => {
    await requireSession(ctx, token);
    const b = await ctx.db.get(id);
    if (!b) fail('NOT_FOUND', 'Booking not found.');
    await ctx.db.patch(id, { cancelNoticeSentAt: Date.now() });
  },
});

/** The clinic pressed "Confirm on WhatsApp": remember it, so the card shows the patient was messaged. */
export const adminMarkConfirmed = mutation({
  args: { token: v.string(), id: v.id('bookings') },
  handler: async (ctx, { token, id }) => {
    await requireSession(ctx, token);
    const b = await ctx.db.get(id);
    if (!b) fail('NOT_FOUND', 'Booking not found.');
    const now = Date.now();
    // contacting the patient on the booked number is the phone check: from here the slot is held for good
    await ctx.db.patch(id, {
      confirmSentAt: now,
      ...(b.status === 'confirmed' && !b.verifiedAt ? { verifiedAt: now } : {}),
    });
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

/**
 * Gives a visit to a member of staff (or takes it back with staffId left out).
 * Refuses anyone whose documents are not all approved and in date: this is the rule that
 * nobody starts work before their papers are checked, so it lives on the server.
 */
export const adminAssignStaff = mutation({
  args: { token: v.string(), id: v.id('bookings'), staffId: v.optional(v.id('staff')) },
  handler: async (ctx, { token, id, staffId }) => {
    await requireSession(ctx, token);
    const b = await ctx.db.get(id);
    if (!b || b.status !== 'confirmed') fail('INVALID', 'Only an active visit can be given to someone.');
    if (!staffId) {
      await ctx.db.patch(id, { staffId: undefined, staffToldAt: undefined });
      return;
    }
    const s = await ctx.db.get(staffId);
    if (!s) fail('NOT_FOUND', 'That person is no longer on your staff list.');
    const { canWork } = await staffReadiness(ctx, s);
    if (!canWork) fail('NOT_CLEARED', `${s.name} is not cleared for work yet. Approve their documents first.`);
    if (b.staffId !== staffId) await ctx.db.patch(id, { staffId, staffToldAt: undefined });
  },
});

/** The clinic opened WhatsApp to send the visit details to the assigned person. */
export const adminMarkStaffTold = mutation({
  args: { token: v.string(), id: v.id('bookings') },
  handler: async (ctx, { token, id }) => {
    await requireSession(ctx, token);
    const b = await ctx.db.get(id);
    if (b?.staffId) await ctx.db.patch(id, { staffToldAt: Date.now() });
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
