import { getAudioContext } from '../../../utils/audioCore';
import { Engine } from '../engine';
import { lineAssets } from '../lines';
import { endOf, still, type Asset, type Clip, type Layer, type Project, type TextItem } from '../model';
import type { ColourNode } from '../nodes';
import { fetchSolver, makeSolver, type Solver, type V3 } from '../physics/solver';
import { ready } from '../physics/film';
import { sceneIn } from '../render/nodes';
import { deskOf, type Reels } from '../sound';
import { opt, reader } from '../fire/nodes';
import { mapOf } from '../mesh/nodes';
import { Pad } from './pad';
import { Game, Store, plays, sceneOf, type Stage } from './play';

/** A game that is running: the project as a film that never ends, drawn by an engine of its own, with its scenes alive in it. What is on the desk of the studio stays as it is. */
export interface Told { /** Lines that scripts printed. */ said: string; bad?: boolean; many: number }
export interface Show { /** Words that stand over the picture for a moment. */ words: string; end?: string | true; paused: boolean; name: string; log: Told[]; fps: number; ready: boolean; /** What touch needs. */ pad: number; grab: number }
const LONG = 36_000, NAMES = /\{([^{}]+)\}/g;
const spoken = (v: number | string | undefined) => (typeof v === 'number' ? String(Math.round(v * 100) / 100) : (v ?? '0'));
export class Session {
  readonly engine: Engine; readonly pad = new Pad(); readonly store = new Store(); private games: Game[] = []; private spare: Solver[] = []; private project!: Project; private subs = new Set<() => void>(); private wide: { project: Project; round: number; made: Project }; private loops: AudioScheduledSourceNode[] = []; private playing = new Map<string, Set<AudioBufferSourceNode>>(); private long: ReturnType<typeof setTimeout> | undefined; private times: number[] = []; private last = 0; private out?: GainNode; private gone = false; private began: () => void = () => {}; private readonly step: () => void; private easing = 0;
  show: Show = { words: '', paused: false, name: '', log: [], fps: 0, ready: false, pad: 0, grab: 0 };
  constructor(private readonly root: Project, private readonly files: Map<string, Asset>, private readonly reels: Reels, private readonly o: { touch: boolean; /** Where records are kept. */ key: string; /** Dots of the picture, as a share. */ sharp?: number }) { this.engine = new Engine(reels); this.engine.every = false; this.wide = { project: root, round: -1, made: root }; this.step = this.engine.watch(() => this.drawn()); }
  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; }; get = () => this.show; private tell(p: Partial<Show>) { this.show = { ...this.show, ...p }; this.subs.forEach((f) => f()); }
  /** Everything there is to play: the main timeline and all others. */
  get scenes() { return [{ id: '', name: 'Main' }, ...(this.root.lines ?? []).map((l) => ({ id: l.id, name: l.name }))]; }
  private find(name: string) { const q = name.trim().toLowerCase(); return this.scenes.find((s) => s.id === name || s.name.toLowerCase() === q); }

  async start(scene = '') { this.scene = scene; await Promise.all([fetchSolver(), ready()]); if (this.gone) return; await this.enter(); void this.engine.boot().catch((e) => console.warn(e)); }
  private scene = ''; private turn = 0;
  private async enter() {
    const mine = ++this.turn; this.leave(); const line = this.root.lines?.find((l) => l.id === this.scene), p = line?.project ?? this.root, assets = new Map([...this.files, ...lineAssets(this.root, this.scene).map((a) => [a.id, a] as const)]); this.assets = assets; const total = endOf(p); await this.reels.want(p, assets).catch((e) => console.warn(e)); if (this.gone || mine !== this.turn) return;
    /* What lasts to the end lasts for good, and music that does so begins anew. */ const last = p.clips.filter((c) => c.over === undefined).at(-1), endless = (c: Clip): Clip => { const a = assets.get(c.asset), at = c.over ?? 0, till = c.over === undefined ? (c === last ? total : 0) : at + (c.to - c.from) / c.speed; return a?.kind === 'image' && till >= total - 0.05 ? { ...c, to: c.from + LONG * c.speed, fadeOut: 0 } : c; }, music = p.audios.filter((a) => !a.muted && a.start + a.to - a.from >= total - 0.1 && a.to - a.from > 1);
    this.project = { ...p, quiet: p.quiet, clips: p.clips.map(endless), texts: p.texts.map((t) => (t.start + t.duration >= total - 0.05 ? { ...t, duration: LONG } : t)), audios: p.audios.filter((a) => !music.includes(a)) };
    const stage: Stage = { touch: this.o.touch, sound: (n, loud, fast) => this.sound(n, loud, fast), hush: (n) => { for (const s of this.playing.get(n.toLowerCase()) ?? []) s.stop(); }, go: (n) => this.go(n), end: (n) => this.over(n), print: (s, bad) => this.print(s, bad), grab: (n) => this.tell({ grab: n }), buzz: (ms) => { navigator.vibrate?.(Math.min(1000, ms)); }, say: (s, long) => { clearTimeout(this.long); this.tell({ words: s }); if (long > 0) this.long = setTimeout(() => this.tell({ words: '' }), long * 1000); }, save: (k, v) => { try { localStorage.setItem(`${this.o.key}.${k}`, v); } catch { /* private window */ } }, load: (k) => { try { return localStorage.getItem(`${this.o.key}.${k}`); } catch { return null; } }, hit: (x, y) => { const h = this.engine.hit(x, y); return h?.kind === 'text' ? [h.id] : []; } };
    const sounds = [...new Set([...this.files.values()].filter((a) => a.kind === 'audio').map((a) => a.name))], words = this.project.texts.map((t) => ({ id: t.id, name: nameOf(t), text: t.text })), alive = async <T extends Layer>(x: T): Promise<T> => { const sc = plays(x) ? sceneOf(x) : undefined; if (!sc) return x; const g = new Game(x, sc, this.pad, this.store, stage, this.spare.pop() ?? (await makeSolver()), { sounds, words }); g.aim = (u, v) => this.aim(g, u, v); this.games.push(g); return g.raw as T; };
    const clips: Clip[] = [], texts: TextItem[] = []; for (const c of this.project.clips) clips.push(await alive(c)); for (const t of this.project.texts) texts.push(await alive(t)); if (this.gone || mine !== this.turn) return; this.project = { ...this.project, clips, texts }; this.wide = { project: this.project, round: -1, made: this.project };
    if (!this.games.length) this.print('Nothing in this scene can be played yet. Add a Physics Character, a Game Script or a Game node', true); const game = this.games.map((g) => { const l = g.raw.nodes ?? [], m = mapOf(l), s = m.get(g.scene), n = s && reader(m).at(s, 'game', 'game3d'); return n; }).find(Boolean), full = !game; this.settings = { pad: game ? opt(game, 'pad') : 0, grab: game ? opt(game, 'grab') : 0, pace: game ? opt(game, 'pace') : 0, eases: full || opt(game!, 'eases') === 0, sharp: game ? reader(mapOf(this.games[0].raw.nodes ?? [])).f(game, 'sharp') : 1 }; this.easing = 0; this.engine.quality = Math.min(1, this.settings.sharp) * (this.o.sharp ?? 1);
    this.fresh(true); this.engine.seek(0); this.tell({ name: line?.name ?? 'Main', end: undefined, paused: false, ready: true, pad: this.settings.pad, grab: [2, 1, 0][this.settings.grab] }); this.engine.play(); this.music(music); this.began();
  }
  settings = { pad: 0, grab: 0, pace: 0, eases: true, sharp: 1 }; private assets = new Map<string, Asset>();
  private leave() { this.engine.pause(); this.loops.forEach((s) => { try { s.stop(); } catch { /* it has not begun */ } }); this.loops = []; for (const l of this.playing.values()) for (const s of l) s.stop(); this.playing.clear(); for (const g of this.games) { const s = g.end(); if (s) this.spare.push(s); } this.games = []; this.times = []; this.pad.clear(); }
  /** Puts what the layers of words say now into the project. */
  private fresh(first = false) {
    if (!first && this.wide.round === this.store.round) return; const told = this.games.map((g) => g.told), texts = this.wide.project.texts.map((t) => { let s = t.text; for (const m of told) if (m.has(t.id)) s = m.get(t.id)!; const now = s.replace(NAMES, (_, k: string) => spoken(this.store.get(k.trim()) ?? this.firsts.get(k.trim()))); return now === t.text ? t : { ...t, text: now }; }), made = { ...this.wide.project, texts }; if (first) this.firsts = this.first(); if (first && texts.some((t) => NAMES.test(t.text))) { this.wide.round = -1; this.fresh(); return; } this.wide = { ...this.wide, round: this.store.round, made }; this.engine.load(made, this.assets, deskOf(made, this.reels, this.assets));
  }
  /** What values begin with, as their nodes say. */ private firsts = new Map<string, number>(); private first() { const o = new Map<string, number>(); for (const c of [...this.project.clips, ...this.project.texts]) for (const n of (c as { nums?: ColourNode[] }).nums ?? []) if (n.num === 'value' && n.say?.name) o.set(n.say.name, n.v['u.value.first'] ?? 0); return o; }

  /** After every picture. */
  private drawn() {
    if (!this.show.ready || this.show.paused || this.show.end) return; const now = performance.now(), dt = now - this.last; this.last = now; this.pad.read(); this.fresh(); if (dt > 500) return; this.times.push(dt); if (this.times.length < 45) return; const l = [...this.times].sort((a, b) => a - b), middle = l[l.length >> 1]; this.times = []; const fps = Math.round(1000 / middle); for (const g of this.games) g.fps = fps; if (fps !== this.show.fps) this.tell({ fps });
    /* Fewer dots before fewer pictures, and back again once there is time to spare. */ if (!this.settings.eases) return; const want = this.settings.pace === 2 ? 33 : 16.7, was = this.engine.quality; let q = was; if (middle > want * 1.35) q = Math.max(0.4, was * 0.85); else if (middle < want * 1.08 && ++this.easing > 6) { q = Math.min(Math.min(1, this.settings.sharp) * (this.o.sharp ?? 1), was * 1.1); this.easing = 0; } if (q !== was) this.engine.quality = q;
  }
  private print(said: string, bad?: boolean) { const log = this.show.log.slice(-199), last = log.at(-1); if (last?.said === said && last.bad === bad) log[log.length - 1] = { ...last, many: last.many + 1 }; else log.push({ said, bad, many: 1 }); this.tell({ log }); }
  clear() { this.tell({ log: [] }); }
  private go(name?: string) { const s = name === undefined ? { id: this.scene } : this.find(name); if (!s) { this.print(`There is no scene called ${name}`, true); return; } if (name === undefined) this.store.values.clear(); this.scene = s.id; this.store.round++; setTimeout(() => { if (!this.gone) void this.enter(); }, 0); }
  again() { this.store.values.clear(); this.store.round++; void this.enter(); } private over(said?: string) { this.engine.pause(); this.quiet(true); this.tell({ end: said ?? true, words: '' }); }
  pause(on = !this.show.paused) { if (this.show.end || on === this.show.paused) return; this.pad.clear(); for (const g of this.games) g.paused = on; this.quiet(on); if (on) this.engine.pause(); else { this.times = []; this.engine.play(); } this.tell({ paused: on }); }
  private quiet(on: boolean) { const g = this.out; if (g) g.gain.setTargetAtTime(on ? 0 : 1, getAudioContext().currentTime, 0.03); }
  event: Game['event'] = (k, p) => { for (const g of this.games) g.event(k, p); }; get wants() { return this.games; }

  /* ---------- sounds ---------- */
  private to() { const ctx = getAudioContext(); if (!this.out) { this.out = ctx.createGain(); this.out.connect(ctx.destination); } return this.out; }
  private sound(name: string, loud: number, fast: number) { const q = name.split('/').at(-1)!.replace(/\.[a-z0-9]{2,4}$/i, '').toLowerCase(), a = [...this.files.values()].find((x) => x.kind === 'audio' && (x.name.toLowerCase() === name.toLowerCase() || x.name.replace(/\.[a-z0-9]{2,4}$/i, '').toLowerCase() === q)); const b = a && this.reels.get(a.id); if (!a) { this.print(`There is no sound called ${name} in the library`, true); return; } if (!b) { void this.load(a).then((x) => { if (x && !this.gone) this.strike(name, x, loud, fast); }); return; } this.strike(name, b, loud, fast); }
  private bufs = new Map<string, Promise<AudioBuffer | undefined>>(); private load(a: Asset) { let p = this.bufs.get(a.id); if (!p) this.bufs.set(a.id, (p = fetch(a.url).then((r) => r.arrayBuffer()).then((b) => getAudioContext().decodeAudioData(b)).catch((e) => { console.warn(e); return undefined; }))); return p; }
  private strike(name: string, b: AudioBuffer, loud: number, fast: number) { const ctx = getAudioContext(), s = ctx.createBufferSource(), g = ctx.createGain(), k = name.toLowerCase(), l = this.playing.get(k) ?? new Set(); if (l.size > 12) return; s.buffer = b; s.playbackRate.value = Math.min(8, Math.max(0.1, fast)); g.gain.value = Math.min(4, Math.max(0, loud)); s.connect(g).connect(this.to()); l.add(s); this.playing.set(k, l); s.onended = () => { l.delete(s); g.disconnect(); }; s.start(); }
  private music(l: Project['audios']) { for (const x of l) { const a = this.assets.get(x.asset); if (!a) continue; const play = (b?: AudioBuffer | null) => { if (!b || this.gone) return; const ctx = getAudioContext(), s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; s.loopStart = x.from; s.loopEnd = Math.min(b.duration, x.to); g.gain.value = x.volume; s.connect(g).connect(this.to()); s.start(ctx.currentTime + x.start, x.from); this.loops.push(s); }, had = this.reels.get(x.asset); if (had) play(had); else if (a.url) { const { turn } = this; void this.load(a).then((b) => { if (turn === this.turn) play(b); }); } } }

  /** The way from the eye through a place of the picture. */
  private aim(g: Game, u: number, v: number): { from: V3; way: V3 } | undefined { const l = still(g.raw as Clip, this.engine.clock.t).nodes ?? [], e = sceneIn(l, g.scene).scene.eye.full; if (!e) return undefined; const { width: w, height: h } = this.engine.picture, a = (u * 2 - 1) * e.tall * (w / h), b = (1 - v * 2) * e.tall; return { from: [...e.eye] as V3, way: [0, 1, 2].map((i) => e.z[i] + e.x[i] * a + e.y[i] * b) as V3 }; }
  stop() { this.gone = true; clearTimeout(this.long); this.leave(); this.step(); this.engine.dispose(); this.out?.disconnect(); }
}
/** What a layer of words is called in scripts: its first words. */
export const nameOf = (t: { text: string; name?: string }) => t.name ?? t.text.replace(/[{}]/g, '').trim().split(/\s+/).slice(0, 3).join(' ').replace(/[^\p{L}\p{N} _-]/gu, '').trim() ?? 'Label';
