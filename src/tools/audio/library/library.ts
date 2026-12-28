import type { Sound } from '../studio';
import { getAudioContext } from '../../../utils/audioCore';
import { uid } from '../../media/small';
import type { Entry } from './entries';

/* The sounds the studio makes by itself. Each one is a recipe that is worked out on this device when it is wanted, so the whole library weighs next to nothing, and every one can be made anew a little differently. */
export type { Entry };

let list: Entry[] | null = null, asked: Promise<Entry[]> | null = null;
/** The names of all sounds. They are read the first time somebody looks. */
export const entries = () => (asked ??= import('./entries').then((m) => (list = m.ENTRIES)));
export const known = () => list;

type Made = { rate: number; l: Float32Array[]; loop?: boolean }; type Wait = { id: string; turn: number; ok: (x: Made) => void; no: (e: Error) => void };
let worker: Worker | null = null, serial = 0, here = false; const waits = new Map<number, Wait>();
/** Where a page may not start a worker, the sound is made on the page itself, one after the other. */
let row: Promise<unknown> = Promise.resolve(); const cookHere = (n: number) => { const w = waits.get(n); waits.delete(n); if (w) row = row.then(async () => { try { const { serve } = await import('./serve'); await import('./entries'); w.ok(serve(w.id, w.turn)); } catch (e) { w.no(e as Error); } }); };
const chef = (): Worker | null => { if (here) return null; if (!worker) { let spoke = false; try { worker = new Worker(new URL('./chef.worker.ts', import.meta.url), { type: 'module' }); } catch { here = true; return null; } worker.onmessage = ({ data }) => { spoke = true; const w = waits.get(data.n); waits.delete(data.n); if (!w) return; if (data.bad) w.no(new Error(data.bad)); else w.ok(data); }; worker.onerror = (e) => { worker?.terminate(); worker = null; if (!spoke) { here = true; [...waits.keys()].forEach(cookHere); return; } waits.forEach((w) => w.no(new Error(e.message))); waits.clear(); }; } return worker; };
const made = new Map<string, Promise<Sound>>();
/** Makes a sound. The same take of it is only made once. `turn` 0 is the one everybody gets first. */
export function cook(e: Pick<Entry, 'id' | 'name'>, turn = 0): Promise<Sound> {
  const key = `${e.id}/${turn}`; let p = made.get(key); if (p) return p;
  p = new Promise<Made>((ok, no) => { const n = ++serial; waits.set(n, { id: e.id, turn, ok, no }); const w = chef(); if (w) w.postMessage({ n, id: e.id, turn }); else cookHere(n); }).then(({ rate, l }) => { const b = getAudioContext().createBuffer(l.length, l[0].length, rate); l.forEach((d, i) => b.getChannelData(i).set(d)); return { id: uid(), name: turn ? `${e.name} ${turn + 1}` : e.name, buffer: b }; });
  made.set(key, p); p.catch(() => made.delete(key)); if (made.size > 60) made.delete(made.keys().next().value!); return p;
}
