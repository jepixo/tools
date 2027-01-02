import { engines, said, world, type Engine } from './shim';
import './synth.worklet.js';
import { partOf, type Order } from './stem';

/* Plays instruments away from the audio thread, as fast as this device can. Several clips take turns, and what is heard first is always made first, so that a song can begin long before all of it is there. */
interface Job { n: number; when: number; long: number; least: number; last: number; engines: Engine[]; at: number; i: number; still: number }
const jobs = new Map<number, Job>(), things = new Map<number, unknown>(), RATE = world.sampleRate, PART = partOf(RATE), post = (m: unknown, give: Transferable[] = []) => (self as unknown as Worker).postMessage(m, give); let now = 0, going = false;
const real = (x: unknown): unknown => (x && typeof x === 'object' && 'zones' in x ? { zones: (x as { zones: { $: number }[] }).zones.map(real) } : things.get((x as { $: number }).$));

/** The next stretch of one clip. */
function slice(j: Job) {
  const l = new Float32Array(PART), r = new Float32Array(PART), t0 = performance.now(), many = j.engines.length > 1, a = many ? new Float32Array(128) : l, b = many ? new Float32Array(128) : r; let top = 0, end = 0;
  for (let i = 0; i < PART; i += 128) {
    world.currentTime = (j.at + i) / RATE; if (!many) j.engines[0]!.process([[]], [[l.subarray(i, i + 128), r.subarray(i, i + 128)]]); else for (const e of j.engines) { a.fill(0); b.fill(0); e.process([[]], [[a, b]]); for (let k = 0; k < 128; k++) { l[i + k] += a[k]!; r[i + k] += b[k]!; } }
    top = 0; for (let k = i; k < i + 128; k += 3) { const v = Math.abs(l[k]!) + Math.abs(r[k]!); if (v > top) top = v; } if (top > 4e-5) { end = i + 128; j.still = 0; } else j.still += 128;
  }
  if (said.length) throw new Error(said.splice(0)[0]);
  const from = j.at; j.at += PART; const over = j.at >= j.long || (j.at >= j.least && j.at >= j.last && j.still > RATE * 0.7), size = over ? Math.min(PART, Math.max(end, j.least - from, 0)) : PART; let same = true; for (let i = 0; i < size; i += 7) if (Math.abs(l[i]! - r[i]!) > 1e-5) { same = false; break; }
  const L = size < PART ? l.slice(0, size) : l, R = same ? undefined : size < PART ? r.slice(0, size) : r; if (over) jobs.delete(j.n); post({ n: j.n, i: j.i++, l: L, r: R, over, ms: performance.now() - t0 }, R ? [L.buffer, R.buffer] : [L.buffer]);
}
/** How soon the next stretch of a clip is needed. What the playhead has passed can wait. */
const due = (j: Job) => { const t = j.when + j.at / RATE; return t < now - 0.6 ? 1e4 + t : t - now; };
function go() {
  going = true; let best: Job | undefined, d = Infinity; for (const j of jobs.values()) { const x = due(j); if (x < d) { d = x; best = j; } } if (!best) { going = false; return; }
  try { slice(best); } catch (e) { jobs.delete(best.n); post({ n: best.n, bad: String((e as Error)?.message ?? e) }); } setTimeout(go);
}
self.onmessage = ({ data: m }: MessageEvent<Order>) => {
  if (m.k === 'thing') things.set(m.id, m.x); else if (m.k === 'now') now = m.t; else if (m.k === 'drop') jobs.delete(m.n);
  else {
    now = m.now; const make = engines['jx-synth']!; try { jobs.set(m.n, { n: m.n, when: m.when, long: Math.ceil(m.long * RATE), least: Math.ceil(m.least * RATE), last: m.last * RATE, at: 0, i: 0, still: 0, engines: m.insts.map((x) => new make({ processorOptions: { ...x, sound: { ...x.sound, nodes: x.sound.nodes.map((q) => ({ ...q, data: q.data.map(real) })) }, bpm: m.bpm, zero: m.zero, rolling: true } })) }); } catch (e) { post({ n: m.n, bad: String((e as Error)?.message ?? e) }); }
  }
  if (!going && jobs.size) { going = true; setTimeout(go); }
};
