import { useState } from 'react';
import { addDays } from '../../convex/shared';
import { Icon } from './Icon';
import type { Lang } from '../i18n';

const at = (iso: string) => new Date(`${iso}T00:00:00Z`);

/** A month to tap on. Days outside min and max cannot be picked. Weeks start on Monday. */
export default function Calendar({ lang, value, min, max, onPick }: { lang: Lang; value: string; min: string; max: string; onPick: (date: string) => void }) {
  const [month, setMonth] = useState((value || min).slice(0, 7));
  const loc = lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB';
  const first = `${month}-01`;
  const lead = (at(first).getUTCDay() + 6) % 7;
  const next = addDays(first, 32).slice(0, 7);
  const prev = addDays(first, -1).slice(0, 7);
  const count = (at(`${next}-01`).getTime() - at(first).getTime()) / 86_400_000;
  const monday = '2026-06-01';
  return (
    <div className="cal">
      <div className="cal__top">
        <button type="button" onClick={() => setMonth(prev)} disabled={prev < min.slice(0, 7)} aria-label={lang === 'en' ? 'Month before' : 'پچھلا مہینہ'}><Icon name={lang === 'en' ? 'chevron-left' : 'chevron-right'} size={20} /></button>
        <b aria-live="polite">{at(first).toLocaleDateString(loc, { month: 'long', year: 'numeric', timeZone: 'UTC' })}</b>
        <button type="button" onClick={() => setMonth(next)} disabled={next > max.slice(0, 7)} aria-label={lang === 'en' ? 'Month after' : 'اگلا مہینہ'}><Icon name={lang === 'en' ? 'chevron-right' : 'chevron-left'} size={20} /></button>
      </div>
      <div className="cal__grid">
        {Array.from({ length: 7 }, (_, i) => <span key={i} aria-hidden="true">{at(addDays(monday, i)).toLocaleDateString(loc, { weekday: 'short', timeZone: 'UTC' })}</span>)}
        {Array.from({ length: count }, (_, i) => {
          const d = addDays(first, i);
          return (
            <button key={d} type="button" data-date={d} style={i === 0 ? { gridColumnStart: lead + 1 } : undefined} disabled={d < min || d > max} aria-pressed={d === value} aria-label={at(d).toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })} onClick={() => onPick(d)}>{i + 1}</button>
          );
        })}
      </div>
    </div>
  );
}
