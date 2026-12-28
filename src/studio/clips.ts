import { valueAt, type Key, type Keys } from '../tools/media/keys';
import { mapNodes, uid, walk, type Clip, type Doc, type Node, type Page, type Tap, type Track } from './model';
import { clipsIn, graphsOn, hasGraph, refsIn, renewed, repointed } from './states';
import { channel, type Time } from './time';

/* Clips: movements with a name, kept in the document. A page has one of them open. Its points lie on the layers themselves, where
   every tool finds them, and after each change what is on the layers is written back. */

/** What a layer holds under a dial, beneath its formula. `hidden` counts as 0 or 1. */
export const raw = (n: Node, id: string): number | undefined => (id === 'hidden' ? +!!n.hidden : n.fns?.[id]?.length && n.rest?.[id] !== undefined ? n.rest[id] : channel(id)?.get(n));
const lay = (n: Node, id: string, v: number): Node => { if (raw(n, id) === v) return n; if (id === 'hidden') return { ...n, hidden: !!v || undefined }; if (n.fns?.[id]?.length) return { ...n, rest: { ...n.rest, [id]: v } }; return channel(id)?.put(n, v) ?? n; };
const like = (id: string, a: number, b: number) => { const d = Math.abs(a - b); return (id === 'rot' ? Math.min(d % 360, 360 - (d % 360)) : d) <= (/^(fill|stroke)\./.test(id) ? 0.51 : 1e-4 * Math.max(1, Math.abs(a))); };
export const clipOf = (d: Doc, id?: string) => (id ? d.clips?.find((c) => c.id === id) : undefined);
export const nameOf = (n: Node) => n.name || (n.type === 'text' ? n.text.split('\n')[0].slice(0, 40) : n.type);
/** The settings of a clip without its name and its points: what a page has as its time. */
export const timeOf = (c: Clip): Time => { const { id: _i, name: _n, tracks: _t, ...t } = c; return t; };
const every = (nodes: Node[]) => { const l: Node[] = []; walk(nodes, (n) => { l.push(n); }); return l; };
const byId = (nodes: Node[]) => new Map(every(nodes).map((n) => [n.id, n]));
export const startOf = (t?: Time) => Math.min(Math.max(0, t?.start ?? 0), Math.max(0, (t?.len ?? 0) - 0.01));

/** Which layer of a page takes which track: what was chosen by hand, then the very layer, then one with the same name. */
export function matched(c: Clip, p: Pick<Page, 'nodes' | 'fit'>): Map<string, Node> {
  const all = every(p.nodes), ids = new Map(all.map((n) => [n.id, n])), fit = p.fit?.[c.id], out = new Map<string, Node>(), used = new Set<string>(); const take = (t: Track, n?: Node) => { if (n && !used.has(n.id)) { out.set(t.id, n); used.add(n.id); } };
  for (const t of c.tracks) if (fit?.[t.id]) take(t, ids.get(fit[t.id])); const free = () => c.tracks.filter((t) => !out.has(t.id) && fit?.[t.id] !== '');
  for (const t of free()) take(t, ids.get(t.id)); for (const t of free()) take(t, all.find((n) => !used.has(n.id) && nameOf(n) === t.name)); return out;
}
/** The tracks that find no layer on a page. */
export const loose = (c: Clip, p: Page) => { const m = matched(c, p); return c.tracks.filter((t) => !m.has(t.id)); };

