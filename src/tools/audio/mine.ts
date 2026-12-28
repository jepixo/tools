import { useSyncExternalStore } from 'react';
import type { Device } from './devices';
import type { Ready } from './studio';
import { uid } from '../media/small';

/** Sounds that were kept, in this browser. One with recordings in it stays with its project, because recordings are too big for this. */
export interface Mine { id: string; ready: Ready; cat?: string }
const KEY = 'jpxo_audio_mine', heard = new Set<() => void>(); let list: Mine[] | null = null;
const all = (): Mine[] => { if (!list) { try { const l = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Mine[]; list = Array.isArray(l) ? l.filter((m) => m?.ready?.kind) : []; } catch { list = []; } } return list; };
const put = (l: Mine[]) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { return false; } list = l; heard.forEach((f) => f()); return true; };
export const useMine = () => useSyncExternalStore((f) => { heard.add(f); return () => { heard.delete(f); }; }, all);
/** Keeps a sound under its own name. Answers with what went wrong, if anything did. */
export function keepMine(d: Device, cat?: string): string | null { if (d.own?.zones?.length) return 'A sound with recordings in it is kept with its project'; const was = all(), base = d.own?.from ?? 'My sound', taken = new Set(was.map((m) => m.ready.name)); let name = `${base}, mine`; for (let i = 2; taken.has(name); i++) name = `${base}, mine ${i}`; return put([{ id: uid(), cat, ready: { kind: d.kind, name, p: d.p, own: { ...d.own, from: undefined } } }, ...was]) ? null : 'There is no room left in this browser'; }
export const dropMine = (id: string) => put(all().filter((m) => m.id !== id));
export const nameMine = (id: string, name: string) => put(all().map((m) => (m.id === id ? { ...m, ready: { ...m.ready, name } } : m)));
