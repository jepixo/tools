import { Engine } from '../video/engine';
import type { Reels } from '../video/sound';
import { arrived, feeds } from '../video/feeds';
import { sizeOf, type Asset, type Project, type Way } from '../video/model';
import { bare, between, dated, enters, leaves, leaving, lineOf, liveOf, moves, oversIn, rests, shotsOf } from './show';
import { ALL_WAYS, MOVE, Mixer, fitting, whole, type Pic } from './mix';
import type { Sources } from './sources';

/* Runs the show. It has the shot on air and what lies over it drawn picture by picture, takes one shot over into the next, and hands the finished picture to the screen, the recording and the stream alike. The engine that draws is the one of the video studio. */

const DARK = Object.assign(document.createElement('canvas'), { width: 2, height: 2 });
const SIZES = [1080, 900, 720, 600, 480, 360];
/** What draws one shot, and since when it has been on. */
interface Desk { e: Engine; since: number; /** What it drew last, for shots that stand still. */ was?: Project; still?: boolean; turn: number }
interface Over { desk: Desk; /** When it began to leave. */ gone?: number }
export interface Change { from: string; to: string; way: string; long: number; /** Runs by itself since then. Without it, a hand is on the bar. */ since?: number; p: number }
export interface Stats { fps: number; aim: number; /** Milliseconds the page works on one picture. */ ms: number; /** The longest gap between two pictures of the last second. */ worst: number; short: number; lost: number; /** Age of the newest camera picture when it is drawn. */ late: number }

