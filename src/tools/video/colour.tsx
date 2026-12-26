import { NUMBERS } from './numbers';
import { DRAG_TYPE } from './studio';
import React, { useContext, useEffect, useRef, useState } from 'react';
import {
  IconAdjustmentsHorizontal, IconArrowBackUp, IconArrowLeft, IconArrowRight, IconBlur, IconBucketDroplet, IconCheck, IconCircle, IconColorPicker, IconColorSwatch, IconCopy, IconDots, IconDownload, IconEaseInOutControlPoints, IconLasso,
  IconChevronRight, IconCube, IconSunHigh, IconTopologyStar3, IconAperture, IconPower, IconMask, IconPlus, IconRectangle, IconShadow, IconSitemap, IconSquareToggle, IconTrash, IconVectorBezier2, IconVignette, IconArrowMerge, IconTransform, IconPerspective, IconShape, IconWand, IconX, IconColorFilter, IconPlayerStop, IconStack2, IconLayoutGrid, IconSparkles, IconPin, IconPinFilled,
} from '@tabler/icons-react';
import { HUE } from '../../app/ToolIcon';
import { cx, toast } from '../../ui';
import { triggerDownload } from '../../utils/format';
import { KeyDot, type Dot } from '../media/curves';
import { FnButton, pointActs } from '../media/functions';
import { SAME, keyNear, putKey, type Key } from '../media/keys';
import { IconButton, Pick, clamp, uid, useClock } from '../media/kit';
import { Pop, type Editor, type PaneProps } from '../media/panes';
import { Grader, works } from './grader';
import { Turn } from './Inspector';
import { assetOf, boardOf, fullOf, inside, layerOf, listOf, selOf, still, valueOf, type Clip, type Layer } from './model';
import { FX_CARD, MASKS, maskFor, NodesBody, plant, topped, layEffect, nodeTypes, plantEffect } from './NodeGraph';
import { EFFECTS, GROUPS, effectOf, type Effect } from './effects';
import { menu, openMenu, type Acts } from '../media/Ctx';
import { MOST, after, before, firm, outOf, remove, renew, replace, room, shift } from './graph';
import { OPLIST, HDR, DETAIL, KEYER, LOGS, LOOKS, MIX, MIXER, PRIMARY, RANGES, ROUND, WHEELS, WINDOW, fromWheel, named, newNode, nodeDial, nodeValue, readCube, putShape, restOf, shapeAt, smooth, toWheel, writeCube, joins, labelOf, type Blend, type Board, type FormId, type ColourNode, type CurveId, type Pt, type Shape, type WindowKind } from './nodes';
import { BoardContext, LayerContext, NodeContext, useLayer, useNear, useStudio, type Still, type Studio } from './studio';
import { follow, thin } from './track';
import { MagicPanel, RotoCatch, RotoLines, RotoPanel, mark } from './draw';
import { HdrBody, HdrHead, RawBody, RawHead, WarpBody, WarpHead, pointFor } from './tone';
import { TrackBody, TrackHead, TrackOver } from './tracker';
import './colour.css';

/** The layer and the node that the colour panels work on. */
export function useGrade() {
  const s = useStudio(), clip = useLayer(s), own = useContext(BoardContext), only = useContext(NodeContext), board: Board = own ?? (clip?.nodes?.some((n) => n.id === s.colour.node) ? 'nodes' : clip && boardOf(clip, s.colour.node) === 'comp' ? 'comp' : s.colour.board), nodes = clip ? listOf(clip, board) : [], node = nodes.find((n) => n.id === (only ?? s.colour.node)) ?? nodes.at(-1), at = node ? nodes.indexOf(node) : -1, sel = clip ? selOf(clip) : { kind: 'clip' as const, id: '' };
  /** Changes the graph the panel works on. */
  const edit = (fn: (l: ColourNode[]) => ColourNode[], tag?: string, then?: Then) => { if (clip) s.onNodes(clip.id, fn, tag, board, then); };
  const patch = (fn: (n: ColourNode) => ColourNode, tag?: string) => { if (node) edit((l) => l.map((n) => (n.id === node.id ? fn(n) : n)), tag); };
  return { s, clip, nodes, node, at, sel, board, edit, patch };
}
export type Then = Parameters<Studio['onNodes']>[4];
export type Grade = ReturnType<typeof useGrade>; type Form = FormId;
const given = (n: ColourNode, id: Form, p: Pt[]): ColourNode => (id === 'pen' ? { ...n, pen: p } : id.startsWith('r:') ? { ...n, roto: n.roto?.map((x) => (x.id === id.slice(2) ? { ...x, p } : x)) } : { ...n, curves: { ...n.curves, [id]: p } });
/** Changes a curve or an outline. One with keyframes gets a keyframe at the playhead. */
export const form = (g: Grade, id: Form, p: Pt[], tag?: string) => { const k = momentOf(g); g.patch((n) => { const l = n.shapes?.[id]; return { ...given(n, id, p), shapes: l?.length ? { ...n.shapes, [id]: putShape(l, k, p) } : n.shapes }; }, tag); };
const unform = (n: ColourNode, id: Form): ColourNode => { const l = { ...n.shapes }; delete l[id]; return { ...n, shapes: Object.keys(l).length ? l : undefined }; };
export const momentOf = ({ s, sel, clip }: Grade) => inside(s.project, sel)?.of(s.engine.clock.t) ?? 0;
/** The keyframe button of a curve or an outline. */
export const FormDot: React.FC<{ g: Grade; id: Form; name: string }> = ({ g, id, name }) => {
  const { s, sel, node } = g; useClock(s.engine.clock); const its = inside(s.project, sel); if (!its || !node) return null; const k = momentOf(g), l = node.shapes?.[id] ?? [], on = l.find((x) => Math.abs(x.t - k) < SAME), prev = l.filter((x) => x.t < k - SAME).at(-1), next = l.find((x) => x.t > k + SAME), go = (x: Shape) => () => { s.engine.pause(); s.engine.seek(its.at(x.t)); };
  const now = () => l.length ? shapeAt(l, k, id) : id === 'pen' ? node.pen ?? [] : id.startsWith('r:') ? node.roto?.find((x) => x.id === id.slice(2))?.p ?? [] : node.curves?.[id as CurveId] ?? restOf(id as CurveId);
  return <KeyDot name={name} dot={{ here: !!on, any: l.length > 0, prev: prev && go(prev), next: next && go(next), toggle: () => { const p = now(); g.patch((n) => { if (!on) return { ...given(n, id, p), shapes: { ...n.shapes, [id]: putShape(l, k, p) } }; const left = l.filter((x) => x !== on); return left.length ? { ...n, shapes: { ...n.shapes, [id]: left } } : unform(given(n, id, p), id); }); } }} />;
};
/** A clip with its colours as they are at the playhead. */
export const nowOf = <T extends Layer>(s: Studio, clip: T, bare = true): T => still(clip, inside(s.project, selOf(clip))?.of(s.engine.clock.t) ?? 0, bare);
export const Empty: React.FC = () => <p className="ms-note kf-empty">Put a clip or a text on the timeline to change its colours.</p>;
export const Dials: React.FC<{ g: Grade; ids: string[] }> = ({ g, ids }) => <>{ids.map((id) => <Turn key={id} sel={g.sel} dial={nodeDial(named(g.node!.id, id))} />)}</>;
const idsOf = (l: { id: string }[]) => l.map((d) => d.id);
/** Which node a panel changes. Shown once there are several. */
export const Which: React.FC<{ g: Grade }> = ({ g }) => <>{g.sel.kind === 'whole' && <span className="cm-tag">Whole video</span>}<WhichNode g={g} /></>;
const WhichNode: React.FC<{ g: Grade }> = ({ g }) => { const l = g.nodes.filter((n) => !joins(n)).map((n, i) => ({ n, i })).filter(({ n }) => !n.kind); return l.length < 2 ? null : l.length < 7 ? <Pick label="Node" value={g.node?.id} items={l.map(({ n, i }) => ({ value: n.id, label: `${i + 1}`, tip: labelOf(n, g.nodes) }))} onChange={(node) => g.s.setColour({ board: g.board, node })} /> : <select className="ms-field cg-which" aria-label="Node" value={g.node?.id} onChange={(e) => g.s.setColour({ board: g.board, node: e.target.value })}>{l.map(({ n, i }) => <option key={n.id} value={n.id}>{i + 1} {labelOf(n, g.nodes)}</option>)}</select>; };
export const Reset: React.FC<{ g: Grade; tip: string; on: (n: ColourNode) => ColourNode; ids?: string[] }> = ({ g, tip, on, ids = [] }) => <IconButton tip={tip} disabled={!g.clip} onClick={() => afresh(g, ids, on)}><IconArrowBackUp size={17} /></IconButton>;
/** Changes a node and puts some of its values back to normal, along with their keyframes and functions. */
export function afresh({ clip, node, s, board }: Grade, ids: string[], on: (n: ColourNode) => ColourNode) {
  if (!clip || !node) return; const gone = new Set(ids.map((id) => named(node.id, id))), left = <V,>(all?: Record<string, V>) => { const l = Object.entries(all ?? {}).filter(([k]) => !gone.has(k)); return l.length ? Object.fromEntries(l) : undefined; };
  s.onLayer(clip.id, { [board]: listOf(clip, board).map((n) => (n.id === node.id ? on({ ...n, v: left(Object.fromEntries(Object.entries(n.v).map(([k, v]) => [named(n.id, k), v]))) ? Object.fromEntries(Object.entries(n.v).filter(([k]) => !ids.includes(k))) : {} }) : n)), keys: left(clip.keys), fns: left(clip.fns) });
}

