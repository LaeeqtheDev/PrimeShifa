import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ConvexError } from 'convex/values';
import { useAction, useMutation, useQuery } from 'convex/react';
import { addDays, formatDateLabel, visitStartMs } from '../../convex/shared';
import { api } from '../lib/convex';
import { enablePush, pushState, setupPwa, type PushState } from '../lib/pwa';
import { brand } from '../data';
import { Icon } from './ui';

type Row = {
  id: string; ref?: string; cancelledBy?: 'patient' | 'clinic' | 'expired'; name: string; phone: string; email?: string; service: string; date: string; time: string;
  address?: string; lat?: number; lng?: number; notes?: string; status: 'confirmed' | 'cancelled'; created: number;
  confirmSentAt?: number; verifiedAt?: number; holdUntil?: number; remindAt?: number; remindedAt?: number;
};

const KEY = 'ps-admin-token';
const todayISO = () => new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);

function waLink(b: Row) {
  const text =
    `Hello ${b.name}, your ${brand} home care visit is confirmed.\n\n` +
    `Service: ${b.service}\nDate: ${formatDateLabel(b.date)}\nTime: ${b.time}\nAddress: ${b.address ?? ''}\n\n` +
    `Please keep your phone nearby. To change or cancel, reply to this message.`;
  return `https://wa.me/${b.phone}?text=${encodeURIComponent(text)}`;
}

function mapLink(b: Row) {
  const q = typeof b.lat === 'number' && typeof b.lng === 'number' ? `${b.lat},${b.lng}` : `${b.address ?? ''}, Lahore, Pakistan`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}
function mapQuery(b: Row) {
  return typeof b.lat === 'number' && typeof b.lng === 'number' ? `${b.lat},${b.lng}` : `${b.address ?? ''}, Lahore, Pakistan`;
}
function MapPeek({ b }: { b: Row }) {
  const [show, setShow] = useState(false);
  return (
    <div className="admin-mapbox">
      <div className="admin-chips">
        <button type="button" className="admin-chip" onClick={() => setShow((x) => !x)} aria-expanded={show}>
          <Icon name="map-pin" size={15} />
          {show ? 'Hide map' : 'Show map'}
          <Icon name={show ? 'chevron-up' : 'chevron-down'} size={14} />
        </button>
        <a className="admin-chip" href={mapLink(b)} target="_blank" rel="noopener noreferrer">
          <Icon name="external" size={15} />
          {typeof b.lat === 'number' ? 'Open exact pin in Maps' : 'Open in Maps'}
        </a>
      </div>
      {show && (
        <iframe
          title={`Map for ${b.name}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery(b))}&z=16&output=embed`}
        />
      )}
    </div>
  );
}
function cancelLink(b: Row) {
  const text =
    `Hello ${b.name}, we are sorry: we had to cancel your ${brand} visit for ${b.service} on ${formatDateLabel(b.date)} at ${b.time}.\n\n` +
    `We would be happy to find you another time. Reply here or call us and we will arrange it right away.`;
  return `https://wa.me/${b.phone}?text=${encodeURIComponent(text)}`;
}

const clinicStamp = (ms: number) =>
  new Date(ms).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Karachi' });
const REMIND_CHOICES: [number, string][] = [[30, '30 min'], [60, '1 hour'], [120, '2 hours'], [180, '3 hours'], [1440, '1 day'], [2880, '2 days']];
/** a datetime-local value (clinic time) for a timestamp */
const toLocalInput = (ms: number) => new Date(ms + 5 * 3600 * 1000).toISOString().slice(0, 16);

