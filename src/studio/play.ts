import { addCanvas, assets, newCanvas } from './assets';
import { make, mapNodes, rotateBy, scaleIn, uid, unionBox, boxOf, moveBy, walk, find, type GroupNode, type ImageNode, type Node, type Page, type Rect } from './model';
import { curPage, edit, endGesture, get, redraw, selected, set, setNodes, setPage, subscribe } from './store';
import { SETS, TIME, channel, channels, moment, poseDoc, posePage, turnOf, type Reel, type Time } from './time';
import { putKey, SAME, type Fns, type How, type Key, type Keys } from '../tools/media/keys';
import { toast } from '../ui';
import { loaded, startOf, usesOf } from './clips';

/* ---------- the playhead ---------- */
const ears = new Set<() => void>(); const tell = () => ears.forEach((f) => f());
export const onTime = (f: () => void) => { ears.add(f); return () => { ears.delete(f); }; };
export const timeOf = (p: Page = curPage()): Time | undefined => p.time;
const snap = (t: number, time: Time) => Math.min(time.len, Math.max(0, Math.round(t * time.fps) / time.fps));
/** While a reel is worked on, the layer on show is the one that is painted. */
function follow() { const s = get(), p = curPage(); if (s.sel.length !== 1) return; const g = reelOf(p, s.sel[0]); if (!g || g.id === s.sel[0]) return; const on = g.kids.find((k) => !k.hidden); if (on && on.id !== s.sel[0]) set({ sel: [on.id], mask: null }); }
export function seek(t: number) { const time = timeOf(); moment.t = moment.live = time ? snap(t, time) : Math.max(0, t); const doc = poseDoc(get().doc); if (doc !== get().doc) set({ doc }); else redraw(); if (time) follow(); tell(); }
let raf = 0, last = 0, dir = 1;
export const isReversing = () => moment.playing && dir < 0;
export function pause() { if (!moment.playing) return; moment.playing = false; dir = 1; cancelAnimationFrame(raf); seek(moment.live); }
export function play(reverse = false) {
  const time = timeOf(); if (!time) return; if (moment.playing) { if ((dir < 0) === reverse) return; pause(); } endGesture();
  dir = reverse ? -1 : 1;
  const lo = startOf(time), hi = time.len;
  if (!reverse && (moment.t >= hi - 1.01 / time.fps || moment.t < lo - 1e-4)) moment.live = lo;
  if (reverse && (moment.t <= lo + 1.01 / time.fps || moment.t > hi + 1e-4)) moment.live = hi;
  moment.playing = true; last = performance.now(); let shown = -1;
  const step = (now: number) => {
    if (!moment.playing) return; const x = timeOf(); if (!x) return pause();
    const dt = Math.min(0.25, (now - last) / 1000); last = now;
    const min = startOf(x), max = x.len, span = Math.max(1 / x.fps, max - min);
    let t = moment.live + dir * dt;
    if (dir > 0 && t >= max) { if (!x.loop) { moment.live = max; return pause(); } t = min + ((t - max) % span); }
    else if (dir < 0 && t <= min) { if (!x.loop) { moment.live = min; return pause(); } t = max - ((min - t) % span); }
    moment.live = t; const f = Math.floor(t * x.fps); if (f !== shown) { shown = f; redraw(); } tell(); raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}
/** Plays one stretch and stops at `end`, to show a movement that was just chosen. */
export function glimpse(from: number, to: number, end = to) {
  const time = timeOf(); if (!time) return; pause(); endGesture(); moment.live = from; moment.playing = true; last = performance.now();
  const step = (now: number) => { if (!moment.playing) return; moment.live = Math.min(to, moment.live + Math.min(0.25, (now - last) / 1000)); last = now; if (moment.live >= to) { moment.live = Math.max(end, 1 / time.fps); return pause(); } redraw(); tell(); raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
}
export const toggle = () => (moment.playing ? pause() : play());
// Whoever takes hold of the page or opens another one while it plays stops it there first.
if (typeof window !== 'undefined') window.addEventListener('pointerdown', (e) => { if (moment.playing && (e.target as Element | null)?.closest?.('.stage')) pause(); }, true);
let page = ''; subscribe(() => { const id = get().page; if (page === id) { if ((moment.t || moment.playing) && !timeOf()) { pause(); moment.t = moment.live = 0; tell(); redraw(); } return; } page = id; if (moment.playing) pause(); else if (moment.t && timeOf()) queueMicrotask(() => seek(moment.t)); tell(); });

/* ---------- changing it ---------- */
export const setTime = (x: Partial<Time> | null, tag = '') => { edit((d) => setPage(d, get().page, (p) => ({ ...p, time: x ? { ...TIME, ...p.time, auto: undefined, ...x } : undefined })), tag); if (!x) { pause(); moment.t = moment.live = 0; } if (moment.t > (timeOf()?.len ?? 0)) seek(timeOf()?.len ?? 0); tell(); };
/** `auto` is for a movement that needs a timeline: it goes again with the last one. */
export const begin = (auto = false) => { if (!timeOf() && !curPage().loose) setTime(auto ? { auto } : {}); return !!timeOf(); };
/** The functions that do not depend on time: they go on working on a page that stands still. */
const constant = (f: Fns): Fns | undefined => { const l = Object.entries(f).map(([k, v]) => [k, v.filter((x) => x.kind === 'formula' && !/\b(?:time|wiggle|noise|random|loopOut|valueAtTime|now)\b/i.test(x.text ?? ''))] as const).filter(([, v]) => v.length); return l.length ? Object.fromEntries(l) : undefined; };
/** Takes every movement off the page; the layers stay as they are now. */
export const still = () => { const open = curPage().open; edit((d) => { const e = setPage(d, get().page, (g) => { const p = g.open === g.arrive ? g : loaded(d, g, undefined); return { ...p, arrive: undefined, open: undefined, time: undefined, nodes: mapNodes(p.nodes, (n) => (n.keys || n.fns || n.span || n.show || (n.type === 'group' && n.reel) ? { ...n, show: undefined, keys: undefined, fns: n.fns && constant(n.fns), span: undefined, ...(n.type === 'group' && { reel: undefined, kids: n.reel ? n.kids.filter((k) => !k.hidden) : n.kids }) } as Node : n)) }; }); return open && e.clips && !usesOf(e, open) ? { ...e, clips: e.clips.filter((c) => c.id !== open) } : e; }); pause(); moment.t = moment.live = 0; tell(); };
/** Changes points themselves. What is seen follows them, instead of the other way round. */
export const rekey = (ids: string[], fn: (n: Node) => Node, tag = '') => { const s = new Set(ids); edit((d) => poseDoc(setNodes(d, get().page, (l) => mapNodes(l, (n) => (s.has(n.id) ? fn(n) : n)))), tag); };
const tidy = (k: Keys): Keys | undefined => { const l = Object.entries(k).filter(([, v]) => v.length); return l.length ? Object.fromEntries(l) : undefined; };
const within = (ids: string[]) => { const l: Node[] = []; for (const id of ids) { const n = find(curPage().nodes, id); if (n) walk([n], (k) => l.push(k)); } return l; };
/** Puts a point down for a set of values, at the playhead. */
export function addPoints(what: string[], ids = get().sel, how: How = 'smooth') {
  if (!ids.length) { toast('Select a layer first.'); return; } if (!begin(true)) { toast('Things can only move on a page. Move the layer onto one.'); return; } const t = moment.t, top = new Set(ids);
  // Groups have no place of their own: what is in them moves. Opacity belongs to the group.
  const l = within(ids).filter((n) => !what.every((id) => id === 'opacity') || top.has(n.id)); let some = false;
  rekey(l.map((n) => n.id), (n) => { const keys = { ...n.keys }; for (const id of what) { if (id === 'opacity' && !top.has(n.id)) continue; const v = channel(id)?.get(n); if (v === undefined) continue; some = true; keys[id] = putKey(keys[id], t, keepTurn(id, keys[id], v, t), how); } return { ...n, keys: tidy(keys) }; });
  if (!some) toast(`${SETS.find((s) => s[1] === what)?.[0] ?? 'That'} does not apply to this layer.`);
}
const keepTurn = (id: string, l: Key[] | undefined, v: number, t: number) => { if (id !== 'rot' || !l?.length) return v; const near = l.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a)); return v + 360 * Math.round((near.v - v) / 360); };
export const STANDARD = ['x', 'y', 'w', 'h', 'rot', 'opacity'];
const hits = (at: number[], t: number) => at.some((x) => Math.abs(x - t) < SAME / 2);
/** Points of a layer and everything in it, at certain moments. Without `ids` all values count. */
const touch = (layer: string, at: number[], ids: string[] | undefined, fn: (k: Key) => Key | null, tag = '') => rekey(within([layer]).map((n) => n.id), (n) => { if (!n.keys) return n; const keys: Keys = {}; for (const [id, l] of Object.entries(n.keys)) { if (ids && !ids.includes(id)) { keys[id] = l; continue; } const moved: Key[] = [], rest: Key[] = []; for (const k of l) { if (!hits(at, k.t)) { rest.push(k); continue; } const q = fn(k); if (q) moved.push(q); } keys[id] = [...rest.filter((k) => !moved.some((q) => Math.abs(q.t - k.t) < 1e-4)), ...moved].sort((a, b) => a.t - b.t); } return { ...n, keys: tidy(keys) }; }, tag);
export const dropPoints = (layer: string, at: number[], ids?: string[]) => touch(layer, at, ids, () => null);
export const easePoints = (layer: string, at: number[], how: How, ids?: string[]) => touch(layer, at, ids, (k) => ({ ...k, how, out: undefined }));
export const copyPoints = (layer: string, at: number, to: number, ids?: string[]) => rekey(within([layer]).map((n) => n.id), (n) => (n.keys ? { ...n, keys: Object.fromEntries(Object.entries(n.keys).map(([id, l]) => { const k = (!ids || ids.includes(id)) && l.find((q) => hits([at], q.t)); return [id, k ? putKey(l, to, k.v, k.how) : l]; })) } : n));
/** Slides points along. Dragging starts from the layer as it was, so nothing is lost by passing over other points. */
export function slidePoints(from: Node, at: number[], by: number, ids: string[] | undefined, tag: string) {
  const old = new Map<string, Node>(); walk([from], (n) => old.set(n.id, n)); const lim = Math.max(-Math.min(...at), by);
  rekey([...old.keys()], (n) => { const src = old.get(n.id)!.keys; if (!src) return n; const keys: Keys = {}; for (const [id, l] of Object.entries(src)) { if (ids && !ids.includes(id)) { keys[id] = l; continue; } const moved = l.filter((k) => hits(at, k.t)).map((k) => ({ ...k, t: Math.max(0, k.t + lim) })); keys[id] = [...l.filter((k) => !hits(at, k.t) && !moved.some((q) => Math.abs(q.t - k.t) < 1e-4)), ...moved].sort((a, b) => a.t - b.t); } return { ...n, keys }; }, tag);
}
export const clearPoints = (ids: string[]) => rekey(within(ids).map((n) => n.id), (n) => (n.keys || n.span ? { ...n, keys: undefined, span: undefined, hidden: n.span ? undefined : n.hidden } as Node : n));
export const setSpan = (id: string, span: [number, number] | undefined, tag = '') => rekey([id], (n) => ({ ...n, span, ...(!span && { hidden: undefined }) }) as Node, tag);

