import { SIMS, stands, stillOf } from './stills';
import { allAt, anyMoving } from '../audio/auto';
import type { V3 } from './fire/grid';
import { ready, setEase } from '../audio/devices';
import { EMPTY, Rig, laid, leveled, mixdown, type Loudness, type Project as Desk } from '../audio/mixer';
import { RATE, fade, film, gifOf, song, stillsOf } from './film';
import { wavOf } from '../audio/dsp';
import { deskOf, mixed, routeOf, voicedOf, type Reels } from './sound';
import { getAudioContext } from '../../utils/audioCore';
import { Clock, clamp } from '../media/kit';
import { frameAt } from '../media/open';
import type { Baked, Shot } from './fire/fires';
import { papers } from './cloth/own';
import { isGroup } from './group';
import { Sims } from './water/waters';
import { isFire, showsUsed } from './fire/nodes';
import { Grader, active, deepen, grader, seeThrough, touched } from './grader';
import { NATIVE, drawLook } from './looks';
import { nodeValue, type ColourNode } from './nodes';
import { isRich, lettered, made, nodeOf, roomOf, showOf, told, writeRich } from './words';
import { before, upTo } from './graph';
import { videoBook } from './book';
import { usedIn } from './lines';
import { within } from '../media/links';
import { BLANK, PLAIN, cssFilter, easel, endOf, inside, layerOf, lengthOf, fullOf, placesOf, setOf, shortOf, sizeOf, stackOf, still, wholeOf, type Asset, type AudioItem, type Clip, type Layer, type Place, type Project, type Selection, type TextItem } from './model';
import { isTracking, restsOn, settle, tied } from './follow';
import { feeds } from './feeds';
import { posed, shadowOf } from './depth';

/** The fires of all layers. They burn on when a panel closes, and go when the studio does. */
let fires_: Sims | undefined; export const fires = () => (fires_ ??= new Sims(touched, () => grader().host)); let engines = 0;
let second: Grader | undefined; const helper = () => (second ??= new Grader());
type Playable = HTMLVideoElement | HTMLAudioElement;
/** Where an item is on the picture: its centre and size in pixels, and its turn in degrees. */
export interface Box { x: number; y: number; w: number; h: number; turn: number }
/** What to write, and how. */
export interface Job { what: 'video' | 'gif' | 'frames' | 'sound'; ext: string; short: number; fps: number; bits: number; /** What pictures in a folder are called. */ name?: string; from?: number; to?: number; clear?: boolean; silent?: boolean; loud?: number; /** Bits of a WAV. */ depth?: number }
export interface ExportOptions { short: number; fps: number; mime: string; bits: number }
const PREVIEW = 720, EPS = 1e-4, CARDS = new Map<string, { name: string; c: HTMLCanvasElement }>();
/** The projects of all timelines used in one, at any depth. */
const inside_ = (p: Project, assets: Map<string, Asset>, had = new Set<Project>()): Project[] => { for (const id of usedIn(p)) { const l = assets.get(id)?.line; if (l && !had.has(l)) { had.add(l); inside_(l, assets, had); } } return [...had]; };
const ease = (p: number) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);

/** Plays and draws a project. Each clip has a media element of its own, so two halves of one file can stand at different places. */
export class Engine {
  clock = new Clock();
  playing = false; reverse = false; loop = false; exporting = false; /** Simulations and 3D scenes that are not kept yet are played picture by picture, slower than the film if they have to. Otherwise the film keeps its time and leaves some out. */ every = true; private slow = { ms: 0, lost: 0, back: 0, on: false };
  onState: () => void = () => {};
  private project: Project = BLANK; private places: Place[] = []; private overs: Place[] = []; private total = 0;
  private assets = new Map<string, Asset>();
  /** The picture itself. Panels show copies of it, so any number can be open, or none, and an export still works. */
  /** A clip whose surroundings are wanted: what lies under it is then kept in `below`. */ split = ''; below?: HTMLCanvasElement;
  readonly picture = document.createElement('canvas'); private short = PREVIEW; private watchers = new Set<() => void>();
  private media = new Map<string, Playable>(); private images = new Map<string, HTMLImageElement>(); private gains = new Map<Playable, { g: GainNode; to: AudioNode }>();
  private master?: GainNode; private speakers?: GainNode;
  /** Shows what one node picks out: 1 leaves the rest grey, 2 is black and white. */ peek?: { clip: string; id: string; how: 1 | 2 }; /** Shows a picture from the middle of a graph. */ view?: { clip: string; id: string; /** What goes into the node instead of what comes out. */ into?: boolean }; /** Shows the clips without any colour work. */ before = false;
  private raf = 0; private last = 0; private held = 0; private shown = '';
  /** The sound goes through the mixer of the audio studio. It runs on the sound clock, and the film keeps to it. */
  rig?: Rig; loudness?: Loudness; range: { a: number; b: number } | null = null; private desk: Desk = EMPTY; private voiced = new Set<string>(); private route = new Map<string, string>(); private sig = '';
  /** Whether the mixer sounds. */ private on = false; /** Sound clock minus film clock. */ private zero = 0; /** Where it set off, and whether the film waits there until it can be heard. */ private from = 0; private hold = false; /** When moving knobs were last turned. */ private turned = 0;
  private waiting = false; private begun = -1; private reels: Reels;
  constructor(reels: Reels) { this.reels = reels; }
  /** A timeline used as a clip is drawn by an engine of its own, which is told by this one where it stands. */
  private inner = new Map<string, { e: Engine; turn: number; of: string }>(); private outer?: Engine;
  /** Set from outside for such an engine: how fast it runs, how loud, and whether at all. */ private rate = 1; private gain = 1; private mute = false;
  /** Something was missing in the newest picture, and whether there has been a whole one yet. */ private lacking = false; private good = false;
  private whose = new WeakMap<object, string>();
  private stopExport?: (done: boolean) => void;