/** Set, change or remove the "remind me" time for one visit. */
function ReminderBox({ b, pass }: { b: Row; pass: string }) {
  const setReminder = useMutation(api.bookings.adminSetReminder);
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState('');
  const [custom, setCustom] = useState('');
  const start = visitStartMs(b.date, b.time);
  const now = Date.now();
  const run = async (args: { minutesBefore?: number; at?: number }) => {
    setErr('');
    try {
      await setReminder({ token: pass, id: b.id, ...args });
      setOpen(false);
      setCustom('');
    } catch (e) {
      setErr(errText(e, 'Could not set the reminder.'));
    }
  };
  if (b.status !== 'confirmed' || start < now) return b.remindedAt ? <p className="admin-remind-done"><Icon name="bell" size={14} /> Reminded {clinicStamp(b.remindedAt)}</p> : null;
  return (
    <div className="admin-remind">
      <div className="admin-chips">
        <button type="button" className={`admin-chip ${b.remindAt && !b.remindedAt ? 'is-set' : ''}`} onClick={() => setOpen((x) => !x)} aria-expanded={open}>
          <Icon name="bell" size={15} />
          {b.remindedAt ? `Reminded ${clinicStamp(b.remindedAt)}` : b.remindAt ? `Reminder ${clinicStamp(b.remindAt)}` : 'Remind me'}
          <Icon name={open ? 'chevron-up' : 'chevron-down'} size={14} />
        </button>
      </div>
      {open && (
        <div className="admin-remind-panel">
          <p>Remind me before the visit:</p>
          <div className="admin-chips">
            {REMIND_CHOICES.map(([m, label]) => {
              const gone = start - m * 60_000 <= now + 30_000;
              const on = b.remindAt === start - m * 60_000 && !b.remindedAt;
              return (
                <button key={m} type="button" className={`admin-chip ${on ? 'is-set' : ''}`} disabled={gone} aria-pressed={on} onClick={() => void run({ minutesBefore: m })}>
                  {label} before
                </button>
              );
            })}
          </div>
          <label className="admin-remind-custom">
            Or pick an exact time
            <span>
              <input type="datetime-local" value={custom} min={toLocalInput(now + 60_000)} max={toLocalInput(start)} onChange={(e) => setCustom(e.target.value)} />
              <button type="button" className="admin-chip" disabled={!custom} onClick={() => void run({ at: Date.parse(`${custom}:00Z`) - 5 * 3600 * 1000 })}>
                Set
              </button>
            </span>
          </label>
          {b.remindAt && !b.remindedAt && (
            <button type="button" className="admin-chip" onClick={() => void run({})}>
              <Icon name="x" size={14} /> Remove reminder
            </button>
          )}
          {err && <p className="admin-warn" role="alert">{err}</p>}
        </div>
      )}
    </div>
  );
}

/** One setting: remind me this long before every visit. */
function DefaultReminder({ pass }: { pass: string }) {
  const settings = useQuery(api.bookings.adminGetSettings, { token: pass }) as { defaultRemindMinutes: number } | undefined;
  const save = useMutation(api.bookings.adminSetDefaultReminder);
  const [msg, setMsg] = useState('');
  const change = async (minutes: number) => {
    setMsg('');
    try {
      const r = (await save({ token: pass, minutes })) as { applied: number };
      setMsg(minutes === 0 ? 'Automatic reminders are off.' : r.applied ? `Saved. ${r.applied} upcoming visit${r.applied === 1 ? '' : 's'} updated.` : 'Saved.');
    } catch (e) {
      setMsg(errText(e, 'Could not save.'));
    }
  };
  return (
    <label className="admin-remind-default">
      <span><Icon name="bell" size={18} /> Remind me before every visit</span>
      <select value={settings?.defaultRemindMinutes ?? 0} disabled={!settings} onChange={(e) => void change(Number(e.target.value))} aria-label="Automatic reminder">
        <option value={0}>Off</option>
        {REMIND_CHOICES.map(([m, label]) => <option key={m} value={m}>{label} before</option>)}
      </select>
      {msg && <small role="status">{msg}</small>}
    </label>
  );
}

function errText(e: unknown, fallback: string) {
  if (e instanceof ConvexError) {
    const d = e.data as { message?: string } | string;
    return typeof d === 'string' ? d : d.message ?? fallback;
  }
  return fallback;
}

type Range = 'upcoming' | 'today' | 'tomorrow' | 'week' | 'past' | 'all' | 'custom';
type Status = 'all' | 'confirmed' | 'cancelled';

const dayLabel = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const shortDay = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const cancelLabel = (by?: string) =>
  by === 'patient' ? 'Cancelled by patient' : by === 'expired' ? 'Released, not confirmed' : 'Cancelled';
const bookedAt = (ms: number) =>
  new Date(ms).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Karachi' });
const timeKey = (t: string) => {
  const m = /^(\d+):(\d+)\s*(AM|PM)$/i.exec(t.trim());
  if (!m) return t;
  const h = (Number(m[1]) % 12) + (m[3].toUpperCase() === 'PM' ? 12 : 0);
  return `${String(h).padStart(2, '0')}:${m[2]}`;
};

