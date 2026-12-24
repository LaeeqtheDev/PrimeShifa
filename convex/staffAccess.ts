import type { Doc } from './_generated/dataModel';
import type { QueryCtx } from './_generated/server';
import { clinicNow } from './shared';
import { missingDocs, type DocType } from './staffRules';

/** The single answer to "may this person be sent to a patient?" */
export async function staffReadiness(
  ctx: QueryCtx,
  s: Doc<'staff'>,
): Promise<{ docs: Doc<'staffDocs'>[]; missing: DocType[]; canWork: boolean }> {
  const docs = await ctx.db.query('staffDocs').withIndex('by_staff', (q) => q.eq('staffId', s._id)).collect();
  const missing = missingDocs(s.role, s.waived, docs, clinicNow().date);
  return { docs, missing, canWork: s.stage === 'cleared' && missing.length === 0 };
}

/** Finds the person a private link belongs to, or null when the link is wrong, old or switched off. */
export async function staffByKey(ctx: QueryCtx, key: string): Promise<Doc<'staff'> | null> {
  if (!/^[a-f0-9]{48}$/.test(key)) return null;
  const s = await ctx.db.query('staff').withIndex('by_link', (q) => q.eq('linkKey', key)).unique();
  if (!s || !s.linkExpires || s.linkExpires < Date.now()) return null;
  return s;
}
