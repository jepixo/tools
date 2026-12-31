/* The folders of the workspace and which file is in which. A file also gets a name that stays the same on every
   device, which is what the cloud knows it by. Kept in this browser; account/drive.ts carries it to the others. */
import { useSyncExternalStore } from 'react';
import { keyOf } from './keep';

export interface Folder { id: string; name: string }
export interface Info { id: string; folder?: string }

const KEY = 'jpxo_tree';
type Stored = { folders: Folder[]; of: Record<string, Info> };
const stored: Stored = (() => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? '') as Stored; return { folders: s.folders ?? [], of: s.of ?? {} }; } catch { return { folders: [], of: {} }; } })();
const known = new WeakMap<File, Info>();
/** `rev` counts changes to the folders. */
let state = { folders: stored.folders, files: [] as File[], rev: 0 };
const say = (to: Partial<typeof state>) => { state = { ...state, ...to }; subs.forEach((f) => f()); };
const subs = new Set<() => void>();
export const useTree = () => useSyncExternalStore((on) => { subs.add(on); return () => { subs.delete(on); }; }, () => state);
export const folders = () => state.folders;
export const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export function info(file: File): Info {
  let i = known.get(file);
  if (!i) { const k = keyOf(file); i = (k !== undefined && stored.of[k]) || { id: newId() }; known.set(file, i); }
  return i;
}
/** For a file whose place is known already: one that came from the cloud, or took the place of another. */
export const adopt = (file: File, i: Info) => { known.set(file, { ...i }); };

function write(list: Folder[] = state.folders) {
  const of: Stored['of'] = {}; for (const f of state.files) { const k = keyOf(f); if (k !== undefined) of[k] = info(f); }
  try { localStorage.setItem(KEY, JSON.stringify({ folders: list, of })); } catch { /* storage is blocked */ }
  Object.assign(stored, { folders: list, of });
}
const change = (list: Folder[] = state.folders) => { write(list); say({ folders: list, rev: state.rev + 1 }); };
/** Called with the files of the workspace each time they were stored. */
export const holds = (list: File[]) => {
  const same = list.length === state.files.length && list.every((f, i) => f === state.files[i]);
  state.files = list; write();
  // Saying so when nothing changed would draw the whole app again, under an open studio too.
  if (!same) say({});
};

/* The workspace itself lives in the app; a studio changes it through this. */
let desk: { add: (list: File[]) => void; remove: (list: File[]) => void } | undefined;
export const serve = (to: typeof desk) => { desk = to; };
export function add(list: File[], folder?: string) { for (const f of list) info(f).folder = folder; desk?.add(list); }
export const remove = (list: File[]) => desk?.remove(list);

export function move(list: File[], folder?: string) { for (const f of list) info(f).folder = folder; change(); }
export function addFolder(name: string, list: File[] = [], id = newId()): string { for (const f of list) info(f).folder = id; change([...state.folders, { id, name }]); return id; }
export const renameFolder = (id: string, name: string) => change(state.folders.map((f) => (f.id === id ? { ...f, name } : f)));
/** The folder goes; what was in it goes back to the top. */
export function dropFolder(id: string) { for (const f of state.files) if (info(f).folder === id) info(f).folder = undefined; change(state.folders.filter((f) => f.id !== id)); }
