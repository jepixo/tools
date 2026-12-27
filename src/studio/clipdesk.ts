import { mapNodes, uid, type Clip, type Doc, type Node, type Page, type Tap } from './model';
import { arrived, based, clipOf, freeName, left, loaded, raw, retap, startOf } from './clips';
import { pause, rekey, seek, setTime } from './play';
import { curPage, edit, endGesture, get, set, setPage, subscribe } from './store';
import { TIME, moment, poseDoc, type Mark } from './time';
import { toast } from '../ui';

/* What can be done with clips. The clip that is open on a page is the one the Timeline shows. */
export const openNow = () => clipOf(get().doc, curPage().open);
/** Whether the open clip waits to be asked for, instead of running as the page appears. */
export const asked = (p: Page = curPage()) => !!p.open && p.open !== p.arrive;
const swap = (d: Doc, id: string, fn: (p: Page) => Page): Doc => poseDoc(setPage(d, id, fn), moment.t);
const rewind = () => { pause(); endGesture(); moment.t = moment.live = 0; };
const toStart = () => { const s = startOf(curPage().time); if (s) seek(s); else seek(0); };
/** Shows another clip. Nothing about the document changes, so there is nothing to undo. */
export function openClip(id: string | undefined) { const p = curPage(); if (p.open === id) return; rewind(); const s = get(); set({ doc: swap(s.doc, s.page, (q) => loaded(s.doc, q, id)) }); toStart(); }
export function newClip(name?: string): string | undefined {
  if (curPage().loose) { toast('Things can only move on a page. Move the layer onto one.'); return; } rewind(); const id = uid('c');
  edit((d) => { const c: Clip = { ...TIME, len: 1, loop: undefined, id, name: name ?? freeName(d.clips), tracks: [] }, e = { ...d, clips: [...(d.clips ?? []), c] }; return swap(e, get().page, (p) => loaded(e, p, id)); }); seek(0); return id;
}
export const nameClip = (id: string, name: string) => edit((d) => ({ ...d, clips: d.clips?.map((c) => (c.id === id ? { ...c, name } : c)) }), `clip${id}`);
/** The page gets a copy that belongs to it alone. */
export function ownClip(id: string) {
  const to = uid('c'); endGesture(); edit((d) => { const c = clipOf(d, id); if (!c) return d; return setPage({ ...d, clips: [...d.clips!, { ...c, id: to, name: freeName(d.clips, c.name.replace(/ \d+$/, ''), true) }] }, get().page, (p) => ({ ...p, ...(p.open === id && { open: to }), ...(p.arrive === id && { arrive: to }), ...(p.fit?.[id] && { fit: { ...p.fit, [to]: p.fit[id] } }), nodes: retap(p.nodes, (t) => (t.to === id ? { ...t, to } : t)) })); });
}
/** Deletes a clip everywhere. What it moved stays where it rests. */
export function dropClip(id: string) {
  rewind(); edit((d) => {
    const pages = d.pages.map((p) => { let q = p; if (p.open === id) q = loaded(d, p, p.arrive === id ? undefined : p.arrive); if (q.arrive === id) { q = { ...q }; delete q.arrive; } if (q.fit?.[id]) { const { [id]: _, ...fit } = q.fit; q = { ...q, fit }; } const nodes = retap(q.nodes, (t) => (t.to === id ? undefined : t)); return nodes === q.nodes ? q : { ...q, nodes }; });
    return poseDoc({ ...d, pages, clips: d.clips?.filter((c) => c.id !== id) });
  }); seek(moment.t);
}
/** Whether a clip runs by itself as the page appears. Only one does. */
export function setArrive(on: boolean) {
  const id = curPage().open; if (!id) return; rewind(); edit((d) => swap(d, get().page, (p) => {
    if (on) return { ...p, arrive: id }; const t = p.time!, q: Page = { ...p, nodes: mapNodes(p.nodes, (n) => (n.keys || n.span ? ({ ...n, home: { ...left(t, n.keys, n.span), ...Object.fromEntries(Object.entries(n.keys ?? {}).filter(([, l]) => l[0]?.live).map(([k, l]) => [k, l[0].v])) } } as Node) : n)) }; delete q.arrive; return q;
  })); toStart();
}
/** Gives a track to a layer. '' leaves it out on this page, nothing lets it find its layer by itself. */
export function assign(track: string, layer: string | undefined) {
  const id = curPage().open; if (!id) return; rewind();
  edit((d) => swap(d, get().page, (p) => { const mine = { ...p.fit?.[id] }; if (layer) for (const [k, v] of Object.entries(mine)) if (v === layer) delete mine[k]; if (layer === undefined) delete mine[track]; else mine[track] = layer; return loaded(d, { ...loaded(d, p, undefined), fit: { ...p.fit, [id]: mine } }, id); })); toStart();
}
export const dropTrack = (track: string) => { const id = curPage().open; if (id) edit((d) => ({ ...d, clips: d.clips?.map((c) => (c.id === id ? { ...c, tracks: c.tracks.filter((t) => t.id !== track) } : c)) })); };

