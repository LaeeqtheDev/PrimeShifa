/* The only script public pages load: the live price sentence, the menu, old links and the chat assistant. */
import '@fontsource/marcellus/latin-400.css';
import '@fontsource-variable/sora';
import './site.css';
import { picker } from './picker';

document.querySelectorAll<HTMLSelectElement>('select[data-picker]').forEach(picker);

const money = (n: number) => `Rs. ${n.toLocaleString('en-US')}`;

for (const form of document.querySelectorAll<HTMLFormElement>('[data-ask]')) {
  const ur = form.dataset.lang === 'ur';
  const pick = (n: string) => form.elements.namedItem(n) as HTMLSelectElement;
  const update = () => {
    const who = pick('who').selectedOptions[0];
    const hours = pick('hours').value;
    const days = Number(pick('days').value);
    const rate = Number(hours === '24' ? who.dataset.h24 : who.dataset.h12);
    const text = (n: string) => pick(n).selectedOptions[0].text;
    form.querySelector('[data-total]')!.innerHTML = `<bdi dir="ltr" class="num">${money(rate * days)}</bdi>`;
    form.querySelector('[data-daily]')!.innerHTML = `<bdi dir="ltr" class="num">${money(rate)}</bdi> ${ur ? 'روزانہ' : 'a day'}`;
    const need = ur
      ? `${text('who')}، روزانہ ${text('hours')}، ${text('days')} کے لیے۔ ویب سائٹ پر رقم ${money(rate * days)} ہے۔`
      : `${text('who')} for ${text('hours')} a day, for ${text('days')}. The website shows ${money(rate * days)}.`;
    const msg = ur ? `السلام علیکم پرائم شفا، مجھے چاہیے: ${need}\nمیرا علاقہ: ` : `Hello Prime Shifa, I need ${need}\nMy area is: `;
    const wa = form.querySelector<HTMLAnchorElement>('[data-wa]')!;
    wa.href = `${wa.href.split('?')[0]}?text=${encodeURIComponent(msg)}`;
    const book = form.querySelector<HTMLAnchorElement>('[data-book]')!;
    book.href = `${book.pathname}?${new URLSearchParams({ service: who.dataset.booking!, note: need })}`;
  };
  form.addEventListener('change', update);
  form.addEventListener('submit', (e) => { e.preventDefault(); location.href = form.querySelector<HTMLAnchorElement>('[data-book]')!.href; });
  update();
}

/* ---- booking on the landing page: its code loads when someone scrolls near it or taps any Book button ---- */
const slot = document.getElementById('app');
const { appJs, appCss } = document.body.dataset;
let asked = false;
const loadBooking = () => {
  if (asked || !slot || !appJs) return;
  asked = true;
  for (const href of (appCss ?? '').split(' ').filter(Boolean)) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href }));
  document.head.append(Object.assign(document.createElement('script'), { type: 'module', src: appJs }));
};
const openBooking = (detail: { service?: string; date?: string }) => {
  // the form reads this if it is still loading, and listens for the event once it is there
  (window as { bookPrefill?: object }).bookPrefill = detail;
  loadBooking();
  window.dispatchEvent(new CustomEvent('book:prefill', { detail }));
  document.getElementById('appointment')!.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
};
if (slot && appJs) {
  new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { loadBooking(); o.disconnect(); } }, { rootMargin: '900px' }).observe(slot);
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-book-now]');
    if (!b || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    openBooking({ service: b.dataset.bookNow });
  });
  const quick = document.querySelector<HTMLFormElement>('[data-quick]')!;
  const days = [...quick.querySelectorAll<HTMLButtonElement>('[data-in]')];
  for (const b of days) b.addEventListener('click', () => days.forEach((x) => x.setAttribute('aria-pressed', String(x === b))));
  quick.addEventListener('submit', (e) => {
    e.preventDefault();
    const ahead = days.find((x) => x.getAttribute('aria-pressed') === 'true')!.dataset.in!;
    // the day in Lahore, whatever the visitor's own time zone
    const date = ahead ? new Date(Date.now() + 5 * 3_600_000 + Number(ahead) * 86_400_000).toISOString().slice(0, 10) : undefined;
    openBooking({ service: (quick.elements.namedItem('service') as HTMLSelectElement).value, date });
  });
}

// the floating WhatsApp button steps aside while a booking form is on screen, so it never covers a field or a button
const float = document.querySelector('.wafloat');
const showing = new Set<Element>();
const forms = new IntersectionObserver((list) => {
  for (const x of list) { if (x.isIntersecting) showing.add(x.target); else showing.delete(x.target); }
  float?.classList.toggle('is-away', showing.size > 0);
}, { rootMargin: '0px 0px -80px' });
document.querySelectorAll('.quick, #app').forEach((x) => forms.observe(x));

// gallery: pictures open full size, with arrows, keys and swipes
const shot = document.querySelector<HTMLDialogElement>('.shot');
if (shot) {
  const all = [...document.querySelectorAll<HTMLAnchorElement>('[data-shot]')];
  let now = 0;
  const view = (i: number) => {
    now = (i + all.length) % all.length;
    const a = all[now];
    const img = shot.querySelector('img')!;
    img.src = a.href;
    img.alt = a.dataset.caption!;
    shot.querySelector('p')!.textContent = a.dataset.caption!;
    shot.querySelector<HTMLElement>('[data-book-now]')!.dataset.bookNow = a.dataset.service!;
  };
  all.forEach((a, i) => a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); view(i); shot.showModal(); }));
  shot.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t === shot || t.closest('[data-close], [data-book-now]')) shot.close();
    const step = t.closest<HTMLElement>('[data-step]');
    if (step) view(now + Number(step.dataset.step));
  });
  const back = document.dir === 'rtl' ? 1 : -1;
  shot.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') view(now + back); if (e.key === 'ArrowRight') view(now - back); });
  let x0 = 0;
  shot.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  shot.addEventListener('pointerup', (e) => { const d = e.clientX - x0; if (Math.abs(d) > 60) view(now + (d > 0 ? back : -back)); });
}

const menu = document.querySelector<HTMLDetailsElement>('.menu');
if (menu) {
  document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target as Node)) menu.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary')!.focus(); } });
}

// links from the previous website (/#appointment, /#services, ?lang=ur ...)
const OLD: Record<string, string> = { '#/book': '/book', '#plans': '/prices', '#founder': '/about', '#about': '/about', '#contact': '/contact', '#/privacy': '/privacy', '#/terms': '/terms' };
const followOld = () => { if (location.pathname === '/' && OLD[location.hash]) location.replace(OLD[location.hash]); };
window.addEventListener('hashchange', followOld);
followOld();
if (location.pathname === '/') {
  if (new URLSearchParams(location.search).get('lang') === 'ur') location.replace('/ur');
}

// Fetchply chat assistant: after the page is ready, so it never slows the page down
const loadChat = () => {
  if (document.getElementById('fetchply-widget')) return;
  const s = document.createElement('script');
  s.id = 'fetchply-widget';
  s.src = 'https://fetchply.com/widget.js?v=0.1.0';
  s.async = true;
  s.setAttribute('data-chatbot-id', '60d097b6-4262-4fef-b5a1-ece852b252d1');
  document.body.append(s);
};
window.addEventListener('load', () => window.setTimeout(loadChat, 3500));
