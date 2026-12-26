import React, { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { IconChevronRight, IconPlus } from '@tabler/icons-react';
import { cx } from '../../ui';
import { book, pathTo, read, within, type Book, type Prop, type Thing, type V } from './links';
import { FormulaError } from './links';
import { inWords } from './formula';
import { Pop } from './panes';

/** The file as it is now, looked at again a few times a second while something shows it. */
export function useBook(): Book | undefined { const [, tick] = useReducer((n: number) => n + 1, 0), b = book(), last = useRef(b); last.current = b; useEffect(() => { const id = setInterval(() => { if (book() !== last.current) tick(); }, 200); return () => clearInterval(id); }, []); return b; }
/** What a property holds right now, or what is wrong with it. */
export function peek(b: Book, t: Thing, id: string): { v?: V; bad?: string } { try { return { v: within(b, () => read(b, t, id), t.where?.id) }; } catch (e) { if (e instanceof FormulaError || e instanceof RangeError) return { bad: inWords(e instanceof RangeError ? '#LOOP' : e.message) }; throw e; } }
export const spoken = (v: V | undefined, unit = ''): string => (v === undefined ? '' : Array.isArray(v) ? v.map((x) => spoken(x)).join(', ') : typeof v === 'number' ? `${+v.toFixed(Math.abs(v) < 10 ? 2 : 1)}${unit}` : typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v.length > 40 ? `${v.slice(0, 40)}…` : v);

const has = (s: string, q: string) => s.toLowerCase().includes(q);
/** Everything in the file with its properties, to pick one from. */
export const Finder: React.FC<{ dials?: boolean; onPick: (t: Thing, p: Prop, b: Book) => void; onField?: (name: string) => void }> = ({ dials, onPick, onField }) => {
  const b = useBook(), [q, setQ] = useState(''), [open, setOpen] = useState(''), k = q.trim().toLowerCase();
  const list = useMemo(() => (b?.things() ?? []).filter((t) => !k || has(t.name, k) || has(t.where?.name ?? '', k) || t.props().some((p) => has(p.name, k))).slice(0, 200), [b, k]); if (!b) return null;
  const fields = onField ? b.fields.filter((f) => !k || has(f.name, k)) : [];
  return <div className="fm-find"><input className="ms-field" type="search" placeholder="Find a layer, clip or track" aria-label="Find a layer, clip or track" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
    <div className="fm-things">
      {fields.map((f) => <button key={`@${f.name}`} type="button" className="fm-prop" onClick={() => onField!(f.name)}><span>@{f.name}</span><small>{spoken(f.value)}</small></button>)}
      {list.map((t) => { const on = open === t.id, props = on ? t.props().filter((p) => (!dials || p.dial) && (!k || has(t.name, k) || has(t.where?.name ?? '', k) || has(p.name, k))) : [];
        return <div key={t.id}><button type="button" className={cx('fm-thing', on && 'is-on')} aria-expanded={on} onClick={() => setOpen(on ? '' : t.id)}><IconChevronRight size={15} /><b>{t.name}</b>{t.where && <small>{t.where.name}</small>}</button>
          {props.map((p) => { const x = peek(b, t, p.id); return <button key={p.id} type="button" className="fm-prop" onClick={() => onPick(t, p, b)}><span>{p.name}</span><small className={cx(x.bad && 'is-bad')}>{x.bad ? 'Error' : spoken(x.v, p.unit)}</small></button>; })}{on && !props.length && <p className="ms-note">Nothing here can be driven.</p>}</div>; })}
      {!list.length && !fields.length && <p className="ms-note">Nothing goes by that name.</p>}
    </div>
  </div>;
};
/** Puts a reference into a text box, where its cursor was. */
export const Insert: React.FC<{ box: React.RefObject<HTMLTextAreaElement | null>; on?: string; onText: (t: string) => void }> = ({ box, on, onText }) => {
  const at = useRef<[number, number] | null>(null), put = (s: string) => { const e = box.current; if (!e) return; const [a, z] = at.current ?? [e.value.length, e.value.length], gap = a && /[\p{L}\p{N}_')]$/u.test(e.value.slice(0, a)) ? ' ' : ''; onText(e.value.slice(0, a) + gap + s + e.value.slice(z)); requestAnimationFrame(() => { e.focus(); const p = a + gap.length + s.length; e.setSelectionRange(p, p); }); };
  return <span onPointerDownCapture={() => { const e = box.current; if (e) at.current = [e.selectionStart, e.selectionEnd]; }}><Pop wide tip="Put in a value from the file" className="fm-insert" button={<><IconPlus size={15} />Value from the file</>}>{(close) => <Finder onPick={(t, p, b) => { put(pathTo(b, t, p.id, on)); close(); }} onField={(n) => { put(/^[\p{L}_][\p{L}\p{N}_]*$/u.test(n) ? `@${n}` : `@'${n.replace(/'/g, "''")}'`); close(); }} />}</Pop></span>;
};