  load(project: Project, assets: Map<string, Asset>, desk: Desk) {
    this.adopt(project, assets);
    const sig = laid(desk); this.desk = desk; this.voiced = voicedOf(project, desk); this.route = routeOf(project); if (sig !== this.sig) { this.sig = sig; this.hush(); } this.rig?.sync(allAt(desk, this.clock.t));
    if (this.clock.t > this.total) this.clock.set(this.total);
    if (!this.playing && !this.onPlay) this.draw();
  }
  /** Takes on a project and lets go of films it does not use. */
  private adopt(project: Project, assets: Map<string, Asset>) {
    if (project === this.project && assets === this.assets) return; this.project = project; this.assets = papers.now = assets; settle({ project, assets, size: (x, w, h) => { const g = this.picture.getContext('2d')!; g.save(); const m = this.measure(g, w, h, x); g.restore(); return this.frame(m, x); } }); this.places = placesOf(project.clips); this.overs = stackOf(project.clips).flat(); this.total = endOf(project);
    const used = new Map([...project.clips, ...project.audios].map((x) => [x.id, x.asset])); [...project.clips, ...project.texts, wholeOf(project)].forEach((c) => [...(c.nodes ?? []), ...(c.comp ?? [])].forEach((n) => n.asset && used.set(`${c.id}/${n.id}`, n.asset)));
    for (const [id, el] of this.media) if (used.get(id) !== this.whose.get(el)) this.drop(id, el);
    for (const [id, x] of this.inner) if (used.get(id) !== x.of || !assets.get(x.of)?.line) { x.e.quit(); this.inner.delete(id); }
  }
  /** Draws a timeline that is used as a clip or in a graph, `at` seconds in. `need` is how large its shorter side is seen. */
  private nest(id: string, a: Asset, at: number, live: boolean, rate: number, gain: number, need: number): HTMLCanvasElement | undefined {
    let deep = 0; for (let e = this.outer; e; e = e.outer) deep++; if (deep > 64) return undefined; let x = this.inner.get(id);
    if (!x) {
      if (this.inner.size >= 8) { const idle = [...this.inner].filter(([, y]) => this.turn - y.turn > 3).sort((p, q) => p[1].turn - q[1].turn)[0]; if (idle) { idle[1].e.quit(); this.inner.delete(idle[0]); } }
      x = { e: new Engine(this.reels), turn: 0, of: a.id }; x.e.outer = this; this.inner.set(id, x);
    }
    x.turn = this.turn; const { e } = x; e.adopt(a.line!, this.assets); e.exact = this.exact; e.exporting = this.exporting; e.exactly = this.exactly; e.quality = this.quality; e.playing = live;
    e.rate = this.rate * rate; e.mute = this.mute || !gain; e.gain = this.gain * gain; e.short = this.exporting && need > this.short + 1 ? Math.min(4096, Math.round(2 ** (Math.ceil(Math.log2(need) * 2 - 0.02) / 2))) : this.short;
    e.clock.set(clamp(at, 0, e.total)); e.lacking = false; e.compose(live); if (this.exact === 'find') return e.picture;
    touched(e.picture); if (e.lacking) this.lacking = true; else e.good = true; return e.good || this.exact || this.exporting ? e.picture : undefined;
  }
  /** Stops every film, also those inside timelines. */
  private halt() { this.media.forEach((el) => el.pause()); this.inner.forEach((x) => x.e.halt()); }
  private quit() { this.media.forEach((el, id) => this.drop(id, el)); this.inner.forEach((x) => x.e.quit()); this.inner.clear(); this.images.clear(); this.pages.clear(); }
  /** Draws anew once something has arrived. */
  private again() { if (this.outer) this.outer.again(); else if (!this.playing && !this.exact && !this.lives && !this.onPlay) this.draw(); }
  private top(): Engine { return this.outer?.top() ?? this; }
  /** The film the picture hangs on now. */
  private lead(): Playable | undefined { const at = this.places[this.index(this.clock.t)]; if (!at) return undefined; const x = this.inner.get(at.clip.id); return x ? x.e.lead() : this.media.get(at.clip.id); }
  /** Whether a film or picture for the frame that is wanted is still on its way. */
  private finding(): boolean { return fires().finding || [...this.media.values()].some((el) => el instanceof HTMLVideoElement && !el.error && (el.seeking || (el.readyState < 2 && el.currentTime > 0))) || [...this.images.values()].some((i) => !i.complete) || [...this.inner.values()].some((x) => x.turn === this.turn && x.e.finding()); }
  /** A clip that comes soon finds its first frame before its turn. */
  private ahead(clip: Clip) {
    const a = this.assets.get(clip.asset); if (a?.line) { const x = this.inner.get(clip.id); if (x && !x.e.lacking && Math.abs(x.e.clock.t - clip.from) < 0.03) x.turn = this.turn; else this.nest(clip.id, a, clip.from, false, clip.speed, 0, this.short); return; }
    const el = this.element(clip, 'video')!; if (!el.seeking && el.paused && Math.abs(el.currentTime - clip.from) > 0.03) el.currentTime = clip.from;
  }
  /** Starts the mixer. Without it, films still play their own sound. */
  async boot() { this.gone = false; const ctx = getAudioContext(); await ready(ctx); if (this.gone || this.rig) return; this.rig = new Rig(ctx, true, this.out()); this.rig.loud!.port.onmessage = (e) => { this.loudness = e.data as Loudness; }; this.rig.sync(allAt(this.desk, this.clock.t)); }
  private gone = false;
  get loud() { return this.loudness; }
  resetLoud() { this.loudness = undefined; this.rig?.loud?.port.postMessage('reset'); }
  stop() { this.pause(); }
  private hush() { this.on = false; this.rig?.hush(); }
  /** Lets the mixer sound from `t` on. At the start the film waits for it, later it sets off a little ahead so the picture never stops. */
  private strike(t: number, first: boolean) {
    const ctx = getAudioContext(), rig = this.rig!; rig.settle(); rig.hush(); const lead = 0.04 + rig.late / ctx.sampleRate, from = first ? t : t + lead, at = ctx.currentTime + 0.04, now = allAt(this.desk, from);
    rig.sync(now); this.zero = at - from + rig.late / ctx.sampleRate; rig.start(now, from, at); this.from = from; this.hold = first; this.turned = 0; this.on = true;
  }
  /** Where the film should be by the sound clock, given where it would go by itself. */
  private heard(t: number, dt: number): number {
    const ctx = getAudioContext(); if (!this.rig || ctx.state !== 'running' || this.waiting || !this.voiced.size) { if (this.on) this.hush(); return t; }
    if (!this.on) { if (!dt) return t; const first = this.fresh; this.fresh = false; this.strike(first ? this.clock.t : t, first); return first ? this.clock.t : t; }
    const s = ctx.currentTime - this.zero; if (this.hold) { if (s < this.from) return this.clock.t; this.hold = false; }
    if (!dt) { if (s - t > 0.09) this.hush(); return t; }
    return Math.abs(s - t) > 0.09 ? Math.max(0, s) : t + (s - t) * 0.05;
  }
  private fresh = false;
  private knobs() {
    if (!this.on || !anyMoving(this.desk)) return; const now = getAudioContext().currentTime; if (now - this.turned < 0.012) return;
    setEase(this.turned ? Math.min(0.08, (now - this.turned) * 0.6) : 0); this.rig!.move(this.desk, Math.max(this.from, now + 0.012 - this.zero + this.rig!.late / getAudioContext().sampleRate)); setEase(0); this.turned = now;
  }
  /** Calls back after every new picture, and once right away. */
  watch(on: () => void) { this.watchers.add(on); on(); return () => { this.watchers.delete(on); }; }
  /** Keeps a canvas showing the picture. */
  show(view: HTMLCanvasElement) {
    const g = view.getContext('2d')!;
    return this.watch(() => { const { w, h } = sizeOf(this.project, PREVIEW, 2560); if (view.width !== w || view.height !== h) { view.width = w; view.height = h; } g.clearRect(0, 0, w, h); g.drawImage(this.picture, 0, 0, w, h); });
  }

  seek(t: number) { if (this.exporting) return; this.clock.set(clamp(t, 0, this.total)); this.last = performance.now(); if (this.playing) this.hush(); else if (!this.onPlay) this.draw(); }
  toggle() { if (this.exporting) return; if (this.playing) this.pause(); else this.play(false); }
  toggleReverse() { if (this.exporting) return; if (this.playing && this.reverse) this.pause(); else this.play(true); }
  /** Set where nothing is played from here to there, as in the live studio. */ onPlay?: () => void;
  play(reverse = false) {
    if (this.onPlay) { this.onPlay(); return; }
    if (this.total <= 0) return;
    if (this.playing) { if (this.reverse === reverse) return; this.pause(); }
    this.reverse = reverse;
    const lo = this.range && !this.stopExport ? Math.min(this.range.a, this.total) : 0, hi = this.range && !this.stopExport ? Math.min(this.range.b, this.total) : this.total;
    if (!reverse && this.clock.t >= this.total - 0.02) this.clock.set(lo);
    if (reverse && this.clock.t <= lo + 0.02) this.clock.set(hi);
    if (!reverse) void getAudioContext().resume();
    this.playing = true; this.shown = ''; this.last = performance.now(); this.held = 0; this.begun = -1; this.waiting = !reverse; this.slow = { ms: 0, lost: 0, back: 0, on: false }; this.fresh = !reverse; this.raf = requestAnimationFrame(this.tick); this.onState();
  }
  /** Ends all sound at once. A film that came to its end by itself may ring out. */
  pause(rings = false) {
    if (!this.playing) return; cancelAnimationFrame(this.raf); if (rings) this.hush(); else { this.on = false; this.rig?.silence(); } this.playing = false; this.reverse = false; this.halt(); this.onState(); this.draw();
  }
  /** Lets go of everything before another project comes. */
  clear(t = 0) { this.stopExport?.(false); this.pause(); this.quit(); if (!this.outer && !this.guest) fires_?.quit(); easel.clear?.(); this.shown = ''; this.view = this.peek = undefined; this.range = null; this.total = Math.max(this.total, t); this.clock.set(t); }
  /** Leaving the studio. */
  dispose() { this.late?.(); this.late = undefined; this.gone = true; this.stopExport?.(false); this.pause(); this.halt(); if (!this.outer && !this.guest) fires_?.quit(); const rig = this.rig; if (!rig) return; rig.quit(); this.rig = undefined; }

  private tick = (now: number) => {
    if (!this.playing) return;
    let dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    if (this.reverse) {
      const start = this.range && !this.stopExport ? Math.min(this.range.a, this.total) : 0, end = this.range && !this.stopExport ? Math.min(this.range.b, this.total) : this.total;
      let t = this.clock.t - dt;
      if (t <= start) {
        if (!this.loop) { this.clock.set(start); this.pause(); return; }
        t = end; this.shown = ''; this.halt();
      }
      this.clock.set(t); this.draw(); this.raf = requestAnimationFrame(this.tick); return;
    }
    // The clock waits a moment for a clip that is still finding its place, so its first frames are not lost.
    const at = this.places[this.index(this.clock.t)], el = this.lead();
    if (el && at && this.shown === at.clip.id && !el.ended && (el.seeking || el.readyState < 2) && this.held < 1.5) { this.held += dt; dt = 0; } else if (dt) this.held = Math.max(0, this.held - dt);
    // At the very start it waits until the clip is really running, so picture and sound set off together.
    if (this.waiting) { if (this.held < 0.5 && getAudioContext().state !== 'running') { this.held += dt; dt = 0; } else if (el instanceof HTMLVideoElement && this.held < 0.6 && (this.begun < 0 || el.paused || el.currentTime <= this.begun + 0.002)) { if (this.begun < 0 || el.seeking) this.begun = el.currentTime; this.held += dt; dt = 0; } else { this.waiting = false; this.held = 0; dt = 0; } }
    const was = this.clock.t; let t = this.paced(was, dt); this.knobs(); const end = this.range && !this.stopExport ? Math.min(this.range.b, this.total) : this.total;
    if (this.loop && this.range && !this.stopExport && was < end && t >= end && end < this.total) { t = Math.min(this.range.a, end); this.shown = ''; this.hush(); this.fresh = true; this.halt(); }
    if (t >= this.total) {
      if (this.stopExport) { this.clock.set(this.total); this.draw(); const stop = this.stopExport; this.stopExport = undefined; setTimeout(() => stop(true), 150); this.pause(true); return; }
      if (!this.loop) { this.clock.set(this.total); this.pause(true); return; }
      t = this.range && !this.stopExport ? Math.min(this.range.a, this.total) : 0; this.shown = ''; this.hush(); this.fresh = true; this.halt();
    }
    this.clock.set(t); fires_?.begin(); this.draw(true); this.raf = requestAnimationFrame(this.tick);
  };
  /** Where the film goes next. It keeps to its time, as long as what plays is kept or made nearly fast enough. Where making a picture takes longer than a quarter more than it has, the film goes on by one picture at a time. There it is silent, because sound would come in shreds, and videos are set to each picture. */
  private paced(was: number, dt: number): number {
    const s = this.slow, how = this.every && !this.stopExport && !this.outer ? (fires_?.pace ?? 0) : 0, one = 1 / setOf(this.project).fps; if (how === 1 && dt) s.ms = s.ms ? s.ms * 0.8 + dt * 0.2 : dt; if (how) s.back = 0; else s.back += dt;
    if (s.on && s.back > 0.35) { Object.assign(s, { ms: 0, lost: 0, on: false }); this.fresh = true; } if (!how || (how === 1 && !s.on && s.ms <= one * 1.25)) { s.lost = Math.max(0, s.lost - dt * 0.2); if (!s.on) return this.heard(was + dt, dt); return was + Math.min(dt, one); }
    const t = how === 2 ? was : Math.min(was + dt, (Math.floor(was / one + 1e-3) + 1) * one); s.lost += dt - (t - was); if (!s.on && s.lost > 0.12) { s.on = true; this.hush(); this.halt(); } return s.on ? t : this.heard(t, dt);
  }

