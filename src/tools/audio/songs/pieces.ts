import { HUE } from '../../../app/ToolIcon';
import type { Song } from './build';
import { by, chords, drums, fill, low, pedal, road, run, tune } from './score';

/* Finished songs to open, play and take apart. All of them were written for this studio, except the piano piece, which is Beethoven's. */
const { red, green, blue, yellow } = HUE;

/* ---------- A waltz for a clock that runs wrong ---------- */
function hour(): Song {
  const A = 'Gm:3 Gm:3 | Ab:3 Abmaj7:3 | F#dim7:3 Cm/G:3 | D7b9:3 Gm:3', S = 'Gm:3 Eb/G:3 Cm:3 Ab:3 | F:3 Bb:3 Adim7:3 D:3 | Gm:3 Bm:3 Eb:3 Cm:3 | Ab:3 Gm/Bb:3 Dsus4:3 D7:3';
  const melody = 'D5:2! C#5:.5 D5:.5 | G4:3 | Eb5:2! D5:.5 Eb5:.5 | C5:2 Ab4:1 | A4:1 C5:1 Eb5:1! | D5:1.5 C5:1.5 | F#5:2! Eb5:1 | D5:3';
  const grand = 'D5:2 G5:1 | G5:1.5! F5:.5 Eb5:1 | Eb5:2 D5:.5 C5:.5 | C5:3 | C5:1 F5:1! A5:1! | Bb5:2! F5:1 | Gb5:1.5 Eb5:.5 C5:1 | D5:3 | D5:1 G5:1! Bb5:1! | B5:2!! F#5:1 | Bb5:2! G5:1 | G5:1 C6:2!! | C6:1! Bb5:1 Ab5:1 | Bb5:2! G5:1 | A5:1.5 G5:1.5 | F#5:3!';
  const second = 'Bb3:3 | D4:1.5 G4:1.5 | Ab4:3 | C4:1 Eb4:1 G4:1 | Eb4:3 | G4:1.5 Eb4:1.5 | C4:1 D4:1 F#4:1 | G4:3', tick = 'G5:.5! D5:.5? G5:.5 D5:.5? G5:.5 D5:.5?';
  const ticks = (bars: number) => fill(tune(tick, 0.5, { long: 0.4 }), 3, bars * 3), a = road(A), s = road(S), box = run(a, 0.5, [0, 2, 1, 3, 2, 1], { n: 4, mid: 79, v: 0.5, lean: 6, long: 1.6 });
  return {
    name: 'The Borrowed Hour', about: 'A crooked waltz of ticking, old wires and a big orchestra', hue: yellow, bpm: 92, beats: 3, unit: 4, key: 7, scale: 'Harmonic minor', order: [['Clock', 8], ['Figure', 8], ['Machine', 8], ['Swell', 16], ['Undone', 8]],
    buses: [{ name: 'Hall', hue: blue, gain: 0.9, fx: [['reverb', { decay: 4.2, size: 0.85, pre: 30, damp: 0.45, low: 180, mix: 1 }]] }],
    parts: [
      { name: 'Ticking', sound: 'Log and moss', hue: yellow, gain: 0.55, pan: -0.25, to: { Hall: 0.16 }, in: { Clock: ticks(8), Figure: ticks(8), Machine: ticks(8), Swell: ticks(16), Undone: tune('G5:.5! D5:.5? G5:.5 D5:.5? G5:.5 D5:.5? | G5:1! D5:1? G5:1 | G5:1! D5:1? G5:1 | G5:1.5 D5:1.5? | G5:1.5 D5:1.5? | G5:3 | G5:3? | -:3', 0.5, { long: 0.3 }) } },
      { name: 'Deep pipes', sound: 'Low drone pipes', hue: blue, gain: 0.42, to: { Hall: 0.3 }, in: { Clock: tune('G2+D3:12 | Ab2+Eb3:6 | G2+D3:6', 0.6), Figure: low(a, [[0, 3]], { mid: 43, v: 0.55, bar: 3 }), Undone: tune('G2+D3:24', 0.5) } },
      { name: 'Music box', sound: 'Music box', hue: yellow, gain: 0.5, pan: 0.2, to: { Hall: 0.35 }, in: { Clock: box.filter((n) => n.t >= 12), Figure: box, Machine: by(box, 0, 0, 0.85), Undone: box.filter((n) => n.t < 15) } },
      { name: 'Theremin', sound: 'Theremin night', hue: green, gain: 0.5, to: { Hall: 0.45 }, in: { Figure: tune(melody, 0.72, { long: 1.01 }), Undone: tune('-:9 | D5:2 C#5:.5 D5:.5 | G4:3 | Eb5:3? | D5:6??', 0.62, { long: 1.01 }) } },
      { name: 'Plucked strings', sound: 'Pizzicato', hue: green, gain: 0.55, pan: 0.3, to: { Hall: 0.25 }, in: { Figure: chords(a, { n: 3, mid: 62, v: 0.55, bar: 3, at: [[1, 0.4], [2, 0.4, 0.8]] }), Machine: [...chords(a, { n: 3, mid: 64, v: 0.6, bar: 3, at: [[1, 0.4], [2, 0.4, 0.8]] }), ...low(a, [[0, 0.5]], { mid: 43, v: 0.8, bar: 3 })] } },
      { name: 'Clarinet', sound: 'Clarinet lamp', hue: red, gain: 0.62, pan: -0.2, to: { Hall: 0.3 }, in: { Machine: tune(melody, 0.6, { up: -12, long: 1.01 }) } },
      { name: 'Second voice', sound: 'Lonely cello', hue: red, gain: 0.45, pan: 0.15, to: { Hall: 0.3 }, in: { Machine: tune(second, 0.62, { long: 1.01 }), Swell: tune('Bb3:1.5 D4:1.5 | G4:3 | G4:1.5 Eb4:1.5 | Eb4:1 Ab4:2 | A4:3 | D4:1.5 F4:1.5 | Eb4:1 C4:1 A3:1 | F#4:3 | G4:1.5 D4:1.5 | F#4:1 B4:2 | G4:1.5 Eb4:1.5 | Eb4:1 G4:2 | Eb4:1.5 C4:1.5 | D4:3 | G4:1.5 E4:1.5 | A4:3', 0.72, { long: 1.01 }) } },
      { name: 'Violins', sound: 'Section one', hue: green, gain: 1.15, pan: -0.25, to: { Hall: 0.4 }, in: { Machine: chords(a, { n: 3, mid: 67, v: 0.34 }), Swell: tune(grand, 0.8, { long: 1.02 }) }, move: { gain: '0:0.35 16:0.4 23:1 24:1.2 40:1.2' } },
      { name: 'Trembling strings', sound: 'Tremor bows', hue: green, gain: 0.5, pan: 0.3, to: { Hall: 0.35 }, in: { Swell: chords(s, { n: 4, mid: 65, v: 0.62 }) } },
      { name: 'Horns', sound: 'Brass section', hue: red, gain: 0.78, pan: 0.1, to: { Hall: 0.35 }, in: { Swell: tune(grand, 0.74, { up: -12, long: 1.0 }).filter((n) => n.t >= 12) } },
      { name: 'Choir', sound: 'Aah choir', hue: blue, gain: 0.5, to: { Hall: 0.5 }, in: { Swell: chords(s, { n: 4, mid: 60, v: 0.6 }) }, move: { gain: '0:0.1 24:0.2 32:0.5 40:0.6' } },
      { name: 'Church organ', sound: 'Full cathedral', hue: yellow, gain: 0.36, to: { Hall: 0.35 }, in: { Swell: [...chords(s, { n: 4, mid: 62, v: 0.6 }), ...low(s, [[0, 3]], { mid: 36, bar: 3 })].filter((n) => n.t >= 24) } },
      { name: 'Double basses', sound: 'Bowed low', hue: blue, gain: 0.75, to: { Hall: 0.15 }, in: { Machine: low(a, [[0, 0.9], [1, 0.9, 1, 0.8], [2, 0.9, 2, 0.7]], { mid: 38, v: 0.62, bar: 3 }), Swell: low(s, [[0, 1.9], [2, 0.95, 1, 0.85]], { mid: 38, v: 0.82, bar: 3 }) } },
      { name: 'Timpani', sound: 'Timpani roll', hue: red, gain: 0.7, to: { Hall: 0.3 }, in: { Swell: low(s, [[0, 1], [2, 0.5, 1, 0.7], [2.5, 0.5, 0, 0.85]], { mid: 43, v: 0.8, bar: 3 }) } },
      { name: 'War drums', sound: 'Trailer drums', hue: red, gain: 0.7, to: { Hall: 0.2 }, in: { Swell: drums(`K ${'X-----------'.repeat(8)}${'X-----X---x-'.repeat(8)}\nM ${'--------x---'.repeat(8)}${'----x---x-xx'.repeat(8)}\nX X${'-'.repeat(95)}X${'-'.repeat(95)}`) } },
    ],
    sounds: [{ name: 'Reverse cymbal', cat: 'Hits and rises', bar: 24, end: true, gain: 0.5, hue: yellow }, { name: 'Trailer hit', cat: 'Hits and rises', bar: 24, gain: 0.55, hue: red }, { name: 'Dread hit', cat: 'Horror', bar: 40, gain: 0.6, hue: red }],
    master: [['comp', { threshold: -16, ratio: 2, attack: 25, release: 200, makeup: 1.5 }], ['limit', { ceiling: -1 }]],
  };
}

