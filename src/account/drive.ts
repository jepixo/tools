/* "Your files", the same on every device. What is added, renamed, moved or removed goes to the cloud by itself, and
   what changed elsewhere comes back. Both sides are compared with what they last agreed on, so nothing is lost when
   both changed. The list is stored like a project of the kind `workspace`, which also keeps its files on the server. */
import { useEffect, useRef, useSyncExternalStore } from 'react';
import * as tree from '../app/tree';
import { useAccount } from './account';
import { CloudError, download, request, sendFile } from './cloud';

interface Entry { id: string; name: string; type: string; modified: number; folder?: string }
interface Index { folders: tree.Folder[]; files: Entry[] }
/** `index` is what both sides last agreed on; `cloud` is every file of this account that is in this browser. */
interface Agreed { uid: string; version: number; index: Index; cloud: string[]; folders: string[] }
const KEY = 'jpxo_drive', ID = 'workspace', NONE: Index = { folders: [], files: [] };
const agreed = (): Agreed | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Agreed | null; } catch { return null; } };
const agree = (a: Agreed | null) => { try { if (a) localStorage.setItem(KEY, JSON.stringify(a)); else localStorage.removeItem(KEY); } catch { /* storage is blocked */ } };

export type DriveState = { is: 'off' | 'synced' | 'syncing' | 'plan' | 'full' | 'offline'; done?: number; of?: number };
let state: DriveState = { is: 'off' };
const subs = new Set<() => void>();
const set = (to: DriveState) => { state = to; subs.forEach((f) => f()); };
export const useDriveState = () => useSyncExternalStore((on) => { subs.add(on); return () => { subs.delete(on); }; }, () => state);

/** What each side did since they last agreed. Removing wins; of two new names or places, the one made here. */
function merge<T extends { id: string }>(base: T[], mine: T[], theirs: T[], fields: (keyof T)[]): T[] {
  const by = (l: T[]) => new Map(l.map((x) => [x.id, x])), b = by(base), m = by(mine), t = by(theirs);
  return [...new Set([...t.keys(), ...m.keys()])].sort().flatMap((id) => {
    const was = b.get(id), here = m.get(id), there = t.get(id);
    if (was && (!here || !there)) return [];
    if (!here || !there) return [(here ?? there)!];
    const out = { ...there };
    for (const f of fields) if (!was || here[f] !== was[f]) out[f] = here[f];
    return [out];
  });
}

export interface Shelf { files: File[]; add: (list: File[]) => void; remove: (list: File[]) => void; replace: (from: File, to: File) => void }
const entryOf = (f: File): Entry => { const i = tree.info(f); return { id: i.id, name: f.name, type: f.type, modified: f.lastModified, ...(i.folder && { folder: i.folder }) }; };

