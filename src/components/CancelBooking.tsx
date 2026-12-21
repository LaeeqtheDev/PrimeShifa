import { useEffect, useState, type FormEvent } from 'react';
import { ConvexError } from 'convex/values';
import { useMutation } from 'convex/react';
import { api } from '../lib/convex';
import { brand, contact } from '../data';
import { SERVICE_NAMES, normalizePhone } from '../../convex/shared';
import { buildWhatsAppUrl } from './Booking';
import { formatDate, formatTime, useLang } from '../i18n';
import { LangSwitch } from './LangSwitch';

type Result =
  | { ok: true; already: boolean; service: string; date: string; time: string }
  | { ok: false; message: string };

export default function CancelBooking() {
  const { t, lang } = useLang();
  const k = t.cancel;
  const cancel = useMutation(api.bookings.cancelByPatient);
  const [code, setCode] = useState(() => new URLSearchParams(window.location.search).get('code')?.toUpperCase() ?? '');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<(Result & { ok: true }) | null>(null);

  useEffect(() => {
    document.title = `${k.title} | ${brand}`;
    window.scrollTo(0, 0);
  }, []);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setError('');
    if (code.replace(/[^A-Za-z0-9]/g, '').length !== 6) return setError(k.errCode);
    if (!normalizePhone(phone)) return setError(k.errPhone);
    setBusy(true);
    try {
      const res = (await cancel({ ref: code, phone })) as Result;
      if (res.ok) setDone(res);
      else setError(lang === 'en' ? res.message : k.generic);
    } catch (err) {
      const data = err instanceof ConvexError ? (err.data as { message?: string } | string) : null;
      setError(lang === 'en' ? (typeof data === 'string' ? data : data?.message ?? k.generic) : k.generic);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="legal-page">
      <header className="legal-header">
        <div className="container legal-header-inner">
          <a href="/" className="navbar-brand">
            {brand}
          </a>
          <LangSwitch />
          <a href="/" className="legal-back">
            {lang === 'en' ? 'Back to website' : 'ویب سائٹ پر واپس'}
          </a>
        </div>
      </header>
      <main className="container legal-body">
        <h1>{k.title}</h1>
        {done ? (
          <div className="cancel-done" role="status">
            <p>
              <strong>{done.already ? k.already : k.done}</strong>
            </p>
            <p>
              {t.services.items[SERVICE_NAMES.indexOf(done.service as (typeof SERVICE_NAMES)[number])]?.name ?? done.service}, {formatDate(done.date, lang)} · {formatTime(done.time, lang)}
            </p>
            <p>{k.free}</p>
            <p>
              <a className="btn-default" href="/#appointment">
                <span>{k.rebook}</span>
              </a>
            </p>
          </div>
        ) : (
          <form className="cancel-form" onSubmit={onSubmit} noValidate>
            <p>{k.intro}</p>
            <label htmlFor="cx-code">{k.code}</label>
            <input id="cx-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={10} autoComplete="off" placeholder="K7M2QX" />
            <label htmlFor="cx-phone">{k.phone}</label>
            <input id="cx-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" placeholder="0345 0000000" />
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="btn-default" disabled={busy}>
              <span>{busy ? k.busy : k.btn}</span>
            </button>
            <p className="cancel-help">
              {k.lostA}
              <a href={buildWhatsAppUrl(`Hello ${brand}, I need to cancel my booking.`)} target="_blank" rel="noopener noreferrer">
                {t.booking.whatsapp}
              </a>
              {k.lostB}<a href={contact.topPhoneHref}>{contact.topPhone}</a>.
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
