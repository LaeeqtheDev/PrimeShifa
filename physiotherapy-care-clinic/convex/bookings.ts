import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import { internalMutation, internalQuery, mutation, query } from './_generated/server';
import {
  MAX_UPCOMING_PER_PHONE,
  SERVICE_NAMES,
  SLOT_CAPACITY,
  checkBookable,
  clinicNow,
  isValidDate,
  normalizePhone,
} from './shared';

function fail(code: string, message: string, field?: string): never {
  throw new ConvexError({ code, message, field });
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
    notes: v.optional(v.string()),
    consent: v.boolean(),
  },
  handler: async (ctx, args) => {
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

    const id = await ctx.db.insert('bookings', {
      name,
      phone,
      email,
      service: args.service,
      date: args.date,
      time: args.time,
      address,
      notes,
      consentAt: Date.now(),
      status: 'confirmed',
      patientMessage: 'pending',
      clinicMessage: 'pending',
    });

    await ctx.scheduler.runAfter(0, internal.notify.sendConfirmations, { bookingId: id });
    return { id };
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
