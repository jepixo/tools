import type { Piece, Project, Track } from './mixer';
import { ampOf } from './mixer';
import { boostAt, varied } from './auto';
import { moveKeys } from '../media/keys';
import { SCALES, type Note, type Tuned } from './scales';

/* Tempo, bars and notes. A beat is a quarter note. Clips lie on the timeline in seconds, the notes in them in beats, so a new tempo only has to stretch the clips. */


export const TEMPO = 120;
export const bpmOf = (p: Project) => p.set?.bpm ?? TEMPO;
/** Seconds in a beat. */
export const beatOf = (p: Project) => 60 / bpmOf(p);
/** Beats in a bar. */
export const barOf = (p: Project) => ((p.set?.beats ?? 4) * 4) / (p.set?.unit ?? 4);
/** Whether the timeline counts in bars. It does by itself once there is an instrument. */
export const inBars = (p: Project) => p.set?.bars ?? p.tracks.some((k) => !!k.inst);
/** Bar and beat of a moment, counted from one. */
export const spoken = (p: Project, s: number) => { const bar = barOf(p), b = s / beatOf(p) + 1e-6, n = Math.floor(b / bar), left = b - n * bar, unit = 4 / (p.set?.unit ?? 4), k = Math.floor(left / unit); return `${n + 1}.${k + 1}.${Math.floor(((left - k * unit) / unit) * 4) + 1}`; };

export * from './scales';
export const keyOf = (p: Project): Tuned => ({ root: p.set?.key ?? 0, steps: SCALES[p.set?.scale ?? 0]?.[1] ?? SCALES[0][1] });

/** Everything a track plays from one moment of the song on, as fives: when, key, how hard, how long, at what level. */
export function notesOf(p: Project, k: Track, from = 0, to = Infinity): number[] {
  const beat = beatOf(p), swing = p.set?.swing ?? 0, l: [number, number, number, number, number][] = [];
  for (const c of k.clips) {
    if (!c.notes || c.off || c.start >= to || c.start + c.to - c.from <= from) continue; const span = (c.span ?? 0) * beat, len = c.to - c.from, moves = varied(c);
    for (let r = span ? Math.floor(c.from / span) : 0, first = true; first || (span > 0 && r * span < c.to); r++, first = false) for (const n of c.notes) {
      if (n.off || (span && n.t >= c.span! - 1e-6)) continue; const q = n.t * 4, odd = Math.abs(q - Math.round(q)) < 0.02 && Math.round(q) % 2 === 1, t = r * span + (n.t + (odd ? swing * 0.125 : 0)) * beat; if (t < c.from - 1e-4 || t >= c.to - 1e-4) continue;
      const own = t - c.from, d = Math.min(n.d * beat, len - own), at = c.start + own; let start = at, rest = d; if (at >= to) continue; if (at < from - 1e-4) { rest = at + d - from; if (rest < 0.12 || d < 0.3) continue; start = from; }
      const fade = Math.max(0, Math.min(1, c.fadeIn ? own / c.fadeIn : 1, c.fadeOut ? (len - own) / c.fadeOut : 1)), g = fade * ampOf(c, moves ? boostAt(c, t) : c.gain); if (g > 1e-4) l.push([start, n.p, n.v, rest, n.slide ? -g : g]);
    }
  }
  return l.sort((a, b) => a[0] - b[0] || a[1] - b[1]).flat();
}
/** Two clips of notes as one, with all their rounds written out. */
export function joined(p: Project, a: Piece, b: Piece): Piece {
  const beat = beatOf(p), bar = barOf(p), l: Note[] = [], start = Math.min(a.start, b.start), end = Math.max(a.start + a.to - a.from, b.start + b.to - b.from); for (const c of [a, b]) { const span = c.span ?? 4, from = c.from / beat, to = c.to / beat; for (let r = Math.floor(from / span); r * span < to; r++) for (const n of c.notes!) { const t = r * span + n.t; if (n.t < span && t >= from - 1e-6 && t < to - 1e-6) l.push({ ...n, id: `${n.id}${c === a ? 'a' : 'b'}${r}`, t: (c.start - start) / beat + t - from, d: Math.min(n.d, to - t) }); } }
  return { ...a, start, from: 0, to: end - start, span: Math.max(bar, Math.ceil((end - start) / beat / bar - 1e-6) * bar), notes: l, cell: undefined };
}
/** Whether a track would play something else now. */
export const sameNotes = (a: Project, b: Project, k: Track, m: Track) => a.set?.bpm === b.set?.bpm && a.set?.swing === b.set?.swing && k.clips.length === m.clips.length && k.clips.every((c, i) => { const d = m.clips[i]; return c === d || (c.notes === d.notes && c.span === d.span && c.start === d.start && c.from === d.from && c.to === d.to && c.gain === d.gain && c.off === d.off && c.fadeIn === d.fadeIn && c.fadeOut === d.fadeOut && c.keys === d.keys && c.fns === d.fns); });

/** The project at another speed. Whatever is on the grid stays on it, notes follow, and recordings keep their own length. */
export function atTempo(p: Project, bpm: number): Project {
  const was = bpmOf(p), by = was / bpm; if (by === 1) return p.set?.bpm === bpm ? p : { ...p, set: { ...p.set, bpm } };
  const plug = <T extends Track['fx'][number]>(d: T): T => { const n = { ...d, ...moveKeys(d, 0, by) }; return 'bpm' in d.p && Math.abs(d.p.bpm - was) < 0.5 ? { ...n, p: { ...d.p, bpm: Math.max(40, Math.min(220, Math.round(bpm))) } } : n; };
  const clip = (c: Piece): Piece => (c.notes ? { ...c, ...moveKeys(c, 0, by), start: c.start * by, from: c.from * by, to: c.to * by, fadeIn: c.fadeIn * by, fadeOut: c.fadeOut * by } : { ...c, start: c.start * by });
  return { ...p, set: { ...p.set, bpm }, master: { ...p.master, ...moveKeys(p.master, 0, by), fx: p.master.fx.map(plug) }, tracks: p.tracks.map((k) => ({ ...k, ...moveKeys(k, 0, by), fx: k.fx.map(plug), ...(k.inst && { inst: k.inst.map(plug) }), clips: k.clips.map(clip) })) };
}
