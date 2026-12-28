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
/** Workers that make sounds, more of them when several are wanted at once. */
interface Chef { w: Worker; busy: Set<number>; spoke: boolean }
const chefs: Chef[] = [], MOST = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1)), waits = new Map<number, Wait>(); let serial = 0, here = false;
/** Where a page may not start a worker, the sound is made on the page itself, one after the other. */
let row: Promise<unknown> = Promise.resolve(); const cookHere = (n: number) => { const w = waits.get(n); waits.delete(n); if (w) row = row.then(async () => { try { const { serve } = await import('./serve'); await import('./entries'); w.ok(serve(w.id, w.turn)); } catch (e) { w.no(e as Error); } }); };
const chef = (): Chef | null => {
  const free = chefs.find((c) => !c.busy.size); if (free || here) return free ?? null; if (chefs.length >= MOST) return chefs.reduce((a, b) => (b.busy.size < a.busy.size ? b : a));
  let w: Worker; try { w = new Worker(new URL('./chef.worker.ts', import.meta.url), { type: 'module' }); } catch { here = !chefs.length; return chefs[0] ?? null; } const c: Chef = { w, busy: new Set(), spoke: false }; chefs.push(c);
  w.onmessage = ({ data }) => { c.spoke = true; c.busy.delete(data.n); const x = waits.get(data.n); waits.delete(data.n); if (!x) return; if (data.bad) x.no(new Error(data.bad)); else x.ok(data); };
  w.onerror = (e) => { w.terminate(); chefs.splice(chefs.indexOf(c), 1); if (!c.spoke) { here ||= !chefs.length; c.busy.forEach(cookHere); return; } c.busy.forEach((n) => { waits.get(n)?.no(new Error(e.message)); waits.delete(n); }); }; return c;
};
const made = new Map<string, Promise<Sound>>();
/** Makes a sound. The same take of it is only made once. `turn` 0 is the one everybody gets first. */
export function cook(e: Pick<Entry, 'id' | 'name'>, turn = 0): Promise<Sound> {
  const key = `${e.id}/${turn}`; let p = made.get(key); if (p) return p;
  p = new Promise<Made>((ok, no) => { const n = ++serial; waits.set(n, { id: e.id, turn, ok, no }); const c = chef(); if (c) { c.busy.add(n); c.w.postMessage({ n, id: e.id, turn }); } else cookHere(n); }).then(({ rate, l }) => { const b = getAudioContext().createBuffer(l.length, l[0].length, rate); l.forEach((d, i) => b.getChannelData(i).set(d)); return { id: uid(), name: turn ? `${e.name} ${turn + 1}` : e.name, buffer: b }; });
  made.set(key, p); p.catch(() => made.delete(key)); if (made.size > 60) made.delete(made.keys().next().value!); return p;
}
