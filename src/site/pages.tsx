import type { ReactNode } from 'react';
import { ROLE_LABEL, STAFF_ROLES, requiredDocs } from '../../convex/staffRules';
import { DOC_WORDS } from './staffWords';
import { MONTH_DAYS, areas, business, physioSession, procedureVisit, rupees, shiftRates, tests, waLink, type Lang } from './facts';
import { guides, type Guide } from './guides';
import { bySlug, priceOf, priceOnRequest, services, type Service } from './services';

export const href = (lang: Lang, path: string) => (lang === 'ur' ? `/ur${path === '/' ? '' : path}` : path);

/* ---------- words used by the shell and shared parts ---------- */
const W = {
  en: {
    skip: 'Skip to the content', menu: 'Menu', prices: 'Prices', services: 'Services', guides: 'Guides', about: 'About', contact: 'Contact', join: 'Work with us', book: 'Book a visit',
    whatsapp: 'WhatsApp', call: 'Call', other: 'اردو', home: 'Home',
    hours: 'Open 24 hours, 7 days a week', emergency: 'Prime Shifa is not an emergency service. In an emergency call 1122 or go to the nearest hospital.',
    privacy: 'Privacy Policy', terms: 'Terms', cancel: 'Cancel a booking', madeBy: 'Website managed by',
    from: 'from', byAppointment: 'by appointment', dependsOnArea: 'depends on your area',
    staff: 'Staff at your home', visits: 'Single visits', tests: 'Tests at home',
    final: 'Final charges depend on the service and the patient’s location. We confirm them before the visit.',
  },
  ur: {
    skip: 'مواد پر جائیں', menu: 'مینو', prices: 'ریٹ', services: 'خدمات', guides: 'رہنمائی', about: 'ہمارے بارے میں', contact: 'رابطہ', join: 'ہمارے ساتھ کام کریں', book: 'وزٹ بُک کریں',
    whatsapp: 'واٹس ایپ', call: 'کال کریں', other: 'English', home: 'ہوم',
    hours: 'چوبیس گھنٹے، ہفتے کے ساتوں دن', emergency: 'پرائم شفا ایمرجنسی سروس نہیں ہے۔ ایمرجنسی میں 1122 پر کال کریں یا قریبی ہسپتال جائیں۔',
    privacy: 'پرائیویسی پالیسی', terms: 'شرائط', cancel: 'بکنگ منسوخ کریں', madeBy: 'ویب سائٹ کا انتظام',
    from: 'سے', byAppointment: 'وقت لے کر', dependsOnArea: 'علاقے کے مطابق',
    staff: 'گھر پر اسٹاف', visits: 'ایک وزٹ', tests: 'گھر پر ٹیسٹ',
    final: 'حتمی رقم خدمت اور مریض کے علاقے پر منحصر ہے۔ ہم وزٹ سے پہلے بتا دیتے ہیں۔',
  },
} as const;
export const words = (lang: Lang) => W[lang];

const Num = ({ children }: { children: ReactNode }) => <bdi dir="ltr" className="num">{children}</bdi>;
const fromPrice = (n: number, lang: Lang) => (lang === 'en' ? <>from <Num>{rupees(n)}</Num></> : <><Num>{rupees(n)}</Num> سے</>);

const WaIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.93 9.93 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.07.9.92-2.99-.2-.31a8.2 8.2 0 1 1 6.83 3.73Zm4.5-6.14c-.25-.12-1.46-.72-1.68-.8-.23-.09-.39-.13-.56.12-.16.25-.63.8-.78.96-.14.17-.29.19-.53.07a6.7 6.7 0 0 1-3.35-2.93c-.25-.44.25-.4.72-1.35.08-.16.04-.3-.02-.43l-.76-1.82c-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.66.31c-.22.25-.86.84-.86 2.06 0 1.21.88 2.38 1 2.55.13.16 1.74 2.65 4.2 3.72 1.57.68 2.18.73 2.96.62.48-.07 1.46-.6 1.67-1.18.2-.57.2-1.07.14-1.17-.06-.11-.22-.17-.47-.3Z" />
  </svg>
);

/* ---------- shell ---------- */
export function Shell({ lang, path, alt, bare, children }: { lang: Lang; path: string; alt?: string; bare?: boolean; children: ReactNode }) {
  const w = W[lang];
  const h = (p: string) => href(lang, p);
  const nav: [string, string][] = [
    [h('/prices'), w.prices], [h('/services'), w.services], ...(lang === 'en' ? ([['/guides', w.guides]] as [string, string][]) : []), [h('/about'), w.about], [h('/contact'), w.contact], [h('/join'), w.join],
  ];
  return (
    <>
      <a className="skip" href="#main">{w.skip}</a>
      <header className="top">
        <div className="wrap top__in">
          <a className="top__logo" href={h('/')} aria-label={`${business.name}, ${w.home}`}>
            <img src="/brand/logo.svg" alt="" width={202} height={60} />
          </a>
          <nav className="top__nav" aria-label={w.menu}>
            {nav.slice(0, -1).map(([to, label]) => <a key={to} href={to} aria-current={to === path ? 'page' : undefined}>{label}</a>)}
          </nav>
          {alt && <a className="top__lang" href={alt} hrefLang={lang === 'en' ? 'ur' : 'en'} lang={lang === 'en' ? 'ur' : 'en'}>{w.other}</a>}
          <a className="btn btn--wa top__wa" href={waLink(lang === 'en' ? 'Hello Prime Shifa, I need care at home. My area is: ' : 'السلام علیکم پرائم شفا، مجھے گھر پر دیکھ بھال چاہیے۔ میرا علاقہ: ')}><WaIcon /><span>{w.whatsapp}</span></a>
          <details className="menu">
            <summary aria-label={w.menu}><i /><i /></summary>
            <nav aria-label={w.menu}>
              {nav.map(([to, label]) => <a key={to} href={to}>{label}</a>)}
              <a href={h('/book')}>{w.book}</a>
              <a href={`tel:${business.phone.tel}`}>{w.call} <Num>{business.phone.show}</Num></a>
            </nav>
          </details>
        </div>
      </header>
      <main id="main">{children}</main>
      {!bare && <Footer lang={lang} path={path} />}
    </>
  );
}

