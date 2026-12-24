import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { ConvexError } from 'convex/values';
import {
  MAX_DAYS_AHEAD,
  SERVICE_NAMES,
  addDays,
  checkBookable,
  clinicNow,
  formatDateLabel,
  normalizePhone,
  slotsFor,
} from '../../convex/shared';
import { business, rupees, shiftRates } from '../site/facts';
import { PHOTO, bookingLabel, bySlug, services, shortPrice } from '../site/services';
import Calendar from './Calendar';
import { api, convexClient } from '../lib/convex';
import { Icon } from './Icon';
import { formatDate, formatTime, useLang } from '../i18n';
import LocationPicker from './LocationPicker';

const brand = business.short;

export function buildWhatsAppUrl(text: string) {
  return `https://wa.me/${business.whatsapp}?text=${encodeURIComponent(text)}`;
}

type Values = {
  name: string;
  phone: string;
  email: string;
  address: string;
  service: string;
  date: string;
  time: string;
  message: string;
  consent: boolean;
  lat?: number;
  lng?: number;
};
const empty: Values = { name: '', phone: '', email: '', address: '', service: '', date: '', time: '', message: '', consent: false };

/** /book?service=ECG&note=... (links on the service pages and the price sentence) fill the form in. */
function fromLink(): Values {
  const q = new URLSearchParams(window.location.search);
  const service = q.get('service') ?? '';
  return { ...empty, service: (SERVICE_NAMES as readonly string[]).includes(service) ? service : '', message: (q.get('note') ?? '').slice(0, 300) };
}
const GROUPS = { staff: { en: 'Staff at your home', ur: 'گھر پر اسٹاف' }, visit: { en: 'Single visits', ur: 'ایک وزٹ' }, test: { en: 'Tests at home', ur: 'گھر پر ٹیسٹ' } } as const;
const groupOf = (name: string) => services.find((x) => x.booking === name)?.group ?? 'test';

type SubmitResult = { ok: true; id?: string; ref?: string; waUrl?: string } | { ok: false; field?: string; message: string };
type MessageStatus = 'pending' | 'sent' | 'failed' | 'skipped';
type Done = { values: Values; waUrl?: string; ref?: string };
type Guard = { website: string; fillMs: number };

/** Where a tapped "Book" button on the page wants the form to start. */
type Prefill = { service?: string; date?: string; note?: string };
export const PREFILL_EVENT = 'book:prefill';

