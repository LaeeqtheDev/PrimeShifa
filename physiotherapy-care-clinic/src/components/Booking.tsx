import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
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
import { brand, contact, footer } from '../data';
import { api, convexClient } from '../lib/convex';
import { Icon, Reveal, SectionTitle } from './ui';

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
};
const empty: Values = { name: '', phone: '', email: '', address: '', service: '', date: '', time: '', message: '', consent: false };

type SubmitResult = { ok: true; id?: string; waUrl?: string } | { ok: false; field?: string; message: string };
type MessageStatus = 'pending' | 'sent' | 'failed' | 'skipped';
type Done = { values: Values; waUrl?: string };

/* ======================================================================
   Presentational booking section (used by both the live and fallback modes)
   ====================================================================== */
function BookingSection({
  mode,
  taken,
  patientStatus,
  onDate,
  submit,
}: {
  mode: 'live' | 'whatsapp';
  taken: string[];
  patientStatus?: MessageStatus;
  onDate: (date: string) => void;
  submit: (v: Values) => Promise<SubmitResult>;
}) {
  const [form, setForm] = useState<Values>(empty);
  const [hp, setHp] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  const today = useMemo(() => clinicNow().date, []);
  const maxDate = useMemo(() => addDays(today, MAX_DAYS_AHEAD), [today]);
  const closed = false;
  const daySlots = form.date ? slotsFor(form.date) : [];
  const freeCount = daySlots.filter((t) => !taken.includes(t) && checkBookable(form.date, t).ok).length;

  // live: if the slot being picked gets booked by someone else, say so and clear it
  useEffect(() => {
    if (form.time && taken.includes(form.time)) {
      setForm((f) => ({ ...f, time: '' }));
      setErrors((e) => ({ ...e, time: 'Sorry, that time was just booked. Please pick another.' }));
    }
  }, [taken, form.time]);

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
    if (form.name.trim().length < 2) er.name = 'Please enter your name.';
    if (!normalizePhone(form.phone)) er.phone = 'Please enter a valid phone number.';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Please enter a valid email.';
    if (form.address.trim().length < 8) er.address = 'Please enter the full address for the visit.';
    if (!form.service) er.service = 'Please choose a service.';
    if (!form.date) er.date = 'Please pick a date.';
    else if (closed) er.date = 'We are closed on Sundays. Please pick another day.';
    if (!form.time) er.time = 'Please pick a time.';
    if (!form.consent) er.consent = 'Please agree to the Privacy Policy to continue.';
    return er;
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) return;
    if (hp) {
      setDone({ values: form }); // bots fill the hidden field: pretend it worked
      return;
    }
    setBusy(true);
    const result = await submit(form);
    setBusy(false);
    if (result.ok) setDone({ values: form, waUrl: result.waUrl });
    else setErrors({ [result.field ?? 'form']: result.message });
  };

  const reset = () => {
    setDone(null);
    setForm(empty);
    setErrors({});
    onDate('');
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
        {t}
        {isTaken ? ' (booked)' : passed ? ' (passed)' : ''}
      </option>
    );
  };

  return (
    <section className="booking stack" id="appointment">
      <div className="container booking-grid">
        <div className="booking-intro">
          <SectionTitle
            eyebrow="Appointment"
            title="Book Your Appointment"
            text={
              mode === 'live'
                ? 'Choose the care you need and a free time. Your slot is reserved instantly and we send the confirmation to your WhatsApp.'
                : 'Choose the care you need and a time that suits you. We will confirm your booking with you on WhatsApp, usually within a few hours.'
            }
          />
          <ul className="booking-info">
            <li>
              <span className="booking-info-icon">
                <Icon name="whatsapp" size={22} filled />
              </span>
              <div>
                <h3>WhatsApp</h3>
                <a href={buildWhatsAppUrl(`Hello ${brand}, I have a question.`)} target="_blank" rel="noopener noreferrer">
                  {contact.topPhone}
                </a>
              </div>
            </li>
            <li>
              <span className="booking-info-icon">
                <Icon name="phone" size={22} />
              </span>
              <div>
                <h3>Call us</h3>
                <a href={contact.topPhoneHref}>{contact.topPhone}</a>
              </div>
            </li>
            <li>
              <span className="booking-info-icon">
                <Icon name="calendar-check" size={22} />
              </span>
              <div>
                <h3>Working hours</h3>
                {footer.hours.map((h) => (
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
              <h3>{mode === 'live' ? 'Booking confirmed' : 'Almost done'}</h3>
              <p className="success-lead">
                {mode === 'live'
                  ? `Thank you, ${done.values.name.trim().split(' ')[0]}. Your slot is reserved.`
                  : 'WhatsApp should have opened with your details. Press send there to finish your request.'}
              </p>
              <dl className="success-details">
                <div>
                  <dt>Service</dt>
                  <dd>{done.values.service}</dd>
                </div>
                <div>
                  <dt>Date</dt>
                  <dd>{formatDateLabel(done.values.date)}</dd>
                </div>
                <div>
                  <dt>Time</dt>
                  <dd>{done.values.time}</dd>
                </div>
                <div>
                  <dt>Visit at</dt>
                  <dd>{done.values.address}</dd>
                </div>
              </dl>

              {mode === 'live' && (
                <p className="success-note">
                  {patientStatus === 'sent' && 'A confirmation has been sent to your WhatsApp.'}
                  {(patientStatus === 'pending' || patientStatus === undefined) && 'Sending your WhatsApp confirmation...'}
                  {patientStatus === 'failed' &&
                    'Your booking is confirmed, but we could not send the WhatsApp message automatically. Please save these details; we will also contact you.'}
                  {patientStatus === 'skipped' && 'Your booking is confirmed. Please save these details.'}
                </p>
              )}

              <div className="success-actions">
                <a
                  className="btn-default"
                  href={done.waUrl ?? buildWhatsAppUrl(`Hello ${brand}, I have booked ${done.values.service} on ${formatDateLabel(done.values.date)} at ${done.values.time}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{mode === 'live' ? 'Message Us On WhatsApp' : 'Open WhatsApp Again'}</span>
                </a>
                <button type="button" className="link-button" onClick={reset}>
                  Book another
                </button>
              </div>
            </div>
          ) : (
            <form className="booking-form" onSubmit={onSubmit} noValidate>
              <div className="form-grid">
                {field(
                  'name',
                  'Full name',
                  <input id="bk-name" name="name" type="text" autoComplete="name" placeholder="Your name" value={form.name} onChange={set} />,
                )}
                {field(
                  'phone',
                  'Phone / WhatsApp',
                  <input id="bk-phone" name="phone" type="tel" autoComplete="tel" placeholder="0345 0000000" value={form.phone} onChange={set} />,
                  { hint: mode === 'live' ? 'Your confirmation is sent to this WhatsApp number.' : undefined },
                )}
                {field(
                  'email',
                  'Email (optional)',
                  <input id="bk-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={set} />,
                )}
                {field(
                  'address',
                  'Visit address',
                  <input id="bk-address" name="address" type="text" autoComplete="street-address" placeholder="House, street, area, Lahore" value={form.address} onChange={set} />,
                  { wide: true, hint: 'The address where the nurse will visit.' },
                )}
                {field(
                  'service',
                  'Service',
                  <select id="bk-service" name="service" value={form.service} onChange={set}>
                    <option value="" disabled>
                      Select a service
                    </option>
                    {SERVICE_NAMES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>,
                )}
                {field(
                  'date',
                  'Preferred date',
                  <input id="bk-date" name="date" type="date" min={today} max={maxDate} value={form.date} onChange={set} />,
                )}
                {field(
                  'time',
                  'Preferred time',
                  <select id="bk-time" name="time" value={form.time} onChange={set} disabled={!form.date || closed}>
                    <option value="" disabled>
                      {!form.date ? 'Pick a date first' : closed ? 'Closed on Sundays' : 'Select a time'}
                    </option>
                    {daySlots.map(timeOption)}
                  </select>,
                  {
                    hint:
                      form.date && !closed && freeCount === 0
                        ? 'No free slots left on this day. Please pick another date.'
                        : undefined,
                  },
                )}
                {field(
                  'message',
                  'Notes (optional)',
                  <textarea id="bk-message" name="message" rows={3} placeholder="Anything the nurse should know (optional)" value={form.message} onChange={set} />,
                  { wide: true },
                )}
              </div>

              <div className={`consent ${errors.consent ? 'has-error' : ''}`}>
                <label>
                  <input type="checkbox" name="consent" checked={form.consent} onChange={set} />
                  <span>
                    I agree to the <a href="#/privacy">Privacy Policy</a> and <a href="#/terms">Terms</a>, and I agree
                    to be contacted on WhatsApp about this booking.
                  </span>
                </label>
                {errors.consent && (
                  <span className="form-error" role="alert">
                    {errors.consent}
                  </span>
                )}
              </div>

              <p className="emergency-note">
                Not for emergencies. In an emergency call <strong>1122</strong> or go to the nearest hospital.
              </p>

              <input
                type="text"
                name="company"
                className="hp"
                tabIndex={-1}
                autoComplete="off"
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
                        <Icon name="calendar-check" size={20} /> {busy ? 'Booking...' : 'Confirm Booking'}
                      </>
                    ) : (
                      <>
                        <Icon name="whatsapp" size={20} filled /> Book On WhatsApp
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
  const [date, setDate] = useState('');
  const [bookingId, setBookingId] = useState<string | null>(null);

  const taken = (useQuery(api.bookings.takenSlots, date ? { date } : 'skip') as string[] | undefined) ?? [];
  const status = useQuery(api.bookings.get, bookingId ? { id: bookingId } : 'skip') as
    | { patientMessage: MessageStatus }
    | null
    | undefined;
  const create = useMutation(api.bookings.create);

  const submit = async (v: Values): Promise<SubmitResult> => {
    try {
      const args: Record<string, string> = {
        name: v.name,
        phone: v.phone,
        address: v.address.trim(),
        service: v.service,
        date: v.date,
        time: v.time,
      };
      if (v.email.trim()) args.email = v.email.trim();
      if (v.message.trim()) args.notes = v.message.trim();
      const res = (await create({ ...args, consent: true })) as { id: string };
      setBookingId(res.id);
      return { ok: true, id: res.id };
    } catch (err) {
      if (err instanceof ConvexError) {
        const data = err.data as { message?: string; field?: string } | string;
        if (typeof data === 'string') return { ok: false, message: data };
        return { ok: false, field: data.field, message: data.message ?? 'Could not complete your booking.' };
      }
      return { ok: false, message: 'Something went wrong. Please check your connection and try again.' };
    }
  };

  return (
    <BookingSection
      mode="live"
      taken={taken}
      patientStatus={status?.patientMessage}
      onDate={setDate}
      submit={submit}
    />
  );
}

/* ======================================================================
   Fallback mode (no backend configured): open WhatsApp with the details
   ====================================================================== */
function WhatsAppOnlyBooking() {
  const submit = async (v: Values): Promise<SubmitResult> => {
    const lines = [`Hello ${brand}, I would like to book a home care visit.`, ''];
    lines.push(`*Name:* ${v.name.trim()}`, `*Phone:* ${v.phone.trim()}`);
    if (v.email.trim()) lines.push(`*Email:* ${v.email.trim()}`);
    lines.push(`*Address:* ${v.address.trim()}`);
    lines.push(`*Service:* ${v.service}`, `*Date:* ${formatDateLabel(v.date)}`, `*Time:* ${v.time}`);
    if (v.message.trim()) lines.push(`*Notes:* ${v.message.trim()}`);
    const waUrl = buildWhatsAppUrl(lines.join('\n'));
    window.open(waUrl, '_blank', 'noopener');
    return { ok: true, waUrl };
  };
  return <BookingSection mode="whatsapp" taken={[]} onDate={() => undefined} submit={submit} />;
}

export default function Booking() {
  return convexClient ? <LiveBooking /> : <WhatsAppOnlyBooking />;
}