export class Director {
  readonly mixer = new Mixer(); readonly sources: Sources; private reels: Reels; private main: Engine;
  private root: Project; private assets = new Map<string, Asset>(); private open = '';
  /** The shot on air. */ air = ''; change?: Change; private desks = new Map<string, Desk>(); private overs = new Map<string, Over>(); private mid?: Desk;
  /** While it is on, what is changed on a shot that is on air is only seen after `push`. */ holds = false; private kept = new Map<string, Project>();
  /** What was wanted: the most pixels on the shorter side and pictures a second. */ private most = 720; aim = 30; short = 720; private best = 0;
  /** Whether the shot being worked on is in sight, and small pictures of the shots. */ seen = 0; tiles = new Map<string, Set<HTMLCanvasElement>>(); private tile = 0; private small?: Engine;
  /** Something is chosen on the shot being worked on. Its camera then stands still, so that it can be taken hold of. */ picked = false;
  stats: Stats = { fps: 0, aim: 30, ms: 0, worst: 0, short: 720, lost: 0, late: 0 }; private rehearsed = performance.now();
  private raf = 0; private worker?: Worker; private due = 0; private times: number[] = []; private work = 0; private bad = 0; private calm = 0; private count_ = 0; private gone = false; private views = new Set<HTMLCanvasElement>(); private lately = 0;
  private subs = new Set<() => void>(); private n = 0; private clocks = new Set<() => void>();
  constructor(main: Engine, reels: Reels, sources: Sources, root: Project) { this.main = main; this.reels = reels; this.sources = sources; this.root = root; main.onPlay = () => { this.rehearse(); }; main.every = false; main.rests = true; main.kin = this.kin; }

  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; }; count = () => this.n; private told() { this.needs(); this.n++; this.subs.forEach((f) => f()); }
  /** Twice a second, for what shows numbers. */ often = (f: () => void) => { this.clocks.add(f); return () => { this.clocks.delete(f); }; }; beat = () => this.count_;

  /** The show as it is now. */
  load(root: Project, assets: Map<string, Asset>, open: string) {
    this.root = root; this.assets = assets; if (this.open !== open) { this.open = open; this.rehearsed = performance.now(); }
    if (this.air && !lineOf(root, this.air)) { this.air = ''; this.change = undefined; } if (this.change && !lineOf(root, this.change.to)) this.change = undefined;
    for (const id of [...this.desks.keys()]) if (!lineOf(root, id)) this.drop(id); for (const [id, o] of this.overs) if (!lineOf(root, id)) { o.desk.e.dispose(); this.overs.delete(id); }
    for (const id of this.used()) { const a = assets.get(id); if (a) this.sources.play(a); } this.needs(); this.mixer.ready(this.wayTo(open).kind);
  }
  /** Every file on any shot. */
  private used() { const l = new Set<string>(); for (const x of this.root.lines ?? []) for (const c of [...x.project.clips, ...x.project.texts, ...(x.project.whole ? [x.project.whole] : [])]) { if ('asset' in c) l.add(c.asset); for (const n of [...(c.nodes ?? []), ...(c.comp ?? [])]) if (n.asset) l.add(n.asset); } return l; }
  /** Films only run while they are on air, on the way there or in the shot being worked on. */
  private needs() { const on = new Set([this.open, this.air, this.change?.to, ...this.overs.keys()].flatMap((id) => (id ? lineOf(this.root, id)?.project.clips.map((c) => c.asset) ?? [] : []))); for (const [id, s] of this.sources.all) if (s.el && !s.stream && this.assets.get(id)?.kind === 'video' && !s.held && on.has(id) === s.el.paused) this.sources.run(id, on.has(id)); }
  /** What a shot looks like on air. */
  private projectOf(id: string): Project | undefined { return this.kept.get(id) ?? lineOf(this.root, id)?.project; }
  /** Holds back changes to what is on air, or lets them through again. */
  hold(on: boolean) { this.holds = on; this.kept.clear(); if (on) for (const id of [this.air, ...this.overs.keys()]) { const p = lineOf(this.root, id)?.project; if (p) this.kept.set(id, p); } this.told(); }
  get waiting() { return [...this.kept].some(([id, p]) => lineOf(this.root, id)?.project !== p); }
  /** Lets everything that was held back go on air. */
  push() { if (this.holds) this.hold(true); }

  /* ---------- Switching ---------- */
  wayTo(id: string): Way { const l = liveOf(this.root); return l.ways?.[id] ?? l.way; }
  private readonly kin = `show${Math.random().toString(36).slice(2, 8)}`;
  /** What draws one shot. They share the scenes in space, because shots are often the same place seen by another camera, and Move goes on where the shot before it stopped. */
  private engine() { return Object.assign(new Engine(this.reels), { every: false, cards: false, rests: true, guest: true, kin: this.kin }); }
  private desk(id: string): Desk { let d = this.desks.get(id); if (!d) { const e = this.engine(); d = { e, since: performance.now(), turn: 0 }; this.desks.set(id, d); } return d; }
  private drop(id: string) { this.desks.get(id)?.e.dispose(); this.desks.delete(id); }
  /** Puts a shot on air: by its own way, or by one that is given. */
  take(id: string, way: Way = this.wayTo(id)) {
    if (this.change) this.land(); if (id === this.air || !lineOf(this.root, id)) return; if (this.holds) this.kept.set(id, lineOf(this.root, id)!.project);
    const d = this.desk(id); d.since = performance.now(); d.was = undefined; const from = this.air; this.films(id, true);
    if (!from || way.kind === 'cut' || way.long <= 0.02) { this.air = id; this.tidy(); this.told(); return; }
    // Two shots with nothing in common have nothing to move, so they dissolve.
    const kind = way.kind === MOVE.id && !moves(this.projectOf(from)!, this.projectOf(id)!) ? 'dissolve' : way.kind; this.change = { from, to: id, way: kind, long: way.long, since: performance.now(), p: 0 }; this.mixer.ready(kind); this.told();
  }
  /** Moves the way by hand. At its end the shot is on air. */
  bar(id: string, p: number) {
    if (!this.air) { if (p >= 1) this.take(id, { kind: 'cut', long: 0 }); return; } if (id === this.air && !this.change) return;
    if (!this.change) { const way = this.wayTo(id), kind = way.kind === 'cut' || (way.kind === MOVE.id && !moves(this.projectOf(this.air)!, this.projectOf(id)!)) ? 'dissolve' : way.kind, d = this.desk(id); d.since = performance.now(); this.films(id, true); this.change = { from: this.air, to: id, way: kind, long: way.long, p }; this.mixer.ready(kind); this.told(); }
    this.change.since = undefined; this.change.p = p; if (p >= 1) this.land(); else if (p <= 0) { this.change = undefined; this.tidy(); this.told(); }
  }
  private land() { const c = this.change; if (!c) return; this.change = undefined; this.air = c.to; this.tidy(); this.told(); }
  /** Nothing but black. */
  black() { this.change = undefined; this.air = ''; this.tidy(); this.told(); }
  /** Lets go of what draws shots that are not on air, but keeps one for the way back. */
  private tidy() { const keep = new Set([this.air, this.change?.to, this.change?.from]); const idle = [...this.desks.keys()].filter((id) => !keep.has(id)); idle.slice(0, Math.max(0, idle.length - 1)).forEach((id) => this.drop(id)); for (const id of this.kept.keys()) if (!keep.has(id) && !this.overs.has(id)) this.kept.delete(id); }
  /** Films start from the beginning when their shot goes on air, unless they are on air already. */
  private films(id: string, again: boolean) { const now = new Set(this.projectOf(this.air)?.clips.map((c) => c.asset)); for (const c of lineOf(this.root, id)?.project.clips ?? []) if (this.assets.get(c.asset)?.live === undefined && !now.has(c.asset)) this.sources.run(c.asset, true, again); }
  /** Starts the shot being worked on from the beginning, to see how it comes in. */
  rehearse() { this.rehearsed = performance.now(); this.films(this.open, true); }

  /* ---------- What lies over it ---------- */
  isOver = (id: string) => { const o = this.overs.get(id); return !!o && o.gone === undefined; };
  over(id: string, on: boolean) {
    const o = this.overs.get(id); if (on === (!!o && o.gone === undefined)) return; const p = lineOf(this.root, id)?.project; if (!p) return;
    if (on) { if (this.holds) this.kept.set(id, p); const e = o?.desk.e ?? this.engine(); this.overs.set(id, { desk: { e, since: performance.now(), turn: o?.desk.turn ?? 0 } }); } else if (o) o.gone = performance.now(); this.told();
  }

  /* ---------- Picture by picture ---------- */
  start() { this.gone = false; if (this.raf || this.worker) return; this.warm(); document.addEventListener('visibilitychange', this.shift); this.shift(); }
  /** Every way is made ready one by one in quiet moments, so that the first use of it on air is as smooth as the tenth. */
  onReady?: () => void;
  private warm() {
    const l = ['cut', 'over', ...ALL_WAYS.map((x) => x.id)], left = [...l], go = () => {
      if (this.gone) return; const id = l.shift(); if (id) this.mixer.ready(id); else if (left.length) { if (this.mixer.finish(left[0])) left.shift(); } else { this.onReady?.(); return; } setTimeout(go, id ? 30 : this.bad > 0 ? 300 : 90);
    }; setTimeout(go, 300);
  }
  /** A page out of sight gets no pictures from the browser. A worker keeps the time there, so that the show goes on. */
  private shift = () => {
    cancelAnimationFrame(this.raf); this.raf = 0; this.worker?.terminate(); this.worker = undefined; this.due = 0; if (this.gone) return;
    if (!document.hidden) { this.raf = requestAnimationFrame(this.tick); return; } const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${1000 / this.aim})`], { type: 'text/javascript' })); this.worker = new Worker(url); URL.revokeObjectURL(url); this.worker.onmessage = () => { if (!this.gone) this.frame(performance.now()); };
  };
  private tick = (now: number) => {
    if (this.gone) return; this.raf = requestAnimationFrame(this.tick); const gap = 1000 / this.aim; if (now < this.due - 2) return; this.due = Math.max(now - gap * 0.5, this.due + gap); if (this.due < now - gap) this.due = now; this.frame(performance.now());
  };
  /** Draws one shot as it is `t` seconds after it came on. */
  private drawn(d: Desk, p: Project, now: number, short: number): Pic {
    const t = Math.max(0, (now - d.since) / 1000), solo = bare(p), { w, h } = sizeOf(p, short, 4096);
    if (solo) { const f = feeds.get(solo.asset)?.now(), a = this.assets.get(solo.asset); if (f) return fitting(f.src, f.w, f.h, w, h, solo.fill, arrived.get(f.src) ?? 0); if (a?.live) return whole(DARK, 0); }
    const q = dated(p, t); if (d.was !== q || !d.still || t < enters(p) + 0.2) { d.e.sized(short); d.e.takes(q, this.assets); d.e.run(t); d.was = q; d.still = !solo && rests(p, (id) => feeds.has(id) || !!this.assets.get(id)?.live || !!this.assets.get(id)?.line) && d.e.picture.width === w; d.turn++; }
    return whole(d.e.picture, d.turn);
  }
  /** Only the picture on air is on the screen, so nothing else is drawn. */ only = false;
  private frame(now: number) {
    const t0 = performance.now(); Engine.begin(); const c = this.change, { w, h } = sizeOf(this.root, this.most, 4096); this.mixer.sized(w, h);
    if (c?.since !== undefined) { c.p = Math.min(1, (now - c.since) / (c.long * 1000)); if (c.p >= 1) this.land(); }
    const way = this.change, a = this.projectOf(this.air), b = way && this.projectOf(way.to); let pa: Pic | undefined, pb: Pic | undefined, kind = way?.way ?? 'cut';
    try {
      if (a && b && way!.way === MOVE.id) { const d = (this.mid ??= this.desk('~mid')); d.since = this.desk(way!.to).since; d.was = undefined; pa = this.drawn(d, between(a, b, way!.p), now, this.short); kind = 'cut'; }
      else { if (a) pa = this.drawn(this.desk(this.air), a, now, this.short); if (b) pb = this.drawn(this.desk(way!.to), b, now, this.short); }
      const over: { id: string; pic: Pic; much: number }[] = [];
      for (const l of oversIn(this.root)) {
        const o = this.overs.get(l.id), p = o && this.projectOf(l.id); if (!o || !p) continue; let q = p;
        if (o.gone !== undefined) { const at = (o.gone - o.desk.since) / 1000; if (now - o.gone > leaves(p) * 1000 + 60) { o.desk.e.dispose(); this.overs.delete(l.id); this.told(); continue; } q = leaving(p, at); }
        over.push({ id: l.id, pic: this.drawn(o.desk, q, now, this.short), much: 1 });
      }
      this.mixer.draw(pa, pb, kind, way?.p ?? 0, over);
    } catch (e) { console.error(e); this.change = undefined; }
    this.afters.forEach((f) => f()); this.views.forEach((v) => { const g = v.getContext('2d')!; if (v.width !== w || v.height !== h) { v.width = w; v.height = h; } g.drawImage(this.mixer.canvas, 0, 0); });
    this.sound(); if (!this.only) { this.preview(now, a); this.pictures(); } this.judge(now, performance.now() - t0);
  }
  /** The shot being worked on. Where it is on air just as it is, its picture is taken from there. */
  private preview(now: number, a?: Project) {
    if (!this.seen || !this.open) return; const p = lineOf(this.root, this.open)?.project, m = this.main; if (!p) return; const same = this.open === this.air && a === p && !this.change && !m.peek && !m.view && !m.before && !m.chess && !this.picked, d = same && !bare(p) ? this.desks.get(this.air) : undefined;
    // The one on air comes first: where there is no time for both, this one gets every second picture.
    if (this.bad > 0 && this.count_++ % 2) return; m.sized(Math.min(720, this.short)); m.hold_(this.picked); if (d) m.like(d.e); else m.run(Math.max(0, (now - this.rehearsed) / 1000));
  }
  /** Small pictures of the shots, one after another, so that together they cost about as much as one. */
  private pictures() {
    const l = [...this.tiles].filter(([, s]) => s.size); if (!l.length) return; const every = this.bad > 0 ? 6 : 2; if (this.lately++ % every) return; const [id, set] = l[this.tile++ % l.length], p = lineOf(this.root, id)?.project; if (!p) return;
    let src: HTMLCanvasElement | HTMLVideoElement | HTMLImageElement | undefined, sw = 0, sh = 0, fill = true; const solo = bare(p), f = solo && feeds.get(solo.asset)?.now();
    if (f) { src = f.src; sw = f.w; sh = f.h; fill = solo!.fill; } else if (id === this.open && this.seen) src = this.main.picture; else if (id === this.air && this.desks.has(id)) src = this.desks.get(id)!.e.picture; else { /* Nothing is worth a late picture on air. */ if (this.change) return; const e = (this.small ??= Object.assign(this.engine(), { cards: true })); e.sized(180); e.takes(p, this.assets); e.run(6); src = e.picture; }
    sw ||= src.width; sh ||= src.height; if (!sw || !sh) return; for (const c of set) { const g = c.getContext('2d')!, k = (fill ? Math.max : Math.min)(c.width / sw, c.height / sh); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, (c.width - sw * k) / 2, (c.height - sh * k) / 2, sw * k, sh * k); }
  }
  /** Which sources are heard: a microphone and music always, a film or a screen only while it is on air. */
  private sound() {
    const strips = this.main.rig?.strips, on = new Set<string>(); for (const id of [this.air, this.change?.to ?? '', ...[...this.overs].filter(([, o]) => o.gone === undefined).map(([x]) => x)]) this.projectOf(id)?.clips.forEach((c) => { if (!c.muted) on.add(c.asset); });
    for (const id of this.sources.all.keys()) this.sources.hear(id, strips?.get(id)?.clips, this.assets.get(id)?.kind === 'audio' || on.has(id));
  }
  /** Keeps the pictures coming in time. When they are late, they get smaller, never fewer. */
  private judge(now: number, ms: number) {
    this.work = this.work ? this.work * 0.9 + ms * 0.1 : ms; this.times.push(now); while (this.times.length && this.times[0] < now - 1000) this.times.shift(); if (now - this.best < 500) return; this.best = now;
    let worst = 0; for (let i = 1; i < this.times.length; i++) worst = Math.max(worst, this.times[i] - this.times[i - 1]); const span = (this.times.at(-1)! - this.times[0]) / 1000, fps = span > 0.3 ? (this.times.length - 1) / span : 0, late = Math.max(0, ...[...this.sources.all.values()].map((s) => (s.stream && s.el ? s.late : 0)));
    this.stats = { fps, aim: this.aim, ms: this.work, worst, short: this.short, lost: this.stats.lost + Math.max(0, Math.round((this.aim - fps) / 2)), late }; if (fps && fps < this.aim * 0.9 && !document.hidden) { this.bad = Math.min(8, this.bad + 1); this.calm = 0; } else { this.calm++; if (this.calm > 6) this.bad = 0; }
    // A smaller picture that does not come any faster is only a worse one: something else sets the pace, such as a screen or a battery that gives fewer beats. Then the size goes back up and stays for a minute.
    if (this.bet && ++this.bet.wait > 5) { const { from, fps: was } = this.bet; if (fps && fps < was * 1.1 && fps < this.aim * 0.9) { this.short = Math.min(this.most, from); this.rest = this.long; this.long = Math.min(960, this.long * 2); this.told(); } if (this.rest || fps >= this.aim * 0.9) this.bet = undefined; else this.bet = { from, fps: was, wait: -999 }; } if (this.rest) this.rest--;
    // It may also have become smaller for something that has passed, such as the start. While it is late all the same, it tries a larger one now and then, and keeps that unless fewer pictures come.
    this.mean = this.mean ? this.mean * 0.7 + fps * 0.3 : fps; const small = this.short < this.most && !this.test && (!this.bet || this.bet.wait < 0), larger = () => [...SIZES].reverse().find((x) => x > this.short && x <= this.most);
    if (this.test && ++this.test.wait > 6) { const { from, fps: was } = this.test; this.test = undefined; this.tests = 0; if (this.mean < was * 0.92) { this.short = from; this.pause_ = Math.min(480, this.pause_ * 2); this.told(); } else { this.rest = 120; this.pause_ = 16; } }
    else if (small && this.bad && ++this.tests > this.pause_) { const up = larger(); if (up) { this.test = { from: this.short, fps: this.mean, wait: 0 }; this.bet = undefined; this.short = up; this.told(); } }
    if (this.bad >= 3 && !this.rest && !this.test) { const next = SIZES.find((x) => x < this.short); if (next) { if (this.rose) { this.rose = 0; this.high = Math.min(960, this.high * 2); } if (!this.bet || this.bet.wait < 0) this.bet = { from: this.short, fps, wait: 0 }; this.short = next; this.bad = 1; this.ceiling = next; this.told(); } } else if (this.calm > this.high && this.short < this.most && this.work < (1000 / this.aim) * 0.45) { const up = larger(); if (up) { this.short = up; this.calm = 0; this.rose = 20; this.told(); } } if (this.rose) this.rose--;
    this.clocks.forEach((f) => f());
  }
  /** The size it had to come down to. */ ceiling = 0; /** What the picture was like before it was made smaller. */ private bet?: { from: number; fps: number; wait: number }; private rest = 0; private mean = 0; private test?: { from: number; fps: number; wait: number }; private tests = 0; private pause_ = 24; /** How long it leaves a size alone that did not help, and how long all must be well before it grows. Both get longer each time that it was for nothing. */ private long = 120; private high = 40; private rose = 0;
  /** The size and the number of pictures that are wanted. */
  want(short: number, fps: number) { this.most = this.short = short; this.aim = fps; this.bad = this.calm = this.rest = this.tests = 0; this.pause_ = 24; this.long = 120; this.high = 40; this.rose = 0; this.bet = this.test = undefined; this.shift(); this.told(); }
  get wanted() { return this.most; }

  /** Calls back once a picture is finished, while it is still there. */
  after(f: () => void) { this.afters.add(f); return () => { this.afters.delete(f); }; } private afters = new Set<() => void>();
  /** Keeps a canvas showing what goes out. */
  show(v: HTMLCanvasElement) { this.views.add(v); return () => { this.views.delete(v); }; }
  dispose() { this.gone = true; document.removeEventListener('visibilitychange', this.shift); cancelAnimationFrame(this.raf); this.raf = 0; this.worker?.terminate(); this.worker = undefined; this.main.onPlay = undefined; this.desks.forEach((d) => d.e.dispose()); this.desks.clear(); this.overs.forEach((o) => o.desk.e.dispose()); this.overs.clear(); this.mid = undefined; this.small?.dispose(); this.small = undefined; this.sources.quit(); Engine.quitScenes(); }
  /** Another show comes on the desk. */
  clear() { this.air = ''; this.change = undefined; this.kept.clear(); this.desks.forEach((d) => d.e.dispose()); this.desks.clear(); this.mid = undefined; this.overs.forEach((o) => o.desk.e.dispose()); this.overs.clear(); this.sources.quit(); Engine.quitScenes(); this.told(); }
  shots() { return shotsOf(this.root); }
}
