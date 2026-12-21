// Downloads the original images/icons from the reference design into public/images,
// replacing the placeholder files. Cross-platform (needs Node 18+).
// Usage: npm run fetch-assets
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const BASE = process.argv[2] || 'https://physiotherapy-care-clinic.vercel.app/images';
const DEST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'images');

const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
// NOTE: hero-bg*.jpg and service-img-*.jpg are our own photos (public/images) and are NOT
// downloaded here, so they can't be overwritten. Everything else comes from the template.
const files = [
  'icon-phone.svg', 'icon-mail.svg', 'icon-location.svg', 'icon-phone-header-btn.svg',
  ...range(3).map((i) => `icon-benefits-${i}.svg`),
  ...range(3).map((i) => `icon-about-list-${i}.svg`),
  ...range(6).map((i) => `icon-service-${i}.svg`),
  ...range(6).map((i) => `icon-rehab-benefits-${i}.svg`),
  'arrow-readmore-btn.svg', 'arrow-long-white.svg',
  ...range(4).map((i) => `about-us-img-${i}.jpg`),
  ...range(4).map((i) => `how-work-img-${i}.jpg`),
  'quality-treatment-img.jpg',
  ...range(3).map((i) => `post-${i}.jpg`),
  'about-trusted-customer-img.png',
  ...range(4).map((i) => `team-${i}.jpg`),
  ...range(4).map((i) => `author-${i}.jpg`),
];

await mkdir(DEST, { recursive: true });
let ok = 0;
const failed = [];
for (const f of files) {
  try {
    const res = await fetch(`${BASE}/${f}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    await writeFile(path.join(DEST, f), Buffer.from(await res.arrayBuffer()));
    ok++;
  } catch (e) {
    failed.push(`${f} (${e.message})`);
  }
}
console.log(`Fetched ${ok}/${files.length} files.`);
if (failed.length) console.log('Kept placeholder for:\n  ' + failed.join('\n  '));
