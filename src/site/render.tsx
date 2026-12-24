/**
 * Turns every public page into finished HTML at build time, so Google, ChatGPT and a phone on slow data
 * all get the words and prices straight away. Used by scripts/prerender.mjs (build) and vite.config.ts (dev).
 */
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MONTH_DAYS, areas, business, physioSession, procedureVisit, rupees, shiftRates, tests, type Lang } from './facts';
import { guides } from './guides';
import { LEGAL_UPDATED, Privacy, Terms } from './legal';
import { AboutPage, AppSlot, ContactPage, GuidePage, GuidesPage, JoinPage, LegalPage, NotFoundPage, PricesPage, ServicePage, ServicesPage, Shell, homeFaqs, href, priceFaqs } from './pages';
import { Home } from './home';
import { bySlug, priceOf, services, type Service } from './services';

type Page = {
  path: string;
  lang: Lang;
  title: string;
  description: string;
  body: ReactNode;
  /** path of the same page in the other language */
  alt?: string;
  app?: boolean;
  noindex?: boolean;
  /** the booking form is on this page, but its code loads only when the visitor gets near it */
  lazyApp?: boolean;
  schema?: object[];
  /** hide footer (app screens) */
  bare?: boolean;
};

const id = (site: string, k: string) => `${site}/#${k}`;

function businessSchema(site: string) {
  const offer = (name: string, slug: string, spec: object) => ({
    '@type': 'Offer', priceCurrency: 'PKR', url: `${site}/services/${slug}`, itemOffered: { '@type': 'Service', name }, priceSpecification: { priceCurrency: 'PKR', ...spec },
  });
  return {
    '@context': 'https://schema.org',
    '@type': ['MedicalBusiness', 'LocalBusiness'],
    '@id': id(site, 'business'),
    name: business.name,
    alternateName: [business.short, 'Prime Shifa Home Care', 'پرائم شفا'],
    description: 'Home nursing in Lahore: ICU nurses, registered nurses, caretakers, physiotherapy, injections, wound dressing, and X-ray, ECG and ultrasound at home.',
    url: `${site}/`,
    logo: `${site}/brand/logo-512.png`,
    image: `${site}/og-image.jpg`,
    telephone: [business.phone.schema, business.phone2.schema],
    email: business.email,
    priceRange: `${rupees(procedureVisit.from)} - ${rupees(25000)}`,
    currenciesAccepted: 'PKR',
    address: { '@type': 'PostalAddress', streetAddress: business.street, addressLocality: business.city, addressRegion: 'Punjab', postalCode: business.postcode, addressCountry: 'PK' },
    hasMap: business.mapsUrl,
    sameAs: [business.instagram],
    areaServed: [{ '@type': 'City', name: 'Lahore' }, ...areas.map((a) => ({ '@type': 'Place', name: `${a.en}, Lahore` }))],
    openingHoursSpecification: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '00:00', closes: '23:59' },
    founder: { '@type': 'Person', name: business.founder, jobTitle: 'Founder' },
    knowsLanguage: ['en', 'ur'],
    hasOfferCatalog: {
      '@type': 'OfferCatalog', name: 'Home nursing and diagnostics',
      itemListElement: [
        ...shiftRates.flatMap((r) => [
          offer(`${bySlug(r.slug)!.en.name}, 12-hour shift at home`, r.slug, { '@type': 'UnitPriceSpecification', price: r.h12, unitText: '12-hour shift' }),
          offer(`${bySlug(r.slug)!.en.name}, 24 hours at home`, r.slug, { '@type': 'UnitPriceSpecification', price: r.h24, unitText: '24 hours' }),
        ]),
        offer('Injection, IV drip or NG tube visit at home', 'injections-iv-drip', { '@type': 'PriceSpecification', minPrice: procedureVisit.from, maxPrice: procedureVisit.to }),
        offer('Physiotherapy session at home', 'physiotherapy', { '@type': 'UnitPriceSpecification', price: physioSession, unitText: 'session' }),
        ...tests.map((t) => offer(`${t.en} at home`, t.slug, { '@type': 'PriceSpecification', minPrice: t.from })),
      ],
    },
  };
}

const faqSchema = (items: readonly (readonly [string, string])[], lang: Lang) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: lang,
  mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});
