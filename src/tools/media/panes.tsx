import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { IconArrowsDiagonal, IconArrowsDiagonalMinimize2, IconCheck, IconChevronDown, IconDots, IconDotsVertical, IconLayoutColumns, IconLayoutRows, IconPlus, IconRefresh, IconTrash, IconX } from '@tabler/icons-react';
import { cx } from '../../ui';
import { menu } from './Ctx';
import { IconButton, clamp, uid, useSize } from './kit';
import './panes.css';

/** A window made of panels, the way Blender does it. A panel is a leaf; every split holds two halves. Any panel can show any editor, any number of times. */
export type Opt = Record<string, unknown>;
export interface Leaf { id: string; kind: string; opt: Opt }
export interface Split { id: string; dir: 'x' | 'y'; at: number; a: Node; b: Node }
export type Node = Leaf | Split;
export interface Space { id: string; name: string; root: Node }

export interface PaneProps { opt: Opt; set: (p: Opt) => void; w: number; h: number; id: string }
export interface Editor { name: string; group: string; icon: React.ComponentType<{ size?: number | string; stroke?: number | string }>; hue: string; /** A class for its head and body, for editors that bring a look of their own. */ own?: string; /** Needs room: on a phone it opens over the whole screen. */ full?: boolean; /** On a phone on its side it takes the full height, over the timeline. */ tall?: boolean; Head?: React.FC<PaneProps>; /** Extra controls shown inside the panel's 3-dots menu. */ More?: React.FC<PaneProps & { shut: () => void }>; Body: React.FC<PaneProps> }

export const leaf = (kind: string, opt: Opt = {}): Leaf => ({ id: uid(), kind, opt });
export const split = (dir: 'x' | 'y', at: number, a: Node, b: Node): Split => ({ id: uid(), dir, at, a, b });
export const isLeaf = (n: Node): n is Leaf => 'kind' in n;
const copyOf = (n: Node): Node => (isLeaf(n) ? { ...n, id: uid(), opt: { ...n.opt } } : { ...n, id: uid(), a: copyOf(n.a), b: copyOf(n.b) });

const swapNode = (n: Node, id: string, fn: (n: Node) => Node | null): Node | null => {
  if (n.id === id) return fn(n);
  if (isLeaf(n)) return n;
  const a = swapNode(n.a, id, fn), b = swapNode(n.b, id, fn);
  return !a ? b : !b ? a : a === n.a && b === n.b ? n : { ...n, a, b };
};
export const leavesOf = (n: Node): Leaf[] => (isLeaf(n) ? [n] : [...leavesOf(n.a), ...leavesOf(n.b)]);
/** Makes sure a panel of this kind is there, below the others if it is new, and sets what it shows. */
export const reveal = (root: Node, kind: string, opt: Opt = {}): Node => { const l = leavesOf(root).find((x) => x.kind === kind); return l ? swapNode(root, l.id, () => ({ ...l, opt: { ...l.opt, ...opt } }))! : split('y', 0.62, root, leaf(kind, opt)); };

const GAP = 6, LEAST = { x: 150, y: 42 };
interface Rect { x: number; y: number; w: number; h: number }
interface Bar { node: Split; rect: Rect; from: number; size: number }
/** The least room a part needs, so a drag never crushes the panels inside it. */
const least = (n: Node, dir: 'x' | 'y'): number => { if (isLeaf(n)) return LEAST[dir]; const a = least(n.a, dir), b = least(n.b, dir); return n.dir === dir ? a + b + GAP : Math.max(a, b); };
function place(n: Node, r: Rect, panes: Map<string, Rect>, bars: Bar[]) {
  if (isLeaf(n)) { panes.set(n.id, r); return; }
  const x = n.dir === 'x', size = (x ? r.w : r.h) - GAP, lo = least(n.a, n.dir), hi = size - least(n.b, n.dir), first = Math.round(lo > hi ? size * n.at : clamp(size * n.at, lo, hi));
  const ra = x ? { ...r, w: first } : { ...r, h: first }, rb = x ? { ...r, x: r.x + first + GAP, w: size - first } : { ...r, y: r.y + first + GAP, h: size - first };
  bars.push({ node: n, rect: x ? { x: r.x + first, y: r.y, w: GAP, h: r.h } : { x: r.x, y: r.y + first, w: r.w, h: GAP }, from: x ? r.x : r.y, size });
  place(n.a, ra, panes, bars); place(n.b, rb, panes, bars);
}

