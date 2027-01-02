import { fray } from '../cloth/fray';
import type { ColourNode } from '../nodes';
import type { Ask, Shot } from '../fire/fires';
import type { Card, Tex } from '../fire/grid';
import { turned } from '../fire/look';
import { kinOf, bodyOf, markOf, opt } from '../fire/nodes';
import { CLOTH, ClothWork } from '../cloth/cloths';
import { Fine } from '../cloth/fine';
import { stitchOf, WEAVES } from '../cloth/look';
import { clothTiming, fitsOf, printsOf, wornBy } from '../cloth/nodes';
import { holed } from '../water/bubbles';
import { viewIn } from '../water/nodes';
import { bringIn, type Work } from '../water/runs';
import { WaterWork } from '../water/waters';
import { brought, picsFrom } from './brought';
import { Pictures, bring, type Printed, type Put } from './prints';
import { White } from './froth';
import type { Tex as Mine } from './gpu';
import { Blaze } from './blaze';
import { FLAT, PLASTER, both, clothIn, fireIn, picsOf, sceneIn, thingAlone, thingsIn, waterIn, type Shown } from './nodes';
import type { Net, Stuff, Thing, V3 } from './scene';
import { ball, block, cone, ring, stretch, tube } from './shapes';
import { DRAWINGS, smear } from './anime';
import type { Tex as Flat } from './gpu';
import { shiny } from './real';
import { cutting } from './fine';
import { across, SPACE } from './space';
import { swarmOf, swarmsIn, type Swarm } from '../swarm/nodes';
import { Swarms } from '../swarm/swarm';
import { Renderer } from './show';
import { Skin, type Skinned } from './skin';
import type { Moment } from '../keep/shelf';

const small = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const animated = (l: ColourNode[], q: Ask) => opt(l.find((n) => n.id === q.step.id)!, 'look') === 3;
/** A net as it is right now, for later. */
const kept = (n: Net): Net => ({ ...n, x: Float32Array.from(n.x), face: Float32Array.from(n.face) });
/** Squares as triangles. */
const halves = (q: ArrayLike<number>, a = 0, b = q.length / 4): Uint32Array => { const t = new Uint32Array((b - a) * 6); for (let i = a * 4, k = 0; i < b * 4; i += 4) { t[k++] = q[i]; t[k++] = q[i + 1]; t[k++] = q[i + 2]; t[k++] = q[i]; t[k++] = q[i + 2]; t[k++] = q[i + 3]; } return t; };
/** The net of a shape that simulations know, around its middle. */
const shapeNet = (kind: string, [a, b, c]: V3): Net | undefined => (kind === 'ball' ? stretch(ball(1, 48), a, b, c) : kind === 'box' ? block(a, b, c, Math.min(a, b, c) * 0.12) : kind === 'tube' ? stretch(tube(1, b / a, Math.min(0.12, (b / a) * 0.5)), a, a, c) : kind === 'cone' ? stretch(cone(1, b / a), a, a, c) : kind === 'ring' ? stretch(ring(1, b / a), a, a, c) : undefined);

