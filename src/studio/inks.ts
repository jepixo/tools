import { toast } from '../ui';
import { putKey, type Keys } from '../tools/media/keys';
import { canPath } from './commands';
import { mapNodes, make, unionBox, walk, type Ink, type Node, type PathNode, type Step } from './model';
import { begin } from './play';
import { inkOf } from './strokes';
import { maker, newStep } from './steps';
import { asOne, curPage, edit, get, patchDeep, selected, setNodes, setPage, type Brush } from './store';
import { TIME, moment, poseDoc } from './time';

/** A line of paint without any texture, for outlines that had no brush before. */
const PLAIN: Brush = { size: 8, hard: 1, flow: 1, tolerance: 0, space: 0.05, name: 'Plain line' };
const deep = (l: Node[]) => { const o: Node[] = []; walk(l, (n) => o.push(n)); return o; };
/** Everything selected that can carry a brush, also inside groups. */
export const lines = () => deep(selected()).filter((n) => canPath(n) && !n.locked);
export const inked = () => lines().filter((n) => n.ink);
/** Lets a brush run along the outlines. What the line already goes through stays. */
export function giveBrush(b: Brush = get().brush, key = '') {
  if (!lines().length) { toast('Select a line or a shape first.'); return; }
  patchDeep((n) => { if (!canPath(n) || n.locked) return {}; const k = inkOf(b, get().color2); return { stroke: n.stroke ?? (n.ink ? get().color : n.fill ?? get().color), strokeW: n.strokeW > 0 && (n.ink || n.stroke) ? (n.ink ? n.strokeW : Math.max(n.strokeW, Math.min(b.size, 24))) : b.size, ink: { ...n.ink, ...k, seed: n.ink?.seed ?? k.seed } }; }, key);
}
export const takeBrush = () => patchDeep((n) => (n.ink ? { ink: undefined } : {}));
export const upInk = (p: Partial<Ink>, key = '') => patchDeep((n) => (n.ink ? { ink: { ...n.ink, ...p } } : {}), key);
const upSteps = (f: (l: Step[]) => Step[], key = '') => patchDeep((n) => { if (!n.ink) return {}; const l = f(n.ink.steps ?? []); return { ink: { ...n.ink, steps: l.length ? l : undefined } }; }, key);
const ready = () => { if (!inked().length) giveBrush(PLAIN); return inked().length > 0; };
export const addStep = (kind: string, v: Record<string, number> = {}) => asOne(() => addStepNow(kind, v));
function addStepNow(kind: string, v: Record<string, number>) { if (!ready()) return; const s = newStep(kind); upSteps((l) => [...l, { ...s, v: { ...s.v, ...v } }]); }
export const setStep = (id: string, v: Record<string, number>, key = '') => upSteps((l) => l.map((s) => (s.id === id ? { ...s, v: { ...s.v, ...v } } : s)), key);
export const muteStep = (id: string) => upSteps((l) => l.map((s) => (s.id === id ? { ...s, off: !s.off || undefined } : s)));
export const dropStep = (id: string) => upSteps((l) => l.filter((s) => s.id !== id));
export const twinStep = (id: string) => { const x = newStep('wiggle').id; upSteps((l) => l.flatMap((s) => (s.id === id ? [s, { ...s, id: x, v: { ...s.v } }] : [s]))); };
export const moveStep = (id: string, to: number) => upSteps((l) => { const i = l.findIndex((s) => s.id === id); if (i < 0) return l; const o = [...l], [s] = o.splice(i, 1); o.splice(Math.max(0, Math.min(o.length, to)), 0, s); return o; });
/** Ready-made rows of steps. */
export const RECIPES: [string, [string, Record<string, number>][]][] = [
  ['Alive', [['wiggle', { far: 5, size: 70, speed: 1.5 }]]], ['Boiling line', [['wiggle', { far: 3, size: 16, speed: 8 }]]], ['Sketched', [['copies', { n: 3, x: 1.5, y: 1, turn: 0.4 }], ['wiggle', { far: 7, size: 90 }], ['taper', { in: 20, out: 25 }]]], ['Vine', [['wiggle', { far: 10, size: 120 }], ['grow', { gap: 26, long: 34, turn: 50, curl: 150, mess: 40 }]]], ['Fur', [['grow', { gap: 3, long: 32, turn: 55, curl: 50, mess: 70, keep: 0 }]]], ['Grass in the wind', [['grow', { gap: 5, long: 60, turn: 85, side: 1, curl: 30, mess: 60, sway: 2, keep: 0 }]]],
  ['Rays', [['grow', { gap: 16, long: 50, turn: 90, side: 1, curl: 0, mess: 10 }]]], ['Mandala', [['round', { n: 10, x: 50, y: 110, flip: 1 }]]], ['Turning star', [['round', { n: 6, x: 50, y: 100, speed: 0.4 }]]], ['Spring', [['coil', { far: 14, size: 18 }]]], ['Running dashes', [['dash', { long: 26, gap: 18, speed: 2 }]]], ['Hatched', [['hatch', { gap: 9, turn: 45, mess: 30 }], ['wiggle', { far: 2, size: 60 }]]], ['Staff', [['side', { n: 5, gap: 16 }]]], ['Shattered', [['burst', { long: 26, far: 18, turn: 60 }]]], ['Whirl', [['twist', { turn: 200 }]]], ['Electric', [['edgy', { size: 14 }], ['wiggle', { far: 12, size: 14, speed: 9 }]]],
];
export const cook = (name: string) => asOne(() => cookNow(name));
function cookNow(name: string) { const r = RECIPES.find((x) => x[0] === name); if (!r || !ready()) return; const l = r[1].map(([kind, v]) => { const s = newStep(kind); return { ...s, v: { ...s.v, ...v } }; }); upSteps(() => l); }
export const stepName = (s: Step) => maker(s.kind)?.name ?? s.kind;

