import { ConvexError, v } from 'convex/values';
import { internal } from './_generated/api';
import type { Doc, Id } from './_generated/dataModel';
import { action, internalMutation, internalQuery, mutation, query } from './_generated/server';
import { requireSession } from './adminSession';
import { staffByKey, staffReadiness } from './staffAccess';
import { isLive, isValidDate, normalizePhone } from './shared';
import { DOC_TYPES, LINK_DAYS, ROLE_LABEL, isDocType, isExpired, isStaffRole, requiredDocs, type StaffRole } from './staffRules';
import { clinicNow } from './shared';

function fail(code: string, message: string, field?: string): never {
  throw new ConvexError({ code, message, field });
}

const LINK_MS = LINK_DAYS * 24 * 3_600_000;
/** New "join our team" requests accepted per hour, for the whole site. */
const MAX_APPLICATIONS_PER_HOUR = 20;

function cleanName(raw: string): string {
  const name = raw.trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 80) fail('INVALID', 'Please enter the full name.', 'name');
  return name;
}
function cleanPhone(raw: string): string {
  const phone = normalizePhone(raw);
  if (!phone) fail('INVALID', 'Please enter a Pakistani mobile number, like 0345 1234567.', 'phone');
  return phone;
}
function cleanRole(raw: string): StaffRole {
  if (!isStaffRole(raw)) fail('INVALID', 'Please choose the kind of work.', 'role');
  return raw;
}

/* ---- public: "join our team" form. Takes no files; the owner decides who gets a documents link. ---- */
export const apply = mutation({
  args: {
    name: v.string(),
    phone: v.string(),
    role: v.string(),
    gender: v.union(v.literal('female'), v.literal('male')),
    area: v.string(),
    experienceYears: v.number(),
    consent: v.boolean(),
    website: v.optional(v.string()),
    fillMs: v.optional(v.number()),
  },
  handler: async (ctx, a) => {
    if (a.website || a.fillMs === undefined || a.fillMs < 3000) {
      fail('BOT', 'That was very quick. Please check your details and press the button again.');
    }
    const name = cleanName(a.name);
    const phone = cleanPhone(a.phone);
    const role = cleanRole(a.role);
    const area = a.area.trim().replace(/\s+/g, ' ').slice(0, 80);
    if (area.length < 2) fail('INVALID', 'Please enter the area you live in.', 'area');
    if (!Number.isInteger(a.experienceYears) || a.experienceYears < 0 || a.experienceYears > 60) {
      fail('INVALID', 'Please enter your years of experience.', 'experienceYears');
    }
    if (a.consent !== true) fail('INVALID', 'Please agree to the Privacy Policy to continue.', 'consent');

    // someone we already have: say thank you all the same, so the form never reveals who is on the staff list
    if (await ctx.db.query('staff').withIndex('by_phone', (q) => q.eq('phone', phone)).first()) return;

    const recent = await ctx.db.query('staff').order('desc').take(MAX_APPLICATIONS_PER_HOUR * 2);
    const hourAgo = Date.now() - 3_600_000;
    if (recent.filter((s) => s.source === 'applied' && s._creationTime > hourAgo).length >= MAX_APPLICATIONS_PER_HOUR) {
      fail('LIMIT', 'We are getting a lot of requests right now. Please message us on WhatsApp instead.');
    }
    await ctx.db.insert('staff', {
      name, phone, role, area,
      gender: a.gender,
      experienceYears: a.experienceYears,
      source: 'applied',
      stage: 'applied',
      waived: [],
    });
    await ctx.scheduler.runAfter(0, internal.push.notifyStaff, {
      title: `${name} wants to join`,
      body: `${ROLE_LABEL[role]}, ${a.experienceYears} years, ${area}`,
      tag: `apply-${phone}`,
    });
  },
});

/* ---- the person's own page, opened from their private link ---- */
export const portal = query({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const s = await staffByKey(ctx, key);
    if (!s) return null;
    const { docs, canWork } = await staffReadiness(ctx, s);
    const required = requiredDocs(s.role, s.waived);
    const today = clinicNow().date;
    return {
      firstName: s.name.split(' ')[0],
      role: s.role,
      consented: !!s.consentAt,
      // a file sent after the last "I have sent everything" means they are not finished: the page asks them to press it again
      submittedAt: docs.some((d) => d.uploadedAt > (s.submittedAt ?? 0)) ? undefined : s.submittedAt,
      canWork,
      // statuses only: the page never sends the files back, so a leaked link shows no ID cards
      docs: DOC_TYPES.filter((t) => !s.waived.includes(t)).map((type) => {
        const d = docs.find((x) => x.type === type);
        return {
          type,
          required: required.includes(type),
          status: !d ? ('missing' as const) : d.status === 'approved' && isExpired(d, today) ? ('expired' as const) : d.status,
          reason: d?.status === 'rejected' ? d.reason : undefined,
        };
      }),
    };
  },
});