/* ---------- One figure that keeps getting faster ---------- */
function faster(): Song {
  const R = 'F#madd9:4 Dmaj7:4 A:4 E:4 | Bm9:4 F#m/A:4 D:4 C#sus4:2 C#:2', r = road(R), line = 'C#4:3 F#4:1 | F#4:2 E4:2 | E4:3 A4:1 | G#4:4 | C#5:2! B4:2 | A4:3 C#5:1 | D5:2! C#5:1 B4:1 | F#4:2 F4:2', open = 'C#5:2 F#5:2! | F#5:3 E5:1 | E5:2 A5:2! | G#5:4 | B5:2! C#6:1! A5:1 | A5:3 G#5:1 | F#5:2 A5:1! D5:1 | F#5:2 F5:2';
  const w2 = [0, 2, 3, 5, 4, 3, 2, 1], w3 = [0, 1, 2, 3, 4, 5, 4, 3, 2, 3, 1, 2], w4 = [0, 2, 1, 3, 2, 4, 3, 5, 4, 5, 3, 4, 2, 3, 1, 2], w6 = [0, 1, 2, 3, 4, 5, 5, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 3, 2, 3, 2, 1, 2];
  const bow = (step: number, w: number[], v: number, lean: number, mid = 73) => run(r, step, w, { n: 6, mid, v, lean, long: 0.92, grow: 0.25 }), pulse = (v: number) => low(r, Array.from({ length: 8 }, (_, i): [number, number, number, number] => [i / 2, 0.42, i === 7 ? 2 : 0, i % 4 ? 0.8 : 1]), { mid: 42, v });
  return {
    name: 'Faster Than Thought', about: 'One string figure that doubles and doubles until it bursts', hue: red, bpm: 122, beats: 4, unit: 4, key: 6, scale: 'Minor', order: [['Twos', 8], ['Threes', 8], ['Fours', 8], ['Sixes', 8], ['All in', 8], ['Held breath', 2], ['Wide open', 8], ['Wide open', 8], ['After', 8]],
    buses: [{ name: 'Hall', hue: blue, gain: 0.85, fx: [['reverb', { decay: 3.2, size: 0.75, pre: 24, damp: 0.4, low: 200, mix: 1 }]] }],
    parts: [
      { name: 'First violin', sound: 'Solo violin', hue: green, gain: 1.35, pan: -0.18, to: { Hall: 0.35 }, in: { Twos: bow(0.5, w2, 0.55, 4), Threes: bow(1 / 3, w3, 0.62, 3), Fours: bow(0.25, w4, 0.66, 4), Sixes: bow(1 / 6, w6, 0.68, 6), 'All in': bow(1 / 6, w6, 0.8, 6), 'Held breath': tune('C#6:8', 0.42), 'Wide open': bow(1 / 6, w6, 0.74, 6), After: tune('-:16 | C#6:4? | A5:4? | F#5:8??', 0.5) } },
      { name: 'Short strings', sound: 'Short bows', hue: green, gain: 0.44, pan: 0.28, to: { Hall: 0.28 }, in: { Fours: bow(0.5, w2, 0.5, 4, 66), Sixes: bow(0.25, w4, 0.62, 4, 66), 'All in': bow(0.25, w4, 0.76, 4, 66), 'Wide open': bow(0.25, w4, 0.72, 4, 66) } },
      { name: 'Cello', sound: 'Lonely cello', hue: red, gain: 0.72, pan: 0.1, to: { Hall: 0.3 }, in: { Threes: tune(line, 0.6, { long: 1.01 }), Fours: tune(line, 0.7, { long: 1.01 }), Sixes: tune(line, 0.78, { long: 1.01 }), 'All in': tune(line, 0.85, { long: 1.01 }), After: tune('C#4:4? | F#4:4? | E4:4? | G#3:4? | F#3:16??', 0.55, { long: 1.01 }) } },
      { name: 'Violins', sound: 'Section one', hue: green, gain: 1.1, pan: -0.25, to: { Hall: 0.4 }, in: { 'All in': chords(r, { n: 4, mid: 70, v: 0.55 }), 'Wide open': tune(open, 0.85, { long: 1.02 }) }, move: { gain: '0:0.2 32:0.25 40:1 42:1.15 58:1.15' } },
      { name: 'Horns', sound: 'Brass section', hue: red, gain: 0.52, to: { Hall: 0.35 }, in: { 'All in': low(r, [[0, 3.9]], { mid: 48, v: 0.7 }), 'Wide open': [...tune(open, 0.8, { up: -12 }), ...low(r, [[0, 3.9]], { mid: 42, v: 0.7 })] }, move: { gain: '0:0.1 32:0.1 40:0.5 58:0.6' } },
      { name: 'Choir', sound: 'Monk hall', hue: blue, gain: 0.5, to: { Hall: 0.45 }, in: { Sixes: chords(r, { n: 3, mid: 55, v: 0.5 }), 'All in': chords(r, { n: 4, mid: 57, v: 0.6 }), 'Wide open': chords(r, { n: 4, mid: 59, v: 0.72 }) }, move: { gain: '0:0.05 24:0.1 40:0.5 58:0.5' } },
      { name: 'Low bows', sound: 'Bowed low', hue: blue, gain: 0.8, to: { Hall: 0.18 }, in: { Threes: low(r, [[0, 3.9]], { mid: 40, v: 0.55 }), Fours: low(r, [[0, 3.9]], { mid: 40, v: 0.7 }), Sixes: low(r, [[0, 1.9], [2, 1.9]], { mid: 40, v: 0.8 }), 'All in': low(r, [[0, 1.9], [2, 1.9]], { mid: 40, v: 0.9 }), 'Wide open': low(r, [[0, 3.9]], { mid: 40, v: 0.9 }), After: tune('F#2:32', 0.45) } },
      { name: 'Pulse', sound: 'Berlin school', hue: yellow, gain: 0.42, pan: -0.1, to: { Hall: 0.1 }, in: { Fours: pulse(0.55), Sixes: pulse(0.7), 'All in': pulse(0.8), 'Wide open': pulse(0.8) }, move: { gain: '0:0.1 16:0.15 40:0.45 58:0.42' } },
      { name: 'Low end', sound: 'Cinema low', hue: blue, gain: 0.55, in: { 'All in': low(r, [[0, 3.9]], { mid: 30, v: 0.7 }), 'Wide open': low(r, [[0, 3.9]], { mid: 30, v: 0.85 }) } },
      { name: 'Ticking', sound: 'Rosewood bars', hue: yellow, gain: 0.36, pan: 0.35, to: { Hall: 0.12 }, in: Object.fromEntries((['Twos', 'Threes', 'Fours', 'Sixes', 'All in'] as const).map((n, i) => [n, fill(tune('F#6:1!', 0.36 + i * 0.08, { long: 0.3 }), i === 0 ? 1 : [1, 1 / 3, 0.25, 1 / 6, 1 / 6][i]!, 32)])) },
      { name: 'Drums', sound: 'Trailer drums', hue: red, gain: 0.7, to: { Hall: 0.2 }, in: { Sixes: drums(`K ${'x---------------'.repeat(4)}${'x-------x-------'.repeat(4)}`), 'All in': drums(`K ${'X-----x-X-----x-'.repeat(6)}${'X---X---X---X---X-X-X-X-XXXXXXXX'}\nM ${'----x-------x-x-'.repeat(6)}${'--x---x---x---x--x-x-x-xxxxxxxxx'}`), 'Wide open': drums(`K ${'X-----X-X-------'.repeat(8)}\nM ${'----x-------x-xx'.repeat(8)}\nX X${'-'.repeat(127)}`) } },
      { name: 'Piano', sound: 'Felt piano', hue: yellow, gain: 0.8, to: { Hall: 0.35 }, in: { Twos: chords(r, { n: 3, mid: 57, v: 0.36 }), 'Wide open': chords(r, { n: 4, mid: 62, v: 0.6, at: [[0, 1.9], [2, 1.9, 0.8]] }), After: [...chords(road('F#madd9:4 Dmaj7:4 A:4 E:4 F#madd9:16'), { n: 4, mid: 62, v: 0.42, roll: 0.06 }), ...low(road('F#madd9:4 Dmaj7:4 A:4 E:4 F#madd9:16'), [[0, 4]], { mid: 42, v: 0.42, bar: 16 })] } },
    ],
    sounds: [{ name: 'Long riser', cat: 'Hits and rises', bar: 42, end: true, gain: 0.34, hue: yellow, to: { Hall: 0.2 } }, { name: 'Trailer hit', cat: 'Hits and rises', bar: 42, gain: 0.6, hue: red }, { name: 'Sub boom', cat: 'Hits and rises', bar: 58, gain: 0.55, hue: red }],
    master: [['comp', { threshold: -15, ratio: 2.2, attack: 20, release: 160, makeup: 1.5 }], ['limit', { ceiling: -1 }]],
  };
}

