import type { Acting } from './show';
import { keyNear, putKey, run, type Fn, type Key, type Keys, type Span } from '../tools/media/keys';
import { onPage, within } from '../tools/media/links';
import { nodeDial, nodeValue, partsOf } from '../tools/video/nodes';
import { withNode } from '../tools/video/model';
import { maker, stirs, valuesOf } from './steps';
import { docBook } from './book';
import { formed, show } from './sheet/formula';
import { fit } from './text';
import { NO_ADJUST, setBox, walk, type Adjust, type Doc, type Field, type GroupNode, type Node, type Page } from './model';

/** Where the playhead stands, in seconds. The layers of a page always hold the values of this moment, so every tool works on what is seen. */
export const moment = { /** A movement that is tried out while working: what each layer does, on the page one works on only. */ peek: null as ((n: Node) => import('./show').Acting | null) | null, t: 0, /** The moment that is drawn, which runs ahead while it plays. */ live: 0, /** How long the page that is drawn lasts, 0 if it stands still. */ len: 0, playing: false, /** How many frames before and after shine through. */ onion: 0, /** Moving a layer moves all of its points along. */ whole: false, /** While pages are shown, clicks and not the timeline say what moves. */ cues: null as ((n: Node) => Acting | null) | null, /** What clips say about a layer while pages are shown, by dial. `hidden` is 0 or 1. */ over: null as ((n: Node) => Record<string, number> | null) | null };
export interface Time { len: number; fps: number; loop?: boolean; /** It came by itself, with the first thing that moved, and goes with the last one. */ auto?: boolean; onion?: number; /** Where playing begins. */ start?: number; /** Its layers go back at the end, instead of staying. */ back?: boolean; /** Named moments. */ marks?: Mark[] }
export interface Mark { id: string; name: string; t: number }
export const TIME: Time = { len: 3, fps: 24, loop: true };
/** How the layers in a group take turns. */
export interface Reel { /** Frames each one stays. */ hold: number; way: 'loop' | 'once' | 'back'; from?: number }

