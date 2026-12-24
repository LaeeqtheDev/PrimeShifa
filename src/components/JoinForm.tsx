import { useRef, useState, type FormEvent } from 'react';
import { ConvexError } from 'convex/values';
import { useMutation } from 'convex/react';
import { normalizePhone, toAsciiDigits } from '../../convex/shared';
import { STAFF_ROLES, type StaffRole } from '../../convex/staffRules';
import { useLang } from '../i18n';
import { api } from '../lib/convex';
import { DOC_WORDS } from '../site/staffWords';

const T = {
  en: {
    name: 'Full name', phone: 'WhatsApp number', role: 'Your work', rolePh: 'Choose one', gender: 'Gender', female: 'Female', male: 'Male', area: 'Area you live in', areaPh: 'For example Township', years: 'Years of experience',
    consentA: 'I agree that Prime Shifa keeps these details to contact me about work. See the ', privacy: 'Privacy Policy', send: 'Send my details', sending: 'Sending…',
    done: 'We have your details', doneText: 'If there is work for you, we will message this number on WhatsApp and send you a link for your documents.',
    err: { name: 'Enter your full name.', phone: 'Enter a Pakistani number, like 0345 1234567.', role: 'Choose your work.', gender: 'Choose one.', area: 'Enter your area.', experienceYears: 'Enter a number from 0 to 60.', consent: 'Tick the box so we can contact you.', net: 'It did not send. Try again, or message us on WhatsApp.', LIMIT: 'We are getting many requests. Please message us on WhatsApp instead.', BOT: 'Please wait a moment and press the button again.' } as Record<string, string>,
  },
  ur: {
    name: 'پورا نام', phone: 'واٹس ایپ نمبر', role: 'آپ کا کام', rolePh: 'منتخب کریں', gender: 'جنس', female: 'خاتون', male: 'مرد', area: 'رہائش کا علاقہ', areaPh: 'مثلاً ٹاؤن شپ', years: 'تجربہ (سال)',
    consentA: 'مجھے منظور ہے کہ پرائم شفا کام کے سلسلے میں رابطے کے لیے یہ معلومات رکھے۔ دیکھیں ', privacy: 'پرائیویسی پالیسی', send: 'میری معلومات بھیجیں', sending: 'بھیجا جا رہا ہے…',
    done: 'آپ کی معلومات مل گئیں', doneText: 'آپ کے لیے کام ہوا تو ہم اسی نمبر پر واٹس ایپ کریں گے اور کاغذات کے لیے لنک بھیجیں گے۔',
    err: { name: 'اپنا پورا نام لکھیں۔', phone: 'پاکستانی نمبر لکھیں، مثلاً 0345 1234567۔', role: 'اپنا کام منتخب کریں۔', gender: 'ایک منتخب کریں۔', area: 'اپنا علاقہ لکھیں۔', experienceYears: '0 سے 60 تک کا عدد لکھیں۔', consent: 'رابطے کی اجازت کے لیے نشان لگائیں۔', net: 'نہیں بھیجا جا سکا۔ دوبارہ کوشش کریں یا ہمیں واٹس ایپ کریں۔', LIMIT: 'اس وقت بہت سی درخواستیں آ رہی ہیں۔ براہِ کرم واٹس ایپ کریں۔', BOT: 'تھوڑا رک کر دوبارہ بٹن دبائیں۔' } as Record<string, string>,
  },
};

