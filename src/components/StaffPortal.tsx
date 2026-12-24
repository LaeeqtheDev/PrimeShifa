import { useEffect, useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import type { DocType, StaffRole } from '../../convex/staffRules';
import { MAX_FILE_BYTES } from '../../convex/staffRules';
import { useLang } from '../i18n';
import { api, filesUrl } from '../lib/convex';
import { business } from '../site/facts';
import { DOC_WORDS, reasonIn } from '../site/staffWords';
import { AppBar } from './AppBar';
import { Icon } from './Icon';

type DocState = { type: DocType; required: boolean; status: 'missing' | 'pending' | 'approved' | 'rejected' | 'expired'; reason?: string };
type Portal = { firstName: string; role: StaffRole; consented: boolean; submittedAt?: number; canWork: boolean; docs: DocState[] };

const T = {
  en: {
    title: 'Your documents', bad: 'This link does not work any more', badText: 'Links stop after 30 days, or when a newer one is sent. Ask Prime Shifa for a new link.', ask: 'Ask on WhatsApp',
    hello: (n: string) => `Hello ${n}`, consentText: 'Before you start work, we need photos of a few documents. You can take them with this phone.',
    consentA: 'Only the owner of Prime Shifa can open them. We use them to check who you are and that you are qualified, and delete them when you stop working with us. ', privacy: 'Privacy Policy', agree: 'I agree, start',
    count: (a: number, b: number) => `${a} of ${b} sent`, needed: 'Needed', optional: 'If you have them',
    add: 'Add photo', change: 'Change', again: 'Send again', sending: 'Sending', sent: 'Sent, being checked', approved: 'Approved', rejected: 'Please send again', expired: 'This has run out. Send the new one.',
    submit: 'I have sent everything', submitted: 'Thank you, we have your documents', submittedText: 'We will check them and message you on WhatsApp. If something needs a new photo, it will show here.',
    fix: 'Some documents need a new photo', ready: 'You are cleared for work', readyText: 'All your documents are approved. We will send your visits on WhatsApp.',
    errors: { big: 'This file is over 8 MB. Take a photo instead.', format: 'This file type does not work. Use a photo (JPG or PNG) or a PDF.', link: 'This link has expired. Ask us for a new one.', approved: 'This one is already approved.', net: 'It did not send. Check your internet and try again.' } as Record<string, string>,
  },
  ur: {
    title: 'آپ کے کاغذات', bad: 'یہ لنک اب کام نہیں کرتا', badText: 'لنک 30 دن بعد، یا نیا لنک آنے پر بند ہو جاتا ہے۔ پرائم شفا سے نیا لنک مانگ لیں۔', ask: 'واٹس ایپ پر پوچھیں',
    hello: (n: string) => `السلام علیکم ${n}`, consentText: 'کام شروع کرنے سے پہلے ہمیں آپ کے چند کاغذات کی تصویریں چاہییں۔ آپ اسی فون سے تصویر لے سکتے ہیں۔',
    consentA: 'یہ تصویریں صرف پرائم شفا کے مالک دیکھ سکتے ہیں۔ ہم ان سے آپ کی شناخت اور تعلیم کی جانچ کرتے ہیں، اور کام چھوڑنے پر انہیں مٹا دیتے ہیں۔ ', privacy: 'پرائیویسی پالیسی', agree: 'مجھے منظور ہے، شروع کریں',
    count: (a: number, b: number) => `${b} میں سے ${a} بھیج دیے`, needed: 'ضروری', optional: 'اگر موجود ہوں',
    add: 'تصویر لگائیں', change: 'بدلیں', again: 'دوبارہ بھیجیں', sending: 'بھیجا جا رہا ہے', sent: 'مل گیا، جانچ جاری ہے', approved: 'منظور', rejected: 'دوبارہ بھیجیں', expired: 'اس کی تاریخ ختم ہو گئی ہے۔ نیا بھیجیں۔',
    submit: 'میں نے سب بھیج دیا', submitted: 'شکریہ، آپ کے کاغذات مل گئے', submittedText: 'ہم جانچ کر کے واٹس ایپ پر بتائیں گے۔ اگر کسی کی نئی تصویر چاہیے ہوئی تو یہیں نظر آ جائے گی۔',
    fix: 'کچھ کاغذات کی نئی تصویر چاہیے', ready: 'آپ کام شروع کر سکتے ہیں', readyText: 'آپ کے تمام کاغذات منظور ہو گئے ہیں۔ وزٹ کی تفصیل ہم واٹس ایپ پر بھیجیں گے۔',
    errors: { big: 'یہ فائل 8 ایم بی سے بڑی ہے۔ اس کی جگہ تصویر لیں۔', format: 'یہ فائل نہیں چلتی۔ تصویر (JPG یا PNG) یا PDF بھیجیں۔', link: 'یہ لنک ختم ہو گیا ہے۔ ہم سے نیا لنک مانگیں۔', approved: 'یہ پہلے ہی منظور ہو چکا ہے۔', net: 'نہیں بھیجا جا سکا۔ انٹرنیٹ دیکھ کر دوبارہ کوشش کریں۔' } as Record<string, string>,
  },
};

/** Phone photos are 4 to 12 MB. Shrinking them first saves the nurse's data and still leaves small print readable. */
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close();
    return await new Promise((res) => c.toBlob((b) => res(b && b.size < file.size ? b : file), 'image/jpeg', 0.84));
  } catch {
    return file; // the server says so if it cannot use it
  }
}