const crumbs = (site: string, trail: [string, string][]) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: trail.map(([p, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${site}${p}` })),
});
const serviceSchema = (site: string, s: Service, lang: Lang) => ({
  '@context': 'https://schema.org', '@type': 'Service', name: s[lang].name, serviceType: s.en.name, description: s[lang].answer, inLanguage: undefined,
  url: `${site}${href(lang, `/services/${s.slug}`)}`, provider: { '@id': id(site, 'business') }, areaServed: { '@type': 'City', name: 'Lahore' }, termsOfService: `${site}/terms`,
});

function pages(site: string): Page[] {
  const both = (path: string, make: (lang: Lang) => Omit<Page, 'path' | 'lang' | 'alt'>): Page[] =>
    (['en', 'ur'] as const).map((lang) => ({ ...make(lang), lang, path: href(lang, path), alt: href(lang === 'en' ? 'ur' : 'en', path) }));
  const home = (lang: Lang): [string, string] => [href(lang, '/'), lang === 'en' ? 'Home' : 'ہوم'];
  const t = <T,>(lang: Lang, en: T, ur: T) => (lang === 'en' ? en : ur);
  const biz = businessSchema(site);

  return [
    ...both('/', (l) => ({
      title: t(l, 'Home Nursing in Lahore with Prices | Prime Shifa', 'لاہور میں گھر پر نرسنگ اور ریٹ | پرائم شفا'),
      description: t(l, 'Nurses at home in Lahore from Rs. 3,500 for 12 hours, caretakers from Rs. 2,500, plus physiotherapy, X-ray and ECG. Open 24/7. Book on WhatsApp.', 'لاہور میں گھر پر نرس Rs. 3,500 اور کیئر ٹیکر Rs. 2,500 سے، 12 گھنٹے کے لیے۔ فزیوتھراپی، ایکسرے اور ای سی جی بھی۔ چوبیس گھنٹے۔ واٹس ایپ پر بُک کریں۔'),
      body: <Home lang={l} />, lazyApp: true,
      schema: [biz, { '@context': 'https://schema.org', '@type': 'WebSite', '@id': id(site, 'website'), name: business.short, url: `${site}/`, inLanguage: ['en', 'ur'], publisher: { '@id': id(site, 'business') } }, faqSchema(homeFaqs[l], l)],
    })),
    ...both('/prices', (l) => ({
      title: t(l, 'Home Nursing Prices in Lahore (2026) | Prime Shifa', 'لاہور میں ہوم نرسنگ کے ریٹ 2026 | پرائم شفا'),
      description: t(l, 'Every Prime Shifa price: nurse Rs. 3,500, ICU nurse Rs. 4,500 and caretaker Rs. 2,500 for 12 hours, plus monthly, physiotherapy and test prices.', 'پرائم شفا کے تمام ریٹ: 12 گھنٹے کے لیے نرس Rs. 3,500، آئی سی یو نرس Rs. 4,500، کیئر ٹیکر Rs. 2,500، ماہانہ، فزیوتھراپی اور ٹیسٹ کے ریٹ۔'),
      body: <PricesPage lang={l} />,
      schema: [biz, faqSchema(priceFaqs[l], l), crumbs(site, [home(l), [href(l, '/prices'), t(l, 'Prices', 'ریٹ')]])],
    })),
    ...both('/services', (l) => ({
      title: t(l, 'Home Healthcare Services in Lahore | Prime Shifa', 'لاہور میں گھر پر علاج کی خدمات | پرائم شفا'),
      description: t(l, 'Nurses, caretakers, physiotherapy, injections, wound dressing, doctor visits, X-ray, ECG, ultrasound and EEG at home in Lahore, with prices.', 'لاہور میں گھر پر نرس، کیئر ٹیکر، فزیوتھراپی، انجکشن، ڈریسنگ، ڈاکٹر، ایکسرے، ای سی جی، الٹراساؤنڈ اور ای ای جی، ریٹ کے ساتھ۔'),
      body: <ServicesPage lang={l} />,
      schema: [crumbs(site, [home(l), [href(l, '/services'), t(l, 'Services', 'خدمات')]])],
    })),
    ...services.flatMap((s) =>
      both(`/services/${s.slug}`, (l) => ({
        title: s[l].title, description: s[l].description,
        body: <ServicePage lang={l} s={s} />,
        schema: [serviceSchema(site, s, l), faqSchema(s[l].faqs, l), crumbs(site, [home(l), [href(l, '/services'), t(l, 'Services', 'خدمات')], [href(l, `/services/${s.slug}`), s[l].name]])],
      })),
    ),
    ...both('/about', (l) => ({
      title: t(l, 'About Riaz Ahmed and Prime Shifa, Lahore', 'ریاض احمد اور پرائم شفا، لاہور'),
      description: t(l, 'Prime Shifa was founded in Johar Town by Riaz Ahmed after 13 years in healthcare. What we do, what we do not do, and what families say.', 'پرائم شفا کی بنیاد ریاض احمد نے 13 سال کے تجربے کے بعد جوہر ٹاؤن میں رکھی۔ ہم کیا کرتے ہیں، کیا نہیں، اور گھر والے کیا کہتے ہیں۔'),
      body: <AboutPage lang={l} />, schema: [biz, crumbs(site, [home(l), [href(l, '/about'), t(l, 'About', 'ہمارے بارے میں')]])],
    })),
    ...both('/contact', (l) => ({
      title: t(l, 'Contact Prime Shifa: Johar Town, Lahore', 'پرائم شفا سے رابطہ: جوہر ٹاؤن، لاہور'),
      description: t(l, `Call or WhatsApp ${business.phone.show}, day or night. ${business.street}, ${business.city} ${business.postcode}. Map and areas we cover.`, `کال یا واٹس ایپ ${business.phone.show}، دن رات۔ جوہر ٹاؤن، لاہور۔ نقشہ اور وہ علاقے جہاں ہم آتے ہیں۔`),
      body: <ContactPage lang={l} />, schema: [biz, crumbs(site, [home(l), [href(l, '/contact'), t(l, 'Contact', 'رابطہ')]])],
    })),
    ...both('/book', (l) => ({
      title: t(l, 'Book a Home Nurse in Lahore | Prime Shifa', 'لاہور میں گھر پر نرس بُک کریں | پرائم شفا'),
      description: t(l, 'Choose the care, address, day and hour. Your time is held while we confirm on WhatsApp. No payment online.', 'خدمت، پتہ، دن اور وقت چنیں۔ واٹس ایپ پر تصدیق تک آپ کا وقت محفوظ رہتا ہے۔ آن لائن ادائیگی نہیں۔'),
      body: <AppSlot lang={l} app="book" title={t(l, 'Book a visit', 'وزٹ بُک کریں')} text={t(l, 'Pick a time and we hold it while we confirm with you on WhatsApp. You pay nothing online.', 'وقت چنیں، واٹس ایپ پر تصدیق تک ہم اسے محفوظ رکھتے ہیں۔ آن لائن کچھ ادا نہیں کرنا۔')} />,
      app: true,
    })),
    ...both('/join', (l) => ({
      title: t(l, 'Home Nursing Jobs in Lahore | Prime Shifa', 'لاہور میں ہوم نرسنگ کی نوکریاں | پرائم شفا'),
      description: t(l, 'Work as a home nurse, ICU nurse, caretaker or physiotherapist in Lahore. Send your details from your phone.', 'لاہور میں ہوم نرس، آئی سی یو نرس، کیئر ٹیکر یا فزیوتھراپسٹ کی نوکری۔ فون سے اپنی معلومات بھیجیں۔'),
      // for the team: Riaz shares this link himself, so it is not linked from the site or listed on Google
      body: <JoinPage lang={l} />, app: true, noindex: true,
    })),
    { path: '/guides', lang: 'en', title: 'Home Nursing Guides for Families in Lahore', description: 'What home nursing costs in Lahore, who to book, and how to pay less without cutting corners.', body: <GuidesPage />, schema: [crumbs(site, [home('en'), ['/guides', 'Guides']])] },
    ...guides.map((g): Page => ({
      path: `/guides/${g.slug}`, lang: 'en', title: g.title, description: g.description, body: <GuidePage g={g} />,
      schema: [
        { '@context': 'https://schema.org', '@type': 'Article', headline: g.h1, description: g.description, datePublished: g.date, dateModified: g.date, inLanguage: 'en', image: `${site}/og-image.jpg`, mainEntityOfPage: `${site}/guides/${g.slug}`, author: { '@id': id(site, 'business') }, publisher: { '@id': id(site, 'business') } },
        crumbs(site, [home('en'), ['/guides', 'Guides'], [`/guides/${g.slug}`, g.crumb]]),
      ],
    })),
    { path: '/privacy', lang: 'en', title: 'Privacy Policy | Prime Shifa', description: 'How Prime Shifa collects and protects booking details and staff documents.', body: <LegalPage title="Privacy Policy" updated={LEGAL_UPDATED}><Privacy /></LegalPage> },
    { path: '/terms', lang: 'en', title: 'Terms & Conditions | Prime Shifa', description: 'The terms for booking a home nursing visit with Prime Shifa in Lahore: fees, cancelling, and what we need from you.', body: <LegalPage title="Terms & Conditions" updated={LEGAL_UPDATED}><Terms /></LegalPage> },
    { path: '/404', lang: 'en', title: 'Page not found | Prime Shifa', description: 'This page does not exist.', body: <NotFoundPage />, noindex: true },
    // the shell for screens that are only an app: /admin, /cancel and /staff/<link>
    { path: '/app', lang: 'en', title: 'Prime Shifa', description: 'Prime Shifa', body: <div id="app" data-app="auto" />, noindex: true, app: true, bare: true },
  ];
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const json = (o: object) => JSON.stringify(o).replace(/</g, '\\u003c');

export type Assets = { site: string; app: string; css: string[]; appCss: string[]; urduCss: string[]; fonts: string[] };

function html(p: Page, site: string, a: Assets): string {
  const url = site + (p.path === '/' ? '/' : p.path);
  const enPath = p.lang === 'en' ? p.path : p.alt;
  const urPath = p.lang === 'ur' ? p.path : p.alt;
  const css = [...a.css, ...(p.app ? a.appCss : []), ...(p.lang === 'ur' ? a.urduCss : [])];
  const head = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<title>${esc(p.title)}</title>`,
    `<meta name="description" content="${esc(p.description)}">`,
    `<meta name="robots" content="${p.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1'}">`,
    `<meta name="theme-color" content="#00275D">`,
    ...(p.noindex ? [] : [
      `<link rel="canonical" href="${url}">`,
      ...(p.alt ? [`<link rel="alternate" hreflang="en-PK" href="${site}${enPath}">`, `<link rel="alternate" hreflang="ur-PK" href="${site}${urPath}">`, `<link rel="alternate" hreflang="x-default" href="${site}${enPath}">`] : []),
      `<meta property="og:type" content="${p.path.startsWith('/guides/') ? 'article' : 'website'}">`,
      `<meta property="og:site_name" content="${business.short}">`,
      `<meta property="og:locale" content="${p.lang === 'en' ? 'en_PK' : 'ur_PK'}">`,
      `<meta property="og:title" content="${esc(p.title)}">`,
      `<meta property="og:description" content="${esc(p.description)}">`,
      `<meta property="og:url" content="${url}">`,
      `<meta property="og:image" content="${site}/og-image.jpg">`,
      `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`,
      `<meta property="og:image:alt" content="Prime Shifa, home care nursing services in Lahore">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      `<meta name="geo.region" content="PK-PB">`, `<meta name="geo.placename" content="Johar Town, Lahore">`,
    ]),
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`,
    ...(p.lang === 'en' ? a.fonts : []).map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`),
    ...css.map((c) => `<link rel="stylesheet" href="${c}">`),
    `<script type="module" src="${p.bare ? a.app : a.site}"></script>`,
    ...(p.app && !p.bare ? [`<script type="module" src="${a.app}"></script>`] : []),
    ...(p.schema ?? []).map((s) => `<script type="application/ld+json">${json(s)}</script>`),
  ].join('\n    ');
  const data = p.lazyApp ? ` data-app-js="${a.app}" data-app-css="${a.appCss.join(' ')}"` : '';
  const inner = renderToStaticMarkup(p.bare ? <>{p.body}</> : <Shell lang={p.lang} path={p.path} alt={p.alt}>{p.body}</Shell>)
    .replace(/Rs\. (?=\d)/g, 'Rs.\u00a0'); // a price never splits over two lines
  return `<!doctype html>\n<html lang="${p.lang === 'en' ? 'en-PK' : 'ur'}" dir="${p.lang === 'en' ? 'ltr' : 'rtl'}">\n  <head>\n    ${head}\n  </head>\n  <body${p.bare ? ' class="is-app"' : ''}${data}>${inner}</body>\n</html>\n`;
}

/** Everything the build writes: [file path, contents]. */
export function renderSite(site: string, a: Assets): [string, string][] {
  const list = pages(site);
  const file = (p: string) => (p === '/' ? 'index.html' : p === '/404' || p === '/app' ? `${p.slice(1)}.html` : `${p.slice(1)}/index.html`);
  const out: [string, string][] = list.map((p) => [file(p.path), html(p, site, a)]);
  const open = list.filter((p) => !p.noindex);
  out.push(['sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${open.map((p) => {
    const en = p.lang === 'en' ? p.path : p.alt; const ur = p.lang === 'ur' ? p.path : p.alt;
    const alts = p.alt ? `<xhtml:link rel="alternate" hreflang="en-PK" href="${site}${en}"/><xhtml:link rel="alternate" hreflang="ur-PK" href="${site}${ur}"/>` : '';
    return `  <url><loc>${site}${p.path}</loc><lastmod>${business.priceDate.iso}</lastmod>${alts}</url>`;
  }).join('\n')}\n</urlset>\n`]);
  // search engines and AI assistants are welcome everywhere except the private screens
  out.push(['robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /cancel\nDisallow: /staff/\n\nSitemap: ${site}/sitemap.xml\n`]);
  out.push(['llms.txt', llms(site)]);
  return out;
}

/** One page for the dev server, or null when the address is not a public page. */
export function renderPath(path: string, site: string, a: Assets): string | null {
  const p = pages(site).find((x) => x.path === path);
  return p ? html(p, site, a) : null;
}

/** A plain-text summary for AI assistants (llmstxt.org). */
function llms(site: string): string {
  const line = (s: Service) => `- [${s.en.name}](${site}/services/${s.slug}): ${priceOf(s.slug, 'en') ?? 'price confirmed on WhatsApp'}`;
  return `# ${business.name}

> Home nursing and home diagnostics in Lahore, Pakistan. Open 24 hours, 7 days a week. Founded by ${business.founder}, ${business.founderYears} years in healthcare. Serves Lahore only. Not an emergency service (call 1122).

- Phone and WhatsApp: ${business.phone.tel} (second number ${business.phone2.tel})
- Address: ${business.street}, ${business.city} ${business.postcode}, Pakistan
- Book: ${site}/book
- Google reviews: ${business.reviews.rating} from ${business.reviews.count} reviews (${business.reviews.checked.en})
- Staff: male and female

## Rates (PKR, ${business.priceDate.en})

| Staff | 12 hours | 24 hours | 30 days of 12 hours | 30 days of 24 hours |
|---|---|---|---|---|
${shiftRates.map((r) => `| ${bySlug(r.slug)!.en.name} | ${rupees(r.h12)} | ${rupees(r.h24)} | ${rupees(r.h12 * MONTH_DAYS)} | ${rupees(r.h24 * MONTH_DAYS)} |`).join('\n')}

- Injection, IV drip or NG tube visit: ${rupees(procedureVisit.from)} to ${rupees(procedureVisit.to)}
- Physiotherapy: ${rupees(physioSession)} a session, male or female physiotherapist
${tests.map((x) => `- ${x.en}: from ${rupees(x.from)}${x.appointment ? ', by appointment' : ', depends on area'}`).join('\n')}

Final charges depend on the service and the patient's location, and are confirmed before the visit.

## Services

${services.map(line).join('\n')}

## Guides

${guides.map((g) => `- [${g.h1}](${site}/guides/${g.slug}): ${g.description}`).join('\n')}

## Areas

${areas.map((a) => a.en).join(', ')}, and other parts of Lahore on request.

## Urdu

- [اردو ویب سائٹ](${site}/ur)
`;
}
