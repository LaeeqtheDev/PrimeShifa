/** Per-page title, description, canonical link and robots tag (the site is one app, so these are set on navigation). */
const SITE = ((import.meta.env.VITE_SITE_URL as string | undefined) ?? '').replace(/\/+$/, '');

function meta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function setPageMeta(o: { title?: string; description: string; path: string; noindex?: boolean }) {
  if (o.title) document.title = o.title;
  meta('name', 'description', o.description);
  meta('property', 'og:description', o.description);
  if (o.title) meta('property', 'og:title', o.title);
  meta('name', 'robots', o.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');

  // canonical + og:url only make sense once the live address is known
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (o.noindex || !SITE) {
    link?.remove();
    return;
  }
  const url = SITE + (o.path === '/' ? '/' : o.path);
  if (!link) {
    link = document.createElement('link');
    link.rel = 'canonical';
    document.head.appendChild(link);
  }
  link.href = url;
  meta('property', 'og:url', url);
}
