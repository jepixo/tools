import { drawAt } from '../../studio/at';
import { addCanvas, addPdf, assets, pageShot } from '../../studio/assets';
import { printable } from '../../studio/boards';
import { onFonts } from '../../studio/fonts';
import { assetsOf, walk, type Doc, type Page } from '../../studio/model';
import { fontsOf, refit } from '../../studio/refit';
import { driven, restless } from '../../studio/time';
import { formed } from '../../studio/sheet/formula';
import { uid } from '../media/kit';
import { book } from '../media/links';
import { touched } from './grader';
import './cloth/paper';
import { easel, type Asset, type Design } from './model';

/* Designs of the Image Studio inside a video. They stay what they are, with their layers, brushes and keyframes, and each frame is drawn from them. */

const known = new WeakMap<Doc, Map<string, Page>>();
/** The page a clip shows. What lies beside the pages of a canvas counts as one too. */
export function pageOf(d: Design): Page | undefined { let m = known.get(d.doc); if (!m) known.set(d.doc, (m = new Map(printable(d.doc).map((p) => [p.id, p])))); return m.get(d.page); }
const joined = new WeakMap<Page, boolean>();
/** Whether formulas on it can depend on anything else. */
const linked = (p: Page) => { let v = joined.get(p); if (v === undefined) { v = p.nodes.some(driven); walk(p.nodes, (n) => { if (n.type === 'table' && n.cells.some((r) => r.some((c) => formed(c.t)))) v = true; }); joined.set(p, v); } return v; };
const serial = new WeakMap<object, number>(); let serials = 0; /** The state of the video around it, as formulas in the design may read from there. */
const around = () => { const b = book(); if (!b || b.by === 'doc') return ''; let n = serial.get(b.of); if (!n) serial.set(b.of, (n = ++serials)); return `/${n}/${b.time}`; };
const lively = new WeakMap<Page, boolean>();
/** Whether it has effects that never stand still. */
const stirring = (p: Page) => { if (linked(p)) return true; let v = lively.get(p); if (v === undefined) { v = false; walk(p.nodes, (n) => { if (restless(n)) v = true; }); lively.set(p, v); } return v; };
/** Seconds after which it is over or begins anew. */
export const runOf = (p: Page) => p.time?.len;

interface Sheet { c: HTMLCanvasElement; key: string; doc?: Doc; late: boolean }
const pool = new Map<string, Sheet[]>(), hear = new Set<() => void>(); let round = 0;
/** Calls back when a picture has to be drawn again, as letters or a page of a PDF arrived late. */
easel.watch = (on) => { hear.add(on); return () => { hear.delete(on); }; };
let asked = false; const again = () => { if (asked) return; asked = true; queueMicrotask(() => { asked = false; hear.forEach((f) => f()); }); };
onFonts(() => { round++; pool.forEach((l) => l.forEach((s) => { s.late = true; })); again(); });

/** The page at `t` seconds, its longer side `px` pixels long. A few frames are kept, so one that is shown again is not drawn again. */
easel.draw = (d, t, px, paper) => {
  const p = pageOf(d); if (!p) return undefined; const k = px / Math.max(p.w, p.h), w = Math.max(1, Math.round(p.w * k)), h = Math.max(1, Math.round(p.h * k)), { time } = p, fps = time?.fps ?? 30;
  const at = time ? (time.loop && time.len > 0 ? ((t % time.len) + time.len) % time.len : Math.min(Math.max(0, t), time.len)) : Math.max(0, t), f = time || stirring(p) ? Math.floor(at * fps + 1e-3) : 0, key = `${f}/${w}/${h}/${paper}${linked(p) ? around() : ''}`, slot = `${d.doc.id}/${d.page}`;
  let l = pool.get(slot); if (!l) pool.set(slot, (l = [])); const i = l.findIndex((s) => s.key === key && s.doc === d.doc && !s.late); if (i >= 0) { const s = l[i]; if (i) { l.splice(i, 1); l.unshift(s); } return s.c; }
  const s: Sheet = l.length < 4 ? { c: document.createElement('canvas'), key, late: false } : l.pop()!; l.unshift(s); s.key = key; s.doc = d.doc; s.late = false; if (s.c.width !== w || s.c.height !== h) { s.c.width = w; s.c.height = h; }
  const g = s.c.getContext('2d')!, mine = round; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.setTransform(w / p.w, 0, 0, h / p.h, 0, 0);
  drawAt(g, paper ? p : { ...p, bg: null }, { fields: d.doc.fields, scale: k, ready: () => { if (s.key === key && s.doc === d.doc && mine === round) s.late = true; again(); } }, f / fps, true, d.doc); touched(s.c); return s.c;
};
easel.clear = () => pool.clear();
/** Has everything at hand before frames are written one by one. */
easel.warm = async (d, px) => { const p = pageOf(d); if (!p) return; await fontsOf(d.doc); if (p.src) { const { asset, index, rot } = p.src, k = px / Math.max(p.w, p.h); await new Promise<void>((ok) => { const end = setTimeout(ok, 8000), see = () => { clearTimeout(end); ok(); }, had = pageShot(asset, index, rot, k, see); if (had && Math.max(had.width, had.height) >= Math.min(5900, px * 0.95)) see(); }); } };