/** Lets the selected lines draw themselves from the playhead on, one after the other. `back` takes them away again. */
export const drawIn = (long = 1.2, gap = 0.6, back = false) => asOne(() => drawInNow(long, gap, back));
function drawInNow(long: number, gap: number, back: boolean) {
  if (curPage().loose) { toast('Things can only move on a page. Move the layer onto one.'); return false; } if (!ready() || !begin(true)) return false; const ids = inked().map((n) => n.id), at = new Map(ids.map((id, i) => [id, i])), time = curPage().time ?? TIME, t0 = moment.t, end = t0 + long * (1 + gap * (ids.length - 1));
  edit((d) => poseDoc(setPage(d, get().page, (p) => ({ ...p, time: { ...time, len: Math.max(time.len, Math.ceil(end * 2) / 2) }, nodes: mapNodes(p.nodes, (n) => { const i = at.get(n.id); if (i === undefined) return n; const a = t0 + i * long * gap, id = back ? 'ink.from' : 'ink.to', was = (n.keys?.[id] ?? []).filter((k) => k.t < a - 1e-4 || k.t > a + long + 1e-4); const keys: Keys = { ...n.keys, [id]: putKey(putKey(was, a, 0, 'smooth'), a + long, 1, 'smooth') }; return { ...n, keys }; }) })))); return true;
}

/* ---------- strokes from the hand ---------- */
let lately = '';
/** Puts new strokes on the page. Those of one drawing gather in a group of their own. */
export function addStrokes(l: PathNode[]) {
  if (!l.length) return; const one = selected()[0], last = l[l.length - 1], join = one && get().sel.length === 1 ? one.id : ''; const mine = !!join && (join === lately || (one.type === 'group' && one.kids.length > 0 && one.kids.every((k) => k.ink))); lately = last.id;
  const into = (ns: Node[], top: boolean): Node[] | null => { const i = ns.findIndex((n) => n.id === join); if (i >= 0) { const n = ns[i]; if (mine && n.type === 'group') { const kids = [...n.kids, ...l]; return ns.map((x) => (x === n ? { ...n, kids, ...unionBox(kids) } : x)); } return top && mine && !n.locked ? [...ns.slice(0, i), make.group([n, ...l], 'Drawing'), ...ns.slice(i + 1)] : [...ns.slice(0, i + 1), ...(top && l.length > 1 ? [make.group(l, 'Drawing')] : l), ...ns.slice(i + 1)]; } for (const g of ns) if (g.type === 'group') { const kids = into(g.kids, false); if (kids) return ns.map((x) => (x === g ? { ...g, kids, ...unionBox(kids) } : x)); } return null; };
  edit((d) => setNodes(d, get().page, (ns) => (join && into(ns, true)) || [...ns, ...(l.length > 1 ? [make.group(l, 'Drawing')] : l)]), '', { sel: [last.id] });
}
