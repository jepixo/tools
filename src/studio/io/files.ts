import { readPsd, writePsd, type Layer } from 'ag-psd';
import JSZip from 'jszip';
import { encodeCanvas, FORMAT_META, decodeImageToCanvas, type OutputFormat } from '../../utils/imageCodecs';
import { baseName, triggerDownload } from '../../utils/format';
import { addCanvas, addPdf, assets } from '../assets';
import { make, uid, walk, type Blend, type Doc, type Mode, type Node, type Page } from '../model';
import { rasterNodes, rasterPage } from '../render';
import { add, curPage, edit, fresh, get, newDoc, open, set } from '../store';
import { openPdf, writePdf } from './pdf';
import { pageSvg, readSvg } from './svg';

const psdBlend = (b?: string): Blend => (!b || b === 'pass through' ? 'normal' : (b.replace(' ', '-') as Blend));
async function readPsdFile(file: File): Promise<Doc> {
  const p = readPsd(await file.arrayBuffer(), { skipThumbnail: true });
  const conv = (l: Layer): Node | null => { const o = { name: l.name || 'Layer', opacity: l.opacity ?? 1, hidden: l.hidden || undefined, blend: psdBlend(l.blendMode) }; if (l.children) { const k = l.children.map(conv).filter((n): n is Node => !!n); return k.length ? { ...make.group(k), ...o, open: false } : null; } if (!l.canvas?.width) return null; return make.image({ x: l.left ?? 0, y: l.top ?? 0, w: l.canvas.width, h: l.canvas.height }, addCanvas(l.canvas, o.name).id, o); };
  let nodes = (p.children ?? []).map(conv).filter((n): n is Node => !!n); if (!nodes.length && p.canvas) nodes = [make.image({ x: 0, y: 0, w: p.width, h: p.height }, addCanvas(p.canvas, 'Background').id, { name: 'Background' })];
  return newDoc(baseName(file.name), [make.page(p.width, p.height, 'Canvas', { bg: null, margin: 0, nodes })]);
}
export const pristine = () => { const { doc, past } = get(); return !past && doc.pages.length === 1 && !doc.pages[0].nodes.length && !doc.pages[0].src; };
/** Opens or places files. A blank document is replaced; otherwise PDFs append pages and images land on the current page. */
export async function openFiles(files: File[], askPassword: (retry: boolean) => Promise<string | null>, at?: { x: number; y: number }) {
  const bad: string[] = [];
  for (const f of files) {
    const blank = pristine(), n = f.name.toLowerCase(); const put = (d: Doc, mode: Mode) => { if (blank) open(d, mode); else edit((o) => ({ ...o, pages: [...o.pages, ...d.pages], fields: [...o.fields, ...d.fields.filter((x) => !o.fields.some((y) => y.name === x.name))] }), '', { page: d.pages[0].id, sel: [] }); };
    try {
      if (n.endsWith('.pdf') || f.type === 'application/pdf') put({ ...newDoc(baseName(f.name), await openPdf(f, askPassword)) }, 'pdf');
      else if (n.endsWith('.jpxo')) { const p = await readProject(f); open(p.doc, p.mode); }
      else if (/\.(fig|pen|sketch)$/.test(n)) put(await (await import('./design')).readDesign(f), 'vector');
      else if (n.endsWith('.bbc')) put((await import('./design')).readBbc(await f.text()), 'pdf');
      else if (n.endsWith('.psd')) put(await readPsdFile(f), 'image');
      else if (n.endsWith('.svg') && !(get().mode === 'image')) { const s = readSvg(await f.text()); if (s.nodes.length && !s.lossy) { if (blank) open(newDoc(baseName(f.name), [make.page(s.w, s.h, 'Artboard', { nodes: s.nodes })]), get().mode); else add([make.group(s.nodes, baseName(f.name))]); } else await placeImage(f, blank, at); }
      else await placeImage(f, blank, at);
    } catch (e) { console.error(e); bad.push(`${f.name}: ${e instanceof Error ? e.message : 'could not be read'}`); }
  }
  if (bad.length) throw new Error(bad.join(' '));
}
async function placeImage(f: File, blank: boolean, at?: { x: number; y: number }) {
  const c = await decodeImageToCanvas(f), a = addCanvas(c, baseName(f.name)); if (blank && get().mode === 'image') return open(newDoc(a.name, [make.page(c.width, c.height, 'Canvas', { bg: null, margin: 0, nodes: [make.image({ x: 0, y: 0, w: c.width, h: c.height }, a.id, { name: a.name })] })]), 'image');
  fresh.add(a.id); const p = curPage(), k = Math.min(1, (p.w * 0.8) / c.width, (p.h * 0.8) / c.height), w = c.width * k, h = c.height * k; add([make.image({ x: (at?.x ?? p.w / 2) - w / 2, y: (at?.y ?? p.h / 2) - h / 2, w, h }, a.id, { name: a.name })]); fresh.delete(a.id);
}

