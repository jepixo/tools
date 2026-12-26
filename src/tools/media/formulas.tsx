import React, { createContext, useContext, useMemo, useRef, useState } from 'react';
import { IconEye, IconEyeOff, IconFocus2, IconTrash } from '@tabler/icons-react';
import { cx } from '../../ui';
import { Finder, Insert, peek, spoken, useBook } from './finder';
import { formula } from './formula';
import { fresh } from './functions';
import type { Fn } from './keys';
import { IconButton } from './kit';
import type { Book, Prop, Thing } from './links';
import { Pop } from './panes';

/** Every formula of the file in one place. A studio says how to change one and how to show what it is on. */
export interface Line { id: string; name: string; where?: string; text: string; value: () => { v?: string; bad?: string }; set: (text: string, tag?: string) => void; go?: () => void }
export interface Works { setFns: (t: Thing, id: string, l: Fn[] | undefined, tag?: string) => void; go: (t: Thing) => void; /** Formulas that are no dials, as in cells and labels. */ lines?: (b: Book) => Line[]; /** Ends a stretch of typing. */ end?: () => void }
export const WorksContext = createContext<Works | null>(null);
interface Row extends Line { off?: boolean; turn?: () => void; drop?: () => void; on?: string }
const MOST = 150;

const Entry: React.FC<{ r: Row; open: boolean; onOpen: () => void; end?: () => void }> = ({ r, open, onOpen, end }) => {
  const box = useRef<HTMLTextAreaElement>(null), wrong = formula(r.text).error, now = r.value(), bad = r.turn && wrong ? wrong : now.bad;
  return <section className={cx('fm-row', open && 'is-open', r.off && 'is-off')}><header><button type="button" aria-expanded={open} onClick={onOpen}><span><b>{r.name}</b>{r.where && <small>{r.where}</small>}</span><code>{r.text.replace(/\s+/g, ' ')}</code></button><output className={cx(bad && 'is-bad')} title={bad}>{bad ? 'Error' : now.v}</output></header>
    {open && <div><textarea ref={box} className="ms-field fn-text" aria-label={`Formula of ${r.name}`} aria-invalid={!!bad} rows={Math.min(8, Math.max(2, r.text.split('\n').length))} value={r.text} spellCheck={false} autoCapitalize="off" autoCorrect="off" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => r.set(e.target.value, 't')} onBlur={end} />{bad && <p className="ms-note is-bad" role="status">{bad}</p>}
      <div className="fm-tools"><Insert box={box} on={r.on} onText={(t) => r.set(t)} /><i />{r.go && <IconButton tip="Show what it is on" onClick={r.go}><IconFocus2 size={17} /></IconButton>}{r.turn && <IconButton tip={r.off ? 'Turn on' : 'Turn off'} onClick={r.turn}>{r.off ? <IconEyeOff size={17} /> : <IconEye size={17} />}</IconButton>}{r.drop && <IconButton tip="Remove the formula" onClick={r.drop}><IconTrash size={17} /></IconButton>}</div></div>}
  </section>;
};
export const FormulasBody: React.FC = () => {
  const w = useContext(WorksContext), b = useBook(), [open, setOpen] = useState(''), [q, setQ] = useState('');
  const rows = useMemo(() => { if (!b || !w) return []; const l: Row[] = [];
    for (const t of b.things()) { const fns = t.fns?.(); if (!fns) continue; let props: Prop[] | undefined;
      for (const [id, all] of Object.entries(fns)) for (const f of all) { if (f.kind !== 'formula') continue; const p = (props ??= t.props()).find((x) => x.id === id), put = (n: Fn[], tag?: string) => w.setFns(t, id, n.length ? n : undefined, tag); l.push({ id: `${t.id}\n${id}\n${f.id}`, name: `${t.name} · ${p?.name ?? id}`, where: t.where?.name, on: t.where?.id, text: f.text, off: f.off, value: () => { const x = peek(b, t, id); return { v: spoken(x.v, p?.unit), bad: f.off ? undefined : x.bad }; }, set: (text, tag) => put(all.map((x) => (x === f ? { ...f, text } : x)), tag && f.id + tag), turn: () => put(all.map((x) => (x === f ? { ...f, off: !f.off } : x))), drop: () => put(all.filter((x) => x !== f)), go: () => w.go(t) }); } }
    return [...l, ...(w.lines?.(b) ?? [])]; }, [b, w]);
  if (!w || !b) return <p className="ms-note im-none">Open a file to see its formulas.</p>;
  const k = q.trim().toLowerCase(), hits = k ? rows.filter((r) => `${r.name} ${r.where ?? ''} ${r.text}`.toLowerCase().includes(k)) : rows;
  const add = (t: Thing, p: Prop) => { const had = t.fns?.()?.[p.id] ?? [], f = { ...fresh('formula', 0), text: 'value' } as Fn; w.setFns(t, p.id, [...had, f]); w.go(t); setQ(''); setOpen(`${t.id}\n${p.id}\n${f.id}`); };
  return <div className="fm">
    <div className="fm-top"><input className="ms-field" type="search" placeholder="Search formulas" aria-label="Search formulas" value={q} onChange={(e) => setQ(e.target.value)} /><Pop wide tip="Add a formula" className="fm-new" button="Add a formula">{(close) => <Finder dials onPick={(t, p) => { add(t, p); close(); }} />}</Pop></div>
    {hits.slice(0, MOST).map((r) => <Entry key={r.id} r={r} open={open === r.id} onOpen={() => setOpen(open === r.id ? '' : r.id)} end={w.end} />)}
    {hits.length > MOST && <p className="ms-note">{hits.length - MOST} more. Search to narrow them down.</p>}
    {!rows.length && <p className="ms-note">A formula can drive anything with a number: where a layer is, how strong an effect is, how loud a track is. It can use any value in this file, such as <code>Title.x + 20</code>, <code>Sheet1!B4</code> or <code>@Price</code>.</p>}{!!rows.length && !hits.length && <p className="ms-note">No formula matches.</p>}
  </div>;
};