/* ---------- Late, and it rains ---------- */
function platform(): Song {
  const A = road('Fm9:4 Bb13:4 Ebmaj9:4 C7b9:4 | Fm9:4 Bb13:4 Ebmaj9:4 C7b9:4'), B = road('Abmaj9:4 G7b9:4 Cm9:4 F13:4 | Abmaj9:4 Bb13:4 Ebmaj9:4 C7b9:4'), hits: [number, number, number?][] = [[0, 2.4], [2.75, 1.1, 0.8]];
  const guitar = '-:.5 C5:.5 Eb5:1! D5:.5 C5:1.5 | D5:1 Bb4:.5 G4:2.5 | -:.5 G4:.5 Bb4:1 F5:1! Eb5:1 | Db5:1.5 Bb4:.5 C5:2 | -:.5 Ab4:.5 C5:.5 Eb5:1 G5:1.5! | F5:1 D5:1 C5:.5 Bb4:1.5 | G4:1 Bb4:.5 D5:1.5! C5:.5 Bb4:.5 | G4:4?', horn = 'C5:2 Eb5:1! Bb4:1 | B4:1.5 Ab4:.5 F4:2 | -:.5 G4:.5 C5:1 Eb5:1! D5:1 | D5:2 A4:2 | C5:1 Eb5:1 G5:2! | F5:1.5 D5:.5 C5:1 Bb4:1 | G4:1 Bb4:1 D5:2! | Db5:1 Bb4:1 G4:2';
  const beat = `K ${'x-----x---x-----x--x--x---x-----'.repeat(4)}\nS ${'----x-------x-------x-------x--o'.repeat(4)}\nH ${'x-o-x-o-x-o-x-oox-o-x-o-x-o-xoo-'.repeat(4)}`, bass = (l: typeof A) => low(l, [[0, 1.4], [1.5, 0.45, 0, 0.7], [2.5, 0.9, 1, 0.8], [3.5, 0.45, 2, 0.6]], { mid: 36, v: 0.8 });
  return {
    name: 'Platform Four', about: 'Lo-fi for a late train, with rain on the roof', hue: blue, bpm: 76, beats: 4, unit: 4, key: 3, scale: 'Major', swing: 0.38, order: [['Waiting', 4], ['Seat', 8], ['Window', 8], ['Seat', 8], ['Window', 8], ['Last stop', 4]],
    buses: [{ name: 'Small room', hue: blue, gain: 0.8, fx: [['reverb', { decay: 1.4, size: 0.4, damp: 0.6, mix: 1 }]] }, { name: 'Echo', hue: green, gain: 0.6, fx: [['delay', { time: 592, back: 0.36, high: 2600, mix: 1 }]] }],
    parts: [
      { name: 'Drums', sound: 'Lofi dust', hue: red, gain: 0.82, fx: [['tape', { drive: 6, wow: 0.1, tone: 7000 }]], in: { Seat: drums(beat), Window: drums(beat), 'Last stop': drums('K x---------------\nH x---------------') } },
      { name: 'Electric piano', sound: 'Suitcase glow', hue: green, gain: 0.7, fx: [['tape', { drive: 4, wow: 0.35, flutter: 0.25, tone: 6500 }]], to: { 'Small room': 0.25 }, in: { Waiting: chords(road('Fm9:4 Bb13:4 Ebmaj9:4 C7b9:4'), { n: 4, mid: 62, v: 0.5, roll: 0.05 }), Seat: chords(A, { n: 4, mid: 62, v: 0.58, at: hits, roll: 0.02 }), Window: chords(B, { n: 4, mid: 62, v: 0.6, at: hits, roll: 0.02 }), 'Last stop': chords(road('Abmaj9:4 Bb13:4 Ebmaj9:8'), { n: 4, mid: 62, v: 0.48, roll: 0.07 }) } },
      { name: 'Bass', sound: 'Tape sub', hue: blue, gain: 0.85, in: { Seat: bass(A), Window: bass(B), 'Last stop': low(road('Abmaj9:4 Bb13:4 Ebmaj9:8'), [[0, 7.8]], { mid: 36, v: 0.7, bar: 8 }) } },
      { name: 'Guitar', sound: 'Clean electric', hue: yellow, gain: 1.5, pan: -0.25, to: { 'Small room': 0.2, Echo: 0.22 }, in: { Seat: tune(guitar, 0.62) } },
      { name: 'Muted trumpet', sound: 'Muted trumpet', hue: red, gain: 0.85, pan: 0.15, to: { 'Small room': 0.3, Echo: 0.2 }, in: { Window: tune(horn, 0.62, { long: 0.97 }) } },
      { name: 'Vibraphone', sound: 'Jazz vibes', hue: yellow, gain: 1.05, pan: 0.35, to: { 'Small room': 0.3, Echo: 0.3 }, in: { Waiting: tune('-:2 G5:1 Bb5:1 | D6:3 -:1 | -:2 D6:1 Bb5:1 | G5:4', 0.45), Window: tune('-:3 G5:.5 Bb5:.5? | -:4 | -:3 D6:.5 Bb5:.5? | -:4 | -:3 Bb5:.5 C6:.5? | -:4 | -:2 D6:1 Bb5:1? | -:4', 0.45), 'Last stop': tune('C6:2 G5:2 | D6:2 C6:2 | Bb5:8', 0.4) } },
    ],
    sounds: [{ name: 'Vinyl crackle', cat: 'Places', bar: 0, bars: 40, gain: 0.16, hue: yellow }, { name: 'Rain on a window', cat: 'Weather and sky', bar: 0, bars: 40, gain: 0.2, hue: blue }],
    master: [['comp', { threshold: -18, ratio: 2, attack: 30, release: 220, makeup: 2.5 }], ['limit', { ceiling: -1 }]],
  };
}

