import type { Moment } from './look';
import { Solver, type Scene } from './solver';

/** Steps cloth beside the page, so that neither the picture nor a finger waits for it. */
export interface Order { /** Counts up with every new start. */ turn: number; /** Begins anew with this scene. */ anew: boolean; scene: Scene; paces: number[]; time: number }
export interface Reply { turn: number; x: Float32Array; taut: Float32Array; sewn: [number, number][]; mesh?: Moment['mesh']; /** Seconds, as the scene counts them. */ time: number; ms: number }
let cloth: Solver | undefined, sent = -1;
const post = postMessage as unknown as (m: Reply, move: Transferable[]) => void;
onmessage = ({ data: { turn, anew, scene, paces, time } }: MessageEvent<Order>) => {
  if (anew || !cloth) { cloth = new Solver(scene); sent = -1; } const t = performance.now(); for (const pace of paces) cloth.step({ ...scene, pace }); const { m } = cloth, ms = performance.now() - t, o: Reply = { turn, x: cloth.x.slice(0, m.n * 4), taut: cloth.taut.slice(0, m.n), sewn: cloth.sewn(), time, ms }, move: Transferable[] = [o.x.buffer, o.taut.buffer] as Transferable[];
  if (sent !== m.version) { sent = m.version; o.mesh = { n: m.n, count: m.count, quads: m.quads.slice(0, m.count * 4), nb: m.nb.slice(0, m.n * 4), uv: m.uv.slice(0, m.n * 2), of: m.of.slice(0, m.n), version: m.version, size: m.size, gap: m.gap, torn: m.torn.slice() }; move.push(...([o.mesh.quads.buffer, o.mesh.nb.buffer, o.mesh.uv.buffer, o.mesh.of.buffer] as Transferable[])); }
  post(o, move);
};