async function sync(uid: string, shelf: () => Shelf): Promise<void> {
  const list = await request<{ id: string; kind: string; version: number }[]>('projects');
  const version = list.find((p) => p.id === ID)?.version ?? 0;
  let last = agreed(); if (last?.uid !== uid) last = null;
  // The same file twice, as two open tabs can leave it, is kept once.
  const have = new Map<string, File>(), twice: File[] = [];
  for (const f of shelf().files) { const { id } = tree.info(f); if (have.has(id)) twice.push(f); else have.set(id, f); }
  if (twice.length) shelf().remove(twice);
  const mine: Index = { folders: tree.folders().map((f) => ({ ...f })), files: [...have.values()].filter((f) => f.size > 0).map(entryOf) };
  // A cloud with nothing in it at all was emptied, not edited: what is here goes back up rather than being removed.
  const base = version ? last?.index ?? NONE : NONE;
  const unchanged = last && version === last.version && JSON.stringify({ folders: merge(base.folders, mine.folders, base.folders, ['name']), files: merge(base.files, mine.files, base.files, ['name', 'folder']) }) === JSON.stringify(base);
  if (unchanged) { set({ is: 'synced' }); return; }
  const theirs: Index = version === 0 ? NONE : last && version === last.version ? last.index : (JSON.parse(await (await download(`projects/${ID}`)).text()) as Index);
  const next: Index = { folders: merge(base.folders, mine.folders, theirs.folders, ['name']), files: merge(base.files, mine.files, theirs.files, ['name', 'folder']) };

  // Folders first, so that files have somewhere to go. Only what differs from what was read above is touched.
  for (const f of next.folders) { const old = mine.folders.find((x) => x.id === f.id); if (!old) tree.addFolder(f.name, [], f.id); else if (old.name !== f.name) tree.renameFolder(f.id, f.name); }
  for (const f of mine.folders) if (!next.folders.some((x) => x.id === f.id)) tree.dropFolder(f.id);
  const kept = new Map(next.files.map((e) => [e.id, e])), gone: File[] = [];
  for (const e of mine.files) {
    const file = have.get(e.id)!, to = kept.get(e.id);
    if (!to) { gone.push(file); continue; }
    if (to.folder !== e.folder) tree.move([file], to.folder);
    if (to.name !== e.name) { const renamed = new File([file], to.name, { type: file.type, lastModified: file.lastModified }); tree.adopt(renamed, tree.info(file)); shelf().replace(file, renamed); }
  }
  if (gone.length) shelf().remove(gone);

  const cloud = new Set(last?.cloud ?? []), wanted = next.files.filter((e) => !have.has(e.id)), failed = new Set<string>();
  for (const [n, e] of wanted.entries()) {
    set({ is: 'syncing', done: n, of: wanted.length });
    try {
      const file = new File([await (await download(`files/${e.id}`)).blob()], e.name, { type: e.type, lastModified: e.modified });
      tree.adopt(file, { id: e.id, folder: e.folder }); shelf().add([file]); cloud.add(e.id);
    } catch (err) { console.warn('Could not fetch', e.name, err); failed.add(e.id); }
  }

  // Up: the files the server does not have, then the list.
  const onServer = new Set((await request<{ id: string }[]>('files')).map((f) => f.id)), unsent = new Set<string>();
  let trouble: DriveState['is'] | undefined;
  const up = next.files.filter((e) => !onServer.has(e.id) && have.has(e.id));
  for (const [n, e] of up.entries()) {
    set({ is: 'syncing', done: n, of: up.length });
    try { await sendFile(e.id, have.get(e.id)!); onServer.add(e.id); }
    catch (err) { if (!(err instanceof CloudError) || err.code === 'network' || err.code === 'sign-in') throw err; trouble = err.code === 'plan' ? 'plan' : 'full'; unsent.add(e.id); }
  }
  const sent: Index = { folders: next.folders, files: next.files.filter((e) => onServer.has(e.id)) };
  let now = version;
  if (JSON.stringify(sent) !== JSON.stringify(theirs)) {
    const form = new FormData();
    form.set('meta', JSON.stringify({ kind: ID, name: 'Workspace', base: version, files: sent.files.map((e) => e.id) }));
    form.set('data', new Blob([JSON.stringify(sent)]));
    now = (await request<{ version: number }>(`projects/${ID}`, { method: 'PUT', body: form })).version;
  }
  for (const e of sent.files) cloud.add(e.id);
  agree({ uid, version: now, index: { folders: sent.folders, files: sent.files.filter((e) => !failed.has(e.id)) }, cloud: [...cloud], folders: sent.folders.map((f) => f.id) });
  set({ is: trouble ?? (failed.size ? 'offline' : 'synced') });
}

/** Signing out takes that account's files off this browser; they are in the cloud. What never got there stays. */
function leave(shelf: Shelf) {
  const last = agreed(); if (!last) return;
  const theirs = new Set(last.cloud);
  shelf.remove(shelf.files.filter((f) => theirs.has(tree.info(f).id)));
  for (const id of last.folders) if (!shelf.files.some((f) => tree.info(f).folder === id && !theirs.has(tree.info(f).id))) tree.dropFolder(id);
  agree(null);
}

/** Runs for as long as the app is open. Nothing is sent or asked for while nobody is signed in. */
export function useDrive(shelf: Shelf) {
  const { who, fire } = useAccount(), { rev } = tree.useTree();
  const live = useRef(shelf); live.current = shelf;
  const running = useRef(false), again = useRef(false), uid = who?.uid;
  const run = useRef<() => void>(() => undefined);
  run.current = () => {
    if (!uid) return;
    if (running.current) { again.current = true; return; }
    running.current = true;
    void (async () => {
      try {
        const one = () => sync(uid, () => live.current);
        if (navigator.locks) await navigator.locks.request('jpxo-drive', one); else await one();
      } catch (e) {
        console.warn('Sync', e);
        // Somebody else saved in between: read theirs and merge again.
        if (e instanceof CloudError && e.status === 409) again.current = true;
        else set({ is: e instanceof CloudError && e.code === 'plan' ? 'plan' : e instanceof CloudError && e.code === 'full' ? 'full' : 'offline' });
      }
      // What a round just changed here is on screen only after the next render.
      setTimeout(() => { running.current = false; if (again.current) { again.current = false; run.current(); } }, 300);
    })();
  };
  useEffect(() => {
    if (!fire) return;
    const last = agreed();
    if (last && last.uid !== uid) leave(live.current);
    if (!uid) set({ is: 'off' });
  }, [fire, uid]);
  useEffect(() => { const t = setTimeout(() => run.current(), 600); return () => clearTimeout(t); }, [uid, shelf.files, rev]);
  useEffect(() => {
    const look = () => { if (!document.hidden) run.current(); };
    const every = setInterval(look, 20_000);
    window.addEventListener('focus', look); window.addEventListener('online', look); document.addEventListener('visibilitychange', look);
    return () => { clearInterval(every); window.removeEventListener('focus', look); window.removeEventListener('online', look); document.removeEventListener('visibilitychange', look); };
  }, []);
}
