import { uid } from '../media/small';
import { KEYS, along, pulled, type Note, type Tuned } from './scales';

/* Notes to start from: drum grooves written out as steps, and chords, basses, melodies and runs worked out in the song's key. */

export const note = (p: number, t: number, d: number, v = 0.8): Note => ({ id: uid(), p, t, d, v });
export type IdeaKind = 'Drums' | 'Chords' | 'Bass' | 'Melody' | 'Runs';
export interface Idea { kind: IdeaKind; name: string; tags: string; bpm?: number; beats: number; /** `turn` gives another take of the ones that leave something to chance. */ make: (k: Tuned, turn: number) => Note[] }

/* ---------- Drums ---------- */
/** The pads by a letter: kick, snare, clap, side stick, closed, pedal and open hat, toms, crash, ride, cowbell. */
const PAD: Record<string, number> = { K: 36, R: 37, S: 38, C: 39, T: 40, L: 41, H: 42, G: 43, P: 44, M: 45, O: 46, U: 47, V: 48, X: 49, B: 50, D: 51 };
/** Lines of steps, `K x...x...`. An x is loud, an o soft, a dash nothing. A bar has sixteen steps, or as many as it says. */
function steps(text: string, each = 0.25): Note[] { const l: Note[] = []; for (const line of text.trim().split('\n')) { const [pad, ...rest] = line.trim().split(/\s+/); [...rest.join('')].forEach((c, i) => { if (c === 'x' || c === 'o' || c === 'X') l.push(note(PAD[pad], i * each, Math.min(each, 0.25), c === 'X' ? 1 : c === 'x' ? 0.85 : 0.45)); }); } return l; }
const drum = (name: string, tags: string, bpm: number, text: string, each = 0.25): Idea => ({ kind: 'Drums', name, tags, bpm, beats: Math.max(...text.trim().split('\n').map((l) => l.trim().split(/\s+/).slice(1).join('').length)) * each, make: () => steps(text, each) });
const GROOVES: Idea[] = [
  drum('Four on the floor', 'house dance simple', 124, `K x---x---x---x---\nC ----x-------x---\nO --x---x---x---x-\nH x-o-x-o-x-o-x-o-`),
  drum('Deep pocket', 'deep house shuffle', 122, `K x---x---x---x---\nC ----x-------x---\nO --x---x---x---x-\nH oxoxoxoxoxoxoxox\nR -------x--x-----`),
  drum('Warehouse', 'techno driving', 132, `K X---X---X---X---\nO --x---x---x---x-\nH xxxxxxxxxxxxxxxx\nC ----x-------x---\nD ----------------`),
  drum('Broken techno', 'techno broken', 134, `K x--x--x---x--x--\nC ----x-------x---\nH --x---x---x---x-\nR x-----x-----x---`),
  drum('Dusty boom bap', 'hiphop boom bap', 90, `K x-----x---x-----x--x--x---x-----\nS ----x-------x-------x-------x--o\nH x-x-x-x-x-x-x-x-x-x-x-x-x-x-x-x-`),
  drum('Head nod', 'hiphop lazy swing', 86, `K x--x----x-x-----\nS ----x--o----x---\nH x-o-x-o-x-o-x-ox`),
  drum('Lofi study', 'lofi chill', 78, `K x-----x-x-------\nR ----x-------x---\nH x-o-x-oox-o-x-o-\nO ----------------`),
  drum('Trap roll', 'trap hats fast', 140, `K x-----------x-x-----x-----------\nC --------x---------------x-------\nH x-x-x-x-xxx-x-x-x-x-xxxxx-x-x-x-`),
  drum('Trap half time', 'trap dark slow', 142, `K x-------------x-x---------x-----\nS ----------------X---------------\nH x-x-x-xxx-x-x-x-x-xxx-x-x-x-xxxx\nO --------------------------x-----`),
  drum('Drill slide', 'drill uk', 142, `K x-----x---------x-----x---x-----\nS ------------x-------------x-----\nH x--x--x--x--x-x-x--x--x--x--x-x-`),
  drum('Jungle rush', 'jungle break dnb', 170, `K x-x-------xx----x-x-------x-----\nS ----x--o-o--x--o----x--o-o----x-\nH x-x-x-x-x-x-x-x-x-x-x-x-x-x-x-x-\nX ----------------------------x---`),
  drum('Two step dnb', 'dnb liquid', 174, `K x---------x-----\nS ----x-------x---\nH x-x-x-x-x-x-x-x-\nO --------------x-`),
  drum('Garage skip', 'ukg garage 2step', 132, `K x---------x-----\nC ----x-------x---\nH -xx--xx-xx-x-xx-\nR ------o--o----o-`),
  drum('Dembow', 'reggaeton latin', 95, `K x---x---x---x---\nS ---x--x----x--x-\nH x-x-x-x-x-x-x-x-`),
  drum('Afro bounce', 'afrobeat', 104, `K x-----x---x-----\nR ---x--x---x--x--\nH x-xxx-xxx-xxx-xx\nU --------x--x----`),
  drum('Log drum street', 'amapiano south africa', 112, `K x---x---x---x---\nH -xx--xx--xx--xx-\nR ---x--x---x---x-\nB ------x-----x-x-`),
  drum('Disco lights', 'disco funk', 118, `K x---x---x---x---\nS ----x-------x---\nO --x---x---x---x-\nH xx-xxx-xxx-xxx-x`),
  drum('Funky sixteenth', 'funk drummer', 102, `K x-x-------x--x--\nS ----x--o-o--x--o\nH xxxxxxxxxxxxxx-x\nO --------------x-`),
  drum('Rock steady', 'rock straight', 116, `K x------xx-x-----\nS ----x-------x---\nH x-x-x-x-x-x-x-x-`),
  drum('Rock ride', 'rock chorus loud', 128, `K x-x---x-x-x---x-\nS ----x-------x---\nD x---x---x---x---\nX x---------------`),
  drum('Punk sprint', 'punk fast', 180, `K x-x-x-x-x-x-x-x-\nS --x---x---x---x-\nH x-x-x-x-x-x-x-x-`, 0.5),
  drum('One drop', 'reggae roots', 74, `K --------x-------\nR --------x-------\nH x-o-x-o-x-o-x-o-`),
  drum('Bossa brush', 'bossa brazil', 126, `K x--xx--xx--xx--x\nR x--x--x---x--x--\nH x-x-x-x-x-x-x-x-`),
  drum('Samba street', 'samba brazil', 104, `K x--xx--xx--xx--x\nL ----x-------x-x-\nH xoxxxoxxxoxxxoxx\nR x-x--x-xx-x--x-x`),
  drum('Swing ride', 'jazz swing triplet', 132, `D x--x-xx--x-x\nP ---x-----x--\nK o--o--o--o--`, 1 / 3),
  drum('Slow blues', 'blues shuffle triplet', 66, `K x-----x----x\nS ---x-----x--\nH x-xx-xx-xx-x`, 1 / 3),
  drum('Waltz', 'waltz three four', 108, `K x-----------\nR ----x---x---\nH x---x---x---`),
  drum('Big room build', 'edm build snare roll', 128, `S x---x---x---x---x-x-x-x-xxxxxxxx\nK x---x---x---x---x---x---x---x---`),
  drum('Trailer hits', 'cinematic epic', 90, `K X-----X-X-------X-----X-X--X--X-\nM ----x-------x-x-----x-------x-xx\nX x-------------------------------`),
  drum('Chip march', 'chip game', 140, `K x-x-----x-x-----\nS ----x-------x---\nH x-x-x-x-x-x-x-x-`),
  drum('Keherwa', 'indian tabla keherwa bhajan', 96, `K x---------x-----\nS --x-x-x---x-x-x-\nT x-------x-------`),
  drum('Dadra', 'indian tabla dadra six', 100, `K x-----------\nS --x-x---x-x-\nT x-----x-----`),
  drum('Teentaal', 'indian tabla sixteen classical', 80, `K x--x--x-x--x----------------x--x\nS -xx-xx-x-xx-xx-xx-xx-xx--xx--xx-\nT x-------x---------------x-------`, 0.5),
  drum('Bhangra chaal', 'punjabi dhol bhangra', 100, `K x--x--x-x-x---x-\nR --x--x---x--x--x\nC ----x-------x---\nH x-x-x-x-x-x-x-x-`),
  drum('Garba night', 'garba gujarati dandiya', 112, `K x-----x---x-\nR --x-x---x-x-\nC ------x-----\nH x-x-x-x-x-x-`),
  drum('Filmi dhamaka', 'bollywood dance', 128, `K x---x---x---x---\nS ---x--x----x--x-\nC ----x-------x---\nT --x-----x-x-----\nO --x---x---x---x-`),
];