/* Nodes */
export const BLENDS: [Blend, string][] = [['normal', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen'], ['overlay', 'Overlay'], ['soft', 'Soft light'], ['add', 'Add'], ['colour', 'Colour only'], ['light', 'Light only']];
/** Calls back when the picture changes, at most a few times a second. */
export function usePicture(on: () => void, keys: unknown[]) {
  const { engine } = useStudio(), f = useRef(on); f.current = on;
  useEffect(() => { let last = 0, late = 0; const go = () => { const t = performance.now(); clearTimeout(late); if (t - last > 220) { last = t; f.current(); } else late = window.setTimeout(go, 230 - (t - last)); }; const off = engine.watch(go); return () => { clearTimeout(late); off(); }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [engine, ...keys]);
}
/** The effects beside the graph are shown when there is room, until someone opens or closes them. */
const drawer = (p: PaneProps) => (p.opt.fx as boolean | undefined) ?? p.w >= 560;
const NodesHead: React.FC<PaneProps> = (p) => {
  const g = useGrade(), { s, clip, nodes } = g, mates: Layer[] = g.sel.kind === 'text' ? s.project.texts : g.sel.kind === 'whole' ? [] : s.project.clips; const { setColour } = s; useEffect(() => () => setColour({ before: false, tool: '' }), [setColour]);
  const put = (fn: (l: ColourNode[], id: string, n: ColourNode) => ColourNode[], kind: Partial<ColourNode> = {}) => { const n = { ...newNode(), ...kind }; g.edit((l) => room(fn(l, g.node?.id ?? '', n))); setColour({ board: g.board, node: n.id }); }, full = !clip || nodes.length >= MOST;
  return <>
    <IconButton tip="Add a node" disabled={full} onClick={() => put(after)}><IconPlus size={18} /></IconButton>
    <IconButton tip="Add another kind of node" disabled={full} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); openMenu({ clientX: r.left, clientY: r.bottom + 6, preventDefault: () => undefined, stopPropagation: () => e.stopPropagation() }, nodeTypes(g), 'Add a node'); }}><IconSitemap size={17} /></IconButton>
    {g.board === 'nodes' && <><IconButton tip="Balance the colours by itself" disabled={!clip} onClick={() => auto(g)}><IconWand size={17} /></IconButton><IconButton tip="Pick something white in the picture" on={s.colour.tool === 'white'} disabled={!clip} onClick={() => setColour({ tool: s.colour.tool === 'white' ? '' : 'white' })}><IconColorPicker size={17} /></IconButton></>}
    <span className="is-end" /><IconButton tip={drawer(p) ? 'Hide the effects' : 'Show the effects'} on={drawer(p)} onClick={() => p.set({ fx: !drawer(p) })}><IconSparkles size={17} /></IconButton><IconButton tip="Show the picture without colours" on={s.colour.before} disabled={!clip} onClick={() => setColour({ before: !s.colour.before })}><IconSquareToggle size={17} /></IconButton>
    <Pop tip="More" button={<IconDots size={18} />}>{(shut) => <>
      <button type="button" disabled={!clip || !nodes.some((n) => n.pos)} onClick={() => { g.edit((l) => l.map((n) => ({ ...n, pos: undefined }))); shut(); }}><IconLayoutGrid size={18} />Tidy up</button>
      <button type="button" disabled={!clip || mates.length < 2} onClick={() => { const l = listOf(nowOf(s, clip!), g.board); mates.forEach((c) => c.id !== clip!.id && s.onNodes(c.id, () => l, 'all', g.board)); toast(g.sel.kind === 'text' ? 'Every text has these nodes now' : 'Every clip has these colours now', 'ok'); shut(); }}><IconCopy size={18} />{g.sel.kind === 'text' ? 'Use on all texts' : 'Use on all clips'}</button>
      <button type="button" disabled={!clip} onClick={() => { saveLut(g); shut(); }}><IconDownload size={18} />Save as a LUT</button>
      <button type="button" disabled={!clip?.[g.board]} onClick={() => { g.edit(() => [newNode()]); shut(); }}><IconTrash size={18} />Remove all nodes</button>
    </>}</Pop>
  </>;
};
/** Stretches the picture to full black and white and takes out a colour cast. */
function auto({ s, clip, nodes, at, patch, board }: Grade) {
  const c = clip && s.engine.small(clip, before(fullOf(nowOf(s, clip)), nodes[at].id), 160); if (!c || !clip) return; const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, n = c.width * c.height;
  const v: Record<string, number> = {}, k = nodes[at].id; [0, 1, 2].forEach((ch) => { const bins = new Uint32Array(256); for (let i = ch; i < d.length; i += 4) bins[d[i]]++; const cut = (share: number) => { let sum = 0; for (let i = 0; i < 256; i++) { sum += bins[i]; if (sum >= n * share) return i / 255; } return 1; }; const lo = cut(0.006), hi = Math.max(lo + 0.12, cut(0.994)), slope = clamp(0.96 / (hi - lo), 0.6, 2.2), lift = clamp(0.02 - lo * slope, -0.24, 0.2); v[`lift.${'rgb'[ch]}`] = lift; v[`gain.${'rgb'[ch]}`] = slope / (1 - lift) - 1; });
  for (const w of ['lift', 'gain']) { const m = (v[`${w}.r`] + v[`${w}.g`] + v[`${w}.b`]) / 3; for (const q of 'rgb') v[`${w}.${q}`] -= m; v[`${w}.y`] = m + (w === 'gain' ? 1 : 0); }
  patch((x) => ({ ...x, v: { ...x.v, ...Object.fromEntries(Object.entries(v).map(([id, y]) => [id, Math.round(y * 1000) / 1000])) } })); s.setColour({ board, node: k });
}
/** Runs every colour through the nodes and writes what comes out as a .cube file. Masks, blur and grain belong to one picture, so they stay out. */
function saveLut({ s, clip }: Grade) {
  const S = 33, c = document.createElement('canvas'); c.width = S * S; c.height = S; const x = c.getContext('2d')!, img = x.createImageData(S * S, S); for (let b = 0; b < S; b++) for (let g = 0; g < S; g++) for (let r = 0; r < S; r++) img.data.set([(r * 255) / 32, (g * 255) / 32, (b * 255) / 32, 255], (g * S * S + b * S + r) * 4); x.putImageData(img, 0, 0);
  const nodes = (nowOf(s, clip!).nodes ?? []).map((n) => ({ ...n, key: false, window: undefined, mask: undefined, v: Object.fromEntries(Object.entries(n.v).filter(([k]) => !['blur', 'sharp', 'noise', 'glow', 'grain', 'detail'].includes(k))) })), out = new Grader().run(c, S * S, S, nodes); if (!out) return;
  x.drawImage(out, 0, 0); const d = x.getImageData(0, 0, S * S, S).data; const file = `${s.name || 'Look'}.cube`; triggerDownload(new Blob([writeCube(s.name, S, (i) => { const r = i % S, g = Math.floor(i / S) % S, b = Math.floor(i / (S * S)), o = (g * S * S + b * S + r) * 4; return [d[o] / 255, d[o + 1] / 255, d[o + 2] / 255]; })], { type: 'text/plain' }), file); toast(`Saved ${file}`, 'ok');
}
export const marks = (n: ColourNode) => [n.key && 'Colour mask', n.window && 'Window', n.lut && 'LUT', n.curves && Object.keys(n.curves).length > 0 && 'Curves'].filter(Boolean).join(', ');

/* Wheels */
/** A number that is changed by dragging it sideways, or typed after a click. */
const Num: React.FC<{ label: string; value: number; min: number; max: number; step: number; digits?: number; tone?: string; onChange: (v: number) => void }> = ({ label, value, min, max, step, digits = 2, tone, onChange }) => {
  const [typed, setTyped] = useState<string>(), from = useRef<{ x: number; v: number; far: boolean } | null>(null);
  if (typed !== undefined) return <input className="cg-num" autoFocus aria-label={label} value={typed} onFocus={(e) => e.currentTarget.select()} onChange={(e) => setTyped(e.target.value)} onBlur={() => { const v = parseFloat(typed.replace(',', '.')); if (Number.isFinite(v)) onChange(clamp(v, min, max)); setTyped(undefined); }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />;
  return <span className="cg-num" role="slider" tabIndex={0} aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value} style={{ '--tone': tone } as React.CSSProperties}
    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX, v: value, far: false }; }} onPointerMove={(e) => { const f = from.current; if (!f) return; const d = e.clientX - f.x; if (!f.far && Math.abs(d) < 3) return; f.far = true; onChange(clamp(f.v + d * step * (e.shiftKey ? 0.2 : 1), min, max)); }}
    onPointerUp={() => { const f = from.current; from.current = null; if (f && !f.far) setTyped(value.toFixed(digits)); }} onPointerCancel={() => { from.current = null; }}
    onKeyDown={(e) => { const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); onChange(clamp(value + by * step * 2, min, max)); } else if (e.key === 'Enter') setTyped(value.toFixed(digits)); }}>{value.toFixed(digits)}</span>;
};
export const Wheel: React.FC<{ g: Grade; id: string; name: string; size: number }> = ({ g, id, name, size }) => {
  const { s, sel } = g, t = useClock(s.engine.clock), its = inside(s.project, sel)!, k = its.of(t), it = still(its.item, k, true), key = (c: string) => named(g.node!.id, `${id}.${c}`), of = (c: string) => valueOf(it, key(c)), dial = nodeDial(key('y')), far = nodeDial(key('r')).max;
  const from = useRef<{ x: number; y: number; at: Pt } | null>(null), jog = useRef<{ x: number; v: number } | null>(null), rgb = ['r', 'g', 'b'].map(of), mean = (rgb[0] + rgb[1] + rgb[2]) / 3, at = toWheel(rgb[0], rgb[1], rgb[2]).map((v) => v / far) as Pt, all = ['y', 'r', 'g', 'b'].map(key);
  const put = (x: number, y: number) => { const r = Math.hypot(x, y), q = r > 1 ? 1 / r : 1, v = fromWheel(x * q * far, y * q * far); s.turn(sel, Object.fromEntries(['r', 'g', 'b'].map((c, i) => [key(c), clamp(mean + v[i], -far, far)])), `${id}c`); };
  const keys = all.map((a) => its.item.keys?.[a]), points = keys.flatMap((l) => l ?? []), prev = Math.max(...points.filter((p) => p.t < k - SAME).map((p) => p.t)), next = Math.min(...points.filter((p) => p.t > k + SAME).map((p) => p.t)), here = keys.some((l) => keyNear(l, k)), go = (x: number) => { s.engine.pause(); s.engine.seek(its.at(x)); };
  const dot: Dot = { here, any: points.length > 0, prev: Number.isFinite(prev) ? () => go(prev) : undefined, next: Number.isFinite(next) ? () => go(next) : undefined, toggle: () => s.setMany(sel, Object.fromEntries(all.map((a, i): [string, { keys?: Key[]; last?: number }] => { const v = valueOf(it, a); if (!here) return [a, { keys: putKey(keys[i], k, v, 'smooth') }]; const had = keyNear(keys[i], k); return [a, { keys: keys[i]?.filter((p) => p !== had), last: v }]; }))) };
  const still0 = Object.fromEntries(all.map((a) => [a, nodeDial(a).reset])), moved = all.some((a) => Math.abs(valueOf(it, a) - still0[a]) > 1e-4), span = dial.max - dial.min;
  const acts = (): Acts => [{ name: `Reset ${name}`, off: !moved, run: () => s.turn(sel, still0, `${id}0`) }, null, ...pointActs({ dot, fns: its.item.fns?.[key('y')] ?? [], at: its.of(its.from), setFns: (l) => s.setFns(sel, key('y'), l), clear: () => s.setMany(sel, Object.fromEntries(all.map((a) => [a, { last: valueOf(it, a) }]))), graph: () => { s.select(sel); s.graph(key('y')); } })];
  return <div className="cg-wheel" {...menu(acts, name)} style={{ '--d': `${size}px` } as React.CSSProperties}>
    <header><b>{name}</b><span className="kf-extra"><FnButton name={name} span={dial} points={its.item.keys?.[key('y')]?.length ?? 0} fns={its.item.fns?.[key('y')] ?? []} at={its.of(its.from)} onChange={(l, tag) => s.setFns(sel, key('y'), l, tag)} /><KeyDot name={name} dot={dot} /></span><button type="button" className="cg-undo" aria-label={`Reset ${name}`} disabled={!moved} onClick={() => s.turn(sel, still0, `${id}0`)}><IconArrowBackUp size={15} /></button></header>
    <div className="cg-disc" role="slider" tabIndex={0} aria-label={`${name} colour`} aria-valuenow={Math.round(Math.hypot(...at) * 100)} aria-valuetext={`${Math.round(Math.hypot(...at) * 100)} percent towards ${Math.round((Math.atan2(at[1], at[0]) * 180 / Math.PI + 360) % 360)} degrees`}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX, y: e.clientY, at }; }} onPointerMove={(e) => { const f = from.current; if (!f) return; const q = (e.shiftKey ? 0.2 : 0.75) / (size / 2); put(f.at[0] + (e.clientX - f.x) * q, f.at[1] - (e.clientY - f.y) * q); }} onPointerUp={() => { from.current = null; }} onPointerCancel={() => { from.current = null; }} onDoubleClick={() => put(0, 0)}
      onKeyDown={(e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); put(at[0] + d[0] * 0.02, at[1] + d[1] * 0.02); } }}><i style={{ left: `${50 + at[0] * 50}%`, top: `${50 - at[1] * 50}%` }} /></div>
    <div className="cg-jog" role="slider" tabIndex={0} aria-label={`${name} light`} aria-valuemin={dial.min} aria-valuemax={dial.max} aria-valuenow={of('y')} style={{ backgroundPositionX: `${((of('y') - dial.reset) / span) * 420}px` }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); jog.current = { x: e.clientX, v: of('y') }; }} onPointerMove={(e) => { const f = jog.current; if (f) s.turn(sel, { [key('y')]: clamp(f.v + ((e.clientX - f.x) / 420) * span * (e.shiftKey ? 0.2 : 1), dial.min, dial.max) }, `${id}y`); }} onPointerUp={() => { jog.current = null; }} onPointerCancel={() => { jog.current = null; }} onDoubleClick={() => s.turn(sel, { [key('y')]: dial.reset }, `${id}y`)}
      onKeyDown={(e) => { const by = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); s.turn(sel, { [key('y')]: clamp(of('y') + by * span * 0.005, dial.min, dial.max) }, `${id}y`); } }} />
    <div className="cg-nums">{(['y', 'r', 'g', 'b'] as const).map((c) => { const d = nodeDial(key(c)); return <Num key={c} label={`${name} ${{ y: 'light', r: 'red', g: 'green', b: 'blue' }[c]}`} value={of(c)} min={d.min} max={d.max} step={(d.max - d.min) / 420} tone={{ y: 'var(--text)', r: '#E03131', g: '#3FC557', b: '#3FC8FF' }[c]} onChange={(v) => s.turn(sel, { [key(c)]: v }, `${id}${c}`)} />; })}</div>
  </div>;
};
type Way = 'wheels' | 'bars' | 'log' | 'hdr'; const wayOf = (o: PaneProps['opt']): Way => (['wheels', 'bars', 'log', 'hdr'] as const).find((x) => x === o.way) ?? 'wheels';
const ALL4 = (l: readonly (readonly [string, string])[]) => l.flatMap(([id]) => ['y', 'r', 'g', 'b'].map((c) => `${id}.${c}`));
const WheelsHead: React.FC<PaneProps> = ({ opt, set }) => { const g = useGrade(); return <><Pick<Way> label="View" value={wayOf(opt)} items={[{ value: 'wheels', label: 'Wheels' }, { value: 'bars', label: 'Bars', tip: 'Every value as a slider with its own keyframes and functions' }, { value: 'log', label: 'Log', tip: 'Shadows, midtones and highlights kept apart' }, { value: 'hdr', label: 'HDR', tip: 'Seven zones of light, each with its own edge' }]} onChange={(way) => set({ way })} /><Which g={g} /><span className="is-end" /><Reset g={g} tip="Reset the wheels" on={(n) => n} ids={[...ALL4(WHEELS), ...ALL4(LOGS), ...idsOf(RANGES), ...idsOf(PRIMARY), ...(wayOf(opt) === 'hdr' ? idsOf(HDR) : [])]} /></>; };
const WheelsBody: React.FC<PaneProps> = (p) => {
  const { opt, w, h } = p;
  const g = useGrade(), way = wayOf(opt), list = way === 'log' ? [...LOGS, WHEELS[3]] : WHEELS; if (!g.clip) return <Empty />; if (way === 'hdr') return <HdrBody {...p} />;
  const cols = Math.max(1, Math.min(4, Math.floor((w - 16) / 148))), size = clamp(Math.min((w - 30) / cols - 26, h - 118), 78, 190);
  return <div className="ms-insp-body cg-body">
    {way === 'bars' ? <div className="is-many ms-many"><Dials g={g} ids={ALL4(WHEELS)} /></div> : <div className="cg-wheels" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>{list.map(([id, name]) => <Wheel key={id} g={g} id={id} name={name} size={size} />)}</div>}
    <div className="ms-many">{way === 'log' && <Dials g={g} ids={idsOf(RANGES)} />}<Dials g={g} ids={idsOf(PRIMARY)} /></div>
  </div>;
};

