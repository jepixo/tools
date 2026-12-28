import { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock } from '../../media/kit';
import type { Engine } from '../../video/engine';
import { Grader, active } from '../../video/grader';
import { PLAIN, listOf, merged, newClip, valueOf, withNode, type Asset, type Clip, type Item, type Layer, type Project, type Selection } from '../../video/model';
import { isNamed, partsOf, type ColourNode } from '../../video/nodes';
import type { ColourView, Still, Studio } from '../../video/studio';
import { flat } from '../../../studio/area';
import { addCanvas, assets, newCanvas } from '../../../studio/assets';
import { kept, preview } from '../../../studio/fx';
import { decodeImageToCanvas } from '../../../utils/imageCodecs';
import { baseName } from '../../../utils/format';
import { find, mapNodes, walk, type Node } from '../../../studio/model';
import { bare, beneath } from '../../../studio/render';
import { curPage, edit, get, redraw, set, setNodes, subscribe, useStudio } from '../../../studio/store';
import { toast } from '../../../ui';
import { begin, onTime, pause, play, rekey, seek, timeOf, toggle } from '../../../studio/play';
import { moment } from '../../../studio/time';
import type { Key } from '../../media/keys';

/** The panels of the video studio work on clips. Here every layer looks like one, standing still at its first moment. */
const clips = new WeakMap<Node, Clip>(); const NOTHING = { kind: 'image', url: '', duration: 5, w: 1, h: 1 } as const;
export function clipOf(n: Node): Clip {
  let c = clips.get(n); if (!c) { c = merged({ ...newClip({ ...NOTHING, id: `layer:${n.id}`, name: n.name }), to: 3600, id: n.id, over: 0, keys: named(n.keys), fns: named(n.fns), nodes: n.nodes, comp: n.comp, nums: n.nums, drives: n.drives } as Clip); clips.set(n, c); } return c;
}
const some = <T,>(o: Record<string, T> | undefined, ok: (k: string) => boolean) => { const l = Object.entries(o ?? {}).filter(([k]) => ok(k)); return l.length ? Object.fromEntries(l) : undefined; };
const named = <T,>(o: Record<string, T> | undefined) => some(o, isNamed), others = <T,>(o: Record<string, T> | undefined) => some(o, (k) => !isNamed(k));
export const takesEffects = (n: Node) => n.type !== 'field' && n.type !== 'redact';
const flatten = (l: Node[]) => { const o: Node[] = []; walk(l, (n) => { if (takesEffects(n)) o.push(n); }); return o; };
const nodeOf = (id: string) => find(curPage().nodes, id);

/** Stands in for the player: it can show what a layer looks like at any point of its graph. */
class Still0 {
  clock = new Clock(); playing = false; exporting = false; loop = false; chess = false; quality = 1; exact = undefined; picture = newCanvas(16, 9); private watchers = new Set<() => void>(); private own?: Grader; private timer = 0; private seen: unknown;
  get view() { return preview.view; } set view(v) { preview.view = v; } get before() { return preview.before; } set before(v) { preview.before = v; } get peek() { return preview.peek; } set peek(v) { preview.peek = v; }
  constructor() { onTime(() => this.clock.set(timeOf() ? moment.live : 0)); subscribe(() => { if (!this.watchers.size || this.seen === curPage()) return; clearTimeout(this.timer); this.timer = window.setTimeout(() => this.paint(), 90); }); }
  private paint() { this.seen = curPage(); const c = flat(curPage(), 560), p = this.picture; if (p.width !== c.width || p.height !== c.height) { p.width = c.width; p.height = c.height; } const g = p.getContext('2d', { willReadFrequently: true })!; g.clearRect(0, 0, p.width, p.height); g.drawImage(c, 0, 0); this.watchers.forEach((f) => f()); }
  watch = (f: () => void) => { this.watchers.add(f); this.paint(); return () => { this.watchers.delete(f); }; };
  draw() { redraw(); } seek(t: number) { seek(t); } pause() { pause(); } play() { play(); } toggle() { toggle(); }
  raw(c: Layer) { const n = nodeOf(c.id); if (!n || n.w < 0.5 || n.h < 0.5) return undefined; const src = n.type === 'adjust' ? under(n.id) : bare(n, get().doc.fields, 1024).canvas; return { src, w: src.width, h: src.height }; }
  small(c: Layer, nodes: ColourNode[], max: number, into = document.createElement('canvas')) {
    const s = this.raw(c); if (!s) return null; const k = Math.min(1, max / Math.max(s.w, s.h)), w = Math.max(1, Math.round(s.w * k)), h = Math.max(1, Math.round(s.h * k)); let out: HTMLCanvasElement | null = null; if (active(nodes)) { this.own ??= new Grader(); this.own.feed = (n) => kept(assets.get(n.asset ?? '')?.canvas); out = this.own.run(kept(s.src)!, w, h, nodes, moment.live); }
    if (into.width !== w || into.height !== h) { into.width = w; into.height = h; } const g = into.getContext('2d', { willReadFrequently: true })!; g.clearRect(0, 0, w, h); g.drawImage(out ?? s.src, 0, 0, w, h); return into;
  }
  /** Where the picture that effects work on lies on the page. Shapes and words have room around them, and an adjustment covers everything. */
  frameOf(s: Selection) {
    const n = s && nodeOf(s.id), p = curPage(); if (!n) return null; const pic = this.picture; if (Math.abs(pic.width / pic.height - p.w / p.h) > 0.01) { const z = 560 / Math.max(p.w, p.h); pic.width = Math.max(1, Math.round(p.w * z)); pic.height = Math.max(1, Math.round(p.h * z)); }
    const k = pic.width / p.w; if (n.type === 'adjust') return { x: pic.width / 2, y: pic.height / 2, w: pic.width, h: pic.height, turn: 0 }; const b = bare(n, get().doc.fields, 1024); return { x: (n.x + n.w / 2) * k, y: (n.y + n.h / 2) * k, w: b.w * k, h: b.h * k, turn: n.rot };
  }
  boxOf(s: Selection) { return this.frameOf(s); } hit() { return null; }
}
const beneaths = new Map<string, { page: unknown; canvas: HTMLCanvasElement }>();
function under(id: string) { const p = curPage(), old = beneaths.get(id); if (old?.page === p) return old.canvas; const canvas = beneath(p, id, get().doc.fields, 900); if (beneaths.size > 6) beneaths.clear(); beneaths.set(id, { page: p, canvas }); return canvas; }
export const engine = new Still0();