export const portalConsent = mutation({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const s = await staffByKey(ctx, key);
    if (!s) fail('LINK', 'This link has expired. Please ask Prime Shifa for a new one.');
    if (!s.consentAt) await ctx.db.patch(s._id, { consentAt: Date.now() });
  },
});

export const portalSubmit = mutation({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    const s = await staffByKey(ctx, key);
    if (!s) fail('LINK', 'This link has expired. Please ask Prime Shifa for a new one.');
    const { docs } = await staffReadiness(ctx, s);
    const today = clinicNow().date;
    const waiting = requiredDocs(s.role, s.waived).filter(
      (t) => !docs.some((d) => d.type === t && d.status !== 'rejected' && !isExpired(d, today)),
    );
    if (waiting.length) fail('INCOMPLETE', 'Some required documents are still missing.');
    const firstTime = !s.submittedAt || docs.some((d) => d.uploadedAt > s.submittedAt!);
    if (!firstTime) return;
    await ctx.db.patch(s._id, { submittedAt: Date.now() });
    await ctx.scheduler.runAfter(0, internal.push.notifyStaff, {
      title: `${s.name} sent their documents`,
      body: `${ROLE_LABEL[s.role]}. Open Staff to check them.`,
      tag: `docs-${s._id}`,
    });
  },
});

/* ---- used by the upload and download endpoints in http.ts ---- */
export const uploadAllowed = internalQuery({
  args: { key: v.string(), type: v.string() },
  handler: async (ctx, { key, type }): Promise<'ok' | 'link' | 'consent' | 'type' | 'approved'> => {
    const s = await staffByKey(ctx, key);
    if (!s) return 'link';
    if (!s.consentAt) return 'consent';
    if (!isDocType(type) || s.waived.includes(type)) return 'type';
    const d = (await ctx.db.query('staffDocs').withIndex('by_staff', (q) => q.eq('staffId', s._id)).collect()).find((x) => x.type === type);
    if (d?.status === 'approved' && !isExpired(d, clinicNow().date)) return 'approved';
    return 'ok';
  },
});

export const saveUpload = internalMutation({
  args: { key: v.string(), type: v.string(), storageId: v.id('_storage'), mime: v.string(), size: v.number() },
  handler: async (ctx, { key, type, storageId, mime, size }): Promise<boolean> => {
    const s = await staffByKey(ctx, key);
    if (!s || !s.consentAt || !isDocType(type) || s.waived.includes(type)) return false;
    const old = (await ctx.db.query('staffDocs').withIndex('by_staff', (q) => q.eq('staffId', s._id)).collect()).filter((d) => d.type === type);
    if (old.some((d) => d.status === 'approved' && !isExpired(d, clinicNow().date))) return false;
    // one file per document: a new photo replaces the old one, file included
    for (const d of old) {
      await ctx.storage.delete(d.storageId);
      await ctx.db.delete(d._id);
    }
    await ctx.db.insert('staffDocs', { staffId: s._id, type, storageId, mime, size, status: 'pending', uploadedAt: Date.now() });
    return true;
  },
});

export const docForAdmin = internalQuery({
  args: { token: v.string(), id: v.string() },
  handler: async (ctx, { token, id }): Promise<{ storageId: Id<'_storage'>; mime: string } | null> => {
    try {
      await requireSession(ctx, token);
    } catch {
      return null;
    }
    const docId = ctx.db.normalizeId('staffDocs', id);
    const d = docId && (await ctx.db.get(docId));
    return d ? { storageId: d.storageId, mime: d.mime } : null;
  },
});

/* ---- admin ---- */
export const adminList = query({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await requireSession(ctx, token);
    const rows = await ctx.db.query('staff').order('desc').take(300);
    return Promise.all(
      rows.map(async (s) => {
        const { docs, missing, canWork } = await staffReadiness(ctx, s);
        return {
          id: s._id, name: s.name, phone: s.phone, role: s.role, gender: s.gender, area: s.area,
          experienceYears: s.experienceYears, source: s.source, stage: s.stage, waived: s.waived,
          created: s._creationTime, submittedAt: s.submittedAt, clearedAt: s.clearedAt,
          linkKey: s.linkKey && s.linkExpires && s.linkExpires > Date.now() ? s.linkKey : undefined,
          missing, canWork,
          docs: docs.map((d) => ({
            id: d._id, type: d.type, mime: d.mime, status: d.status, reason: d.reason, expires: d.expires, uploadedAt: d.uploadedAt,
          })),
        };
      }),
    );
  },
});

/** Adds a person and gives back their private link key. An action, because it needs real random bytes. */
export const invite = action({
  args: { token: v.string(), name: v.string(), phone: v.string(), role: v.string() },
  handler: async (ctx, a): Promise<{ key: string; phone: string }> => ctx.runMutation(internal.staff.saveInvite, { ...a, key: newKey() }),
});

/** Gives someone already on the list (an applicant, or a person whose link ran out) a fresh link. The old link stops working. */
export const renewLink = action({
  args: { token: v.string(), staffId: v.id('staff') },
  handler: async (ctx, a): Promise<{ key: string; phone: string }> => ctx.runMutation(internal.staff.saveLink, { ...a, key: newKey() }),
});

