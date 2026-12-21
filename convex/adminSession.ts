import type { QueryCtx } from './_generated/server';

/** Throws unless `token` is a valid, unexpired admin session. Used by every admin function. */
export async function requireSession(ctx: QueryCtx, token: string) {
  const s = token
    ? await ctx.db.query('adminSessions').withIndex('by_token', (q) => q.eq('token', token)).unique()
    : null;
  if (!s || s.expires < Date.now()) throw new Error('Not signed in.');
}