/* ---------- ready-made movements ---------- */
type Pose = [at: number, look: (n: Node, r: Rect, p: Page) => Node, how?: How];
const size = (k: number, ky = k) => (n: Node, r: Rect) => { const to = { x: r.x + (r.w * (1 - k)) / 2, y: r.y + (r.h * (1 - ky)) / 2, w: r.w * k, h: r.h * ky }; return scaleIn(n, r, to, k, ky); };
const by = (x: number, y: number) => (n: Node, r: Rect) => moveBy(n, r.w * x, r.h * y), off = (side: 'l' | 'r' | 't' | 'b') => (n: Node, r: Rect, p: Page) => moveBy(n, side === 'l' ? -(r.x + r.w) : side === 'r' ? p.w - r.x : 0, side === 't' ? -(r.y + r.h) : side === 'b' ? p.h - r.y : 0);
const clear = (f: (n: Node, r: Rect, p: Page) => Node = (n) => n, o = 0) => (n: Node, r: Rect, p: Page): Node => ({ ...f(n, r, p), opacity: o }), same = (n: Node) => n, turn = (deg: number) => (n: Node, r: Rect) => rotateBy(n, deg, r.x + r.w / 2, r.y + r.h / 2);
export interface Move { name: string; group: 'In' | 'Out' | 'On the spot'; long: number; poses: Pose[] }
const pair = (name: string, long: number, look: Pose[1], how: How = 'smooth'): Move[] => [{ name, group: 'In', long, poses: [[0, look, how], [1, same]] }, { name, group: 'Out', long, poses: [[0, same, how === 'smooth' ? how : 'smooth'], [1, look]] }];
export const MOVES: Move[] = [
  ...pair('Fade', 0.5, clear()), ...pair('Rise', 0.6, clear(by(0, 0.5))), ...pair('Drop', 0.6, clear(by(0, -0.5))), ...pair('Grow', 0.5, clear(size(0.05))), ...pair('Pop', 0.7, size(0.02), 'spring'), ...pair('From the left', 0.6, off('l')), ...pair('From the right', 0.6, off('r')), ...pair('From above', 0.8, off('t'), 'bounce'), ...pair('From below', 0.6, off('b')), ...pair('Twirl', 0.7, clear((n, r) => size(0.1)(turn(-150)(n, r), r))), ...pair('Squeeze', 0.4, size(0.01, 1)),
  { name: 'Spin', group: 'On the spot', long: 2, poses: Array.from({ length: 9 }, (_, i): Pose => [i / 8, turn(i * 45), 'line']) }, { name: 'Pulse', group: 'On the spot', long: 1, poses: [[0, same], [0.5, size(1.12)], [1, same]] }, { name: 'Float', group: 'On the spot', long: 2, poses: [[0, same], [0.5, by(0, -0.12)], [1, same]] }, { name: 'Swing', group: 'On the spot', long: 1.6, poses: [[0, same], [0.25, turn(9)], [0.75, turn(-9)], [1, same]] }, { name: 'Shake', group: 'On the spot', long: 0.6, poses: [0, 1, 2, 3, 4, 5, 6].map((i): Pose => [i / 6, i === 0 || i === 6 ? same : by(i % 2 ? 0.04 : -0.04, 0), 'line']) }, { name: 'Blink', group: 'On the spot', long: 1, poses: [[0, same, 'hold'], [0.5, clear(), 'hold'], [1, same, 'hold']] }, { name: 'Jump', group: 'On the spot', long: 0.9, poses: [[0, same], [0.15, size(1.08, 0.86)], [0.45, by(0, -0.6)], [0.75, size(1.08, 0.86)], [1, same]] }, { name: 'Flip', group: 'On the spot', long: 1, poses: [[0, same], [0.5, size(0.01, 1)], [1, same]] },
];
/** Writes a movement down as points, so that it can be changed like any other. Several layers follow one another. */
export function animate(m: Move, long = m.long, gap = 0) {
  const s = get(), p = curPage(), top = selected().filter((n) => !n.locked); if (!top.length) { toast('Select a layer first.'); return; } if (p.loose) { toast('Things can only move on a page. Move the layer onto one.'); return; } const time = p.time ?? TIME, tap = !!p.open && p.open !== p.arrive, all = new Map<string, Keys>(); let end = 0;
  top.forEach((n, i) => {
    const len = Math.min(long, time.len), r = boxOf(n), start = m.group === 'Out' && !tap ? Math.max(0, time.len - len - gap * (top.length - 1 - i)) : moment.t + gap * i, looks = m.poses.map(([at, look, how]) => ({ t: snap(start + at * len, { ...time, len: 1e6 }), how, n: look(n, r, p) })); end = Math.max(end, looks.at(-1)!.t);
    const parts: Node[][] = looks.map((x) => { const l: Node[] = []; walk([x.n], (k) => l.push(k)); return l; });
    parts[0].forEach((_, j) => { const now = parts.map((l) => l[j]), id = now[0].id, keys: Keys = {}; for (const c of channels(now[0])) { let was: number | undefined; const v = now.map((x) => { let q = c.get(x) ?? 0; if (c.id === 'rot' && was !== undefined) q += 360 * Math.round((was - q) / 360); was = q; return q; }); if (v.every((x) => Math.abs(x - v[0]) < 1e-3)) continue; keys[c.id] = looks.map((x, q) => ({ t: x.t, v: v[q], how: x.how ?? 'smooth' })); } all.set(id, keys); });
  });
  edit((d) => poseDoc(setPage(d, s.page, (q) => ({ ...q, time: { ...time, len: Math.max(time.len, Math.ceil(end * 2) / 2) }, nodes: mapNodes(q.nodes, (n) => { const k = all.get(n.id); if (!k || !Object.keys(k).length) return n; const keys = { ...n.keys }; for (const [id, given] of Object.entries(k)) { const l = tap && m.group !== 'In' && !keys[id]?.length ? given.map((x, i) => (!i ? { ...x, live: true } : m.group === 'Out' && id === 'opacity' ? x : { ...x, by: true })) : given; keys[id] = [...(keys[id] ?? []).filter((x) => x.t < l[0].t - 1e-4 || x.t > l.at(-1)!.t + 1e-4), ...l].sort((a, b) => a.t - b.t); } return { ...n, keys }; }) })))); tell();
}