  private index(t: number) { const k = Math.min(t, this.total - EPS); return this.places.findIndex((p) => k >= p.start && k < p.end); }

  private seen = new Map<Playable, number>(); private turn = 0;
  private drop(id: string, el: Playable) { el.onseeked = el.onloadeddata = null; el.pause(); el.removeAttribute('src'); el.load(); this.gains.get(el)?.g.disconnect(); this.gains.delete(el); this.seen.delete(el); this.media.delete(id); }
  private element(item: Clip | AudioItem, kind: 'video' | 'audio'): Playable | undefined {
    const had = this.media.get(item.id); if (had) { this.seen.set(had, this.turn); return had; }
    // A device can only keep so many films open, so those that have not been needed for longest are closed.
    const most = this.outer ? 6 : 14; if (this.media.size >= most) { const idle = [...this.media].filter(([, el]) => el.paused && this.turn - (this.seen.get(el) ?? 0) > 3).sort((a, b) => (this.seen.get(a[1]) ?? 0) - (this.seen.get(b[1]) ?? 0)); idle.slice(0, this.media.size - most + 1).forEach(([id, el]) => this.drop(id, el)); }
    const a = this.assets.get(item.asset); if (!a) return undefined;
    const el = document.createElement(kind) as Playable; el.preload = 'auto'; if (el instanceof HTMLVideoElement) el.playsInline = true;
    el.src = a.url; el.onseeked = el.onloadeddata = () => { this.keep(el); this.again(); };
    this.whose.set(el, item.asset); this.media.set(item.id, el); this.seen.set(el, this.turn); return el;
  }
  private last_ = new WeakMap<object, { c: HTMLCanvasElement; at: number }>();
  /** Remembers what a film shows. While it looks for another place it has no picture of its own, and that would be black. */
  private keep(el: Playable) {
    if (!(el instanceof HTMLVideoElement) || this.exact || this.exporting || el.seeking || el.readyState < 2 || !el.videoWidth) return; const had = this.last_.get(el); if (had?.at === el.currentTime) return;
    const k = Math.min(1, 1920 / Math.max(el.videoWidth, el.videoHeight)), w = Math.max(1, Math.round(el.videoWidth * k)), h = Math.max(1, Math.round(el.videoHeight * k)), x = had ?? { c: document.createElement('canvas'), at: 0 }; if (x.c.width !== w || x.c.height !== h) { x.c.width = w; x.c.height = h; }
    const g = x.c.getContext('2d')!; g.globalCompositeOperation = 'copy'; g.drawImage(el, 0, 0, w, h); x.at = el.currentTime; touched(x.c); this.last_.set(el, x);
  }
  /** What a film shows now, or showed last. */
  private shot(el: HTMLVideoElement): HTMLVideoElement | HTMLCanvasElement | undefined { return el.readyState >= 2 && (!el.seeking || this.exact) ? el : this.exact || this.exporting ? undefined : this.last_.get(el)?.c; }
  private still = new WeakSet<object>();
  private late?: () => void;
  /** `px` is how long the longer side of a design is drawn, and `paper` whether it shows the colour of its page. */
  private image(a: Asset, at = 0, px = 1280, paper = false): HTMLImageElement | HTMLCanvasElement | undefined {
    if (a.design) { const top = this.top(); top.late ??= easel.watch?.(() => { if (!top.playing && !top.exporting) top.draw(); }); return easel.draw?.(a.design, at, px, paper); }
    if (a.moving) { const c = frameAt(a.moving, at); if (!this.still.has(c)) { this.still.add(c); touched(c); } return c; }
    let img = this.images.get(a.id); if (!img) { img = new Image(); img.onload = () => this.again(); img.src = a.url; this.images.set(a.id, img); if (a.deep) deepen(img, a.deep); }
    return img.complete && img.naturalWidth ? img : undefined;
  }
  private out(): GainNode {
    if (this.outer) return this.outer.out(); if (this.master) return this.master; const ctx = getAudioContext(), m = (this.master = ctx.createGain()); m.channelCount = 2; m.channelCountMode = 'explicit'; this.speakers = ctx.createGain(); m.connect(this.speakers).connect(ctx.destination); return m;
  }
  /** Sends an element's sound through the mixer, where it can be louder than the file and be recorded. */
  private voice(el: Playable, volume: number, id: string) {
    volume *= this.gain; const quiet = this.mute || this.voiced.has(id) || !volume, had = this.gains.get(el); if (el.muted !== quiet) el.muted = quiet; if (quiet && !had) return;
    const ctx = getAudioContext(), to = this.rig?.strips.get(this.route.get(id) ?? '')?.clips ?? this.out(); let x = had;
    if (!x) { x = { g: ctx.createGain(), to }; ctx.createMediaElementSource(el).connect(x.g).connect(to); this.gains.set(el, x); } else if (x.to !== to) { x.g.disconnect(); x.g.connect(to); x.to = to; }
    x.g.gain.value = quiet ? 0 : volume;
  }

  private follow(el: Playable, target: number, speed: number, volume: number, live: boolean, fresh: boolean, id = '') {
    if (!live || this.slow.on) { const to = this.exact ? target + 0.004 : target; if (!el.paused) el.pause(); if (!el.seeking && Math.abs(el.currentTime - to) > (this.exact ? 5e-4 : 0.02)) { this.keep(el); el.currentTime = to; } return; } // A hair later, so that rounding never picks the frame before.
    if (this.outer) { speed = clamp(speed * this.rate, 0.0625, 16); fresh ||= el.paused; }
    this.voice(el, volume, id); const late = target - el.currentTime, far = !el.seeking && Math.abs(late) > (fresh ? 0.05 : 0.25);
    // A little behind or ahead is made up by running slightly faster or slower; a jump would be heard and seen.
    const pull = fresh || far || el.paused || Math.abs(late) < (el.playbackRate === speed ? 0.03 : 0.012) ? 1 : 1 + clamp(Math.round(late * 75) / 50, -0.08, 0.08), rate = speed * pull; if (el.playbackRate !== rate) el.playbackRate = rate;
    if (far) { this.keep(el); el.currentTime = target; }
    if (el.paused && !el.ended) void el.play().catch(() => undefined);
  }

  /** How large a design is drawn: as large as it is seen, in steps, so that a slow zoom does not draw it anew each time. */
  private reach(c: Clip, a: Asset) { const { width: W, height: H } = this.picture, k = (c.fill ? Math.max : Math.min)(W / a.w, H / a.h) * c.scale, px = Math.max(a.w, a.h) * k; return Math.min(4096, Math.ceil(2 ** (Math.ceil(Math.log2(Math.max(64, px)) * 2 - 0.02) / 2))); }

  /** The picture of a clip `local` seconds after its start, or undefined while it loads. */
  private source(clip: Clip, local: number, live: boolean, hold = false): { src: CanvasImageSource; w: number; h: number } | undefined {
    const a = this.assets.get(clip.asset); if (!a) return undefined; const fed = this.fed_(a); if (fed !== false) return fed;
    if (a.kind === 'image') { const src = this.image(a, clip.from + local * clip.speed, this.reach(clip, a), clip.paper ?? clip.over === undefined); if (!src && !this.images.get(a.id)?.complete) this.lacking = true; return src && (a.design ? { src, w: src.width, h: src.height } : { src, w: a.w, h: a.h }); }
    const loud = clip.muted || this.project.quiet ? 0 : clip.volume * fade(local, lengthOf(clip), clip.fadeIn, clip.fadeOut);
    if (a.line) { const { width: W, height: H } = this.picture, at = clamp(clip.from + local * clip.speed, clip.from, Math.max(clip.from, Math.min(clip.to, a.duration) - 0.001)), src = this.nest(clip.id, a, at, live && !hold, clip.speed, this.voiced.has(clip.id) ? 0 : loud, Math.min(a.w, a.h) * (clip.fill ? Math.max : Math.min)(W / a.w, H / a.h) * clip.scale); return src && { src, w: src.width, h: src.height }; }
    const el = this.element(clip, 'video') as HTMLVideoElement | undefined; if (!el) return undefined;
    const target = clamp(clip.from + local * clip.speed, clip.from, Math.max(clip.from, Math.min(clip.to, a.duration) - 0.03));
    if (hold && !this.exact) { if (!el.paused) el.pause(); if (!el.seeking && Math.abs(el.currentTime - target) > (live ? 0.3 : 0.02)) { this.keep(el); el.currentTime = target; } }
    else this.follow(el, target, clip.speed, loud, live, clip.over === undefined ? this.shown !== clip.id : el.paused, clip.id);
    const src = this.shot(el); if (!src && !el.error) this.lacking = true; return src && { src, w: el.videoWidth || src.width, h: el.videoHeight || src.height };
  }