/* Colour curves */
export const HUED: [CurveId, string, string][] = [['hh', 'Hue to hue', 'Turns single colours into others'], ['hs', 'Hue to saturation', 'Makes single colours stronger or paler'], ['hl', 'Hue to light', 'Makes single colours brighter or darker'], ['ls', 'Light to saturation', 'Colour strength in shadows and highlights'], ['ss', 'Saturation to saturation', 'Strong and pale colours apart'], ['sl', 'Saturation to light', 'Brightness of strong and pale colours']];
const hsv = (r: number, g: number, b: number) => { const a = Math.max(r, g, b), d = a - Math.min(r, g, b); let h = 0; if (d) h = a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, a ? d / a : 0, (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255]; };
const CurveHead: React.FC<PaneProps> = () => {
  const g = useGrade(), { s, node } = g, { curve, tool } = s.colour, wide = HUED.find(([id]) => id === curve), used = (id: CurveId) => !!node?.curves?.[id]; const { setColour } = s; useEffect(() => () => setColour({ tool: '' }), [setColour]);
  return <><Pick<string> label="Curve" value={wide ? '' : curve} items={[['y', 'Light'], ['r', 'R'], ['g', 'G'], ['b', 'B']].map(([value, l]) => ({ value, label: used(value as CurveId) ? `${l} •` : l }))} onChange={(v) => setColour({ curve: v as CurveId, tool: '' })} />
    <Pop tip="More curves" className={cx(wide && 'is-lit')} button={<>{wide?.[1] ?? 'Hue curves'}</>}>{(shut) => HUED.map(([id, name, tip]) => <button key={id} type="button" aria-pressed={id === curve} title={tip} onClick={() => { setColour({ curve: id }); shut(); }}>{name}{used(id) ? ' •' : ''}</button>)}</Pop>
    {wide && <IconButton tip="Pick a colour in the picture" on={tool === 'bend'} disabled={!node} onClick={() => setColour({ tool: tool === 'bend' ? '' : 'bend' })}><IconColorPicker size={17} /></IconButton>}
    <Which g={g} /></>;
};
/** Adds points around a place so that only that part bends. */
export const pinch = (l: Pt[], x: number, y: number): Pt[] => { const at = (v: number) => (v + 1) % 1, near = (v: number) => l.some((p) => Math.abs(p[0] - v) < 0.05), sides = [at(x - 0.11), at(x + 0.11)].filter((v) => !near(v)).map((v): Pt => [v, 0.5]); return [...l.filter((p) => Math.abs(p[0] - x) > 0.02), ...sides, [x, y] as Pt].sort((a, b) => a[0] - b[0]); };
export const CurveBody: React.FC<PaneProps> = ({ w, h }) => {
  const g = useGrade(), { s, clip, node, at } = g, id = s.colour.curve, ref = useRef<HTMLCanvasElement>(null), hist = useRef(new Float32Array(64)), [pick, setPick] = useState(-1), held = useRef<{ i: number; l: Pt[]; gone: boolean } | null>(null), [, again] = useState(0);
  useClock(s.engine.clock); const keyed = node?.shapes?.[id], points = keyed?.length ? shapeAt(keyed, momentOf(g), id) : node?.curves?.[id] ?? restOf(id), P = 14, iw = w - P * 2, ih = h - P * 2, put = (l: Pt[], tag?: string) => form(g, id, l, tag && `cv${id}`);
  useEffect(() => setPick(-1), [id, node?.id]);
  usePicture(() => {
    const c = clip && s.engine.small(clip, before(fullOf(nowOf(s, clip, false)), node?.id ?? ''), 110); if (!c) return; const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, b = new Float32Array(64);
    for (let i = 0; i < d.length; i += 4) { const [H, S, L] = hsv(d[i], d[i + 1], d[i + 2]), v = id === 'r' ? d[i] / 255 : id === 'g' ? d[i + 1] / 255 : id === 'b' ? d[i + 2] / 255 : id === 'y' || id === 'ls' ? L : ROUND.includes(id) ? H : S; b[Math.min(63, Math.floor(v * 64))] += ROUND.includes(id) ? S : 1; }
    const top = Math.max(1, [...b].sort((x, y) => y - x)[2]); hist.current = b.map((v) => Math.min(1, Math.sqrt(v / top))); again((n) => n + 1);
  }, [clip, id, at]);
  useEffect(() => {
    const c = ref.current; if (!c || iw < 20 || ih < 20) return; const dpr = Math.min(2, devicePixelRatio || 1); c.width = w * dpr; c.height = h * dpr; const x = c.getContext('2d')!; x.scale(dpr, dpr); const css = getComputedStyle(c), ink = css.getPropertyValue('--text'), X = (v: number) => P + v * iw, Y = (v: number) => P + (1 - v) * ih;
    x.fillStyle = css.getPropertyValue('--ground'); x.beginPath(); x.roundRect(P, P, iw, ih, 8); x.fill(); x.save(); x.clip();
    if (ROUND.includes(id)) { const q = x.createLinearGradient(P, 0, P + iw, 0); for (let i = 0; i <= 12; i++) q.addColorStop(i / 12, `hsl(${i * 30} 75% 55%)`); x.globalAlpha = 0.28; x.fillStyle = q; x.fillRect(P, P, iw, ih); x.globalAlpha = 1; }
    else if (id !== 'y' && id !== 'r' && id !== 'g' && id !== 'b') { const q = x.createLinearGradient(P, 0, P + iw, 0); q.addColorStop(0, id === 'ls' ? '#1f1f1f' : '#999'); q.addColorStop(1, id === 'ls' ? '#fff' : '#E03131'); x.globalAlpha = 0.3; x.fillStyle = q; x.fillRect(P, P, iw, ih); x.globalAlpha = 1; }
    const line = { r: '#E03131', g: '#3FC557', b: '#3FC8FF' }[id as 'r'] ?? ink; x.globalAlpha = 0.16; x.fillStyle = line; x.beginPath(); x.moveTo(P, P + ih); hist.current.forEach((v, i) => x.lineTo(X((i + 0.5) / 64), Y(v * 0.9))); x.lineTo(P + iw, P + ih); x.fill();
    x.globalAlpha = 0.14; x.fillStyle = ink; for (const v of [0.25, 0.5, 0.75]) { x.fillRect(X(v), P, 1, ih); x.fillRect(P, Y(v), iw, 1); } x.globalAlpha = 1; x.restore();
    const f = smooth(points, ROUND.includes(id)); x.strokeStyle = line; x.lineWidth = 2.5; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= iw; i += 2) x.lineTo(P + i, Y(clamp(f(i / iw), 0, 1))); x.stroke();
    points.forEach(([a, b], i) => { if (held.current?.gone && held.current.i === i) return; x.beginPath(); x.arc(X(a), Y(b), i === pick ? 7 : 5.5, 0, 7); x.fillStyle = i === pick ? line : css.getPropertyValue('--ground'); x.fill(); x.lineWidth = 2.5; x.stroke(); });
  });
  if (!clip || !node) return <Empty />;
  const where = (e: { clientX: number; clientY: number }): Pt => { const r = ref.current!.getBoundingClientRect(), k = r.width / w || 1; return [((e.clientX - r.left) / k - P) / iw, 1 - ((e.clientY - r.top) / k - P) / ih]; }, near = (p: Pt, r = 14) => { let best = -1, far = r; points.forEach((q, i) => { const d = Math.hypot((q[0] - p[0]) * iw, (q[1] - p[1]) * ih); if (d < far) { far = d; best = i; } }); return best; }, least = ROUND.includes(id) ? 0 : 2;
  const drop = (i: number) => { if (points.length > least) put(points.filter((_, k) => k !== i)); setPick(-1); };
  return <div className="cg-bend"><canvas ref={ref} className="cg-curve" tabIndex={0} role="application" aria-label="Colour curve. Click to add a point, double-click to remove it" style={{ width: w, height: h }}
    onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); const p = where(e); let i = near(p, e.pointerType === 'touch' ? 26 : 14), l = points; if (i < 0) { const n: Pt = [clamp(p[0], 0, 1), clamp(p[1], 0, 1)]; l = ROUND.includes(id) && !l.length ? pinch([], n[0], n[1]) : [...l, n].sort((a, b) => a[0] - b[0]); if (l.length > 24) return; i = l.findIndex((q) => q[0] === n[0] && q[1] === n[1]); put(l, 'p'); } held.current = { i, l, gone: false }; setPick(i); }}
    onPointerMove={(e) => { const m = held.current; if (!m) return; const p = where(e), lo = m.i ? m.l[m.i - 1][0] + 0.008 : 0, hi = m.i < m.l.length - 1 ? m.l[m.i + 1][0] - 0.008 : 1, out = (p[0] < lo - 0.12 || p[0] > hi + 0.12 || p[1] < -0.25 || p[1] > 1.25) && m.l.length > least; m.gone = out; put(out ? m.l.filter((_, k) => k !== m.i) : m.l.map((q, k): Pt => (k === m.i ? [clamp(p[0], lo, hi), clamp(p[1], 0, 1)] : q)), 'p'); }}
    onPointerUp={() => { if (held.current?.gone) setPick(-1); held.current = null; }} onPointerCancel={() => { held.current = null; }} onDoubleClick={(e) => { const i = near(where(e)); if (i >= 0) drop(i); }}
    onKeyDown={(e) => { if (pick < 0 || !points[pick]) return; const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); const q = points[pick], lo = pick ? points[pick - 1][0] + 0.008 : 0, hi = pick < points.length - 1 ? points[pick + 1][0] - 0.008 : 1; put(points.map((x, k): Pt => (k === pick ? [clamp(q[0] + d[0] * 0.005, lo, hi), clamp(q[1] + d[1] * 0.005, 0, 1)] : x)), 'k'); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); drop(pick); } }} /><div className="cg-corner"><FormDot g={g} id={id} name="Curve" /><Reset g={g} tip="Reset this curve" on={(n0) => { const n = unform(n0, id), c = { ...n.curves }; delete c[id]; return { ...n, curves: Object.keys(c).length ? c : undefined }; }} /></div></div>;
};

