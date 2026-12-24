import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ConvexError } from 'convex/values';
import { useAction, useMutation, useQueries } from 'convex/react';
import { DOC_EXPIRES, DOC_TYPES, ROLE_LABEL, STAFF_ROLES, isExpired, requiredDocs, type DocType, type StaffRole } from '../../convex/staffRules';
import { clinicNow } from '../../convex/shared';
import { api, filesUrl } from '../lib/convex';
import { DOC_WORDS, REASONS, reasonIn } from '../site/staffWords';
import { Icon } from './Icon';

type DocRow = { id: string; type: DocType; mime: string; status: 'pending' | 'approved' | 'rejected'; reason?: string; expires?: string; uploadedAt: number };
export type StaffRow = {
  id: string; name: string; phone: string; role: StaffRole; gender?: string; area?: string; experienceYears?: number;
  source: 'invited' | 'applied'; stage: 'applied' | 'collecting' | 'cleared' | 'paused'; waived: string[];
  created: number; submittedAt?: number; clearedAt?: number; linkKey?: string; missing: DocType[]; canWork: boolean; docs: DocRow[];
};

/**
 * undefined while loading, null when the database does not know about staff yet (website published before
 * `npx convex deploy`). Kept separate so bookings go on working in that case.
 */
export function useStaff(token: string): StaffRow[] | null | undefined {
  const r = useQueries(useMemo(() => ({ staff: { query: api.staff.adminList, args: { token } } }), [token])).staff as StaffRow[] | Error | undefined;
  return r instanceof Error ? null : r;
}

// the owner reads about someone else, so "Photo of you" becomes "Their photo"
const EN = { ...DOC_WORDS.en.docs, photo: { ...DOC_WORDS.en.docs.photo, name: 'Their photo' } };
const UR = DOC_WORDS.ur.docs;
const errText = (e: unknown, fallback = 'That did not save. Check your internet and try again.') =>
  e instanceof ConvexError ? ((e.data as { message?: string }).message ?? fallback) : fallback;
const portalUrl = (key: string) => `${window.location.origin}/staff/${key}`;
const wa = (phone: string, text: string) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

function linkMessage(name: string, key: string) {
  const first = name.split(' ')[0];
  return `السلام علیکم ${first}،\nپرائم شفا میں کام شروع کرنے سے پہلے اپنے کاغذات اس لنک پر بھیج دیں۔ فون سے تصویر لے کر بھیج سکتے ہیں:\n${portalUrl(key)}\nیہ لنک صرف آپ کے لیے ہے، کسی کو نہ دیں۔\n\nPlease send your documents to Prime Shifa with this private link before you start work.`;
}
function fixMessage(s: StaffRow, key: string) {
  const list = s.docs.filter((d) => d.status === 'rejected').map((d) => `- ${UR[d.type].name} (${EN[d.type].name}): ${reasonIn('ur', d.reason)}`).join('\n');
  return `السلام علیکم ${s.name.split(' ')[0]}،\nیہ کاغذات دوبارہ بھیجنے ہیں:\n${list}\n\nاسی لنک پر بھیج دیں:\n${portalUrl(key)}`;
}

type Group = 'check' | 'applied' | 'waiting' | 'ready' | 'paused';
const GROUPS: [Group, string][] = [['check', 'For you to check'], ['applied', 'Asked to join'], ['waiting', 'Waiting for their papers'], ['ready', 'Cleared for work'], ['paused', 'Paused']];
function groupOf(s: StaffRow): Group {
  if (s.stage === 'applied') return 'applied';
  if (s.docs.some((d) => d.status === 'pending')) return 'check';
  if (s.stage === 'paused') return 'paused';
  if (s.canWork) return 'ready';
  return s.missing.length === 0 ? 'check' : 'waiting';
}

