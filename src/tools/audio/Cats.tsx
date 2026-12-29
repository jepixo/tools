import React, { useLayoutEffect, useRef } from 'react';
import { Select } from '../media/Select';
import { useStudio } from './studio';

type Cat = readonly [string, string, number?];
/** What kind of thing a list shows. On a phone the kinds are one row to swipe through, and the button at its end lists them all. */
export const Cats: React.FC<{ l: readonly Cat[]; now: string; onPick: (v: string) => void; /** What there is of each, for the list. */ all?: string }> = ({ l, now, onPick, all = 'Everything' }) => {
  const { compact } = useStudio(), row = useRef<HTMLDivElement>(null), was = useRef('');
  // The one that is on comes to the middle of the row, wherever it was picked.
  useLayoutEffect(() => { const r = row.current, on = r?.querySelector<HTMLElement>('[aria-pressed=true]'); if (!compact || !r) return; if (on) r.scrollTo({ left: on.offsetLeft - r.offsetLeft - (r.clientWidth - on.offsetWidth) / 2, behavior: was.current && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' }); was.current = now || 'none'; }, [now, compact, l.length]);
  const chips = <div ref={row} className="in-cats">{l.map(([v, n, k]) => <button key={v} type="button" aria-pressed={now === v} onClick={() => onPick(now === v ? '' : v)}>{n}{k !== undefined && <small>{k}</small>}</button>)}</div>;
  return compact ? <div className="in-catrow">{chips}<Select label="All filters" face={`All ${l.length}`} value={now} items={[['', all], ...l.map(([v, n, k]) => [v, k === undefined ? n : `${n} (${k})`] as const)]} onChange={onPick} /></div> : chips;
};
