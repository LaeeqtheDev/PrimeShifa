import { Faq, Num, ShiftTable, Where, fromPrice, homeFaqs, href, words } from './pages';
import { business, gallery, reviewTopics, reviews, shiftRates, tests, waLink, type Lang } from './facts';
import { LINE, PHOTO, bySlug, services, shortPrice } from './services';

export const WaIcon = ({ size = 20 }: { size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.93 9.93 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.07.9.92-2.99-.2-.31a8.2 8.2 0 1 1 6.83 3.73Zm4.5-6.14c-.25-.12-1.46-.72-1.68-.8-.23-.09-.39-.13-.56.12-.16.25-.63.8-.78.96-.14.17-.29.19-.53.07a6.7 6.7 0 0 1-3.35-2.93c-.25-.44.25-.4.72-1.35.08-.16.04-.3-.02-.43l-.76-1.82c-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.66.31c-.22.25-.86.84-.86 2.06 0 1.21.88 2.38 1 2.55.13.16 1.74 2.65 4.2 3.72 1.57.68 2.18.73 2.96.62.48-.07 1.46-.6 1.67-1.18.2-.57.2-1.07.14-1.17-.06-.11-.22-.17-.47-.3Z" />
  </svg>
);

export const Stars = () => (
  <svg className="stars" viewBox="0 0 120 24" width="80" height="16" fill="currentColor" aria-hidden="true">
    {[0, 1, 2, 3, 4].map((i) => <path key={i} transform={`translate(${i * 24} 0)`} d="m12 2 3 6.3 6.900.900-5.100 4.700 1.400 6.900L12 17.400l-6.200 3.400 1.400-6.900L2.100 9.200 9 8.300Z" />)}
  </svg>
);

/** Opens the booking form on this page with the care already chosen. A plain link when scripts are off. */
function BookButton({ lang, service, children, className = 'btn' }: { lang: Lang; service: string; children: React.ReactNode; className?: string }) {
  return <a className={className} href={`${href(lang, '/book')}?service=${encodeURIComponent(service)}`} data-book-now={service}>{children}</a>;
}

export function Reviews({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  const r = business.reviews;
  return (
    <section className="rev stack" id="reviews">
      <div className="wrap rev__in">
        <div className="rev__sum">
          <h2>{en ? 'What families say about us on Google' : 'گوگل پر گھر والے ہمارے بارے میں کیا کہتے ہیں'}</h2>
          <p className="rev__n"><Num>{r.rating}</Num><span><Stars />{en ? `${r.count} Google reviews` : `گوگل پر ${r.count} ریویو`}</span></p>
          <p>{en ? 'People mention these most:' : 'لوگ سب سے زیادہ ان باتوں کا ذکر کرتے ہیں:'}</p>
          <ul className="rev__topics">{reviewTopics.map((t) => <li key={t.en}>{t[lang]} <b>{t.n}</b></li>)}</ul>
          <div className="rev__do">
            <a className="btn btn--light" href={business.mapsUrl} rel="noopener">{en ? 'Read all reviews' : 'تمام ریویو پڑھیں'}</a>
          </div>
        </div>
        <ul className="rev__list" tabIndex={0} aria-label={en ? 'Google reviews' : 'گوگل ریویو'}>
          {reviews.map((x, i) => (
            <li key={x.name}>
              <figure>
                <blockquote lang="en" dir="ltr"><p>{x.text}</p></blockquote>
                <figcaption><i data-tone={i} aria-hidden="true">{x.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</i><span><b dir="ltr">{x.name}</b>{en ? `Google review, ${x.when.en}` : `گوگل ریویو، ${x.when.ur}`}</span></figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// solo: the odd one out in a row of three, so it takes a full row on phones
const TILES: { slug: string; tone: string; size: 'wide' | 'third' | 'short'; cut?: boolean; solo?: boolean }[] = [
  { slug: 'registered-nurse', tone: 'blue', size: 'wide', cut: true },
  { slug: 'patient-caretaker', tone: 'peach', size: 'wide' },
  { slug: 'icu-nurse', tone: 'navy', size: 'third' },
  { slug: 'elder-care', tone: 'butter', size: 'third' },
  { slug: 'physiotherapy', tone: 'mint', size: 'third', solo: true },
  { slug: 'tests', tone: 'sky', size: 'wide' },
  { slug: 'injections-iv-drip', tone: 'green', size: 'wide' },
  { slug: 'mother-baby-care', tone: 'rose', size: 'third' },
  { slug: 'post-surgery-care', tone: 'sky', size: 'third' },
  { slug: 'doctor-home-visit', tone: 'peach', size: 'third', solo: true },
  { slug: 'wound-dressing', tone: 'mint', size: 'short' },
  { slug: 'catheter-ng-tube-care', tone: 'butter', size: 'short' },
];
const TEST_BOOKING: Record<string, string> = { xray: 'Digital X-Ray', ecg: 'ECG', eeg: 'EEG', us: 'Ultrasound', doppler: 'Ultrasound Doppler', echo: 'Echocardiography', holter: 'Holter Monitoring' };

function TestsTile({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  return (
    <li className="tone tone--sky tone--wide tone--tests">
      <div className="tone__say">
        <h3>{en ? 'Tests at home' : 'گھر پر ٹیسٹ'}</h3>
        <p>{en ? 'The machine comes to the patient’s bed. Tap a test to book it.' : 'مشین مریض کے بستر تک آتی ہے۔ بُک کرنے کے لیے ٹیسٹ پر ٹیپ کریں۔'}</p>
        <ul>{tests.map((t) => <li key={t.id}><BookButton lang={lang} service={TEST_BOOKING[t.id]} className="tone__test"><span>{t[lang]}<b>{fromPrice(t.from, lang)}</b></span><i>{en ? 'Book' : 'بُک کریں'}</i></BookButton></li>)}</ul>
      </div>
    </li>
  );
}

/** Every bookable service as a coloured panel. */
export function ServiceTiles({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  return (
    <ul className="tones">
      {TILES.map((t) => {
        if (t.slug === 'tests') return <TestsTile key="tests" lang={lang} />;
        const s = bySlug(t.slug)!;
        return (
          <li key={t.slug} className={`tone tone--${t.tone} tone--${t.size} ${t.cut ? 'has-person' : ''} ${t.solo ? 'is-solo' : ''}`}>
            <div className="tone__say">
              <h3><a href={href(lang, `/services/${s.slug}`)}>{s[lang].name}</a></h3>
              <p>{LINE[s.slug][lang]}</p>
              <div className="tone__do"><BookButton lang={lang} service={s.booking} className="btn tone__btn">{en ? 'Book' : 'بُک کریں'}</BookButton><b>{shortPrice(s.booking, lang)}</b></div>
            </div>
            <div className="tone__pic">
              {t.cut
                ? <img src="/photos/nurse-stand.webp" alt="" width={760} height={1390} loading="lazy" />
                : <img src={`/photos/${PHOTO[s.slug]}-s.webp`} srcSet={`/photos/${PHOTO[s.slug]}-s.webp 720w, /photos/${PHOTO[s.slug]}.webp 1400w`} sizes={t.size === 'wide' ? '(min-width: 60rem) 42vw, 90vw' : '(min-width: 60rem) 28vw, 46vw'} alt="" width={1400} height={933} loading="lazy" />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function Home({ lang }: { lang: Lang }) {
  const en = lang === 'en';
  const h = (p: string) => href(lang, p);
  const w = words(lang);
  const steps: [string, string][] = en
    ? [['Pick the care and a time', 'Free times are shown live, so there are no clashes.'], ['We confirm on WhatsApp', 'You hear the final price before anyone comes.'], ['We come to your home', 'Pay after you agree. Nothing is charged online.']]
    : [['خدمت اور وقت چنیں', 'خالی وقت سامنے نظر آتے ہیں، اس لیے ٹکراؤ نہیں ہوتا۔'], ['ہم واٹس ایپ پر تصدیق کرتے ہیں', 'کسی کے آنے سے پہلے آپ کو حتمی رقم بتا دی جاتی ہے۔'], ['ہم آپ کے گھر آتے ہیں', 'آن لائن کوئی رقم نہیں لی جاتی۔']];
  return (
    <>
      <section className="hero">
        <div className="wrap hero__in">
          <div className="hero__say">
            <h1>{en ? 'Kind, professional nursing at\u00a0home in\u00a0Lahore' : 'لاہور میں گھر پر مہربان اور ماہر نرسنگ'}</h1>
            <p>{en ? 'Nurses, caretakers, physiotherapy, X\u2011ray and ECG at your door. Pick a time and we confirm on WhatsApp.' : 'نرس، کیئر ٹیکر، فزیوتھراپی، ایکسرے اور ای سی جی آپ کے دروازے پر۔ وقت چنیں، ہم واٹس ایپ پر تصدیق کریں گے۔'}</p>
            <a className="hero__rate" href="#reviews"><Stars /><span><Num>{business.reviews.rating}</Num> {en ? `from ${business.reviews.count} Google reviews` : `گوگل پر ${business.reviews.count} ریویو`}</span></a>
          </div>
          <img className="hero__pic" src="/photos/visit.webp" srcSet="/photos/visit-m.webp 800w, /photos/visit.webp 1500w" sizes="(min-width: 60rem) 50vw, 100vw" alt={en ? 'A smiling nurse checking an older man at home on his sofa' : 'مسکراتی نرس گھر پر ایک بزرگ کا معائنہ کرتے ہوئے'} width={1500} height={1000} {...{ fetchpriority: 'high' }} />
          <form className="quick" data-quick action={h('/book')}>
            <div className="quick__field">
              <span id="q-care">{en ? 'What do you need?' : 'کیا چاہیے؟'}</span>
              <select name="service" defaultValue="Registered Nurse" aria-labelledby="q-care" data-picker>
                {(['staff', 'visit', 'test'] as const).map((g) => (
                  <optgroup key={g} label={g === 'staff' ? w.staff : g === 'visit' ? w.visits : w.tests}>
                    {services.filter((s) => s.group === g).map((s) => <option key={s.slug} value={s.booking} data-note={shortPrice(s.booking, lang)}>{s[lang].name}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="quick__field" role="group" aria-labelledby="q-day">
              <span id="q-day">{en ? 'When?' : 'کب؟'}</span>
              <div className="seg">
                <button type="button" data-in="0" aria-pressed="true">{en ? 'Today' : 'آج'}</button>
                <button type="button" data-in="1" aria-pressed="false">{en ? 'Tomorrow' : 'کل'}</button>
                <button type="button" data-in="" aria-pressed="false">{en ? 'Later' : 'بعد میں'}</button>
              </div>
            </div>
            <button className="btn btn--wa" type="submit">{en ? 'See free times' : 'خالی وقت دیکھیں'}</button>
          </form>
        </div>
      </section>

      <section className="facts stack">
        <ul className="wrap facts__in">
          {(en
            ? [['Open 24/7', 'Any day, any hour'], ['Male and female staff', 'You choose'], ['Prices shown', 'Nurse Rs. 3,500 for 12 hours'], ['13 years', 'Founder’s healthcare experience']]
            : [['چوبیس گھنٹے', 'کسی بھی دن، کسی بھی وقت'], ['مرد اور خواتین اسٹاف', 'انتخاب آپ کا'], ['ریٹ سامنے', 'نرس 12 گھنٹے Rs. 3,500'], ['13 سال', 'بانی کا شعبۂ صحت میں تجربہ']]
          ).map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}
        </ul>
      </section>

      <section className="serv stack" id="services">
        <div className="wrap">
          <div className="serv__head">
            <h2>{en ? 'What can we help with?' : 'ہم کس کام میں مدد کریں؟'}</h2>
            <p>{en ? 'Everything here can be booked now. Open a card to read more.' : 'یہاں ہر خدمت ابھی بُک ہو سکتی ہے۔ مزید پڑھنے کے لیے کارڈ کھولیں۔'}</p>
          </div>
          <ServiceTiles lang={lang} />
          <p className="serv__ask">{en ? 'Not sure what the patient needs?' : 'سمجھ نہیں آ رہا مریض کو کیا چاہیے؟'} <a className="link" href={waLink(en ? 'Hello Prime Shifa, please help me choose. The patient: ' : 'السلام علیکم پرائم شفا، مجھے مشورہ چاہیے۔ مریض: ')}>{en ? 'Ask us on WhatsApp' : 'واٹس ایپ پر ہم سے پوچھیں'}</a></p>
        </div>
      </section>

      <Reviews lang={lang} />

      <section className="book stack" id="appointment">
        <div className="wrap book__in">
          <div className="book__say">
            <h2>{en ? 'Book your visit' : 'اپنی وزٹ بُک کریں'}</h2>
            <ol>{steps.map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}</ol>
            <p>{en ? 'Prefer to talk?' : 'بات کرنا چاہتے ہیں؟'} <a className="link" href={`tel:${business.phone.tel}`}>{w.call} <Num>{business.phone.show}</Num></a></p>
          </div>
          <div id="app" data-app="book"><div className="wait" aria-hidden="true"><i /><i /><i /><i /></div></div>
        </div>
      </section>

      <section className="gal stack" id="gallery">
        <div className="wrap">
          <div className="serv__head"><h2>{en ? 'Care at home looks like this' : 'گھر پر دیکھ بھال کچھ ایسی ہوتی ہے'}</h2></div>
          <ul className="gal__grid">
            {gallery.map((g, i) => (
              <li key={g.file}>
                <a href={`/photos/${g.file}.webp`} data-shot={i} data-service={g.service} data-caption={g[lang]}>
                  <img src={`/photos/${g.file === 'visit' ? 'visit-m' : `${g.file}-s`}.webp`} srcSet={g.file === 'visit' ? undefined : `/photos/${g.file}-s.webp 720w, /photos/${g.file}.webp 1400w`} sizes="(min-width: 60rem) 45vw, 90vw" alt="" width={1400} height={933} loading="lazy" />
                  <span>{g[lang]}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="fine">{en ? 'Pictures are for illustration.' : 'تصاویر صرف وضاحت کے لیے ہیں۔'}</p>
        </div>
        <dialog className="shot" aria-label={en ? 'Photo' : 'تصویر'}>
          <button type="button" className="shot__x" data-close aria-label={en ? 'Close' : 'بند کریں'}>×</button>
          <img alt="" />
          <div><p /><a className="btn btn--light" href={h('/book')} data-book-now="Registered Nurse">{en ? 'Book this care' : 'یہ خدمت بُک کریں'}</a>
            <span><button type="button" data-step="-1" aria-label={en ? 'Previous photo' : 'پچھلی تصویر'}>‹</button><button type="button" data-step="1" aria-label={en ? 'Next photo' : 'اگلی تصویر'}>›</button></span></div>
        </dialog>
      </section>

      <section className="plans stack">
        <div className="wrap">
          <h2>{en ? 'Nurse and caretaker rates' : 'نرس اور کیئر ٹیکر کے ریٹ'}</h2>
          <ShiftTable lang={lang} />
          <p className="under">{w.final} <a className="link" href={h('/prices')}>{en ? 'See every price' : 'تمام ریٹ دیکھیں'}</a></p>
          <ul className="plans__book">{shiftRates.map((r) => { const s = bySlug(r.slug)!; return <li key={r.slug}><BookButton lang={lang} service={s.booking}>{en ? `Book ${r.slug === 'icu-nurse' ? 'an ICU nurse' : r.slug === 'registered-nurse' ? 'a nurse' : 'a caretaker'}` : `${s.ur.name} بُک کریں`}</BookButton></li>; })}</ul>
        </div>
      </section>

      <section className="riaz stack">
        <div className="wrap riaz__in">
          <img className="riaz__pic" src="/photos/care.webp" width={900} height={599} loading="lazy" alt={en ? 'An older woman’s hand resting in a younger person’s hand' : 'ایک بزرگ خاتون کا ہاتھ ایک نوجوان کے ہاتھ میں'} />
          <div className="riaz__say">
            <h2>{en ? 'Care led by 13 years of healthcare experience' : 'شعبۂ صحت میں 13 سال کے تجربے کی رہنمائی'}</h2>
            <p>{en ? 'Riaz Ahmed founded Prime Shifa after working in some of Lahore’s larger, best-equipped hospitals. He started it to bring the same standard of nursing to families in their own homes.' : 'ریاض احمد نے لاہور کے بڑے اور بہترین سہولتوں والے ہسپتالوں میں کام کرنے کے بعد پرائم شفا کی بنیاد رکھی، تاکہ وہی معیارِ نرسنگ خاندانوں کو اپنے گھر پر ملے۔'}</p>
            <p><a className="link" href={h('/about')}>{en ? 'About Riaz and Prime Shifa' : 'ریاض اور پرائم شفا کے بارے میں'}</a></p>
          </div>
        </div>
      </section>

      <Where lang={lang} />

      <section className="ques stack"><div className="wrap ques__in"><h2>{en ? 'Questions families ask' : 'گھر والوں کے سوالات'}</h2><Faq items={homeFaqs[lang]} /></div></section>
    </>
  );
}
