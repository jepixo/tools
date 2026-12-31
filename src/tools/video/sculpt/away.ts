import { partsOf } from './engine';
import type { Job, Made } from './jobs';
import wasmUrl from './core/sculpt.wasm?url';

let hand: Worker | undefined, count = 0; const wait = new Map<number, { ok: (p: never) => void; no: (e: Error) => void }>();
/** Runs a job away from the page. What goes in is handed over and is empty afterwards. */
export const away = <J extends Job>(j: J): Promise<Made<J>> => new Promise((ok, no) => { if (!hand) { hand = new Worker(new URL('./jobs.worker.ts', import.meta.url), { type: 'module' }); hand.onmessage = (e: MessageEvent<{ id: number; out?: never; bad?: string }>) => { const w = wait.get(e.data.id); wait.delete(e.data.id); if (e.data.out) w?.ok(e.data.out); else w?.no(new Error(e.data.bad)); }; hand.onerror = (e) => { wait.forEach((w) => w.no(new Error(e.message || 'The work stopped'))); wait.clear(); hand?.terminate(); hand = undefined; }; } const id = ++count; wait.set(id, { ok: ok as (p: never) => void, no }); const xs = 'all' in j ? j.all.map((q) => q.x) : 'to' in j ? [j.x, ...j.to.map((q) => q.x)] : 'fine' in j ? [j.x, j.fine] : [j.x]; hand.postMessage({ id, j, wasm: new URL(wasmUrl, location.href).href }, [...new Set(xs.flatMap(partsOf))]); });
/** Stops what is going on. */
export const halt = () => { hand?.terminate(); hand = undefined; wait.forEach((w) => w.no(new Error('Stopped'))); wait.clear(); };
