import { T } from '../strings';
import { writePsd, type Layer } from 'ag-psd';
import JSZip from 'jszip';
import { encodeCanvas, FORMAT_META, decodeImageToCanvas, type OutputFormat } from '../../utils/imageCodecs';
import { baseName, triggerDownload } from '../../utils/format';
import { addCanvas, addPdf, assets } from '../assets';
import { assetsOf, make, setBox, styleReach, uid, walk, type Doc, type Mode, type Node, type Page } from '../model';
import { fancy } from '../fx';
import { paintedBox, rasterNodes, rasterPage } from '../render';
import { add, curPage, edit, fresh, get, newDoc, open, set, setPage } from '../store';
import { fontsOf, refit } from '../refit';
import { openPdf, writePdf } from './pdf';
import { plain, boardOf, withBoards, bounded, printable } from '../boards';
import { toast } from '../../ui/overlays';
import { notes, told } from './kit';
import { bake, needsBake } from './bake';
import { pageSvg, readSvg } from './svg';
import { isGridded, isWordy, type Gridded, type Wordy } from './wordy';

/** Every kind of file that opens, for the file picker. */
export const OPENS = '.pdf,.ai,.ait,.eps,.psd,.psb,.idml,.indd,.svg,.fig,.pen,.sketch,.xd,.ora,.kra,.xcf,.afdesign,.afphoto,.afpub,.af,.cdr,.bbc,.jpxo,.docx,.docm,.dotx,.rtf,.md,.markdown,.txt,.html,.htm,.xlsx,.xlsm,.xltx,.xltm,.xls,.xlsb,.ods,.csv,.tsv,.pptx,.pptm,.ppsx,.ppsm,.potx,.potm,.ppt,image/*,.tif,.tiff,.heic,.heif,.tga,.qoi,.avif';
/** Design files that other apps make. */
export const DESIGNS = /\.(fig|pen|sketch|xd|ait?|eps|idml|ind[dt]|psb|ora|kra|xcf|afdesign|afphoto|afpub|af|cdr|bbc)$/i;
/** Written documents. Each becomes a canvas of its own. */
export const WRITTEN = /\.(do[ct][xm]?|rtf|md|markdown|mdown|txt|text|html?|odt|xl[st][xm]?|xlsb|ods|csv|tsv|tab|p(pt|ps|ot)[xm]?)$/i;
const DECKS = /^p(pt|ps|ot)[xm]?$/;
const BOOKS = /^(xl[st][xm]?|xlsb|ods)$/;
async function ofBook(name: string, f: File): Promise<Doc> {
  const x = await import('./xlsx'), locked = (e: unknown) => /password|encrypt/i.test(String((e as Error)?.message));
  try { if (await zipped(f) && !/\.(ods|xlsb)$/i.test(f.name)) return await x.readXlsx(name, f); } catch (e) { if ((e as Error).message !== 'binary') throw e; }
  try { return await x.readBook(name, f); } catch (e) { throw locked(e) ? new Error('This workbook is locked with a password. Take the password off in the app it was made in and open it again.') : e; }
}
const ofWritten = async (f: File, ext: string, exact = false): Promise<Doc> => {
  const name = baseName(f.name); if (BOOKS.test(ext)) return ofBook(name, f); if (DECKS.test(ext)) { if (await zipped(f)) return (await import('./pptx')).readPptx(name, f); throw new Error('This is a presentation of the old PowerPoint, from before 2007, or it is locked with a password. Save it as .pptx without a password and open that.'); } if (/^do[ct][xm]?$/.test(ext) && (await zipped(f))) return (await import('./docx')).readDocx(name, f); const head = new Uint8Array(await f.slice(0, 8).arrayBuffer()); if (head[0] === 0xd0 && head[1] === 0xcf) throw new Error('This is a file of the old Word, from before 2007. Save it as .docx there or in another writing app and open that.'); if (ext === 'odt') throw new Error('OpenDocument text cannot be read yet. Save it as .docx and open that.');
  const b = new Uint8Array(await f.arrayBuffer()), t = b[0] === 0xff && b[1] === 0xfe ? new TextDecoder('utf-16le').decode(b) : b[0] === 0xfe && b[1] === 0xff ? new TextDecoder('utf-16be').decode(b) : (() => { try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); } })();
  if (/^(csv|tsv|tab)$/.test(ext)) return (await import('./xlsx')).readCsv(name, t, ext !== 'csv', exact); if (ext === 'rtf' || t.startsWith('{\\rtf')) return (await import('./rtf')).readRtf(name, t.startsWith('{\\rtf') ? new TextDecoder('windows-1252').decode(b) : t); if (/^(md|markdown|mdown)$/.test(ext)) return (await import('./md')).readMd(name, t); const h = await import('./html'); return /^html?$/.test(ext) || (/^do[ct]$/.test(ext) && /<html/i.test(t)) ? h.readHtml(name, t) : h.readTxt(name, t);
};
const ofDesign = async (f: File, ext: string): Promise<Doc | null> => {
  if (/^(fig|pen|sketch)$/.test(ext)) return (await import('./design')).readDesign(f); if (ext === 'bbc') return (await import('./design')).readBbc(await f.text()); if (/^ps[db]$/.test(ext)) return (await import('./psd')).readPsdFile(f); if (/^(ait?|eps)$/.test(ext)) return (await import('./ai')).readAi(f); if (ext === 'idml') return (await import('./idml')).readIdml(f);
  const o = await import('./others'); if (ext === 'xd') return o.readXd(f); if (/^(ora|kra)$/.test(ext)) return o.readOra(f); if (/^(ind[dt]|xcf|afdesign|afphoto|afpub|af|cdr)$/.test(ext)) return o.readClosed(f, ext); return null;
};
const zipped = async (f: Blob) => { const b = new Uint8Array(await f.slice(0, 2).arrayBuffer()); return b[0] === 0x50 && b[1] === 0x4b; };
export const pristine = () => { const { doc, past } = get(); return !past && doc.pages.filter((p) => !p.loose).length === 1 && doc.pages.every((p) => !p.nodes.length && !p.src); };
/** Why a file would not open, in words for people. */
const reason = (e: unknown) => { const why = e instanceof Error ? e.message : T.unreadable; return /central directory|signature|invalid zip|invalid JSON|not valid JSON|out of bounds|Offset is outside/i.test(why) ? 'This file is damaged, or it is not the kind its name says.' : why; };
/** Any document, sheet, deck, design, PDF or SVG as pages, for a tool that has no studio around it. `told` is what could not be kept. With `exact` a CSV keeps its numbers as they are written: 12.50 stays 12.50. */
export async function readDoc(f: File, askPassword: (retry: boolean) => Promise<string | null> = async () => null, exact = false): Promise<{ doc: Doc; told: string }> {
  const n = f.name.toLowerCase(), ext = n.split('.').pop() ?? '', svg = async () => { const s = readSvg(await f.text()); if (!s.nodes.length) throw new Error(T.unreadable); return newDoc(baseName(f.name), [make.page(s.w, s.h, 'Artboard', { margin: 0, bg: null, nodes: s.nodes })]); };
  try {
    notes.clear(); const got = n.endsWith('.pdf') || f.type === 'application/pdf' ? newDoc(baseName(f.name), await openPdf(f, askPassword)) : WRITTEN.test(n) ? await ofWritten(f, ext, exact) : n.endsWith('.svg') || f.type === 'image/svg+xml' ? await svg() : await ofDesign(f, ext);
    if (!got) throw new Error(T.unreadable); await fontsOf(got, 6000); return { doc: refit(got), told: told() };
  } catch (e) { console.warn(e); throw new Error(reason(e)); }
}
/** Opens or places files. A blank document is replaced; otherwise PDFs append pages and images land on the current page. */
export async function openFiles(files: File[], askPassword: (retry: boolean) => Promise<string | null>, at?: { x: number; y: number }) {
  const bad: string[] = [];
  for (const f of files) {
    const now = get(), blank = pristine(), n = f.name.toLowerCase(), ext = n.split('.').pop() ?? '', wide = !!now.doc.boards;
    const put = (given: Doc, mode: Mode) => {
      if (given.boards?.some((b) => b.kind)) { if (pristine()) return open(given, wide ? now.mode : mode); edit((o) => { const w = withBoards(o, now.mode); return { ...w, boards: [...w.boards!, ...given.boards!], pages: [...w.pages, ...given.pages], fields: [...w.fields, ...given.fields.filter((x) => !w.fields.some((y) => y.name === x.name))] }; }, '', { page: given.pages[0].id, sel: [] }); return; }
      if (pristine()) return open(wide ? withBoards(given) : plain(given), wide ? now.mode : mode); const d = wide ? (given.boards ? given : { ...given, pages: given.pages.map((p) => ({ ...p, board: boardOf(get().doc, get().page)?.id })) }) : plain(given), first = d.pages.find((p) => !p.loose) ?? d.pages[0];
      edit((o) => ({ ...o, boards: o.boards && [...o.boards, ...(d.boards ?? [])], pages: [...o.pages, ...d.pages], fields: [...o.fields, ...d.fields.filter((x) => !o.fields.some((y) => y.name === x.name))] }), '', { page: first.id, sel: [] });
    };
    try {
      if (n.endsWith('.pdf') || f.type === 'application/pdf') put({ ...newDoc(baseName(f.name), await openPdf(f, askPassword)) }, 'pdf');
      else if (n.endsWith('.jpxo') && !(await zipped(f))) { const { designsIn } = await import('../../tools/media/jpxo'), { docs, pictures } = await designsIn(f); if (!docs.length && !pictures.length) throw new Error('This is a video or sound project without designs or pictures. Open it in its own studio.'); docs.forEach((d) => put(d, 'image')); if (pictures.length) await openFiles(pictures, askPassword, at); }
      else if (n.endsWith('.jpxo')) { const p = await readProject(f); open(wide ? p.doc : plain(p.doc), wide ? now.mode : p.mode); }
      else if (WRITTEN.test(n)) { notes.clear(); const got = await ofWritten(f, ext); await fontsOf(got, 6000); put(refit(got), 'pdf'); const t = told(); if (t) toast(t, 'info', 9000); }
      else if (DESIGNS.test(n) || ext === 'psd') { notes.clear(); const got = await ofDesign(f, ext); if (got) await fontsOf(got, 6000); const d = got && refit(got); if (d) put(d, /^(ps[db]|ora|kra|xcf)$/.test(ext) ? 'image' : /^(idml|ind[dt]|bbc)$/.test(ext) ? 'pdf' : 'vector'); const t = told(); if (t) toast(t, 'info', 9000); }
      else if ((n.endsWith('.svg') || f.type === 'image/svg+xml') && (wide || now.mode !== 'image')) { const s = readSvg(await f.text()); if (s.nodes.length && !s.lossy) { if (blank) open(wide ? withBoards(newDoc(baseName(f.name), [make.page(s.w, s.h, 'Artboard', { margin: 0, nodes: s.nodes })])) : newDoc(baseName(f.name), [make.page(s.w, s.h, 'Artboard', { nodes: s.nodes })]), now.mode); else { const g = make.group(s.nodes, baseName(f.name)); add([wide ? placed(g, at) : g]); } } else await placeImage(f, blank, at); }
      else await placeImage(f, blank, at);
    } catch (e) { console.error(e); bad.push(`${f.name}: ${reason(e)}`); }
  }
  if (bad.length) throw new Error(bad.join(' '));
}
/** Sets something down where it was dropped, no larger than the page. */
function placed(g: Node, at?: { x: number; y: number }): Node { const p = curPage(), k = p.loose ? 1 : Math.min(1, (p.w * 0.9) / g.w, (p.h * 0.9) / g.h), c = at ?? (p.loose ? { x: g.x + g.w / 2, y: g.y + g.h / 2 } : { x: p.w / 2, y: p.h / 2 }); return setBox(g, { x: c.x - (g.w * k) / 2, y: c.y - (g.h * k) / 2, w: g.w * k, h: g.h * k }); }
async function placeImage(f: File, blank: boolean, at?: { x: number; y: number }) {
  if (get().mode === 'image') { const { openMoving, movingDoc } = await import('./moving'), m = await openMoving(f); if (m) { if (blank) return open(movingDoc(m), 'image'); const p = curPage(); if (!p.loose) { const k = Math.min(1, (p.w * 0.8) / m.w, (p.h * 0.8) / m.h), to = { x: (at?.x ?? p.w / 2) - (m.w * k) / 2, y: (at?.y ?? p.h / 2) - (m.h * k) / 2, w: m.w * k, h: m.h * k }; edit((d) => setPage(d, p.id, (q) => ({ ...q, time: q.time ?? m.time, nodes: [...q.nodes, { ...(setBox(m.group, to) as typeof m.group), reel: { hold: Math.max(1, Math.round((q.time?.fps ?? m.time.fps) / m.time.fps)), way: 'loop' } }] })), '', { sel: [m.group.id] }); return; } } }
  const c = await decodeImageToCanvas(f), a = addCanvas(c, baseName(f.name)); if (blank && get().mode === 'image') return open(newDoc(a.name, [make.page(c.width, c.height, T.canvasName, { bg: null, margin: 0, nodes: [make.image({ x: 0, y: 0, w: c.width, h: c.height }, a.id, { name: a.name })] })]), 'image');
  fresh.add(a.id); const p = curPage(), k = Math.min(1, (p.w * 0.8) / c.width, (p.h * 0.8) / c.height), w = c.width * k, h = c.height * k; add([make.image({ x: (at?.x ?? p.w / 2) - w / 2, y: (at?.y ?? p.h / 2) - h / 2, w, h }, a.id, { name: a.name })]); fresh.delete(a.id);
}