  /** A layer's picture as it is, for panels that measure it. */
  raw(clip: Layer): { src: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement; w: number; h: number } | undefined {
    if ('text' in clip) { const its = inside(this.project, { kind: 'text', id: clip.id }), { w, h } = sizeOf(this.project, PREVIEW, 2560), x = its ? still(clip, its.of(this.clock.t)) : clip; return this.sheet(x, this.measure(this.picture.getContext('2d')!, w, h, x), Infinity, its ? its.of(this.clock.t) : 1); }
    if (!('asset' in clip)) return { src: this.plain ?? this.picture, w: this.picture.width, h: this.picture.height };
    const a = this.assets.get(clip.asset); if (!a) return undefined; const fed = this.fed_(a); if (fed !== false) return fed; if (a.kind === 'image') { const c = clip as Clip, src = this.image(a, inside(this.project, { kind: 'clip', id: c.id })?.of(this.clock.t) ?? c.from, a.design && this.reach(c, a), c.paper ?? c.over === undefined); return src && (a.design ? { src, w: src.width, h: src.height } : { src, w: a.w, h: a.h }); }
    if (a.line) { const src = this.inner.get(clip.id)?.e.picture; return src && { src, w: src.width, h: src.height }; }
    const el = this.media.get(clip.id); const src = el instanceof HTMLVideoElement ? this.shot(el) : undefined; return src && { src, w: (el as HTMLVideoElement).videoWidth || src.width, h: (el as HTMLVideoElement).videoHeight || src.height };
  }
  /** The picture of the file a source node brings in. A film in it runs along with the clip, over and over. */
  private feeder = (clip: Layer, local?: number, live = false) => (n: ColourNode, how?: { w: number; h: number; picture?: Shot; looks?: Shot[]; behind?: Shot; prints?: (Shot | undefined)[] }) => {
    if (n.group?.fire) return fires().ask({ ...this.fireOf(clip), goes: how && this.goes(clip, how), step: n.group.fire, t: this.when_(clip, local), w: how?.w ?? 1, h: how?.h ?? 1, picture: how?.picture, looks: how?.looks, behind: how?.behind, prints: how?.prints, under: how?.behind && local !== undefined && 'over' in clip && clip.over !== undefined ? this.picture : undefined, how: local === undefined || !how ? 'look' : this.exact || this.exactly ? 'exact' : live ? 'live' : 'still', again: () => this.again() });
    const a = n.asset ? this.assets.get(n.asset) : undefined; if (!a || a.kind === 'audio') return undefined; const fed = this.fed_(a); if (fed !== false) return fed?.src; if (a.kind === 'image') return this.image(a, nodeValue(n, 's.hold') > 0.5 ? nodeValue(n, 's.at') : Math.max(0, (local ?? 0) * nodeValue(n, 's.speed') - nodeValue(n, 's.late')), this.exporting ? Math.min(4096, Math.max(this.picture.width, this.picture.height)) : 1280); const id = `${clip.id}/${n.id}`; if (a.line) return this.inner.get(id)?.e.picture; const el = this.element({ id, asset: a.id } as Clip, 'video') as HTMLVideoElement | undefined; if (!el) return undefined;
    if (local !== undefined) { this.fed.add(id); const { at, fast, hold } = this.when(n, a, clip, local); this.follow(el, at, Math.min(16, Math.max(0.0625, fast)), 0, live && !hold, el.paused); } return this.shot(el);
  };
  private readonly me = ++engines; private burning = new WeakMap<Layer, { /** What it was made for, where it hangs on something else in the project. */ of?: Project; moving: unknown; at: (t: number) => ColourNode[] }>();
  /** The moment of a layer in the time its keyframes are in. */
  private when_(x: Layer, local = 0) { return 'asset' in x ? x.from + local * x.speed : local; }
  /** How a layer is carried over the picture, for a fire in it that feels that. */
  private goes(x: Layer, s: { w: number; h: number }): ((t: number) => V3) | undefined {
    const raw = layerOf(this.project, x.id); if (!raw || !('x' in raw) || !raw.nodes?.some((n) => (n.v['s.firesim.feel'] ?? 0) > 0) || (!['x', 'y'].some((k) => raw.keys?.[k] || raw.fns?.[k] || raw.drives?.[k]) && !raw.nodes.some((n) => n.op === 'goes'))) return undefined; const W = this.picture.width, H = this.picture.height;
    return (t) => { const v = still(raw as Clip, t), a = 'asset' in raw && this.assets.get(raw.asset as string), h = a ? a.h * (v.fill ? Math.max : Math.min)(W / a.w, H / a.h) * v.scale : s.h; const k = Math.max(1, h * (v.nodes ?? []).reduce((q, n) => (n.fx === 'xform' && !n.off && !n.within ? q * (n.v['f.xform.zoom'] ?? 1) : q), 1)); return [(v.x * W) / k, (v.y * H) / k, 0]; };
  }
  /** What a fire has to know about its layer. A film that was cut in two burns on in its second half, for as long as it takes to look the same. */
  fireOf(clip: Layer) {
    const raw = layerOf(this.project, clip.id) ?? clip; let k = this.burning.get(raw); const hangs = tied(raw);
    if (!k || (hangs && k.of !== this.project)) { const own = new Set([...fullOf(raw).filter(isFire), ...(raw.nodes ?? []).filter((n) => isGroup(n) || isTracking(n))].map((n) => n.id)), feels = (raw.nodes ?? []).some((n) => (n.v['s.firesim.feel'] ?? 0) > 0), mine = (o?: object) => Object.entries(o ?? {}).filter(([id]) => own.has(id.split(':')[1]) || (feels && (id === 'x' || id === 'y'))), keys = [mine(raw.keys), mine(raw.fns)], drives = mine(raw.drives), moving = keys.some((l) => l.length) || drives.length || hangs ? [...keys, drives, drives.length ? [raw.nums, raw.drives, raw.keys, raw.fns] : 0, ...(hangs ? [restsOn(raw)] : [])] : undefined, rest = moving ? undefined : fullOf(raw); let last: { t: number; l: ColourNode[] } | undefined; k = { ...(hangs && { of: this.project }), moving, at: (t) => { if (rest) return rest; if (last?.t !== t) last = { t, l: fullOf(still(raw, t)) }; return last.l; } }; this.burning.set(raw, k); }
    return { layer: `${this.kin && raw.nodes && !raw.nodes.some((n) => n.op && SIMS.has(n.op)) ? this.kin : this.me}/${raw.id}`, from: Math.max(0, this.when_(raw) - 6), till: 'asset' in raw ? raw.to : 'duration' in raw ? raw.duration : undefined, fps: setOf(this.project).fps, every: this.every, stuff: 'text' in raw ? JSON.stringify([raw.text, raw.font, raw.size, raw.align, raw.outline, raw.box, raw.weight, raw.italic, raw.letter, raw.line]) : 'asset' in raw ? (raw.asset as string) : '', moving: k.moving, at: k.at, long: 'asset' in raw ? this.assets.get(raw.asset as string)?.duration : 'text' in raw ? (raw.duration as number) : undefined };
  }
  /** Where the film of a source node stands. It starts over at its end. */
  private when(n: ColourNode, a: Asset, clip: Layer, local: number) {
    const long = Math.max(0.1, a.duration - 0.05), fast = nodeValue(n, 's.speed') * ('speed' in clip ? clip.speed : 1), held = nodeValue(n, 's.hold') > 0.5, late = nodeValue(n, 's.late'), at = held ? Math.max(0, late + nodeValue(n, 's.at')) : local * fast - late; return { at: ((at % long) + long) % long, fast, hold: held || fast < 0.06 };
  }
  /** Timelines in a graph are drawn before the graph runs, because they may have graphs of their own. */
  private feedLines(x: Layer, local: number, live: boolean) {
    for (const n of [...(x.nodes ?? []), ...(x.comp ?? [])]) { const a = n.kind === 'source' && n.asset ? this.assets.get(n.asset) : undefined; if (!a?.line) continue; const w = this.when(n, a, x, local); this.nest(`${x.id}/${n.id}`, a, w.at, live && !w.hold, w.fast, 0, this.short); }
  }
  private feedAll(x: Layer, local: number) { this.feedLines(x, local, false); for (const n of x.nodes ?? []) if (n.baked) for (const show of Object.keys(n.baked.shows) as (keyof typeof n.baked.shows)[]) fires().ask({ ...this.fireOf(x), step: { id: n.id, show, pics: [] }, t: this.when_(x, local), w: 1, h: 1, how: 'look', again: () => {} }); const of = this.feeder(x, local); [...(x.nodes ?? []), ...(x.comp ?? [])].forEach((n) => n.kind === 'source' && of(n)); }
  private fed = new Set<string>();
  /** A small copy of a clip's picture after the given nodes. */
  small(clip: Layer, nodes: ColourNode[], max: number, into = document.createElement('canvas')): HTMLCanvasElement | null {
    const s = this.raw(clip); if (!s) return null; const k = Math.min(1, max / Math.max(s.w, s.h)), w = Math.max(1, Math.round(s.w * k)), h = Math.max(1, Math.round(s.h * k)), out = active(nodes) ? (helper().feed = this.feeder(clip), helper()).run(s.src, w, h, nodes, this.clock.t) : null;
    if (into.width !== w || into.height !== h) { into.width = w; into.height = h; } const g = into.getContext('2d', { willReadFrequently: true })!; g.clearRect(0, 0, w, h); g.drawImage(out ?? s.src, 0, 0, w, h); return into;
  }
  /** Whether scenes in space where nothing moves are drawn once and then kept, whoever shows them next. A show has many pictures of the same scene at once. */ rests = false;
  /** One name for several of these that show the same layers, so that a scene in space is built once for all of them. What is simulated has a clock of its own and is never shared. */ kin = '';
  /** One of several that are there at once. When it goes the scenes of the others stay. */ guest = false;
  /** Runs a clip's colour nodes over its picture, as large as it is shown. */
  private graded(clip: Layer, s: { src: CanvasImageSource; w: number; h: number }, k: number, local: number, live: boolean): CanvasImageSource {
    const view = this.view?.clip === clip.id && !this.exporting ? this.view.id : ''; if (!clip.nodes && !clip.comp && this.peek?.clip !== clip.id) return s.src; const peek = this.peek?.clip === clip.id && !this.exporting ? this.peek : undefined; let l = this.before && !this.exporting ? [] : fullOf(clip); if (view && l.some((n) => n.id === view)) l = this.view!.into ? before(l, view) : upTo(l, view); if (!peek && !active(l)) return s.src;
    const q = Math.min(1, k, 4096 / Math.max(s.w, s.h)) * (this.exporting || this.exactly ? 1 : this.quality); this.feedLines(clip, local, live); grader().feed = this.feeder(clip, local, live); grader().exact = !!this.exact; grader().back = () => this.top().again(); const under = this.rests && 'asset' in clip ? this.assets.get(clip.asset as string) : undefined, plain_ = under?.kind === 'image' && !under.moving && !under.live && !under.line ? under : undefined, calm = this.rests && !peek && !view && !this.before && !this.exporting && clip.nodes && plain_ && stands(clip) ? stillOf(clip.nodes, `${plain_.id}${plain_.url.slice(-36)}`, Math.round(s.w * q), Math.round(s.h * q)) : undefined; if (calm?.c && !calm.due) return calm.c;
    const out = grader().run(s.src as TexImageSource, s.w * q, s.h * q, l, this.clock.t, peek); if (calm && out) calm.see(out); return out ?? s.src;
  }