function newKey(): string {
  return [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const saveInvite = internalMutation({
  args: { token: v.string(), name: v.string(), phone: v.string(), role: v.string(), key: v.string() },
  handler: async (ctx, a) => {
    await requireSession(ctx, a.token);
    const name = cleanName(a.name);
    const phone = cleanPhone(a.phone);
    const role = cleanRole(a.role);
    const existing = await ctx.db.query('staff').withIndex('by_phone', (q) => q.eq('phone', phone)).first();
    if (existing) fail('EXISTS', `${existing.name} is already on your list with this number.`, 'phone');
    await ctx.db.insert('staff', {
      name, phone, role, source: 'invited', stage: 'collecting', waived: [], linkKey: a.key, linkExpires: Date.now() + LINK_MS,
    });
    return { key: a.key, phone };
  },
});

export const saveLink = internalMutation({
  args: { token: v.string(), staffId: v.id('staff'), key: v.string() },
  handler: async (ctx, { token, staffId, key }) => {
    await requireSession(ctx, token);
    const s = await need(ctx.db.get(staffId));
    await ctx.db.patch(staffId, {
      linkKey: key,
      linkExpires: Date.now() + LINK_MS,
      ...(s.stage === 'applied' ? { stage: 'collecting' as const } : {}),
    });
    return { key, phone: s.phone };
  },
});

async function need(p: Promise<Doc<'staff'> | null>): Promise<Doc<'staff'>> {
  const s = await p;
  if (!s) fail('NOT_FOUND', 'That person is no longer on your staff list.');
  return s;
}

export const adminReview = mutation({
  args: { token: v.string(), docId: v.id('staffDocs'), approve: v.boolean(), reason: v.optional(v.string()), expires: v.optional(v.string()) },
  handler: async (ctx, { token, docId, approve, reason, expires }) => {
    await requireSession(ctx, token);
    const d = await ctx.db.get(docId);
    if (!d) fail('NOT_FOUND', 'A newer file replaced this one. Please look at the new one.');
    if (approve) {
      if (expires && (!isValidDate(expires) || expires < clinicNow().date)) fail('INVALID', 'That date has already passed, so this document cannot be approved.');
      await ctx.db.patch(docId, { status: 'approved', reason: undefined, expires: expires || undefined, reviewedAt: Date.now() });
    } else {
      const why = reason?.trim().slice(0, 200);
      if (!why) fail('INVALID', 'Please say what is wrong, so they can fix it.');
      await ctx.db.patch(docId, { status: 'rejected', reason: why, expires: undefined, reviewedAt: Date.now() });
    }
  },
});

/** "This person does not need this document" (and back again). */
export const adminWaive = mutation({
  args: { token: v.string(), staffId: v.id('staff'), type: v.string(), waive: v.boolean() },
  handler: async (ctx, { token, staffId, type, waive }) => {
    await requireSession(ctx, token);
    const s = await need(ctx.db.get(staffId));
    if (!isDocType(type)) fail('INVALID', 'Unknown document.');
    await ctx.db.patch(staffId, { waived: waive ? [...new Set([...s.waived, type])] : s.waived.filter((t) => t !== type) });
  },
});

export const adminSetStage = mutation({
  args: { token: v.string(), staffId: v.id('staff'), stage: v.union(v.literal('cleared'), v.literal('paused')) },
  handler: async (ctx, { token, staffId, stage }) => {
    await requireSession(ctx, token);
    const s = await need(ctx.db.get(staffId));
    if (stage === 'cleared') {
      const { missing } = await staffReadiness(ctx, s);
      if (missing.length) fail('NOT_READY', 'Approve every required document first.');
      await ctx.db.patch(staffId, { stage, clearedAt: Date.now() });
    } else {
      await ctx.db.patch(staffId, { stage });
    }
  },
});

export const adminSetRole = mutation({
  args: { token: v.string(), staffId: v.id('staff'), role: v.string() },
  handler: async (ctx, { token, staffId, role }) => {
    await requireSession(ctx, token);
    await need(ctx.db.get(staffId));
    await ctx.db.patch(staffId, { role: cleanRole(role) });
  },
});

/** Deletes the person and every file they sent. Upcoming visits they had go back to "nobody assigned". */
export const adminRemove = mutation({
  args: { token: v.string(), staffId: v.id('staff') },
  handler: async (ctx, { token, staffId }) => {
    await requireSession(ctx, token);
    await need(ctx.db.get(staffId));
    for (const d of await ctx.db.query('staffDocs').withIndex('by_staff', (q) => q.eq('staffId', staffId)).collect()) {
      await ctx.storage.delete(d.storageId);
      await ctx.db.delete(d._id);
    }
    const today = clinicNow().date;
    for (const b of await ctx.db.query('bookings').withIndex('by_staff', (q) => q.eq('staffId', staffId)).collect()) {
      if (isLive(b, Date.now()) && b.date >= today) await ctx.db.patch(b._id, { staffId: undefined, staffToldAt: undefined });
    }
    await ctx.db.delete(staffId);
  },
});