/* ---------- export ---------- */
export type Format = OutputFormat | 'jpxo' | Wordy | Gridded;
export interface ExportOpts { format: Format; scale: number; quality: number; scope: 'all' | 'page' | 'selection'; flatten: boolean; transparent: boolean }
async function psd(p0: Page, d: Doc, scale: number): Promise<Blob> {
  const { page: p, done } = await bake(p0, d.fields, scale, true); try { return await layered(p, d, scale); } finally { done(); }
}
async function layered(p: Page, d: Doc, scale: number): Promise<Blob> {
  const comp = await rasterPage(p, d.fields, scale); const layer = (n: Node): Layer => { const o = { name: n.name, opacity: n.opacity, hidden: !!n.hidden, clipping: !!n.clip, blendMode: n.blend.replace('-', ' ') as Layer['blendMode'] }; if (n.type === 'group' && !fancy(n)) return { ...o, opened: n.open, children: n.kids.map(layer) }; const r = rasterNodes([{ ...n, opacity: 1, blend: 'normal', hidden: false, clip: false } as Node], d.fields, scale, (n.shadow?.blur ?? 0) * 1.5 + n.strokeW + 1 + (fancy(n) && n.type !== 'image' ? 0.15 * Math.max(n.w, n.h) : 0) + styleReach(n.styles)); return { ...o, left: Math.round(r.x * scale), top: Math.round(r.y * scale), canvas: r.canvas }; };
  const under = await rasterPage({ ...p, nodes: [] }, d.fields, scale); return new Blob([writePsd({ width: comp.width, height: comp.height, canvas: comp, children: [...(p.bg || p.src ? [{ name: T.background, canvas: under } as Layer] : []), ...p.nodes.map(layer)] })], { type: 'image/vnd.adobe.photoshop' });
}
/** Saves the file. What comes back is something to tell about it. */
export async function exportDoc(o: ExportOpts): Promise<string | void> {
  const { doc: d, sel } = get(); const name = d.name.trim() || T.untitled; const cur = curPage();
  if (o.format === 'jpxo') return triggerDownload(await writeProject(), `${name}.jpxo`); await fontsOf(d); const how = o.format;
  if (isWordy(how)) return (await import('./writes')).saveWords(d, how, cur.id, o.scope, sel);
  if (isGridded(how)) { const lost = await (await import('./sheets')).saveSheets(d, how, cur.id, o.scope === 'all'); return lost ? `Saved. ${lost === 1 ? 'One formula uses' : `${lost} formulas use`} something Excel does not have, so ${lost === 1 ? 'its value was' : 'their values were'} saved instead` : undefined; }
  const { blob, file } = await docFile(d, { ...o, format: how }, cur, sel); triggerDownload(blob, file);
}
/** The document as a PDF, a picture or a zip of pictures. `halt` is asked between the pages. */
export async function docFile(d: Doc, o: Omit<ExportOpts, 'format'> & { format: OutputFormat }, cur: Page, sel: string[] = [], halt: (done: number, of: number) => boolean = () => false): Promise<{ blob: Blob; file: string }> {
  const name = d.name.trim() || T.untitled; let pages = o.scope === 'all' ? printable(d) : [bounded(cur)]; if (pages.some((p) => !p.skip)) pages = pages.filter((p) => !p.skip);
  if (o.scope === 'selection' && sel.length) { const ns: Node[] = []; walk(cur.nodes, (n) => { if (sel.includes(n.id)) ns.push(n); }); const r = paintedBox(ns, d.fields); pages = [{ ...cur, id: uid('p'), src: undefined, bg: null, w: r.w, h: r.h, nodes: [{ ...make.group(ns), kids: ns.map((n) => mv(n, -r.x, -r.y)) }] }]; }
  if (o.format === 'pdf') { const undo: (() => void)[] = [], base = pages, ready = await Promise.all(base.map(async (p) => { if (!needsBake(p)) return p; const r = await bake(p, d.fields, 2); undo.push(r.done); return r.page; })); const b = await writePdf({ ...d, pages: ready }, { flatten: o.flatten, pages: pages.map((p) => p.id) }); undo.forEach((f) => f()); return { blob: new Blob([b.slice().buffer as ArrayBuffer], { type: 'application/pdf' }), file: `${name}.pdf` }; }
  const one = async (p: Page): Promise<Blob> => {
    if (o.format === 'svg' && needsBake(p)) { const r = await bake(o.transparent ? { ...p, bg: null } : p, d.fields, 2); try { return await file(r.page); } finally { r.done(); } } return file(p);
  };
  const file = async (p: Page): Promise<Blob> => {
    if (o.format === 'svg') { const src = p.src ? (await rasterPage({ ...p, nodes: [] }, d.fields, 2)).toDataURL('image/jpeg', 0.92) : undefined; return new Blob([pageSvg(o.transparent ? { ...p, bg: null } : p, d.fields, src)], { type: 'image/svg+xml' }); }
    if (o.format === 'psd') return psd(p, d, o.scale);
    if (Math.max(p.w, p.h) * o.scale > 16000) throw new Error(T.tooLarge); return encodeCanvas(await rasterPage(p, d.fields, o.scale, o.transparent), o.format as OutputFormat, o.quality);
  };
  const ext = FORMAT_META[o.format].ext; if (pages.length === 1) return { blob: await one(pages[0]), file: `${name}.${ext}` };
  const zip = new JSZip(); for (let i = 0; i < pages.length; i++) { if (halt(i, pages.length)) throw new DOMException('Stopped', 'AbortError'); zip.file(`${name}-${String(i + 1).padStart(2, '0')}.${ext}`, await one(pages[i])); } return { blob: await zip.generateAsync({ type: 'blob' }), file: `${name}.zip` };
}
const mv = (n: Node, dx: number, dy: number): Node => (n.type === 'group' ? { ...n, x: n.x + dx, y: n.y + dy, kids: n.kids.map((k) => mv(k, dx, dy)) } : { ...n, x: n.x + dx, y: n.y + dy });