/** The points of a track, beginning where the layer is. */
export const based = (l: Key[], v: number, id = ''): Key[] => { const f = l[0]; if (!f?.live) return l; if (id === 'rot') v += 360 * Math.round((f.v - v) / 360); return v === f.v ? l : l.map((k, i) => (!i ? { ...k, v } : k.by ? { ...k, v: k.v + v - f.v } : k)); };
/** The value at which a clip leaves a dial once it has run. One that repeats swings around its first value. */
const leaves = (t: Time, l: Key[], id: string) => valueAt(l, t.loop || t.back ? startOf(t) : t.len, channel(id) ?? { min: -1e9, max: 1e9 });
/** Whether a layer is away at a moment, because of the stretch of time it is there for. */
export const away = (s: [number, number], t: number) => t < s[0] - 1e-4 || t >= s[1] - 1e-4;
/** Everything a clip leaves behind on one layer. */
export function left(t: Time, k?: Keys, span?: [number, number]): Record<string, number> { const o: Record<string, number> = {}; for (const [id, l] of Object.entries(k ?? {})) if (l.length) o[id] = leaves(t, l, id); if (span) o.hidden = +away(span, t.loop || t.back ? startOf(t) : t.len - 0.5 / t.fps); return o; }

/** Takes the open clip off the layers. They stand where they rest: where the clip of the page has left them. */
function bare(d: Doc, p: Page): Page {
  const own = p.open === p.arrive ? undefined : clipOf(d, p.arrive), to = own && matched(own, p), rest = new Map<string, Record<string, number>>(); own?.tracks.forEach((t) => { const n = to!.get(t.id); if (n) rest.set(n.id, left(own, t.keys, t.span)); });
  const nodes = mapNodes(p.nodes, (n) => {
    if (!n.keys && !n.span && !n.home && !rest.has(n.id)) return n; let o = n; const put = (l: Record<string, number>) => { for (const [id, v] of Object.entries(l)) o = lay(o, id, v); };
    if (p.open === p.arrive && p.time) put(left(p.time, n.keys, n.span)); else put(n.home ?? {}); put(rest.get(n.id) ?? {});
    if (!o.keys && !o.span && !o.home) return o; o = { ...o }; delete o.keys; delete o.span; delete o.home; return o;
  });
  const q = { ...p, nodes }; delete q.time; delete q.open; return q;
}
/** Puts a clip on the layers of a page, or none. The layers are not yet posed. */
export function loaded(d: Doc, p: Page, id: string | undefined): Page {
  const q = p.open || p.time ? bare(d, p) : p, c = clipOf(d, id); if (!c) return q;
  const m = matched(c, q), on = new Map(c.tracks.flatMap((t) => { const n = m.get(t.id); return n ? [[n.id, t] as const] : []; })), own = c.id === p.arrive;
  const nodes = mapNodes(q.nodes, (n) => {
    const t = on.get(n.id); if (!t) return n; const keys: Keys = {}, home: Record<string, number> = {};
    for (const [k, l] of Object.entries(t.keys)) { const v = raw(n, k); keys[k] = own || v === undefined ? l : based(l, v, k); if (v !== undefined) home[k] = v; } if (t.span) home.hidden = raw(n, 'hidden')!;
    return { ...n, ...(Object.keys(keys).length && { keys }), ...(t.span && { span: t.span }), ...(!own && { home }) } as Node;
  });
  return { ...q, nodes, time: timeOf(c), open: c.id };
}
/** A page as it is when it appears: with its own clip, whatever is being worked on. */
export const arrived = (d: Doc, p: Page): Page => (p.open === p.arrive ? p : loaded(d, p, p.arrive));
/** All pages like that, except one. This is how a document is kept. */
export function settled(d: Doc, but?: string): Doc { let hit = false; const pages = d.pages.map((p) => { if (p.id === but) return p; const q = arrived(d, p); if (q !== p) hit = true; return q; }); return hit ? { ...d, pages } : d; }
/** Opens again what was open, after the document came back from being kept. */
export function resumed(d: Doc, was: Doc): Doc { let hit = false; const pages = d.pages.map((p) => { const o = was.pages.find((q) => q.id === p.id)?.open; if (!o || o === p.open || !clipOf(d, o)) return p; hit = true; return loaded(d, p, o); }); return hit ? { ...d, pages } : d; }

