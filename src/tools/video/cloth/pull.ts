import type React from 'react';
import { uid } from '../../media/small';
import type { Key } from '../../media/keys';
import { fires, type Engine } from '../engine';
import type { spaceOf, View } from '../fire/look';
import { seen, under } from '../fire/handles';
import { inside, listOf, type Layer, type Selection } from '../model';
import { named, type ColourNode } from '../nodes';
import type { Studio } from '../studio';
import { clothOf, clothTiming, PINNED, sheetsOf } from './nodes';
import type { Hand } from './solver';
import type { V3 } from './things';

/** Whether a pull becomes a part of the film. */
export const keeps = { on: false };
interface Held { hand: Hand & { i: number }; /** How far from the camera it is held. */ deep: number; path: [number, V3][]; start: V3 }
export interface Reach { s: Studio; engine: Engine; clip: Layer; sel: NonNullable<Selection>; l: ColourNode[]; pic: ColourNode; view: View; space: ReturnType<typeof spaceOf>; /** Width over height, and how high it is on the screen. */ wide: number; high: number; local: (e: { clientX: number; clientY: number }) => [number, number] }

const holds = new Map<number, Held>(); let since: { t: number } | undefined;
/** A finger takes hold of the cloth where it touches it, and pulls. The cloth moves on while the film stands still. With `keeps`, the film runs along, and what the hand did stays in it as a node with keyframes. */
export function grab(e: React.PointerEvent, r: Reach): boolean {
  const sim = clothOf(r.l, r.pic.id), work = sim && fires().hold(`${r.engine.fireOf(r.clip).layer}/${sim.id}`), m = work?.moment; if (!sim || !work || !m || e.button) return false;
  const [px, py] = r.local(e), { mesh, x } = m, near = (e.pointerType === 'mouse' ? 22 : 36) / Math.max(1, r.high); let best = -1, score = Infinity, deep = 0;
  for (let i = 0; i < mesh.n; i++) { if (mesh.nb[i * 4] < 0 && mesh.nb[i * 4 + 1] < 0) continue; const q = seen(r.view, r.space.out([x[i * 4], x[i * 4 + 1], x[i * 4 + 2]]), r.wide); if (q.far < 0.05) continue; const off = Math.hypot((q.x - px) * r.wide, q.y - py); if (off > near) continue; const z = q.far + off * 2; if (z < score) { score = z; best = i; deep = q.far; } }
  if (best < 0) return false; e.preventDefault(); e.stopPropagation(); const { engine } = r, id = e.pointerId, start: V3 = [x[best * 4], x[best * 4 + 1], x[best * 4 + 2]];
  const h: Held = { hand: { id: `hand${id}`, i: best, wide: 0.035, to: start }, deep, path: [], start }, tell = () => work.pull([...holds.values()].map((q) => q.hand)), here = () => { h.path.push([engine.clock.t, h.hand.to]); };
  if (!holds.size && keeps.on) { since = { t: engine.clock.t }; if (!engine.playing) engine.play(); } holds.set(id, h); here(); tell(); if (!engine.playing) engine.draw();
  let raf = 0; const beat = () => { if (since) here(); raf = requestAnimationFrame(beat); }; raf = requestAnimationFrame(beat);
  const move = (ev: PointerEvent) => { if (ev.pointerId !== id) return; const [a, b] = r.local(ev); h.hand = { ...h.hand, to: r.space.into(under(r.view, a, b, h.deep, r.wide)) }; tell(); }, all: Held[] = kept;
  const end = (ev: PointerEvent) => {
    if (ev.pointerId !== id) return; cancelAnimationFrame(raf); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); here(); holds.delete(id); tell();
    if (!since) return; all.push(h); if (holds.size) return; const { t } = since; since = undefined; const l = all.splice(0); engine.pause(); stay(r, sim, l, mesh); engine.seek(t);
  };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end); return true;
}
const kept: Held[] = [];
/** Fewer points that say the same: those left out are less than `off` metres away from the line between the others. */
export function thin(p: [number, V3][], off: number): [number, V3][] {
  if (p.length < 3) return p; const [t0, a] = p[0], [t1, b] = p[p.length - 1]; let far = off, at = -1; for (let i = 1; i < p.length - 1; i++) { const k = (p[i][0] - t0) / Math.max(1e-6, t1 - t0), d = Math.hypot(...a.map((q, e) => q + (b[e] - q) * k - p[i][1][e])); if (d > far) { far = d; at = i; } } return at < 0 ? [p[0], p[p.length - 1]] : [...thin(p.slice(0, at + 1), off).slice(0, -1), ...thin(p.slice(at), off)];
}
/** Puts what the hands did into the graph: each becomes Pins that hold one place, with keyframes on where they pull it. */
function stay(r: Reach, sim: ColourNode, l: Held[], mesh: { uv: Float32Array; of: Uint8Array; size: [number, number][] }) {
  const its = inside(r.s.project, r.sel); if (!its) return; const from = r.engine.fireOf(r.clip).from, before = clothTiming(r.l, sim).before, sheets = sheetsOf(r.l, sim), lots: { node: ColourNode; sheet: string; keys: Record<string, Key[]> }[] = [];
  for (const h of l) {
    const i = h.hand.i, p = mesh.of[i], sheet = sheets[p], path = h.path.filter(([t], k, all) => !k || t > all[k - 1][0] + 1e-4); if (!sheet || path.length < 2) continue; const id = uid(), d = (k: string) => `s.clothpin.${k}`, late = (t: number) => Math.max(0, its.of(t) - from + before), r3 = (x: number) => Math.round(x * 1e3) / 1e3, short = thin(path, 0.008), at = short[0][1];
    lots.push({ sheet: sheet.id, node: { id, kind: 'shade', op: 'clothpin', name: 'Hand', within: sheet.within, from: [], ins: {}, ...(sheet.pos ? { pos: [sheet.pos[0] - 260, sheet.pos[1] + 120 * (lots.length + 1)] as [number, number] } : {}), v: { [d('how')]: 5, [d('across')]: r3(mesh.uv[i * 2] / mesh.size[p][0]), [d('up')]: r3(mesh.uv[i * 2 + 1] / mesh.size[p][1]), [d('wide')]: h.hand.wide, [d('grabs')]: r3(late(path[0][0])), [d('off')]: r3(late(path[path.length - 1][0])), [d('to.x')]: r3(at[0]), [d('to.y')]: r3(at[1]), [d('to.z')]: r3(at[2]) } },
      keys: Object.fromEntries(['x', 'y', 'z'].map((a, e) => [named(id, d(`to.${a}`)), short.map(([t, q]): Key => ({ t: its.of(t), v: r3(q[e]), how: 'line' }))])) });
  }
  if (!lots.length) return;
  r.s.onNodes(r.clip.id, (all) => { let out = all; for (const { node, sheet } of lots) { const n = out.find((x) => x.id === sheet), slot = n && Array.from({ length: PINNED }, (_, i) => `i${i + 1}`).find((k) => !n.ins?.[k]); if (slot) out = [...out.map((x) => (x.id === sheet ? { ...x, ins: { ...x.ins, [slot]: node.id } } : x)), node]; } return out; }, `pull${Date.now()}`, 'nodes', (x) => ({ ...x, keys: { ...x.keys, ...Object.assign({}, ...lots.filter((q) => listOf(x, 'nodes').some((n) => n.id === q.node.id)).map((q) => q.keys)) } }));
}
