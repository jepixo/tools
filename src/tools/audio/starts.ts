import { HUE } from '../../app/ToolIcon';
import { uid } from '../media/small';
import { IDEAS, VOICE } from './ideas';
import { freshOf, paramsOf } from './devices';
import { notesPiece, trackOf, type Cell, type Project, type Scene, type Track } from './mixer';
import { INSTRUMENTS } from './synth/instruments';
import { PRESETS } from './synth/presets';
import { SCALES } from './scales';

/* Songs to begin with. Each one is a handful of ideas on fitting sounds, as patterns and laid out on the timeline, to play at once and to take apart. */
export interface Start { name: string; about: string; hue: string; bpm: number; key: number; scale: string; swing?: number; beats?: number; /** Sound, idea and level. The parts come in one after another. */ parts: [string, string, number][] }
export const STARTS: Start[] = [
  { name: 'Lo-fi', about: 'Dusty drums and soft chords', hue: HUE.yellow, bpm: 78, key: 9, scale: 'Minor', swing: 0.42, parts: [['Dusty tape kit', 'Drums', 0.9], ['Suitcase glow', 'Chords', 0.8], ['Rubber floor', 'Bass', 0.85], ['Rain drops', 'Runs', 0.4]] },
  { name: 'House', about: 'Four to the floor', hue: HUE.green, bpm: 124, key: 5, scale: 'Minor', parts: [['Studio kit', 'Drums', 0.95], ['Soft poly', 'Chords', 0.65], ['Rubber floor', 'Bass', 0.9], ['Rain drops', 'Runs', 0.45]] },
  { name: 'Trap', about: 'Deep bass and rolling hats', hue: HUE.red, bpm: 142, key: 1, scale: 'Harmonic minor', parts: [['Studio kit', 'Drums', 0.95], ['Rain drops', 'Melody', 0.6], ['Rubber floor', 'Bass', 0.95]] },
  { name: 'Ambient', about: 'Slow, wide and warm', hue: HUE.blue, bpm: 70, key: 2, scale: 'Lydian', parts: [['Soft poly', 'Chords', 0.8], ['Rain drops', 'Runs', 0.4]] },
];
export function begun(st: Start): Project {
  const find = (n: string, kind: string) => PRESETS.find((p) => p.name === n) ?? PRESETS.find((p) => p.name === VOICE[kind as keyof typeof VOICE])!, scenes: Scene[] = ['Intro', 'Verse', 'Chorus'].map((name) => ({ id: uid(), name })), beat = 60 / st.bpm, bar = st.beats ?? 4, k = { root: st.key, steps: SCALES.find(([n]) => n === st.scale)![1] }, long = 4 * bar;
  const tracks: Track[] = st.parts.map(([sound, idea, gain], i) => {
    const p = find(sound, IDEAS.find((x) => x.name === idea)?.kind ?? idea), pickIdea = (turn: number) => IDEAS.find((x) => x.name === idea) ?? IDEAS.filter((x) => x.kind === idea && (x.kind !== 'Drums' || !x.bpm || Math.abs(x.bpm - st.bpm) < 26))[turn] ?? IDEAS.find((x) => x.kind === idea)!, cells: Record<string, Cell> = {};
    scenes.forEach((s, n) => { if (n === 0 && i > 1) return; const x = pickIdea(0), notes = x.make(k, n); cells[s.id] = { id: uid(), name: x.name, notes, span: Math.ceil(x.beats / bar) * bar }; });
    const t: Track = { ...trackOf(p.name, HUE[INSTRUMENTS[p.kind].hue]), gain, inst: [{ id: uid(), kind: p.kind, on: true, p: paramsOf(p.kind, p.p), own: { ...p.own, from: p.name } }], fx: freshOf(p.fx ?? []), cells };
    t.clips = scenes.flatMap((s, n) => (cells[s.id] ? [{ ...notesPiece(s.name, cells[s.id].notes!, cells[s.id].span, n * long * beat, beat, long), cell: s.id }] : [])); return t;
  });
  return { set: { bpm: st.bpm, key: st.key, scale: SCALES.findIndex(([n]) => n === st.scale), swing: st.swing, bars: true, ...(st.beats && { beats: st.beats }) }, scenes, tracks, master: { gain: 1, fx: [] } };
}
