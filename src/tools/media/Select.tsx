import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { IconCheck, IconChevronDown } from '@tabler/icons-react';
import { cx } from '../../ui';
import { clamp } from './small';

type Value = string | number;
/** A value with its name. A plain string is a heading. */
export type Item<V extends Value> = readonly [V, string] | string;
interface Props<V extends Value> { label: string; value: V | undefined; items: readonly Item<V>[]; onChange: (v: V) => void; className?: string; tip?: string; disabled?: boolean; /** A field to search in. Long lists have one anyway. */ find?: boolean; /** What the button says, where that is not the name of what is picked. */ face?: string }

/** A list to choose one thing from, in the look of the studios. It opens above everything, so no panel cuts it off. */
export function Select<V extends Value>({ label, value, items, onChange, className, tip, disabled, find, face }: Props<V>) {
  const id = useId(), b = useRef<HTMLButtonElement>(null), pop = useRef<HTMLDivElement>(null), [open, setOpen] = useState(false), typed = useRef({ text: '', at: 0 }), [query, setQuery] = useState(''), seek = useRef<HTMLInputElement>(null), many = find || items.filter((x) => typeof x !== 'string').length > 12, now = items.find((x) => typeof x !== 'string' && x[0] === value);
  const word = query.trim().toLowerCase(), shown = word ? items.filter((x) => typeof x !== 'string' && x[1].toLowerCase().includes(word)) : items;
  const shut = () => { pop.current?.hidePopover(); b.current?.focus({ preventScroll: true }); }, options = () => [...pop.current!.querySelectorAll<HTMLElement>('[role=option]')];
  useLayoutEffect(() => {
    if (!open) return; const el = pop.current!, r = b.current!.getBoundingClientRect(), below = innerHeight - r.bottom - 14, above = r.top - 14;
    el.style.minWidth = `${r.width}px`; el.style.maxHeight = ''; const full = Math.min(el.scrollHeight, 380), down = full <= below || below >= above, h = Math.min(full, Math.max(120, down ? below : above));
    el.style.maxHeight = `${h}px`; // A list wider than its button keeps one edge in line with it: the one with more room beside it.
    const left = r.left + el.offsetWidth <= innerWidth - 8 && r.left + r.width / 2 <= innerWidth / 2 ? r.left : r.right - el.offsetWidth;
    el.style.left = `${clamp(left, 8, Math.max(8, innerWidth - el.offsetWidth - 8))}px`; el.style.top = `${clamp(down ? r.bottom + 6 : r.top - 6 - h, 8, Math.max(8, innerHeight - h - 8))}px`; el.dataset.placed = ''; el.dataset.up = down ? '' : '1';
    const on = el.querySelector<HTMLElement>('[aria-selected=true]') ?? options()[0]; if (on) { el.scrollTop = on.offsetTop - h / 2 + on.offsetHeight / 2; on.focus({ preventScroll: true }); }
  }, [open]);
  // A shorter list stays beside its button, as wide as it was.
  useLayoutEffect(() => { const el = pop.current!; if (!open || !many) return; if (word) el.style.minWidth = `${Math.max(parseFloat(el.style.minWidth) || 0, el.offsetWidth)}px`; if (el.dataset.up) el.style.top = `${Math.max(8, b.current!.getBoundingClientRect().top - 6 - el.offsetHeight)}px`; }, [open, many, word]);
  useEffect(() => { if (!open) return; const gone = (e: Event) => { if (!(e.target instanceof Node && pop.current?.contains(e.target))) pop.current?.hidePopover(); }; window.addEventListener('wheel', gone, true); window.addEventListener('resize', gone); return () => { window.removeEventListener('wheel', gone, true); window.removeEventListener('resize', gone); }; }, [open]);
  const keys = (e: React.KeyboardEvent) => {
    e.stopPropagation(); const l = options(), i = l.indexOf(document.activeElement as HTMLElement), to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: l.length - 1, PageDown: i + 8, PageUp: i - 8 }[e.key];
    if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); shut(); }
    else if (to !== undefined) { e.preventDefault(); l[clamp(to, 0, l.length - 1)]?.focus(); }
    else if (seek.current && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !(e.key === ' ' && i >= 0)) { if (i >= 0) seek.current.focus(); }
    else if (i < 0 && e.key === 'Enter') { e.preventDefault(); l[0]?.click(); }
    else if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey) { const t = typed.current; t.text = e.timeStamp - t.at < 700 ? t.text + e.key.toLowerCase() : e.key.toLowerCase(); t.at = e.timeStamp; const from = t.text.length > 1 ? i : i + 1; [...l.slice(from), ...l.slice(0, from)].find((x) => x.dataset.name!.startsWith(t.text))?.focus(); }
  };
  return <>
    <button ref={b} type="button" className={cx('ms-select', className)} role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={id} aria-label={label} title={tip} disabled={disabled} popoverTarget={id} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') e.stopPropagation(); else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); pop.current!.showPopover(); } }}><span>{face ?? (now ? now[1] : '')}</span><IconChevronDown size={15} aria-hidden /></button>
    <div ref={pop} id={id} popover="auto" role={many ? 'dialog' : 'listbox'} aria-label={label} className={cx('pn-pop ms-options', many && 'has-find')} onKeyDown={keys} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.preventDefault(); e.stopPropagation(); }} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }} onToggle={(e) => { const on = e.newState === 'open'; if (!on) { delete e.currentTarget.dataset.placed; setQuery(''); } setOpen(on); }}>
      {open && many && <input ref={seek} type="search" className="ms-field" placeholder="Search" aria-label={`Search ${label.toLowerCase()}`} value={query} onChange={(e) => setQuery(e.target.value)} onClick={(e) => e.stopPropagation()} />}
      {open && <Shell on={many} label={label}>{shown.map((x, i) => (typeof x === 'string' ? <h4 key={`h${i}`}>{x}</h4> : <button key={x[0]} type="button" role="option" aria-selected={x[0] === value} data-value={x[0]} data-name={x[1].toLowerCase()} onClick={(e) => { e.stopPropagation(); shut(); if (x[0] !== value) onChange(x[0]); }}><span>{x[1]}</span>{x[0] === value && <IconCheck size={16} aria-hidden />}</button>))}{!shown.length && <p className="ms-note">Nothing found.</p>}</Shell>}</div>
  </>;
}
/** With a search field above, only the part below it is the list. */
const Shell: React.FC<{ on: boolean; label: string; children: React.ReactNode }> = ({ on, label, children }) => (on ? <div role="listbox" aria-label={label}>{children}</div> : <>{children}</>);