export function StaffTab({ pass, staff }: { pass: string; staff: StaffRow[] | null | undefined }) {
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState('');
  if (staff === null) return <div className="st-empty"><h2>Staff is not switched on yet</h2><p>The database needs its update first. Ask whoever looks after the website to run <code>npx convex deploy</code>. Your bookings are not affected.</p></div>;
  if (!staff) return <div className="st-wait" aria-label="Loading staff"><i /><i /><i /></div>;
  const needle = q.trim().toLowerCase();
  const shown = staff.filter((s) => !needle || [s.name, s.phone, s.area ?? '', ROLE_LABEL[s.role]].some((x) => x.toLowerCase().includes(needle)));
  return (
    <>
      <div className="st-head">
        <h1>Staff</h1>
        <button type="button" className="btn" onClick={() => setAdding((x) => !x)} aria-expanded={adding}>{adding ? 'Close' : 'Add someone'}</button>
      </div>
      {adding && <AddPerson pass={pass} onDone={() => setAdding(false)} />}
      {staff.length > 6 && (
        <label className="admin-search"><Icon name="search" size={18} /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or area" aria-label="Search staff" /></label>
      )}
      {staff.length === 0 && !adding && (
        <div className="st-empty">
          <h2>Add your first nurse</h2>
          <p>Enter their name and number. They get a private WhatsApp link and send photos of their papers from their phone. You check each one here, and only then can you give them a visit.</p>
        </div>
      )}
      {needle && shown.length === 0 && <p className="admin-empty">Nobody matches “{q}”.</p>}
      {GROUPS.map(([g, title]) => {
        const rows = shown.filter((s) => groupOf(s) === g);
        return rows.length ? (
          <section key={g} className="st-group">
            <h2>{title} <span>{rows.length}</span></h2>
            {rows.map((s) => <Person key={s.id} s={s} pass={pass} open={open === s.id} onToggle={() => setOpen((x) => (x === s.id ? null : s.id))} />)}
          </section>
        ) : null;
      })}
    </>
  );
}

function AddPerson({ pass, onDone }: { pass: string; onDone: () => void }) {
  const invite = useAction(api.staff.invite);
  const [f, setF] = useState({ name: '', phone: '', role: 'registered-nurse' as StaffRole });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<{ key: string; phone: string; name: string } | null>(null);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setErr('');
    setBusy(true);
    try {
      const r = (await invite({ token: pass, ...f })) as { key: string; phone: string };
      setMade({ ...r, name: f.name });
    } catch (x) {
      setErr(errText(x));
    } finally {
      setBusy(false);
    }
  };
  if (made) {
    return (
      <div className="st-form" role="status">
        <h2>{made.name} is on your list</h2>
        <p>Now send them the link for their documents. WhatsApp opens with the message ready.</p>
        <a className="btn btn--wa" href={wa(made.phone, linkMessage(made.name, made.key))} target="_blank" rel="noopener noreferrer" onClick={onDone}><Icon name="whatsapp" size={20} filled /> Send the link</a>
      </div>
    );
  }
  return (
    <form className="st-form" onSubmit={submit} noValidate>
      <label>Full name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="off" /></label>
      <label>WhatsApp number<input type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="0345 0000000" autoComplete="off" /></label>
      <label>Work<select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as StaffRole })}>{STAFF_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></label>
      <p className="fine">They will be asked for: {requiredDocs(f.role).map((d) => EN[d].name).join(', ')}.</p>
      {err && <p className="admin-error" role="alert">{err}</p>}
      <button className="btn" type="submit" disabled={busy}>{busy ? 'Adding…' : 'Add and get the link'}</button>
    </form>
  );
}