/* ---------- pictures a design uses, as files ---------- */
const files = new Map<string, Blob>();
const fileOf = async (id: string): Promise<Blob> => { const a = assets.get(id)!; let b = files.get(id); if (!b) { b = a.bytes ? new Blob([a.bytes.slice().buffer as ArrayBuffer], { type: 'application/pdf' }) : await new Promise<Blob>((ok, no) => a.canvas!.toBlob((x) => (x ? ok(x) : no(new Error('This picture is too large'))), 'image/png')); files.set(id, b); } return b; };
export const picturesOf = (doc: Doc) => { const s = new Set<string>(); doc.pages.forEach((p) => { if (p.src) s.add(p.src.asset); walk(p.nodes, (n) => assetsOf(n).forEach((id) => s.add(id))); }); return [...s].map((id) => assets.get(id)).filter((a) => !!a).map(({ id, name, kind }) => ({ id, name, kind })); };
easel.pictures = (doc) => picturesOf(doc).map((p) => ({ ...p, get: () => fileOf(p.id) }));
export async function revive(p: { id: string; name: string; kind: string }, b: Blob) {
  if (assets.has(p.id)) return; if (p.kind === 'pdf') { await addPdf(new Uint8Array(await b.arrayBuffer()), p.name, p.id); return; }
  const bmp = await createImageBitmap(b), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d', { willReadFrequently: true })!.drawImage(bmp, 0, 0); bmp.close(); addCanvas(c, p.name, p.id); files.set(p.id, b);
}

/* ---------- into the library ---------- */
/** What the library shows of a page: its size, how long it runs, a picture, and small frames along its length. */
export function facts(d: Design): Partial<Asset> {
  const p = pageOf(d)!, run = runOf(p), one = easel.draw!(d, run ? run / 2 : 0, 240, true)!, n = run ? Math.max(2, Math.min(24, Math.ceil(run * 3))) : 1, h = 56, w = Math.max(1, Math.round((h * p.w) / p.h)), image = document.createElement('canvas'), thumb = one.toDataURL('image/webp', 0.7); image.width = w * n; image.height = h; const g = image.getContext('2d')!;
  for (let i = 0; i < n; i++) g.drawImage(easel.draw!(d, run ? ((i + 0.5) / n) * run : 0, Math.max(w, h) * 2, true)!, i * w, 0, w, h); return { w: p.w, h: p.h, run, thumb, strip: { image, count: n, w, h } };
}
/** One design for each page of a document. It gets a name of its own, so that the same file can be opened twice and changed apart. */
export async function designs(doc: Doc): Promise<{ design: Design; name: string }[]> {
  await fontsOf(doc, 8000); const own = { ...refit(doc), id: uid() }, l = printable(own).slice(0, 60); await Promise.all(l.map((p) => easel.warm!({ doc: own, page: p.id }, 480)));
  return l.map((p, i) => ({ design: { doc: own, page: p.id }, name: l.length > 1 ? p.name || `Page ${i + 1}` : '' }));
}
/** A document from a stored project, once its letters and pages are there. */
export async function open(doc: Doc): Promise<Doc> { await fontsOf(doc, 8000); const own = refit(doc); await Promise.all(printable(own).filter((p) => p.src).map((p) => easel.warm!({ doc: own, page: p.id }, 480))); return own; }