function exportCsv(rows: Row[]) {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['Code', 'Date', 'Time', 'Status', 'Name', 'Phone', 'Service', 'Address', 'Map', 'Notes'];
  const lines = rows.map((r) =>
    [r.ref, r.date, r.time, r.status === 'cancelled' ? cancelLabel(r.cancelledBy) : 'Confirmed', r.name, `+${r.phone}`, r.service, r.address, mapLink(r), r.notes]
      .map(esc)
      .join(','),
  );
  const blob = new Blob([[head.map(esc).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `bookings-${todayISO()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function List({ pass }: { pass: string }) {
  let rows: Row[] | undefined;
  rows = useQuery(api.bookings.adminList, { token: pass }) as Row[] | undefined;
  const cancel = useMutation(api.bookings.adminCancel);
  const markConfirmed = useMutation(api.bookings.adminMarkConfirmed);
  const seen = useRef<Set<string> | null>(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<Status>('all');
  const [range, setRange] = useState<Range>('upcoming');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [service, setService] = useState('');
  const [sort, setSort] = useState<'soonest' | 'newest'>('soonest');

  useEffect(() => {
    if (!rows) return;
    const ids = new Set(rows.map((r) => r.id));
    if (seen.current) {
      const fresh = rows.filter((r) => !seen.current!.has(r.id) && r.status === 'confirmed');
      if (fresh.length) {
        document.title = `(${fresh.length}) New booking | ${brand}`;
        try {
          navigator.vibrate?.([200, 100, 200]);
          const ac = new AudioContext();
          const o = ac.createOscillator();
          o.frequency.value = 880;
          o.connect(ac.destination);
          o.start();
          o.stop(ac.currentTime + 0.25);
        } catch { /* sound is optional */ }
      }
    }
    seen.current = ids;
  }, [rows]);

  if (!rows) return <p className="admin-empty">Loading…</p>;

  const today = todayISO();
  const tomorrow = addDays(today, 1);
  const weekEnd = addDays(today, 6);
  const live = rows.filter((r) => r.status === 'confirmed');
  const stats = {
    today: live.filter((r) => r.date === today).length,
    tomorrow: live.filter((r) => r.date === tomorrow).length,
    upcoming: live.filter((r) => r.date >= today).length,
    cancelled: rows.filter((r) => r.status === 'cancelled').length,
  };
  const usedServices = Array.from(new Set(rows.map((r) => r.service))).sort();

  const needle = q.trim().toLowerCase();
  const inRange = (d: string) => {
    switch (range) {
      case 'upcoming': return d >= today;
      case 'today': return d === today;
      case 'tomorrow': return d === tomorrow;
      case 'week': return d >= today && d <= weekEnd;
      case 'past': return d < today;
      case 'custom': return (!from || d >= from) && (!to || d <= to);
      default: return true;
    }
  };
  const shown = rows
    .filter((r) => inRange(r.date))
    .filter((r) => status === 'all' || r.status === status)
    .filter((r) => !service || r.service === service)
    .filter((r) => !needle || [r.name, r.phone, r.ref, r.address, r.service, r.notes].some((x) => (x ?? '').toLowerCase().includes(needle)))
    .sort((a, b) =>
      sort === 'newest'
        ? b.created - a.created
        : range === 'past'
          ? (b.date + timeKey(b.time)).localeCompare(a.date + timeKey(a.time))
          : (a.date + timeKey(a.time)).localeCompare(b.date + timeKey(b.time)) || a.created - b.created,
    );

  const groups: { date: string; rows: Row[] }[] = [];
  if (sort === 'soonest') for (const r of shown) (groups.at(-1)?.date === r.date ? groups.at(-1)! : groups[groups.push({ date: r.date, rows: [] }) - 1]).rows.push(r);

  const filtered = q || status !== 'all' || range !== 'upcoming' || service || sort !== 'soonest';
  const reset = () => {
    setQ(''); setStatus('all'); setRange('upcoming'); setFrom(''); setTo(''); setService(''); setSort('soonest');
  };
  const heading = (d: string) => (d === today ? 'Today' : d === tomorrow ? 'Tomorrow' : shortDay(d));

  const card = (b: Row) => (
    <article key={b.id} className={`admin-card ${b.status === 'cancelled' ? 'is-cancelled' : ''}`}>
      <div className="admin-when">
        <strong>{shortDay(b.date)}</strong>
        <span className="admin-time"><Icon name="clock" size={14} />{b.time}</span>
        {b.status === 'cancelled' ? (
          <em className="admin-badge">{cancelLabel(b.cancelledBy)}</em>
        ) : !b.verifiedAt && b.holdUntil ? (
          <em className="admin-badge is-todo" title="Not confirmed yet. The slot is released automatically if you do not press Confirm on WhatsApp in time.">Held until {bookedAt(b.holdUntil)}</em>
        ) : (
          <em className="admin-badge is-ok"><Icon name="check" size={12} />Confirmed</em>
        )}
        {b.status === 'confirmed' && (
          b.confirmSentAt
            ? <em className="admin-badge is-sent" title={`Patient messaged ${bookedAt(b.confirmSentAt)}`}><Icon name="check" size={12} />Messaged</em>
            : <em className="admin-badge is-todo">Not messaged yet</em>
        )}
      </div>
      <div className="admin-info">
        <h3>{b.name}</h3>
        <p className="admin-line">
          <b>{b.service}</b>
          <span>+{b.phone}</span>
          {b.ref && <span className="admin-ref">{b.ref}</span>}
        </p>
        <p className="admin-addr"><Icon name="map-pin" size={16} /><span>{b.address}</span></p>
        <MapPeek b={b} />
        <ReminderBox b={b} pass={pass} />
        {b.notes && <p className="admin-notes"><Icon name="note" size={14} /> {b.notes}</p>}
        <p className="admin-booked">Booked {bookedAt(b.created)}</p>
      </div>
      <div className="admin-actions">
        {b.status === 'confirmed' && (
          <a
            className={`admin-wa ${b.confirmSentAt ? 'is-sent' : ''}`}
            href={waLink(b)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => void markConfirmed({ token: pass, id: b.id }).catch(() => undefined)}
          >
            {b.confirmSentAt ? <><Icon name="check" size={17} /> Sent · send again</> : <><Icon name="whatsapp" size={17} filled /> Confirm on WhatsApp</>}
          </a>
        )}
        {b.status === 'cancelled' && b.cancelledBy !== 'patient' && (
          <a className="admin-wa" href={cancelLink(b)} target="_blank" rel="noopener noreferrer">
            <Icon name="whatsapp" size={17} filled /> Tell patient
          </a>
        )}
        <a href={`tel:+${b.phone}`}>
          <Icon name="phone" size={16} /> Call
        </a>
        {b.status === 'confirmed' && (
          <button
            type="button"
            className="admin-cancel"
            onClick={async () => {
              if (!window.confirm(`Cancel ${b.name}'s booking? WhatsApp will open with the message ready; you just press Send.`)) return;
              // open the tab now (inside the click) so the browser doesn't block it
              const w = window.open('', '_blank');
              try {
                await cancel({ token: pass, id: b.id });
                if (w) w.location.href = cancelLink(b);
              } catch (e) {
                if (w) w.close();
                throw e;
              }
            }}
          >
            <Icon name="x" size={16} /> Cancel
          </button>
        )}
      </div>
    </article>
  );

  const rangeChips: [Range, string][] = [
    ['upcoming', 'Upcoming'], ['today', 'Today'], ['tomorrow', 'Tomorrow'], ['week', 'Next 7 days'], ['past', 'Past'], ['all', 'All dates'],
  ];

  return (
    <>
      <DefaultReminder pass={pass} />
      <div className="admin-stats">
        <button type="button" onClick={() => { reset(); setRange('today'); setStatus('confirmed'); }}>
          <Icon name="calendar-check" size={20} /><b>{stats.today}</b><span>Today</span>
        </button>
        <button type="button" onClick={() => { reset(); setRange('tomorrow'); setStatus('confirmed'); }}>
          <Icon name="calendar" size={20} /><b>{stats.tomorrow}</b><span>Tomorrow</span>
        </button>
        <button type="button" onClick={() => { reset(); setStatus('confirmed'); }}>
          <Icon name="clock" size={20} /><b>{stats.upcoming}</b><span>Upcoming</span>
        </button>
        <button type="button" onClick={() => { reset(); setRange('all'); setStatus('cancelled'); }}>
          <Icon name="x" size={20} /><b>{stats.cancelled}</b><span>Cancelled</span>
        </button>
      </div>

      <section className="admin-filters" aria-label="Filter bookings">
        <label className="admin-search">
          <Icon name="search" size={18} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, code or address" aria-label="Search bookings" />
        </label>

        <div className="admin-seg" role="group" aria-label="Date range">
          {rangeChips.map(([k, label]) => (
            <button key={k} type="button" className={range === k ? 'on' : ''} aria-pressed={range === k} onClick={() => setRange(k)}>{label}</button>
          ))}
          <button type="button" className={range === 'custom' ? 'on' : ''} aria-pressed={range === 'custom'} onClick={() => setRange('custom')}>
            <Icon name="calendar" size={14} /> Pick dates
          </button>
        </div>

        {range === 'custom' && (
          <div className="admin-dates">
            <label>From<input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} /></label>
            <label>To<input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} /></label>
          </div>
        )}

        <div className="admin-row">
          <div className="admin-seg" role="group" aria-label="Status">
            {(['all', 'confirmed', 'cancelled'] as Status[]).map((k) => (
              <button key={k} type="button" className={status === k ? 'on' : ''} aria-pressed={status === k} onClick={() => setStatus(k)}>
                {k === 'all' ? 'All status' : k === 'confirmed' ? 'Confirmed' : 'Cancelled'}
              </button>
            ))}
          </div>
          <select value={service} onChange={(e) => setService(e.target.value)} aria-label="Service">
            <option value="">All services</option>
            {usedServices.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as 'soonest' | 'newest')} aria-label="Sort">
            <option value="soonest">Sort: visit date</option>
            <option value="newest">Sort: newest booked</option>
          </select>
        </div>
      </section>

      <div className="admin-resultbar">
        <span>{shown.length} booking{shown.length === 1 ? '' : 's'}{range === 'custom' && (from || to) ? ` · ${from ? dayLabel(from) : 'start'} to ${to ? dayLabel(to) : 'end'}` : ''}</span>
        <div>
          {filtered && <button type="button" onClick={reset}><Icon name="rotate" size={14} /> Clear filters</button>}
          <button type="button" onClick={() => exportCsv(shown)} disabled={!shown.length}><Icon name="download" size={14} /> Export CSV</button>
        </div>
      </div>

      {shown.length === 0 && <p className="admin-empty">{rows.length === 0 ? 'No bookings yet.' : 'No bookings match these filters.'}</p>}
      <div className="admin-list">
        {sort === 'soonest'
          ? groups.map((g) => (
              <section key={g.date} className="admin-day">
                <h2 className="admin-dayhead">
                  <span>{heading(g.date)}</span>
                  {(g.date === today || g.date === tomorrow) && <small>{dayLabel(g.date)}</small>}
                  <i>{g.rows.length}</i>
                </h2>
                {g.rows.map(card)}
              </section>
            ))
          : shown.map(card)}
      </div>
    </>
  );
}