export default function JoinForm() {
  const { lang } = useLang();
  const t = T[lang];
  const apply = useMutation(api.staff.apply);
  const opened = useRef(Date.now());
  const [f, setF] = useState({ name: '', phone: '', role: '', gender: '', area: '', years: '', consent: false, hp: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f, v: string | boolean) => { setF((x) => ({ ...x, [k]: v })); setErrors((e) => ({ ...e, [k === 'years' ? 'experienceYears' : k]: '', form: '' })); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const years = Number(toAsciiDigits(f.years));
    const bad: Record<string, string> = {};
    if (f.name.trim().length < 2) bad.name = t.err.name;
    if (!normalizePhone(f.phone)) bad.phone = t.err.phone;
    if (!f.role) bad.role = t.err.role;
    if (!f.gender) bad.gender = t.err.gender;
    if (f.area.trim().length < 2) bad.area = t.err.area;
    if (!f.years.trim() || !Number.isInteger(years) || years < 0 || years > 60) bad.experienceYears = t.err.experienceYears;
    if (!f.consent) bad.consent = t.err.consent;
    setErrors(bad);
    if (Object.keys(bad).length) return document.getElementById(`jn-${Object.keys(bad)[0]}`)?.focus();
    setBusy(true);
    try {
      await apply({ name: f.name, phone: f.phone, role: f.role, gender: f.gender as 'female' | 'male', area: f.area, experienceYears: years, consent: true, website: f.hp, fillMs: Date.now() - opened.current });
      setDone(true);
    } catch (x) {
      const d = x instanceof ConvexError ? (x.data as { code?: string; field?: string }) : {};
      setErrors({ [d.field ?? 'form']: t.err[d.field ?? d.code ?? 'net'] ?? t.err.net });
    } finally {
      setBusy(false);
    }
  };

  if (done) return <div className="done" role="status"><h2>{t.done}</h2><p>{t.doneText}</p></div>;
  const err = (k: string) => errors[k] && <span className="form-error" role="alert" id={`jn-${k}-e`}>{errors[k]}</span>;
  const at = (k: string) => ({ id: `jn-${k}`, 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `jn-${k}-e` : undefined });
  return (
    <form className="booking-form" onSubmit={submit} noValidate>
      <div className="form-grid">
        <div className="form-group"><label htmlFor="jn-name">{t.name}</label><input {...at('name')} autoComplete="name" value={f.name} onChange={(e) => set('name', e.target.value)} />{err('name')}</div>
        <div className="form-group"><label htmlFor="jn-phone">{t.phone}</label><input {...at('phone')} type="tel" dir="ltr" autoComplete="tel" placeholder="0345 0000000" value={f.phone} onChange={(e) => set('phone', e.target.value)} />{err('phone')}</div>
        <div className="form-group"><label htmlFor="jn-role">{t.role}</label><select {...at('role')} value={f.role} onChange={(e) => set('role', e.target.value)}><option value="" disabled>{t.rolePh}</option>{STAFF_ROLES.map((r: StaffRole) => <option key={r} value={r}>{DOC_WORDS[lang].roles[r]}</option>)}</select>{err('role')}</div>
        <div className="form-group"><label htmlFor="jn-gender">{t.gender}</label><select {...at('gender')} value={f.gender} onChange={(e) => set('gender', e.target.value)}><option value="" disabled>{t.rolePh}</option><option value="female">{t.female}</option><option value="male">{t.male}</option></select>{err('gender')}</div>
        <div className="form-group"><label htmlFor="jn-area">{t.area}</label><input {...at('area')} placeholder={t.areaPh} value={f.area} onChange={(e) => set('area', e.target.value)} />{err('area')}</div>
        <div className="form-group"><label htmlFor="jn-experienceYears">{t.years}</label><input {...at('experienceYears')} inputMode="numeric" dir="ltr" value={f.years} onChange={(e) => set('years', e.target.value)} />{err('experienceYears')}</div>
      </div>
      <div className="consent"><label><input {...at('consent')} type="checkbox" checked={f.consent} onChange={(e) => set('consent', e.target.checked)} /><span>{t.consentA}<a href="/privacy">{t.privacy}</a>.</span></label>{err('consent')}</div>
      <input className="hp" name="hp_j3k" tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.hp} onChange={(e) => set('hp', e.target.value)} />
      {errors.form && <p className="form-banner" role="alert">{errors.form}</p>}
      <div className="form-actions"><button type="submit" className="btn" disabled={busy}>{busy ? t.sending : t.send}</button></div>
    </form>
  );
}