/* ---------- Worked out in the key ---------- */
/** One in so many, the same every time for the same numbers. */
const dice = (a: number, b: number) => { const x = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
/** The chord on a step of the scale, by skipping every other key. `spread` puts its lowest key an octave down. */
export function chordOn(k: Tuned, step: number, size = 3, base = 60): number[] { const root = along(k, pulled(k, base - ((base - k.root) % 12)), step); return Array.from({ length: size }, (_, i) => along(k, root, i * 2)); }
/** Moves keys of a chord by octaves, so that it stays near the one before. */
const near = (keys: number[], was: number[] | null, mid = 64) => { const at = was ? was.reduce((a, b) => a + b, 0) / was.length : mid; return keys.map((p) => { let q = p; while (q - at > 6) q -= 12; while (at - q > 6) q += 12; return q; }).sort((a, b) => a - b); };
const ROADS: [string, string, number[]][] = [['One, five, six, four', 'pop hit', [0, 4, 5, 3]], ['Six, four, one, five', 'pop emotional', [5, 3, 0, 4]], ['One, six, four, five', 'fifties ballad doo wop', [0, 5, 3, 4]], ['One, four, six, five', 'rock pop lift', [0, 3, 5, 4]], ['Two, five, one', 'jazz', [1, 4, 0, 0]], ['One, seven, six, five', 'andalusian dramatic', [0, 6, 5, 4]], ['One, four', 'simple loop groove', [0, 3, 0, 3]], ['Six, five, four, five', 'epic film', [5, 4, 3, 4]], ['One, three, four, five', 'hopeful', [0, 2, 3, 4]], ['Four, five, three, six', 'japanese city pop royal road', [3, 4, 2, 5]], ['One, six, three, seven', 'dark trap', [0, 5, 2, 6]], ['Long way down', 'canon classical', [0, 4, 5, 2, 3, 0, 3, 4]]];
type Way = (keys: number[], t: number, i: number) => Note[];
const HOWS: [string, string, number, Way][] = [
  ['held', 'pad long', 3, (l, t) => l.map((p) => note(p, t, 4, 0.7))], ['held, seventh', 'pad long jazz lush', 4, (l, t) => l.map((p) => note(p, t, 4, 0.68))],
  ['on the beat', 'piano pop', 3, (l, t) => [0, 1, 2, 3].flatMap((b) => l.map((p) => note(p, t + b, 0.9, b ? 0.6 : 0.78)))], ['off the beat', 'house stab reggae', 4, (l, t) => [0.5, 1.5, 2.5, 3.5].flatMap((b) => l.map((p) => note(p, t + b, 0.3, 0.75)))],
  ['pushed', 'house groove syncopated', 4, (l, t) => [0, 0.75, 1.5, 2.5, 3.25].flatMap((b) => l.map((p) => note(p, t + b, 0.4, 0.75)))], ['rolling', 'strum guitar ballad', 4, (l, t) => l.flatMap((p, i) => [note(p, t + i * 0.06, 3.9 - i * 0.06, 0.7)])],
];
const CHORDS: Idea[] = ROADS.flatMap(([name, tags, road]) => HOWS.map(([how, more, size, way]): Idea => ({ kind: 'Chords', name: `${name}, ${how}`, tags: `${tags} ${more}`, beats: road.length * 4, make: (k) => { let was: number[] | null = null; return road.flatMap((s, i) => { const l = near(chordOn(k, s, size), was); was = l; return [...way(l, i * 4, i), ...(how.startsWith('held') ? [note(chordOn(k, s, 1, 48)[0], i * 4, 4, 0.7)] : [])]; }); } })));
const LOWS: [string, string, (r: number, t: number, k: Tuned, i: number) => Note[]][] = [
  ['Eighths', 'rock driving', (r, t) => Array.from({ length: 8 }, (_, i) => note(r, t + i / 2, 0.45, i % 2 ? 0.68 : 0.85))], ['Octave bounce', 'disco house', (r, t) => Array.from({ length: 8 }, (_, i) => note(i % 2 ? r + 12 : r, t + i / 2, 0.35, i % 2 ? 0.7 : 0.85))],
  ['Off beat', 'trance house', (r, t) => [0, 1, 2, 3].map((i) => note(r, t + i + 0.5, 0.4, 0.85))], ['Gallop', 'trance rolling', (r, t) => [0, 1, 2, 3].flatMap((i) => [0.25, 0.5, 0.75].map((o) => note(r, t + i + o, 0.2, 0.8)))],
  ['Long and deep', 'trap dub sub', (r, t) => [note(r, t, 1.7, 0.9), note(r, t + 2.5, 1.2, 0.8)]], ['Walking', 'jazz blues', (r, t, k) => [0, 2, 4, 5].map((s, i) => note(along(k, r, s), t + i, 0.9, 0.78))],
  ['Three three two', 'latin pop', (r, t) => [0, 0.75, 1.5, 2, 2.75, 3.5].map((o) => note(r, t + o, 0.4, 0.82))], ['Funk pops', 'funk', (r, t, k) => [[0, r], [0.75, r], [1.5, r + 12], [2, r], [2.75, along(k, r, 4)], [3.25, r + 12], [3.5, along(k, r, 6)]].map(([o, p]) => note(p, t + o, 0.22, 0.84))],
];
const BASSES: Idea[] = LOWS.flatMap(([name, tags, way]) => [ROADS[0], ROADS[1], ROADS[6], ROADS[10]].map(([road, more, l]): Idea => ({ kind: 'Bass', name: `${name}: ${road.toLowerCase()}`, tags: `${tags} ${more}`, beats: l.length * 4, make: (k) => l.flatMap((s, i) => { let r = chordOn(k, s, 1, 48)[0]; while (r > 45) r -= 12; return way(r, i * 4, k, i); }) })));
/** Melodies mostly go step by step, jump now and then, and come home at the end. */
function sing(k: Tuned, turn: number, seed: number, bars: number, density: number, base: number, long: number): Note[] {
  const out: Note[] = [], q = turn * 13.7 + seed * 3.1, motif = Array.from({ length: 8 }, (_, i) => ({ on: i === 0 || dice(q, i) < density, step: Math.round((dice(q + 1, i) - 0.5) * (dice(q + 2, i) > 0.82 ? 7 : 3.2)) })); const home = Math.floor(dice(q, 99) * 3) * 2; let at = home;
  for (let b = 0; b < bars; b++) for (let i = 0; i < 8; i++) { if (!i) at = home + [0, 2, 1, 0][b % 4]; const m = b % 4 === 3 && i > 3 ? { on: dice(q + 5, i) < density * 0.7, step: at > 0 ? -1 : 1 } : motif[i]; if (!m.on) continue; if (i) { at += m.step; if (at > 8) at = 16 - at; if (at < -3) at = -6 - at; } if (b === bars - 1 && i >= 6) at = 0; let gap = 1; while (i + gap < 8 && !motif[i + gap].on) gap++; out.push(note(along(k, pulled(k, base + k.root % 12), at), b * 4 + i / 2, Math.max(0.2, gap * 0.5 * long), 0.62 + dice(q + 3, i + b) * 0.3)); } return out;
}
const TUNES: Idea[] = [['Calm line', 'slow pad gentle', 0.4, 60, 0.98], ['Hook', 'catchy pop lead', 0.62, 72, 0.8], ['Busy lead', 'fast trance', 0.85, 72, 0.6], ['Sparse bells', 'ambient bells', 0.28, 72, 1], ['Low riff', 'riff bass guitar', 0.7, 48, 0.5], ['Question and answer', 'call response vocal', 0.5, 67, 0.85]].map(([name, tags, density, base, long], i): Idea => ({ kind: 'Melody', name: name as string, tags: tags as string, beats: 16, make: (k, turn) => sing(k, turn, i + 1, 4, density as number, base as number, long as number) }));
const PATHS: [string, string, number, number[]][] = [['Up', 'arp', 0.25, [0, 2, 4, 7]], ['Down', 'arp', 0.25, [7, 4, 2, 0]], ['Up and back', 'arp', 0.25, [0, 2, 4, 7, 9, 7, 4, 2]], ['Broken chord', 'piano alberti classical', 0.5, [0, 4, 2, 4]], ['Wide', 'arp cinematic', 0.25, [0, 4, 7, 9, 11, 9, 7, 4]], ['Triplets', 'arp triplet', 1 / 3, [0, 2, 4]], ['Pedal tone', 'baroque', 0.25, [0, 7, 0, 6, 0, 5, 0, 4]], ['Stairs', 'scale run', 0.25, [0, 1, 2, 3, 4, 5, 6, 7]]];
const RUNS: Idea[] = PATHS.flatMap(([name, tags, each, path]) => [ROADS[0], ROADS[1], ROADS[7]].map(([road, more, l]): Idea => ({ kind: 'Runs', name: `${name}: ${road.toLowerCase()}`, tags: `${tags} ${more}`, beats: l.length * 4, make: (k) => l.flatMap((s, i) => { const r = chordOn(k, s, 1, 60)[0], n = Math.round(4 / each); return Array.from({ length: n }, (_, j) => note(along(k, r, path[j % path.length]), i * 4 + j * each, each * 0.9, j % path.length ? 0.64 : 0.82)); }) })));

export const IDEAS: Idea[] = [...GROOVES, ...CHORDS, ...BASSES, ...TUNES, ...RUNS];
/** Which instrument an idea is played with when there is none yet. */
export const VOICE: Record<IdeaKind, string> = { Drums: 'Studio kit', Chords: 'Suitcase glow', Bass: 'Rubber floor', Melody: 'Soft poly', Runs: 'Rain drops' };

/* ---------- Chords by name ---------- */
export const STAMPS: [string, number[] | number][] = [['One note', [0]], ['Chord in key', 3], ['Seventh in key', 4], ['Ninth in key', 5], ['Octave', [0, 12]], ['Fifth', [0, 7]], ['Major', [0, 4, 7]], ['Minor', [0, 3, 7]], ['Sus 2', [0, 2, 7]], ['Sus 4', [0, 5, 7]], ['Major 7', [0, 4, 7, 11]], ['Minor 7', [0, 3, 7, 10]], ['Seventh', [0, 4, 7, 10]], ['Minor 9', [0, 3, 7, 10, 14]], ['Diminished', [0, 3, 6]], ['Augmented', [0, 4, 8]]];
export const stamped = (k: Tuned, p: number, stamp: number): number[] => { const s = STAMPS[stamp]?.[1] ?? [0]; return typeof s === 'number' ? Array.from({ length: s }, (_, i) => along(k, p, i * 2)) : s.map((x) => p + x); };
const SHAPES: [string, number[]][] = [['', [0, 4, 7]], ['m', [0, 3, 7]], ['7', [0, 4, 7, 10]], ['maj7', [0, 4, 7, 11]], ['m7', [0, 3, 7, 10]], ['dim', [0, 3, 6]], ['aug', [0, 4, 8]], ['sus2', [0, 2, 7]], ['sus4', [0, 5, 7]], ['6', [0, 4, 7, 9]], ['m6', [0, 3, 7, 9]], ['m7♭5', [0, 3, 6, 10]], ['dim7', [0, 3, 6, 9]], ['add9', [0, 2, 4, 7]], ['madd9', [0, 2, 3, 7]], ['9', [0, 2, 4, 7, 10]], ['maj9', [0, 2, 4, 7, 11]], ['m9', [0, 2, 3, 7, 10]], ['5', [0, 7]], ['mmaj7', [0, 3, 7, 11]]];
/** What a few keys together are called, if they are a chord. */
export function chordName(keys: number[]): string { if (keys.length < 2) return ''; const low = Math.min(...keys), all = [...new Set(keys.map((p) => ((p % 12) + 12) % 12))]; if (all.length < 2) return ''; for (const r of [((low % 12) + 12) % 12, ...all]) { const set = all.map((p) => (p - r + 12) % 12).sort((a, b) => a - b).join(), hit = SHAPES.find(([, s]) => s.join() === set); if (hit) return `${KEYS[r]}${hit[0]}${r === ((low % 12) + 12) % 12 ? '' : `/${KEYS[((low % 12) + 12) % 12]}`}`; } return ''; }

/* ---------- Changing notes ---------- */
export type Shaping = (l: Note[], grid: number, k: Tuned) => Note[];
const swap = (l: Note[], f: (n: Note, i: number) => Partial<Note>): Note[] => l.map((n, i) => ({ ...n, ...f(n, i) }));
const spanOf = (l: Note[]) => ({ a: Math.min(...l.map((n) => n.t)), b: Math.max(...l.map((n) => n.t + n.d)) });
/** What can be done to the marked notes, or to all of them. */
export const SHAPINGS: Record<string, [string, Shaping][]> = {
  Timing: [['Onto the grid', (l, g) => swap(l, (n) => ({ t: Math.round(n.t / g) * g }))], ['Halfway to the grid', (l, g) => swap(l, (n) => ({ t: n.t + (Math.round(n.t / g) * g - n.t) / 2 }))], ['Lengths onto the grid', (l, g) => swap(l, (n) => ({ d: Math.max(g, Math.round(n.d / g) * g) }))], ['A little loose', (l) => swap(l, (n) => ({ t: Math.max(0, n.t + (Math.random() - 0.5) * 0.05), v: Math.max(0.1, Math.min(1, n.v + (Math.random() - 0.5) * 0.16)) }))], ['Twice as fast', (l) => { const { a } = spanOf(l); return swap(l, (n) => ({ t: a + (n.t - a) / 2, d: n.d / 2 })); }], ['Half as fast', (l) => { const { a } = spanOf(l); return swap(l, (n) => ({ t: a + (n.t - a) * 2, d: n.d * 2 })); }], ['Backwards', (l) => { const { a, b } = spanOf(l); return swap(l, (n) => ({ t: a + b - n.t - n.d })); }]],
  Length: [['Arpeggio', (l, g) => { const at = new Map<number, Note[]>(); l.forEach((n) => at.set(n.t, [...(at.get(n.t) ?? []), n])); return [...at.values()].flatMap((c) => { if (c.length < 2) return c; const up = [...c].sort((a, b) => a.p - b.p), long = Math.max(...c.map((n) => n.d)), k = Math.max(up.length, Math.round(long / g)); return Array.from({ length: k }, (_, i) => ({ ...up[i % up.length], id: i < up.length ? up[i].id : uid(), t: c[0].t + i * g, d: g })); }); }], ['Flam', (l) => l.flatMap((n) => [{ ...n, id: uid(), t: Math.max(0, n.t - 0.06), d: 0.05, v: n.v * 0.55 }, n])], ['Up to the next one', (l) => { const at = [...new Set(l.map((n) => n.t))].sort((a, b) => a - b); return swap(l, (n) => { const next = at.find((t) => t > n.t + 1e-6); return next === undefined ? {} : { d: next - n.t }; }); }], ['Short', (l, g) => swap(l, () => ({ d: g / 2 }))], ['One step', (l, g) => swap(l, () => ({ d: g }))], ['Chop into steps', (l, g) => l.flatMap((n) => { const k = Math.max(1, Math.round(n.d / g)); return Array.from({ length: k }, (_, i) => ({ ...n, id: i ? uid() : n.id, t: n.t + i * g, d: Math.min(g, n.d) })); })]],
  Keys: [['Octave up', (l) => swap(l, (n) => ({ p: Math.min(127, n.p + 12) }))], ['Octave down', (l) => swap(l, (n) => ({ p: Math.max(0, n.p - 12) }))], ['Into the key', (l, _, k) => swap(l, (n) => ({ p: pulled(k, n.p) }))], ['Step up in key', (l, _, k) => swap(l, (n) => ({ p: along(k, n.p, 1) }))], ['Step down in key', (l, _, k) => swap(l, (n) => ({ p: along(k, n.p, -1) }))], ['Upside down', (l, _, k) => { const hi = Math.max(...l.map((n) => n.p)), lo = Math.min(...l.map((n) => n.p)); return swap(l, (n) => ({ p: pulled(k, hi + lo - n.p) })); }], ['Add a third above', (l, _, k) => [...l, ...l.map((n) => ({ ...n, id: uid(), p: along(k, n.p, 2), v: n.v * 0.85 }))]], ['Add a chord on each', (l, _, k) => l.flatMap((n) => [n, ...[2, 4].map((s) => ({ ...n, id: uid(), p: along(k, n.p, s), v: n.v * 0.85 }))])], ['Strum', (l) => { const at = new Map<number, Note[]>(); l.forEach((n) => { const t = Math.round(n.t * 32) / 32; at.set(t, [...(at.get(t) ?? []), n]); }); return [...at.values()].flatMap((c) => c.sort((a, b) => a.p - b.p).map((n, i) => ({ ...n, t: n.t + i * 0.04, d: Math.max(0.05, n.d - i * 0.04) }))); }]],
  Touch: [['All alike', (l) => { const v = l.reduce((a, n) => a + n.v, 0) / l.length; return swap(l, () => ({ v })); }], ['Louder', (l) => swap(l, (n) => ({ v: Math.min(1, n.v + 0.1) }))], ['Softer', (l) => swap(l, (n) => ({ v: Math.max(0.05, n.v - 0.1) }))], ['Grow', (l) => { const { a, b } = spanOf(l); return swap(l, (n) => ({ v: 0.25 + 0.7 * ((n.t - a) / Math.max(0.01, b - a)) })); }], ['Fade', (l) => { const { a, b } = spanOf(l); return swap(l, (n) => ({ v: 0.95 - 0.7 * ((n.t - a) / Math.max(0.01, b - a)) })); }], ['By chance', (l) => swap(l, () => ({ v: 0.45 + Math.random() * 0.5 }))], ['Stress the beats', (l) => swap(l, (n) => ({ v: Math.abs(n.t - Math.round(n.t)) < 0.05 ? 0.92 : Math.abs(n.t * 2 - Math.round(n.t * 2)) < 0.05 ? 0.72 : 0.55 }))]],
};