const DAY_COUNT = 7;
const PARTS = [
  { key: 'morning', from: 6, to: 12, en: 'Morning', ur: 'صبح' },
  { key: 'afternoon', from: 12, to: 17, en: 'Afternoon', ur: 'دوپہر' },
  { key: 'evening', from: 17, to: 22, en: 'Evening', ur: 'شام' },
  { key: 'night', from: 22, to: 30, en: 'Night', ur: 'رات' },
] as const;
const U = {
  en: {
    s1: 'Care', s2: 'Day and time', s3: 'Your details', change: 'Change', next: 'Next', back: 'Back', other: 'Another day', pickDay: 'Pick a day', pickTime: 'Pick a time',
    long: 'How long do you need them?', h12: '12 hours a day', h24: '24 hours a day', day: (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`, total: 'Total', final: 'We confirm the final charge before the visit.',
    less: 'One day less', moreDays: 'One day more', week: '1 week', month: '1 month',
    more: 'Add email or notes', map: 'Show the map', loading: 'Checking free times…', none: 'No free times left on this day. Please pick another day.',
  },
  ur: {
    s1: 'خدمت', s2: 'دن اور وقت', s3: 'آپ کی معلومات', change: 'بدلیں', next: 'آگے', back: 'پیچھے', other: 'کوئی اور دن', pickDay: 'دن چنیں', pickTime: 'وقت چنیں',
    long: 'کتنے وقت کے لیے چاہیے؟', h12: 'روزانہ 12 گھنٹے', h24: 'روزانہ 24 گھنٹے', day: (n: number) => `${n} دن`, total: 'کل رقم', final: 'حتمی رقم ہم وزٹ سے پہلے بتا دیتے ہیں۔',
    less: 'ایک دن کم', moreDays: 'ایک دن زیادہ', week: '1 ہفتہ', month: '1 مہینہ',
    more: 'ای میل یا نوٹ لکھیں', map: 'نقشہ دکھائیں', loading: 'خالی وقت دیکھے جا رہے ہیں…', none: 'اس دن کوئی خالی وقت نہیں بچا۔ براہِ کرم دوسرا دن چنیں۔',
  },
};
const photoFor = (service: string) => PHOTO[services.find((x) => x.booking === service)?.slug ?? ''] ?? (service === 'Holter Monitoring' ? 'talk' : 'bp');
const rateFor = (service: string) => shiftRates.find((r) => bySlug(r.slug)?.booking === service);

function BookingSection({
  mode, taken, ready, nextSlot, patientStatus, awaiting, onDate, submit,
}: {
  mode: 'live' | 'whatsapp';
  taken: string[];
  /** false while the free times of the chosen day are still loading */
  ready: boolean;
  /** live only: earliest free visit, e.g. "Today, 3:00 PM" */
  nextSlot?: string;
  patientStatus?: MessageStatus;
  /** the clinic has not contacted the patient yet, so the slot is only held for a few hours */
  awaiting?: boolean;
  onDate: (date: string) => void;
  submit: (v: Values, guard: Guard) => Promise<SubmitResult>;
}) {
  const { t, lang } = useLang();
  const b = t.booking;
  const u = U[lang];
  const [form, setForm] = useState<Values>(fromLink);
  const [step, setStep] = useState<1 | 2 | 3>(() => (fromLink().service ? 2 : 1));
  const [group, setGroup] = useState<'staff' | 'visit' | 'test'>('staff');
  const [hours, setHours] = useState<12 | 24>(12);
  const [days, setDays] = useState(1);
  const [other, setOther] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [hp, setHp] = useState('');
  const openedAt = useRef(Date.now());
  const top = useRef<HTMLDivElement>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  const today = clinicNow().date; // read fresh: the page can stay open past midnight
  const maxDate = addDays(today, MAX_DAYS_AHEAD);
  const rate = rateFor(form.service);
  const sum = rate ? (hours === 24 ? rate.h24 : rate.h12) * days : 0;

  const go = (n: 1 | 2 | 3) => {
    setStep(n);
    // keep the top of the form in view when a step is much shorter than the last one
    window.requestAnimationFrame(() => {
      const y = top.current?.getBoundingClientRect().top ?? 0;
      if (y < 0) top.current?.scrollIntoView({ block: 'start' });
    });
  };
  const pickDate = (date: string) => {
    setForm((f) => ({ ...f, date, time: '' }));
    setErrors({});
    onDate(date);
  };

  // a "Book" button elsewhere on the page chose the care (and maybe the day) already
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<Prefill>).detail;
      setDone(null);
      setForm((f) => ({ ...f, service: d.service || f.service, date: d.date || f.date, time: d.date ? '' : f.time, message: d.note ?? f.message }));
      if (d.date) onDate(d.date);
      setStep(d.service ? 2 : 1);
    };
    window.addEventListener(PREFILL_EVENT, on);
    const waiting = (window as { bookPrefill?: Prefill }).bookPrefill;
    if (waiting) on(new CustomEvent(PREFILL_EVENT, { detail: waiting }));
    return () => window.removeEventListener(PREFILL_EVENT, on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (form.service) setGroup(groupOf(form.service)); }, [form.service]);

  // live: if the slot being picked gets booked by someone else, say so and go back to the times
  useEffect(() => {
    if (form.time && taken.includes(form.time)) {
      setForm((f) => ({ ...f, time: '' }));
      setErrors({ time: b.err.taken });
      setStep(2);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taken, form.time]);

  const [loc, setLoc] = useState<'idle' | 'busy' | 'ok' | 'rough' | 'fail'>('idle');
  const [acc, setAcc] = useState(0);
  const [locNonce, setLocNonce] = useState(0);
  const locate = () => {
    if (!navigator.geolocation) return setLoc('fail');
    setLoc('busy');
    // Listen for a few seconds and keep the most accurate reading: the first fix is often a rough
    // Wi-Fi/IP guess (especially on a laptop), and GPS on a phone sharpens after a moment.
    let best: GeolocationPosition | null = null;
    let finished = false;
    let watchId = 0;
    const finish = async () => {
      if (finished) return;
      finished = true;
      navigator.geolocation.clearWatch(watchId);
      window.clearTimeout(timer);
      if (!best) return setLoc('fail');
      const { latitude: lat, longitude: lng, accuracy } = best.coords;
      setAcc(Math.round(accuracy));
      let text = '';
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=en&lat=${lat}&lon=${lng}`);
        const d = (await r.json()) as { display_name?: string };
        text = (d.display_name ?? '').split(',').slice(0, 5).join(',').trim();
      } catch {
        /* the pin still works without a street name */
      }
      const fallback = text || `${lat.toFixed(5)}, ${lng.toFixed(5)} (map pin)`;
      setForm((f) => {
        // refresh the address when it is empty or was filled in automatically; keep what the patient typed
        const replace = f.address.trim().length < 8 || f.address === autoAddr.current;
        if (replace) autoAddr.current = fallback;
        return { ...f, lat, lng, address: replace ? fallback : f.address };
      });
      setLocNonce((n) => n + 1);
      setLoc(accuracy > 80 ? 'rough' : 'ok');
    };
    const timer = window.setTimeout(() => void finish(), 9000);
    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        if (!best || pos.coords.accuracy < best.coords.accuracy) best = pos;
        if (pos.coords.accuracy <= 25) void finish();
      },
      () => {
        if (!best) {
          finished = true;
          navigator.geolocation.clearWatch(watchId); // otherwise the phone keeps searching for a fix in the background
          window.clearTimeout(timer);
          setLoc('fail');
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
    );
  };

  const autoAddr = useRef('');

  const set = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name } = e.target;
    const value = e.target instanceof HTMLInputElement && e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: '', form: '' }));
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const er: Record<string, string> = {};
    if (!form.service) er.service = b.err.service;
    if (!form.date) er.date = b.err.date;
    if (!form.time) er.time = b.err.time;
    if (form.name.trim().length < 2) er.name = b.err.name;
    if (!normalizePhone(form.phone)) er.phone = b.err.phone;
    if (form.address.trim().length < 8) er.address = b.err.address;
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) er.email = b.err.email;
    if (!form.consent) er.consent = b.err.consent;
    setErrors(er);
    const first = Object.keys(er)[0];
    if (first === 'service') return go(1);
    if (first === 'date' || first === 'time') return go(2);
    if (first) return document.getElementById(`bk-${first}`)?.focus();
    setBusy(true);
    // the length of a shift booking has no field of its own: it goes first in the notes, where the clinic reads it
    const shift = rate ? `${hours} hours a day, ${days} ${days === 1 ? 'day' : 'days'} (${rupees(sum)} on the website). ` : '';
    const values = { ...form, message: `${shift}${form.message}`.trim().slice(0, 480) };
    const result = await submit(values, { website: hp, fillMs: Date.now() - openedAt.current });
    setBusy(false);
    if (result.ok) {
      setDone({ values, waUrl: result.waUrl, ref: result.ref });
      top.current?.scrollIntoView({ block: 'start' });
    } else {
      setErrors({ [result.field ?? 'form']: result.message });
      if (result.field === 'service') go(1);
      if (result.field === 'date' || result.field === 'time') go(2);
    }
  };

  const reset = () => {
    setDone(null);
    setForm(empty);
    setErrors({});
    setLoc('idle');
    autoAddr.current = '';
    onDate('');
    setStep(1);
    openedAt.current = Date.now();
  };

  if (done) {
    return (
      <div className="bkf" ref={top}>
        <div className="booking-success" role="status">
              <span className="success-icon">
                <Icon name="check" size={34} />
              </span>
              <h2>{mode === 'live' ? b.ok.title : b.ok.almost}</h2>
              <p className="success-lead">
                {mode === 'live' ? b.ok.lead(done.values.name.trim().split(' ')[0]) : b.ok.leadWa}
              </p>
              <dl className="success-details">
                <div>
                  <dt>{b.ok.service}</dt>
                  <dd>{bookingLabel(done.values.service, lang)}</dd>
                </div>
                <div>
                  <dt>{b.ok.date}</dt>
                  <dd>{formatDate(done.values.date, lang)}</dd>
                </div>
                <div>
                  <dt>{b.ok.time}</dt>
                  <dd>{formatTime(done.values.time, lang)}</dd>
                </div>
                <div>
                  <dt>{b.ok.visitAt}</dt>
                  <dd>{done.values.address}</dd>
                </div>
              </dl>

              {done.ref && (
                <div className="success-ref">
                  <span>{b.ok.codeLabel}</span>
                  <strong>{done.ref}</strong>
                  <small>
                    {b.ok.codeA}<a href="/cancel">{b.ok.codeLink}</a>{b.ok.codeB}
                  </small>
                </div>
              )}

              {mode === 'live' && (
                <p className="success-note">
                  {patientStatus === 'sent' ? b.ok.sent : b.ok.note}
                </p>
              )}
              {mode === 'live' && awaiting && <p className="success-note">{b.ok.holdNote}</p>}

              <div className="success-actions">
                <a
                  className="btn btn--wa"
                  href={done.waUrl ?? bookingMessage(done.values, mode === 'live', done.ref)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{mode === 'live' ? b.ok.sendBtn : b.ok.again}</span>
                </a>
                <button type="button" className="btn btn--line" onClick={reset}>
                  {b.ok.another}
                </button>
              </div>
            </div>
      </div>
    );
  }

  const err = (k: string) => errors[k] && <span className="form-error" role="alert" id={`bk-${k}-e`}>{errors[k]}</span>;
  const at = (k: string) => ({ id: `bk-${k}`, name: k, 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `bk-${k}-e` : undefined });
  const dayChip = (d: string) => {
    const x = new Date(`${d}T00:00:00Z`);
    const loc2 = lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB';
    return {
      top: d === today ? b.today : d === addDays(today, 1) ? b.tomorrow : x.toLocaleDateString(loc2, { weekday: 'short', timeZone: 'UTC' }),
      bottom: x.toLocaleDateString(loc2, { day: 'numeric', month: 'short', timeZone: 'UTC' }),
    };
  };
  const week = Array.from({ length: DAY_COUNT }, (_, i) => addDays(today, i));
  const inWeek = week.includes(form.date);
  const free = form.date ? slotsFor(form.date).filter((x) => !taken.includes(x) && checkBookable(form.date, x).ok) : [];
  const hourOf = (x: string) => { const m = /^(\d+):\d+ (AM|PM)$/.exec(x)!; const h = (Number(m[1]) % 12) + (m[2] === 'PM' ? 12 : 0); return h < 6 ? h + 24 : h; };
  const serviceText = form.service ? bookingLabel(form.service, lang) : '';
  const whenText = form.date && form.time ? `${dayChip(form.date).top} ${dayChip(form.date).bottom}, ${formatTime(form.time, lang)}` : '';

  return (
    <div className="bkf" ref={top}>
      <ol className="bkf__steps">
        {([[1, u.s1, serviceText], [2, u.s2, whenText], [3, u.s3, '']] as const).map(([n, label, value]) => (
          <li key={n} className={step === n ? 'is-now' : value ? 'is-done' : ''}>
            <button type="button" onClick={() => go(n)} disabled={n > step && !(n === 2 ? form.service : form.service && form.time)} aria-current={step === n ? 'step' : undefined}>
              <i>{value && step !== n ? <Icon name="check" size={16} /> : n}</i><span>{label}{value && <b>{value}</b>}</span>
            </button>
          </li>
        ))}
      </ol>

      <form onSubmit={onSubmit} noValidate>
        {step === 1 && (
          <div className="bkf__body">
            <div className="bkf__tabs" role="group" aria-label={b.f.service}>
              {(['staff', 'visit', 'test'] as const).map((g) => <button key={g} type="button" aria-pressed={group === g} onClick={() => setGroup(g)}>{GROUPS[g][lang]}</button>)}
            </div>
            <div className="bkf__care">
              {SERVICE_NAMES.filter((n) => groupOf(n) === group).map((n) => (
                <button key={n} type="button" data-care={n} aria-pressed={form.service === n} onClick={() => { setForm((f) => ({ ...f, service: n })); setErrors({}); go(2); }}>
                  <img src={`/photos/${photoFor(n)}-s.webp`} alt="" width={720} height={480} loading="lazy" /><span><b>{bookingLabel(n, lang)}</b><small>{shortPrice(n, lang)}</small></span>
                </button>
              ))}
            </div>
            {err('service')}
          </div>
        )}

        {step === 2 && (
          <div className="bkf__body">
            {rate && (
              <fieldset className="bkf__long">
                <legend>{u.long}</legend>
                <div className="seg">
                  {([12, 24] as const).map((h) => <button key={h} type="button" aria-pressed={hours === h} onClick={() => setHours(h)}>{h === 12 ? u.h12 : u.h24}</button>)}
                </div>
                <div className="count">
                  <button type="button" aria-label={u.less} disabled={days <= 1} onClick={() => setDays((n) => n - 1)}>−</button>
                  <output aria-live="polite">{u.day(days)}</output>
                  <button type="button" aria-label={u.moreDays} disabled={days >= 90} onClick={() => setDays((n) => n + 1)}>+</button>
                  {[7, 30].map((n) => <button key={n} type="button" className="chip" aria-pressed={days === n} onClick={() => setDays(n)}>{n === 7 ? u.week : u.month}</button>)}
                </div>
                <p className="bkf__sum">{u.total} <strong><bdi dir="ltr">{rupees(sum)}</bdi></strong> <small>{u.final}</small></p>
              </fieldset>
            )}
            <fieldset>
              <legend>{u.pickDay}</legend>
              <div className="bkf__days">
                {week.map((d) => <button key={d} type="button" data-day={d} aria-pressed={form.date === d} onClick={() => { setOther(false); pickDate(d); }}><b>{dayChip(d).top}</b><small>{dayChip(d).bottom}</small></button>)}
                <button type="button" aria-pressed={other || (!!form.date && !inWeek)} onClick={() => setOther(true)}><b>{u.other}</b><small><Icon name="calendar" size={16} /></small></button>
              </div>
              {(other || (form.date && !inWeek)) && <Calendar lang={lang} value={form.date} min={today} max={maxDate} onPick={pickDate} />}
              {err('date')}
            </fieldset>
            {form.date && (
              <fieldset>
                <legend>{u.pickTime}</legend>
                {err('time')}
                {!ready ? <p className="form-hint">{u.loading}</p> : free.length === 0 ? <p className="form-hint">{u.none}</p> : PARTS.map((part) => {
                  const list = free.filter((x) => hourOf(x) >= part.from && hourOf(x) < part.to).sort((x, y) => hourOf(x) - hourOf(y));
                  return list.length ? (
                    <div key={part.key} className="bkf__part"><span>{part[lang]}</span><div>{list.map((x) => <button key={x} type="button" className="chip" data-time={x} aria-pressed={form.time === x} onClick={() => { setForm((f) => ({ ...f, time: x })); setErrors({}); go(3); }}><bdi>{formatTime(x, lang)}</bdi></button>)}</div></div>
                  ) : null;
                })}
              </fieldset>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="bkf__body">
            <div className="form-grid">
              <div className="form-group"><label htmlFor="bk-name">{b.f.name}</label><input {...at('name')} type="text" autoComplete="name" placeholder={b.f.namePh} value={form.name} onChange={set} />{err('name')}</div>
              <div className="form-group"><label htmlFor="bk-phone">{b.f.phone}</label><input {...at('phone')} type="tel" autoComplete="tel" dir="ltr" placeholder={b.f.phonePh} value={form.phone} onChange={set} />{err('phone')}</div>
              <div className="form-group wide">
                <label htmlFor="bk-address">{b.f.address}</label>
                <input {...at('address')} type="text" autoComplete="street-address" placeholder={b.f.addressPh} value={form.address} onChange={set} />
                {err('address')}
                <div className="bkf__row">
                  <button type="button" className="chip" onClick={() => { setShowMap(true); locate(); }} disabled={loc === 'busy'}><Icon name="map-pin" size={16} /> {loc === 'busy' ? b.f.locating : b.f.locate}</button>
                  {!showMap && <button type="button" className="chip" onClick={() => setShowMap(true)}>{u.map}</button>}
                </div>
                {loc === 'ok' && <small className="form-hint" role="status">{b.f.locateOk}</small>}
                {loc === 'rough' && <small className="form-hint" role="status">{b.f.locateRough(acc)}</small>}
                {loc === 'fail' && <small className="form-hint" role="status">{b.f.locateFail}</small>}
                {showMap && (
                  <LocationPicker
                    lat={form.lat} lng={form.lng} query={form.address} hint={b.f.pinHint} nonce={locNonce}
                    onPick={(la, ln, text) =>
                      setForm((f) => {
                        const replace = text && (f.address.trim().length < 8 || f.address === autoAddr.current);
                        if (replace) autoAddr.current = text;
                        return { ...f, lat: la, lng: ln, address: replace ? text : f.address };
                      })
                    }
                  />
                )}
              </div>
            </div>
            <details className="bkf__more" open={!!form.message || !!errors.email}>
              <summary>{u.more}</summary>
              <div className="form-grid">
                <div className="form-group wide"><label htmlFor="bk-email">{b.f.email}</label><input {...at('email')} type="email" autoComplete="email" dir="ltr" placeholder={b.f.emailPh} value={form.email} onChange={set} />{err('email')}</div>
                <div className="form-group wide"><label htmlFor="bk-message">{b.f.notes}</label><textarea {...at('message')} rows={3} maxLength={300} placeholder={b.f.notesPh} value={form.message} onChange={set} /></div>
              </div>
            </details>
            <div className="consent">
              <label>
                <input {...at('consent')} type="checkbox" checked={form.consent} onChange={set} />
                <span>{b.f.consentA}<a href="/privacy">{b.f.privacy}</a>{b.f.consentB}<a href="/terms">{b.f.terms}</a>{b.f.consentC}</span>
              </label>
              {err('consent')}
            </div>
            <input type="text" name="hp_x7q" className="hp" tabIndex={-1} autoComplete="off" data-lpignore="true" data-1p-ignore="true" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} />
            {errors.form && <p className="form-banner" role="alert">{errors.form}</p>}
            <button type="submit" className="btn btn--wa bkf__send" disabled={busy}>
              <Icon name={mode === 'live' ? 'calendar-check' : 'whatsapp'} size={20} filled={mode !== 'live'} /> {mode === 'live' ? (busy ? b.f.submitting : b.f.submit) : b.f.submitWa}
            </button>
            <p className="emergency-note">{b.f.emergencyA}<strong>1122</strong>{b.f.emergencyB}</p>
          </div>
        )}
      </form>
      {step === 1 && nextSlot && <p className="bkf__next">{b.nextLabel} <strong>{nextSlot}</strong></p>}
    </div>
  );
}

/* ======================================================================
   Live mode: Convex database, realtime slots, automatic WhatsApp messages
   ====================================================================== */
function LiveBooking() {
  const { t, lang } = useLang();
  const [date, setDate] = useState('');
  const [bookingId, setBookingId] = useState<string | null>(null);

  const takenNow = useQuery(api.bookings.takenSlots, date ? { date } : 'skip') as string[] | undefined;
  const taken = useMemo(() => takenNow ?? [], [takenNow]);
  const status = useQuery(api.bookings.get, bookingId ? { id: bookingId } : 'skip') as
    | { patientMessage: MessageStatus; awaitingConfirmation?: boolean; status?: string }
    | null
    | undefined;
  const create = useMutation(api.bookings.create);
  const [tick, setTick] = useState(0); // re-checks every 30 seconds, so "today" and "next available" move forward with the clock
  const todayStr = clinicNow().date;
  const tomorrowStr = addDays(todayStr, 1);
  const takenToday = useQuery(api.bookings.takenSlots, { date: todayStr }) as string[] | undefined;
  const takenTomorrow = useQuery(api.bookings.takenSlots, { date: tomorrowStr }) as string[] | undefined;
  useEffect(() => {
    const id = window.setInterval(() => setTick((n) => n + 1), 30_000);
    return () => window.clearInterval(id);
  }, []);
  const nextSlot = useMemo(() => {
    for (const [d, tk, label] of [
      [todayStr, takenToday, t.booking.today],
      [tomorrowStr, takenTomorrow, t.booking.tomorrow],
    ] as const) {
      if (!tk) return undefined;
      const free = slotsFor(d).find((x) => !tk.includes(x) && checkBookable(d, x).ok);
      if (free) return `${label}, ${formatTime(free, lang)}`;
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayStr, tomorrowStr, takenToday, takenTomorrow, tick, lang]);

  const submit = async (v: Values, guard: Guard): Promise<SubmitResult> => {
    // Open the tab now, inside the click, so the browser doesn't block it after the server call.
    const tab = window.open('', '_blank');
    try {
      const args: Record<string, string> = {
        name: v.name,
        phone: v.phone,
        address: v.address.trim(),
        service: v.service,
        date: v.date,
        time: v.time,
      };
      const withPin: Record<string, string | number> = { ...args };
      if (typeof v.lat === 'number' && typeof v.lng === 'number') {
        withPin.lat = v.lat;
        withPin.lng = v.lng;
      }
      if (v.email.trim()) args.email = v.email.trim();
      if (v.message.trim()) args.notes = v.message.trim();
      const send = (a: Record<string, string>) =>
        create({ ...a, ...(withPin.lat !== undefined ? { lat: withPin.lat as number, lng: withPin.lng as number } : {}), consent: true, website: guard.website, fillMs: guard.fillMs }) as Promise<{ id: string; ref?: string }>;
      const res = await send(args).catch((e: unknown) => {
        // The database has not had its update yet (`npx convex deploy`) and does not know this service name.
        // Book it under a name it knows and put the real service first in the notes, so no patient is turned away.
        const field = e instanceof ConvexError ? (e.data as { field?: string }).field : undefined;
        if (field !== 'service') throw e;
        return send({ ...args, service: 'Nursing Care', notes: `Service: ${v.service}. ${args.notes ?? ''}`.trim() });
      });
      setBookingId(res.id);
      const waUrl = bookingMessage(v, true, res.ref);
      if (tab) tab.location.href = waUrl;
      return { ok: true, id: res.id, ref: res.ref, waUrl };
    } catch (err) {
      tab?.close();
      if (err instanceof ConvexError) {
        const data = err.data as { code?: string; message?: string; field?: string } | string;
        if (typeof data === 'string') return { ok: false, message: data };
        const e = t.booking.err;
        const fieldMsg = data.code === 'INVALID' && data.field ? (e as unknown as Record<string, string>)[data.field] : undefined;
        const msg = fieldMsg ?? (data.code ? e.codes[data.code] : undefined) ?? (lang === 'en' ? data.message : undefined) ?? e.generic;
        return { ok: false, field: data.field, message: msg };
      }
      return { ok: false, message: t.booking.err.generic };
    }
  };

  return (
    <BookingSection
      mode="live"
      taken={taken}
      ready={!!takenNow}
      nextSlot={nextSlot}
      patientStatus={status?.patientMessage}
      awaiting={status?.awaitingConfirmation}
      onDate={setDate}
      submit={submit}
    />
  );
}

/* ======================================================================
   Fallback mode (no backend configured): open WhatsApp with the details
   ====================================================================== */
function bookingMessage(v: Values, booked: boolean, ref?: string) {
    const lines = [booked ? `Hello ${brand}, I have booked a home care visit on the website.` : `Hello ${brand}, I would like to book a home care visit.`, ''];
    if (ref) lines.push(`*Booking code:* ${ref}`);
    lines.push(`*Name:* ${v.name.trim()}`, `*Phone:* ${v.phone.trim()}`);
    if (v.email.trim()) lines.push(`*Email:* ${v.email.trim()}`);
    lines.push(`*Address:* ${v.address.trim()}`);
    const q = typeof v.lat === 'number' && typeof v.lng === 'number' ? `${v.lat},${v.lng}` : `${v.address.trim()}, Lahore, Pakistan`;
    lines.push(`*Map:* https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`);
    lines.push(`*Service:* ${v.service}`, `*Date:* ${formatDateLabel(v.date)}`, `*Time:* ${v.time}`);
    if (v.message.trim()) lines.push(`*Notes:* ${v.message.trim()}`);
    return buildWhatsAppUrl(lines.join('\n'));
}

const NONE: string[] = [];
function WhatsAppOnlyBooking() {
  const submit = async (v: Values, _guard?: Guard): Promise<SubmitResult> => {
    const waUrl = bookingMessage(v, false);
    window.open(waUrl, '_blank', 'noopener');
    return { ok: true, waUrl };
  };
  return <BookingSection mode="whatsapp" taken={NONE} ready onDate={() => undefined} submit={submit} />;
}

export default function Booking() {
  return convexClient ? <LiveBooking /> : <WhatsAppOnlyBooking />;
}
