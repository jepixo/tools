import type { Preset } from './presets';

/** What a sound plays when it is tried out in the library: a few notes that suit its kind, as fives of beat, key, touch, length and level. */
const line = (keys: (number | null)[], each: number, long: number, v = 0.8): number[] => keys.flatMap((k, i) => (k === null ? [] : [i * each, k, i % 4 ? v * 0.85 : v, long, 1]));
const chord = (keys: number[], at: number, long: number, v = 0.7): number[] => keys.flatMap((k) => [at, k, v, long, 1]);
const BY: Record<string, number[]> = {
  Bass: line([36, null, 36, 39, null, 43, 41, 36], 0.5, 0.42), Lead: [...line([72, 75, 79, 77, null, 75, 74], 0.5, 0.48), 3.5, 72, 0.8, 1.2, 1], Pad: [...chord([48, 60, 63, 67, 70], 0, 4)], Keys: [...chord([48, 63, 67, 70], 0, 1.4), ...chord([53, 63, 68, 72], 1.5, 1.4), 3, 79, 0.8, 0.45, 1, 3.5, 75, 0.7, 1, 1],
  Pluck: line([60, 67, 72, 75, 79, 75, 72, 67], 0.25, 0.25), 'Bell and mallet': line([72, 79, 75, 84, null, 82, 79, 72], 0.375, 0.7), Strings: [...chord([48, 60, 63, 67], 0, 1.9), ...chord([46, 58, 62, 65], 2, 2)], 'Brass and wind': [0, 60, 0.8, 0.45, 1, 0.5, 63, 0.8, 0.45, 1, 1, 67, 0.9, 1.4, 1, 2.5, 65, 0.8, 0.45, 1, 3, 63, 0.7, 1.2, 1], Voice: [...chord([48, 55, 60, 63], 0, 2), ...chord([46, 53, 58, 62], 2, 2)],
  Organ: [...chord([48, 60, 64, 67], 0, 0.9), ...chord([53, 60, 65, 69], 1, 0.9), ...chord([55, 62, 65, 71], 2, 0.9), ...chord([48, 60, 64, 67], 3, 1.2)], Sequence: chord([48, 60, 63, 67], 0, 4), Texture: chord([48], 0, 5), 'Hit and riser': chord([48], 0, 3), Chip: line([72, 76, 79, 84, 83, 79, 76, 72], 0.25, 0.22), 'Made of nodes': [...chord([48, 60], 0, 1.8), ...chord([51, 63], 2, 1.8)],
  Drums: [[0, 36], [1.5, 36], [2.5, 36], [1, 38], [3, 38], [3.75, 40], ...[0, 1, 2, 3, 4, 5, 6].map((i) => [i * 0.5, 42]), [3.5, 46], [2.75, 37], [3.25, 45]].flatMap(([t, p]) => [t, p, p === 42 ? 0.55 : 0.85, 0.2, 1]),
};
/** In seconds, at a tempo. One voice at a time gets one key at a time. */
export function phraseOf(p: Pick<Preset, 'cat' | 'kind' | 'p'>, bpm = 112): number[] {
  const own = p.kind === 'drums' ? BY.Drums : p.cat === 'Drums' ? line([48, 48, 55, null, 60, 55, 48, 43], 0.5, 0.4) : (p.p?.chord ?? 0) > 0 && !['Hit and riser', 'Texture'].includes(p.cat) ? line([60, null, 60, 63, null, 58, null, null], 0.5, 0.45) : BY[p.cat], l = [...own], beat = 60 / bpm, mono = (p.p?.mode ?? 0) > 0;
  const out: number[] = [], seen = new Set<number>(); for (let i = 0; i < l.length; i += 5) { if (mono && p.kind !== 'drums') { if (seen.has(l[i])) continue; seen.add(l[i]); } out.push(l[i] * beat, l[i + 1], l[i + 2], l[i + 3] * beat, l[i + 4]); } return out;
}
