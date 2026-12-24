// Booking rules shared by the website (UI) and the Convex backend (server-side checks).
// Keep this file free of Convex imports so the frontend can import it too.

/** Clinic time zone is Asia/Karachi (UTC+5, no daylight saving). */
const CLINIC_UTC_OFFSET_MINUTES = 5 * 60;

export const SERVICE_NAMES = [
  'ICU Nurse',
  'Registered Nurse',
  'Patient Caretaker',
  'Elder Care',
  'Injections & IV Drip',
  'Wound Dressing',
  'Catheter & NG Tube Care',
  'Post-Surgery Care',
  'Physiotherapy',
  'Mother & Baby Care',
  'Doctor Home Visit',
  'Digital X-Ray',
  'ECG',
  'Holter Monitoring',
  'Ultrasound',
  'Ultrasound Doppler',
  'Echocardiography',
  'EEG',
] as const;

/** Names the previous website used. Still accepted so a page left open during an update can finish its booking. */
export const LEGACY_SERVICE_NAMES = ['Patient Care at Home', 'Nursing Care'] as const;

export function isKnownService(name: string): boolean {
  return (SERVICE_NAMES as readonly string[]).includes(name) || (LEGACY_SERVICE_NAMES as readonly string[]).includes(name);
}

/** Open 24/7: one slot every hour, every day. */
export const ALL_SLOTS: readonly string[] = Array.from({ length: 24 }, (_, h) => {
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:00 ${h < 12 ? 'AM' : 'PM'}`;
});

/** How many patients can share one time slot (e.g. number of therapists on shift). */
export const SLOT_CAPACITY = 1;

/** Patients can book at most this many days ahead. */
export const MAX_DAYS_AHEAD = 60;

/** A slot can't be booked less than this many minutes before it starts. */
export const MIN_LEAD_MINUTES = 60;

/** Max upcoming confirmed bookings per phone number (spam guard). */
export const MAX_UPCOMING_PER_PHONE = 3;

/**
 * Phone check without an SMS provider: a new request only HOLDS its slot until the clinic has
 * contacted the patient on that number (the "Confirm on WhatsApp" button in admin). If nobody has
 * by then, the slot is released, so fake bookings cannot block slots for long.
 */
export const HOLD_MS = 3 * 3_600_000;
/** An unconfirmed request is released at the latest this long before the visit. */
export const HOLD_BEFORE_VISIT_MS = 30 * 60_000;
/** Requests one phone number may have waiting for confirmation at the same time. */
export const MAX_UNCONFIRMED_PER_PHONE = 2;
/** New requests one phone number may send per hour (stops book-cancel-book loops). */
export const MAX_CREATED_PER_PHONE_PER_HOUR = 4;
/** Safety ceiling for the whole site per 10 minutes; far above real use, so patients are never turned away by it. */
export const GLOBAL_BURST_LIMIT = 60;

/** When an unconfirmed request stops holding its slot. */
export function holdUntilMs(now: number, date: string, time: string): number {
  return Math.min(now + HOLD_MS, visitStartMs(date, time) - HOLD_BEFORE_VISIT_MS);
}

/** True if the booking still blocks its slot: not cancelled, and either confirmed by the clinic, an older booking without a hold, or still inside its hold. */
export function isLive(b: { status: string; verifiedAt?: number; holdUntil?: number }, now: number): boolean {
  return b.status === 'confirmed' && (!!b.verifiedAt || !b.holdUntil || b.holdUntil > now);
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDate(date: string): boolean {
  if (!DATE_RE.test(date)) return false;
  const d = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

/** Current date (YYYY-MM-DD) and minutes-since-midnight in the clinic's time zone. */
export function clinicNow(nowMs: number = Date.now()) {
  const d = new Date(nowMs + CLINIC_UTC_OFFSET_MINUTES * 60_000);
  return { date: d.toISOString().slice(0, 10), minutes: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** 0 = Sunday ... 6 = Saturday */
export function dayOfWeek(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

export function slotsFor(date: string): readonly string[] {
  if (!isValidDate(date)) return [];
  return ALL_SLOTS;
}

export function slotMinutes(slot: string): number {
  const m = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(slot);
  if (!m) return NaN;
  return (Number(m[1]) % 12) * 60 + Number(m[2]) + (m[3] === 'PM' ? 12 * 60 : 0);
}

export type Bookable = { ok: true } | { ok: false; reason: 'INVALID' | 'CLOSED' | 'PAST' | 'TOO_FAR' };

export function checkBookable(date: string, slot: string, nowMs: number = Date.now()): Bookable {
  if (!isValidDate(date)) return { ok: false, reason: 'INVALID' };
  const now = clinicNow(nowMs);
  if (date < now.date) return { ok: false, reason: 'PAST' };
  if (date > addDays(now.date, MAX_DAYS_AHEAD)) return { ok: false, reason: 'TOO_FAR' };
  if (!slotsFor(date).includes(slot)) return { ok: false, reason: 'INVALID' };
  if (date === now.date && slotMinutes(slot) < now.minutes + MIN_LEAD_MINUTES) {
    return { ok: false, reason: 'PAST' };
  }
  return { ok: true };
}

/** Urdu and Arabic keyboards type ۰۱۲۳ or ٠١٢٣; turn them into 0123 so the number is understood. */
export function toAsciiDigits(input: string): string {
  return input
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/** When a visit starts, as a UTC timestamp in milliseconds. */
export function visitStartMs(date: string, slot: string): number {
  return Date.parse(`${date}T00:00:00Z`) + slotMinutes(slot) * 60_000 - CLINIC_UTC_OFFSET_MINUTES * 60_000;
}

/** "Remind me" lead times the admin can pick, in minutes before the visit. */
export const REMIND_BEFORE_MINUTES = [30, 60, 120, 180, 1440, 2880] as const;

/**
 * Turns what a patient typed into WhatsApp's format (digits only, with country code).
 * "0345 4071872", "03454071872", "+92 345 4071872" and "3454071872" all become "923454071872".
 * Returns null if it doesn't look like a phone number.
 */
export function normalizePhone(input: string): string | null {
  const raw = toAsciiDigits(input).trim();
  const digits = raw.replace(/\D/g, '');
  if (!digits) return null;

  let n: string;
  if (raw.startsWith('+')) n = digits;
  else if (digits.startsWith('00')) n = digits.slice(2);
  else if (digits.startsWith('0')) n = `92${digits.slice(1)}`;
  else if (/^3\d{9}$/.test(digits)) n = `92${digits}`;
  else n = digits;

  // Pakistan only: mobiles are 92 3XX XXXXXXX; landlines are 92 + area code + number
  if (!n.startsWith('92')) return null;
  return /^923\d{9}$/.test(n) || /^92[1-24-9]\d{8,9}$/.test(n) ? n : null;
}

export function formatDateLabel(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
