// Runs after `vite build`: writes every public page as finished HTML, plus sitemap.xml, robots.txt and llms.txt.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { loadEnv } from 'vite';
import { renderSite } from '../dist-ssr/render.js';

const env = loadEnv('production', process.cwd(), 'VITE_');
const site = (env.VITE_SITE_URL || 'https://prime-shifa.vercel.app').replace(/\/+$/, '');
const manifest = JSON.parse(readFileSync('dist/.vite/manifest.json', 'utf8'));
const entry = (k) => manifest[k];
const css = (k) => (entry(k).css ?? []).map((f) => `/${f}`);
const latin = (entry('src/site/site.ts').assets ?? []).filter((f) => /(sora-latin-wght|marcellus-latin-400).*\.woff2$/.test(f)).map((f) => `/${f}`);

const files = renderSite(site, {
  site: `/${entry('src/site/site.ts').file}`,
  app: `/${entry('src/app/main.tsx').file}`,
  css: css('src/site/site.ts'),
  appCss: css('src/app/main.tsx'),
  urduCss: css('src/site/urdu.ts'),
  fonts: latin,
});
for (const [name, body] of files) {
  const to = join('dist', name);
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, body);
}
rmSync('dist/.vite', { recursive: true });
rmSync('dist-ssr', { recursive: true });
console.log(`wrote ${files.length} files for ${site}`);
