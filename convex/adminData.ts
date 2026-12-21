import { v } from 'convex/values';
import { internalMutation, internalQuery, mutation, query } from './_generated/server';
import { requireSession } from './adminSession';

const MAX_FAILS = 5;
const LOCK_MS = 15 * 60_000;
export const SESSION_MS = 90 * 24 * 3600_000;

export const getAuth = internalQuery({
  args: {},
  handler: async (ctx) => ctx.db.query('adminAuth').first(),
});

export const sessionOk = internalQuery({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    try {
      await requireSession(ctx, token);
      return true;
    } catch {
      return false;
    }
  },
});

/** Returns the time the lock ends, or 0 when logins are allowed. */
export const lockedUntil = internalQuery({
  args: {},
  handler: async (ctx) => {
    const row = await ctx.db.query('adminLock').first();
    return row && row.lockedUntil > Date.now() ? row.lockedUntil : 0;
  },
});

export const recordAttempt = internalMutation({
  args: { ok: v.boolean() },
  handler: async (ctx, { ok }) => {
    const row = await ctx.db.query('adminLock').first();
    if (ok) {
      if (row) await ctx.db.patch(row._id, { fails: 0, lockedUntil: 0 });
      return;
    }
    const fails = (row?.fails ?? 0) + 1;
    const patch = fails >= MAX_FAILS ? { fails: 0, lockedUntil: Date.now() + LOCK_MS } : { fails, lockedUntil: 0 };
    if (row) await ctx.db.patch(row._id, patch);
    else await ctx.db.insert('adminLock', patch);
  },
});

export const createSession = internalMutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await ctx.db.insert('adminSessions', { token, expires: Date.now() + SESSION_MS });
    // tidy up expired sessions
    const old = await ctx.db.query('adminSessions').take(100);
    for (const s of old) if (s.expires < Date.now()) await ctx.db.delete(s._id);
  },
});

/** Sets a new password and signs every device out. */
export const setAuth = internalMutation({
  args: { salt: v.string(), hash: v.string() },
  handler: async (ctx, { salt, hash }) => {
    const row = await ctx.db.query('adminAuth').first();
    if (row) await ctx.db.patch(row._id, { salt, hash, updatedAt: Date.now() });
    else await ctx.db.insert('adminAuth', { salt, hash, updatedAt: Date.now() });
    for (const s of await ctx.db.query('adminSessions').collect()) await ctx.db.delete(s._id);
    const lock = await ctx.db.query('adminLock').first();
    if (lock) await ctx.db.patch(lock._id, { fails: 0, lockedUntil: 0 });
  },
});

export const logout = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    const s = await ctx.db.query('adminSessions').withIndex('by_token', (q) => q.eq('token', token)).unique();
    if (s) await ctx.db.delete(s._id);
  },
});

/** Lets the app tell whether the setup password (ADMIN_KEY) is still in use. */
export const usingSetupPassword = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireSession(ctx, token);
    return (await ctx.db.query('adminAuth').first()) === null;
  },
});

/**
 * Forgot your password? Run this on your computer, then set a new setup password:
 *   npx convex run adminData:clearPassword
 *   npx convex env set ADMIN_KEY "a new long password"
 * Then open /admin and sign in with that one; the page makes you choose a permanent password.
 */
export const clearPassword = internalMutation({
  args: {},
  handler: async (ctx) => {
    for (const r of await ctx.db.query('adminAuth').collect()) await ctx.db.delete(r._id);
    for (const s of await ctx.db.query('adminSessions').collect()) await ctx.db.delete(s._id);
    const lock = await ctx.db.query('adminLock').first();
    if (lock) await ctx.db.patch(lock._id, { fails: 0, lockedUntil: 0 });
    return 'Password cleared. Set ADMIN_KEY, then sign in at /admin.';
  },
});
