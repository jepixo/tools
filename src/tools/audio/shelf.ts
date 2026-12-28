import { useSyncExternalStore } from 'react';
import { uid } from '../media/small';

/* Your own sounds: files, folders and zips you brought, kept in this browser so that they are there in every project. Nothing is sent anywhere. */

export interface Kept { id: string; name: string; /** Where it was: folders, one in another, by slashes. */ folder: string; size: number; at: number }
const heard = new Set<() => void>(); let list: Kept[] = [], opened: Promise<IDBDatabase> | null = null, read = false;
const SOUND = /\.(mp3|wav|ogg|oga|flac|aac|m4a|opus|webm|wma|aiff?|aifc)$/i;
const base = () => (opened ??= new Promise((ok, no) => { const r = indexedDB.open('jpxo_audio_shelf', 1); r.onupgradeneeded = () => { r.result.createObjectStore('list', { keyPath: 'id' }); r.result.createObjectStore('files'); }; r.onsuccess = () => ok(r.result); r.onerror = () => { opened = null; no(r.error); }; }));
const done = (t: IDBTransaction) => new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); });
const tell = (l: Kept[]) => { list = l; heard.forEach((f) => f()); };
const load = async () => { if (read) return; read = true; try { const db = await base(), r = db.transaction('list').objectStore('list').getAll(); r.onsuccess = () => tell(r.result as Kept[]); } catch { /* A private window keeps nothing. */ } };
export const useShelf = () => useSyncExternalStore((f) => { heard.add(f); void load(); return () => { heard.delete(f); }; }, () => list);
const type = (n: string) => ({ mp3: 'audio/mpeg', wav: 'audio/wav', flac: 'audio/flac', m4a: 'audio/mp4', aac: 'audio/aac' })[n.split('.').at(-1)!.toLowerCase()] ?? 'audio/ogg';

/** Everything in some files: folders keep their shape and zips are opened. */
async function unpacked(files: { file: File; path: string }[]): Promise<{ path: string; file: Blob }[]> {
  const out: { path: string; file: Blob }[] = []; for (const { file, path } of files) { if (/\.zip$/i.test(file.name)) { const { default: Zip } = await import('jszip'), z = await Zip.loadAsync(file), top = file.name.replace(/\.zip$/i, ''); for (const e of Object.values(z.files)) if (!e.dir && SOUND.test(e.name) && !/(^|\/)(__MACOSX|\.)/.test(e.name)) out.push({ path: `${top}/${e.name}`, file: new Blob([await e.async('blob')], { type: type(e.name) }) }); } else if (SOUND.test(file.name)) out.push({ path, file }); } return out;
}
/** Brings sounds in. Answers how many there were and how many of them were kept. */
export async function bring(files: { file: File; path: string }[]): Promise<{ found: number; kept: number }> {
  const l = await unpacked(files); if (!l.length) return { found: 0, kept: 0 }; void navigator.storage?.persist?.(); const db = await base(), known = new Set(list.map((x) => `${x.folder}/${x.name}/${x.size}`)), fresh: Kept[] = [];
  for (const { path, file } of l) { const at = path.lastIndexOf('/'), k: Kept = { id: uid() + uid(), name: path.slice(at + 1).replace(/\.[^.]+$/, ''), folder: at < 0 ? '' : path.slice(0, at), size: file.size, at: Date.now() }; if (known.has(`${k.folder}/${k.name}/${k.size}`)) continue; try { const t = db.transaction(['list', 'files'], 'readwrite'); t.objectStore('list').put(k); t.objectStore('files').put(file, k.id); await done(t); fresh.push(k); } catch (e) { console.warn(e); break; } }
  tell([...list, ...fresh].sort((a, b) => a.folder.localeCompare(b.folder) || a.name.localeCompare(b.name))); return { found: l.length, kept: fresh.length };
}
export async function fileOf(k: Kept): Promise<File> { const db = await base(), r = db.transaction('files').objectStore('files').get(k.id); const b = await new Promise<Blob>((ok, no) => { r.onsuccess = () => (r.result ? ok(r.result as Blob) : no(new Error('it is no longer there'))); r.onerror = () => no(r.error); }); return new File([b], `${k.name}.${b.type.split('/')[1] ?? 'wav'}`, { type: b.type }); }
export async function away(ids: string[]) { const db = await base(), t = db.transaction(['list', 'files'], 'readwrite'); for (const id of ids) { t.objectStore('list').delete(id); t.objectStore('files').delete(id); } await done(t); const gone = new Set(ids); tell(list.filter((x) => !gone.has(x.id))); }

/** Files out of a drop, with the folders they lie in. */
export async function dropped(d: DataTransfer): Promise<{ file: File; path: string }[]> {
  const roots = [...d.items].map((i) => i.webkitGetAsEntry?.()).filter((e): e is FileSystemEntry => !!e), files = [...d.files]; if (!roots.some((e) => e.isDirectory)) return files.map((file) => ({ file, path: file.name })); const out: { file: File; path: string }[] = [];
  const go = async (e: FileSystemEntry, path: string): Promise<void> => { if (e.isFile) { out.push({ path: path + e.name, file: await new Promise<File>((ok, no) => (e as FileSystemFileEntry).file(ok, no)) }); return; } const r = (e as FileSystemDirectoryEntry).createReader(); for (;;) { const l = await new Promise<FileSystemEntry[]>((ok, no) => r.readEntries(ok, no)); if (!l.length) break; for (const x of l) await go(x, `${path}${e.name}/`); } };
  for (const e of roots) await go(e, ''); return out;
}
export const picked = (l: FileList) => [...l].map((file) => ({ file, path: file.webkitRelativePath || file.name }));
