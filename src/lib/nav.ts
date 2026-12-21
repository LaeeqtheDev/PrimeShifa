import { useEffect, useState } from 'react';

/** Old hash links (#/privacy ...) are turned into real paths so old bookmarks keep working. */
export function upgradeLegacyHash() {
  const h = window.location.hash;
  if (!h.startsWith('#/')) return;
  const map = (x: string) => {
    if (x === '#/book') return '/#appointment';
    if (x.startsWith('#/blog/')) return '/case-studies/' + x.slice(7);
    return x.slice(1) || '/';
  };
  window.history.replaceState(null, '', map(h));
}

export function navigate(to: string) {
  window.history.pushState(null, '', to);
  window.dispatchEvent(new Event('app:navigate'));
}

export function usePath() {
  const read = () => ({
    path: window.location.pathname.replace(/\/+$/, '') || '/',
    hash: window.location.hash,
  });
  const [loc, setLoc] = useState(read);
  useEffect(() => {
    const on = () => setLoc(read());
    window.addEventListener('popstate', on);
    window.addEventListener('app:navigate', on);
    return () => {
      window.removeEventListener('popstate', on);
      window.removeEventListener('app:navigate', on);
    };
  }, []);
  return loc;
}

/** Makes ordinary <a href="/privacy"> links switch pages without a full reload. */
export function useLinkInterceptor() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const href = a.getAttribute('href');
      if (!href || !href.startsWith('/') || href.startsWith('//')) return;
      e.preventDefault();
      navigate(href);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
}