  private paint(g: CanvasRenderingContext2D, W: number, H: number, raw: Clip, local: number, live: boolean, hold = false, how: { alpha?: number; dx?: number; dy?: number; zoom?: number } = {}) {
    let clip = still(raw, raw.from + local * raw.speed); const { stage } = this.project; if (stage) clip = posed(clip, stage, this.at); const s = this.source(clip, local, live, hold); if (this.exact === 'find') { this.feedAll(clip, local); return; } if (!s) return; if ((this.before && !this.exporting) || this.peek?.clip === clip.id) clip = { ...clip, grade: PLAIN };
    const k = (clip.fill ? Math.max : Math.min)(W / s.w, H / s.h) * clip.scale * (how.zoom ?? 1), w = s.w * k, h = s.h * k, u = Math.min(W, H) / 720;
    s.src = this.graded(clip, s, k, local, live);
    const alpha = clamp((how.alpha ?? 1) * fade(local, lengthOf(clip), clip.fadeIn, clip.fadeOut), 0, 1);
    const over = clip.over !== undefined, loose = over || clip.paper === false || !!this.assets.get(clip.asset)?.line || seeThrough(clip.nodes) || seeThrough(clip.comp);
    if (this.project.back === 'blur' && !over && !(this.exporting && this.clear_)) {
      const c = Math.max(W / s.w, H / s.h) * 1.15; const x = (W - s.w * c) / 2 + (how.dx ?? 0) * W, y = (H - s.h * c) / 2 + (how.dy ?? 0) * H, px = Math.round(28 * u); g.save(); g.globalAlpha = alpha;
      if (NATIVE) { g.filter = `blur(${px}px) brightness(.7)`; g.drawImage(s.src, x, y, s.w * c, s.h * c); } else drawLook(g, s.src, x, y, s.w * c, s.h * c, { ...PLAIN, brightness: 0.7 }, px); g.restore();
    }
    const dark = stage && shadowOf(clip, stage); if (dark) { const holes = seeThrough(clip.nodes) || seeThrough(clip.comp) || clip.paper === false || !!this.assets.get(clip.asset)?.line, still_ = holes ? '' : this.assets.get(clip.asset)?.kind === 'image' ? clip.asset : 'box'; g.save(); g.globalAlpha = alpha * clip.opacity; this.shaded(g, clip.id, still_ && `${still_}|${Math.round(w)}|${Math.round(h)}`, dark, Math.min(W, H), W / 2 + (clip.x + (how.dx ?? 0)) * W, H / 2 + (clip.y + (how.dy ?? 0)) * H, (clip.rotation * Math.PI) / 180, w, h, still_ === 'box' ? undefined : s.src, clip.flipX, clip.flipY); g.restore(); }
    g.save(); g.translate(W / 2 + (clip.x + (how.dx ?? 0)) * W, H / 2 + (clip.y + (how.dy ?? 0)) * H); g.rotate((clip.rotation * Math.PI) / 180); g.scale(clip.flipX ? -1 : 1, clip.flipY ? -1 : 1);
    g.globalAlpha = alpha * clip.opacity; if (over && clip.mix) g.globalCompositeOperation = clip.mix;
    if (loose && (clip.grade.warmth || clip.grade.vignette)) { g.drawImage(this.tinted(clip, s.src, Math.max(1, Math.round(w)), Math.max(1, Math.round(h)), u), -w / 2, -h / 2, w, h); g.restore(); return; }
    if (NATIVE) { g.filter = cssFilter(clip.grade, u); g.drawImage(s.src, -w / 2, -h / 2, w, h); g.filter = 'none'; } else drawLook(g, s.src, -w / 2, -h / 2, w, h, clip.grade, clip.grade.blur * u);
    if (clip.grade.warmth) { g.globalAlpha *= Math.abs(clip.grade.warmth) * 0.6; g.globalCompositeOperation = 'soft-light'; g.fillStyle = clip.grade.warmth > 0 ? '#ff8a00' : '#0084ff'; g.fillRect(-w / 2, -h / 2, w, h); }
    g.restore();
    if (clip.grade.vignette) {
      const v = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.hypot(W, H) * 0.56); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${clip.grade.vignette * 0.85 * alpha})`); g.fillStyle = v; g.fillRect(0, 0, W, H);
    }
  }

  private casts = new Map<string, { c: HTMLCanvasElement; key: string }>();
  /** Lays a shadow under a layer. It is kept small, as nobody sees the fine parts of something soft, and made anew only when the layer looks different. Without a `key` that is each time. */
  private shaded(g: CanvasRenderingContext2D, id: string, key: string, s: NonNullable<ReturnType<typeof shadowOf>>, short: number, x: number, y: number, turn: number, w: number, h: number, src?: CanvasImageSource, flipX = false, flipY = false) {
    const soft = Math.max(1, s.soft * short), by = Math.min(8, Math.max(1, soft / 5)), pad = soft * 1.6, W = Math.max(2, Math.ceil((w + pad * 2) / by)), H = Math.max(2, Math.ceil((h + pad * 2) / by)), sig = key && `${key}|${Math.round(soft * 4)}`; let p = this.casts.get(id); if (W * H > 4e6) return;
    if (!p) { p = { c: document.createElement('canvas'), key: '' }; this.casts.set(id, p); if (this.casts.size > 24) this.casts.delete(this.casts.keys().next().value!); }
    if (!sig || p.key !== sig) { p.key = sig; if (p.c.width !== W || p.c.height !== H) { p.c.width = W; p.c.height = H; } const q = p.c.getContext('2d')!; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, W, H); q.shadowColor = '#000'; q.shadowBlur = soft / by; q.shadowOffsetX = W * 2; q.fillStyle = '#000'; const a = pad / by - W * 2, b = pad / by, c = w / by, d = h / by; if (src) q.drawImage(src, a, b, c, d); else q.fillRect(a, b, c, d); q.shadowColor = 'transparent'; }
    g.globalAlpha *= s.dark; g.translate(x, y + s.down * short); g.rotate(turn); g.scale(flipX ? -1 : 1, flipY ? -1 : 1); g.drawImage(p.c, -(W * by) / 2, -(H * by) / 2, W * by, H * by);
  }
  private scratch?: HTMLCanvasElement;
  /** Warmth and vignette for a clip with see-through parts: they stay off what lies under it. */
  private tinted(clip: Clip, src: CanvasImageSource, w: number, h: number, u: number) {
    const c = (this.scratch ??= document.createElement('canvas')), q = Math.min(1, 2048 / Math.max(w, h)); w = Math.max(1, Math.round(w * q)); h = Math.max(1, Math.round(h * q)); c.width = w; c.height = h; const g = c.getContext('2d')!, look = () => { if (NATIVE) { g.filter = cssFilter(clip.grade, u * q); g.drawImage(src, 0, 0, w, h); g.filter = 'none'; } else drawLook(g, src, 0, 0, w, h, clip.grade, clip.grade.blur * u * q); }; look();
    if (clip.grade.warmth) { g.globalAlpha = Math.abs(clip.grade.warmth) * 0.6; g.globalCompositeOperation = 'soft-light'; g.fillStyle = clip.grade.warmth > 0 ? '#ff8a00' : '#0084ff'; g.fillRect(0, 0, w, h); }
    if (clip.grade.vignette) { g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.56); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${clip.grade.vignette * 0.85})`); g.fillStyle = v; g.fillRect(0, 0, w, h); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; look(); g.globalCompositeOperation = 'source-over'; return c;
  }

  /** How fine the nodes are worked out in the player. Exports are always full. */ quality = 1;
  /** Shows squares where there is nothing, in the player only. */ chess = false; private exactly = false;
  /** Paints what lies behind the clips, or leaves it see-through. */
  private clear_ = false;
  private behind(g: CanvasRenderingContext2D, W: number, H: number) { const { back } = this.project; if (this.outer ? back === 'none' || back === 'blur' || back === '#000000' : this.exporting ? this.clear_ : back === 'none' || (this.chess && !this.exactly)) { g.clearRect(0, 0, W, H); return; } g.fillStyle = back === 'blur' || back === 'none' ? '#000' : back; g.fillRect(0, 0, W, H); }
  /** No panel shows the picture, as while one works in a 3D view. Then it is not drawn, which leaves the graphics card to that view. */
  private asleep = false; private owed = false; private idle_ = false; private wakes = false;
  /** Somebody goes on with what simulations bring, though the picture itself is not seen. */
  set needed(on: boolean) { this.wakes = on; this.sleep(this.idle_ && !on); }
  set resting(on: boolean) { this.idle_ = on; this.sleep(on && !this.wakes); }
  private sleep(on: boolean) { if (this.asleep === on) return; this.asleep = on; if (!on && this.owed && !this.playing) this.draw(); }
  /** The picture for the list of projects. While nobody looks it is only drawn anew now and then. */
  cover() { if (this.asleep && this.owed && !this.playing && performance.now() - this.drawnAt > 20_000) this.compose(false); return this.picture; }
  private drawnAt = -1e9;
  draw(live = false) { if (this.asleep && !this.exporting && !this.exact) { this.owed = true; this.watchers.forEach((f) => f()); return; } this.owed = false; this.drawnAt = performance.now(); this.compose(live); this.watchers.forEach((f) => f()); }
  /** The moment the picture shows. It is ahead of the clock where only the picture goes on. */ private at = 0; private own = new Clock();
  /** Shows a moment of something that goes on without an end. The clock of the panels stands still, so that nothing but the picture is drawn anew. */
  run(t: number) { const was = this.clock; this.own.set(t); this.clock = this.own; try { this.draw(true); } finally { this.clock = was; } }
  /** Shows what another engine drew just now, instead of drawing the same once more. */
  like(e: Engine) { this.at = e.at; const { picture: a } = this, b = e.picture; if (a.width !== b.width || a.height !== b.height) { a.width = b.width; a.height = b.height; } const g = a.getContext('2d')!; g.globalCompositeOperation = 'copy'; g.drawImage(b, 0, 0); g.globalCompositeOperation = 'source-over'; this.watchers.forEach((f) => f()); }
  /** Only takes on what it draws. Whoever runs it draws it when the time comes. */
  takes(p: Project, assets: Map<string, Asset>) { this.lives = true; this.adopt(p, assets); } private lives = false;
  /** Before the pictures of one moment are drawn, however many engines draw them. */
  static begin() { fires_?.begin(); }
  /** Lets go of all scenes and simulations, for whoever has guests. */ static quitScenes() { fires_?.quit(); }
  /** How many pixels the shorter side of the picture has. */
  sized(short: number) { this.short = short; }
  /** Holds the camera of a stage at a moment while something is moved by hand. */ hold_(on: boolean) { this.still_ = on ? this.still_ ?? this.at : undefined; } private still_?: number;
  /** What stands in for a camera that is off. Without it there is nothing. */ cards = true;
  private card(a: Asset) { const had = CARDS.get(a.id); if (had?.name === a.name) return had.c; const c = document.createElement('canvas'), w = (c.width = a.w || 1280), h = (c.height = a.h || 720), g = c.getContext('2d')!, k = Math.min(w, h) / 100; g.fillStyle = '#2f2f2f'; g.fillRect(0, 0, w, h); g.fillStyle = '#8c8c8c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `500 ${8 * k}px Lexend, sans-serif`; g.fillText(a.name, w / 2, h / 2 - 5 * k, w * 0.9); g.font = `400 ${5 * k}px Lexend, sans-serif`; g.fillText('is off', w / 2, h / 2 + 5 * k); touched(c); CARDS.set(a.id, { name: a.name, c }); return c; }
  /** What a camera, a screen or a film with a clock of its own shows now. `false` means that it is no such thing. */
  private fed_(a: Asset) { const f = feeds.get(a.id), x = f?.now(); if (x) return x; if (!f && !a.live) return false; if (!this.cards) return undefined; const src = this.card(a); return { src, w: src.width, h: src.height }; }
  /** What everything that can be heard goes through, and how loud it is in the room. */
  get sound() { return this.out(); }
  hear(v: number) { this.out(); this.speakers!.gain.value = v; }
  /** While scrubbing onto a film that is only just being opened, the picture before stays instead of black. */
  private opening() {
    if (this.exact || this.exporting || !this.shown) return false; const t = Math.min(this.clock.t, Math.max(0, this.total - EPS)), at = this.places[this.index(t)]; const a = at && this.assets.get(at.clip.asset); if (a?.kind !== 'video' || a.live || feeds.has(a.id)) return false; if (a.line) return !this.inner.get(at.clip.id)?.e.good && !this.source(at.clip, t - at.start, false);
    const had = this.media.get(at.clip.id); if (had?.error || (had && this.shot(had as HTMLVideoElement))) return false; this.source(at.clip, t - at.start, false); return true;
  }
  /** Keeps the picture as it is before the clip that is drawn on goes over it. */
  private keepBelow() { const c = (this.below ??= document.createElement('canvas')), { width, height } = this.picture; if (c.width !== width || c.height !== height) { c.width = width; c.height = height; } const g = c.getContext('2d')!; g.globalCompositeOperation = 'copy'; g.drawImage(this.picture, 0, 0); }
  private compose(live: boolean) { within(videoBook(this.project, this.assets, this.clock.t), () => this.paintAll(live)); }
  private paintAll(live: boolean) {
    this.at = this.still_ ?? this.clock.t;
    const c = this.picture; this.fed.clear(); this.turn++; if (!live && this.opening()) return;
    const { w: W, h: H } = sizeOf(this.project, this.short, this.exporting ? 8192 : 2560); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; this.behind(g, W, H); const split = this.exact || this.exporting ? '' : this.split; let had = !split;
    const t = Math.min(this.clock.t, Math.max(0, this.total - EPS)), i = this.index(t), at = this.places[i], before = this.places[i - 1], busy = new Set<string>();
    if (at) {
      if (at.clip.id === split) { had = true; this.keepBelow(); } const { clip } = at, local = t - at.start, len = clip.enter && before ? Math.min(clip.enter.duration, lengthOf(clip) * 0.8) : 0; busy.add(clip.id);
      if (clip.enter && before && local < len) {
        const p = local / len, e = ease(p), old = lengthOf(before.clip), was = (how: object) => this.paint(g, W, H, before.clip, old - Math.max(0.04, before.clip.fadeOut), false, true, how), now = (how: object) => this.paint(g, W, H, clip, local, live, false, how); busy.add(before.clip.id);
        const kind = clip.enter.kind;
        if (kind === 'dissolve') { was({}); now({ alpha: p }); }
        else if (kind === 'slide') { was({ dx: -e }); now({ dx: 1 - e }); }
        else if (kind === 'push') { was({ dy: -e }); now({ dy: 1 - e }); }
        else if (kind === 'zoom') { now({}); was({ zoom: 1 + e * 0.8, alpha: 1 - e }); }
        else if (kind === 'wipe') { was({}); g.save(); g.beginPath(); g.rect(0, 0, W * e, H); g.clip(); this.behind(g, W, H); now({}); g.restore(); }
        else { g.fillStyle = kind === 'white' ? '#fff' : '#000'; if (p < 0.5) { now({ alpha: 0 }); g.fillRect(0, 0, W, H); was({ alpha: 1 - 2 * p }); } else { g.fillRect(0, 0, W, H); now({ alpha: 2 * p - 1 }); } }
      } else this.paint(g, W, H, clip, local, live);
      this.shown = clip.id;
      // The next clip finds its first frame before its turn comes.
      const next = this.places[i + 1]; if (live && next && at.end - t < 1.2 && this.assets.get(next.clip.asset)?.kind === 'video') { busy.add(next.clip.id); this.ahead(next.clip); }
    }
    for (const x of this.overs) {
      if (t >= x.start && t < x.end) { if (x.clip.id === split) { had = true; this.keepBelow(); } busy.add(x.clip.id); this.paint(g, W, H, x.clip, t - x.start, live); }
      else if (live && x.start > t && x.start - t < 1.2 && this.assets.get(x.clip.asset)?.kind === 'video') { busy.add(x.clip.id); this.ahead(x.clip); }
    }
    for (const a of this.project.audios) {
      const local = t - a.start, len = a.to - a.from; if (local < 0 || local >= len || !live || this.mute || this.voiced.has(a.id) || !this.assets.get(a.asset)?.url) continue; const vol = a.muted ? 0 : still(a, a.from + local).volume * fade(local, len, a.fadeIn, a.fadeOut);
      const el = this.element(a, 'audio'); if (!el) continue; busy.add(a.id); this.follow(el, a.from + local, 1, vol, true, el.paused, a.id);
    }
    this.media.forEach((el, id) => { if (!busy.has(id) && !this.fed.has(id) && !el.paused) el.pause(); });
    for (const x of this.project.texts) if (t >= x.start && t < x.start + x.duration) if (this.exact === 'find') this.feedAll(still(x, t - x.start), t - x.start); else this.write(g, W, H, this.playing || this.exporting || t - x.start > 0.02 ? x : { ...x, motion: 'none', show: x.show?.loop && { loop: x.show.loop } }, t - x.start, live); // Standing on its first moment, a text shows whole: there would be nothing to grab.
    if (!had) this.keepBelow(); this.finish(g, W, H, t, live); this.inner.forEach((x) => { if (x.turn !== this.turn) x.e.halt(); });
  }

  /** The finished picture before the nodes of the whole video. Kept only while there are any. */
  private plain?: HTMLCanvasElement;
  /** Runs the nodes of the whole video over the picture with all layers in it. */
  private finish(g: CanvasRenderingContext2D, W: number, H: number, t: number, live: boolean) {
    const raw = this.project.whole; if (!raw && this.peek?.clip !== 'whole' && this.view?.clip !== 'whole') { this.plain = undefined; return; } const x = still(wholeOf(this.project), t); if (this.exact === 'find') { this.feedAll(x, t); return; }
    const c = (this.plain ??= document.createElement('canvas')); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const p = c.getContext('2d')!; p.globalCompositeOperation = 'copy'; p.drawImage(this.picture, 0, 0); touched(c);
    const out = this.graded(x, { src: c, w: W, h: H }, 1, t, live); if (out === c) return; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none'; g.globalCompositeOperation = 'copy'; g.drawImage(out, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
  }
  private font(x: TextItem, px: number) { return `${x.font === 'Lexend' ? 700 : 400} ${px}px "${x.font}", "Noto Sans Devanagari", "Noto Sans Tamil", "Noto Sans Malayalam", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`; }
  private measure(g: CanvasRenderingContext2D, W: number, H: number, raw: TextItem) {
    const x = told(raw);
    const px = (x.size / 720) * Math.min(W, H), lines = x.text.split('\n'); if (isRich(x)) { const n = nodeOf(x), k = Math.min(W, H) / 720, room = roomOf(x, n); return { px, lines, w: n.w * k, h: n.h * k, room }; } g.font = this.font(x, px);
    return { px, lines, w: Math.max(px * 0.4, ...lines.map((l) => g.measureText(l).width)), h: lines.length * px * 1.25, room: 0 };
  }
  /** The room a text gets for its effects: its box and some space around it, where a glow or a shadow can go. Fire gets as much as the whole picture. */
  private frame(m: { px: number; w: number; h: number; room: number }, x: TextItem) { const all = x.nodes?.some(isFire) ? this.picture : undefined; return { w: Math.max(all?.width ?? 0, m.w + m.px * (2.44 + m.room * 2)), h: Math.max(all?.height ?? 0, m.h + m.px * (1.96 + m.room * 2)) }; }
  private pages = new Map<string, { c: HTMLCanvasElement; key: string }>();
  /** A text on a see-through picture of its own. Drawn again only when it looks different. */
  private sheet(raw: TextItem, m: ReturnType<Engine['measure']>, budget: number, local: number) {
    const x = told(raw), f = this.frame(m, raw), q = Math.min(1, 4096 / Math.max(f.w, f.h)), w = Math.max(1, Math.ceil(f.w * q)), h = Math.max(1, Math.ceil(f.h * q)), slot = `${x.id}${this.exporting}`, key = [x.text, x.font, x.color, x.box, x.outline, x.align, m.px, w, h, budget, document.fonts?.status, isRich(x) && [made(nodeOf(x)), x.show && local]].join('|'); let p = this.pages.get(slot);
    if (!p) { p = { c: document.createElement('canvas'), key: '' }; this.pages.set(slot, p); if (this.pages.size > 24) this.pages.delete(this.pages.keys().next().value!); }
    if (p.key !== key) { p.key = key; p.c.width = w; p.c.height = h; const g = p.c.getContext('2d')!; g.setTransform(q, 0, 0, q, w / 2, h / 2); this.letters(g, x, m, budget, local, q); touched(p.c); } return { src: p.c, w: f.w, h: f.h, key };
  }
  /** A text that is held at one side grows away from it when its words change. */
  private edge(x: TextItem, w: number, W: number) { return x.hold ? ((x.hold === 'left' ? 1 : -1) * Math.min(w, W * 2)) / 2 : 0; }
  private write(g: CanvasRenderingContext2D, W: number, H: number, raw: TextItem, local: number, live: boolean) {
    if (raw.motion !== 'none' && isRich(raw)) raw = { ...raw, show: showOf(raw), motion: 'none' }; const { stage } = this.project, y = still(raw, local), x = told(stage ? posed(y, stage, this.at) : y), dark = stage && shadowOf(x, stage); g.save(); const m = this.measure(g, W, H, x), edge = this.edge(x, m.w, W), p = clamp(local / 0.45, 0, 1), out = 1 - (1 - p) ** 3, back = 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
    if (dark && x.motion === 'none') { const s = this.sheet(x, m, Infinity, local); g.save(); g.globalAlpha = clamp(x.opacity ?? 1, 0, 1); this.shaded(g, x.id, s.key, dark, Math.min(W, H), W / 2 + x.x * W + edge, H / 2 + x.y * H, (x.rotation * Math.PI) / 180, s.w, s.h, s.src); g.restore(); }
    g.translate(W / 2 + x.x * W + edge, H / 2 + x.y * H + (x.motion === 'rise' ? (1 - out) * m.px * 0.9 : 0)); g.rotate((x.rotation * Math.PI) / 180);
    if (x.motion === 'pop') g.scale(Math.max(0.01, back), Math.max(0.01, back));
    if (x.motion === 'fade' || x.motion === 'rise') g.globalAlpha = Math.min(out, clamp((x.duration - local) / 0.3, 0, 1));
    g.globalAlpha *= clamp(x.opacity ?? 1, 0, 1); const budget = x.motion === 'type' ? Math.floor(local * 18) : Infinity;
    if (dark || x.nodes || x.comp || this.peek?.clip === x.id) { const s = this.sheet(x, m, budget, local), out = this.graded(x, s, 1, local, live); g.drawImage(out, -s.w / 2, -s.h / 2, s.w, s.h); } else this.letters(g, x, m, budget, local, 1);
    g.restore();
  }
  private letters(g: CanvasRenderingContext2D, x: TextItem, m: ReturnType<Engine['measure']>, budget: number, local: number, q: number) {
    if (isRich(x)) { const k = m.px / x.size; writeRich(g, x, local, k, q); return; } g.font = this.font(x, m.px);
    if (x.box) { g.fillStyle = x.box; g.beginPath(); g.roundRect(-m.w / 2 - m.px * 0.42, -m.h / 2 - m.px * 0.18, m.w + m.px * 0.84, m.h + m.px * 0.36, m.px * 0.32); g.fill(); }
    g.textBaseline = 'middle'; g.textAlign = x.align; g.lineJoin = 'round'; const left = x.align === 'left' ? -m.w / 2 : x.align === 'right' ? m.w / 2 : 0;
    m.lines.forEach((l, i) => {
      const chars = [...l], shown = budget >= chars.length ? l : chars.slice(0, Math.max(0, budget)).join(''); budget -= chars.length; const y = -m.h / 2 + m.px * 1.25 * (i + 0.5) + m.px * 0.03;
      if (x.outline) { g.strokeStyle = x.outline; g.lineWidth = m.px * 0.16; g.strokeText(shown, left, y); }
      g.fillStyle = x.color; g.fillText(shown, left, y);
    });
  }
  /** Where a layer's whole picture is: for a text that is more than the box around its letters. */
  frameOf(sel: Selection): Box | null {
    if (sel?.kind === 'whole') return { x: this.picture.width / 2, y: this.picture.height / 2, w: this.picture.width, h: this.picture.height, turn: 0 };
    const b = this.boxOf(sel); if (!b || sel?.kind !== 'text') return b; const raw = this.project.texts.find((x) => x.id === sel.id)!, x = still(raw, this.clock.t - raw.start), g = this.picture.getContext('2d')!; g.save(); const m = this.measure(g, this.picture.width, this.picture.height, x); g.restore(); return { ...b, ...this.frame(m, raw) };
  }

  private seen_<T extends Clip | TextItem>(x: T): T { const { stage } = this.project; return stage ? posed(x, stage, this.at) : x; }
  boxOf(sel: Selection): Box | null {
    const c = this.picture; if (!sel) return null; const W = c.width, H = c.height, t = Math.min(this.clock.t, Math.max(0, this.total - EPS));
    if (sel.kind === 'text') {
      const raw = this.project.texts.find((i) => i.id === sel.id); if (!raw || t < raw.start || t >= raw.start + raw.duration) return null; const x = this.seen_(still(raw, t - raw.start));
      const g = c.getContext('2d')!; g.save(); const m = this.measure(g, W, H, x); g.restore(); const pad = x.box ? 0.84 : 0.3;
      return { x: W / 2 + x.x * W + this.edge(x, m.w, W), y: H / 2 + x.y * H, w: m.w + m.px * pad, h: m.h + m.px * (x.box ? 0.36 : 0), turn: x.rotation };
    }
    const at = this.overs.find((x) => x.clip.id === sel.id && t >= x.start && t < x.end) ?? this.places[this.index(t)], a = at && this.assets.get(at.clip.asset); if (sel.kind !== 'clip' || !a || at.clip.id !== sel.id) return null;
    const c1 = this.seen_(still(at.clip, at.clip.from + (t - at.start) * at.clip.speed)), k = (c1.fill ? Math.max : Math.min)(W / a.w, H / a.h) * c1.scale; return { x: W / 2 + c1.x * W, y: H / 2 + c1.y * H, w: a.w * k, h: a.h * k, turn: c1.rotation };
  }
  /** What is under a point of the picture, given as shares of its width and height. */
  hit(px: number, py: number): Selection {
    const c = this.picture, at = this.places[this.index(this.clock.t)], over = this.overs.filter((x) => this.clock.t >= x.start && this.clock.t < x.end).reverse();
    for (const sel of [...[...this.project.texts].reverse().map((x) => ({ kind: 'text' as const, id: x.id })), ...[...over, ...(at ? [at] : [])].map((x) => ({ kind: 'clip' as const, id: x.clip.id }))]) {
      const b = this.boxOf(sel); if (!b) continue; const r = (-b.turn * Math.PI) / 180, dx = px * c.width - b.x, dy = py * c.height - b.y;
      if (Math.abs(dx * Math.cos(r) - dy * Math.sin(r)) <= b.w / 2 && Math.abs(dx * Math.sin(r) + dy * Math.cos(r)) <= b.h / 2) return sel;
    }
    return null;
  }

  /** Set while every frame is made one by one: first all films find their place, then the picture is drawn. */
  private exact?: 'find' | 'draw';
  /** Makes the file frame by frame. Nothing is dropped, and it takes as long as it takes. */
  async film(job: Job): Promise<Blob | null> {
    const { what, ext, short, fps, bits, name = 'frame', clear = false } = job, from = clamp(job.from ?? 0, 0, this.total), to = clamp(job.to ?? this.total, from, this.total); if (to <= from || this.exporting) return null; this.pause(); const back = this.clock.t, { w, h } = sizeOf(this.project, short); let off = false, shown = 0;
    this.stopExport = () => { off = true; }; this.exporting = true; this.clear_ = clear; this.short = short; this.exact = 'draw'; this.onState();
    const frame = async (at: number) => {
      this.clock.set(Math.min(from + at, this.total)); this.exact = 'find'; this.compose(false); this.exact = 'draw';
      for (let i = 0; i < 1500 && !off && this.finding(); i++) await new Promise((ok) => setTimeout(ok, i < 100 ? 1 : 10));
      this.compose(false); if (performance.now() - shown > 400) { shown = performance.now(); this.watchers.forEach((f) => f()); }
    };
    try {
      const hear = async () => { await this.reels.want(this.project, this.assets, true); if (off) return undefined; const all = deskOf(this.project, this.reels, this.assets); return this.reels.farHeard(this.project) || all.tracks.some((k) => k.clips.some((c) => !c.off)) ? mixed(this.project, this.reels, this.assets, from, to, job.loud ?? 0, () => off) : undefined; };
      if (what === 'sound') { const mix = await hear(); if (off) return null; if (!mix) throw new Error('There is no sound to export'); if (ext === 'wav') { const file = await wavOf(mix, (job.depth ?? 24) as 16 | 24 | 32); return off ? null : await this.whole(file); } return await this.whole(await song(ext as 'm4a' | 'opus', mix, 192_000, () => off)); }
      await document.fonts?.ready; await lettered([this.project, ...inside_(this.project, this.assets)].flatMap((p) => p.texts)); for (const a of this.assets.values()) if (a.design && !a.hidden) await easel.warm?.(a.design, Math.max(w, h)); await frame(0); await Promise.all(this.project.clips.map((c) => { const a = this.assets.get(c.asset); return a?.kind === 'image' && this.image(a) === undefined ? this.images.get(a.id)?.decode().catch(() => undefined) : undefined; }));
      if (what === 'gif') return await gifOf(fps, clear, to - from, this.picture, frame, () => off); if (what === 'frames') return await stillsOf(name, fps, to - from, this.picture, frame, () => off);
      const sound = job.silent ? undefined : await hear(); return off ? null : await this.whole(await film({ ext, w, h, fps, bits, clear }, to - from, this.picture, sound, frame, () => off));
    } finally { this.reels.trim(); this.stopExport = undefined; this.exact = undefined; this.clear_ = false; this.short = PREVIEW; this.exporting = false; this.clock.set(Math.min(back, this.total)); this.draw(); this.onState(); }
  }

  /** The fire whose pictures are being made ahead, and how much of it is done. */ baking?: { node: string; share: number };
  /** Makes the pictures of a fire ahead, so that it plays and exports without burning again. It goes through the film as an export does, because a fire can be made of what the film shows. */
  async bake(sel: NonNullable<Selection>, node: string): Promise<Baked | undefined> {
    const its = inside(this.project, sel), layer = layerOf(this.project, sel.id); if (!its || !layer || this.exporting) return undefined; this.pause(); const back = this.clock.t, same = { ...this.fireOf(layer), step: { id: node, show: 'picture' as const, pics: [] } }, wanted = showsUsed(fullOf(layer), node), shows: Baked['shows'] = {}; let off = false, kind = '', w = 0, h = 0;
    const fps = Math.min(setOf(this.project).fps, 60), all = Math.max(1, Math.ceil((its.to - its.from) * fps - 1e-3)), from = its.of(its.from), fast = (its.of(its.to) - from) / Math.max(1e-6, its.to - its.from); this.stopExport = () => { off = true; }; this.exporting = true; this.exact = 'draw'; this.short = Math.min(1080, shortOf(this.project)); fires().anew = node; this.baking = { node, share: 0 }; this.onState();
    try {
      for (let i = 0; i < all && !off; i++) {
        this.clock.set(Math.min(its.from + i / fps, this.total)); this.exact = 'find'; this.compose(false); this.exact = 'draw'; for (let k = 0; k < 1500 && !off && this.finding(); k++) await new Promise((ok) => setTimeout(ok, k < 100 ? 1 : 10)); this.compose(false); this.watchers.forEach((f) => f());
        for (const show of wanted) { const c = fires().made(same.layer, node, show), f = c && (await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/webp', 0.92))); if (!f) return undefined; kind = f.type; w = c.width; h = c.height; (shows[show] ??= []).push(new Uint8Array(await f.arrayBuffer())); }
        this.baking = { node, share: (i + 1) / all }; await new Promise((ok) => setTimeout(ok));
      }
      return off || !wanted.length ? undefined : { sig: fires().sign(same), from, fps: fps / fast, w, h, kind, shows };
    } finally { fires().anew = ''; this.baking = undefined; this.stopExport = undefined; this.exact = undefined; this.short = PREVIEW; this.exporting = false; this.clock.set(Math.min(back, this.total)); this.draw(); this.onState(); }
  }
  /** Which parts of a layer play from what is kept, in seconds from where it begins. */
  ready(id: string): [number, number][] {
    const l = fires_?.rows(`${this.me}/${id}`) ?? [], x = l.length ? layerOf(this.project, id) : undefined; if (!x) return []; const begins = this.when_(x), late = this.fireOf(x).from - begins, fast = 'speed' in x ? x.speed : 1;
    return l.map(([a, b]): [number, number] => [Math.max(0, (a + late) / fast), (b + late) / fast]).filter(([a, b]) => b > a);
  }
  /** Whether a fire still looks like the pictures of it that were made ahead. */
  bakedFits(sel: NonNullable<Selection>, n: ColourNode) { const layer = layerOf(this.project, sel.id); return !!n.baked && !!layer && fires().fits({ ...this.fireOf(layer), step: { id: n.id, show: 'picture', pics: [] } }, n.baked); }
  /** The finished picture at a time, once everything in it is there. For an engine nobody looks at. */
  async shown_(t: number): Promise<HTMLCanvasElement> {
    this.seek(t); const wait = (e: Engine): boolean => e.finding() || [...e.media.values()].some((el) => el instanceof HTMLVideoElement && !el.error && el.readyState < 2) || [...e.inner.values()].some((x) => x.turn === e.turn && wait(x.e));
    for (let i = 0; i < 60 && (i < 2 || wait(this)); i++) { await new Promise((ok) => setTimeout(ok, 40)); this.draw(); } this.exactly = true; this.compose(false); this.exactly = false; return this.picture;
  }
  photo(): Promise<Blob | null> { this.exactly = true; this.compose(false); this.exactly = false; const p = new Promise<Blob | null>((ok) => this.picture.toBlob(ok, 'image/png')); this.draw(); return p; }

  /** A file larger than the browser has room for comes out broken without a word, so its end is read once. */
  private async whole(b: Blob | null): Promise<Blob | null> { if (b) await b.slice(-1).arrayBuffer().catch(() => { throw new Error('The file is too large for the room this browser has. Export it in parts'); }); return b; }

  /** Plays the project once from the start and records picture and sound. Resolves with nothing when it was called off. */
  async export({ short, fps, mime, bits }: ExportOptions): Promise<Blob | null> {
    const c = this.picture; if (this.total <= 0 || this.exporting) return null;
    this.pause(); const back = this.clock.t, ctx = getAudioContext(); await ctx.resume();
    this.short = short; this.clock.set(0); this.draw(); this.exporting = true; this.onState();
    // Gives the first clip and the fonts time to be ready.
    const first = this.places[0] && this.media.get(this.places[0].clip.id), lying = this.overs.filter((x) => x.start < 0.1).map((x) => this.media.get(x.clip.id)); for (let i = 0; i < 40 && [first, ...lying].some((el) => el && (el.seeking || el.readyState < 3)); i++) await new Promise((ok) => setTimeout(ok, 50));
    await this.reels.want(this.project, this.assets); await new Promise((ok) => setTimeout(ok, 60)); this.draw();
    const master = this.out(), sink = ctx.createMediaStreamDestination(); master.connect(sink); this.speakers!.gain.value = 0;
    const stream = c.captureStream(fps); sink.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
    const loop = this.loop; this.loop = false; const parts: Blob[] = [];
    const away = () => { if (document.hidden) { rec.pause(); cancelAnimationFrame(this.raf); this.hush(); this.halt(); } else if (this.playing) { rec.resume(); this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } };
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bits, audioBitsPerSecond: 192_000 });
    try {
      return await new Promise<Blob | null>((ok, no) => {
        let good = false; rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; rec.onerror = () => no(new Error('The recording stopped')); rec.onstop = () => ok(good ? new Blob(parts, { type: mime.split(';')[0] }) : null);
        this.stopExport = (done) => { good = done; this.stopExport = undefined; if (rec.state !== 'inactive') rec.stop(); else ok(null); };
        document.addEventListener('visibilitychange', away); rec.start(500); this.play();
      });
    } finally {
      document.removeEventListener('visibilitychange', away); master.disconnect(sink); this.speakers!.gain.value = 1; stream.getTracks().forEach((tr) => tr.stop());
      this.stopExport = undefined; this.pause(); this.loop = loop; this.short = PREVIEW; this.exporting = false; this.clock.set(Math.min(back, this.total)); this.draw(); this.onState();
    }
  }
  cancel() { this.stopExport?.(false); }
}

const MIMES = [['MP4', 'mp4', ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1,opus']], ['WebM', 'webm', ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']]] as const;
export const formats = () => (typeof MediaRecorder === 'undefined' ? [] : MIMES.flatMap(([name, ext, list]) => { const mime = list.find((m) => MediaRecorder.isTypeSupported(m)); return mime ? [{ name, ext, mime }] : []; }));