function Footer({ lang, path }: { lang: Lang; path: string }) {
  const w = W[lang];
  const h = (p: string) => href(lang, p);
  const group = (g: Service['group']) => services.filter((s) => s.group === g);
  return (
    <footer className="foot">
      <div className="wrap foot__in">
        <div className="foot__who">
          <img src="/brand/logo-white.svg" alt={business.name} width={296} height={88} loading="lazy" />
          <address>
            {business.street}<br />{business.city} {business.postcode}
          </address>
          <p>
            <a href={`tel:${business.phone.tel}`}><Num>{business.phone.show}</Num></a><br />
            <a href={`tel:${business.phone2.tel}`}><Num>{business.phone2.show}</Num></a><br />
            <a href={`mailto:${business.email}`} dir="ltr">{business.email}</a>
          </p>
          <p>{w.hours}</p>
        </div>
        <nav className="foot__links" aria-label={w.services}>
          {(['staff', 'visit', 'test'] as const).map((g) => (
            <div key={g}>
              <p className="foot__head">{g === 'staff' ? w.staff : g === 'visit' ? w.visits : w.tests}</p>
              <ul>{group(g).map((s) => <li key={s.slug}><a href={h(`/services/${s.slug}`)}>{s[lang].name}</a></li>)}</ul>
            </div>
          ))}
        </nav>
        <div className="foot__end">
          <p>{w.emergency}</p>
          <ul>
            <li><a href={h('/join')}>{w.join}</a></li>
            <li><a href="/cancel">{w.cancel}</a></li>
            <li><a href="/privacy">{w.privacy}</a></li>
            <li><a href="/terms">{w.terms}</a></li>
            <li><a href={business.instagram} rel="noopener">Instagram</a></li>
          </ul>
          <p className="foot__made">{w.madeBy} <a href="https://northfoundry.co" rel="noopener">North Foundry</a>{path === href(lang, '/') && <span lang="en" dir="ltr">. Photograph: <a href="https://commons.wikimedia.org/wiki/File:Holding_my_grandmother%27s_hand_when_she_was_87_and_I_was_27.jpg" rel="noopener">Levi Clancy</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener">CC BY-SA 4.0</a></span>}</p>
        </div>
      </div>
    </footer>
  );
}

/* ---------- shared parts ---------- */
const WHO = {
  en: { 'icu-nurse': 'an ICU nurse', 'registered-nurse': 'a registered nurse', 'patient-caretaker': 'a caretaker' },
  ur: { 'icu-nurse': 'آئی سی یو نرس', 'registered-nurse': 'رجسٹرڈ نرس', 'patient-caretaker': 'کیئر ٹیکر' },
} as const;
const DAYS = [1, 2, 3, 5, 7, 10, 15, 30];

/** The editable sentence. Works without script as a plain form that opens the booking page. */
function AskLine({ lang, who = 'registered-nurse' }: { lang: Lang; who?: string }) {
  const en = lang === 'en';
  const rate = shiftRates.find((r) => r.slug === who) ?? shiftRates[1];
  const Who = (
    <span className="pick"><select name="who" defaultValue={rate.slug} aria-label={en ? 'Who you need' : 'کون چاہیے'}>
      {shiftRates.map((r) => <option key={r.slug} value={r.slug} data-h12={r.h12} data-h24={r.h24} data-booking={bySlug(r.slug)!.booking}>{WHO[lang][r.slug]}</option>)}
    </select></span>
  );
  const Hours = (
    <span className="pick"><select name="hours" defaultValue="12" aria-label={en ? 'Hours a day' : 'روزانہ گھنٹے'}>
      <option value="12">{en ? '12 hours' : '12 گھنٹے'}</option>
      <option value="24">{en ? '24 hours' : '24 گھنٹے'}</option>
    </select></span>
  );
  const Days = (
    <span className="pick"><select name="days" defaultValue="7" aria-label={en ? 'Number of days' : 'کتنے دن'}>
      {DAYS.map((d) => <option key={d} value={d}>{en ? `${d} ${d === 1 ? 'day' : 'days'}` : `${d} دن`}</option>)}
    </select></span>
  );
  return (
    <form className="ask" data-ask data-lang={lang} action={href(lang, '/book')}>
      <p className="ask__line">
        {en ? <>I need {Who} for {Hours} a day, for {Days}.</> : <>مجھے {Who} چاہیے، روزانہ {Hours}، {Days} کے لیے۔</>}
      </p>
      <p className="ask__sum">
        <output data-total aria-live="polite"><Num>{rupees(rate.h12 * 7)}</Num></output>
        <span data-daily>{en ? <><Num>{rupees(rate.h12)}</Num> a day</> : <><Num>{rupees(rate.h12)}</Num> روزانہ</>}</span>
      </p>
      <div className="ask__do">
        <a className="btn btn--wa" data-wa href={waLink('')}><WaIcon />{en ? 'Send this on WhatsApp' : 'واٹس ایپ پر بھیجیں'}</a>
        <a className="btn btn--line" data-book href={href(lang, '/book')}>{W[lang].book}</a>
      </div>
      <p className="ask__note">{W[lang].final}</p>
    </form>
  );
}

function ShiftTable({ lang, only }: { lang: Lang; only?: string }) {
  const en = lang === 'en';
  const rows = shiftRates.filter((r) => !only || r.slug === only);
  const cell = (label: string, n: number, big?: boolean) => <td data-label={label} className={big ? 'is-big' : ''}><Num>{rupees(n)}</Num></td>;
  const L = en ? ['12 hours', '24 hours', '30 days of 12 hours', '30 days of 24 hours'] : ['12 گھنٹے', '24 گھنٹے', '30 دن، روزانہ 12 گھنٹے', '30 دن، روزانہ 24 گھنٹے'];
  return (
    <table className="shift">
      <caption className="sr-only">{en ? 'Rates for nurses and caretakers at home in Lahore' : 'لاہور میں گھر پر نرس اور کیئر ٹیکر کے ریٹ'}</caption>
      <thead><tr><th scope="col">{en ? 'Staff' : 'اسٹاف'}</th>{L.map((l) => <th scope="col" key={l}>{l}</th>)}</tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.slug}>
            <th scope="row"><a href={href(lang, `/services/${r.slug}`)}>{bySlug(r.slug)![lang].name}</a></th>
            {cell(L[0], r.h12, true)}{cell(L[1], r.h24, true)}{cell(L[2], r.h12 * MONTH_DAYS)}{cell(L[3], r.h24 * MONTH_DAYS)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function TestTable({ lang, slug }: { lang: Lang; slug?: string }) {
  const en = lang === 'en';
  return (
    <table className="tests">
      <caption className="sr-only">{en ? 'Starting prices for medical tests at home in Lahore' : 'لاہور میں گھر پر ٹیسٹ کے ابتدائی ریٹ'}</caption>
      <thead className="sr-only"><tr><th scope="col">{en ? 'Test' : 'ٹیسٹ'}</th><th scope="col">{en ? 'Starting price' : 'ابتدائی ریٹ'}</th><th scope="col">{en ? 'Availability' : 'دستیابی'}</th></tr></thead>
      <tbody>
        {tests.filter((t) => !slug || t.slug === slug).map((t) => (
          <tr key={t.id}>
            <th scope="row">{slug ? t[lang] : <a href={href(lang, `/services/${t.slug}`)}>{t[lang]}</a>}</th>
            <td className="tests__p">{fromPrice(t.from, lang)}</td>
            <td className="tests__n">{t.appointment ? W[lang].byAppointment : W[lang].dependsOnArea}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function VisitTable({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  const rows: [string, string, ReactNode][] = en
    ? [
        ['injections-iv-drip', 'Injection, IV drip or NG tube visit', <><Num>{rupees(procedureVisit.from)}</Num> to <Num>{rupees(procedureVisit.to)}</Num></>],
        ['physiotherapy', 'Physiotherapy session, male or female', <Num>{rupees(physioSession)}</Num>],
        ['wound-dressing', 'Wound dressing, stitch removal', 'Price on WhatsApp'],
        ['catheter-ng-tube-care', 'Foley catheter care', 'Price on WhatsApp'],
        ['doctor-home-visit', 'Doctor or consultant visit', 'By appointment'],
        ['mother-baby-care', 'Mother and baby care, babysitter', 'Price on WhatsApp'],
      ]
    : [
        ['injections-iv-drip', 'انجکشن، ڈرپ یا این جی ٹیوب کی وزٹ', <><Num>{rupees(procedureVisit.from)}</Num> سے <Num>{rupees(procedureVisit.to)}</Num></>],
        ['physiotherapy', 'فزیوتھراپی سیشن، مرد یا خاتون', <Num>{rupees(physioSession)}</Num>],
        ['wound-dressing', 'زخم کی ڈریسنگ، ٹانکے کھولنا', 'ریٹ واٹس ایپ پر'],
        ['catheter-ng-tube-care', 'فولی کیتھیٹر کی دیکھ بھال', 'ریٹ واٹس ایپ پر'],
        ['doctor-home-visit', 'ڈاکٹر یا کنسلٹنٹ کی وزٹ', 'وقت لے کر'],
        ['mother-baby-care', 'ماں اور بچے کی دیکھ بھال، بے بی سٹر', 'ریٹ واٹس ایپ پر'],
      ];
  return (
    <table className="tests">
      <caption className="sr-only">{en ? 'Prices for single visits at home in Lahore' : 'لاہور میں ایک وزٹ کے ریٹ'}</caption>
      <thead className="sr-only"><tr><th scope="col">{en ? 'Visit' : 'وزٹ'}</th><th scope="col">{en ? 'Price' : 'ریٹ'}</th></tr></thead>
      <tbody>{rows.map(([slug, name, price]) => <tr key={slug}><th scope="row"><a href={href(lang, `/services/${slug}`)}>{name}</a></th><td className="tests__p">{price}</td></tr>)}</tbody>
    </table>
  );
}

export function Faq({ items }: { items: readonly (readonly [string, string])[] }) {
  return <div className="faq">{items.map(([q, a]) => <details key={q}><summary><h3>{q}</h3></summary><p>{a}</p></details>)}</div>;
}

function Checks({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  const list: [string, string][] = en
    ? [
        ['CNIC', 'Both sides, matched to the person'],
        ['Police certificate', 'For everyone who enters a patient’s home'],
        ['PNMC licence', 'For nurses, and it must be in date'],
        ['Degree or diploma', 'For nurses, physiotherapists and technicians'],
        ['Hospital experience letter', 'For ICU nurses'],
      ]
    : [
        ['شناختی کارڈ', 'دونوں طرف، اور شخص سے ملا کر'],
        ['پولیس سرٹیفکیٹ', 'ہر اس فرد کے لیے جو مریض کے گھر جائے'],
        ['پی این ایم سی لائسنس', 'نرسوں کے لیے، اور تاریخ باقی ہو'],
        ['ڈگری یا ڈپلومہ', 'نرس، فزیوتھراپسٹ اور ٹیکنیشن کے لیے'],
        ['ہسپتال کا تجربہ لیٹر', 'آئی سی یو نرسوں کے لیے'],
      ];
  return (
    <section className="checks" id="checks">
      <div className="wrap checks__in">
        <h2>{en ? 'Nobody starts until their papers are checked' : 'کاغذات کی جانچ سے پہلے کوئی کام شروع نہیں کرتا'}</h2>
        <ol>{list.map(([t, d]) => <li key={t}><strong>{t}</strong><span>{d}</span></li>)}</ol>
      </div>
    </section>
  );
}

function Reviews({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  const r = business.reviews;
  return (
    <section className="rev">
      <div className="wrap rev__in">
        <p className="rev__n"><Num>{r.rating}</Num></p>
        <div>
          <h2>{en ? `${r.count} people have reviewed us on Google` : `گوگل پر ${r.count} لوگوں نے ریویو دیا`}</h2>
          <figure>
            <blockquote lang="en" dir="ltr">
              <p>I have used Prime Shifa Home Care &amp; Nursing Services three times, and every time my experience has been excellent. Their staff is highly professional, well-trained, cooperative, and punctual.</p>
            </blockquote>
            <figcaption>{en ? 'Atif Bhatti, Google review, December 2026' : 'عاطف بھٹی، گوگل ریویو، دسمبر 2026'}</figcaption>
          </figure>
          <p><a className="link" href={business.mapsUrl} rel="noopener">{en ? 'Read the reviews on Google' : 'گوگل پر ریویو پڑھیں'}</a></p>
          <p className="fine">{en ? `Rating checked in ${r.checked.en}.` : `ریٹنگ ${r.checked.ur} میں دیکھی گئی۔`}</p>
        </div>
      </div>
    </section>
  );
}

export const homeFaqs: Record<Lang, [string, string][]> = {
  en: [
    ['How much does a nurse at home cost in Lahore?', 'With Prime Shifa a registered nurse is Rs. 3,500 for 12 hours and an ICU nurse is Rs. 4,500. A caretaker is Rs. 2,500. A single injection or drip visit is Rs. 1,000 to Rs. 2,500. The final charge depends on the service and your location.'],
    ['How do I book?', 'Send a WhatsApp message to 0345 4071872, call, or use the booking form. Tell us who the patient is, what they need and your area. We confirm the visit and the price with you before anyone comes.'],
    ['Can I choose a male or female nurse?', 'Yes. We have male and female nurses, caretakers and physiotherapists.'],
    ['Are you open at night?', 'Yes, 24 hours a day, 7 days a week. For an emergency call 1122, because we provide planned care and not ambulances.'],
    ['Do you work outside Lahore?', 'No. We cover Lahore only, and some services depend on the area. Send us your address and we will tell you.'],
  ],
  ur: [
    ['لاہور میں گھر پر نرس کا خرچ کتنا ہے؟', 'پرائم شفا کے ساتھ رجسٹرڈ نرس 12 گھنٹے کے لیے Rs. 3,500 اور آئی سی یو نرس Rs. 4,500 ہے۔ کیئر ٹیکر Rs. 2,500 ہے۔ انجکشن یا ڈرپ کی ایک وزٹ Rs. 1,000 سے Rs. 2,500 ہے۔ حتمی رقم خدمت اور علاقے پر منحصر ہے۔'],
    ['بکنگ کیسے کریں؟', '0345 4071872 پر واٹس ایپ کریں، کال کریں یا بکنگ فارم بھریں۔ مریض، ضرورت اور علاقہ بتا دیں۔ کسی کے آنے سے پہلے ہم وقت اور ریٹ کی تصدیق کرتے ہیں۔'],
    ['کیا مرد یا خاتون نرس چن سکتے ہیں؟', 'جی ہاں۔ نرس، کیئر ٹیکر اور فزیوتھراپسٹ مرد اور خواتین دونوں ہیں۔'],
    ['کیا رات کو بھی کھلے ہیں؟', 'جی ہاں، چوبیس گھنٹے، ہفتے کے ساتوں دن۔ ایمرجنسی میں 1122 پر کال کریں، کیونکہ ہم طے شدہ دیکھ بھال دیتے ہیں، ایمبولینس نہیں۔'],
    ['کیا لاہور سے باہر بھی آتے ہیں؟', 'نہیں، ہم صرف لاہور میں کام کرتے ہیں اور کچھ خدمات علاقے پر منحصر ہیں۔ پتہ بھیجیں، ہم بتا دیں گے۔'],
  ],
};

/* ---------- pages ---------- */
export function Home({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  const h = (p: string) => href(lang, p);
  return (
    <>
      <section className="hero">
        <div className="wrap hero__in">
          <div className="hero__say">
            <h1>{en ? 'Home nursing in Lahore, priced upfront' : 'لاہور میں گھر پر نرسنگ، ریٹ پہلے سے واضح'}</h1>
            <p>{en ? 'Nurses, caretakers, physiotherapy and X‑ray at your door, day or night.' : 'نرس، کیئر ٹیکر، فزیوتھراپی اور ایکسرے، دن رات آپ کے گھر پر۔'}</p>
          </div>
          <AskLine lang={lang} />
        </div>
      </section>

      <section className="rates">
        <div className="wrap">
          <h2>{en ? 'What a nurse or caretaker costs' : 'نرس یا کیئر ٹیکر کا خرچ'}</h2>
          <ShiftTable lang={lang} />
          <p className="under">{en ? 'Male and female staff. ' : 'مرد اور خواتین اسٹاف۔ '}<a className="link" href={h('/prices')}>{en ? 'See every price' : 'تمام ریٹ دیکھیں'}</a></p>
        </div>
      </section>

      <Checks lang={lang} />

      <section className="scan">
        <div className="wrap scan__in">
          <div>
            <h2>{en ? 'X-ray, ECG and ultrasound without the hospital trip' : 'ایکسرے، ای سی جی اور الٹراساؤنڈ، ہسپتال جائے بغیر'}</h2>
            <p>{en ? 'The machine comes to the patient’s bed. Send the doctor’s request on WhatsApp and we will offer a time.' : 'مشین مریض کے بستر تک آتی ہے۔ ڈاکٹر کی پرچی واٹس ایپ کریں، ہم وقت بتا دیں گے۔'}</p>
          </div>
          <TestTable lang={lang} />
        </div>
      </section>

      <Reviews lang={lang} />

      <section className="visits">
        <div className="wrap">
          <h2>{en ? 'When you only need one visit' : 'جب صرف ایک وزٹ چاہیے'}</h2>
          <ul className="big">
            {services.filter((s) => s.group === 'visit').map((s) => <li key={s.slug}><a href={h(`/services/${s.slug}`)}>{s[lang].name}</a></li>)}
          </ul>
        </div>
      </section>

      <section className="riaz">
        <div className="riaz__in">
          <div className="riaz__say">
            <h2>{en ? 'Founded by Riaz Ahmed, 13 years in healthcare' : 'بانی ریاض احمد، شعبۂ صحت میں 13 سال'}</h2>
            <p>{en
              ? 'Riaz worked in some of Lahore’s larger hospitals. He started Prime Shifa in Johar Town so that patients could have the same standard of nursing in their own homes.'
              : 'ریاض نے لاہور کے بڑے ہسپتالوں میں کام کیا۔ انہوں نے جوہر ٹاؤن میں پرائم شفا اس لیے شروع کیا کہ مریضوں کو وہی معیار کی نرسنگ اپنے گھر پر ملے۔'}</p>
            <p><a className="link" href={h('/about')}>{en ? 'More about Prime Shifa' : 'پرائم شفا کے بارے میں مزید'}</a></p>
          </div>
          <img className="riaz__pic" src="/photos/hands-1200.webp" srcSet="/photos/hands-720.webp 720w, /photos/hands-1200.webp 1200w, /photos/hands-1600.webp 1600w" sizes="(min-width: 60rem) 50vw, 100vw" width={1920} height={1277} loading="lazy" alt={en ? 'An older woman’s hand, with two gold rings, resting in a younger person’s hand' : 'ایک بزرگ خاتون کا ہاتھ ایک نوجوان کے ہاتھ میں'} />
        </div>
      </section>

      <Where lang={lang} />

      <section className="ques">
        <div className="wrap ques__in">
          <h2>{en ? 'Before you book' : 'بکنگ سے پہلے'}</h2>
          <Faq items={homeFaqs[lang]} />
        </div>
      </section>
    </>
  );
}

function Where({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  return (
    <section className="where" id="areas">
      <div className="wrap">
        <h2>{en ? 'From Johar Town to homes across Lahore' : 'جوہر ٹاؤن سے پورے لاہور کے گھروں تک'}</h2>
        <p className="where__areas">{areas.map((a) => a[lang]).join(en ? ', ' : '، ')}{en ? '.' : '۔'}</p>
        <p>{en ? 'Not on the list? Ask us. Some services depend on the area.' : 'آپ کا علاقہ فہرست میں نہیں؟ ہم سے پوچھ لیں۔ کچھ خدمات علاقے پر منحصر ہیں۔'} <a className="link" href={href(lang, '/contact')}>{en ? 'Address and map' : 'پتہ اور نقشہ'}</a></p>
      </div>
    </section>
  );
}

function Crumbs({ lang, trail }: { lang: Lang; trail: [string, string][] }) {
  return (
    <nav className="crumbs" aria-label={lang === 'en' ? 'You are here' : 'آپ یہاں ہیں'}>
      <ol><li><a href={href(lang, '/')}>{W[lang].home}</a></li>{trail.map(([to, name], i) => <li key={to}>{i === trail.length - 1 ? <span aria-current="page">{name}</span> : <a href={to}>{name}</a>}</li>)}</ol>
    </nav>
  );
}

function BookBand({ lang, service, name }: { lang: Lang; service?: string; name?: string }) {
  const en = lang === 'en';
  const msg = en ? `Hello Prime Shifa, I need: ${name ?? ''}. My area is: ` : `السلام علیکم پرائم شفا، مجھے چاہیے: ${name ?? ''}۔ میرا علاقہ: `;
  return (
    <div className="act">
      <a className="btn btn--wa" href={waLink(msg)}><WaIcon />{en ? 'Ask on WhatsApp' : 'واٹس ایپ پر پوچھیں'}</a>
      <a className="btn btn--line" href={`${href(lang, '/book')}${service ? `?service=${encodeURIComponent(service)}` : ''}`}>{W[lang].book}</a>
      <a className="link" href={`tel:${business.phone.tel}`}>{W[lang].call} <Num>{business.phone.show}</Num></a>
    </div>
  );
}

export function ServicePage({ lang, s }: { lang: Lang; s: Service }) {
  const en = lang === 'en';
  const t = s[lang];
  const price = priceOf(s.slug, lang);
  const isShift = shiftRates.some((r) => r.slug === s.slug);
  const hasTests = tests.some((x) => x.slug === s.slug);
  const more = services.filter((x) => x.group === s.group && x.slug !== s.slug);
  return (
    <>
      <section className="lead">
        <div className="wrap lead__in">
          <Crumbs lang={lang} trail={[[href(lang, '/services'), W[lang].services], [href(lang, `/services/${s.slug}`), t.name]]} />
          <h1>{en ? `${t.name}${/home/i.test(t.name) ? '' : ' at home'} in Lahore` : `لاہور میں ${/گھر/.test(t.name) ? '' : 'گھر پر '}${t.name}`}</h1>
          <p className="lead__price">{price ? <bdi>{price}</bdi> : priceOnRequest(lang)}</p>
          <BookBand lang={lang} service={s.booking} name={t.name} />
        </div>
      </section>
      <div className="wrap doc">
        <div className="doc__main">
          <p className="doc__answer">{t.answer}</p>
          <h2>{t.doesHead}</h2>
          <ul className="ticks">{t.does.map((d) => <li key={d}>{d}</li>)}</ul>
          <p className="know">{t.know}</p>
          {(isShift || hasTests) && <h2>{en ? 'Price' : 'ریٹ'}</h2>}
          {isShift && <ShiftTable lang={lang} only={s.slug} />}
          {hasTests && <TestTable lang={lang} slug={s.slug} />}
          {(isShift || hasTests) && <p className="fine">{W[lang].final} {en ? `Prices as of ${business.priceDate.en}.` : `ریٹ ${business.priceDate.ur} کے مطابق۔`}</p>}
          <h2>{en ? 'Questions families ask' : 'گھر والوں کے سوالات'}</h2>
          <Faq items={t.faqs} />
        </div>
        <aside className="doc__side">
          <h2>{en ? 'Also at home' : 'گھر پر یہ بھی'}</h2>
          <ul>{more.map((m) => <li key={m.slug}><a href={href(lang, `/services/${m.slug}`)}>{m[lang].name}</a></li>)}</ul>
        </aside>
      </div>
      {s.group !== 'test' && <Checks lang={lang} />}
    </>
  );
}

function PageHead({ lang, trail, title, text, children }: { lang: Lang; trail: [string, string][]; title: string; text: string; children?: ReactNode }) {
  return (
    <section className="lead">
      <div className="wrap lead__in">
        <Crumbs lang={lang} trail={trail} />
        <h1>{title}</h1>
        <p className="lead__text">{text}</p>
        {children}
      </div>
    </section>
  );
}

export function ServicesPage({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  return (
    <>
      <PageHead lang={lang} trail={[[href(lang, '/services'), W[lang].services]]} title={en ? 'Care and tests we bring to your home' : 'دیکھ بھال اور ٹیسٹ، آپ کے گھر پر'} text={en ? 'Pick what the patient needs. Every page shows the price or tells you how to get it.' : 'مریض کی ضرورت چنیں۔ ہر صفحے پر ریٹ یا ریٹ لینے کا طریقہ لکھا ہے۔'} />
      <div className="wrap index">
        {(['staff', 'visit', 'test'] as const).map((g) => (
          <section key={g}>
            <h2>{g === 'staff' ? W[lang].staff : g === 'visit' ? W[lang].visits : W[lang].tests}</h2>
            <ul>
              {services.filter((s) => s.group === g).map((s) => (
                <li key={s.slug}><a href={href(lang, `/services/${s.slug}`)}>{s[lang].name}</a><span>{priceOf(s.slug, lang) ?? (en ? 'Price on WhatsApp' : 'ریٹ واٹس ایپ پر')}</span></li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

export const priceFaqs: Record<Lang, [string, string][]> = {
  en: [
    ['Is the monthly rate cheaper than the daily rate?', 'No. A month is 30 shifts at the same daily rate, so you can check the sum yourself.'],
    ['What can change the final charge?', 'The service, the patient’s condition and how far your home is. We tell you the final figure on WhatsApp before the visit, and nobody comes until you agree.'],
    ['Do I pay on the website?', 'No. Booking online reserves a time and takes no money.'],
  ],
  ur: [
    ['کیا ماہانہ ریٹ روزانہ سے کم ہے؟', 'نہیں۔ مہینہ 30 شفٹوں کا ہے اور ریٹ وہی رہتا ہے، اس لیے حساب آپ خود دیکھ سکتے ہیں۔'],
    ['حتمی رقم کن باتوں سے بدلتی ہے؟', 'خدمت، مریض کی حالت اور گھر کے فاصلے سے۔ ہم وزٹ سے پہلے واٹس ایپ پر حتمی رقم بتاتے ہیں، اور آپ کی ہاں کے بغیر کوئی نہیں آتا۔'],
    ['کیا ویب سائٹ پر ادائیگی کرنی ہوگی؟', 'نہیں۔ آن لائن بکنگ صرف وقت محفوظ کرتی ہے، پیسے نہیں لیتی۔'],
  ],
};

export function PricesPage({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  return (
    <>
      <PageHead lang={lang} trail={[[href(lang, '/prices'), W[lang].prices]]} title={en ? 'Home nursing prices in Lahore' : 'لاہور میں گھر پر نرسنگ کے ریٹ'} text={en ? `A nurse at home is Rs. 3,500 for 12 hours, an ICU nurse Rs. 4,500 and a caretaker Rs. 2,500. Prices as of ${business.priceDate.en}.` : `گھر پر نرس 12 گھنٹے کے لیے Rs. 3,500، آئی سی یو نرس Rs. 4,500 اور کیئر ٹیکر Rs. 2,500۔ ریٹ ${business.priceDate.ur} کے مطابق۔`} />
      <div className="wrap pricing">
        <section><h2>{W[lang].staff}</h2><ShiftTable lang={lang} /></section>
        <section className="pricing__pair">
          <div><h2>{W[lang].visits}</h2><VisitTable lang={lang} /></div>
          <div><h2>{W[lang].tests}</h2><TestTable lang={lang} /></div>
        </section>
        <p className="under">{W[lang].final}</p>
      </div>
      <section className="hero hero--short"><div className="wrap hero__in"><h2>{en ? 'Work out your own total' : 'اپنا حساب خود لگائیں'}</h2><AskLine lang={lang} who="patient-caretaker" /></div></section>
      <section className="ques"><div className="wrap ques__in"><h2>{en ? 'About these prices' : 'ریٹ کے بارے میں'}</h2><Faq items={priceFaqs[lang]} /></div></section>
    </>
  );
}

export function AboutPage({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  return (
    <>
      <PageHead lang={lang} trail={[[href(lang, '/about'), W[lang].about]]} title={en ? 'Riaz Ahmed and Prime Shifa' : 'ریاض احمد اور پرائم شفا'} text={en ? 'A home nursing service from Johar Town, founded by someone who has worked in the city’s hospitals.' : 'جوہر ٹاؤن کی ہوم نرسنگ سروس، جس کے بانی نے خود شہر کے ہسپتالوں میں کام کیا ہے۔'} />
      <div className="wrap doc">
        <div className="doc__main">
          {en ? (
            <>
              <p className="doc__answer">Prime Shifa Home Care Nursing Service sends nurses, caretakers, physiotherapists and diagnostic staff to homes in Lahore. Riaz Ahmed founded it after 13 years in healthcare, including work in some of the city’s larger hospitals.</p>
              <h2>Why it exists</h2>
              <p>Many patients leave hospital still needing dressings, injections or someone awake beside them at night. Families then look for a nurse through friends, without knowing the price or who will come. Prime Shifa puts both on the table first: the rate is on this website, and staff send us their papers before they start.</p>
              <h2>What we do not do</h2>
              <p>We are not an ambulance or an emergency service. In an emergency call 1122. We do not change a doctor’s treatment, and our nurses give only medicines a doctor has prescribed.</p>
            </>
          ) : (
            <>
              <p className="doc__answer">پرائم شفا ہوم کیئر نرسنگ سروس لاہور کے گھروں میں نرس، کیئر ٹیکر، فزیوتھراپسٹ اور ٹیسٹ کرنے والا عملہ بھیجتا ہے۔ اس کی بنیاد ریاض احمد نے شعبۂ صحت میں 13 سال کام کے بعد رکھی، جس میں شہر کے بڑے ہسپتالوں کا تجربہ بھی شامل ہے۔</p>
              <h2>یہ سروس کیوں شروع کی</h2>
              <p>بہت سے مریض ہسپتال سے گھر آ جاتے ہیں مگر انہیں پٹی، انجکشن یا رات کو کسی کے جاگنے کی ضرورت رہتی ہے۔ گھر والے جاننے والوں سے نرس ڈھونڈتے ہیں اور نہ ریٹ کا پتہ ہوتا ہے، نہ یہ کہ کون آئے گا۔ پرائم شفا دونوں باتیں پہلے بتاتا ہے: ریٹ اس ویب سائٹ پر ہیں، اور اسٹاف کام سے پہلے اپنے کاغذات جمع کراتا ہے۔</p>
              <h2>ہم کیا نہیں کرتے</h2>
              <p>ہم ایمبولینس یا ایمرجنسی سروس نہیں ہیں۔ ایمرجنسی میں 1122 پر کال کریں۔ ہم ڈاکٹر کا علاج نہیں بدلتے، اور ہماری نرسیں صرف ڈاکٹر کی لکھی ہوئی دوا دیتی ہیں۔</p>
            </>
          )}
          <BookBand lang={lang} />
        </div>
      </div>
      <Checks lang={lang} />
      <Reviews lang={lang} />
    </>
  );
}

export function ContactPage({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  return (
    <>
      <PageHead lang={lang} trail={[[href(lang, '/contact'), W[lang].contact]]} title={en ? 'Call, message or visit us' : 'کال کریں، پیغام بھیجیں یا تشریف لائیں'} text={W[lang].hours}>
        <BookBand lang={lang} />
      </PageHead>
      <div className="wrap reach">
        <dl>
          <div><dt>{en ? 'Phone and WhatsApp' : 'فون اور واٹس ایپ'}</dt><dd><a href={`tel:${business.phone.tel}`}><Num>{business.phone.show}</Num></a></dd></div>
          <div><dt>{en ? 'Second number' : 'دوسرا نمبر'}</dt><dd><a href={`tel:${business.phone2.tel}`}><Num>{business.phone2.show}</Num></a></dd></div>
          <div><dt>{en ? 'Email' : 'ای میل'}</dt><dd><a href={`mailto:${business.email}`} dir="ltr">{business.email}</a></dd></div>
          <div><dt>{en ? 'Address' : 'پتہ'}</dt><dd><address dir="ltr">{business.street}, {business.city} {business.postcode}</address><a className="link" href={business.mapsUrl} rel="noopener">{en ? 'Open in Google Maps' : 'گوگل میپس میں کھولیں'}</a></dd></div>
        </dl>
        <iframe title={en ? 'Map of Prime Shifa in Johar Town' : 'جوہر ٹاؤن میں پرائم شفا کا نقشہ'} loading="lazy" referrerPolicy="no-referrer" src="https://www.google.com/maps?q=Prime+Shifa+Home+Care+Nursing+Service+Johar+Town+Lahore&output=embed" />
      </div>
      <Where lang={lang} />
    </>
  );
}

/** Pages whose middle is an app (booking, join). The words around it are real HTML; the form loads after. */
export function AppSlot({ lang, app, title, text, children }: { lang: Lang; app: string; title: string; text: string; children?: ReactNode }) {
  return (
    <>
      <section className="lead lead--tight"><div className="wrap lead__in"><h1>{title}</h1><p className="lead__text">{text}</p></div></section>
      <div className="wrap slot">
        <div id="app" data-app={app}>
          <div className="wait" aria-hidden="true"><i /><i /><i /><i /></div>
          <noscript><p>{lang === 'en' ? 'This form needs JavaScript. You can book on WhatsApp or by phone: ' : 'اس فارم کے لیے جاوا اسکرپٹ ضروری ہے۔ آپ واٹس ایپ یا فون پر بُک کر سکتے ہیں: '}{business.phone.show}</p></noscript>
        </div>
        {children}
      </div>
    </>
  );
}

export function JoinPage({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  return (
    <AppSlot lang={lang} app="join" title={en ? 'Nursing jobs at Prime Shifa' : 'پرائم شفا میں نرسنگ کی نوکری'} text={en ? 'For ICU nurses, registered nurses, caretakers, physiotherapists and technicians in Lahore. Send your details; we reply on WhatsApp.' : 'لاہور میں آئی سی یو نرس، رجسٹرڈ نرس، کیئر ٹیکر، فزیوتھراپسٹ اور ٹیکنیشن کے لیے۔ اپنی معلومات بھیجیں، ہم واٹس ایپ پر جواب دیں گے۔'}>
      <aside className="papers">
        <h2>{en ? 'Papers you will need' : 'کون سے کاغذات چاہییں'}</h2>
        <p>{en ? 'You do not send these now. If we ask you to join, you get a private link and can take the photos with your phone.' : 'یہ ابھی نہیں بھیجنے۔ اگر ہم نے آپ کو بلایا تو ایک نجی لنک ملے گا، جہاں آپ فون سے تصویریں لے کر بھیج سکتے ہیں۔'}</p>
        <dl>{STAFF_ROLES.map((r) => <div key={r}><dt>{en ? ROLE_LABEL[r] : DOC_WORDS.ur.roles[r]}</dt><dd>{requiredDocs(r).filter((d) => d !== 'cnic-back').map((d) => (d === 'cnic-front' ? (en ? 'CNIC' : 'شناختی کارڈ') : DOC_WORDS[lang].docs[d].name)).join(en ? ', ' : '، ')}</dd></div>)}</dl>
      </aside>
    </AppSlot>
  );
}

export function GuidesPage() {
  return (
    <>
      <PageHead lang="en" trail={[['/guides', 'Guides']]} title="Guides for families in Lahore" text="Short answers to what people ask us on the phone before they book." />
      <div className="wrap index"><section><ul>{guides.map((g) => <li key={g.slug}><a href={`/guides/${g.slug}`}>{g.h1}</a><span>{g.description}</span></li>)}</ul></section></div>
    </>
  );
}

export function GuidePage({ g }: { g: Guide }) {
  return (
    <>
      <PageHead lang="en" trail={[['/guides', 'Guides'], [`/guides/${g.slug}`, g.crumb]]} title={g.h1} text={g.byline} />
      <article className="wrap doc"><div className="doc__main">{g.body}<BookBand lang="en" /></div></article>
    </>
  );
}

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <>
      <section className="lead lead--tight"><div className="wrap lead__in"><h1>{title}</h1><p className="lead__text">Last updated: {updated}</p></div></section>
      <div className="wrap doc"><div className="doc__main legal">{children}</div></div>
    </>
  );
}

export function NotFoundPage() {
  return (
    <PageHead lang="en" trail={[]} title="We could not find that page" text="The address may have changed when we rebuilt the website. یہ صفحہ نہیں ملا۔">
      <div className="act"><a className="btn btn--line" href="/">Go to the home page</a><a className="link" href="/services">See all services</a></div>
    </PageHead>
  );
}
