import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

const messageStatus = v.union(
  v.literal('pending'),
  v.literal('sent'),
  v.literal('failed'),
  v.literal('skipped'),
);

export default defineSchema({
  bookings: defineTable({
    name: v.string(),
    /** digits only, with country code, e.g. 923454071872 */
    phone: v.string(),
    email: v.optional(v.string()),
    service: v.string(),
    /** YYYY-MM-DD in clinic time */
    date: v.string(),
    /** e.g. "3:00 PM" */
    time: v.string(),
    /** where the home visit happens */
    address: v.optional(v.string()),
    /** optional map pin the patient shared with "use my location" */
    lat: v.optional(v.number()),
    lng: v.optional(v.number()),
    notes: v.optional(v.string()),
    /** when the patient ticked the privacy/consent box */
    consentAt: v.optional(v.number()),
    status: v.union(v.literal('confirmed'), v.literal('cancelled')),
    patientMessage: messageStatus,
    clinicMessage: messageStatus,
    messageError: v.optional(v.string()),
    /** short code the patient uses to cancel, e.g. K7M2QX */
    ref: v.optional(v.string()),
    cancelledBy: v.optional(v.union(v.literal('patient'), v.literal('clinic'), v.literal('expired'))),
    cancelledAt: v.optional(v.number()),
    /** when the clinic opened WhatsApp to tell the patient about a clinic cancellation */
    cancelNoticeSentAt: v.optional(v.number()),
    /** when the clinic contacted the patient on this number; until then the booking only holds its slot until holdUntil */
    verifiedAt: v.optional(v.number()),
    /** when an unconfirmed request releases its slot (absent on older bookings, which never expire) */
    holdUntil: v.optional(v.number()),
    /** when the clinic pressed "Confirm on WhatsApp" to message the patient */
    confirmSentAt: v.optional(v.number()),
    /** when the admin phone should remind the clinic about this visit, and when that reminder went out */
    remindAt: v.optional(v.number()),
    remindedAt: v.optional(v.number()),
  })
    .index('by_slot', ['date', 'time'])
    .index('by_phone', ['phone'])
    .index('by_ref', ['ref']),

  /** Admin login: at most one row. Password is stored as a salted scrypt hash, never in plain text. */
  adminAuth: defineTable({ salt: v.string(), hash: v.string(), updatedAt: v.number() }),
  adminSessions: defineTable({ token: v.string(), expires: v.number() }).index('by_token', ['token']),
  /** Failed-login counter and lockout (single row). */
  /** Wrong booking-code attempts per phone number on the cancel page. */
  cancelFails: defineTable({ phone: v.string(), fails: v.number(), lockedUntil: v.number(), lastFailAt: v.optional(v.number()) }).index('by_phone', ['phone']),
  adminLock: defineTable({ fails: v.number(), lockedUntil: v.number() }),

  /** Clinic settings (single row): how long before every visit to send a reminder, 0 = off. */
  adminSettings: defineTable({ defaultRemindMinutes: v.number() }),

  /** Phones/browsers that installed the admin app and allowed notifications. */
  pushSubs: defineTable({
    endpoint: v.string(),
    p256dh: v.string(),
    auth: v.string(),
  }).index('by_endpoint', ['endpoint']),
});
