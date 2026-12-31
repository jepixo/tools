import { Core, partsOf, type Plain } from './engine';
import { quads, type Quads } from './quad';
import { bake, flat, type Baked, type Lay } from './maps';
import wasmUrl from './core/sculpt.wasm?url';

/** Work that takes long goes to a worker with an engine of its own, so that the page stays alive. */
export type Job =
  | { do: 'remesh'; all: { x: Plain; at: number[]; how: 0 | 1 | 2 }[]; res: number; cell?: number; smooth: number; /** Lays the new skin onto the old one. */ project: boolean }
  | { do: 'fewer'; x: Plain; want: number; groups: boolean; colour: number }
  | { do: 'quads'; x: Plain; how: Quads; /** Lays the new net onto the old skin. */ project: boolean }
  | { do: 'flat'; x: Plain; how: Lay }
  | { do: 'bake'; x: Plain; fine: Plain; size: number; shade: boolean }
  | { do: 'sky'; x: Plain; looks: number; strength: number; power: number }
  | { do: 'project'; x: Plain; to: { x: Plain; at: number[] }[]; far: number; how: number; what: number }
  | { do: 'even'; x: Plain; times: number };
/** What comes out: a form, or pictures for one. */ export type Made<J extends Job> = J extends { do: 'bake' } ? Baked : Plain;
export const work = <J extends Job>(c: Core, j: J): Made<J> => worked(c, j) as Made<J>;
const worked = (c: Core, j: Job): Plain | Baked => {
  const x = c.x; if (j.do === 'remesh') {
    const all = j.all.map((q) => ({ form: c.form(q.x, false), at: q.at, how: q.how })), f = c.remesh(all, j.res, j.cell ?? 0); if (!f) throw new Error('There is nothing left after this'); if (j.smooth) x.smooth_all(f.m, j.smooth, 0.5, 1, 0, 0); if (j.project) { const b = f.bounds(), far = (Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1], b.b[2] - b.a[2]) / j.res) * 1.5; for (let k = 0; k < 2; k++) for (const q of all) if (q.how === 0) c.give(turnedRound(q.at), (t) => { x.stroke_begin(f.m); x.lay_on(f.m, q.form.m, t, far, 0, 1, 1); x.commit(f.m); }); } const o = f.plain(); f.free(); all.forEach((q) => q.form.free()); return o;
  }
  if (j.do === 'flat') return { ...j.x, uv: flat(j.x, j.how) }; if (j.do === 'bake') { const a = c.form(j.x, false), b = c.form(j.fine, false), o = bake(c, a, b, j.size, j.shade); a.free(); b.free(); return o; }
  if (j.do === 'quads') {
    const old = c.form(j.x, false), most = Math.max(50000, j.how.want * 8), slim = old.many > most ? c.form(j.x, false) : undefined; if (slim) x.fewer(slim.m, most * 2, j.how.groups ? 1 : 0, 0); const made = quads(slim ? slim.plain() : j.x, j.how); slim?.free(); if (!made.f.length) throw new Error('No net fits this form. Try more faces.');
    const f = c.form(made, false), b = old.bounds(), far = Math.hypot(b.b[0] - b.a[0], b.b[1] - b.a[1], b.b[2] - b.a[2]) * 0.05, still = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], lay = (what: number) => c.give(still, (t) => { x.stroke_begin(f.m); x.lay_on(f.m, old.m, t, far, 0, what, 1); x.commit(f.m); }); if (j.project) { x.even_out(f.m, 2, 0.5, old.m); lay(1); } lay(2); x.groups_from(f.m, old.m); const o = f.plain(); made.other?.forEach((k, i) => { if (k === i) o.p[i * 3] = 0; else { o.p[k * 3] = -o.p[i * 3]; o.p[k * 3 + 1] = o.p[i * 3 + 1]; o.p[k * 3 + 2] = o.p[i * 3 + 2]; } }); f.free(); old.free(); return o;
  }
  const f = c.form(j.x, false); if (j.do === 'fewer') x.fewer(f.m, j.want, j.groups ? 1 : 0, j.colour); else if (j.do === 'sky') x.mask_sky(f.m, j.looks, j.strength, j.power, 0); else if (j.do === 'even') x.even_out(f.m, j.times, 0.5, 0); else { x.stroke_begin(f.m); for (const q of j.to) { const g = c.form(q.x, true); c.give(q.at, (t) => x.lay_on(f.m, g.m, t, j.far, j.how, j.what, 1)); g.free(); } x.commit(f.m); } const o = f.plain(); f.free(); return o;
};
/** The way back of a matrix of twelve numbers. */
const turnedRound = (m: number[]) => { const [a, b, c, d, e, f, g, h, i, x, y, z] = m, k = 1 / (a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e)), r = [(e * i - f * h) * k, (c * h - b * i) * k, (b * f - c * e) * k, (f * g - d * i) * k, (a * i - c * g) * k, (c * d - a * f) * k, (d * h - e * g) * k, (b * g - a * h) * k, (a * e - b * d) * k]; return [...r, -(r[0] * x + r[3] * y + r[6] * z), -(r[1] * x + r[4] * y + r[7] * z), -(r[2] * x + r[5] * y + r[8] * z)]; };
let hand: Worker | undefined, count = 0; const wait = new Map<number, { ok: (p: never) => void; no: (e: Error) => void }>();
/** Runs a job away from the page. What goes in is handed over and is empty afterwards. */
export const away = <J extends Job>(j: J): Promise<Made<J>> => new Promise((ok, no) => { if (!hand) { hand = new Worker(new URL('./jobs.worker.ts', import.meta.url), { type: 'module' }); hand.onmessage = (e: MessageEvent<{ id: number; out?: never; bad?: string }>) => { const w = wait.get(e.data.id); wait.delete(e.data.id); if (e.data.out) w?.ok(e.data.out); else w?.no(new Error(e.data.bad)); }; hand.onerror = (e) => { wait.forEach((w) => w.no(new Error(e.message || 'The work stopped'))); wait.clear(); hand?.terminate(); hand = undefined; }; } const id = ++count; wait.set(id, { ok: ok as (p: never) => void, no }); const xs = 'all' in j ? j.all.map((q) => q.x) : 'to' in j ? [j.x, ...j.to.map((q) => q.x)] : 'fine' in j ? [j.x, j.fine] : [j.x]; hand.postMessage({ id, j, wasm: new URL(wasmUrl, location.href).href }, [...new Set(xs.flatMap(partsOf))]); });
/** Stops what is going on. */
export const halt = () => { hand?.terminate(); hand = undefined; wait.forEach((w) => w.no(new Error('Stopped'))); wait.clear(); };
