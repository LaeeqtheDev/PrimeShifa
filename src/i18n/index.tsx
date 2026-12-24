import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en, type Content } from './en';
import { ur } from './ur';

export type Lang = 'en' | 'ur';
const KEY = 'ps-lang';
const all: Record<Lang, Content> = { en, ur };

function initial(): Lang {
  // the public pages have one address per language, so the page decides
  if (document.getElementById('app')?.dataset.app !== 'auto') return document.documentElement.lang === 'ur' ? 'ur' : 'en';
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'ur' || q === 'en') return q;
    const s = localStorage.getItem(KEY);
    if (s === 'ur' || s === 'en') return s;
    if (window.location.pathname.startsWith('/staff/')) return 'ur'; // most staff read Urdu more easily
  } catch { /* storage can be blocked */ }
  return 'en'; // English is the default
}

type Ctx = { lang: Lang; t: Content; setLang: (l: Lang) => void; toggle: () => void };
const LangContext = createContext<Ctx>({ lang: 'en', t: en, setLang: () => undefined, toggle: () => undefined });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(KEY, l); } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    const el = document.documentElement;
    // the staff admin page is English only
    const eff: Lang = window.location.pathname.startsWith('/admin') ? 'en' : lang;
    el.lang = eff === 'en' ? 'en-PK' : 'ur';
    el.dir = all[eff].dir;
    if (eff === 'ur') void import('../site/urdu'); // Nastaliq is large: only loaded for Urdu
  }, [lang]);

  const value = useMemo<Ctx>(() => ({ lang, t: all[lang], setLang, toggle: () => setLang(lang === 'en' ? 'ur' : 'en') }), [lang, setLang]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/* ---- formatting helpers ---- */
export function formatDate(date: string, lang: Lang): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
}
export function formatShortDate(date: string, lang: Lang): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString(lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
}
/** "3:00 PM" stays the stored value; Urdu readers see صبح / دوپہر / شام / رات. */
export function formatTime(slot: string, lang: Lang): string {
  if (lang !== 'ur') return slot;
  const m = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(slot);
  if (!m) return slot;
  const h = Number(m[1]);
  const pm = m[3] === 'PM';
  const h24 = (h % 12) + (pm ? 12 : 0);
  const part = h24 < 4 ? 'رات' : h24 < 12 ? 'صبح' : h24 < 16 ? 'دوپہر' : h24 < 19 ? 'شام' : 'رات';
  return `${part} ${h}:${m[2]}`;
}
