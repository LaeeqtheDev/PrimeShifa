import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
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
import { brand, contact } from '../data';
import { api, convexClient } from '../lib/convex';
import { Icon, Reveal, SectionTitle } from './ui';
import { formatDate, formatTime, useLang } from '../i18n';
import LocationPicker from './LocationPicker';

export function buildWhatsAppUrl(text: string) {
  return `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(text)}`;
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

type SubmitResult = { ok: true; id?: string; ref?: string; waUrl?: string } | { ok: false; field?: string; message: string };
type MessageStatus = 'pending' | 'sent' | 'failed' | 'skipped';
type Done = { values: Values; waUrl?: string; ref?: string };
type Guard = { website: string; fillMs: number };

/* ======================================================================
   Presentational booking section (used by both the live and fallback modes)
   ====================================================================== */
function BookingSection({
  mode,
  taken,
  nextSlot,
  patientStatus,
  awaiting,
  onDate,
  submit,
}: {
  mode: 'live' | 'whatsapp';
  taken: string[];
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
  const [form, setForm] = useState<Values>(empty);
  const [hp, setHp] = useState('');
  const openedAt = useRef(Date.now());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  const today = clinicNow().date; // read fresh: the page can stay open past midnight
  const maxDate = addDays(today, MAX_DAYS_AHEAD);
  const daySlots = form.date ? slotsFor(form.date) : [];
  const freeCount = daySlots.filter((t) => !taken.includes(t) && checkBookable(form.date, t).ok).length;

  // live: if the slot being picked gets booked by someone else, say so and clear it
  useEffect(() => {
    if (form.time && taken.includes(form.time)) {
      setForm((f) => ({ ...f, time: '' }));
      setErrors((e) => ({ ...e, time: b.err.taken }));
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

  const set = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name } = e.target;
    const value = e.target instanceof HTMLInputElement && e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => {
      const next = { ...f, [name]: value };
      if (name === 'date' && f.time && !slotsFor(String(value)).includes(f.time)) next.time = '';
      return next;
    });
    if (name === 'date') onDate(String(value));
    setErrors((er) => ({ ...er, [name]: '', form: '' }));
  };

  const validate = () => {
    const er: Record<string, string> = {};
    if (form.name.trim().length < 2) er.name = b.err.name;
    if (!normalizePhone(form.phone)) er.phone = b.err.phone;
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) er.email = b.err.email;
    if (form.address.trim().length < 8) er.address = b.err.address;
    if (!form.service) er.service = b.err.service;
    if (!form.date) er.date = b.err.date;
    if (!form.time) er.time = b.err.time;
    if (!form.consent) er.consent = b.err.consent;
    return er;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const result = await submit(form, { website: hp, fillMs: Date.now() - openedAt.current });
    setBusy(false);
    if (result.ok) setDone({ values: form, waUrl: result.waUrl, ref: result.ref });
    else setErrors({ [result.field ?? 'form']: result.message });
  };

  const reset = () => {
    setDone(null);
    setForm(empty);
    setErrors({});
    setLoc('idle');
    autoAddr.current = '';
    onDate('');
    openedAt.current = Date.now();
  };

  const field = (name: keyof Values, label: string, input: ReactNode, opts: { wide?: boolean; hint?: string } = {}) => (
    <div className={`form-group ${opts.wide ? 'wide' : ''} ${errors[name] ? 'has-error' : ''}`}>
      <label htmlFor={`bk-${name}`}>{label}</label>
      {input}
      {opts.hint && !errors[name] && <small className="form-hint">{opts.hint}</small>}
      {errors[name] && (
        <span className="form-error" role="alert">
          {errors[name]}
        </span>
      )}
    </div>
  );

  const timeOption = (t: string) => {
    const isTaken = taken.includes(t);
    const passed = !checkBookable(form.date, t).ok;
    return (
      <option key={t} value={t} disabled={isTaken || passed}>
        {formatTime(t, lang)}
        {isTaken ? b.f.booked : passed ? b.f.passed : ''}
      </option>
    );
  };

  return (
    <section className="booking stack" id="appointment">
      <div className="container booking-grid">
        <div className="booking-intro">
          <SectionTitle
            eyebrow={b.eyebrow}
            title={b.title}
            text={mode === 'live' ? b.textLive : b.textWa}
          />
          <p className="urgency-pill">
            <span className="live-dot" aria-hidden="true" />
            {nextSlot ? (
              <>
                {b.nextLabel} <strong>{nextSlot}</strong>
              </>
            ) : (
              <>
                {b.openLabel} <strong>{b.openValue}</strong>
              </>
            )}
          </p>
          <ul className="booking-info">
            <li>
              <span className="booking-info-icon">
                <Icon name="whatsapp" size={22} filled />
              </span>
              <div>
                <h3>{b.whatsapp}</h3>
                <a href={buildWhatsAppUrl(`Hello ${brand}, I have a question.`)} target="_blank" rel="noopener noreferrer">
                  <bdi dir="ltr">{contact.topPhone}</bdi>
                </a>
              </div>
            </li>
            <li>
              <span className="booking-info-icon">
                <Icon name="phone" size={22} />
              </span>
              <div>
                <h3>{b.callUs}</h3>
                <a href={contact.topPhoneHref}>{contact.topPhone}</a>
              </div>
            </li>
            <li>
              <span className="booking-info-icon">
                <Icon name="calendar-check" size={22} />
              </span>
              <div>
                <h3>{b.hoursTitle}</h3>
                {b.hours.map((h) => (
                  <p key={h}>{h}</p>
                ))}
              </div>
            </li>
          </ul>
        </div>

        <Reveal className="booking-card-wrap" delay={100}>
          {done ? (
            <div className="booking-form booking-success" role="status">
              <span className="success-icon">
                <Icon name="check" size={34} />
              </span>
              <h3>{mode === 'live' ? b.ok.title : b.ok.almost}</h3>
              <p className="success-lead">
                {mode === 'live' ? b.ok.lead(done.values.name.trim().split(' ')[0]) : b.ok.leadWa}
              </p>
              <dl className="success-details">
                <div>
                  <dt>{b.ok.service}</dt>
                  <dd>{t.services.items[SERVICE_NAMES.indexOf(done.values.service as (typeof SERVICE_NAMES)[number])]?.name ?? done.values.service}</dd>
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
                  className="btn-default"
                  href={done.waUrl ?? bookingMessage(done.values, mode === 'live', done.ref)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{mode === 'live' ? b.ok.sendBtn : b.ok.again}</span>
                </a>
                <button type="button" className="link-button" onClick={reset}>
                  {b.ok.another}
                </button>
              </div>
            </div>
          ) : (
            <form className="booking-form" onSubmit={onSubmit} noValidate>
              <div className="form-grid">
                {field(
                  'name',
                  b.f.name,
                  <input id="bk-name" name="name" type="text" autoComplete="name" placeholder={b.f.namePh} value={form.name} onChange={set} />,
                )}
                {field(
                  'phone',
                  b.f.phone,
                  <input id="bk-phone" name="phone" type="tel" autoComplete="tel" placeholder={b.f.phonePh} dir="ltr" value={form.phone} onChange={set} />,
                  { hint: b.f.phoneHint },
                )}
                {field(
                  'email',
                  b.f.email,
                  <input id="bk-email" name="email" type="email" autoComplete="email" placeholder={b.f.emailPh} dir="ltr" value={form.email} onChange={set} />,
                  { wide: true },
                )}
                {field(
                  'address',
                  b.f.address,
                  <>
                    <input id="bk-address" name="address" type="text" autoComplete="street-address" placeholder={b.f.addressPh} value={form.address} onChange={set} />
                    <small className="form-hint">{b.f.addressHint}</small>
                    <button type="button" className="locate-btn" onClick={locate} disabled={loc === 'busy'}>
                      <Icon name="map-pin" size={16} /> {loc === 'busy' ? b.f.locating : b.f.locate}
                    </button>
                    {loc === 'ok' && <small className="form-hint" role="status">{b.f.locateOk}</small>}
                    {loc === 'rough' && <small className="form-hint" role="status">{b.f.locateRough(acc)}</small>}
                    {loc === 'fail' && <small className="form-hint" role="status">{b.f.locateFail}</small>}
                    <LocationPicker
                      lat={form.lat}
                      lng={form.lng}
                      query={form.address}
                      hint={b.f.pinHint}
                      nonce={locNonce}
                      onPick={(la, ln, text) =>
                        setForm((f) => {
                          const auto = autoAddr.current;
                          const replace = text && (f.address.trim().length < 8 || f.address === auto);
                          if (replace) autoAddr.current = text;
                          return { ...f, lat: la, lng: ln, address: replace ? text : f.address };
                        })
                      }
                    />
                  </>,
                  { wide: true },
                )}
                {field(
                  'service',
                  b.f.service,
                  <select id="bk-service" name="service" value={form.service} onChange={set}>
                    <option value="" disabled>
                      {b.f.servicePh}
                    </option>
                    {SERVICE_NAMES.map((s, i) => (
                      <option key={s} value={s}>
                        {t.services.items[i]?.name ?? s}
                      </option>
                    ))}
                  </select>,
                )}
                {field(
                  'date',
                  b.f.date,
                  <input id="bk-date" name="date" type="date" min={today} max={maxDate} value={form.date} onChange={set} />,
                )}
                {field(
                  'time',
                  b.f.time,
                  <select id="bk-time" name="time" value={form.time} onChange={set} disabled={!form.date}>
                    <option value="" disabled>
                      {!form.date ? b.f.timeFirst : b.f.timePh}
                    </option>
                    {daySlots.map(timeOption)}
                  </select>,
                  {
                    wide: true,
                    hint:
                      form.date && freeCount === 0
                        ? b.err.noSlots
                        : mode === 'live' && form.date && freeCount > 0 && freeCount <= 8
                          ? b.err.onlyLeft(freeCount)
                          : undefined,
                  },
                )}
                {field(
                  'message',
                  b.f.notes,
                  <textarea id="bk-message" name="message" rows={3} placeholder={b.f.notesPh} value={form.message} onChange={set} />,
                  { wide: true },
                )}
              </div>

              <div className={`consent ${errors.consent ? 'has-error' : ''}`}>
                <label>
                  <input type="checkbox" name="consent" checked={form.consent} onChange={set} />
                  <span>
                    {b.f.consentA}<a href="/privacy">{b.f.privacy}</a>{b.f.consentB}<a href="/terms">{b.f.terms}</a>{b.f.consentC}
                  </span>
                </label>
                {errors.consent && (
                  <span className="form-error" role="alert">
                    {errors.consent}
                  </span>
                )}
              </div>

              <p className="emergency-note">
                {b.f.emergencyA}<strong>1122</strong>{b.f.emergencyB}
              </p>

              <input
                type="text"
                name="hp_x7q"
                id="hp_x7q"
                className="hp"
                tabIndex={-1}
                autoComplete="off"
                data-lpignore="true"
                data-1p-ignore="true"
                aria-hidden="true"
                value={hp}
                onChange={(e) => setHp(e.target.value)}
              />

              {errors.form && (
                <p className="form-banner" role="alert">
                  {errors.form}
                </p>
              )}

              <div className="form-actions">
                <button type="submit" className="btn-default btn-whatsapp" disabled={busy}>
                  <span>
                    {mode === 'live' ? (
                      <>
                        <Icon name="calendar-check" size={20} /> {busy ? b.f.submitting : b.f.submit}
                      </>
                    ) : (
                      <>
                        <Icon name="whatsapp" size={20} filled /> {b.f.submitWa}
                      </>
                    )}
                  </span>
                </button>
              </div>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}

/* ======================================================================
   Live mode: Convex database, realtime slots, automatic WhatsApp messages
   ====================================================================== */
function LiveBooking() {
  const { t, lang } = useLang();
  const [date, setDate] = useState('');
  const [bookingId, setBookingId] = useState<string | null>(null);

  const taken = (useQuery(api.bookings.takenSlots, date ? { date } : 'skip') as string[] | undefined) ?? [];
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
      const res = (await create({ ...args, ...(withPin.lat !== undefined ? { lat: withPin.lat as number, lng: withPin.lng as number } : {}), consent: true, website: guard.website, fillMs: guard.fillMs })) as { id: string; ref?: string };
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

function WhatsAppOnlyBooking() {
  const submit = async (v: Values, _guard?: Guard): Promise<SubmitResult> => {
    const waUrl = bookingMessage(v, false);
    window.open(waUrl, '_blank', 'noopener');
    return { ok: true, waUrl };
  };
  return <BookingSection mode="whatsapp" taken={[]} onDate={() => undefined} submit={submit} />;
}

export default function Booking() {
  return convexClient ? <LiveBooking /> : <WhatsAppOnlyBooking />;
}