/** A menu that opens above everything, whatever panel it sits in. */
export const Pop: React.FC<{ tip: string; button: React.ReactNode; className?: string; wide?: boolean; children: (close: () => void) => React.ReactNode }> = ({ tip, button, className, wide, children }) => {
  const id = useId(), b = useRef<HTMLButtonElement>(null), pop = useRef<HTMLDivElement>(null), [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    if (!open) return; const el = pop.current!; el.style.left = el.style.top = '0px'; const r = b.current!.getBoundingClientRect(), h = Math.min(el.scrollHeight, innerHeight - 16), below = innerHeight - r.bottom - 14;
    el.style.left = `${clamp(r.left, 8, Math.max(8, innerWidth - el.offsetWidth - 8))}px`; el.style.top = `${h <= below ? r.bottom + 6 : r.top - 14 - h > 0 ? r.top - 6 - h : Math.max(8, innerHeight - h - 8)}px`; el.dataset.placed = '';
    // What is inside can grow, so it moves up instead of running off the screen.
    const keep = () => { const w = el.offsetWidth, h = el.offsetHeight; if (parseFloat(el.style.top) + h > innerHeight - 8) el.style.top = `${Math.max(8, innerHeight - 8 - h)}px`; if (parseFloat(el.style.left) + w > innerWidth - 8) el.style.left = `${Math.max(8, innerWidth - 8 - w)}px`; };
    const ro = new ResizeObserver(keep); ro.observe(el); window.addEventListener('resize', keep); return () => { ro.disconnect(); window.removeEventListener('resize', keep); };
  }, [open]);
  return <>
    <button ref={b} type="button" className={cx('pn-pop-b', className)} aria-label={tip} data-tip={open ? undefined : tip} popoverTarget={id} aria-expanded={open}>{button}</button>
    <div ref={pop} id={id} popover="auto" className={cx('pn-pop', wide && 'is-wide')} onToggle={(e) => { if (e.target !== e.currentTarget) return; /* A list inside it that closes. */ const now = e.newState === 'open'; if (!now) delete e.currentTarget.dataset.placed; setOpen(now); }}>{open && children(() => pop.current?.hidePopover())}</div>
  </>;
};

type Zone = 'left' | 'right' | 'top' | 'bottom' | 'mid';
type Act = { from: string; corner: boolean; x: number; y: number; live: boolean; swap: boolean; cut?: { dir: 'x' | 'y'; at: number; line: Rect; flip: boolean }; dock?: { to: string; zone: Zone; rect: Rect } };

