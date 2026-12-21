import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Injects JSON-LD structured data (business + FAQ) into index.html, from src/seo.json. */
function seo(): Plugin {
  return {
    name: 'prime-shifa-seo',
    transformIndexHtml(html) {
      const { faqs } = JSON.parse(readFileSync('src/seo.json', 'utf8')) as { faqs: { q: string; a: string }[] };
      const services = [
        'Elder Care',
        'Patient Care at Home',
        'Wound Dressing',
        'Nursing Care',
        'Mother & Baby Care',
        'Post-Surgery Care',
      ];
      const business = {
        '@context': 'https://schema.org',
        '@type': ['MedicalBusiness', 'LocalBusiness'],
        name: 'Prime Shifa Home Care Nursing Service',
        description:
          'Home care nursing in Lahore: elder care, patient care at home, wound dressing, nursing care, mother and baby care and post-surgery care.',
        telephone: '+92-345-4071872',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Johar Town',
          addressLocality: 'Lahore',
          addressRegion: 'Punjab',
          addressCountry: 'PK',
        },
        areaServed: { '@type': 'City', name: 'Lahore' },
        openingHoursSpecification: {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
          opens: '00:00',
          closes: '23:59',
        },
        founder: { '@type': 'Person', name: 'Riaz Ahmed', jobTitle: 'Founder' },
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Home nursing services',
          itemListElement: services.map((n) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: n } })),
        },
      };
      const faq = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      };
      const tags = [business, faq]
        .map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`)
        .join('\n    ');
      return html.replace('</head>', `    ${tags}\n  </head>`);
    },
  };
}

/**
 * When VITE_SITE_URL is set (your live address), adds the social preview image tags (canonical and og:url are set per page in src/lib/seo.ts) and
 * writes sitemap.xml and a robots.txt that points to it. Without it nothing is added.
 */
function siteUrl(site: string): Plugin {
  const base = site.replace(/\/+$/, '');
  return {
    name: 'prime-shifa-site-url',
    transformIndexHtml(html) {
      if (!base) return html;
      const tags = [
        `<meta property="og:type" content="website" />`,
        `<meta property="og:image" content="${base}/og-image.jpg" />`,
        `<meta property="og:image:width" content="1200" />`,
        `<meta property="og:image:height" content="630" />`,
        `<meta name="twitter:image" content="${base}/og-image.jpg" />`,
      ].join('\n    ');
      return html.replace('</head>', `    ${tags}\n  </head>`).replace('content="summary"', 'content="summary_large_image"');
    },
    generateBundle() {
      const robots = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /cancel\n` + (base ? `\nSitemap: ${base}/sitemap.xml\n` : '');
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
      if (!base) return;
      const data = readFileSync('src/data.ts', 'utf8');
      const slugs = [...data.matchAll(/slug:\s*'([a-z0-9-]+)'/g)].map((m) => m[1]);
      const paths = ['/', '/privacy', '/terms', ...slugs.map((x) => `/case-studies/${x}`)];
      const today = new Date().toISOString().slice(0, 10);
      const xml =
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        paths.map((p) => `  <url><loc>${base}${p}</loc><lastmod>${today}</lastmod></url>`).join('\n') +
        `\n</urlset>\n`;
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: xml });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  return { plugins: [react(), seo(), siteUrl(env.VITE_SITE_URL ?? '')] };
});
