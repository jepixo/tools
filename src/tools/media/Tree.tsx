import React, { useEffect, useRef, useState } from 'react';
import { IconChevronRight } from '@tabler/icons-react';
import { cx } from '../../ui';
import { menu, type Acts } from './Ctx';
import './tree.css';

/** The list of everything in a file, one row below the other and in each other: the layers of the drawing studios and the things of the 3D studio. It folds, gives names, chooses with the keys, and carries rows with the mouse or a finger. What a row is, what it shows and what may lie in what is up to the studio. */
export interface TreeRow { key: string; depth: number; name: string; /** How much is inside. Without it there is nothing to unfold. */ count?: number }
export type Where = 'before' | 'after' | 'in';
export interface Spot { key: string; where: Where }
export interface TreeProps<R extends TreeRow> {
  rows: R[]; label: string; /** Large rows with pictures. */ big?: boolean; high: number;
  look: (r: R) => { open: boolean; on: boolean; className?: string; icon: React.ReactNode; /** What stands behind the name. */ after?: React.ReactNode };
  onPress: (r: R, e: React.MouseEvent) => void; onOpen: (r: R, open: boolean) => void; onName: (r: R, name: string) => void;
  /** A double press gives a name, unless this does something else and says so. */ onTwice?: (r: R) => boolean;
  /** Keys that only this studio knows. */ onKey?: (r: R, e: React.KeyboardEvent) => boolean;
  acts: (r: R, rename: () => void) => Acts; back?: { acts: () => Acts; name: string }; onBack?: () => void;
  /** Whether a row can be carried, and how many go with it. */ carries: (r: R) => number; /** Where a row may be put, for a place that far down over another row. */ over: (r: R, to: R, k: number) => Where | null; onDrop: (r: R, to: R, where: Where, copy: boolean) => void;
  /** The row that should be in sight. */ see?: string; none?: React.ReactNode;
}
export function Tree<R extends TreeRow>(p: TreeProps<R>) {
  const { rows, big, high: H } = p, box = useRef<HTMLDivElement>(null), [naming, setNaming] = useState(''), [spot, setSpot] = useState<Spot | null>(null), [dragging, setDragging] = useState<string | null>(null), drag = useRef<{ row: R; x: number; y: number; go: boolean; spot: Spot | null; ghost: HTMLElement | null } | null>(null), [from, setFrom] = useState(0), seen = 60, tap = useRef<{ row: R; t: number; x: number; y: number } | null>(null);
  // Long lists only draw what can be seen.
  const long = rows.length > 150, a = long ? Math.max(0, from - 15) : 0, list = long ? rows.slice(a, a + seen + 30) : rows;
  useEffect(() => { const at = p.see ? rows.findIndex((r) => r.key === p.see) : -1, el = box.current; if (at < 0 || !el || drag.current) return; const y = at * H; if (y < el.scrollTop || y > el.scrollTop + el.clientHeight - H) el.scrollTop = Math.max(0, y - el.clientHeight / 2); }, [p.see]); // eslint-disable-line react-hooks/exhaustive-deps
  const over = (x: number, y: number, r: R): Spot | null => { const el = document.elementsFromPoint(x, y).map((q) => q.closest<HTMLElement>('.im-row')).find(Boolean); if (!el || !box.current?.contains(el)) return null; const to = rows.find((q) => q.key === el.dataset.key), b = el.getBoundingClientRect(), where = to && p.over(r, to, (y - b.top) / b.height); return to && where ? { key: to.key, where } : null; };
  return <div ref={box} className={cx('im-tree', big && 'is-big')} role="tree" aria-label={p.label} {...(p.back ? menu(p.back.acts, p.back.name) : {})} onPointerDown={p.onBack && ((e) => { if (e.target === e.currentTarget) p.onBack!(); })} onScroll={long ? (e) => setFrom(Math.floor(e.currentTarget.scrollTop / H)) : undefined}>
    {long && <i style={{ height: a * H, flex: 'none' }} />}
    {list.map((r) => { const { open, on, className, icon, after } = p.look(r);
      return <div key={r.key} data-key={r.key} role="treeitem" tabIndex={0} aria-selected={on} aria-level={r.depth + 1} aria-expanded={r.count ? open : undefined} className={cx('im-row', className, on && 'is-on', spot?.key === r.key && `drop-${spot.where}`, dragging === r.key && 'is-drag')} style={{ '--d': r.depth } as React.CSSProperties}
        onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === 'Enter') p.onPress(r, e as unknown as React.MouseEvent); if (e.key === 'F2') setNaming(r.key); if (p.onKey?.(r, e)) { e.preventDefault(); e.stopPropagation(); return; } const i = rows.indexOf(r), to = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : -1; if (rows[to]) { e.preventDefault(); e.stopPropagation(); (box.current?.querySelector(`[data-key="${rows[to].key}"]`) as HTMLElement | null)?.focus(); p.onPress(rows[to], e as unknown as React.MouseEvent); } if (r.count && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); e.stopPropagation(); p.onOpen(r, e.key === 'ArrowRight'); } }}
        onDoubleClick={(e) => { if (!(e.target as Element).closest('button')) { const q = tap.current?.row ?? r; if (!p.onTwice?.(q)) setNaming(q.key); } }} {...menu(() => p.acts(r, () => setNaming(r.key)), r.name)}
        onPointerDown={(e) => { if (e.button || (e.target as Element).closest('button, input')) return; drag.current = { row: r, x: e.clientX, y: e.clientY, go: false, spot: null, ghost: null }; if (e.pointerType === 'mouse') e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const s = drag.current; if (!s || s.row.key !== r.key) return; if (!s.go) { const many = Math.hypot(e.clientX - s.x, e.clientY - s.y) < 5 ? 0 : p.carries(r); if (!many) return; s.go = true; setDragging(r.key); const g = document.createElement('div'); g.className = 'im-carry'; g.textContent = many > 1 ? `${many} ${p.label.toLowerCase()}` : r.name; box.current!.closest('.ms')!.append(g); s.ghost = g; } s.ghost!.style.transform = `translate(${e.clientX + 12}px,${e.clientY + 10}px)`; const b = box.current!.getBoundingClientRect(); if (e.clientY < b.top + 26) box.current!.scrollTop -= 9; else if (e.clientY > b.bottom - 26) box.current!.scrollTop += 9; s.spot = over(e.clientX, e.clientY, r); setSpot(s.spot); }}
        onPointerUp={(e) => { const s = drag.current; drag.current = null; s?.ghost?.remove(); setSpot(null); setDragging(null); if (!s) return; if (s.go) { const to = s.spot && rows.find((q) => q.key === s.spot!.key); if (to) p.onDrop(s.row, to, s.spot!.where, e.altKey); } else { /* The first press can move the list, as what is over it depends on the selection. A second one on the same spot is still for the same row. */ const q = tap.current; if (q && q.row.key !== r.key && e.timeStamp - q.t < 450 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 6) return; tap.current = { row: r, t: e.timeStamp, x: e.clientX, y: e.clientY }; p.onPress(r, e); } }} onPointerCancel={() => { drag.current?.ghost?.remove(); drag.current = null; setSpot(null); setDragging(null); }}>
        {r.count ? <button type="button" className={cx('im-twist', open && 'is-open')} tabIndex={-1} aria-label={open ? 'Close' : 'Open'} onClick={() => p.onOpen(r, !open)}><IconChevronRight size={14} stroke={2.4} /></button> : <span className="im-twist" />}
        {icon}
        {naming === r.key ? <input autoFocus defaultValue={r.name} aria-label="Name" onFocus={(e) => e.currentTarget.select()} onBlur={(e) => { const name = e.target.value.trim(); setNaming(''); if (name && name !== r.name) p.onName(r, name); }} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') { if (e.key === 'Escape') e.currentTarget.value = r.name; e.currentTarget.blur(); } }} /> : <span className="im-name">{r.name}</span>}
        {after}
      </div>; })}
    {long && <i style={{ height: Math.max(0, rows.length - a - list.length) * H, flex: 'none' }} />}
    {!rows.length && p.none}
  </div>;
}
/** Looks for rows by their names. */
export const TreeSearch: React.FC<{ value: string; onChange: (v: string) => void; label: string; className?: string }> = ({ value, onChange, label, className }) => <label className={cx('im-search', className)}><Glass /><input value={value} placeholder="Find" aria-label={label} spellCheck={false} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.stopPropagation()} /></label>;
const Glass = () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="10" cy="10" r="7" /><path d="m21 21-6-6" /></svg>;
