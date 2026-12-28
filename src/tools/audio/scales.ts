/* Notes, keys and scales. */

/** One note: its key, when it begins and how long it lasts in beats from the start of its clip, and how hard it is played. */
export interface Note { id: string; p: number; t: number; d: number; v: number; /** Makes no sound. */ off?: boolean; /** Sounds nothing itself, but pulls what sounds to its own key while it lasts. */ slide?: boolean }

export const KEYS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
export const noteName = (p: number) => `${KEYS[((p % 12) + 12) % 12]}${Math.floor(p / 12) - 1}`;
export const SCALES: [string, number[]][] = [['Major', [0, 2, 4, 5, 7, 9, 11]], ['Minor', [0, 2, 3, 5, 7, 8, 10]], ['Harmonic minor', [0, 2, 3, 5, 7, 8, 11]], ['Melodic minor', [0, 2, 3, 5, 7, 9, 11]], ['Dorian', [0, 2, 3, 5, 7, 9, 10]], ['Phrygian', [0, 1, 3, 5, 7, 8, 10]], ['Lydian', [0, 2, 4, 6, 7, 9, 11]], ['Mixolydian', [0, 2, 4, 5, 7, 9, 10]], ['Locrian', [0, 1, 3, 5, 6, 8, 10]], ['Major pentatonic', [0, 2, 4, 7, 9]], ['Minor pentatonic', [0, 3, 5, 7, 10]], ['Blues', [0, 3, 5, 6, 7, 10]], ['Whole tone', [0, 2, 4, 6, 8, 10]], ['Harmonic major', [0, 2, 4, 5, 7, 8, 11]], ['Double harmonic', [0, 1, 4, 5, 7, 8, 11]], ['Hirajoshi', [0, 2, 3, 7, 8]], ['Kafi thaat', [0, 2, 3, 5, 7, 9, 10]], ['Bhairav thaat', [0, 1, 4, 5, 7, 8, 11]], ['Marwa thaat', [0, 1, 4, 6, 7, 9, 11]], ['Todi thaat', [0, 1, 3, 6, 7, 8, 11]], ['Purvi thaat', [0, 1, 4, 6, 7, 8, 11]], ['Every key', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]]];
export interface Tuned { root: number; steps: number[] }
export const fits = (k: Tuned, p: number) => k.steps.includes((((p - k.root) % 12) + 12) % 12);
/** The nearest key of the scale. */
export const pulled = (k: Tuned, p: number) => { for (let i = 0; i < 7; i++) { if (fits(k, p - i)) return p - i; if (fits(k, p + i)) return p + i; } return p; };
/** So many steps further along the scale. */
export const along = (k: Tuned, p: number, by: number) => { let q = pulled(k, p); for (let i = 0; i < Math.abs(by); i++) do q += Math.sign(by); while (!fits(k, q)); return q; };