/* ---------- pictures of the document as files ---------- */
const files = new Map<string, Asset>(); const thumbs = new Map<string, string>();
export function thumbOf(id: string, max = 200): string { let t = thumbs.get(id); if (!t) { const c = assets.get(id)?.canvas; if (!c) return ''; const k = Math.min(1, max / Math.max(c.width, c.height)), s = newCanvas(c.width * k, c.height * k); s.getContext('2d')!.drawImage(c, 0, 0, s.width, s.height); t = s.toDataURL('image/webp', 0.8); if (thumbs.size > 300) thumbs.clear(); thumbs.set(id, t); } return t; }
const fileOf = (id: string): Asset | undefined => { let f = files.get(id); if (!f) { const a = assets.get(id); if (!a?.canvas) return undefined; const url = thumbOf(id); f = { id, kind: 'image', name: a.name, url, thumb: url, duration: 0, w: a.w, h: a.h } as Asset; files.set(id, f); } return f; };
/** Pictures brought in for a graph or the library, kept while the studio is open. */
export const shelf: { ids: string[] } = { ids: [] };

const lay = (id: string, fn: (n: Node) => Node, tag?: string) => edit((d) => setNodes(d, get().page, (l) => mapNodes(l, (n) => (n.id === id ? fn(n) : n))), tag ? `${id}${tag}` : '');
const back = (n: Node, c: Item): Node => { const x = c as Clip; return { ...n, nodes: x.nodes, comp: undefined, nums: x.nums, drives: x.drives }; };
/** Points set in one of the shared panels. The page starts to have a time with the first one. */
const keep = (id: string, all: Record<string, { keys?: Key[]; last?: number }>, tag?: string) => { const any = Object.values(all).some((w) => w.keys?.length); if (any && !begin(true)) { toast('Things can only move on a page. Move the layer onto one.'); return; }
  rekey([id], (n) => { const c = clipOf(n), o = back(n, Object.entries(all).reduce<Item>((x, [k, w]) => base(x, k, w.last ?? valueOf(c, k)), c)), keys = { ...n.keys }; for (const [k, w] of Object.entries(all)) if (isNamed(k)) { if (w.keys?.length) keys[k] = w.keys; else delete keys[k]; } return { ...o, keys: Object.keys(keys).length ? keys : undefined }; }, tag ? `${id}${tag}` : ''); };
const base = (x: Item, id: string, v: number): Item => (isNamed(id) ? withNode(x, id, v) : x);

