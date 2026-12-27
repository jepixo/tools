import type { ColourNode } from '../nodes';
import type { Ask, Shot } from '../fire/fires';
import type { Card, Tex } from '../fire/grid';
import { turned } from '../fire/look';
import { ClothWork } from '../cloth/cloths';
import { Fine } from '../cloth/fine';
import { stitchOf, WEAVES } from '../cloth/look';
import { fitsOf, wornBy } from '../cloth/nodes';
import { bringIn, type Work } from '../water/runs';
import { PLASTER, both, clothIn, sceneIn, type Shown } from './nodes';
import type { Net, Stuff, Thing, V3 } from './scene';
import { ball, block, cone, ring, stretch, tube } from './shapes';
import { DRAWINGS, smear } from './anime';
import { Renderer } from './show';

const small = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/** A net as it is right now, for later. */
const kept = (n: Net): Net => ({ ...n, x: Float32Array.from(n.x), face: Float32Array.from(n.face) });
/** Squares as triangles. */
const halves = (q: ArrayLike<number>, a = 0, b = q.length / 4): Uint32Array => { const t = new Uint32Array((b - a) * 6); for (let i = a * 4, k = 0; i < b * 4; i += 4) { t[k++] = q[i]; t[k++] = q[i + 1]; t[k++] = q[i + 2]; t[k++] = q[i]; t[k++] = q[i + 2]; t[k++] = q[i + 3]; } return t; };
/** The net of a shape that simulations know, around its middle. */
const shapeNet = (kind: string, [a, b, c]: V3): Net | undefined => (kind === 'ball' ? stretch(ball(1, 48), a, b, c) : kind === 'box' ? block(a, b, c, Math.min(a, b, c) * 0.12) : kind === 'tube' ? stretch(tube(1, b / a, Math.min(0.12, (b / a) * 0.5)), a, a, c) : kind === 'cone' ? stretch(cone(1, b / a), a, a, c) : kind === 'ring' ? stretch(ring(1, b / a), a, a, c) : undefined);