export const Panes: React.FC<{ root: Node; onRoot: (n: Node) => void; editors: Record<string, Editor>; hue: string }> = ({ root, onRoot, editors, hue }) => {
  const box = useRef<HTMLDivElement>(null), { w, h } = useSize(box), [act, setAct] = useState<Act | null>(null), [full, setFull] = useState<string | null>(null), over = useRef('');
  const panes = new Map<string, Rect>(), bars: Bar[] = [], all = leavesOf(root), big = full && all.some((l) => l.id === full) ? full : null;
  if (w && h) place(root, { x: 0, y: 0, w, h }, panes, bars);
  const now = useRef({ root, act, onRoot }); now.current = { root, act, onRoot };
  const change = (id: string, fn: (n: Node) => Node | null) => { const next = swapNode(now.current.root, id, fn); if (next && next !== now.current.root) now.current.onRoot(next); };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('[popover]:popover-open')) { if (now.current.act) setAct(null); else setFull(null); }
      if (e.key === ' ' && (e.ctrlKey || e.metaKey) && over.current) { e.preventDefault(); setFull((f) => (f ? null : over.current)); }
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, []);

  const halve = (id: string, dir: 'x' | 'y', at = 0.5, flip = false) => change(id, (n) => (flip ? split(dir, at, copyOf(n), n) : split(dir, at, n, copyOf(n))));
  const close = (id: string) => { if (all.length > 1) change(id, () => null); };
  /** Puts one panel onto another: at an edge it moves in beside it, in the middle it takes its place. */
  const dock = (from: string, to: string, zone: Zone, swap: boolean) => {
    const a = all.find((l) => l.id === from)!, b = all.find((l) => l.id === to)!; let next: Node | null = now.current.root;
    if (swap) { next = swapNode(next, from, () => ({ ...b, id: 'tmp' })); next = next && swapNode(next, to, () => a); next = next && swapNode(next, 'tmp', () => b); }
    else { next = swapNode(next, from, () => null); next = next && swapNode(next, to, (n) => (zone === 'mid' ? a : zone === 'left' || zone === 'top' ? split(zone === 'left' ? 'x' : 'y', 0.5, a, n) : split(zone === 'right' ? 'x' : 'y', 0.5, n, a))); }
    if (next) now.current.onRoot(next);
  };
  const start = (from: string, corner: boolean) => (e: React.PointerEvent) => {
    if (e.button || big || (!corner && (e.target as Element).closest('button, input, select, label, [popover]'))) return;
    e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur?.(); e.currentTarget.setPointerCapture(e.pointerId); setAct({ from, corner, x: e.clientX, y: e.clientY, live: false, swap: false });
  };
  const move = (e: React.PointerEvent) => {
    if (!act || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - act.x, dy = e.clientY - act.y; if (!act.live && Math.hypot(dx, dy) < 8) return;
    const o = box.current!.getBoundingClientRect(), x = e.clientX - o.left, y = e.clientY - o.top, to = [...panes].find(([, r]) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h), base = { ...act, live: true, swap: e.ctrlKey || e.metaKey, cut: undefined, dock: undefined };
    if (!to) { setAct(base); return; }
    const [id, r] = to;
    if (id === act.from) {
      if (!act.corner) { setAct(base); return; }
      const dir = act.cut ? (Math.abs(dx) > Math.abs(dy) * (act.cut.dir === 'x' ? 0.7 : 1.4) ? 'x' : 'y') : Math.abs(dx) > Math.abs(dy) ? 'x' : 'y', span = dir === 'x' ? r.w : r.h; if (span < LEAST[dir] * 2 + GAP) { setAct(base); return; }
      const px = clamp(dir === 'x' ? x - r.x : y - r.y, LEAST[dir], span - LEAST[dir]), near = [0.25, 1 / 3, 0.5, 2 / 3, 0.75].find((p) => Math.abs(p * span - px) < 7), at = e.shiftKey || near === undefined ? px / span : near;
      setAct({ ...base, cut: { dir, at, flip: dir === 'x' ? dx > 0 : dy > 0, line: dir === 'x' ? { x: r.x + at * r.w - 1.5, y: r.y, w: 3, h: r.h } : { x: r.x, y: r.y + at * r.h - 1.5, w: r.w, h: 3 } } }); return;
    }
    const fx = (x - r.x) / r.w, fy = (y - r.y) / r.h, d = { left: fx, right: 1 - fx, top: fy, bottom: 1 - fy }, edge = (Object.keys(d) as (keyof typeof d)[]).reduce((a, b) => (d[b] < d[a] ? b : a)), zone: Zone = !base.swap && d[edge] < 0.27 ? edge : 'mid';
    setAct({ ...base, dock: { to: id, zone, rect: zone === 'left' ? { ...r, w: r.w / 2 } : zone === 'right' ? { ...r, x: r.x + r.w / 2, w: r.w / 2 } : zone === 'top' ? { ...r, h: r.h / 2 } : zone === 'bottom' ? { ...r, y: r.y + r.h / 2, h: r.h / 2 } : r } });
  };
  const end = () => { const a = now.current.act; setAct(null); if (!a?.live) return; if (a.cut) halve(a.from, a.cut.dir, a.cut.at, a.cut.flip); else if (a.dock) dock(a.from, a.dock.to, a.dock.zone, a.swap); };
  const grab = { onPointerMove: move, onPointerUp: end, onPointerCancel: () => setAct(null) };
  const at = (r: Rect): React.CSSProperties => ({ left: r.x, top: r.y, width: r.w, height: r.h });
  const said = act?.live ? (act.cut ? 'Split here' : act.dock ? (act.swap ? 'Swap panels' : act.dock.zone === 'mid' ? 'Replace this panel' : 'Move here') : act.corner ? 'Drag to split, or onto another panel' : 'Drop on another panel') : '';

  return (
    <div ref={box} className={cx('pn', act?.live && 'is-acting')} style={{ '--hue': hue } as React.CSSProperties}>
      {w > 0 && all.map((l) => {
        const r = l.id === big ? { x: 0, y: 0, w, h } : panes.get(l.id)!, ed = editors[l.kind] ?? Object.values(editors)[0], Icon = ed.icon, props: PaneProps = { id: l.id, opt: l.opt, set: (p) => change(l.id, (n) => ({ ...(n as Leaf), opt: { ...(n as Leaf).opt, ...p } })), w: r.w, h: r.h - 40 };
        return (
          <section key={l.id} className={cx('pn-pane', act?.live && act.from === l.id && 'is-from')} style={{ ...at(r), '--hue': ed.hue, visibility: big && big !== l.id ? 'hidden' : undefined } as React.CSSProperties} aria-label={ed.name} onPointerEnter={() => { over.current = l.id; }}>
            <header className={cx('pn-head', ed.own)} {...menu(() => [{ name: 'Change editor', more: () => [...new Set(Object.values(editors).map((x) => x.group))].flatMap((g) => [g, ...Object.entries(editors).filter(([, x]) => x.group === g).map(([kind, x]) => ({ name: x.name, icon: <x.icon size={17} />, on: kind === l.kind, run: () => change(l.id, (n) => ({ ...(n as Leaf), kind, opt: kind === l.kind ? l.opt : {} })) }))]) }, null, { name: 'Split side by side', icon: <IconLayoutColumns size={17} />, run: () => { setFull(null); halve(l.id, 'x'); } }, { name: 'Split top and bottom', icon: <IconLayoutRows size={17} />, run: () => { setFull(null); halve(l.id, 'y'); } }, { name: big ? 'Restore' : 'Fill the window', keys: 'Ctrl Space', icon: big ? <IconArrowsDiagonalMinimize2 size={17} /> : <IconArrowsDiagonal size={17} />, run: () => setFull(big ? null : l.id) }, { name: 'Close panel', bad: true, off: all.length < 2, icon: <IconX size={17} />, run: () => close(l.id) }], ed.name)} onPointerDown={start(l.id, false)} {...grab} onDoubleClick={(e) => { if (!(e.target as Element).closest('button, input, select, [popover]')) setFull(big ? null : l.id); }}>
              <Pop tip="Change editor" className="pn-kind" wide button={<><Icon size={18} /><b>{ed.name}</b><IconChevronDown size={13} stroke={2.6} /></>}>{(shut) => <Kinds editors={editors} now={l.kind} onPick={(kind) => { shut(); change(l.id, (n) => ({ ...(n as Leaf), kind, opt: kind === l.kind ? l.opt : {} })); }} />}</Pop>
              <div className="pn-tools">{ed.Head && <ed.Head key={l.kind} {...props} />}</div>
              <Pop tip="Panel options" className="pn-more" button={<IconDotsVertical size={17} />}>{(shut) => { const does = (f: () => void) => () => { shut(); f(); }; return <>
                {ed.More && <ed.More {...props} shut={shut} />}
                <button type="button" onClick={does(() => { setFull(null); halve(l.id, 'x'); })}><IconLayoutColumns size={18} />Split side by side</button><button type="button" onClick={does(() => { setFull(null); halve(l.id, 'y'); })}><IconLayoutRows size={18} />Split top and bottom</button>
                <button type="button" onClick={does(() => setFull(big ? null : l.id))}>{big ? <IconArrowsDiagonalMinimize2 size={18} /> : <IconArrowsDiagonal size={18} />}{big ? 'Restore' : 'Fill the window'}<kbd>Ctrl Space</kbd></button>
                <button type="button" disabled={all.length < 2} onClick={does(() => close(l.id))}><IconX size={18} />Close panel</button>
              </>; }}</Pop>
            </header>
            <div className={cx('pn-body', ed.own)}><ed.Body key={l.kind} {...props} /></div>
            {!big && ['tl', 'tr', 'bl', 'br'].map((c) => <i key={c} className={`pn-corner is-${c}`} data-tip={act ? undefined : 'Drag in to split, out to move'} onPointerDown={start(l.id, true)} {...grab} />)}
          </section>
        );
      })}
      {!big && bars.map(({ node, rect, from, size }) => (
        <i key={node.id} className={cx('pn-bar', `is-${node.dir}`)} style={at(rect)} role="separator" tabIndex={0} aria-label="Resize panels" aria-orientation={node.dir === 'x' ? 'vertical' : 'horizontal'}
          onPointerDown={(e) => { if (!e.button) { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); } }}
          onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const o = box.current!.getBoundingClientRect(), v = (node.dir === 'x' ? e.clientX - o.left : e.clientY - o.top) - from - GAP / 2; change(node.id, (n) => ({ ...(n as Split), at: clamp(clamp(v, least(node.a, node.dir), size - least(node.b, node.dir)) / size, 0.02, 0.98) })); }}
          onDoubleClick={() => change(node.id, (n) => ({ ...(n as Split), at: 0.5 }))}
          onKeyDown={(e) => { const by = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); change(node.id, (n) => ({ ...(n as Split), at: clamp((n as Split).at + by * 0.02, 0.05, 0.95) })); } }} />
      ))}
      {act?.live && act.cut && <i className="pn-cut" style={at(act.cut.line)} />}
      {act?.live && act.dock && <i className="pn-dock" style={at(act.dock.rect)} />}
      {said && <p className="pn-said" role="status">{said}</p>}
    </div>
  );
};

