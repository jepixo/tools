import type { Mesh } from '../mesh/mesh';
import { Wrong, compile, type Slider } from './blood';
import { SEEN } from './scene-seen';
import { Stopped, start, type Running } from './run';
import { trouble } from './trouble';

/** A modifier that is written in Blood. `fn point(p: vec3, i: i32) -> vec3` says where each point goes, `fn bend(mut points: [vec3])` has all of them at once, and `fn build() -> Shape` makes a new mesh. Its sliders are the first four numbers that it calls `param`. */
interface Made { run?: Running; bad?: string; line?: number; sliders: Slider[] }
const made = new Map<string, Made>(), DRIVE = '\nfn all_points__(mut l: [vec3]) { for i in 0..l.len() { l[i] = point(l[i], i) } }';
export const scriptOf = (code: string): Made => { let m = made.get(code); if (m) return m; try { const has = /\bfn\s+point\s*\(/.test(code), b = compile(code + (has ? DRIVE : ''), [], [], SEEN); m = { run: start(b, { most: 4000 }), sliders: b.params.filter((p) => p.t.k === 'num' || p.t.k === 'bool').slice(0, 4) }; if (!has && !('bend' in b.fns) && !('build' in b.fns)) m.bad = 'It has no fn point, fn bend or fn build.'; } catch (e) { m = { sliders: [], bad: e instanceof Error ? e.message : String(e), line: (e as Wrong).line }; } made.set(code, m); if (made.size > 60) made.delete(made.keys().next().value!); return m; };
export const scripted = (m: Mesh, code: string, v: number[], time: number, fps: number, up: boolean): Mesh => {
  const s = scriptOf(code); if (!s.run || s.bad) { trouble.set(code, s.bad ?? ''); return m; } const r = s.run; try {
    s.sliders.forEach((p, i) => r.set(p.name, p.t.k === 'num' && p.t.n === 'i32' ? Math.round(v[i]) : v[i])); r.set('time', time); r.set('frame', Math.round(time * fps) + 1); r.set('count', m.v.length / 3);
    /* People may count with Z up. Inside Y is up. */
    const n = m.v.length, turn = (l: Float64Array, out: boolean) => { if (up) for (let i = 0; i < l.length; i += 3) { const y = l[i + 1], z = l[i + 2]; l[i + 1] = out ? -z : z; l[i + 2] = out ? y : -y; } return l; };
    if (r.has('build')) { const o = r.call('build') as { points: number[][]; faces: number[][] }, p = turn(Float64Array.from(o.points.flat()), false); trouble.delete(code); if (o.faces.some((f) => f.length < 3 || f.some((q) => !(q >= 0 && q < o.points.length)))) throw new Stopped('A face names a point that is not there.', 0); return { v: Array.from(p), f: o.faces }; }
    const all = turn(r.over(r.has('point') ? 'all_points__' : 'bend', turn(Float64Array.from(m.v), true)), false); if (all.length !== n) throw new Stopped(`There were ${n / 3} points, and it gives back ${all.length / 3}. Use fn build for a new mesh.`, 0); trouble.delete(code); return { ...m, v: Array.from(all, (x) => (Number.isFinite(x) ? x : 0)) };
  } catch (e) { trouble.set(code, e instanceof Stopped && e.line ? `Line ${e.line}: ${e.message}` : (e as Error).message); return m; }
};