/** Everything of a 3D Scene that has to last from one picture to the next: the renderer, simulations that run in it, and their nets. */
export class SceneWork implements Work {
  private made = 0; private renderer: Renderer; private cloth?: ClothWork; private water?: WaterWork; private blaze?: Blaze; private swarms?: Swarms; private skin?: Skin; private skinned?: Skinned; private skinnedAt = -1; /** The net of the water is the one for an export. */ private whole = false; private fine?: Fine; private fineAs = ''; private fines = new Map<string, Fine>(); private low = new Fine(0); private nets: { net: Net; low: Net }[] = []; private people: Net[] = []; /** Where each sheet is torn. */ private rips: (Flat | undefined)[] = []; private solids = new Map<string, Net>(); private prints: { shot: Shot; tex: Tex; made: number; mean: V3 }[] = []; private count = 1; private seen?: object; private seenAt = -1; private stood: string[] = []; open = false; rough = false;
  constructor(private card: Card) { this.renderer = new Renderer(card.g, small()); }
  get steps() { return this.made; } get away() { return !!this.cloth?.away; } get said() { return this.cloth?.said; } get held() { return !!this.cloth?.held; }
  /** How far water and fire are, each by itself, and what they were made of. */ private at = { water: 0, fire: 0 }; private made_ = { water: '', fire: '' }; private graph?: unknown;
  private partsOf(l: ColourNode[], q: Ask) { const at = q.moving ? q.at(q.from) : l, u = waterIn(at, q.step.id), f = fireIn(at, q.step.id), of = (id?: string) => (id ? JSON.stringify([kinOf(at, id).map((n) => [n.id, n.op, n.off ? 1 : 0, n.v, n.ins, markOf(n.mesh)]), q.moving ?? 0]) : ''); return { water: of(u?.sim.id), fire: of(f?.id) }; }
  reset(now?: Parameters<Work['reset']>[0]) {
    this.made = 0; this.cloth?.reset(); this.swarms?.reset(); const own = now && this.partsOf(now.l, now.q), stays = (k: 'water' | 'fire') => !!own && !!own[k] && own[k] === this.made_[k] && this.at[k] <= now!.want;
    if (!stays('water')) { this.water?.reset(); this.at.water = 0; } if (!stays('fire')) { this.blaze?.reset(); this.at.fire = 0; } this.skinned = this.drawing = undefined; this.skinnedAt = -1;
  }
  /** Water and fire as they are now. Cloth is worked out ahead and needs none of that. */
  save(most: number): Moment | undefined {
    const { water, blaze } = this; if (this.cloth || (!water && !blaze && !this.swarms)) return undefined; const a = water?.save(most); if (water && !a) return undefined; const b = blaze?.save(most - (a?.bytes ?? 0)); if (blaze && !b) { a?.drop(); return undefined; } const { swarms } = this, c = swarms?.save(most - (a?.bytes ?? 0) - (b?.bytes ?? 0)); if (swarms && !c) { a?.drop(); b?.drop(); return undefined; } const { made } = this, at = { ...this.at }, of = { ...this.made_ };
    return { bytes: (a?.bytes ?? 0) + (b?.bytes ?? 0) + (c?.bytes ?? 0), load: () => { if (this.water !== water || this.blaze !== blaze || this.swarms !== swarms) return; a?.load(); b?.load(); c?.load(); this.made = made; this.at = { ...at }; this.made_ = { ...of }; this.skinned = this.drawing = undefined; this.skinnedAt = -1; }, drop: () => { a?.drop(); b?.drop(); c?.drop(); } };
  }
  drop() { this.pictures?.drop(); this.cloth?.drop(); this.water?.drop(); this.blaze?.drop(); this.swarms?.drop(); this.white?.drop(); this.skin?.drop(); this.renderer.drop(); this.card.free(...this.prints.map((p) => p?.tex)); }
  /** Cloth is worked out ahead. Whatever else is in the scene takes its steps here. */
  film(l: ColourNode[], q: Ask, sig: string) {
    const sim = clothIn(l, q.step.id); if (!sim) return undefined; if (animated(l, q)) q = { ...q, t: this.drawn(q).t }; const rest = !!waterIn(l, q.step.id) || !!fireIn(l, q.step.id) || swarmsIn(l, q.step.id).length > 0; if (rest && this.words.sig !== sig) this.words = { sig, own: CLOTH.words(q, l).run }; const { mark, sure, waits } = (this.cloth ??= new ClothWork(this.card)).film(l, q, rest ? this.words.own : sig);
    // Until there is cloth, everything else is drawn without it.
    if (mark) this.bare = 0; else this.bare ||= performance.now(); return { mark: mark || (performance.now() - this.bare > 400 ? 'bare' : ''), all: !rest, sure, waits };
  }
  private words = { sig: '', own: '' }; private bare = 0;
  step(l: ColourNode[], q: Ask, time: number, dt: number) {
    this.made++; if (this.graph !== q.at || !this.at.water || !this.at.fire) { this.graph = q.at; const own = this.partsOf(l, q); /* Changed under way: it is neither what it was nor what it is now. */ for (const k of ['water', 'fire'] as const) if (!this.at[k]) this.made_[k] = own[k]; else if (this.made_[k] !== own[k]) this.made_[k] = ''; }
    if (clothIn(l, q.step.id)) (this.cloth ??= new ClothWork(this.card)).step(l, q, time, dt); else { this.cloth?.drop(); this.cloth = undefined; }
    const u = waterIn(l, q.step.id); if (u) { if (this.at.water < this.made) { this.at.water++; const ask = { ...q, step: { ...q.step, id: u.id } }; (this.water ??= new WaterWork(this.card, u.l, u.sim, ask)).step(u.l, ask, time, dt); } } else if (this.water) { this.water.drop(); this.water = undefined; this.at.water = 0; this.skinned = undefined; this.skinnedAt = -1; }
    const f = fireIn(l, q.step.id); if (f) { if (this.at.fire < this.made) { this.at.fire++; (this.blaze ??= new Blaze(this.card)).step(l, f, time, dt); } } else { this.blaze?.drop(); this.blaze = undefined; this.at.fire = 0; }
    this.fly(l, q, dt);
    // In an export the next drawing is made right when its moment comes, and not in the first picture after that.
    if (q.how === 'exact' && animated(l, q)) { const { rate, before } = SPACE.timing(l, l.find((n) => n.id === q.step.id)!), i = Math.round((time - before) * rate), n = Math.ceil(((i - 2e-3) / rate) * DRAWINGS); if (i >= 0 && Math.floor((n / DRAWINGS) * rate + 1e-3) === i) this.make(q, n, sceneIn(q.at(q.from + n / DRAWINGS), q.step.id)); } }
  /** Particles. They go last, because they fly in the air of the fire and are born on the cloth as these are now. */
  private fly(l: ColourNode[], q: Ask, dt: number) {
    const own = swarmsIn(l, q.step.id); if (!own.length) { this.swarms?.drop(); this.swarms = undefined; return; } const all: Swarm[] = []; for (const { n, seen } of own) { const r = n.ins?.from?.split(':')[0]; all.push(swarmOf(l, n, seen, r ? all.find((x) => x.id === r) : undefined, small() ? 16384 : 131072)); }
    let laid: Thing[] | undefined; const sheets = () => (laid ??= clothIn(l, q.step.id) ? this.worn(l, q, FLAT, true) : []), s = (this.swarms ??= new Swarms(this.renderer.gpu, this.renderer.stage)); s.step(all, dt, { things: () => [...thingsIn(l, q.step.id), ...sheets()], skin: (x) => (x.of === 1 ? [x.thing && thingAlone(l, x.thing)].flatMap((t) => t ?? []) : sheets().filter((t) => t.id.startsWith('cloth'))), look: (x) => x.look && thingAlone(l, x.look), air: this.blaze?.air, pool: () => { const u = waterIn(l, q.step.id); if (!u || !this.water) return undefined; const s = this.water.surface(viewIn(u.l, u.id)); return { far: s.far, n: s.grid.n, t: s.grid.t, h: s.h, size: s.size }; } });
  }
  /** Water as a thing. While a film plays its net may be a picture old, because the graphics card is not kept waiting. */
  private wet(l: ColourNode[], q: Ask, all: Float32Array): Thing[] {
    const u = waterIn(l, q.step.id), { water } = this; if (!u || !water) return []; const v = viewIn(u.l, u.id), k = v.stuff, live = q.how === 'live';
    if (this.skinnedAt !== water.steps || live || (q.how === 'exact' && !this.whole)) { const s = water.surface(v), cells = s.grid.n[0] * s.grid.n[1] * s.grid.n[2], step = cells > (q.how === 'exact' ? 6e7 : small() ? 3e5 : live ? 1.2e6 : 5e6) ? 2 : 1, had = (this.skin ??= new Skin(this.card)).take(s, step, !live || !this.skinned || /* What is kept has to be the water of its own moment. */ !!q.every); if (had) { const l = live ? undefined : water.bubbles?.(); this.skinned = q.how === 'exact' ? { net: l ? holed(had.net, l, l.length > 12000 ? 1 : 2) : had.net } : l ? { net: holed(had.net, l, 0), low: had.low && holed(had.low, l, 0) } : had; } this.skinnedAt = live ? -1 : water.steps; this.whole = q.how === 'exact'; }
    if (!this.skinned?.net.tris.length) return []; const thick = k.murk > 5, t = turned([0, 0, v.body.turn[2] - (bodyOf(l, q.step.id).turn[2])]), stuff: Stuff = k.metal > 0.5 ? { colour: k.body, rough: Math.max(0.04, k.rough), metal: 1 } : thick ? { colour: k.body, rough: 0.5, coat: 1, glow: k.glow } : { colour: k.tint.map((x) => Math.min(1, x)) as V3, rough: Math.max(0, k.rough), clear: 1, bend: k.bend, deep: (k.deep * 5) / 3, glow: k.glow };
    return [{ id: 'water', ...this.skinned, stuff, liquid: true, at: both(all, Float32Array.from([...t[0], ...t[1], ...t[2], 0, 0, 0])) }];
  }
  /** The sheets of a cloth as things, with what they lie on. */
  private worn(l: ColourNode[], q: Ask, all: Float32Array, solids: boolean): Thing[] {
    const sim = clothIn(l, q.step.id), at = sim && this.cloth?.now_(); if (!sim) return []; if (!at) return this.away && this.wore.length ? this.wore : this.under(wornBy(l, sim, clothTiming(l, sim).before), all, solids); const { m, time } = at, look = wornBy(l, sim, time), /* A piece that was only just added is not in the net yet. */ many = Math.min(look.skins.length, m.mesh.size.length), most = Math.max(...m.mesh.size.map((_, i) => { let c = 0; for (let j = 0; j < m.mesh.n; j++) if (m.mesh.of[j] === i) c++; return c; })), level = most > (small() ? 2500 : 9000) ? 1 : (small() ? 1 : 2) + /* The folds at the stitches of quilting are small. */ (q.how === 'exact' && m.mesh.quilts ? 1 : 0), /* While a film plays a sheet of many points is drawn with fewer: smaller triangles than ten points of the screen cost a graphics chip a lot and show nothing. */ few = q.how === 'live' && !m.mesh.quilts && most > (small() ? 700 : 9000), key = few ? 'few' : `${level}`; if (this.fineAs !== key) { this.fineAs = key; let f = this.fines.get(key); if (!f) this.fines.set(key, (f = new Fine(level, few))); this.fine = f; this.nets = []; this.seen = undefined; }
    if (this.seen !== m.x || (!this.away && this.seenAt !== this.made)) {
      this.seen = m.x; this.seenAt = this.made; const anew = [this.fine, this.low].map((f) => f.follow(m.mesh, m.x, m.taut, many, m.sewn)), net = (f: Fine, i: number, had: Net | undefined, fresh: boolean): Net => { const [a, b] = f.parts[i]; return { x: f.x, face: f.face, uv: f.uv, tris: had && !fresh ? had.tris : halves(f.quads, a, b), made: had && !fresh ? had.made : ++this.count, moved: ++this.count }; };
      this.nets = Array.from({ length: many }, (_, i) => ({ net: net(this.fine!, i, this.nets[i]?.net, anew[0] || !this.nets[i]), low: net(this.low, i, this.nets[i]?.low, anew[1] || !this.nets[i]) }));
      if (anew[0] || this.rips.length !== many) { const { torn, size, gap } = m.mesh, { gpu } = this.renderer; gpu.free(...this.rips.slice(many)); this.rips = Array.from({ length: many }, (_, i) => { const f = torn?.length ? fray(torn, i, size[i], gap[i]) : undefined, had = this.rips[i]; if (!f) { gpu.free(had); return undefined; } if (had?.w === f.w && had.h === f.h) { gpu.fill(had, f.d); return had; } gpu.free(had); return gpu.tex(f.w, f.h, 'rg8', { data: f.d }); }); }
    }
    const fits = fitsOf(l, q.step.id); return this.wore = [...look.skins.slice(0, many).map((s, i): Thing => { const { deep, weave, colour, second, back, rough, fuzz, silk, through, sheer, thread, crease, hem } = s, wide = m.mesh.size[i], stuff: Stuff = { colour, second, back, rough, fuzz, silk, through, sheer, thread, crease, hem, high: deep, weave: WEAVES.indexOf(weave), stitch: stitchOf(s), wide, net: s.net, torn: this.rips[i] && { tex: this.rips[i]!, gap: m.mesh.gap[i], fray: s.fray ?? 0.7 }, print: this.printed(i, q.prints?.[i], fits[i], wide) }; return { id: `cloth${i}`, ...this.nets[i], stuff, thin: true, at: all, ...(m.mesh.closed?.[i] ? { convex: true } : {}) }; }).filter((t) => t.net.tris.length > 0), ...this.under(look, all, solids)];
  }
  /** What was seen last. Once cloth has been seen it stays, also when there is none for a moment. */ private wore: Thing[] = [];
  /** What cloth lies on. */
  private under(look: Pick<ReturnType<typeof wornBy>, 'solids' | 'bodies'>, all: Float32Array, solids: boolean): Thing[] {
    return !solids ? [] : [...look.solids.flatMap((s, i): Thing[] => { const key = `${s.kind}/${s.size}`; let net = this.solids.get(key); if (!net) { net = shapeNet(s.kind, s.size.map((x) => Math.max(1e-3, x * 0.995)) as V3); if (!net) return []; if (this.solids.size > 48) this.solids.clear(); this.solids.set(key, net); } const t = turned(s.turn); return [{ id: `solid${i}`, net, stuff: PLASTER, at: both(all, Float32Array.from([...t[0], ...t[1], ...t[2], ...s.pos])) }]; }),
        ...look.bodies.map((b, i): Thing => { const n = b.x.length / 3; let p = this.people[i]; if (p && this.stood[i] === b.at) return { id: `person${i}`, net: p, stuff: { colour: b.colour, rough: 0.45 }, at: all }; this.stood[i] = b.at; if (!p || p.x.length !== n * 4) p = this.people[i] = { x: new Float32Array(n * 4).fill(1), face: new Float32Array(n * 4), tris: halves(b.quads), made: ++this.count, moved: 0 }; for (let k = 0; k < n; k++) for (let e = 0; e < 3; e++) { /* A hair thinner, so that no skin shows between two points of the cloth on it. */ p.x[k * 4 + e] = b.x[k * 3 + e] - b.n[k * 3 + e] * 0.003; p.face[k * 4 + e] = b.n[k * 3 + e]; } this.people[i] = p = { ...p, moved: ++this.count }; return { id: `person${i}`, net: p, stuff: { colour: b.colour, rough: 0.45 }, at: all }; })];
  }
  private printed(i: number, shot: Shot | undefined, how: ReturnType<typeof fitsOf>[number] | undefined, wide: [number, number]): Stuff['print'] {
    if (!shot || !how) return undefined; let p = this.prints[i];
    if (p?.shot !== shot) this.prints[i] = p = bring(this.put, p, shot);
    const a = wide[0] / wide[1] / (shot.w / shot.h), cover = how.fit === 'cover', fit = how.fit === 'stretch' || !(a > 0) ? [1, 1] : a > 1 === cover ? [1, 1 / a] : [a, 1]; return { tex: { ...p.tex, form: 'rgba8' }, fit: [fit[0], fit[1], how.many, 0], cut: how.cut, made: p.made, mean: p.mean };
  }
  private drawing?: { n: number; how: Ask['how']; cloth?: object; worn: Thing[]; wet: Thing[] };
  /** Which drawing is seen at a moment, and when it was made. */
  private drawn(q: Ask, t = q.t) { const n = Math.max(0, Math.floor((t - q.from) * DRAWINGS + 1e-6)); return { n, t: q.from + n / DRAWINGS }; }
  /** An animator makes a new drawing for every second picture of a film, and holds it. Only the camera moves on. Everything in a drawing is from the same moment, the one that it was made for, however late the picture is. */
  private hold(s: Shown, q: Ask) {
    const { n } = this.drawn(q), when = (n: number) => sceneIn(q.at(q.from + Math.max(0, n) / DRAWINGS), q.step.id).scene; this.make(q, n, s); const now = when(n);
    s.scene.things = [...smear(now.things, when(n - 1).things, s.smear), ...this.drawing!.worn, ...this.drawing!.wet]; s.scene.lamps = now.lamps;
  }
  private make(q: Ask, n: number, s: Shown) {
    const had = this.drawing, cloth = this.cloth?.now_()?.m.x, live = q.how === 'live', same = had?.n === n && had.how === q.how; if (same && q.how !== 'still' && (!live || had!.cloth === cloth)) return;
    const l = q.at(q.from + n / DRAWINGS), worn = same && live && had!.cloth === cloth ? had!.worn : this.worn(l, q, s.all, s.solids).map((t) => (t.thin ? { ...t, net: kept(t.net), low: t.low && kept(t.low) } : t)); this.drawing = { n, how: q.how, cloth, worn, wet: same && live ? had!.wet : this.wet(l, q, s.all) };
  }
  private white?: White; private pictures?: Pictures; private put: Put = (had, shot) => bringIn(this.card, had, shot, true);
  /** Foam and flying drops, over the picture of the things. */
  private froth(l: ColourNode[], q: Ask, s: Shown, w: number, h: number, pic: Mine, lined: boolean) {
    const u = waterIn(l, q.step.id), { water, renderer: r } = this, k = u && water ? viewIn(u.l, u.id) : undefined, it = k?.froth && s.scene.things.find((t) => t.liquid); if (!k || !it || !water) { this.white?.drop(); this.white = undefined; return; }
    const { view, far } = r.far(s.scene, w, h, true), me = (this.white ??= new White(this.card)), held = s.look === 'anime' ? JSON.stringify([this.drawn(q).n, w, h, q.how, view, s.scene.lamps]) : ''; if (!held || held !== me.key || !me.done) { const x = me.find(water, k.froth!, { smooth: k.smooth, drop: k.drop, deep: k.stuff.deep }, s.scene, it.at!, view, { ...far, form: 'rgba16' }, { ...pic, form: 'rgba8' }, w, h); me.done = x && r.froth(s.scene, w, h, x.vals as Record<string, Mine>, lined, x.part); me.key = held; } if (me.done) r.onto(s.look === 'painted' ? r.brushed(me.done, w, h, this.drawn(q).n, s.relief) : me.done, w, h, true);
  }
  paint(l: ColourNode[], q: Ask, w: number, h: number): boolean {
    const s = sceneIn(l, q.step.id), { renderer: r } = this, g = this.card.g, own = picsOf(l, q.step.id), first = own.length ? printsOf(l, q.step.id).length : 0, shots = new Map(own.flatMap((x, i) => { const p = q.prints?.[first + i]; return p ? [[x.id, p] as const] : []; })); if (own.length || this.pictures) { this.pictures ??= new Pictures(this.put, (t) => this.card.free(t)); this.pictures.take(shots); s.scene.things = this.pictures.on(s.scene.things); } if (q.how !== 'exact' && !q.ahead) picsFrom(q.step.id, shots); if (s.look === 'anime') this.hold(s, q); else { const came = [...this.worn(l, q, s.all, s.solids), ...this.wet(l, q, s.all)]; s.scene.things.push(...came); if (q.how !== 'exact') brought(q.step.id, came, q.t, q.at, q.ahead); } if (this.swarms) s.scene.things.push(...this.swarms.things(s.all, (x) => x.look && thingAlone(l, x.look), q.how !== 'live', small())); const was = r.version, live = q.how === 'live', { blaze } = this, /* Lines are always as sharp as the picture. While a film plays light is worked out in a smaller one. */ lined = s.look === 'toon' || s.look === 'anime', burns = blaze?.lamp(l, q.step.id, s.scene, s.all, !live, lined), /* The lamps that shine through the smoke are those without its own light, which it has already. */ bare = s.scene, traced = s.look === 'traced'; if (burns && !lined && s.scene.lamps.length < 4) s.scene = { ...s.scene, lamps: [...s.scene.lamps, burns] }; if (blaze) blaze.shade(l, q.step.id, s.all, bare.lamps.length ? r.hides(s.scene, w, h) : undefined); if (blaze && !lined && s.scene.things.some((t) => !t.catch && shiny(t))) s.scene = { ...s.scene, flames: blaze.mirror(l, q.step.id, bare, s.all, live) }; const veil = blaze?.veil(l, q.step.id, s.scene, s.all); if (veil) s.scene = { ...s.scene, veil: s.look === 'anime' ? { ...veil, is: String(this.drawn(q).n) } : veil }; const o = r.paint(s.scene, { look: traced && live && !s.live ? 'real' : s.look, w, h, drawing: Math.floor(q.t * 12 + 1e-6), part: lined && live ? 0.5 : 1, easy: live, swift: live && !q.every, fine: q.how === 'exact', loose: s.loose, relief: s.relief, ...(traced ? (live ? { live: 1, clean: s.clean } : q.how === 'exact' ? { passes: s.passes, clean: s.clean } : { ms: 22, passes: s.passes, clean: s.clean }) : {}) });
    this.open = (traced && !live && !o.done) || cutting(); this.rough = live; if (r.said) this.card.said ||= r.said; r.screen = this.card.screen; r.onto(o.tex, w, h, false, live && !q.every && !lined ? Math.min(0.7, Math.max(0, (across() / Math.max(w, h) - 1.1) * 0.8)) : 0); this.froth(l, q, s, w, h, o.tex, lined); const dust = () => { const { swarms } = this; if (!swarms?.flies) return false; const { view, far, vals } = r.among(s.scene, w, h), t = swarms.draw(s.scene, s.all, view, far, vals, w, h, live || Math.max(w, h) > 2000 ? 1 : 2); if (t) r.onto(s.look === 'painted' ? r.brushed(t, w, h, this.drawn(q).n, s.relief) : t, w, h, true); return !!t; }; if (!blaze) return dust() || was !== r.version;
    const { view, far: f } = r.far(s.scene, w, h, false, lined && burns && !s.rings ? (t) => blaze.even(t, s.all) : undefined), far: Tex = { ...f, form: 'rgba16' }, rings = lined && burns ? blaze.pool(burns, view, far, w, h) : undefined; if (rings) for (let i = 0; i < 2; i++) r.onto({ ...rings, form: 'rgba8' }, w, h, 'light'); const t = blaze.paint(l, q, q.step.id, bare, s.all, view, far, w, h, lined || (s.look === 'painted' ? 'bare' : false), s.look === 'anime' ? this.drawn(q).n : undefined); if (t) r.onto(s.look === 'painted' ? r.brushed({ ...t, form: 'rgba8' }, w, h, this.drawn(q).n, s.relief) : { ...t, form: 'rgba8' }, w, h, true); dust(); return true;
  }
}