function AppTools({ pass }: { pass: string }) {
  const save = useMutation(api.pushData.savePush);
  const [state, setState] = useState<PushState>('checking');
  const [msg, setMsg] = useState('');
  const [installEvt, setInstallEvt] = useState<Event & { prompt?: () => Promise<void> } | null>(null);
  const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);

  useEffect(() => {
    pushState().then(setState);
    const on = (e: Event) => { e.preventDefault(); setInstallEvt(e); };
    window.addEventListener('beforeinstallprompt', on);
    return () => window.removeEventListener('beforeinstallprompt', on);
  }, []);

  // keep the server's copy of this device's subscription fresh
  useEffect(() => {
    if (state === 'on') enablePush(false).then((sub) => sub && save({ token: pass, ...sub })).catch(() => {});
  }, [state, pass, save]);

  const turnOn = async () => {
    setMsg('');
    try {
      const sub = await enablePush(true);
      if (!sub) { setMsg('Notifications were not allowed on this device.'); setState(await pushState()); return; }
      await save({ token: pass, ...sub });
      setState('on');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not turn on notifications.');
    }
  };

  return (
    <div className="admin-tools">
      {state === 'off' && <button type="button" onClick={turnOn}>Turn on new-booking notifications</button>}
      {state === 'on' && <span className="admin-ok">Notifications are on for this device</span>}
      {state === 'nokey' && <span className="admin-hint">Notifications are not set up yet (add VITE_VAPID_PUBLIC_KEY, see README).</span>}
      {state === 'denied' && <span className="admin-warn">Notifications are blocked. Allow them in your browser or phone settings.</span>}
      {state === 'unsupported' && !standalone && ios && <span className="admin-warn">On iPhone: tap Share, then Add to Home Screen, then open the app from there to enable notifications.</span>}
      {state === 'unsupported' && !(ios && !standalone) && <span className="admin-warn">This browser does not support notifications.</span>}
      {installEvt && !standalone && (
        <button type="button" className="admin-install" onClick={() => installEvt.prompt?.()}>Install app</button>
      )}
      {!installEvt && !standalone && !ios && <span className="admin-hint">To install: browser menu, then Add to Home screen / Install app.</span>}
      {msg && <span className="admin-warn">{msg}</span>}
    </div>
  );
}