function Person({ s, pass, open, onToggle }: { s: StaffRow; pass: string; open: boolean; onToggle: () => void }) {
  const renew = useAction(api.staff.renewLink);
  const setStage = useMutation(api.staff.adminSetStage);
  const setRole = useMutation(api.staff.adminSetRole);
  const remove = useMutation(api.staff.adminRemove);
  const [err, setErr] = useState('');
  const [view, setView] = useState<DocRow | null>(null);
  const g = groupOf(s);
  const need = requiredDocs(s.role, s.waived);
  const done = need.length - s.missing.length;
  const rejected = s.docs.some((d) => d.status === 'rejected');
  const run = async (f: () => Promise<unknown>) => {
    setErr('');
    try { await f(); } catch (e) { setErr(errText(e)); }
  };
  const freshLink = () => run(async () => {
    const tab = window.open('', '_blank'); // opened inside the tap, or the phone blocks it
    try {
      const r = (await renew({ token: pass, staffId: s.id })) as { key: string; phone: string };
      const url = wa(r.phone, linkMessage(s.name, r.key));
      if (tab) tab.location.href = url; else window.location.href = url;
    } catch (e) { tab?.close(); throw e; }
  });
  const line = g === 'ready' ? 'Can be given visits' : g === 'applied' ? [s.experienceYears != null && `${s.experienceYears} years`, s.area].filter(Boolean).join(', ') : `${done} of ${need.length} papers approved`;

  return (
    <article className={`st is-${g}`}>
      <button type="button" className="st-top" onClick={onToggle} aria-expanded={open}>
        <span><b>{s.name}</b><small>{ROLE_LABEL[s.role]}</small><small>{line}</small></span>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={22} />
      </button>
      {err && <p className="admin-error" role="alert">{err}</p>}

      {g === 'applied' && <button type="button" className="btn btn--wa" onClick={() => void freshLink()}><Icon name="whatsapp" size={20} filled /> Ask for documents</button>}
      {g === 'waiting' && (s.linkKey
        ? <a className="btn btn--wa" href={wa(s.phone, rejected ? fixMessage(s, s.linkKey) : linkMessage(s.name, s.linkKey))} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" size={20} filled /> {rejected ? 'Tell them what to fix' : 'Send the link again'}</a>
        : <button type="button" className="btn btn--wa" onClick={() => void freshLink()}><Icon name="whatsapp" size={20} filled /> Send a new link</button>)}
      {g === 'check' && s.missing.length === 0 && <button type="button" className="btn" onClick={() => void run(() => setStage({ token: pass, staffId: s.id, stage: 'cleared' }))}><Icon name="check" size={20} /> Clear for work</button>}
      {g === 'check' && s.missing.length > 0 && !open && <button type="button" className="btn" onClick={onToggle}>Check their papers ({s.docs.filter((d) => d.status === 'pending').length})</button>}
      {g === 'paused' && <button type="button" className="btn btn--line" onClick={() => void run(() => setStage({ token: pass, staffId: s.id, stage: 'cleared' }))} disabled={s.missing.length > 0}>Back to work</button>}

      {open && (
        <div className="st-more">
          {s.stage !== 'applied' && <DocList s={s} pass={pass} onView={setView} />}
          <div className="st-tools">
            <a className="bk-tool" href={`tel:+${s.phone}`}><Icon name="phone" size={18} /><span>Call</span></a>
            <a className="bk-tool" href={`https://wa.me/${s.phone}`} target="_blank" rel="noopener noreferrer"><Icon name="whatsapp" size={18} filled /><span>WhatsApp</span></a>
            {s.stage === 'cleared' && <button type="button" className="bk-tool" onClick={() => void run(() => setStage({ token: pass, staffId: s.id, stage: 'paused' }))}><Icon name="clock" size={18} /><span>Pause</span></button>}
          </div>
          <label className="st-role">Kind of work<select value={s.role} onChange={(e) => void run(() => setRole({ token: pass, staffId: s.id, role: e.target.value }))}>{STAFF_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></label>
          <button type="button" className="bk-cancel" onClick={() => { if (window.confirm(`Remove ${s.name}? Their record and every document they sent will be deleted for good.`)) void run(() => remove({ token: pass, staffId: s.id })); }}>Remove and delete documents</button>
        </div>
      )}
      {view && <Viewer key={view.id} doc={s.docs.find((d) => d.id === view.id) ?? view} s={s} pass={pass} onNext={() => setView(s.docs.find((d) => d.status === 'pending' && d.id !== view.id) ?? null)} onClose={() => setView(null)} />}
    </article>
  );
}

function DocList({ s, pass, onView }: { s: StaffRow; pass: string; onView: (d: DocRow) => void }) {
  const waive = useMutation(api.staff.adminWaive);
  const today = clinicNow().date;
  const need = requiredDocs(s.role);
  return (
    <ul className="st-docs">
      {DOC_TYPES.filter((t) => need.includes(t) || s.docs.some((d) => d.type === t)).map((t) => {
        const d = s.docs.find((x) => x.type === t);
        const waived = s.waived.includes(t);
        const gone = d?.status === 'approved' && isExpired(d, today);
        const [tone, label] = waived ? ['', 'Not needed'] : !d ? ['', 'Not sent yet'] : gone ? ['is-bad', `Ran out ${d.expires}`] : d.status === 'approved' ? ['is-ok', d.expires ? `Approved, until ${d.expires}` : 'Approved'] : d.status === 'rejected' ? ['is-bad', `Sent back: ${d.reason}`] : ['is-new', 'Check this'];
        return (
          <li key={t} className={tone}>
            <span><b>{EN[t].name}</b><small>{label}</small></span>
            {d && !waived && <button type="button" className="bk-chip" onClick={() => onView(d)}>{d.status === 'pending' ? 'Open' : 'View'}</button>}
            {!d && <button type="button" className="bk-chip" onClick={() => void waive({ token: pass, staffId: s.id, type: t, waive: !waived })}>{waived ? 'Ask for it' : 'Not needed'}</button>}
          </li>
        );
      })}
    </ul>
  );
}

/** Full-screen document check: see it, approve it or say what is wrong, move to the next one. */
function Viewer({ doc, s, pass, onNext, onClose }: { doc: DocRow; s: StaffRow; pass: string; onNext: () => void; onClose: () => void }) {
  const review = useMutation(api.staff.adminReview);
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  const [tryNo, setTryNo] = useState(0);
  const [back, setBack] = useState(false);
  const [reason, setReason] = useState('');
  const [expires, setExpires] = useState(doc.expires ?? '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let dead = false;
    let made = '';
    setFailed(false);
    fetch(`${filesUrl}/staff/doc?id=${doc.id}`, { headers: { Authorization: `Bearer ${pass}` } })
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })
      .then((b) => { made = URL.createObjectURL(b); if (dead) URL.revokeObjectURL(made); else setUrl(made); })
      .catch(() => { if (!dead) setFailed(true); });
    return () => { dead = true; if (made) URL.revokeObjectURL(made); };
  }, [doc.id, pass, tryNo]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', on);
    document.body.classList.add('is-locked');
    return () => { document.removeEventListener('keydown', on); document.body.classList.remove('is-locked'); };
  }, [onClose]);

  const send = async (approve: boolean) => {
    setErr('');
    setBusy(true);
    try {
      await review({ token: pass, docId: doc.id, approve, ...(approve ? (expires ? { expires } : {}) : { reason }) });
      onNext();
    } catch (e) {
      setErr(errText(e));
      setBusy(false);
    }
  };

  return (
    <div className="view" role="dialog" aria-modal="true" aria-label={`${EN[doc.type].name}, ${s.name}`}>
      <header><div><b>{EN[doc.type].name}</b><small>{s.name}</small></div><button type="button" onClick={onClose} aria-label="Close" autoFocus><Icon name="x" size={24} /></button></header>
      <div className="view__pic">
        {failed ? <p>The file did not load. <button type="button" className="bk-chip" onClick={() => setTryNo((n) => n + 1)}>Try again</button></p>
          : !url ? <p>Opening…</p>
          : doc.mime === 'application/pdf' ? <a className="btn" href={url} target="_blank" rel="noopener">Open the PDF</a>
          : <img src={url} alt={`${EN[doc.type].name} sent by ${s.name}`} />}
      </div>
      <footer>
        {err && <p className="admin-error" role="alert">{err}</p>}
        {back ? (
          <>
            <div className="bk-chips">{REASONS.map(({ en: r }) => <button key={r} type="button" className={`bk-chip ${reason === r ? 'is-set' : ''}`} aria-pressed={reason === r} onClick={() => setReason(r)}>{r}</button>)}</div>
            <label className="view__why">What should they fix?<input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} /></label>
            <div className="view__do"><button type="button" className="btn btn--line" onClick={() => setBack(false)}>Go back</button><button type="button" className="btn btn--bad" disabled={busy || !reason.trim()} onClick={() => void send(false)}>Send back</button></div>
          </>
        ) : (
          <>
            {DOC_EXPIRES.includes(doc.type) && <label className="view__why">Runs out on (if a date is shown)<input type="date" value={expires} min={clinicNow().date} onChange={(e) => setExpires(e.target.value)} /></label>}
            <div className="view__do"><button type="button" className="btn btn--line" onClick={() => setBack(true)}>Something is wrong</button><button type="button" className="btn btn--wa" disabled={busy || !url} onClick={() => void send(true)}><Icon name="check" size={20} /> Approve</button></div>
          </>
        )}
      </footer>
    </div>
  );
}