/* ---------- A market with the lights on ---------- */
function bazaar(): Song {
  const R = 'Dm9:4 Bbmaj7:4 Gm9:4 A7b9:4 | Dm9:4 Bbmaj7:4 Gm9:4 A7b9:4', r = road(R), riff = 'D5:.75! C#5:.25 D5:.5 F5:.5 E5:.5 D5:.5 -:1 | Bb4:.5 D5:.5 F5:.75! E5:.25 F5:1 -:1 | G5:.75! F5:.25 E5:.5 D5:.5 Bb4:.5 D5:.5 -:1 | C#5:.5 E5:.5 G5:.5! F5:.5 E5:.5 C#5:.5 A4:1 | D5:.75! C#5:.25 D5:.5 F5:.5 A5:.5! G5:.5 F5:1 | F5:.5 E5:.5 D5:.75 C5:.25 D5:1 -:1 | G5:.5! A5:.5 Bb5:.5! A5:.5 G5:.5 F5:.5 E5:1 | C#5:.5 E5:.5 G5:.5 E5:.5 C#5:1 -:1';
  const four = `K ${'X---X---X---X---'.repeat(8)}\nO ${'--x---x---x---x-'.repeat(8)}`, clap = `\nC ${'----x-------x---'.repeat(8)}\nH ${'x-ox-oxxx-ox-oxx'.repeat(8)}`, stab: [number, number, number?][] = [[0.5, 0.3], [1.25, 0.3, 0.85], [2.5, 0.3], [3.25, 0.5, 0.9]], bass = low(r, [[0.5, 0.4], [1.5, 0.4], [1.75, 0.2, 2, 0.7], [2.5, 0.4], [3.5, 0.3], [3.75, 0.2, 1, 0.8]], { mid: 36, v: 0.86 }), tabla = drums(`K ${'x---------x-----'.repeat(8)}\nS ${'--x-x-x---x-x-x-'.repeat(8)}\nT ${'x-------x-------'.repeat(8)}`), pump: [string, Record<string, number>] = ['rhythm', { bpm: 122, beat: 3, depth: 0.55, hold: 0.9, smooth: 40 }];
  return {
    name: 'Neon Bazaar', about: 'House with a sitar, a tabla and a proper drop', hue: green, bpm: 122, beats: 4, unit: 4, key: 2, scale: 'Harmonic minor', order: [['Doors', 8], ['Groove', 8], ['Riff', 8], ['Break', 8], ['Build', 4], ['Drop', 8], ['Drop', 8], ['Home', 8]],
    buses: [{ name: 'Room', hue: blue, gain: 0.8, fx: [['reverb', { decay: 2.2, size: 0.55, damp: 0.35, low: 220, mix: 1 }]] }, { name: 'Echo', hue: green, gain: 0.7, fx: [['delay', { time: 369, back: 0.42, ping: 0.9, high: 4200, mix: 1 }]] }],
    parts: [
      { name: 'Drums', sound: 'Deep house', hue: red, gain: 0.78, in: { Doors: drums(four), Groove: drums(four + clap), Riff: drums(four + clap), Build: drums(`K x---x---x---x---x---x---x---x---x-x-x-x-x-x-x-x-xxxxxxxxxxxx----\nS ${'----x-------x-------x---x---x---'}${'x-x-x-x-x-x-x-x-xxxxxxxxxxxx----'}`), Drop: drums(`${four}${clap}\nX X${'-'.repeat(127)}\nR ${'---x--x----x--x-'.repeat(8)}`), Home: drums(four) } },
      { name: 'Tabla', sound: 'Tabla table', hue: red, gain: 0.55, pan: 0.22, to: { Room: 0.18 }, in: { Doors: tabla, Groove: tabla, Riff: tabla, Break: by(tabla, 0, 0, 0.8), Drop: tabla, Home: tabla } },
      { name: 'Bass', sound: 'Deep dish', hue: blue, gain: 0.82, in: { Groove: bass, Riff: bass, Drop: bass } },
      { name: 'Organ stabs', sound: 'House organ', hue: yellow, gain: 0.7, pan: -0.15, to: { Room: 0.2, Echo: 0.15 }, in: { Groove: chords(r, { n: 4, mid: 62, v: 0.66, at: stab }), Riff: chords(r, { n: 4, mid: 62, v: 0.62, at: stab }), Drop: chords(r, { n: 4, mid: 65, v: 0.74, at: stab }) } },
      { name: 'Sitar', sound: 'Sitar bazaar', hue: yellow, gain: 1.5, pan: 0.08, to: { Room: 0.25, Echo: 0.22 }, in: { Riff: tune(riff, 0.75), Break: tune('D5:4 | F5:3 E5:1 | D5:2 Bb4:2 | C#5:4 | D5:2 F5:2 | A5:4! | Bb5:2 A5:1 G5:1 | E5:4', 0.62, { long: 1.05 }), Drop: tune(riff, 0.85) } },
      { name: 'Bright pluck', sound: 'Trance pluck', hue: green, gain: 0.7, pan: -0.2, to: { Room: 0.2, Echo: 0.3 }, in: { Break: run(r, 0.5, [0, 2, 4, 1, 3, 2, 4, 3], { n: 5, mid: 74, v: 0.5 }), Build: run(road('Dm9:4 Bbmaj7:4 Gm9:4 A7b9:4'), 0.25, [0, 2, 4, 1, 3, 2, 4, 3], { n: 5, mid: 76, v: 0.6 }), Drop: tune(riff, 0.7, { up: 12 }) } },
      { name: 'Wide pad', sound: 'Velvet curtain', hue: blue, gain: 0.95, fx: [pump], to: { Room: 0.3 }, in: { Riff: chords(r, { n: 4, mid: 60, v: 0.5 }), Break: chords(r, { n: 5, mid: 62, v: 0.6 }), Build: chords(road('Dm9:4 Bbmaj7:4 Gm9:4 A7b9:4'), { n: 5, mid: 64, v: 0.65 }), Drop: chords(r, { n: 5, mid: 62, v: 0.62 }), Home: chords(r, { n: 4, mid: 60, v: 0.5 }) }, move: { gain: '0:0.95 48:0.95 52:0.9 60:0.03' } },
      { name: 'Voices', sound: 'Ooh choir', hue: blue, gain: 0.62, to: { Room: 0.45 }, in: { Break: chords(r, { n: 3, mid: 67, v: 0.52 }), Drop: chords(r, { n: 3, mid: 67, v: 0.4 }) } },
    ],
    sounds: [{ name: 'Riser', cat: 'Hits and rises', bar: 35.75, end: true, gain: 0.45, hue: yellow }, { name: 'Soft impact', cat: 'Hits and rises', bar: 36, gain: 0.55, hue: red }, { name: 'Reverse cymbal', cat: 'Hits and rises', bar: 8, end: true, gain: 0.4, hue: yellow }, { name: 'Market', cat: 'Places', bar: 0, bars: 8, gain: 0.2, hue: green }],
    master: [['comp', { threshold: -14, ratio: 2, attack: 25, release: 120, makeup: 1.5 }], ['limit', { ceiling: -1 }]],
  };
}

