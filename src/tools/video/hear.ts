import type { AudioItem, Clip, Layer, Project } from './model';

/** How loud a film is at a moment, for everything that moves along with its sound. A sound is measured once, sixty times for each of its seconds: all of it, its bass, its middle and its highs. */
const PACE = 60; const had = new WeakMap<AudioBuffer, Float32Array[]>();
export const HEARD = ['All of it', 'Bass', 'Middle', 'Highs'];
export const bandsOf = (b: AudioBuffer): Float32Array[] => {
  let l = had.get(b); if (l) return l; const n = Math.ceil(b.duration * PACE) + 1, step = b.sampleRate / PACE, chans = Array.from({ length: Math.min(2, b.numberOfChannels) }, (_, i) => b.getChannelData(i)), of = (hz: number) => 1 - Math.exp((-2 * Math.PI * hz) / b.sampleRate), lowK = of(160), highK = of(3000); l = HEARD.map(() => new Float32Array(n));
  let a = 0, a2 = 0, h = 0, h2 = 0; for (let i = 0; i < n; i++) { const from = Math.floor(i * step), to = Math.min(b.length, Math.floor((i + 1) * step)), sum = [0, 0, 0, 0]; for (let j = from; j < to; j++) { let x = 0; for (const c of chans) x += c[j]; x /= chans.length; a += (x - a) * lowK; a2 += (a - a2) * lowK; h += (x - h) * highK; h2 += (h - h2) * highK; const top = x - h2, mid = h2 - a2; sum[0] += x * x; sum[1] += a2 * a2; sum[2] += mid * mid; sum[3] += top * top; } for (let k = 0; k < 4; k++) l[k][i] = Math.sqrt(sum[k] / Math.max(1, to - from)); }
  /* Each counts against its own loudest moments, so that quiet highs move things as much as loud bass. */ for (const x of l) { const top = [...x].sort((p, q) => q - p)[Math.floor(x.length * 0.01)] || 0; if (top > 1e-5) for (let i = 0; i < n; i++) x[i] = Math.min(1, x[i] / top); else x.fill(0); }
  had.set(b, l); return l;
};
let film: Project | undefined, sound: (asset: string) => AudioBuffer | null | undefined = () => undefined;
/** Says which film is being drawn, and where its sounds are. */
export const tune = (p: Project, get: typeof sound) => { film = p; sound = get; };
/** What of a project decides how it sounds, in words. */
export const soundsLike = (p: Project, get: typeof sound) => JSON.stringify([p.quiet, p.clips.map((c) => [c.id, c.asset, c.from, c.to, c.speed, c.over, c.muted, c.volume, !!get(c.asset)]), p.audios.map((a) => [a.asset, a.start, a.from, a.to, a.muted, a.volume, !!get(a.asset)])]);
/** Where each clip stands. Given by the model, which knows clips that follow one another. */
type Places = (l: Clip[]) => { clip: Clip; start: number; end: number }[];
/** How loud it is, from 0 to 1, when a layer is at its own moment `t`. `fall` is how many seconds it takes to calm down. */
export const loudAt = (x: Layer, t: number, band: number, fall: number, places: Places): number => {
  if (!film) return 0; const all = places(film.clips), own = 'asset' in x ? all.find((c) => c.clip.id === x.id) : undefined, now = own ? own.start + (t - own.clip.from) / own.clip.speed : 'start' in x ? (x.start as number) + t : t, at = (s: number) => { let most = 0; const add = (asset: string, when: number, much: number) => { const b = sound(asset), l = b && bandsOf(b)[band]; if (!l || when < 0) return; const i = when * PACE, k = Math.floor(i); if (k + 1 < l.length) most += (l[k] + (l[k + 1] - l[k]) * (i - k)) * Math.min(1.5, much); };
    for (const a of film!.audios as AudioItem[]) if (!a.muted && s >= a.start && s < a.start + a.to - a.from) add(a.asset, a.from + s - a.start, a.volume); if (!film!.quiet) for (const c of all) if (!c.clip.muted && s >= c.start && s < c.end) add(c.clip.asset, c.clip.from + (s - c.start) * c.clip.speed, c.clip.volume); return Math.min(1, most); };
  let best = 0; const back = Math.min(90, Math.ceil(fall * 4 * PACE)); for (let i = 0; i <= back; i++) best = Math.max(best, at(now - i / PACE) * (fall > 0 ? Math.exp(-i / PACE / fall) : 1)); return best;
};
