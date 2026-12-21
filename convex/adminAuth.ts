"use node";
import { ConvexError, v } from 'convex/values';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { internal } from './_generated/api';
import { action, internalAction } from './_generated/server';

const MIN_LEN = 10;

function hashPassword(password: string, salt: string) {
  return scryptSync(password, salt, 64).toString('hex');
}
function safeEqual(a: string, b: string) {
  const x = createHash('sha256').update(a).digest();
  const y = createHash('sha256').update(b).digest();
  return timingSafeEqual(x, y);
}
const bad = (message: string): never => {
  throw new ConvexError({ message });
};

/** True if `password` matches the stored hash, or the one-time ADMIN_KEY while no password has been set yet. */
async function passwordMatches(ctx: any, password: string): Promise<boolean> {
  const auth = await ctx.runQuery(internal.adminData.getAuth, {});
  if (auth) return safeEqual(hashPassword(password, auth.salt), auth.hash);
  const setup = process.env.ADMIN_KEY;
  return !!setup && safeEqual(password, setup);
}

async function startSession(ctx: any): Promise<string> {
  const token = randomBytes(32).toString('hex');
  await ctx.runMutation(internal.adminData.createSession, { token });
  return token;
}

export const login = action({
  args: { password: v.string() },
  handler: async (ctx, { password }): Promise<{ token: string; usingSetup: boolean }> => {
    const until = await ctx.runQuery(internal.adminData.lockedUntil, {});
    if (until) bad(`Too many wrong attempts. Try again in ${Math.ceil((until - Date.now()) / 60000)} minutes.`);
    const ok = await passwordMatches(ctx, password);
    await ctx.runMutation(internal.adminData.recordAttempt, { ok });
    if (!ok) {
      await new Promise((r) => setTimeout(r, 700)); // slow down guessing
      bad('Wrong password.');
    }
    const usingSetup: boolean = (await ctx.runQuery(internal.adminData.getAuth, {})) === null;
    return { token: await startSession(ctx), usingSetup };
  },
});

export const changePassword = action({
  args: { token: v.string(), current: v.string(), next: v.string() },
  handler: async (ctx, { token, current, next }): Promise<{ token: string }> => {
    if (!(await ctx.runQuery(internal.adminData.sessionOk, { token }))) bad('Please sign in again.');
    const until = await ctx.runQuery(internal.adminData.lockedUntil, {});
    if (until) bad('Too many wrong attempts. Please try again later.');
    const ok = await passwordMatches(ctx, current);
    await ctx.runMutation(internal.adminData.recordAttempt, { ok });
    if (!ok) bad('Your current password is wrong.');
    if (next.length < MIN_LEN) bad(`The new password must be at least ${MIN_LEN} characters.`);
    const salt = randomBytes(16).toString('hex');
    await ctx.runMutation(internal.adminData.setAuth, { salt, hash: hashPassword(next, salt) });
    return { token: await startSession(ctx) }; // every other device is signed out
  },
});

/**
 * Forgot your password? Run on your computer (only the project owner can):
 *   npx convex run adminAuth:resetPassword "{\"newPassword\":\"your new long password\"}"
 */
export const resetPassword = internalAction({
  args: { newPassword: v.string() },
  handler: async (ctx, { newPassword }): Promise<string> => {
    if (newPassword.length < MIN_LEN) bad(`The new password must be at least ${MIN_LEN} characters.`);
    const salt = randomBytes(16).toString('hex');
    await ctx.runMutation(internal.adminData.setAuth, { salt, hash: hashPassword(newPassword, salt) });
    return 'Password reset. All devices were signed out.';
  },
});