/* ---------- who uses what ---------- */
const tapped = (p: Page, id?: string) => { const l: string[] = []; walk(p.nodes, (n) => { if (n.tap?.do === 'clip' && n.tap.to && (!id || n.tap.to === id)) l.push(n.tap.to); }); for (const { g } of graphsOn(p)) for (const c of clipsIn(g)) if (!id || c === id) l.push(c); return l; };
/** How many places play a clip. */
export const usesOf = (d: Doc, id: string) => d.pages.reduce((k, p) => k + +(p.arrive === id) + tapped(p, id).length, 0);
/** The pages that have to do with a clip. */
export const holds = (p: Page, id: string) => p.arrive === id || p.open === id || tapped(p, id).length > 0;
/** The clips of a page: those it plays, has open, or that were made with its layers. */
export function clipsHere(d: Doc, p: Page): Clip[] { const ids = byId(p.nodes); return (d.clips ?? []).filter((c) => holds(p, c.id) || c.tracks.some((t) => ids.has(t.id))); }
export function freeName(l: Clip[] | undefined, name = 'Clip', bare = false): string { const has = new Set(l?.map((c) => c.name.toLowerCase())); if (bare && !has.has(name.toLowerCase())) return name; for (let i = bare ? 2 : 1; ; i++) if (!has.has(`${name} ${i}`.toLowerCase())) return `${name} ${i}`; }
export const retap = (nodes: Node[], fn: (t: Tap, n: Node) => Tap | undefined) => mapNodes(nodes, (n) => { if (n.tap?.do !== 'clip') return n; const t = fn(n.tap, n); return t === n.tap ? n : { ...n, tap: t }; });

/* ---------- keeping both in step ---------- */
const alike = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
/** Only the first point can begin where the layer is. */
const tidy = (keys: Keys): Keys => { let hit = false; const o: Keys = {}; for (const [id, l] of Object.entries(keys)) { const i = l.findIndex((k) => k.live); if (!l.length) { hit = true; continue; } if (i <= 0 && !l[0].by && l.every((k, j) => !j || !k.live)) { o[id] = l; continue; } hit = true; o[id] = l.map((k, j) => { const { live: _l, by: _b, ...r } = k; return j ? { ...r, ...(k.by && { by: true }) } : { ...r, ...(i >= 0 && { live: true }) }; }); } return hit ? o : keys; };
/** What points of a clip that does not run by itself have done to the places where its layers rest. */
function homed(n: Node, was: Node | undefined): Node {
  if (!n.keys && !n.span && !n.home) return n; let o = n, keys = n.keys, home = n.home;
  for (const [id, l] of Object.entries(n.keys ?? {})) {
    if (!l.length) continue; const old = was?.keys?.[id]; let at = home?.[id];
    if (at === undefined) { at = (was && !old?.length ? raw(was, id) : undefined) ?? l[0].v; if (l.length === 1 && was && !old?.length && !l[0].live) { keys = { ...keys, [id]: [{ ...l[0], live: true }] }; at = l[0].v; } home = { ...home, [id]: at }; }
    const f = keys![id][0]; if (f.live && f.v !== at) home = { ...home, [id]: f.v };
  }
  if (n.span && home?.hidden === undefined) home = { ...home, hidden: was && !was.span ? +!!was.hidden : 0 };
  for (const id of Object.keys(home ?? {})) if (id === 'hidden' ? !n.span : !keys?.[id]?.length) { o = lay(o, id, home![id]); const { [id]: _, ...r } = home!; home = r; }
  if (home && !Object.keys(home).length) home = undefined; return o === n && keys === n.keys && home === n.home ? n : ({ ...o, keys, home } as Node);
}
const paired = (nodes: Node[], old: Map<string, Node>, fn: (n: Node, was?: Node) => Node): Node[] => mapNodes(nodes, (n) => { const was = old.get(n.id); return n === was ? n : fn(n, was); });