/* ---------- Seventy floors, no music ---------- */
function elevator(): Song {
  const r = road('C#m9:8 Amaj7:8 | F#m9:8 G#7:8'), bells = 'C#6:.5! -:.5 G#5:.5 E5:.5 D#5:1 E5:1 | G#5:1.5 F#5:.5 E5:1 C#5:1 | C#6:.5! -:.5 G#5:.5 E5:.5 B4:1 C#5:1 | E5:3 -:1 | A5:.5! -:.5 G#5:.5 F#5:.5 E5:1 C#5:1 | F#5:1.5 G#5:.5 A5:1! C#5:1 | C6:.5! -:.5 D#6:.5 C6:.5 A5:1 G#5:1 | G#5:2 F#5:1 D#5:1', flute = 'G#5:3! E5:1 | D#5:2 C#5:2 | E5:3 C#5:1 | B4:4 | C#5:2 E5:1 F#5:1! | A5:3! G#5:1 | F#5:2 D#5:2 | C5:4';
  const kit = (roll: string) => `K ${'X-------------X---X-------------'.repeat(4)}\nC ${'--------X-------'.repeat(8)}\nH ${('x-x-x-x-x-x-xxxx' + 'x-x-xoxox-x-x-x-' + 'x-x-x-xxx-x-x-x-' + roll).repeat(2)}`, sub = tune('C#2:2.75! C#2:.75 C#2:1.5 G#1:3 | A1:2.75! A1:.75 E2:1.5 A1:3 | F#1:2.75! F#1:.75 C#2:1.5 F#1:3 | G#1:2.75! G#1:.75 D#2:1.5 C2:3', 0.85, { long: 0.97 });
  return {
    name: 'Glass Elevator', about: 'Trap with glass bells from a node instrument', hue: blue, bpm: 140, beats: 4, unit: 4, key: 1, scale: 'Harmonic minor', order: [['Lobby', 8], ['Floors', 8], ['Floors', 8], ['View', 8], ['View', 8], ['Stuck', 8], ['View', 8]],
    buses: [{ name: 'Glass hall', hue: blue, gain: 0.8, fx: [['reverb', { decay: 3.4, size: 0.7, damp: 0.25, low: 260, mix: 1 }]] }, { name: 'Echo', hue: green, gain: 0.6, fx: [['delay', { time: 321, back: 0.4, ping: 1, high: 5200, mix: 1 }]] }],
    parts: [
      { name: 'Glass bells', sound: 'Ring of glass', hue: yellow, gain: 0.76, to: { 'Glass hall': 0.35, Echo: 0.25 }, in: { Lobby: tune(bells, 0.62), Floors: tune(bells, 0.66), View: tune(bells, 0.62), Stuck: by(tune(bells, 0.6), -12) } },
      { name: 'Drums', sound: 'Trap house', hue: red, gain: 0.92, in: { Floors: drums(kit('x-x-x-x-xoxoxoxx')), View: drums(`${kit('x-xxx-x-xxxxxxxx')}\nO ${'--------------x-'.repeat(8)}\nX X${'-'.repeat(127)}`), Stuck: drums(`H ${'x---x---x---x---'.repeat(8)}`) } },
      { name: '808', sound: 'Eight-o long', hue: blue, gain: 0.9, in: { Floors: sub, View: sub } },
      { name: 'Cold pad', sound: 'Frozen lake', hue: blue, gain: 0.45, to: { 'Glass hall': 0.3 }, in: { Lobby: chords(r, { n: 4, mid: 62, v: 0.5 }), Floors: chords(r, { n: 4, mid: 62, v: 0.5 }), View: chords(r, { n: 5, mid: 64, v: 0.6 }), Stuck: chords(r, { n: 4, mid: 57, v: 0.55 }) } },
      { name: 'Flute', sound: 'Concert flute', hue: green, gain: 0.55, pan: 0.12, to: { 'Glass hall': 0.35, Echo: 0.2 }, in: { View: tune(flute, 0.7, { long: 1.0 }) } },
      { name: 'Voices', sound: 'Ooh choir', hue: green, gain: 0.42, pan: -0.15, to: { 'Glass hall': 0.45 }, in: { View: chords(r, { n: 3, mid: 67, v: 0.55 }), Stuck: chords(r, { n: 3, mid: 64, v: 0.5 }) } },
      { name: 'Quick notes', sound: 'Marble run', hue: yellow, gain: 0.34, pan: 0.35, to: { Echo: 0.35 }, in: { View: run(r, 0.25, [0, 2, 4, 3, 1, 3, 2, 4], { n: 5, mid: 79, v: 0.45 }) } },
    ],
    sounds: [{ name: 'Elevator', cat: 'Doors', bar: 0, gain: 0.45, hue: green }, { name: 'Riser', cat: 'Hits and rises', bar: 24, end: true, gain: 0.35, hue: yellow }, { name: 'Tape stop', cat: 'Hits and rises', bar: 40, end: true, gain: 0.25, hue: yellow }, { name: 'Downer', cat: 'Hits and rises', bar: 40, gain: 0.4, hue: red }],
    master: [['comp', { threshold: -14, ratio: 2, attack: 25, release: 120, makeup: 1 }], ['limit', { ceiling: -1 }]],
  };
}

