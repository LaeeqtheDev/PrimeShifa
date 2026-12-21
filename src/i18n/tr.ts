import { en } from './en';
import { ur } from './ur';
import { extra } from './extra';

const norm = (s: string) => s.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim();
const dict = new Map<string, string>();

function walk(a: unknown, b: unknown) {
  if (typeof a === 'string' && typeof b === 'string') {
    if (a.trim()) dict.set(norm(a), b);
  } else if (Array.isArray(a) && Array.isArray(b)) {
    a.forEach((x, i) => walk(x, b[i]));
  } else if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of Object.keys(a)) walk((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]);
  }
}
walk(en, ur);
for (const [k, v] of Object.entries(extra)) dict.set(norm(k), v);

/** Translate an English site string to Urdu (returns the input unchanged for English or unknown strings). */
export function translate(lang: 'en' | 'ur', s: string): string {
  if (lang === 'en') return s;
  return dict.get(norm(s)) ?? s;
}