/* ---------- points that begin where the layer is ---------- */
const near = (a: number, b: number) => Math.abs(a - b) < 1e-3;
const of = (n: Node, ids?: string[]) => Object.entries(n.keys ?? {}).filter(([k, l]) => l.length && (!ids || ids.includes(k)));
/** What of this can be said about the points at a moment: undefined where it makes no sense. */
export function starts(list: Node[], t: number, ids?: string[]) { let live: boolean | undefined, by: boolean | undefined; for (const n of list) for (const [, l] of of(n, ids)) { if (near(l[0].t, t)) live = live || !!l[0].live; else if (l[0].live) { const k = l.find((x) => near(x.t, t)); if (k) by = by || !!k.by; } } return { live, by }; }
export const setLive = (list: Node[], t: number, on: boolean, ids?: string[]) => rekey(list.map((n) => n.id), (n) => ({ ...n, keys: { ...n.keys, ...Object.fromEntries(of(n, ids).filter(([, l]) => near(l[0].t, t) && !!l[0].live !== on).map(([id, l]) => [id, on ? based([{ ...l[0], live: true }, ...l.slice(1)], n.home?.[id] ?? raw(n, id) ?? l[0].v, id) : l.map(({ live: _l, by: _b, ...k }) => k)])) } }) as Node);
export const setBy = (list: Node[], t: number, on: boolean, ids?: string[]) => rekey(list.map((n) => n.id), (n) => ({ ...n, keys: { ...n.keys, ...Object.fromEntries(of(n, ids).filter(([, l]) => l[0].live).map(([id, l]) => [id, l.map((k, i) => { if (!i || !near(k.t, t)) return k; const { by: _b, ...r } = k; return on ? { ...r, by: true } : r; })])) } }) as Node);

/* ---------- markers ---------- */
export const setMarks = (fn: (l: Mark[]) => Mark[], tag = '') => { const l = fn(curPage().time?.marks ?? []).sort((a, b) => a.t - b.t); setTime({ marks: l.length ? l : undefined }, tag); };
export const addMark = (t = moment.t) => setMarks((l) => [...l, { id: uid('m'), name: freeName(l as unknown as Clip[], 'Marker'), t }]);

/** Clips to choose from: those of this page first. `tap` is what a layer does with the chosen one. */
export const clipTap = (to?: string): Tap => ({ do: 'clip', to });


/* A page that is left goes back to the clip it appears with. */
let page = ''; subscribe(() => { const id = get().page; if (id === page) return; const was = page; page = id; const p = get().doc.pages.find((q) => q.id === was); if (p && p.open !== p.arrive) queueMicrotask(() => { const d = get().doc; if (get().page !== was) set({ doc: swap(d, was, (q) => arrived(d, q)) }); }); });