/* ---------- project files and autosave ---------- */
const usedAssets = (d: Doc) => { const s = new Set<string>(); d.pages.forEach((p) => { if (p.src) s.add(p.src.asset); walk(p.nodes, (n) => assetsOf(n).forEach((id) => s.add(id))); }); return [...s].map((id) => assets.get(id)).filter((a) => !!a); };
const blobs = new Map<string, Blob>();
async function assetBlob(id: string): Promise<Blob> { const a = assets.get(id)!; let b = blobs.get(id); if (!b) { b = a.bytes ? new Blob([a.bytes.slice().buffer as ArrayBuffer]) : await new Promise<Blob>((ok, no) => a.canvas!.toBlob((x) => (x ? ok(x) : no(new Error(T.encodeFail))), 'image/png')); blobs.set(id, b); } return b; }
async function revive(id: string, name: string, kind: string, b: Blob) { if (assets.has(id)) return; if (kind === 'pdf') await addPdf(new Uint8Array(await b.arrayBuffer()), name, id); else { const bmp = await createImageBitmap(b); const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; c.getContext('2d', { willReadFrequently: true })!.drawImage(bmp, 0, 0); addCanvas(c, name, id); blobs.set(id, b); } }
/** Tables and masks of effects are lists of numbers that JSON would turn into objects. */
const text64 = (a: Uint8Array) => { let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
const pack = (_: string, v: unknown) => (v instanceof Float32Array || v instanceof Uint8Array ? { $: v instanceof Uint8Array ? 'u8' : 'f32', d: text64(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)) } : v);
const unpack = (_: string, v: unknown) => { const x = v as { $?: string; d?: string } | null; if (!x || typeof x !== 'object' || typeof x.d !== 'string' || (x.$ !== 'u8' && x.$ !== 'f32')) return v; const b = Uint8Array.from(atob(x.d), (c) => c.charCodeAt(0)); return x.$ === 'u8' ? b : new Float32Array(b.buffer); };
/** A document and all it uses as one file. */
export async function packDoc(doc: Doc, mode: Mode = 'image'): Promise<Blob> { const z = new JSZip(), list = usedAssets(doc); z.file('project.json', JSON.stringify({ v: 1, mode, doc, assets: list.map((a) => ({ id: a.id, name: a.name, kind: a.kind })) }, pack)); for (const a of list) z.file(`assets/${a.id}`, await assetBlob(a.id)); return z.generateAsync({ type: 'blob' }); }
const writeProject = () => packDoc(get().doc, get().mode);
/** Which studio a design project was made in. Null for a zip that is no project. */
export async function modeOf(f: Blob): Promise<Mode | null> { const j = JSON.parse((await (await JSZip.loadAsync(f)).file('project.json')?.async('string')) ?? 'null'); return j?.doc?.pages?.length ? (['pdf', 'vector'].includes(j.mode) ? j.mode : 'image') : null; }
export async function readProject(f: File): Promise<{ doc: Doc; mode: Mode }> { const z = await JSZip.loadAsync(f); const j = JSON.parse((await z.file('project.json')?.async('string')) ?? 'null', unpack); if (!j?.doc?.pages?.length) throw new Error(T.notProject); for (const a of j.assets) await revive(a.id, a.name, a.kind, await z.file(`assets/${a.id}`)!.async('blob')); return j; }