const Kinds: React.FC<{ editors: Record<string, Editor>; now: string; onPick: (k: string) => void }> = ({ editors, now, onPick }) => {
  const groups = [...new Set(Object.values(editors).map((e) => e.group))];
  return <div className="pn-kinds">{groups.map((g) => <div key={g}><h4>{g}</h4>{Object.entries(editors).filter(([, e]) => e.group === g).map(([k, e]) => <button key={k} type="button" aria-pressed={k === now} style={{ '--hue': e.hue } as React.CSSProperties} onClick={() => onPick(k)}><e.icon size={18} />{e.name}</button>)}</div>)}</div>;
};

/** Named layouts kept in this browser. The ones we ship can always be brought back. */
export function useSpaces(key: string, ship: () => Space[], valid: (kind: string) => boolean, /** Brings panels of an older version up to date. */ mend?: (l: Leaf) => Leaf, /** The same for a whole workspace. */ renew?: (s: Space) => Space) {
  const [state, setState] = useState<{ on: string; list: Space[]; /** What was shipped when this was kept. Anything newer is added once, so a layout you removed stays away. */ knew?: string[] }>(() => {
    try { const s = JSON.parse(localStorage.getItem(key) ?? '') as { on: string; list: Space[]; knew?: string[] }; if (renew) s.list = s.list.map(renew); if (mend) { const go = (n: Node): Node => (isLeaf(n) ? mend(n) : { ...n, a: go(n.a), b: go(n.b) }); s.list.forEach((x) => { x.root = go(x.root); }); } if (s.list.length && s.list.every((x) => leavesOf(x.root).every((l) => valid(l.kind) && !!l.opt))) { const all = ship(), knew = s.knew ?? all.map((x) => x.id).filter((id) => id !== 'export'); const list = [...s.list]; all.forEach((x, i) => { if (knew.includes(x.id) || list.some((y) => y.id === x.id)) return; /* Beside the one it comes after. */ const by = i ? list.findIndex((y) => y.id === all[i - 1].id) : -1; list.splice(by < 0 ? list.length : by + 1, 0, x); }); return { on: s.on, list, knew: all.map((x) => x.id) }; } } catch { /* first visit */ }
    const list = ship(); return { on: list[0].id, list, knew: list.map((x) => x.id) };
  });
  const born = useRef(key); useEffect(() => { if (born.current !== key) return; const w = setTimeout(() => { try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* private window */ } }, 300); return () => clearTimeout(w); }, [key, state]);
  const now = state.list.find((s) => s.id === state.on) ?? state.list[0], patch = (id: string, p: Partial<Space>) => setState((s) => ({ ...s, list: s.list.map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  return {
    list: state.list, now, setRoot: (root: Node | ((was: Node) => Node)) => setState((s) => ({ ...s, list: s.list.map((x) => (x.id === now.id ? { ...x, root: typeof root === 'function' ? root(x.root) : root } : x)) })), go: (on: string) => setState((s) => ({ ...s, on })),
    /** Brings a panel into sight: here if it is here, or else in the layout that has it, or else as a new panel. */
    show: (kind: string, opt: Opt = {}) => setState((s) => { const at = s.list.find((x) => x.id === s.on) ?? s.list[0], has = (x: Space) => leavesOf(x.root).some((l) => l.kind === kind), to = has(at) ? at : s.list.find(has) ?? at; return { ...s, on: to.id, list: s.list.map((x) => (x === to ? { ...x, root: reveal(x.root, kind, opt) } : x)) }; }), rename: (id: string, name: string) => patch(id, { name }),
    add: () => { const n: Space = { id: uid(), name: `${now.name} 2`, root: copyOf(now.root) }; setState((s) => ({ ...s, on: n.id, list: [...s.list, n] })); },
    remove: (id: string) => setState((s) => { const list = s.list.filter((x) => x.id !== id); return list.length ? { ...s, list, on: s.on === id ? list[0].id : s.on } : s; }),
    reset: () => { const fresh = ship(), same = fresh.find((s) => s.id === now.id); if (same) patch(now.id, same); else setState((s) => ({ ...s, on: fresh[0].id, list: [...fresh, ...s.list.filter((x) => !fresh.some((f) => f.id === x.id))] })); },
  };
}

export const SpaceTabs: React.FC<{ spaces: ReturnType<typeof useSpaces> }> = ({ spaces }) => {
  const [naming, setNaming] = useState('');
  return (
    <div className="pn-spaces" role="tablist" aria-label="Workspaces">
      {spaces.list.map((s) => naming === s.id
        ? <input key={s.id} autoFocus defaultValue={s.name} aria-label="Workspace name" size={Math.max(4, s.name.length)} onFocus={(e) => e.currentTarget.select()} onBlur={(e) => { spaces.rename(s.id, e.target.value.trim() || s.name); setNaming(''); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur(); }} />
        : <button key={s.id} type="button" role="tab" aria-selected={s.id === spaces.now.id} {...menu(() => [{ name: 'Open', run: () => spaces.go(s.id) }, { name: 'Rename', icon: <IconCheck size={17} />, run: () => setNaming(s.id) }, { name: 'New workspace from the open one', icon: <IconPlus size={17} />, run: spaces.add }, { name: 'Reset layout', icon: <IconRefresh size={17} />, off: s.id !== spaces.now.id, run: spaces.reset }, { name: 'Delete workspace', bad: true, off: spaces.list.length < 2, icon: <IconTrash size={17} />, run: () => spaces.remove(s.id) }], s.name)} onClick={() => spaces.go(s.id)} onDoubleClick={() => setNaming(s.id)}>{s.name}</button>)}
      <IconButton tip="New workspace from this one" onClick={spaces.add}><IconPlus size={17} /></IconButton>
      <Pop tip="Workspace options" className="pn-more" button={<IconDots size={17} />}>{(shut) => <>
        <button type="button" onClick={() => { shut(); setNaming(spaces.now.id); }}><IconCheck size={18} />Rename</button>
        <button type="button" onClick={() => { shut(); spaces.reset(); }}><IconRefresh size={18} />Reset layout</button>
        <button type="button" disabled={spaces.list.length < 2} onClick={() => { shut(); spaces.remove(spaces.now.id); }}><IconTrash size={18} />Delete workspace</button>
      </>}</Pop>
    </div>
  );
};
