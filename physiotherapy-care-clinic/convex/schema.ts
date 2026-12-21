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
    notes: v.optional(v.string()),
    /** when the patient ticked the privacy/consent box */
    consentAt: v.optional(v.number()),
    status: v.union(v.literal('confirmed'), v.literal('cancelled')),
    patientMessage: messageStatus,
    clinicMessage: messageStatus,
    messageError: v.optional(v.string()),
  })
    .index('by_slot', ['date', 'time'])
    .index('by_phone', ['phone']),
});