/* Colour mask */
const Peek: React.FC<{ g: Grade }> = ({ g }) => { const { setColour, colour } = g.s; useEffect(() => () => setColour({ peek: 0, tool: '' }), [setColour]); return <Pick label="Show" value={`${colour.peek}`} items={[{ value: '0', label: 'Picture' }, { value: '1', label: 'Chosen', tip: 'Everything else turns grey' }, { value: '2', label: 'Mask', tip: 'White is chosen, black is not' }]} onChange={(v) => setColour({ peek: Number(v) as 0 | 1 | 2, node: g.node?.id ?? '' })} />; };
export const Swap: React.FC<{ label: string; on: boolean; set: (v: boolean) => void }> = ({ label, on, set }) => <div className="ms-line"><span>{label}</span><button type="button" className="cg-switch" role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)}><i /></button></div>;
const MaskHead: React.FC<PaneProps> = () => { const g = useGrade(), { tool } = g.s.colour; return <><IconButton tip="Pick colours in the picture. Drag to take in more of them" on={tool === 'pick'} disabled={!g.clip} onClick={() => g.s.setColour({ tool: tool === 'pick' ? '' : 'pick' })}><IconColorPicker size={17} /></IconButton><Peek g={g} /><Which g={g} /><span className="is-end" /><Reset g={g} tip="Remove the colour mask" on={(n) => ({ ...n, key: undefined, keyOut: undefined })} ids={idsOf(KEYER)} /></>; };
const MaskBody: React.FC<PaneProps> = () => {
  const g = useGrade(), t = useClock(g.s.engine.clock); void t; if (!g.clip || !g.node) return <Empty />; const n = listOf(nowOf(g.s, g.clip), g.board)[g.at], v = (id: string) => nodeValue(n, id), wide = Math.min(360, v('q.wide')), a = v('q.hue') - wide / 2;
  const strip = (name: string, paint: string, spans: [number, number][]) => <div className="cg-strip" aria-hidden title={name} style={{ background: paint }}>{spans.map(([x, y], i) => <i key={i} style={{ left: `${x * 100}%`, width: `${Math.max(0, y - x) * 100}%` }} />)}</div>, turns: [number, number][] = wide >= 360 ? [[0, 1]] : [-360, 0, 360].map((o): [number, number] => [clamp((a + o) / 360, 0, 1), clamp((a + wide + o) / 360, 0, 1)]).filter(([x, y]) => y > x);
  return <div className="ms-insp-body"><Swap label="Change only the chosen colours" on={!!n.key} set={(key) => g.patch((x) => ({ ...x, key }))} />
    <div className={cx('cg-body', !n.key && 'is-dim')}>{strip('Hue', 'linear-gradient(90deg, red, #ff0, lime, cyan, blue, magenta, red)', turns)}{strip('Saturation', 'linear-gradient(90deg, #888, #E03131)', [[v('q.s0'), v('q.s1')]])}{strip('Light', 'linear-gradient(90deg, #000, #fff)', [[v('q.l0'), v('q.l1')]])}<div className="ms-many"><Dials g={g} ids={idsOf(KEYER)} /></div><Swap label="Swap chosen and not chosen" on={!!n.keyOut} set={(keyOut) => g.patch((x) => ({ ...x, keyOut }))} /></div></div>;
};

/* Windows */
const KINDS: [WindowKind | '', string, React.ReactNode][] = [['', 'None', <IconX size={20} />], ['circle', 'Circle', <IconCircle size={20} />], ['box', 'Box', <IconRectangle size={20} />], ['fade', 'Gradient', <IconShadow size={20} />], ['pen', 'Pen', <IconLasso size={20} />], ['roto', 'Shapes', <IconVectorBezier2 size={20} />], ['magic', 'Magic', <IconWand size={20} />]];
const WindowHead: React.FC<PaneProps> = () => { const g = useGrade(); return <><Peek g={g} /><Which g={g} /><span className="is-end" /><Reset g={g} tip="Remove the window" on={(n) => ({ ...unform(n, 'pen'), window: undefined, windowOut: undefined, pen: undefined, roto: undefined, magic: undefined, shapes: undefined })} ids={idsOf(WINDOW)} /></>; };
const WindowBody: React.FC<PaneProps> = () => {
  const g = useGrade(), { s, clip, node } = g, { setColour } = s, [share, setShare] = useState(-1), [what, setWhat] = useState({ place: true, size: true, turn: true }), stop = useRef(false);
  useEffect(() => { setColour({ window: true }); return () => { stop.current = true; setColour({ window: false }); }; }, [setColour]); if (!clip || !node) return <Empty />;
  const a = s.engine.raw(clip), file = s.byId.get(assetOf(clip) ?? ''), film = file?.kind === 'video', choose = (kind: WindowKind | '') => { if (kind === 'pen' && a) afresh(g, ['w.x', 'w.y', 'w.turn', 'w.w', 'w.h'], (n) => ({ ...unform(n, 'pen'), window: 'pen', pen: [], v: { ...n.v, 'w.x': 0, 'w.y': 0, 'w.turn': 0, 'w.w': Math.min(2, a.w / a.h), 'w.h': 1, 'w.soft': n.v['w.soft'] ?? 0.05 } })); else if (kind === 'roto' && !node.roto?.length) { afresh(g, ['w.x', 'w.y', 'w.turn', 'w.w', 'w.h', 'w.soft'], (n) => ({ ...n, window: 'roto', roto: [], v: { ...n.v, 'w.w': 1, 'w.h': 1, 'w.soft': 0 } })); setColour({ tool: 'roto', shape: '' }); return; } else g.patch((n) => ({ ...n, window: kind || undefined })); setColour({ tool: kind === 'pen' ? 'pen' : kind === 'magic' && !node.magic ? 'magic' : '' }); };
  const run = async (dir: 1 | -1) => {
    const its = inside(s.project, g.sel)!, k = its.of(s.engine.clock.t), n = listOf(nowOf(s, clip), g.board)[g.at], v = (id: string) => nodeValue(n, id), fade = n.window === 'fade'; stop.current = false; s.engine.pause(); setShare(0);
    try {
      const x = v('w.x'), y = v('w.y'), { path, lost } = await follow(file!.url, k, dir > 0 ? (clip as Clip).to - 0.04 : (clip as Clip).from, { x: 0.5 + x, y: 0.5 + y, w: fade ? 0.2 : (v('w.w') * file!.h) / file!.w, h: fade ? 0.2 : v('w.h'), turn: v('w.turn'), round: n.window === 'circle' || n.window === 'roto' }, 1 / 15, (q) => { setShare(q); return !stop.current; });
      if (path.length > 1) { const l = thin(path), end = l.at(-1)!.t, lo = Math.min(k, end) - SAME, hi = Math.max(k, end) + SAME, merge = (id: string, of: (p: (typeof l)[number]) => number) => { const name = named(node.id, id); return [name, { keys: [...(clip.keys?.[name] ?? []).filter((p) => p.t < lo || p.t > hi), ...l.map((p): Key => ({ t: p.t, v: of(p), how: 'line' }))].sort((p, q) => p.t - q.t) }] as const; }; const fit = (p: number) => clamp(p, 0.01, 2);
        s.setMany(g.sel, Object.fromEntries([...(what.place ? [merge('w.x', (p) => x + p.dx), merge('w.y', (p) => y + p.dy)] : []), ...(what.size && !fade ? [merge('w.w', (p) => fit(v('w.w') * p.size)), merge('w.h', (p) => fit(v('w.h') * p.size))] : []), ...(what.turn && !(n.window === 'circle' && Math.abs(v('w.w') - v('w.h')) < 0.01) ? [merge('w.turn', (p) => v('w.turn') + p.turn)] : [])])); }
      if (lost) toast('It lost sight of it here. Move the window and follow on from this point', 'info', 5000); s.engine.seek(its.at(path.at(-1)!.t));
    } catch (e) { console.warn(e); toast('This video could not be followed', 'bad'); } finally { setShare(-1); }
  };
  return <div className="ms-insp-body">
    <div className="cg-kinds" role="radiogroup" aria-label="Window">{KINDS.map(([k, name, icon]) => <button key={name} type="button" role="radio" aria-checked={(node.window ?? '') === k} onClick={() => choose(k)}>{icon}<span>{name}</span></button>)}</div>
    {node.window === 'roto' && <RotoPanel g={g} />}{node.window === 'magic' && <><MagicPanel g={g} /><Swap label="Change what is outside" on={!!node.windowOut} set={(windowOut) => g.patch((n) => ({ ...n, windowOut }))} /></>}
    {node.window && node.window !== 'magic' && !(node.window === 'roto' && (s.colour.tool || !node.roto?.length)) && <>
      {s.colour.tool === 'pen' ? <div className="ms-line"><span>Click around the part you want</span><button type="button" className="ms-btn is-main" disabled={(node.pen?.length ?? 0) < 3} onClick={() => settle(g)}><IconCheck size={17} />Done</button></div>
        : film && (share >= 0 ? <button type="button" className="ms-btn cg-run" onClick={() => { stop.current = true; }} style={{ '--p': share } as React.CSSProperties}><IconPlayerStop size={17} />Following, {Math.round(share * 100)}%</button> : <div className="ms-pair"><button type="button" className="ms-btn" disabled={!what.place && !what.size && !what.turn} onClick={() => void run(-1)}><IconArrowLeft size={17} />Follow back</button><button type="button" className="ms-btn" disabled={!what.place && !what.size && !what.turn} onClick={() => void run(1)}>Follow forward<IconArrowRight size={17} /></button></div>)}
      {film && s.colour.tool !== 'pen' && <div className="cg-what" role="group" aria-label="What to follow">{([['place', 'Position'], ['size', 'Size'], ['turn', 'Rotation']] as const).map(([k, name]) => <button key={k} type="button" className="ms-chip" aria-pressed={what[k]} onClick={() => setWhat((q) => ({ ...q, [k]: !q[k] }))}>{name}</button>)}</div>}
      {node.window === 'pen' && s.colour.tool !== 'pen' && <div className="ms-line"><span>Outline</span><FormDot g={g} id="pen" name="Outline" /></div>}
      <Swap label="Change what is outside" on={!!node.windowOut} set={(windowOut) => g.patch((n) => ({ ...n, windowOut }))} /><div className="ms-many"><Dials g={g} ids={idsOf(WINDOW)} /></div>
    </>}
    {!node.window && <p className="ms-note">Pick a shape to change only one part of the picture. It can follow something that moves.</p>}
  </div>;
};
/** Puts a drawn outline's centre in its middle, so that it turns and is followed from there. */
function settle({ s, patch }: Grade) {
  patch((n) => { const p = n.pen ?? []; if (p.length < 3) return n; const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx0 = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = Math.max(0.01, (x1 - x0) / 2), ry = Math.max(0.01, (y1 - y0) / 2), v = (id: string) => nodeValue(n, id); return { ...n, pen: p.map((q): Pt => [(q[0] - cx0) / rx, (q[1] - cy) / ry]), v: { ...n.v, 'w.x': v('w.x') + cx0 / 2, 'w.y': v('w.y') + cy / 2, 'w.w': v('w.w') * rx, 'w.h': v('w.h') * ry } }; }); s.setColour({ tool: '' });
}