const db = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('jpxo-studio', 1); r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('assets'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = (t: IDBTransaction) => new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });
const ask = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
interface Saved { doc: Doc; mode: Mode; assets: { id: string; name: string; kind: string }[] }
/** Each studio keeps its last file in a place of its own, so that none writes over another's. */
export async function autosave(slot: string = get().mode) {
  const { doc, mode } = get(); const list = usedAssets(doc); const enc = await Promise.all(list.map(async (a) => [a.id, await assetBlob(a.id)] as const)); const d = await db();
  const t = d.transaction(['docs', 'assets'], 'readwrite'), docs = t.objectStore('docs'), as = t.objectStore('assets'); docs.put({ doc, mode, assets: list.map((a) => ({ id: a.id, name: a.name, kind: a.kind })) } satisfies Saved, slot); const have = new Set((await ask(as.getAllKeys())) as string[]); enc.forEach(([id, b]) => { if (!have.has(id)) as.put(b, id); });
  const keep = new Set(((await ask(docs.getAll())) as Saved[]).flatMap((s) => s.assets.map((a) => a.id))); have.forEach((id) => { if (!keep.has(id)) as.delete(id); }); await done(t); d.close(); for (const id of blobs.keys()) if (!keep.has(id)) blobs.delete(id); if (get().doc === doc) set({ saved: true });
}
export async function restore(mode: Mode, slot: string = mode): Promise<boolean> {
  try { const d = await db(); const s = (await ask(d.transaction('docs').objectStore('docs').get(slot))) as Saved | undefined; if (!s) { d.close(); return false; } for (const a of s.assets) { const b = (await ask(d.transaction('assets').objectStore('assets').get(a.id))) as Blob | undefined; if (!b) throw new Error('missing asset'); await revive(a.id, a.name, a.kind, b); } d.close(); open(s.doc, mode); return true; } catch (e) { console.warn('Could not restore the last document', e); return false; }
}
