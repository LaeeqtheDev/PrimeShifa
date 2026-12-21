import { v } from 'convex/values';
import { internalMutation, internalQuery, mutation } from './_generated/server';
import { requireSession } from './adminSession';

export const savePush = mutation({
  args: { token: v.string(), endpoint: v.string(), p256dh: v.string(), auth: v.string() },
  handler: async (ctx, { token, endpoint, p256dh, auth }) => {
    await requireSession(ctx, token);
    const existing = await ctx.db.query('pushSubs').withIndex('by_endpoint', (q) => q.eq('endpoint', endpoint)).unique();
    if (existing) await ctx.db.patch(existing._id, { p256dh, auth });
    else await ctx.db.insert('pushSubs', { endpoint, p256dh, auth });
  },
});

export const listSubs = internalQuery({
  args: {},
  handler: async (ctx) => ctx.db.query('pushSubs').take(50),
});

export const removeSub = internalMutation({
  args: { endpoint: v.string() },
  handler: async (ctx, { endpoint }) => {
    const row = await ctx.db.query('pushSubs').withIndex('by_endpoint', (q) => q.eq('endpoint', endpoint)).unique();
    if (row) await ctx.db.delete(row._id);
  },
});