/* ---------- what can change ---------- */
export interface Channel extends Span { id: string; name: string; unit?: string; get: (n: Node) => number | undefined; put: (n: Node, v: number) => Node }
const HUGE = { min: -1e5, max: 1e5 }, near = (a: number, b: number) => Math.abs(a - b) <= 1e-4 * Math.max(1, Math.abs(a));
const plainOf = (id: string, name: string, span: Span, unit?: string): Channel => ({ id, name, unit, ...span, get: (n) => { const v = (n as unknown as Record<string, unknown>)[id]; return typeof v === 'number' ? v : undefined; }, put: (n, v) => ({ ...n, [id]: v }) as Node });
const box = (id: 'x' | 'y' | 'w' | 'h', name: string): Channel => ({ id, name, ...HUGE, ...(id === 'w' || id === 'h' ? { min: 0.5 } : {}), unit: 'px', get: (n) => (n.type === 'group' ? undefined : n[id]), put: (n, v) => setBox(n, { x: n.x, y: n.y, w: n.w, h: n.h, [id]: v }) });
const rgb = (c: string): number[] | undefined => { const m = /^#([0-9a-f]{6})/i.exec(c); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : undefined; };
const ink = (of: 'fill' | 'stroke', i: number): Channel => ({ id: `${of}.${'rgb'[i]}`, name: `${of === 'fill' ? 'Colour' : 'Outline colour'} ${['red', 'green', 'blue'][i]}`, min: 0, max: 255, get: (n) => (n[of] ? rgb(n[of])?.[i] : undefined), put: (n, v) => { const l = rgb(n[of] ?? '#000000') ?? [0, 0, 0]; l[i] = Math.round(Math.min(255, Math.max(0, v))); return { ...n, [of]: `#${l.map((x) => x.toString(16).padStart(2, '0')).join('')}` } as Node; } });
const light = (id: keyof Adjust, name: string, max: number, unit: string): Channel => ({ id: `a.${id}`, name, min: 0, max, unit, get: (n) => ({ ...NO_ADJUST, ...n.adjust })[id], put: (n, v) => ({ ...n, adjust: { ...n.adjust, [id]: v } }) });
const part = (id: 'from' | 'to', name: string, def: number): Channel => ({ id: `ink.${id}`, name, min: 0, max: 1, scale: 100, unit: '%', get: (n) => (n.ink ? n.ink[id] ?? def : undefined), put: (n, v) => (n.ink ? { ...n, ink: { ...n.ink, [id]: v } } : n) });
const LIST: Channel[] = [
  box('x', 'Across'), box('y', 'Down'), box('w', 'Width'), box('h', 'Height'),
  { id: 'rot', name: 'Turn', ...HUGE, unit: '°', get: (n) => (n.type === 'group' ? undefined : n.rot), put: (n, v) => ({ ...n, rot: ((v % 360) + 360) % 360 }) as Node },
  plainOf('opacity', 'Opacity', { min: 0, max: 1, scale: 100 }, '%'), ink('fill', 0), ink('fill', 1), ink('fill', 2), ink('stroke', 0), ink('stroke', 1), ink('stroke', 2),
  { ...plainOf('strokeW', 'Outline width', { min: 0, max: 1000 }, 'px'), get: (n) => (n.stroke ? n.strokeW : undefined) },
  { id: 'dash', name: 'Pattern along the outline', ...HUGE, unit: 'px', get: (n) => (n.dash?.length ? n.edge?.shift ?? 0 : undefined), put: (n, v) => ({ ...n, edge: { ...n.edge, shift: v } }) },
  { ...plainOf('radius', 'Corners', { min: 0, max: 5000 }, 'px'), get: (n) => ('radius' in n ? n.radius ?? 0 : undefined) },
  { ...plainOf('size', 'Text size', { min: 1, max: 5000 }, 'px'), get: (n) => (n.type === 'text' ? n.size : undefined) }, { ...plainOf('letter', 'Letter spacing', { min: -200, max: 2000 }), get: (n) => (n.type === 'text' ? n.letter : undefined) },
  { id: 'along', name: 'Place on its line', min: -10, max: 10, scale: 100, unit: '%', get: (n) => (n.type === 'text' && n.along ? n.along.from ?? 0 : undefined), put: (n, v) => (n.type === 'text' && n.along ? { ...n, along: { ...n.along, from: v } } : n) },
  light('brightness', 'Brightness', 300, '%'), light('contrast', 'Contrast', 300, '%'), light('saturate', 'Saturation', 300, '%'), light('hue', 'Hue', 3600, '°'), light('blur', 'Blur', 500, 'px'), light('grayscale', 'Grey', 100, '%'), light('sepia', 'Sepia', 100, '%'), light('invert', 'Inverted', 100, '%'),
  part('from', 'Drawn from', 0), part('to', 'Drawn up to', 1),
];
const BY = new Map(LIST.map((c) => [c.id, c])), made = new Map<string, Channel>();
/** The dial of a step a brushed line goes through, as `m:step:kind:dial`. */
export const stepDial = (step: string, kind: string, dial: string) => `m:${step}:${kind}:${dial}`;
function dialOf(id: string): Channel | undefined {
  const [, s, kind, k] = id.split(':'), m = maker(kind), d = m?.dials.find((x) => x.id === k); if (!m || !d) return undefined;
  return { id, name: `${m.name}: ${d.name}`, min: d.min, max: d.max, unit: d.unit, get: (n) => { const x = n.ink?.steps?.find((y) => y.id === s); return x ? valuesOf(x)[k] : undefined; }, put: (n, v) => (n.ink?.steps ? { ...n, ink: { ...n.ink, steps: n.ink.steps.map((y) => (y.id === s ? { ...y, v: { ...y.v, [k]: v } } : y)) } } : n) };
}
export const channel = (id: string): Channel | undefined => {
  if (id.startsWith('m:')) { let c = made.get(id); if (!c && (c = dialOf(id))) made.set(id, c); return c; } if (!id.startsWith('n:')) return BY.get(id); let c = made.get(id);
  if (!c) { const d = nodeDial(id) as Span & { name?: string; label?: string; unit?: string }; c = { ...d, id, name: d.name ?? d.label ?? 'Effect', get: (n) => { const x = [...(n.nodes ?? []), ...(n.comp ?? []), ...(n.nums ?? [])].find((y) => y.id === partsOf(id)[0]); return x ? nodeValue(x, partsOf(id)[1]) : undefined; }, put: (n, v) => withNode(n, id, v) }; made.set(id, c); } return c;
};
/** Everything of a layer that could change right now. */
export const channels = (n: Node) => LIST.filter((c) => c.get(n) !== undefined);
/** What belongs together under one button. */
export const SETS: [string, string[]][] = [['Position', ['x', 'y']], ['Size', ['w', 'h']], ['Turn', ['rot']], ['Opacity', ['opacity']], ['Colour', ['fill.r', 'fill.g', 'fill.b']], ['Outline colour', ['stroke.r', 'stroke.g', 'stroke.b']], ...LIST.slice(12).map((c): [string, string[]] => [c.name, [c.id]])];
export const setOf = (id: string) => SETS.find((s) => s[1].includes(id))?.[0] ?? channel(id)?.name ?? id;

/* ---------- a page at a moment ---------- */
/** Which layer of a reel is on show. */
export function turnOf(g: GroupNode, t: number, fps: number): number {
  const n = g.kids.length, r = g.reel!; if (n < 2) return 0; const k = Math.max(0, Math.floor(((t - (r.from ?? 0)) * fps + 1e-4) / Math.max(1, r.hold)));
  if (r.way === 'once') return Math.min(n - 1, k); if (r.way === 'back') { const m = k % (2 * n - 2); return m < n ? m : 2 * n - 2 - m; } return k % n;
}
const valueNow = (l: Key[], t: number, c: Channel) => run(l, undefined, 0, t, c);
/** The value of one dial at a moment, before it is put in its place. `moves` counts its points too. */
export function dialNow(n: Node, id: string, t: number, moves: boolean): number | undefined { const c = channel(id), raw = c?.get(n); if (!c || raw === undefined) return undefined; const w = moment.over?.(n); if (w && id in w) return run(undefined, n.fns?.[id], w[id], t, c); const k = moves ? n.keys?.[id] : undefined, f = n.fns?.[id]; return k?.length || f?.length ? run(k, f, n.rest?.[id] ?? raw, t, c) : raw; }
/** Whether formulas or functions set something in here, or its words. */
const held = new WeakMap<Node, boolean>();
export const driven = (n: Node): boolean => { let v = held.get(n); if (v === undefined) held.set(n, (v = !!n.fns || (n.type === 'text' && formed(n.text)) || (n.type === 'group' && n.kids.some(driven)))); return v; };
const rests = (n: Node): boolean => !!n.rest || (n.type === 'group' && n.kids.some(rests));
export const timed = (n: Node) => !!(n.keys || n.span || n.show || (n.type === 'group' && n.reel));
/** Effects that move by themselves have to be worked out anew at every moment. */
export const restless = (n: Node) => !!(n.drives || n.fns || stirs(n) || [...(n.nodes ?? []), ...(n.comp ?? [])].some((x) => x.when || x.magic || x.shapes));
const same = (id: string, v: number, was: number) => near(id === 'rot' ? ((v % 360) + 360) % 360 : /^(fill|stroke)\./.test(id) ? Math.round(v) : v, was);
export function poseNode(n: Node, t: number, time?: Time, fields: Field[] = []): Node {
  if (!time && !driven(n) && !moment.over) return n;
  let o = n; if (n.type === 'group') { const now = n.reel && time ? turnOf(n, t, time.fps) : -1; let hit = false; const kids = n.kids.map((k, i) => { let q = poseNode(k, t, time, fields); if (now >= 0 && !!q.hidden !== (i !== now)) q = { ...q, hidden: i !== now || undefined }; if (q !== k) hit = true; return q; }); if (hit) o = { ...n, kids }; }
  const w = moment.over?.(n);
  if (time && n.keys) for (const [id, l] of Object.entries(n.keys)) { if (w && id in w) continue; const c = channel(id), was = c?.get(o); if (!c || was === undefined || !l.length || n.fns?.[id]?.length) continue; const v = valueNow(l, t, c); if (!same(id, v, was)) o = c.put(o, v); }
  if (n.fns) for (const id of Object.keys(n.fns)) { const c = channel(id), was = c?.get(o), v = dialNow(n, id, t, !!time); if (c && was !== undefined && v !== undefined && !same(id, v, was)) o = c.put(o, v); }
  if (w) for (const id of Object.keys(w)) { if (n.fns?.[id]?.length) continue; const c = channel(id), was = c?.get(o); if (c && was !== undefined && !same(id, w[id], was)) o = c.put(o, w[id]); }
  if (o.type === 'text' && formed(o.text)) { const q = fit(o, show(o.text, fields)); if (Math.abs(q.w - o.w) > 0.01 || Math.abs(q.h - o.h) > 0.01) o = q; }
  if (w && 'hidden' in w) { const off = !!w.hidden; if (!!o.hidden !== off) o = { ...o, hidden: off || undefined }; } else if (time && n.span) { const off = t < n.span[0] - 1e-4 || t >= n.span[1] - 1e-4; if (!!o.hidden !== off) o = { ...o, hidden: off || undefined }; }
  return o;
}
/** The last frame still shows what is there at the very end. */
const clip = (t: number, time: Time) => Math.min(Math.max(0, t), Math.max(0, time.len - 0.5 / time.fps));
export function posePage(p: Page, t: number, fields?: Field[]): Page { const time = p.time; if (!time && !moment.over && !p.nodes.some(driven)) return p; const at = time ? clip(t, time) : t; let hit = false; const nodes = onPage(p.id, () => p.nodes.map((n) => { const q = poseNode(n, at, time, fields); if (q !== n) hit = true; return q; })); return hit ? { ...p, nodes } : p; }
/** Documents whose dials already show what their points and formulas say. */
const posed = new WeakSet<Doc>();
export function poseDoc(d: Doc, t = moment.t): Doc { const o = poseAll(d, t); posed.add(o); return o; }
function poseAll(d: Doc, t: number): Doc { return within(docBook(d, t), () => { let hit = false; const pages = d.pages.map((p) => { const q = posePage(p, t, d.fields); if (q !== p) hit = true; return q; }); return hit ? { ...d, pages } : d; }); }

/* ---------- changes become points ---------- */
/** Moving the start of a clip takes along the points that are steps from it. */
export const putPoint = (l: Key[], t: number, v: number): Key[] => { const f = l[0]; if (!f?.live || keyNear(l, t) !== f) return putKey(l, t, v, 'smooth'); return l.map((k) => (k === f ? { ...k, v } : k.by ? { ...k, v: k.v + v - f.v } : k)); };
/** A change made by any tool to something that has points already becomes a point at this moment. */
function keyNode(n: Node, was: Node | undefined, t: number, moves: boolean, done: boolean): Node {
  let o = n; if (n === was) return n; if (n.type === 'group') { const old = was?.type === 'group' ? new Map(was.kids.map((k) => [k.id, k])) : undefined; let hit = false; const kids = n.kids.map((k) => { const q = keyNode(k, old?.get(k.id), t, moves, done); if (q !== k) hit = true; return q; }); if (hit) o = { ...n, kids }; }
  if (n.fns || n.rest) o = restNode(o, was, t, moves, done); if (!moves || !n.keys) return o; let keys: Keys | undefined;
  for (const [id, l] of Object.entries(n.keys)) {
    if (n.fns?.[id]?.length) continue; const c = channel(id), v = c?.get(n); if (!c || v === undefined || !l.length) continue; const now = valueNow(l, t, c); let next = v;
    if (id === 'rot') { next = v + 360 * Math.round((now - v) / 360); } else if (/^(fill|stroke)\./.test(id) && Math.round(now) === v) continue; if (near(next, now)) continue;
    keys ??= { ...n.keys }; keys[id] = moment.whole ? l.map((k) => ({ ...k, v: k.v + next - now })) : putPoint(l, t, next);
  }
  return keys ? { ...o, keys } : o;
}
/** How much the value beneath a formula has to change for one more in what is seen. Nothing if the formula does not care about it. */
function gives(id: string, l: Key[] | undefined, f: Fn[], base: number, t: number, c: Span): number {
  const at = (by: number) => run(l?.map((k) => ({ ...k, v: k.v + by })), f, base + by, t, c), was = at(0), e = id === 'rot' ? 1 : (c.max - c.min) / 1000 || 0.001; for (const by of [e, -e]) { const s = (at(by) - was) / by; if (Math.abs(s) > 1e-6) return 1 / s; } return 0;
}
/** A change made to a driven dial goes to what lies beneath its formula. Once the formula is gone, the dial falls back to that. */
function restNode(n: Node, was: Node | undefined, t: number, moves: boolean, done: boolean): Node {
  let o = n; const rest: Record<string, number> = {}; let keys = n.keys;
  for (const id of new Set([...Object.keys(n.fns ?? {}), ...Object.keys(n.rest ?? {})])) {
    const c = channel(id), v = c?.get(n); if (!c || v === undefined) continue; const on = !!n.fns?.[id]?.length, before = was && was.rest?.[id] !== undefined ? c.get(was) : undefined, base = n.rest?.[id]; const l = moves ? keys?.[id] : undefined; let by = done || before === undefined || same(id, v, before) ? 0 : v - before; if (id === 'rot') by -= 360 * Math.round(by / 360); if (by && on) by *= gives(id, l, n.fns![id], base ?? v, t, c);
     if (!on) { if (base !== undefined && !l?.length && !by) o = c.put(o, base); continue; } rest[id] = base === undefined ? (done && was && c.get(was)) ?? v : base + (l?.length ? 0 : by);
    if (l?.length && by) keys = { ...keys, [id]: moment.whole ? l.map((k) => ({ ...k, v: k.v + by })) : putPoint(l, t, valueNow(l, t, c) + by) };
  }
  const some = Object.keys(rest).length > 0, had = n.rest ?? {}; if (some ? Object.keys(rest).length !== Object.keys(had).length || Object.keys(rest).some((k) => rest[k] !== had[k]) : !!n.rest) o = { ...o, rest: some ? rest : undefined }; return keys === n.keys ? o : { ...o, keys };
}
export function keyed(d: Doc, was: Doc): Doc {
  const done = posed.has(d); let hit = false; const pages = d.pages.map((p, i) => { const old = was.pages[i]?.id === p.id ? was.pages[i] : was.pages.find((q) => q.id === p.id); if (old === p) return p; const by = new Map(old?.nodes.map((n) => [n.id, n])), t = p.time ? clip(moment.t, p.time) : moment.t; if (!p.time && !p.nodes.some((n) => driven(n) || rests(n))) return p; let some = false; const nodes = p.nodes.map((n) => { const q = keyNode(n, by.get(n.id), t, !!p.time, done); if (q !== n) some = true; return q; }); if (!some) return p; hit = true; return { ...p, nodes }; });
  return hit ? { ...d, pages } : d;
}
/** Every moment at which something of a layer, or of what is in it, has a point. */
export function momentsOf(n: Node, ids?: string[]): number[] { const s = new Set<number>(); walk([n], (k) => Object.entries(k.keys ?? {}).forEach(([id, l]) => { if (!ids || ids.includes(id)) l.forEach((q) => s.add(Math.round(q.t * 1e4) / 1e4)); })); return [...s].sort((a, b) => a - b); }