function ChangePassword({ token, forced, onChanged }: { token: string; forced: boolean; onChanged: (t: string) => void }) {
  const change = useAction(api.adminAuth.changePassword);
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    setOk(false);
    if (next.length < 10) return setErr('Use at least 10 characters. A few random words joined together works well.');
    if (next !== again) return setErr('The two new passwords do not match.');
    if (next === cur) return setErr('Please choose a different password from the current one.');
    setBusy(true);
    try {
      const res = (await change({ token, current: cur, next })) as { token: string };
      setCur(''); setNext(''); setAgain('');
      setOk(true);
      onChanged(res.token);
    } catch (e2) {
      setErr(errText(e2, 'Could not change the password.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="admin-login admin-change" onSubmit={submit}>
      <h2>{forced ? 'Choose your own password' : 'Change password'}</h2>
      {forced && <p>You signed in with the setup password. Please choose a private one to continue.</p>}
      <label htmlFor="pw-cur">{forced ? 'Setup password' : 'Current password'}</label>
      <input id="pw-cur" type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" />
      <label htmlFor="pw-new">New password (10+ characters)</label>
      <input id="pw-new" type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" />
      <label htmlFor="pw-again">New password again</label>
      <input id="pw-again" type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" />
      {err && <p className="admin-error" role="alert">{err}</p>}
      {ok && <p className="admin-ok" role="status">Password changed. Other devices were signed out.</p>}
      <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
    </form>
  );
}

export default function Admin() {
  const login = useAction(api.adminAuth.login);
  const logout = useMutation(api.adminData.logout);
  const [token, setToken] = useState(() => localStorage.getItem(KEY) ?? '');
  const [forced, setForced] = useState(false);
  const [input, setInput] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = `Bookings | ${brand}`;
    localStorage.removeItem('ps-admin-key'); // old versions stored the password itself
    setupPwa();
  }, []);

  const store = (t: string) => {
    localStorage.setItem(KEY, t);
    setToken(t);
  };
  const signOut = () => {
    if (token) logout({ token }).catch(() => {});
    localStorage.removeItem(KEY);
    setToken('');
    setForced(false);
  };

  const onLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      const res = (await login({ password: input })) as { token: string; usingSetup: boolean };
      setInput('');
      setForced(res.usingSetup);
      store(res.token);
    } catch (err) {
      setMsg(errText(err, 'Could not sign in. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="legal-page admin-page">
      <header className="legal-header">
        <div className="container legal-header-inner">
          <strong>{brand} bookings</strong>
          <a href="/" className="legal-back">Website</a>
        </div>
      </header>
      <main className="container admin-body">
        {!token ? (
          <form className="admin-login" onSubmit={onLogin}>
            <h1>Clinic login</h1>
            {msg && <p className="admin-error" role="alert">{msg}</p>}
            <label htmlFor="admin-pw" className="sr-only">Admin password</label>
            <input id="admin-pw" type="password" placeholder="Admin password" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="current-password" autoFocus />
            <button type="submit" disabled={busy}>{busy ? 'Checking…' : 'Open bookings'}</button>
            <details className="admin-forgot">
              <summary>Forgot your password?</summary>
              <p>On the computer where the project lives, open a terminal in the project folder and run:</p>
              <code>npx convex run adminData:clearPassword</code>
              <code>npx convex env set ADMIN_KEY "a new long password"</code>
              <p>Then sign in here with that new password. The page will ask you to choose a permanent one.</p>
            </details>
          </form>
        ) : forced ? (
          <ChangePassword token={token} forced onChanged={(t) => { store(t); setForced(false); }} />
        ) : (
          <>
            <AppTools pass={token} />
            <div className="admin-bar">
              <button type="button" className="admin-logout" onClick={signOut}>Log out</button>
              <details className="admin-pwbox">
                <summary>Change password</summary>
                <ChangePassword token={token} forced={false} onChanged={store} />
              </details>
            </div>
            <ErrorBoundary onBad={() => { localStorage.removeItem(KEY); setToken(''); setMsg('Your session ended. Please sign in again.'); }}>
              <List pass={token} />
            </ErrorBoundary>
          </>
        )}
      </main>
    </div>
  );
}

import { Component, type ReactNode } from 'react';
class ErrorBoundary extends Component<{ children: ReactNode; onBad: () => void }, { err: boolean }> {
  state = { err: false };
  static getDerivedStateFromError() { return { err: true }; }
  componentDidCatch() { this.props.onBad(); }
  render() { return this.state.err ? null : this.props.children; }
}