/* ---------- frame by frame ---------- */
export function reelOf(p: Page, id?: string): GroupNode | undefined { let hit: GroupNode | undefined; walk(p.nodes, (n) => { if (n.type === 'group' && n.reel && (n.id === id || (id && find(n.kids, id)))) hit = n; }); return hit; }
const empty = (p: Page, name: string): Node => { const k = Math.min(1, 4096 / Math.max(p.w, p.h)) * (Math.max(p.w, p.h) < 1000 ? 2 : 1), a = addCanvas(newCanvas(p.w * k, p.h * k), name); return make.image({ x: 0, y: 0, w: p.w, h: p.h }, a.id, { name }); };
const long = (p: Page, g: GroupNode, n = g.kids.length): Time => { const t = p.time ?? TIME, need = (g.reel!.from ?? 0) + (n * g.reel!.hold) / t.fps; return need > t.len ? { ...t, len: need } : t; };
/** Starts a stack of drawings, or makes one of the layers that are selected. */
export function startReel() {
  const p = curPage(); if (p.loose) { toast('Select a page to draw frames on.'); return; } const s = selected(), reel: Reel = { hold: 2, way: 'loop' };
  if (s.length > 1) { const ids = new Set(s.map((n) => n.id)), kids = p.nodes.filter((n) => ids.has(n.id)); if (kids.length < 2) return; const g = { ...make.group(kids), name: 'Frames', reel: { ...reel, hold: 3 }, ...unionBox(kids) } as GroupNode; edit((d) => poseDoc(setPage(d, p.id, (q) => { const at = q.nodes.findIndex((n) => ids.has(n.id)), l = q.nodes.filter((n) => !ids.has(n.id)); return { ...q, time: { ...long(q, g), onion: 1 }, nodes: [...l.slice(0, at), g, ...l.slice(at)] }; })), '', { sel: [g.id] }); }
  else { const one = empty(p, 'Frame 1'), g = { ...make.group([one]), name: 'Frames', reel } as GroupNode; edit((d) => setPage(d, p.id, (q) => ({ ...q, time: { ...TIME, onion: 1, ...q.time }, nodes: [...q.nodes, g] })), '', { sel: [one.id], tool: 'brush' }); }
  tell();
}
export const onShow = (g: GroupNode) => Math.max(0, g.kids.findIndex((k) => !k.hidden));
export const frameAt = (g: GroupNode, i: number) => (g.reel!.from ?? 0) + (i * g.reel!.hold) / (timeOf() ?? TIME).fps;
const reNew = (n: Node): Node => { const o = { ...n, id: uid() } as Node; if (o.type === 'group') return { ...o, kids: o.kids.map(reNew) }; if (o.type === 'image') { const c = assets.get(o.asset)?.canvas; if (c) { const k = newCanvas(c.width, c.height); k.getContext('2d')!.drawImage(c, 0, 0); (o as ImageNode).asset = addCanvas(k, o.name).id; } } return o; };
export function addFrame(copy = false) {
  const p = curPage(), g = reelOf(p, get().sel[0]) ?? (p.nodes.filter((n) => n.type === 'group' && n.reel).at(-1) as GroupNode | undefined); if (!g) return startReel(); const i = onShow(g), made = { ...(copy && g.kids[i] ? reNew(g.kids[i]) : empty(p, '')), name: `Frame ${g.kids.length + 1}`, hidden: true } as Node;
  edit((d) => setPage(d, p.id, (q) => ({ ...q, time: long(q, g, g.kids.length + 1), nodes: mapNodes(q.nodes, (n) => (n.id === g.id && n.type === 'group' ? { ...n, kids: [...n.kids.slice(0, i + 1), made, ...n.kids.slice(i + 1)] } : n)) })), '', { sel: [made.id] }); seek(frameAt(g, i + 1));
}
export const setReel = (id: string, r: Partial<Reel>, tag = '') => { rekey([id], (n) => (n.type === 'group' && n.reel ? { ...n, reel: { ...n.reel, ...r } } : n), tag); const g = find(curPage().nodes, id) as GroupNode; if (g) setPageLen(long(curPage(), g).len); };
const setPageLen = (len: number) => { if ((timeOf()?.len ?? 0) < len - 1e-6) setTime({ len }, 'len'); };
export function stepFrame(by: number) { const time = timeOf(); if (!time) return; pause(); const g = reelOf(curPage(), get().sel[0]); if (g) { const i = turnOf(g, moment.t, time.fps) + by, n = g.kids.length; seek(frameAt(g, ((i % n) + n) % n)); } else seek(moment.t + by / time.fps); }
export { posePage };