/* ---------- export ---------- */
export type Format = OutputFormat | 'jpxo';
export interface ExportOpts { format: Format; scale: number; quality: number; scope: 'all' | 'page' | 'selection'; flatten: boolean; transparent: boolean }
async function psd(p: Page, d: Doc, scale: number): Promise<Blob> {
  const comp = await rasterPage(p, d.fields, scale); const layer = (n: Node): Layer => { const o = { name: n.name, opacity: n.opacity, hidden: !!n.hidden, blendMode: n.blend.replace('-', ' ') as Layer['blendMode'] }; if (n.type === 'group') return { ...o, opened: n.open, children: n.kids.map(layer) }; const r = rasterNodes([{ ...n, opacity: 1, blend: 'normal', hidden: false } as Node], d.fields, scale, (n.shadow?.blur ?? 0) * 1.5 + n.strokeW + 1); return { ...o, left: Math.round(r.x * scale), top: Math.round(r.y * scale), canvas: r.canvas }; };
  const under = await rasterPage({ ...p, nodes: [] }, d.fields, scale); return new Blob([writePsd({ width: comp.width, height: comp.height, canvas: comp, children: [...(p.bg || p.src ? [{ name: 'Background', canvas: under } as Layer] : []), ...p.nodes.map(layer)] })], { type: 'image/vnd.adobe.photoshop' });
}
export async function exportDoc(o: ExportOpts): Promise<void> {
  const { doc: d, sel } = get(); const name = d.name.trim() || 'Untitled'; const cur = curPage();
  if (o.format === 'jpxo') return triggerDownload(await writeProject(), `${name}.jpxo`);
  let pages = o.scope === 'all' ? d.pages : [cur];
  if (o.scope === 'selection' && sel.length) { const ns: Node[] = []; walk(cur.nodes, (n) => { if (sel.includes(n.id)) ns.push(n); }); const r = rasterNodes(ns, d.fields, 0.1, 1); pages = [{ ...cur, id: uid('p'), src: undefined, bg: null, w: r.w, h: r.h, nodes: [{ ...make.group(ns), kids: ns.map((n) => mv(n, -r.x, -r.y)) }] }]; }
  if (o.format === 'pdf') { const b = await writePdf(o.scope === 'selection' ? { ...d, pages } : d, { flatten: o.flatten, pages: pages.map((p) => p.id) }); return triggerDownload(new Blob([b.slice().buffer as ArrayBuffer], { type: 'application/pdf' }), `${name}.pdf`); }
  const one = async (p: Page): Promise<Blob> => {
    if (o.format === 'svg') { const src = p.src ? (await rasterPage({ ...p, nodes: [] }, d.fields, 2)).toDataURL('image/jpeg', 0.92) : undefined; return new Blob([pageSvg(o.transparent ? { ...p, bg: null } : p, d.fields, src)], { type: 'image/svg+xml' }); }
    if (o.format === 'psd') return psd(p, d, o.scale);
    if (Math.max(p.w, p.h) * o.scale > 16000) throw new Error('That size is too large. Lower the scale.'); return encodeCanvas(await rasterPage(p, d.fields, o.scale, o.transparent), o.format as OutputFormat, o.quality);
  };
  const ext = FORMAT_META[o.format].ext; if (pages.length === 1) return triggerDownload(await one(pages[0]), `${name}.${ext}`);
  const zip = new JSZip(); for (let i = 0; i < pages.length; i++) zip.file(`${name}-${String(i + 1).padStart(2, '0')}.${ext}`, await one(pages[i])); triggerDownload(await zip.generateAsync({ type: 'blob' }), `${name}.zip`);
}
const mv = (n: Node, dx: number, dy: number): Node => (n.type === 'group' ? { ...n, x: n.x + dx, y: n.y + dy, kids: n.kids.map((k) => mv(k, dx, dy)) } : { ...n, x: n.x + dx, y: n.y + dy });