/** Everything of a 3D Scene that has to last from one picture to the next: the renderer, simulations that run in it, and their nets. */
export class SceneWork implements Work {
  private made = 0; private renderer: Renderer; private cloth?: ClothWork; private fine?: Fine; private low = new Fine(0); private nets: { net: Net; low: Net }[] = []; private people: Net[] = []; private solids = new Map<string, Net>(); private prints: { shot: Shot; tex: Tex; made: number; mean: V3 }[] = []; private count = 1; private seen?: object; private seenAt = -1; private stood: string[] = []; open = false; rough = false;
  constructor(private card: Card) { this.renderer = new Renderer(card.g, small()); }
  get steps() { return this.made; } get away() { return !!this.cloth?.away; } get due() { return this.cloth?.due ?? 0; } get full() { return !!this.cloth?.full; } get held() { return !!this.cloth?.held; }
  reset() { this.made = 0; this.cloth?.reset(); }
  drop() { this.cloth?.drop(); this.renderer.drop(); this.card.free(...this.prints.map((p) => p?.tex)); }
  step(l: ColourNode[], q: Ask, time: number, dt: number) { this.made++; if (clothIn(l, q.step.id)) (this.cloth ??= new ClothWork(this.card)).step(l, q, time, dt); else { this.cloth?.drop(); this.cloth = undefined; } }
  /** The sheets of a cloth as things, with what they lie on. */
  private worn(l: ColourNode[], q: Ask, all: Float32Array, solids: boolean): Thing[] {
    const sim = clothIn(l, q.step.id), at = sim && this.cloth?.now_(); if (!sim || !at) return []; const { m, time } = at, look = wornBy(l, sim, time), many = look.skins.length, most = Math.max(...m.mesh.size.map((_, i) => { let c = 0; for (let j = 0; j < m.mesh.n; j++) if (m.mesh.of[j] === i) c++; return c; })), level = most > (small() ? 2500 : 9000) ? 1 : small() ? 1 : 2; if (this.fine?.level !== level) { this.fine = new Fine(level); this.nets = []; this.seen = undefined; }
    if (this.seen !== m.x || (!this.away && this.seenAt !== this.made)) {
      this.seen = m.x; this.seenAt = this.made; const anew = [this.fine, this.low].map((f) => f.follow(m.mesh, m.x, m.taut, many, m.sewn)), net = (f: Fine, i: number, had: Net | undefined, fresh: boolean): Net => { const [a, b] = f.parts[i]; return { x: f.x, face: f.face, uv: f.uv, tris: had && !fresh ? had.tris : halves(f.quads, a, b), made: had && !fresh ? had.made : ++this.count, moved: ++this.count }; };
      this.nets = Array.from({ length: many }, (_, i) => ({ net: net(this.fine!, i, this.nets[i]?.net, anew[0] || !this.nets[i]), low: net(this.low, i, this.nets[i]?.low, anew[1] || !this.nets[i]) }));
    }
    const fits = fitsOf(l, q.step.id); return [...look.skins.map((s, i): Thing => { const { deep, weave, colour, second, back, rough, fuzz, silk, through, sheer, thread, crease, hem } = s, wide = m.mesh.size[i], stuff: Stuff = { colour, second, back, rough, fuzz, silk, through, sheer, thread, crease, hem, high: deep, weave: WEAVES.indexOf(weave), stitch: stitchOf(s), wide, print: this.printed(i, q.prints?.[i], fits[i], wide) }; return { id: `cloth${i}`, ...this.nets[i], stuff, thin: true, at: all }; }).filter((t) => t.net.tris.length > 0),
      ...(solids ? [...look.solids.flatMap((s, i): Thing[] => { const key = `${s.kind}/${s.size}`; let net = this.solids.get(key); if (!net) { net = shapeNet(s.kind, s.size.map((x) => Math.max(1e-3, x * 0.995)) as V3); if (!net) return []; if (this.solids.size > 48) this.solids.clear(); this.solids.set(key, net); } const t = turned(s.turn); return [{ id: `solid${i}`, net, stuff: PLASTER, at: both(all, Float32Array.from([...t[0], ...t[1], ...t[2], ...s.pos])) }]; }),
        ...look.bodies.map((b, i): Thing => { const n = b.x.length / 3; let p = this.people[i]; if (p && this.stood[i] === b.at) return { id: `person${i}`, net: p, stuff: { colour: b.colour, rough: 0.45 }, at: all }; this.stood[i] = b.at; if (!p || p.x.length !== n * 4) p = this.people[i] = { x: new Float32Array(n * 4).fill(1), face: new Float32Array(n * 4), tris: halves(b.quads), made: ++this.count, moved: 0 }; for (let k = 0; k < n; k++) for (let e = 0; e < 3; e++) { p.x[k * 4 + e] = b.x[k * 3 + e]; p.face[k * 4 + e] = b.n[k * 3 + e]; } this.people[i] = p = { ...p, moved: ++this.count }; return { id: `person${i}`, net: p, stuff: { colour: b.colour, rough: 0.45 }, at: all }; })] : [])];
  }
  private printed(i: number, shot: Shot | undefined, how: ReturnType<typeof fitsOf>[number] | undefined, wide: [number, number]): Stuff['print'] {
    if (!shot || !how) return undefined; let p = this.prints[i];
    if (p?.shot !== shot) { const { d } = shot, one = d instanceof Float32Array ? 1 : 255, sum = [0, 0, 0, 1e-6], step = Math.max(4, Math.floor(d.length / 4 / 400) * 4); for (let k = 0; k + 3 < d.length; k += step) { const a = d[k + 3] / one; for (let e = 0; e < 3; e++) sum[e] += (d[k + e] / one) ** 2.2 * a; sum[3] += a; } this.prints[i] = p = { shot, tex: bringIn(this.card, p?.tex, shot, true), made: ++this.count, mean: sum.slice(0, 3).map((x) => x / sum[3]) as V3 }; }
    const a = wide[0] / wide[1] / (shot.w / shot.h), cover = how.fit === 'cover', fit = how.fit === 'stretch' || !(a > 0) ? [1, 1] : a > 1 === cover ? [1, 1 / a] : [a, 1]; return { tex: { ...p.tex, form: 'rgba8' }, fit: [fit[0], fit[1], how.many, 0], cut: how.cut, made: p.made, mean: p.mean };
  }
  private drawing?: { n: number; things: Thing[]; was: Thing[] };
  /** An animator makes a new drawing for every second picture of a film, and holds it. Only the camera moves on. */
  private hold(s: Shown, q: Ask) {
    const n = Math.floor((q.t - q.from) * DRAWINGS + 1e-6), when = (n: number) => { const l = q.at(q.from + Math.max(0, n) / DRAWINGS), x = sceneIn(l, q.step.id); return { l, x }; }, now = when(n), had = this.drawing;
    if (had?.n !== n || q.how === 'still') { const cloth = this.worn(now.l, q, s.all, s.solids).map((t) => (t.thin ? { ...t, net: kept(t.net), low: t.low && kept(t.low) } : t)); this.drawing = { n, things: cloth, was: had?.n === n - 1 ? had.things : had?.n === n ? had.was : cloth }; }
    const { things, was } = this.drawing!; s.scene.things = smear([...now.x.scene.things, ...things], [...when(n - 1).x.scene.things, ...was], s.smear, () => ++this.count); s.scene.lamps = now.x.scene.lamps;
  }
  paint(l: ColourNode[], q: Ask, w: number, h: number): boolean {
    const s = sceneIn(l, q.step.id), { renderer: r } = this, g = this.card.g; if (s.look === 'anime') this.hold(s, q); else s.scene.things.push(...this.worn(l, q, s.all, s.solids)); const was = r.version, live = q.how === 'live', traced = s.look === 'traced', o = r.paint(s.scene, { look: traced && live && !s.live ? 'real' : s.look, w, h, drawing: Math.floor(q.t * 12 + 1e-6), loose: s.loose, relief: s.relief, ...(traced ? (live ? { live: 1, clean: s.clean } : q.how === 'exact' ? { passes: s.passes, clean: s.clean } : { ms: 22, passes: s.passes, clean: s.clean }) : {}) });
    this.open = traced && !live && !o.done; this.rough = traced && live; if (r.said) this.card.said ||= r.said; g.bindFramebuffer(g.FRAMEBUFFER, null); r.onto(o.tex, w, h); return was !== r.version;
  }
}