function upload(key: string, type: DocType, body: Blob, onPct: (n: number) => void): Promise<string> {
  return new Promise((res) => {
    const x = new XMLHttpRequest();
    x.open('POST', `${filesUrl}/staff/upload?type=${type}`);
    x.setRequestHeader('x-staff-key', key);
    x.setRequestHeader('content-type', 'application/octet-stream');
    x.upload.onprogress = (e) => { if (e.lengthComputable) onPct(Math.round((e.loaded / e.total) * 100)); };
    x.onload = () => { try { res((JSON.parse(x.responseText) as { code: string }).code); } catch { res('net'); } };
    x.onerror = () => res('net');
    x.send(body);
  });
}

export default function StaffPortal() {
  const { lang } = useLang();
  const t = T[lang];
  const key = window.location.pathname.split('/')[2] ?? '';
  const p = useQuery(api.staff.portal, { key }) as Portal | null | undefined;
  const consent = useMutation(api.staff.portalConsent);
  const submit = useMutation(api.staff.portalSubmit);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { document.title = `${t.title} | ${business.short}`; }, [t]);

  const act = async (f: () => Promise<unknown>) => {
    setBusy(true);
    setErr('');
    try { await f(); window.scrollTo(0, 0); } catch { setErr(t.errors.net); } finally { setBusy(false); }
  };

  let body;
  if (p === undefined) body = <div className="st-wait"><i /><i /><i /></div>;
  else if (p === null) {
    body = (
      <>
        <h1>{t.bad}</h1><p>{t.badText}</p>
        <a className="btn btn--wa" href={`https://wa.me/${business.whatsapp}?text=${encodeURIComponent('Hello Prime Shifa, my documents link has expired. Please send a new one. My name is: ')}`}><Icon name="whatsapp" size={20} filled /> {t.ask}</a>
      </>
    );
  } else if (!p.consented) {
    body = (
      <>
        <h1>{t.hello(p.firstName)}</h1>
        <p className="screen__lead">{t.consentText}</p>
        <ul className="ticks">{p.docs.filter((d) => d.required).map((d) => <li key={d.type}>{DOC_WORDS[lang].docs[d.type].name}</li>)}</ul>
        <p>{t.consentA}<a className="link" href="/privacy" target="_blank" rel="noopener">{t.privacy}</a></p>
        {err && <p className="admin-error" role="alert">{err}</p>}
        <button type="button" className="btn btn--wa" disabled={busy} onClick={() => void act(() => consent({ key }))}>{t.agree}</button>
      </>
    );
  } else {
    const req = p.docs.filter((d) => d.required);
    const opt = p.docs.filter((d) => !d.required);
    const sent = req.filter((d) => d.status === 'pending' || d.status === 'approved').length;
    const all = sent === req.length;
    const toFix = p.docs.some((d) => d.status === 'rejected' || d.status === 'expired');
    const done = p.canWork || (!!p.submittedAt && all && !toFix);
    body = (
      <>
        <h1>{p.canWork ? t.ready : toFix ? t.fix : done ? t.submitted : t.title}</h1>
        {done ? <p className="screen__lead">{p.canWork ? t.readyText : t.submittedText}</p> : (
          <div className="po-count"><p>{t.count(sent, req.length)}</p><progress max={req.length} value={sent} /></div>
        )}
        <h2>{t.needed}</h2>
        <ul className="po-list">{req.map((d) => <Slot key={d.type} d={d} k={key} />)}</ul>
        {!done && (
          <>
            {err && <p className="admin-error" role="alert">{err}</p>}
            <button type="button" className="btn btn--wa po-send" disabled={!all || busy} onClick={() => void act(() => submit({ key }))}>{t.submit}</button>
          </>
        )}
        {opt.length > 0 && <><h2>{t.optional}</h2><ul className="po-list">{opt.map((d) => <Slot key={d.type} d={d} k={key} />)}</ul></>}
      </>
    );
  }
  return <div className="screen"><AppBar /><main className="screen__body">{body}</main></div>;
}

function Slot({ d, k }: { d: DocState; k: string }) {
  const { lang } = useLang();
  const t = T[lang];
  const w = DOC_WORDS[lang].docs[d.type];
  const [pct, setPct] = useState<number | null>(null);
  const [err, setErr] = useState('');
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setErr('');
    setPct(0);
    const blob = await shrink(file);
    const code = blob.size > MAX_FILE_BYTES ? 'big' : await upload(k, d.type, blob, setPct);
    setPct(null);
    if (code !== 'ok') setErr(t.errors[code] ?? t.errors.net);
  };
  const bad = d.status === 'rejected' || d.status === 'expired';
  return (
    <li className={`po ${d.status === 'approved' ? 'is-ok' : d.status === 'pending' ? 'is-new' : bad ? 'is-bad' : ''}`}>
      <div>
        <b>{w.name}</b>
        <small>{pct !== null ? `${t.sending} ${pct}%` : d.status === 'missing' ? w.hint : d.status === 'pending' ? t.sent : d.status === 'approved' ? t.approved : d.status === 'expired' ? t.expired : `${t.rejected}: `}{pct === null && d.status === 'rejected' && <span dir="auto">{reasonIn(lang, d.reason)}</span>}</small>
        {err && <small className="po-err" role="alert">{err}</small>}
      </div>
      {d.status !== 'approved' && (
        <label className={`btn ${d.status === 'pending' ? 'btn--line' : ''}`} aria-disabled={pct !== null}>
          <Icon name="camera" size={20} /> {d.status === 'missing' ? t.add : bad ? t.again : t.change}
          <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" disabled={pct !== null} aria-label={`${d.status === 'missing' ? t.add : t.change}: ${w.name}`} onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
      )}
    </li>
  );
}