/** What the colour panels put on the picture: the window's outline and the colour picker. */
export const useOver = () => { const { s, clip, node } = useGrade(), { tool, window: w } = s.colour; return !!clip && !!node && !s.engine.exporting && (!!tool || !!s.colour.track || ((w || s.colour.tool !== '') && !!node.window)); };
export const Over: React.FC = () => {
  const g = useGrade(), { s, clip, node, at } = g, { engine } = s; useClock(engine.clock); const [, again] = useState(0); useEffect(() => again((n) => n + 1), [s.project]);
  const taken = useRef<number[][]>([]), src = useRef<HTMLCanvasElement | null>(null), ref = useRef<HTMLDivElement>(null), held = useRef(false);
  const b = clip && engine.frameOf(g.sel), W = engine.picture.width, H = engine.picture.height; if (!clip || !node || !b) return null;
  const { tool } = s.colour, now = nowOf(s, clip), n = listOf(now, g.board)[at] ?? node, asp = b.w / b.h, flipX = 'flipX' in now && now.flipX, flipY = 'flipY' in now && now.flipY, v = (id: string) => nodeValue(n, id), turn = (v('w.turn') * Math.PI) / 180, zx = v('w.w') / 2, zy = v('w.h') / 2;
  /** A place on the screen as shares of the clip's own picture. */
  const local = (e: { clientX: number; clientY: number }): Pt => { const r = ref.current!.parentElement!.getBoundingClientRect(), dx = ((e.clientX - r.left) / r.width) * W - b.x, dy = ((e.clientY - r.top) / r.height) * H - b.y, k = (-b.turn * Math.PI) / 180, x = (dx * Math.cos(k) - dy * Math.sin(k)) / b.w, y = (dx * Math.sin(k) + dy * Math.cos(k)) / b.h; return [0.5 + (flipX ? -x : x), 0.5 + (flipY ? -y : y)]; };
  /** The same place seen from the window: its centre is 0 and its edges are 1. */
  const seen = ([x, y]: Pt, square = false): Pt => { const X = (x - 0.5 - v('w.x')) * asp, Y = y - 0.5 - v('w.y'), p: Pt = [X * Math.cos(turn) + Y * Math.sin(turn), -X * Math.sin(turn) + Y * Math.cos(turn)]; return square ? p : [p[0] / zx, p[1] / zy]; };
  const set = (p: Record<string, number>, tag: string) => s.turn(g.sel, Object.fromEntries(Object.entries(p).map(([k, x]) => [named(node.id, k), x])), tag);
  const pull = (e: React.PointerEvent, on: (p: Pt, start: Pt) => void) => { if (e.button) return; e.preventDefault(); e.stopPropagation(); engine.pause(); const start = local(e), id = e.pointerId, move = (ev: PointerEvent) => { if (ev.pointerId === id) on(local(ev), start); }, end = (ev: PointerEvent) => { if (ev.pointerId !== id) return; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); }; window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end); };
  const sample = (e: React.PointerEvent) => {
    const c = src.current, p = local(e); if (!c || p[0] < 0 || p[1] < 0 || p[0] >= 1 || p[1] >= 1) return; const x = clamp(Math.floor(p[0] * c.width) - 1, 0, c.width - 3), y = clamp(Math.floor(p[1] * c.height) - 1, 0, c.height - 3), d = c.getContext('2d')!.getImageData(x, y, 3, 3).data, rgb = [0, 1, 2].map((k) => { let q = 0; for (let i = k; i < 36; i += 4) q += d[i]; return q / 9; });
    if (tool === 'white') { const m = (rgb[0] + rgb[1] + rgb[2]) / 3; if (m < 12) { toast('Pick a brighter spot'); return; } set(Object.fromEntries(['r', 'g', 'b'].map((q, i) => [`gain.${q}`, clamp(m / Math.max(8, rgb[i]) - 1, -1, 1)])), 'white'); return; }
    if (tool === 'key') { taken.current.push(rgb); const l = taken.current, mid = [0, 1, 2].map((k) => l.reduce((q, i) => q + i[k], 0) / l.length); tint(g, node.id, mid, 'key'); return; }
    if (tool === 'warp') { const [hue, sat] = hsv(rgb[0], rgb[1], rgb[2]); if (sat < 0.06) { toast('That spot is grey. Pick a colour'); return; } s.setColour({ point: pointFor(hue, sat), tool: '' }); return; }
    if (tool === 'bend') { const [hue, sat, light] = hsv(rgb[0], rgb[1], rgb[2]), { curve } = s.colour, x0 = ROUND.includes(curve) ? hue : curve === 'ls' ? light : sat; if (!held.current) return; held.current = false; { const l = n.curves?.[curve] ?? restOf(curve); form(g, curve, ROUND.includes(curve) ? pinch(l, x0, smooth(l, true)(x0)) : [...l.filter((z) => Math.abs(z[0] - x0) > 0.02), [x0, smooth(l, false)(x0)] as Pt].sort((i, j) => i[0] - j[0])); } s.setColour({ tool: '' }); return; }
    taken.current.push(hsv(rgb[0], rgb[1], rgb[2])); const l = taken.current, sx = l.reduce((q, i) => q + Math.cos(i[0] * 2 * Math.PI) * i[1], 0), sy = l.reduce((q, i) => q + Math.sin(i[0] * 2 * Math.PI) * i[1], 0), mid = (Math.atan2(sy, sx) / (2 * Math.PI) + 1) % 1, far = Math.max(...l.map((i) => { const q = Math.abs(i[0] - mid); return Math.min(q, 1 - q); })), low = (i: number, m: number) => clamp(Math.min(...l.map((q) => q[i])) - m, 0, 1), high = (i: number, m: number) => clamp(Math.max(...l.map((q) => q[i])) + m, 0, 1), grey = l.every((q) => q[1] < 0.08);
    const q = { 'q.hue': grey ? 0 : Math.round(mid * 360), 'q.wide': grey ? 360 : Math.round(clamp(far * 720 + 14, 14, 360)), 'q.s0': grey ? 0 : low(1, 0.12), 'q.s1': grey ? 0.14 : high(1, 0.12), 'q.l0': low(2, 0.12), 'q.l1': high(2, 0.12) }; g.edit((all) => all.map((z) => (z.id === node.id ? { ...z, key: true, v: { ...z.v, ...q } } : z)), 'pick');
  };
  const frame = { left: `${(b.x / W) * 100}%`, top: `${(b.y / H) * 100}%`, width: `${(b.w / W) * 100}%`, height: `${(b.h / H) * 100}%`, transform: `translate(-50%,-50%) rotate(${b.turn}deg) scale(${flipX ? -1 : 1},${flipY ? -1 : 1})` };
  const pen = tool === 'pen', corner = (e: React.PointerEvent, x: number, y: number) => pull(e, (p) => { const q = seen(p, true); set({ ...(x ? { 'w.w': clamp(Math.abs(q[0]) * 2, 0.01, 2) } : {}), ...(y ? { 'w.h': clamp(Math.abs(q[1]) * 2, 0.01, 2) } : {}) }, 'wsize'); });
  const putPen = (l: Pt[], tag?: string) => form(g, 'pen', l, tag);
  return <div ref={ref} className={cx('cg-over', !!tool && 'is-tool')}
    onPointerDown={(e) => { if (!tool || e.button || tool === 'roto' || tool === 'brush' || tool === 'rub') return; if (tool === 'magic' || tool === 'magicout') { e.stopPropagation(); e.preventDefault(); engine.pause(); mark(g, local(e), tool === 'magicout' || e.altKey); return; } e.stopPropagation(); e.preventDefault(); engine.pause(); if (pen) { const l = n.pen ?? []; if (l.length > 15) { toast('An outline can have 16 points'); return; } putPen([...l, seen(local(e))]); return; } e.currentTarget.setPointerCapture(e.pointerId); taken.current = []; src.current = engine.small(clip, before(fullOf(now), node.id), 640); held.current = true; sample(e); }}
    onPointerMove={(e) => { if (held.current && (tool === 'pick' || tool === 'key')) sample(e); }} onPointerUp={() => { if (held.current && (tool === 'white' || tool === 'key')) s.setColour({ tool: '' }); held.current = false; }} onPointerCancel={() => { held.current = false; }}>
    {!tool && <TrackOver g={g} frame={frame} local={local} pull={pull} />}
    {(tool === 'roto' || tool === 'brush' || tool === 'rub') && <RotoCatch g={g} n={n} local={local} seen={seen} />}
    {n.window === 'magic' && (s.colour.window || tool) && n.magic && Math.abs(n.magic.at - momentOf(g)) < 0.05 && <div className="cg-frame is-marks" style={frame}>{n.magic.marks.map((m, i) => <i key={i} className={cx('rt-mark', m.out && 'is-out')} style={{ left: `${m.x * 100}%`, top: `${m.y * 100}%` }} />)}</div>}
    {(s.colour.window || tool === 'roto') && n.window && n.window !== 'magic' && <div className="cg-frame" style={frame}>
      {!(n.window === 'roto' && (tool || !n.roto?.length)) && <div className={`cg-win is-${n.window}${pen ? ' is-pen-on' : ''}`} style={{ left: `${(0.5 + v('w.x')) * 100}%`, top: `${(0.5 + v('w.y')) * 100}%`, width: n.window === 'fade' ? '300%' : `${(v('w.w') / asp) * 100}%`, height: n.window === 'fade' ? `${Math.max(0.5, v('w.soft') * 100)}%` : `${v('w.h') * 100}%`, transform: `translate(-50%,-50%) rotate(${v('w.turn')}deg)` }} onPointerDown={(e) => { if (pen) return; const x = v('w.x'), y = v('w.y'); pull(e, (p, q) => set({ 'w.x': clamp(x + p[0] - q[0], -1, 1), 'w.y': clamp(y + p[1] - q[1], -1, 1) }, 'wmove')); }}>
        {n.window === 'pen' && <svg viewBox="-1 -1 2 2" preserveAspectRatio="none" aria-hidden><polygon points={(n.pen ?? []).map((p) => p.join()).join(' ')} vectorEffect="non-scaling-stroke" /></svg>}
        {n.window === 'pen' && (n.pen ?? []).map((p, i) => <i key={i} className="is-dot" style={{ left: `${50 + p[0] * 50}%`, top: `${50 + p[1] * 50}%` }} onPointerDown={(e) => { if (pen && i === 0 && (n.pen?.length ?? 0) > 2) { e.stopPropagation(); settle(g); return; } pull(e, (q) => putPen((n.pen ?? []).map((z, k) => (k === i ? seen(q) : z)), 'pen')); }} onDoubleClick={() => { if ((n.pen?.length ?? 0) > 3) { const out = (l: Pt[] = []) => l.filter((_, k) => k !== i); g.patch((q) => ({ ...q, pen: out(q.pen), shapes: q.shapes?.pen ? { ...q.shapes, pen: q.shapes.pen.map((x) => ({ ...x, p: out(x.p) })) } : q.shapes })); } }} />)}
        {!pen && n.window !== 'fade' && ([[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [1, 0], [0, 1], [-1, 0]] as const).map(([x, y]) => (n.window === 'pen' && !(x && y) ? null : <i key={`${x}${y}`} style={{ left: `calc(${50 + x * 50}% + ${n.window === 'pen' ? x * 20 : 0}px)`, top: `calc(${50 + y * 50}% + ${n.window === 'pen' ? y * 20 : 0}px)` }} onPointerDown={(e) => corner(e, x, y)} />))}
        {!pen && <i className="is-turn" onPointerDown={(e) => { const was = v('w.turn'); pull(e, (p, q) => { const ang = (z: Pt) => (Math.atan2(z[1] - 0.5 - v('w.y'), (z[0] - 0.5 - v('w.x')) * asp) * 180) / Math.PI; let r = was + ang(p) - ang(q); r = ((((r + 180) % 360) + 360) % 360) - 180; const near = Math.round(r / 45) * 45; set({ 'w.turn': Math.abs(r - near) < 3 ? near : Math.round(r) }, 'wturn'); }); }} />}
      </div>}{n.window === 'roto' && <RotoLines g={g} n={n} asp={asp} local={local} seen={seen} pull={pull} />}
    </div>}
  </div>;
};
/** Keeps the engine showing what the colour panels ask for. */
export const PeekSync: React.FC = () => {
  const { s, clip, node } = useGrade(), { peek, before } = s.colour, { engine } = s, c = clip?.id, n = node?.id;
  const { view, tool } = s.colour, traced = tool === 'roto' || tool === 'magic' ? s.colour.node : ''; useEffect(() => { engine.view = traced && c ? { clip: c, id: traced, into: true } : view && c ? { clip: c, id: view } : undefined; if (!engine.playing) engine.draw(); }, [engine, view, traced, c]);
  useEffect(() => { engine.before = before; engine.peek = peek && c && n ? { clip: c, id: n, how: peek } : undefined; if (!engine.playing) engine.draw(); }, [engine, peek, before, c, n]); return null;
};