export function useBridge(o: { theme: string; compact: boolean; show: Studio['show']; browse: () => void }): Studio {
  const page = useStudio(curPage), sel = useStudio((s) => s.sel), name = useStudio((s) => s.doc.name), [colour, setView] = useState<ColourView>(() => ({ node: '', board: 'nodes', view: '', shape: '', tool: '', curve: 'y', peek: 0, before: false, window: false, size: 0.06 } as ColourView)), [stills, setStills] = useState<Still[]>(readStills), [turnNo, bump] = useState(0);
  const chosen = sel.length ? find(page.nodes, sel[sel.length - 1]) : undefined, id = chosen && takesEffects(chosen) ? chosen.id : '';
  const project = useMemo(() => ({ clips: flatten(page.nodes).map(clipOf), texts: [], audios: [], aspect: `${Math.round(page.w)}:${Math.round(page.h)}`, back: '#000000', quiet: false }) as unknown as Project, [page]);
  const list = useMemo(() => { const ids = new Set(shelf.ids); get().doc.pages.forEach((p) => walk(p.nodes, (n) => { if (n.type === 'image' && n.asset) ids.add(n.asset); [...(n.nodes ?? []), ...(n.comp ?? [])].forEach((x) => x.asset && ids.add(x.asset)); })); return [...ids].map(fileOf).filter((a) => !!a); }, [page, turnNo]);
  const byId = useMemo(() => { const m = new Map(list.map((a) => [a.id, a])); walk(page.nodes, (n) => m.set(`layer:${n.id}`, { ...NOTHING, id: `layer:${n.id}`, name: n.name, w: n.w, h: n.h } as Asset)); return m; }, [list, page]);
  useEffect(() => { try { localStorage.setItem(STILLS, JSON.stringify(stills)); } catch { /* full or shut off */ } }, [stills]);
  useEffect(() => () => { preview.before = false; preview.view = preview.peek = undefined; }, []);
  const onNodes: Studio['onNodes'] = (at, fn, tag, board = 'nodes') => lay(at, (n) => {
    const c = clipOf(n), at = board === 'nums' ? 'nums' : 'nodes', nodes = fn(listOf(c, at)), all = (['nodes', 'nums'] as const).flatMap((b) => (b === at ? nodes : listOf(c, b))), live = Object.entries(c.drives ?? {}).filter(([k, from]) => (!isNamed(k) || all.some((x) => x.id === partsOf(k)[0])) && all.some((x) => x.id === from)); return { ...back(n, c), [at]: nodes, drives: live.length ? Object.fromEntries(live) : undefined };
  }, tag);
  // The same function every time: panels tidy up after themselves when it changes.
  const setColour = useCallback((p: Partial<ColourView>) => setView((v) => (Object.entries(p).every(([k, x]) => v[k as keyof ColourView] === x) ? v : { ...v, ...p })), []);
  const nope = () => undefined;
  return {
    engine: engine as unknown as Engine, project, assets: list, byId, sel: id ? { kind: 'clip', id } : null, name, total: page.time?.len ?? 5, theme: o.theme, compact: o.compact, playing: false, busy: false, recording: false, snap: false, loop: false, chess: false, quality: 1, setChess: nope, setQuality: nope, setSnap: nope, setLoop: nope,
    select: (s: Selection) => { if (s && get().sel.at(-1) !== s.id) set({ sel: [s.id] }); }, setProject: nope, onProject: nope, onText: nope, onAudio: nope, clearGrade: (at: string) => lay(at, (n) => ({ ...n, nodes: undefined, comp: undefined, nums: undefined, drives: undefined, fns: others(n.fns), rest: others(n.rest), keys: others(n.keys) })),
    onClip: (at, p, tag) => lay(at, (n) => back(n, { ...clipOf(n), ...p }), tag), onLayer: (at, p, tag) => lay(at, (n) => back(n, { ...clipOf(n), ...p } as Clip), tag),
    turn: (s, p, tag) => lay(s.id, (n) => back(n, Object.entries(p).reduce<Item>((x, [k, v]) => base(x, k, v), clipOf(n))), tag),
    setKeys: (s, k, keys, last, tag) => keep(s.id, { [k]: { keys, last } }, tag), setFns: (s, k, l, tag) => rekey([s.id], (n) => { const fns = { ...n.fns }; if (l?.length) fns[k] = l; else delete fns[k]; return { ...n, fns: Object.keys(fns).length ? fns : undefined }; }, tag ? `${s.id}${tag}` : ''), dropKeys: nope,
    onAll: () => {},
    setMany: (s, all, tag) => keep(s.id, all, tag),
    feed: (at, dial, from, tag) => lay(at, (n) => { const d = { ...n.drives }; if (from) d[dial] = from; else delete d[dial]; return { ...n, drives: Object.keys(d).length ? d : undefined }; }, tag),
    onNodes, colour, setColour, stills, keepStill: (x) => setStills((l) => [x, ...l]), dropStill: (x) => setStills((l) => l.filter((y) => y.id !== x)),
    gradeAll: nope, cutAll: nope, transition: nope, browse: o.browse, place: nope, hide: nope, addText: nope, record: nope, save: nope, split: nope, copy: nope, remove: nope, cutOff: nope, graph: nope, openTab: nope, shelves: new Map(), show: o.show,
    take: async (fs: File[]) => { const done: Asset[] = []; for (const f of fs) try { const a = addCanvas(await decodeImageToCanvas(f), baseName(f.name)); shelf.ids.unshift(a.id); done.push(fileOf(a.id)!); } catch (e) { console.warn(e); toast(`${f.name} could not be opened`, 'bad'); } bump((n) => n + 1); return done; },
  } as Partial<Studio> as Studio;
}
const STILLS = 'jpxo_image_looks';
function readStills(): Still[] { try { const l = JSON.parse(localStorage.getItem(STILLS) ?? '[]'); return Array.isArray(l) ? l : []; } catch { return []; } }
export { PLAIN };