/* ---------- project files and autosave ---------- */
const usedAssets = (d: Doc) => { const s = new Set<string>(); d.pages.forEach((p) => { if (p.src) s.add(p.src.asset); walk(p.nodes, (n) => { if (n.type === 'image') s.add(n.asset); }); }); return [...s].map((id) => assets.get(id)).filter((a) => !!a); };
const blobs = new Map<string, Blob>();
async function assetBlob(id: string): Promise<Blob> { const a = assets.get(id)!; let b = blobs.get(id); if (!b) { b = a.bytes ? new Blob([a.bytes.slice().buffer as ArrayBuffer]) : await new Promise<Blob>((ok, no) => a.canvas!.toBlob((x) => (x ? ok(x) : no(new Error('Encoding failed'))), 'image/png')); blobs.set(id, b); } return b; }
async function revive(id: string, name: string, kind: string, b: Blob) { if (assets.has(id)) return; if (kind === 'pdf') await addPdf(new Uint8Array(await b.arrayBuffer()), name, id); else { const bmp = await createImageBitmap(b); const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d', { willReadFrequently: true })!.drawImage(bmp, 0, 0); addCanvas(c, name, id); blobs.set(id, b); } }
async function writeProject(): Promise<Blob> { const { doc, mode } = get(); const z = new JSZip(), list = usedAssets(doc); z.file('project.json', JSON.stringify({ v: 1, mode, doc, assets: list.map((a) => ({ id: a.id, name: a.name, kind: a.kind })) })); for (const a of list) z.file(`assets/${a.id}`, await assetBlob(a.id)); return z.generateAsync({ type: 'blob' }); }
async function readProject(f: File): Promise<{ doc: Doc; mode: Mode }> { const z = await JSZip.loadAsync(f); const j = JSON.parse((await z.file('project.json')?.async('string')) ?? 'null'); if (!j?.doc?.pages?.length) throw new Error('This is not a studio project.'); for (const a of j.assets) await revive(a.id, a.name, a.kind, await z.file(`assets/${a.id}`)!.async('blob')); return j; }

const db = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('jpxo-studio', 1); r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('assets'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = (t: IDBTransaction) => new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });
const ask = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
interface Saved { doc: Doc; mode: Mode; assets: { id: string; name: string; kind: string }[] }
export async function autosave() {
  const { doc, mode } = get(); const list = usedAssets(doc); const enc = await Promise.all(list.map(async (a) => [a.id, await assetBlob(a.id)] as const)); const d = await db();
  const t = d.transaction(['docs', 'assets'], 'readwrite'), docs = t.objectStore('docs'), as = t.objectStore('assets'); docs.put({ doc, mode, assets: list.map((a) => ({ id: a.id, name: a.name, kind: a.kind })) } satisfies Saved, mode); const have = new Set((await ask(as.getAllKeys())) as string[]); enc.forEach(([id, b]) => { if (!have.has(id)) as.put(b, id); });
  const keep = new Set(((await ask(docs.getAll())) as Saved[]).flatMap((s) => s.assets.map((a) => a.id))); have.forEach((id) => { if (!keep.has(id)) as.delete(id); }); await done(t); d.close(); for (const id of blobs.keys()) if (!keep.has(id)) blobs.delete(id); if (get().doc === doc) set({ saved: true });
}
export async function restore(mode: Mode): Promise<boolean> {
  try { const d = await db(); const s = (await ask(d.transaction('docs').objectStore('docs').get(mode))) as Saved | undefined; if (!s) { d.close(); return false; } for (const a of s.assets) { const b = (await ask(d.transaction('assets').objectStore('assets').get(a.id))) as Blob | undefined; if (!b) throw new Error('missing asset'); await revive(a.id, a.name, a.kind, b); } d.close(); open(s.doc, mode); return true; } catch (e) { console.warn('Could not restore the last document', e); return false; }
}
