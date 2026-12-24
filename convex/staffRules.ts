// Which papers each kind of staff must give before they can work.
// Shared by the admin, the staff upload page and the backend. Keep it free of Convex imports.

export const STAFF_ROLES = ['icu-nurse', 'registered-nurse', 'caretaker', 'physiotherapist', 'technician'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export const ROLE_LABEL: Record<StaffRole, string> = {
  'icu-nurse': 'ICU nurse',
  'registered-nurse': 'Registered nurse',
  caretaker: 'Patient caretaker',
  physiotherapist: 'Physiotherapist',
  technician: 'X-ray / ECG technician',
};

export const DOC_TYPES = ['cnic-front', 'cnic-back', 'photo', 'police', 'degree', 'licence', 'experience', 'vaccination', 'cv'] as const;
export type DocType = (typeof DOC_TYPES)[number];

const TRAINED: readonly StaffRole[] = ['icu-nurse', 'registered-nurse', 'physiotherapist', 'technician'];

const REQUIRED: Partial<Record<DocType, readonly StaffRole[]>> = {
  'cnic-front': STAFF_ROLES,
  'cnic-back': STAFF_ROLES,
  photo: STAFF_ROLES,
  police: STAFF_ROLES,
  degree: TRAINED,
  licence: ['icu-nurse', 'registered-nurse'],
  experience: ['icu-nurse'],
};

/** Documents that run out. The admin can enter the date when approving one. */
export const DOC_EXPIRES: readonly DocType[] = ['cnic-front', 'police', 'licence'];

export const MAX_FILE_BYTES = 8 * 1024 * 1024;
export const FILE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;
export const LINK_DAYS = 30;

export const isDocType = (t: string): t is DocType => (DOC_TYPES as readonly string[]).includes(t);
export const isStaffRole = (r: string): r is StaffRole => (STAFF_ROLES as readonly string[]).includes(r);

export function requiredDocs(role: StaffRole, waived: readonly string[] = []): DocType[] {
  return DOC_TYPES.filter((t) => REQUIRED[t]?.includes(role) && !waived.includes(t));
}

type DocState = { type: string; status: 'pending' | 'approved' | 'rejected'; expires?: string };

export const isExpired = (d: { expires?: string }, today: string) => !!d.expires && d.expires < today;

/** Required documents that are not approved, or have run out. Empty means the papers are complete. */
export function missingDocs(role: StaffRole, waived: readonly string[], docs: readonly DocState[], today: string): DocType[] {
  return requiredDocs(role, waived).filter((t) => !docs.some((d) => d.type === t && d.status === 'approved' && !isExpired(d, today)));
}

/** Works out the real file type from its first bytes, so a renamed file cannot slip through. */
export function sniffMime(b: Uint8Array): (typeof FILE_MIMES)[number] | null {
  const at = (i: number, ...x: number[]) => x.every((v, k) => b[i + k] === v);
  if (at(0, 0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return 'image/webp';
  if (at(0, 0x25, 0x50, 0x44, 0x46, 0x2d)) return 'application/pdf';
  return null;
}