/* ---------- Beethoven: Klavierstück in A minor, WoO 59, the theme and what comes between, read from the score ---------- */
function elise(): Song {
  const hop = 'E5:.25 D#5:.25', back = 'E5:.25 D#5:.25 E5:.25 B4:.25 D5:.25 C5:.25', rest = `${back} | A4:.5! -:.25 C4:.25? E4:.25 A4:.25 | B4:.5! -:.25 E4:.25? G#4:.25 B4:.25 | C5:.5! -:.25 E4:.25? ${hop} | ${back} | A4:.5! -:.25 C4:.25? E4:.25 A4:.25 | B4:.5! -:.25 E4:.25? C5:.25 B4:.25`;
  const am = 'A2:.25 E3:.25 A3:.25 -:.75', em = 'E2:.25 E3:.25 G#3:.25 -:.75', left = `-:1.5 | ${am} | ${em} | ${am} | -:1.5 | ${am} | ${em}`;
  const middle = `A4:.5! -:.25 B4:.25 C5:.25 D5:.25 | E5:.75! G4:.25 F5:.25 E5:.25 | D5:.75! F4:.25 E5:.25 D5:.25 | C5:.75! E4:.25 D5:.25 C5:.25 | B4:.5 -:.25 E4:.25 E5:.25 -:.25 | -:.25 E5:.25 E6:.25! -:.5 D#5:.25 | E5:.5 -:.25 D#5:.25 ${hop} | ${rest}`;
  const under = `${am} | C3:.25 G3:.25 C4:.25 -:.75 | G2:.25 G3:.25 B3:.25 -:.75 | ${am} | E2:.25 E3:.25 E4:.25 -:.5 E4:.25 | E5:.25 -:.5 D#5:.25 E5:.25 -:.25 | -:.25 D#5:.25 E5:.25 -:.75 | ${left}`;
  const ring = (text: string) => pedal(tune(text, 0.46), 1.5), bed = (text: string) => chords(road(text), { n: 3, mid: 57, v: 0.4 });
  return {
    name: 'Für Elise', about: 'Beethoven, 1810: the theme and the first turn, for felt piano', hue: yellow, bpm: 70, beats: 3, unit: 8, key: 9, scale: 'Harmonic minor', order: [['Theme', 8], ['Theme again', 8], ['Between', 14], ['Between, with strings', 14], ['Last note', 3]],
    buses: [{ name: 'Room', hue: blue, gain: 0.8, fx: [['reverb', { decay: 2.4, size: 0.6, damp: 0.5, low: 180, mix: 1 }]] }],
    parts: [
      { name: 'Right hand', sound: 'Felt piano', hue: yellow, gain: 1.85, pan: 0.1, to: { Room: 0.28 }, in: { Theme: tune(`-:1 ${hop} | ${rest}`, 0.56), 'Theme again': tune(`A4:1 ${hop} | ${rest}`, 0.52), Between: tune(middle, 0.6), 'Between, with strings': tune(middle, 0.62), 'Last note': tune('A4:3', 0.42) } },
      { name: 'Left hand', sound: 'Felt piano', hue: blue, gain: 0.72, pan: -0.1, to: { Room: 0.28 }, in: { Theme: ring(`-:1.5 | ${left}`), 'Theme again': ring(`${am} | ${left}`), Between: ring(under), 'Between, with strings': ring(under), 'Last note': tune('A1+A2:3', 0.42) } },
      { name: 'Strings, added', sound: 'Section one', hue: green, gain: 0.26, to: { Room: 0.4 }, in: { 'Between, with strings': bed('Am:1.5 C:1.5 G:1.5 Am:1.5 E:4.5 E:1.5 Am:1.5 E:1.5 Am:1.5 E:1.5 Am:1.5 E:1.5'), 'Last note': bed('Am:3') } },
    ],
    master: [['limit', { drive: 4, ceiling: -1 }]],
  };
}

export const PIECES: Record<string, () => Song> = { 'The Borrowed Hour': hour, 'Faster Than Thought': faster, 'Platform Four': platform, 'Neon Bazaar': bazaar, 'Glass Elevator': elevator, 'Für Elise': elise };