/* Sharpness and the like, and the mixer */
const DetailHead: React.FC<PaneProps> = () => { const g = useGrade(); return <><Which g={g} /><span className="is-end" /><Reset g={g} tip="Reset" on={(n) => n} ids={idsOf(DETAIL)} /></>; };
const DetailBody: React.FC<PaneProps> = () => { const g = useGrade(); return g.clip ? <div className="ms-insp-body is-many"><Dials g={g} ids={idsOf(DETAIL)} /></div> : <Empty />; };
const MixerHead: React.FC<PaneProps> = () => { const g = useGrade(); return <><Which g={g} /><span className="is-end" /><Reset g={g} tip="Reset the mixer" on={(n) => n} ids={idsOf(MIXER)} /></>; };
const MixerBody: React.FC<PaneProps> = () => { const g = useGrade(); return g.clip ? <div className="ms-insp-body">{(['r', 'g', 'b'] as const).map((c, i) => <section key={c} className="cg-mix" style={{ '--hue': [HUE.red, HUE.green, HUE.blue][i] } as React.CSSProperties}><div className="ms-many"><Dials g={g} ids={idsOf(MIXER).filter((x) => x[4] === c)} /></div></section>)}</div> : <Empty />; };

/* Looks, LUTs and stills */
const LooksHead: React.FC<PaneProps> = () => { const { s, clip } = useGrade(); return <button type="button" className="ms-chip kf-clear" disabled={!clip?.nodes?.some(works)} onClick={() => { s.keepStill({ id: uid(), name: `Still ${s.stills.filter((x) => !x.lut).length + 1}`, nodes: nowOf(s, clip!).nodes! }); }}>Save this look</button>; };
const LooksBody: React.FC<PaneProps> = () => {
  const g = useGrade(), { s, clip, nodes } = g, box = useRef<HTMLDivElement>(null), file = useRef<HTMLInputElement>(null), all: (Still & { ship?: boolean })[] = [...s.stills, ...LOOKS.map((l) => ({ ...l, id: l.name, ship: true }))];
  usePicture(() => { if (s.engine.playing) return; box.current?.querySelectorAll<HTMLCanvasElement>('canvas').forEach((c, i) => clip && all[i] && s.engine.small(clip, all[i].nodes, 150, c)); }, [clip?.id, assetOf(clip), s.stills]);
  const put = (x: Still & { ship?: boolean }) => { if (!clip) return; if (!x.ship && !x.lut) { g.edit(() => renew(x.nodes)); return; } const n: ColourNode = { ...x.nodes[0], id: uid(), look: true, name: x.name }; g.edit((l) => { const had = l.findIndex((q) => q.look); if (had >= 0) return l[had].name === x.name ? (remove(l, l[had].id)) : replace(l, l[had].id, n); return l.length === 1 && !works(l[0]) && !l[0].key && !l[0].window ? [n] : room(after(l, outOf(l), n)); }); s.setColour({ board: g.board, node: n.id }); };
  const read = async (list: FileList) => { for (const f of list) try { const lut = readCube(await f.text(), f.name.replace(/\.cube$/i, '')); const x: Still = { id: uid(), name: lut.name, lut: true, nodes: [{ id: 'lut', v: {}, lut }] }; s.keepStill(x); put(x); } catch (e) { toast(`${f.name}: ${(e as Error).message}`, 'bad', 5000); } };
  return <div className="ms-lib" ref={box}><input ref={file} type="file" accept=".cube" multiple hidden onChange={(e) => { if (e.target.files) void read(e.target.files); e.target.value = ''; }} /><div className="ms-grid">
    <button type="button" className="ms-tray is-tile" onClick={() => file.current?.click()}><svg aria-hidden><rect x="1.5" y="1.5" rx="10" /></svg><IconPlus size={26} stroke={2.2} /><span>LUT (.cube)</span></button>
    {all.map((x) => <div key={x.id} className="cg-look"><button type="button" className="ms-card" disabled={!clip} aria-pressed={nodes.some((n) => n.look && n.name === x.name)} onClick={() => put(x)}><canvas width={96} height={72} /><span>{x.name}</span></button>{!x.ship && <button type="button" className="ms-asset-x" aria-label={`Remove ${x.name}`} onClick={() => s.dropStill(x.id)}><IconX size={14} /></button>}</div>)}
  </div></div>;
};