/** Points that begin where a layer is, counted from the same value as before, so that a clip does not change by being opened. */
const again = (keys: Keys, was: Keys): Keys => Object.fromEntries(Object.entries(keys).map(([id, l]) => [id, was[id]?.[0]?.live ? based(l, was[id][0].v) : l]));
/** Brings clips and layers back in step after a change. Without `was`, the document has just been opened. */
export function clipped(d: Doc, was?: Doc): Doc {
  if (!d.clips && !d.pages.some((p) => p.time || p.open) && !(was && d.pages.some((p) => !was.pages.some((q) => q.id === p.id) && hasGraph(p)))) return d; if (was && was.pages === d.pages && was.clips === d.clips) return d;
  let clips = d.clips ?? []; const before = new Map(was?.pages.map((p) => [p.id, p])), changed = new Set<string>(), doc = () => ({ ...d, clips }), put = (c: Clip) => { const i = clips.findIndex((x) => x.id === c.id); clips = i < 0 ? [...clips, c] : clips.map((x, j) => (j === i ? c : x)); };
  if (was && was.clips !== d.clips) for (const c of clips) { const o = clipOf(was, c.id); if (o && o !== c && (o.tracks !== c.tracks || !alike(timeOf(o), timeOf(c)))) changed.add(c.id); }
  let pages = d.pages.map((given) => {
    let p = given; const old = before.get(p.id); if (p === old) return p;
    if (was && !old && (clips.length || hasGraph(p))) p = ownCopies(doc(), p, put);
    if (p.arrive && p.arrive !== p.open && !clipOf(doc(), p.arrive)) { p = { ...p }; delete p.arrive; }
    if (p.open && !p.time) { if (p.arrive !== p.open) return loaded(doc(), { ...p, time: old?.time }, p.arrive); p = { ...p }; delete p.arrive; delete p.open; return p; }
    if (!p.time) return p;
    if (!p.open) { const id = uid('c'); p = { ...p, open: id, arrive: p.arrive ?? id }; }
    const own = p.open === p.arrive, same = old?.open === p.open, olds = same ? byId(old!.nodes) : new Map<string, Node>();
    let nodes = paired(p.nodes, olds, (n) => { const k = n.keys && tidy(n.keys); return k === n.keys ? n : ({ ...n, keys: k } as Node); });
    if (own) nodes = mapNodes(nodes, (n) => { if (!n.home) return n; const { home, ...r } = n; void home; return r as Node; }); else if (same) nodes = paired(nodes, olds, homed);
    if (nodes !== p.nodes) p = { ...p, nodes };
    const c = clipOf(doc(), p.open) ?? { id: p.open!, name: freeName(clips, 'Timeline', true), len: p.time!.len, fps: p.time!.fps, tracks: [] };
    if (!own && same) landed(doc(), p, olds, put, changed);
    const ids = byId(p.nodes), m = matched(c, p), of = new Map([...m].map(([t, n]) => [n.id, t])), gone = same ? new Set([...matched(c, old!)].filter(([t, n]) => !m.has(t) && !ids.has(n.id)).map(([t]) => t)) : new Set<string>(), shared = gone.size > 0 && d.pages.some((q) => q.id !== p.id && holds(q, c.id));
    const on = new Map<string, Track>(), taken = new Set(c.tracks.map((t) => t.id)); for (const n of every(nodes)) { if (!Object.keys(n.keys ?? {}).length && !n.span) continue; const t = of.get(n.id), id = t ?? (taken.has(n.id) ? uid('t') : n.id); on.set(id, { id, name: t && m.get(t)!.id !== t ? c.tracks.find((x) => x.id === t)!.name : nameOf(n), keys: n.keys ?? {}, ...(n.span && { span: n.span }) }); }
    const tracks = [...c.tracks.flatMap((t) => { const now = on.get(t.id); if (now) { on.delete(t.id); const n = own ? now : { ...now, keys: again(now.keys, t.keys) }; return alike(n, t) ? t : n; } return m.has(t.id) || (gone.has(t.id) && !shared) ? [] : t; }), ...on.values()], next: Clip = { id: c.id, name: c.name, ...p.time!, tracks: tracks.length === c.tracks.length && tracks.every((t, i) => t === c.tracks[i]) ? c.tracks : tracks };
    if (!clipOf(doc(), c.id) || next.tracks !== c.tracks || !alike(timeOf(next), timeOf(c))) { const from = clipOf(was ?? d, c.id); if (from && changed.has(c.id) && from !== c && alike(p.time, old?.time) && !on.size && nodes === old?.nodes) return p; put(next); changed.add(c.id); }
    return p;
  });
  /* The other pages that have a changed clip open show the change too. */
  if (changed.size) pages = pages.map((p) => { const c = clipOf(doc(), p.open); return c && changed.has(c.id) && !fits(c, p) ? loaded(doc(), p, c.id) : p; });
  return pages.every((p, i) => p === d.pages[i]) && clips === d.clips ? d : { ...d, pages, clips: clips.length || d.clips ? clips : undefined };
}
/** Whether the layers of a page have just what the clip says, apart from where they begin. */
function fits(c: Clip, p: Page): boolean {
  if (!alike(timeOf(c), p.time)) return false; const m = matched(c, p); let k = 0; for (const n of every(p.nodes)) if (n.keys || n.span) k++;
  for (const t of c.tracks) { const n = m.get(t.id); if (!n) continue; if (Object.keys(t.keys).length || t.span) k--; if (!alike(n.span, t.span)) return false; const a = n.keys ?? {}; if (Object.keys(a).length !== Object.keys(t.keys).length) return false; for (const [id, l] of Object.entries(t.keys)) if (!a[id] || !alike(based(l, a[id][0].v, id), a[id])) return false; } return !k;
}
/** While another clip is open, a layer was given a new place: the clip of the page has to end there. */
function landed(d: Doc, p: Page, olds: Map<string, Node>, put: (c: Clip) => void, changed: Set<string>) {
  const c = clipOf(d, p.arrive); if (!c) return; const m = matched(c, p); let hit = false;
  const tracks = c.tracks.map((t) => { const n = m.get(t.id), was = n && olds.get(n.id); if (!n || !was || n === was) return t; let keys = t.keys; for (const [id, l] of Object.entries(t.keys)) { if (!l.length) continue; const at = (x: Node) => x.home?.[id] ?? raw(x, id), v = at(n), o = at(was); if (v === undefined || o === undefined || like(id, v, o)) continue; const now = leaves(c, l, id), i = c.loop || c.back ? 0 : l.length - 1, by = v - o - (id === 'rot' ? 360 * Math.round((v - o) / 360) : 0); keys = { ...keys, [id]: c.loop ? l.map((k) => ({ ...k, v: k.v + by })) : l.map((k, j) => (j === i ? { ...k, v: now + by } : k)) }; } if (keys === t.keys) return t; hit = true; return { ...t, keys }; });
  if (hit) { put({ ...c, tracks }); changed.add(c.id); }
}
/** The graphs of a page that was copied: with ids of their own, and speaking of its own layers and clips instead of those of the first page. */
function ownGraphs(d: Doc, p: Page, to: Map<string, string>): Page {
  const all = graphsOn(p), mine = every(p.nodes), like = d.pages.filter((q) => { if (q.id === p.id) return false; const l = every(q.nodes); return l.length === mine.length && l.every((n, i) => n.type === mine[i].type); });
  /* The page it was copied from has the same pieces, or the layers its graphs speak of. */
  const own = new Set([...mine.map((n) => n.id), ...all.flatMap(({ g }) => g.pieces.map((x) => x.id))]), said = new Set(all.flatMap(({ g }) => [...g.pieces.map((x) => x.id), ...refsIn(g).filter((r) => r.as !== 'page' && r.as !== 'variable' && !own.has(r.to)).map((r) => r.to)]));
  let src: Page | undefined, best = 0; for (const q of like) { const l = [...every(q.nodes).map((n) => n.id), ...graphsOn(q).flatMap(({ g }) => [...g.pieces, ...g.arrows].map((x) => x.id))], k = l.filter((id) => said.has(id)).length; if (k > best) { best = k; src = q; } }
  if (src) { every(src.nodes).forEach((n, i) => { const m = mine[i]; if (n.id === m.id) return; to.set(n.id, m.id); n.states?.pieces.forEach((x, j) => { const y = m.states?.pieces[j]; if (y && y.id !== x.id) to.set(x.id, y.id); }); n.states?.arrows.forEach((x, j) => { const y = m.states?.arrows[j]; if (y && y.id !== x.id) to.set(x.id, y.id); }); }); }
  const taken = new Set(d.pages.flatMap((q) => (q.id === p.id ? [] : graphsOn(q).flatMap(({ g }) => g.pieces.map((x) => x.id))))); for (const { g } of all) if (g.pieces.some((x) => taken.has(x.id))) renewed(g, to);
  const go = (g: NonNullable<Page['states']>) => repointed(g, (id) => to.get(id)); return { ...p, ...(p.states && { states: go(p.states) }), nodes: mapNodes(p.nodes, (n) => (n.states ? ({ ...n, states: go(n.states) } as Node) : n)) };
}
/** A page that was copied gets clips of its own, so that changing them leaves the first page alone. */
function ownCopies(d: Doc, given: Page, put: (c: Clip) => void): Page {
  let p = given; const to = new Map<string, string>(), graphs = hasGraph(p), marks = new Map<string, string>(), here = byId(p.nodes); let list = d.clips ?? [];
  for (const id of new Set([p.arrive, p.open, ...tapped(p)])) { const c = clipOf(d, id); if (!c || !d.pages.some((q) => q.id !== p.id && holds(q, c.id))) continue; const m = matched(c, p), fresh = graphs ? c.marks?.map((k) => { const id = uid('m'); marks.set(k.id, id); return { ...k, id }; }) : undefined, n: Clip = { ...c, id: uid('c'), ...(fresh && { marks: fresh }), name: freeName(list, c.name.replace(/ \d+$/, ''), true), tracks: c.tracks.filter((t) => p.fit?.[c.id]?.[t.id] !== '').map((t) => { const x = m.get(t.id); return x ? { ...t, id: x.id, name: nameOf(x) } : { ...t, id: uid('t') }; }) }; list = [...list, n]; put(n); to.set(c.id, n.id); }
  if (graphs) { if (p.time?.marks && p.open && to.has(p.open)) p = { ...p, time: { ...p.time, marks: p.time.marks.map((k) => ({ ...k, id: marks.get(k.id) ?? k.id })) } }; p = ownGraphs(d, p, new Map([...to, ...marks])); }
  const from = (id: string) => { for (const q of d.pages) if (q.id !== p.id) { const l = every(q.nodes), i = l.findIndex((n) => n.id === id); if (i >= 0) { const x = every(p.nodes)[i]; return x?.type === l[i].type ? x.id : undefined; } } return undefined; };
  const nodes = retap(p.nodes, (t) => { const c = t.to && to.get(t.to), on = t.on && !here.has(t.on) ? from(t.on) : t.on; return c || on !== t.on ? { ...t, to: c || t.to, on } : t; });
  if (!to.size && nodes === given.nodes) return p; const q = { ...p, nodes, arrive: p.arrive && (to.get(p.arrive) ?? p.arrive), open: p.open && (to.get(p.open) ?? p.open) }; if (to.size) delete q.fit; if (!q.arrive) delete q.arrive; if (!q.open) delete q.open; return q;
}
