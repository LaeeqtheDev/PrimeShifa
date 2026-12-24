"use node";
import { v } from 'convex/values';
import { sendNotification, setVapidDetails } from 'web-push';
import { internal } from './_generated/api';
import { internalAction, type ActionCtx } from './_generated/server';
import { formatDateLabel } from './shared';

/**
 * Sends a phone/desktop notification to every device that installed the admin app.
 * Needs VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY and VAPID_SUBJECT (see README). Never blocks a booking.
 */
async function pushAll(ctx: ActionCtx, payload: string): Promise<void> {
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return;
  setVapidDetails(process.env.VAPID_SUBJECT ?? 'mailto:admin@example.com', pub, priv);
  const subs: { endpoint: string; p256dh: string; auth: string }[] = await ctx.runQuery(internal.pushData.listSubs, {});
  await Promise.all(
    subs.map(async (s: { endpoint: string; p256dh: string; auth: string }) => {
      try {
        await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) await ctx.runMutation(internal.pushData.removeSub, { endpoint: s.endpoint });
      }
    }),
  );
}

/** "Remind me" for one visit. Skips quietly if the booking was cancelled or the reminder was changed or removed since. */
export const notifyReminder = internalAction({
  args: { bookingId: v.id('bookings'), remindAt: v.number() },
  handler: async (ctx, { bookingId, remindAt }): Promise<void> => {
    const b = await ctx.runQuery(internal.bookings.getInternal, { id: bookingId });
    if (!b || b.status !== 'confirmed' || b.remindAt !== remindAt || b.remindedAt) return;
    await pushAll(
      ctx,
      JSON.stringify({
        title: `Reminder: visit at ${b.time}`,
        body: `${b.name}, ${b.service}${b.address ? `, ${b.address}` : ''}`,
        tag: 'remind-' + String(bookingId),
        url: '/admin',
      }),
    );
    await ctx.runMutation(internal.bookings.markReminded, { id: bookingId, remindAt });
  },
});

/** Tells the clinic's phone when a patient cancels. */
export const notifyCancel = internalAction({
  args: { bookingId: v.id('bookings') },
  handler: async (ctx, { bookingId }): Promise<void> => {
    const b = await ctx.runQuery(internal.bookings.getInternal, { id: bookingId });
    if (!b) return;
    await pushAll(
      ctx,
      JSON.stringify({
        title: 'Cancelled by patient: ' + b.name,
        body: `${b.service}, ${formatDateLabel(b.date)} at ${b.time}. The slot is free again.`,
        tag: 'cancel-' + String(bookingId),
        url: '/admin',
      }),
    );
  },
});

/** Tells the clinic that a request was released because nobody confirmed it in time. */
export const notifyExpired = internalAction({
  args: { bookingId: v.id('bookings') },
  handler: async (ctx, { bookingId }): Promise<void> => {
    const b = await ctx.runQuery(internal.bookings.getInternal, { id: bookingId });
    if (!b) return;
    await pushAll(
      ctx,
      JSON.stringify({
        title: 'Request released: ' + b.name,
        body: `${b.service}, ${formatDateLabel(b.date)} at ${b.time} was not confirmed in time, so the slot is free again.`,
        tag: 'expired-' + String(bookingId),
        url: '/admin',
      }),
    );
  },
});

export const notifyNewBooking = internalAction({
  args: { bookingId: v.id('bookings') },
  handler: async (ctx, { bookingId }): Promise<void> => {
    const pub = process.env.VAPID_PUBLIC_KEY;
    const priv = process.env.VAPID_PRIVATE_KEY;
    if (!pub || !priv) return;
    setVapidDetails(process.env.VAPID_SUBJECT ?? 'mailto:admin@example.com', pub, priv);

    const b = await ctx.runQuery(internal.bookings.getInternal, { id: bookingId });
    if (!b || b.status !== 'confirmed') return;
    const subs: { endpoint: string; p256dh: string; auth: string }[] = await ctx.runQuery(internal.pushData.listSubs, {});
    const payload = JSON.stringify({
      title: 'New booking: ' + b.name,
      body: `${b.service}, ${formatDateLabel(b.date)} at ${b.time}`,
      tag: String(bookingId),
      url: '/admin',
    });

    await Promise.all(
      subs.map(async (s: { endpoint: string; p256dh: string; auth: string }) => {
        try {
          await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) await ctx.runMutation(internal.pushData.removeSub, { endpoint: s.endpoint });
        }
      }),
    );
  },
});

/** Staff news for the admin phone: someone asked to join, or finished sending documents. */
export const notifyStaff = internalAction({
  args: { title: v.string(), body: v.string(), tag: v.string() },
  handler: async (ctx, { title, body, tag }): Promise<void> => {
    await pushAll(ctx, JSON.stringify({ title, body, tag, url: '/admin?tab=staff' }));
  },
});