/** Merges and mask mixers have no colours of their own. */
/** Small pictures of every effect on this clip, drawn one at a time so that nothing waits for them. */
const useSamples = (box: React.RefObject<HTMLDivElement | null>, clip: Layer | undefined, s: Studio, key: string) => {
  const run = useRef(0); useEffect(() => () => cancelAnimationFrame(run.current), []);
  usePicture(() => {
    if (!clip || s.engine.playing || !box.current) return; cancelAnimationFrame(run.current); const top = box.current.closest('.fx-room') ?? box.current.closest('.ms-lib') ?? box.current;
    const todo = [...box.current.querySelectorAll<HTMLCanvasElement>('canvas')], next = () => { const r = top.getBoundingClientRect(), i = todo.findIndex((c) => { const q = c.getBoundingClientRect(); return q.bottom > r.top - 60 && q.top < r.bottom + 60; }); if (i < 0 || s.engine.playing) return; const [c] = todo.splice(i, 1); s.engine.small(clip, [{ id: 'fx', v: {}, fx: c.dataset.fx }], 150, c); run.current = requestAnimationFrame(next); }; next();
    (top as HTMLElement).onscroll = () => { cancelAnimationFrame(run.current); run.current = requestAnimationFrame(next); };
  }, [clip?.id, assetOf(clip), key]);
};
/** All effects with a search field, for the library. */
export const EffectsShelf: React.FC<PaneProps> = (p) => <div className="fx-shelf"><input type="search" className="ms-field" placeholder="Search effects" aria-label="Search effects" value={(p.opt.find as string) ?? ''} onChange={(e) => p.set({ find: e.target.value })} /><EffectsBody {...p} opt={{ find: p.opt.find, tab: 'list' }} set={() => undefined} /></div>;
/** Sets the colour a keyer takes out. */
const tint = (g: Grade, id: string, [r, y, b]: number[], tag?: string) => { const fx = `f.${g.nodes.find((n) => n.id === id)?.fx}`, [hue, sat] = hsv(r, y, b), lit = Math.max(r, y, b) / 255; g.s.turn(g.sel, { [named(id, `${fx}.hue`)]: Math.round(hue * 360), [named(id, `${fx}.sat`)]: sat, [named(id, `${fx}.lit`)]: lit }, tag); };
/** The colour of a keyer: taken from the picture, found by itself, or chosen. */
export const KeyColour: React.FC<{ g: Grade; n: ColourNode }> = ({ g, n }) => {
  const { s, clip } = g, e = effectOf(n.fx), on = s.colour.tool === 'key' && s.colour.node === n.id; useEffect(() => () => s.setColour({ tool: '' }), [n.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!clip || e?.group !== 'Keying' || !e.names.includes('hue')) return null;
  const v = (id: string) => nodeValue(n, `f.${n.fx}.${id}`), rgb = [5, 3, 1].map((k) => { const q = (k + v('hue') / 60) % 6; return Math.round(255 * v('lit') * (1 - v('sat') * clamp(Math.min(q, 4 - q), 0, 1))); });
  /** The strongest colour along the edges is nearly always the screen. */
  const find = () => { const c = s.engine.small(clip, before(fullOf(nowOf(s, clip)), n.id), 160); if (!c) return; const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, bins = new Map<number, number[]>(); for (let i = 0; i < c.width * c.height; i++) { const x = i % c.width, y = (i / c.width) | 0; if (d[i * 4 + 3] < 128 || (x > c.width * 0.15 && x < c.width * 0.85 && y > c.height * 0.15)) continue; const p = [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]], [h, sat, l] = hsv(p[0], p[1], p[2]); if (sat < 0.25 || l < 0.12) continue; const k = Math.round(h * 24) % 24, b = bins.get(k) ?? [0, 0, 0, 0]; b[0] += p[0]; b[1] += p[1]; b[2] += p[2]; b[3]++; bins.set(k, b); } const best = [...bins.values()].sort((a, b) => b[3] - a[3])[0]; if (!best || best[3] < 40) { toast('No screen found at the edges. Pick its colour in the picture'); return; } tint(g, n.id, best.map((q) => q / best[3])); };
  return <div className="cm-key"><label className="cm-swatch" style={{ background: `rgb(${rgb.join()})` }} title="Choose a colour"><input type="color" aria-label="Key colour" value={`#${rgb.map((q) => q.toString(16).padStart(2, '0')).join('')}`} onChange={(x) => tint(g, n.id, [1, 3, 5].map((i) => parseInt(x.target.value.slice(i, i + 2), 16)), 'key')} /></label>
    <button type="button" className="ms-btn" aria-pressed={on} onClick={() => s.setColour({ board: g.board, node: n.id, tool: on ? '' : 'key', view: '' })}><IconColorPicker size={17} />{on ? 'Tap the screen colour' : 'Pick in the picture'}</button><button type="button" className="ms-btn" onClick={find}>Auto</button></div>;
};
/** Says so when an effect rests because its strip on the timeline is shorter than the layer. */
export const Resting: React.FC<{ g: Grade; n: ColourNode }> = ({ g, n }) => { useClock(g.s.engine.clock); const t = momentOf(g); if (!n.when || (t >= n.when[0] && t <= n.when[1])) return null; const its = inside(g.s.project, g.sel); return <div className="cm-rest"><span>Not working here. Its strip covers {n.when.map((x) => `${Math.max(0, its ? its.at(x) - its.from : x).toFixed(1)}`).join(' to ')} s of this layer.</span><button type="button" className="ms-btn" onClick={() => g.edit((l) => l.map((x) => (x.id === n.id ? { ...x, when: undefined } : x)))}>Use it all the time</button></div>; };
/** One effect that is on a layer, with its sliders. */
const Applied: React.FC<{ open: boolean; onOpen: (open: boolean) => void }> = ({ open, onOpen }) => {
  const g = useGrade(), { s, node: n, nodes, sel } = g, e = effectOf(n?.fx); if (!n || !e) return null;
  const flip = () => g.patch((x) => ({ ...x, off: !x.off })), move = (by: 1 | -1) => g.edit((q) => shift(q, n.id, by) ?? q), gone = () => g.edit((q) => remove(q, n.id));
  return <section className={cx('fx-one', n.off && 'is-off')} data-node={n.id}>
    <header {...menu(() => [{ name: 'On', on: !n.off, run: flip }, { name: 'Move up', off: !shift(nodes, n.id, -1), run: () => move(-1) }, { name: 'Move down', off: !shift(nodes, n.id, 1), run: () => move(1) }, { name: 'Show in the node graph', run: () => { s.setColour({ board: g.board, node: n.id }); s.show('nodes', { mode: sel.kind === 'whole' ? 'whole' : g.board }); } }, null, { name: 'Remove', bad: true, run: gone }], e.name)}>
      <button type="button" aria-expanded={open} onClick={() => onOpen(!open)}><IconChevronRight size={15} stroke={2.6} />{e.name}</button>
      {open && <Reset g={g} tip="Reset this effect" on={(x) => x} ids={e.dials.map((d) => d.id)} />}<IconButton tip={n.off ? 'Turn on' : 'Turn off'} onClick={flip}><IconPower size={16} /></IconButton><IconButton tip="Remove" onClick={gone}><IconTrash size={16} /></IconButton></header>
    {open && <><Resting g={g} n={n} /><KeyColour g={g} n={n} />{[...e.dials, MIX].map((d) => <Turn key={d.id} sel={sel} dial={nodeDial(named(n.id, d.id))} />)}
      <label className="ms-line"><span>Mix as</span><select className="ms-field" aria-label="Mix as" value={n.blend ?? 'normal'} onChange={(x) => g.patch((y) => ({ ...y, blend: x.target.value as Blend }))}>{BLENDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label></>}
  </section>;
};
/** What is on a layer in the order it works, from the compositing graph and then from the colours. */
const appliedTo = (clip: Layer) => (['comp', 'nodes'] as const).flatMap((board) => listOf(clip, board).filter((n) => effectOf(n.fx)).map((n) => ({ board, n })));
const AppliedList: React.FC<{ clip: Layer; isOpen: (id: string) => boolean; onOpen: (id: string, open: boolean) => void }> = ({ clip, isOpen, onOpen }) => <>{appliedTo(clip).map(({ board, n }) => <BoardContext.Provider key={n.id} value={board}><NodeContext.Provider value={n.id}><Applied open={isOpen(n.id)} onOpen={(v) => onOpen(n.id, v)} /></NodeContext.Provider></BoardContext.Provider>)}</>;
/** Every effect on a clip, each with its sliders. Another one can be dropped on it. */
export const EffectStack: React.FC = () => {
  const { s, clip } = useGrade(), [shut, setShut] = useState<string[]>([]); if (!clip) return <Empty />;
  return <div className="ms-insp-body fx-stack" onDragOver={(e) => { if (e.dataTransfer.types.includes(FX_CARD)) e.preventDefault(); }} onDrop={(e) => { const fx = e.dataTransfer.getData(FX_CARD); if (!fx) return; e.preventDefault(); e.stopPropagation(); layEffect(s, clip.id, fx); }}>
    <AppliedList clip={clip} isOpen={(id) => !shut.includes(id)} onOpen={(id, v) => setShut(v ? shut.filter((x) => x !== id) : [...shut, id])} />
    {!appliedTo(clip).length && <p className="ms-note">Drag an effect onto a clip, a text, the picture or here.</p>}
    <button type="button" className="ms-btn" onClick={() => (s.shelves.size ? s.openTab('effects') : s.show('effects'))}><IconPlus size={17} />Add an effect</button></div>;
};
/** Effects on a phone, all in one place: what is on the layer, with one of them open, and every effect there is below. */
const EffectsRoom: React.FC<PaneProps> = (p) => {
  const { s, clip } = useGrade(), box = useRef<HTMLDivElement>(null), node = s.colour.node, [open, setOpen] = useState(node), find = String(p.opt.find ?? '').trim(), list = clip ? appliedTo(clip) : [], ids = list.map((x) => x.n.id).join();
  // One that was just added, or pressed on the timeline, opens and comes into view.
  useEffect(() => { setOpen(node); }, [node]);
  useEffect(() => { if (open && ids.includes(open)) box.current?.querySelector(`[data-node="${open}"]`)?.scrollIntoView({ block: 'start' }); }, [open, ids]);
  if (!clip) return <Empty />;
  return <div className="ms-lib fx-room" ref={box}>
    {!find && list.length > 0 && <div className="fx-stack"><h4>{clip.id === 'whole' ? 'On the whole video' : 'text' in clip ? 'On this text' : 'On this clip'}</h4><AppliedList clip={clip} isOpen={(id) => id === open} onOpen={(id, v) => setOpen(v ? id : '')} /></div>}
    <EffectsBody {...p} opt={{ find }} set={() => undefined} /></div>;
};
const EffectsHead: React.FC<PaneProps> = ({ opt, set, w }) => { const g = useGrade(), e = effectOf(g.node?.fx), list = opt.tab !== 'set' || !e; if (g.s.compact) return <><b>Effects</b><span className="is-end" /><input type="search" className="ms-field fx-find" placeholder="Search" aria-label="Search effects" value={(opt.find as string) ?? ''} onChange={(x) => set({ find: x.target.value })} /></>; return <><Pick label="Effects" value={list ? 'list' : 'set'} items={[{ value: 'list', label: 'All' }, { value: 'set', label: e && w > 300 ? e.name : 'Settings' }]} onChange={(tab) => set({ tab: tab === 'set' && !e ? 'list' : tab })} />{list ? w > 240 && <><span className="is-end" /><input type="search" className="ms-field fx-find" placeholder="Search" aria-label="Search effects" value={(opt.find as string) ?? ''} onChange={(x) => set({ find: x.target.value })} /></> : <><Which g={g} /><span className="is-end" /><Reset g={g} tip="Reset this effect" on={(n) => n} ids={e.dials.map((d) => d.id)} /></>}</>; };
/** Files to put into the graph: pull one onto a node, a wire or an empty spot, or press it to lay it over the chosen node. */
const GraphFiles: React.FC<{ find: string }> = ({ find }) => {
  const g = useGrade(), { s, clip, node } = g, files = s.assets.filter((a) => a.kind !== 'audio' && !a.hidden && (!find || a.name.toLowerCase().includes(find))); if (!clip) return <Empty />;
  return <div className="ms-lib"><div className="ms-grid"><button type="button" className="ms-tray is-tile" onClick={() => s.browse('media')}><svg aria-hidden><rect x="1.5" y="1.5" rx="10" /></svg><IconPlus size={24} stroke={2.2} /><span>{s.busy ? 'Reading…' : 'Import'}</span></button>
    {files.map((a) => <div key={a.id} className="ms-asset" draggable onDragStart={(e) => { e.dataTransfer.setData(DRAG_TYPE, a.id); e.dataTransfer.effectAllowed = 'copy'; }} onContextMenu={(e) => openMenu(e, [{ name: 'Lay on top', run: () => topped(g, node?.id ?? '', a.id) }, { name: 'Put underneath', run: () => topped(g, node?.id ?? '', a.id, true) }, { name: 'Bring in without a wire', run: () => plant(g, node?.id ?? '', (l, _, x) => firm([x, ...firm(l)]), { kind: 'source', asset: a.id, from: [] }) }], a.name)}><button type="button" className="ms-asset-b" aria-label={`Lay ${a.name} over the chosen node`} onClick={() => topped(g, node?.id ?? '', a.id)}>{a.thumb && <img src={a.thumb} alt="" draggable={false} />}<i><IconPlus size={17} stroke={2.6} /></i></button><span>{a.name}</span></div>)}</div></div>;
};
/** Nodes that make numbers for the settings of other nodes. */
const GraphNumbers: React.FC<{ find: string }> = ({ find }) => { const g = useGrade(), { s, clip } = g; if (!clip) return <Empty />; return <div className="ms-lib"><div className="ng-nums">{NUMBERS.filter((m) => !find || `${m.name} ${m.hint}`.toLowerCase().includes(find)).map((m) => <button key={m.id} type="button" onClick={() => s.onNodes(clip.id, (l) => [...l, { id: newNode().id, num: m.id, home: g.board, v: {} }], undefined, 'nums')}><b>{m.name}</b><span>{m.hint}</span></button>)}</div></div>; };
/** The graph, with all effects in a drawer on its right. Where it is narrow the drawer lies over the graph. */
const GraphBody: React.FC<PaneProps> = (p) => {
  const { opt, set, w } = p, s = useStudio(), open = drawer(p), tab = (opt.side as string) ?? 'fx', over = w < 440, most = over ? w - 40 : Math.max(120, w - 220), fit = (v: number) => clamp(v, 110, Math.max(110, most)), size = fit((opt.fxw as number | undefined) ?? (over ? 300 : clamp(Math.round(w * 0.34), 196, 260))), from = useRef<{ x: number; w: number } | null>(null);
  return <div className={cx('ng-with', open && over && 'is-over')}>
    <div className="ng-main"><NodesBody {...p} w={open && !over ? w - size : w} /></div>
    {open && over && <button type="button" className="ng-veil" aria-label="Hide the effects" onClick={() => set({ fx: false })} />}
    {open && <aside className="ng-drawer" style={{ width: size }} aria-label="Effects"><div className="ng-grip" role="separator" aria-orientation="vertical" aria-label="Width of the effects" aria-valuenow={size} aria-valuemin={110} aria-valuemax={most} tabIndex={0} onPointerDown={(e) => { if (e.button) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX, w: size }; }} onPointerMove={(e) => { const f = from.current; if (f) set({ fxw: fit(f.w + f.x - e.clientX) }); }} onPointerUp={() => { from.current = null; }} onPointerCancel={() => { from.current = null; }} onDoubleClick={() => set({ fxw: undefined })} onKeyDown={(e) => { const d = { ArrowLeft: 16, ArrowRight: -16 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); set({ fxw: fit(size + d) }); } }} />
      <header {...menu(() => [{ name: 'Open as its own panel', off: over && s.compact, run: () => { set({ fx: false }); s.show('effects'); } }, { name: 'Usual width', off: opt.fxw === undefined, run: () => set({ fxw: undefined }) }, { name: 'Hide', run: () => set({ fx: false }) }], 'Effects')}><Pick label="Drawer" value={tab} items={[{ value: 'fx', label: 'Effects' }, { value: 'files', label: 'Files' }, { value: 'nums', label: 'Numbers' }]} onChange={(side) => set({ side, find: '' })} /><input type="search" className="ms-field fx-find" placeholder="Search" aria-label="Search" value={(opt.find as string) ?? ''} onChange={(e) => set({ find: e.target.value })} /></header>
      {tab === 'files' ? <GraphFiles find={String(opt.find ?? '').trim().toLowerCase()} /> : tab === 'nums' ? <GraphNumbers find={String(opt.find ?? '').trim().toLowerCase()} /> : <EffectsBody {...p} w={size} opt={{ find: opt.find, tab: 'list' }} set={(x) => { if ('tab' in x && over) set({ fx: false }); }} />}</aside>}
  </div>;
};
const EffectsBody: React.FC<PaneProps> = ({ opt, set }) => {
  const g = useGrade(), { s, clip, node } = g, box = useRef<HTMLDivElement>(null), now = effectOf(node?.fx), find = String(opt.find ?? '').trim().toLowerCase(), hit = (e: Effect) => !find || `${e.name} ${e.group}`.toLowerCase().includes(find), show = opt.tab === 'set' && now; useSamples(box, clip, s, `${find}${!!show}`);
  if (!clip) return <Empty />;
  if (show) return <div className="ms-insp-body is-many"><Resting g={g} n={node!} /><KeyColour g={g} n={node!} /><Dials g={g} ids={[...now.dials.map((d) => d.id), MIX.id]} /><label className="ms-line"><span>Mix as</span><select className="ms-field" aria-label="Mix as" value={node!.blend ?? 'normal'} onChange={(e) => g.patch((n) => ({ ...n, blend: e.target.value as Blend }))}>{BLENDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label><button type="button" className="ms-btn" onClick={() => { g.edit((l) => remove(l, node!.id)); set({ tab: 'list' }); }}><IconTrash size={17} />Remove</button></div>;
  const groups = GROUPS.map((name) => [name, EFFECTS.filter((e) => e.group === name && hit(e))] as const).filter(([, l]) => l.length);
  return <div className="ms-lib"><div className="ms-grid fx-list" ref={box}>{groups.map(([name, l]) => <React.Fragment key={name}><h4>{name}</h4>{l.map((e) => <div key={e.id} className="cg-look"><button type="button" className="ms-card" aria-pressed={!s.compact && now === e} draggable onDragStart={(x) => { x.dataTransfer.setData(FX_CARD, e.id); x.dataTransfer.effectAllowed = 'copy'; }} onClick={() => { if (s.compact && !document.querySelector('.ms .ng')) { layEffect(s, clip.id, e.id); return; } plantEffect(g, e.id); /* A graph in sight shows the settings on the node itself. */ if (!document.querySelector('.ms .ng')) set({ tab: 'set' }); }} onContextMenu={(x) => openMenu(x, [{ name: 'Add after this node', run: () => plantEffect(g, e.id) }, { name: 'Add at the end', run: () => plantEffect(g, e.id, outOf(g.nodes)) }], e.name)}><canvas data-fx={e.id} width={96} height={72} /><span>{e.name}</span></button></div>)}</React.Fragment>)}{!groups.length && <p className="ms-note">No effect with that name.</p>}</div></div>;
};
const own = (Body: React.FC<PaneProps>): React.FC<PaneProps> => (p) => { const { node } = useGrade(); return node?.kind ? <p className="ms-note kf-empty">This node has no colours of its own. Choose another one to change its colours.</p> : <Body {...p} />; };
/** What a compositor reaches for most, above the graph. */
const CompBody: React.FC<PaneProps> = (p) => {
  const g = useGrade(), { s, clip, node } = g; if (!clip) return <Empty />;
  const id = node?.id ?? '', files = s.assets.filter((a) => a.kind !== 'audio' && !a.hidden), fx = (name: string, icon: React.ReactNode, x: string) => ({ name, icon, run: () => plantEffect(g, x) }), roto = (kind: 'roto' | 'magic') => { plant(g, id, after, { fx: 'cutm', window: kind, name: kind === 'roto' ? 'Roto' : 'Magic mask', ...(kind === 'roto' ? { roto: [] } : {}), v: { 'w.w': 1, 'w.h': 1, 'w.soft': 0 } }); s.setColour({ tool: kind, shape: '', window: true }); };
  const tools: { name: string; icon: React.ReactNode; run?: () => void; more?: () => Acts }[] = [
    { name: 'Keyer', icon: <IconColorPicker size={17} />, more: () => EFFECTS.filter((e) => e.group === 'Keying').map((e) => ({ name: e.name, run: () => plantEffect(g, e.id) })) }, { name: 'Roto', icon: <IconVectorBezier2 size={17} />, run: () => roto('roto') }, { name: 'Magic mask', icon: <IconWand size={17} />, run: () => roto('magic') },
    { name: 'Merge', icon: <IconArrowMerge size={17} />, more: () => [{ name: 'A file underneath', off: !files.length, more: () => files.map((a) => ({ name: a.name, run: () => topped(g, id, a.id, true) })) }, { name: 'A file on top', off: !files.length, more: () => files.map((a) => ({ name: a.name, run: () => topped(g, id, a.id) })) }, null, ...OPLIST.map(([group, l]) => ({ name: group, more: () => l.map(([how, name]) => ({ name, run: () => plant(g, id, after, { kind: 'merge', how }) })) }))] },
    { name: 'Mask', icon: <IconVignette size={17} />, more: () => MASKS.map(([k, name]) => ({ name, run: () => maskFor(g, id, k) })) }, fx('Transform', <IconTransform size={17} />, 'xform'), fx('Corner pin', <IconPerspective size={17} />, 'pin'), { name: 'Matte', icon: <IconMask size={17} />, more: () => EFFECTS.filter((e) => e.group === 'Matte').map((e) => ({ name: e.name, run: () => plantEffect(g, e.id) })) }, { name: 'Create', icon: <IconShape size={17} />, more: () => EFFECTS.filter((e) => e.group === 'Create').map((e) => ({ name: e.name, run: () => plantEffect(g, e.id) })) }, { name: 'Channels', icon: <IconStack2 size={17} />, more: () => EFFECTS.filter((e) => e.group === 'Channels').map((e) => ({ name: e.name, run: () => plantEffect(g, e.id) })) }];
  return <div className="cm-comp"><div className="cm-tools" role="toolbar" aria-label="Add a node">{tools.map((t) => <button key={t.name} type="button" className="ms-chip" onClick={(e) => (t.run ? t.run() : openMenu(e, t.more!(), t.name))}>{t.icon}{t.name}</button>)}</div><div className="cm-graph"><GraphBody {...p} h={Math.max(80, p.h - 42)} /></div></div>;
};
type Mode = 'comp' | 'nodes' | 'whole';
const MODES: [Mode, string][] = [['comp', 'Compositing'], ['nodes', 'Colour'], ['whole', 'Whole video']];
const modeOf = (p: PaneProps) => (MODES.some(([m]) => m === p.opt.mode) ? p.opt.mode : 'nodes') as Mode;
const calledOf = (s: Studio, x: Layer) => ('text' in x ? x.text.slice(0, 24) || 'Text' : s.byId.get(assetOf(x) ?? '')?.name ?? 'Whole video');
/** The layer a graph panel shows: the pinned one, the whole video, or the selected one. */
const useShown = (p: PaneProps) => { const s = useStudio(), near = useNear(s), mode = modeOf(p), text = s.sel?.kind === 'text' ? s.sel.id : undefined, pin = typeof p.opt.pin === 'string' && p.opt.pin !== 'whole' && layerOf(s.project, p.opt.pin) ? p.opt.pin : undefined; return { s, mode, pin, id: mode === 'whole' ? 'whole' : pin ?? text ?? near?.id }; };
/** Keeps a panel to one graph of one layer. The other colour panels follow the graph that was touched last. */
const Moded: React.FC<React.PropsWithChildren<{ p: PaneProps; body?: boolean }>> = ({ p, body, children }) => {
  const { s, mode, id } = useShown(p), layer = id ? layerOf(s.project, id) : undefined, turnTo = () => { if (layer && s.sel?.id !== layer.id && (s.sel || mode === 'whole' || p.opt.pin)) s.select(selOf(layer)); };
  return <BoardContext.Provider value={mode === 'comp' ? 'comp' : 'nodes'}><LayerContext.Provider value={id}><div className={cx('cm-mode', body && 'is-body')} style={{ '--hue': mode === 'comp' ? HUE.green : mode === 'whole' ? HUE.yellow : HUE.blue } as React.CSSProperties} onPointerDownCapture={turnTo}>{children}</div></LayerContext.Provider></BoardContext.Provider>;
};
const ModeHead: React.FC<PaneProps> = (p) => {
  const { s, mode, pin, id } = useShown(p), layer = id ? layerOf(s.project, id) : undefined, name = layer ? calledOf(s, layer) : '';
  return <Moded p={p}><select className="ms-field cm-pick" aria-label="What the nodes work on" value={mode} onChange={(e) => { const m = e.target.value as Mode; p.set({ mode: m }); if (m === 'whole') s.select({ kind: 'whole', id: 'whole' }); else if (s.sel?.kind === 'whole') s.select(null); }}>{MODES.map(([m, l]) => <option key={m} value={m}>{l}</option>)}</select>
    {mode !== 'whole' && <IconButton tip={pin ? `Pinned to ${name}. Press to let go` : 'Stay on this layer'} on={!!pin} disabled={!layer} onClick={() => p.set({ pin: pin ? undefined : id })}>{pin ? <IconPinFilled size={17} /> : <IconPin size={17} />}</IconButton>}{pin && p.w > 520 && <span className="cm-pinned">{name}</span>}
    <NodesHead key={mode} {...p} /></Moded>;
};
const ModeBody: React.FC<PaneProps> = (p) => { const { mode, id } = useShown(p); return <Moded p={p} body>{mode === 'comp' ? <CompBody key={id} {...p} /> : <GraphBody key={`${mode}${id}`} {...p} />}</Moded>; };
export const COLOUR_EDITORS: Record<string, Editor> = {
  nodes: { name: 'Nodes', group: 'Compositing', icon: IconSitemap, hue: HUE.blue, Head: ModeHead, Body: ModeBody },
  effects: { name: 'Effects', group: 'Colour', icon: IconSparkles, hue: HUE.yellow, Head: EffectsHead, Body: (p) => (useStudio().compact ? <EffectsRoom {...p} /> : <EffectsBody {...p} />) },
  wheels: { name: 'Wheels', group: 'Colour', icon: IconColorFilter, hue: HUE.blue, Head: WheelsHead, Body: own(WheelsBody) },
  track: { name: 'Tracker', group: 'Compositing', icon: IconCube, hue: HUE.green, Head: TrackHead, Body: TrackBody },
  hdr: { name: 'HDR wheels', group: 'Colour', icon: IconSunHigh, hue: HUE.blue, Head: HdrHead, Body: own(HdrBody) },
  warper: { name: 'Colour warper', group: 'Colour', icon: IconTopologyStar3, hue: HUE.blue, Head: WarpHead, Body: own(WarpBody) },
  raw: { name: 'Camera RAW', group: 'Colour', icon: IconAperture, hue: HUE.blue, Head: RawHead, Body: RawBody },
  huecurves: { name: 'Curves', group: 'Colour', icon: IconEaseInOutControlPoints, hue: HUE.blue, Head: CurveHead, Body: own(CurveBody) },
  mask: { name: 'Colour mask', group: 'Colour', icon: IconBucketDroplet, hue: HUE.blue, Head: MaskHead, Body: own(MaskBody) },
  window: { name: 'Window', group: 'Colour', icon: IconVignette, hue: HUE.blue, Head: WindowHead, Body: own(WindowBody) },
  mixer: { name: 'Mixer', group: 'Colour', icon: IconAdjustmentsHorizontal, hue: HUE.blue, Head: MixerHead, Body: own(MixerBody) },
  detail: { name: 'Blur and grain', group: 'Colour', icon: IconBlur, hue: HUE.blue, Head: DetailHead, Body: own(DetailBody) },
  looks: { name: 'Looks', group: 'Colour', icon: IconColorSwatch, hue: HUE.blue, Head: LooksHead, Body: LooksBody },
};
