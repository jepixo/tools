import { Dice, both, buf, round, wide, type Buf, type Pair } from './bench';

/** One sound: what it is called, where it stands, and how it is made. */
export interface Recipe { id: string; name: string; cat: string; tags: string; loop?: boolean; make: (d: Dice) => Buf | Pair }
export const BOOK: Recipe[] = [];
/** A chapter: gives back what writes a recipe into it. */
export const chapter = (cat: string) => (name: string, tags: string, make: Recipe['make'], loop = false) => { BOOK.push({ id: `${cat} ${name}`.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name, cat, tags, make, ...(loop && { loop }) }); };
/** Made longer than asked, and then its end is laid over its start, so that it goes round without a seam. */
export const lap = (s: number, make: (len: number) => Buf | Pair, over = 0.8): Pair => { const x = wide(make(s + over + 0.02)), n = Math.round((s + over) * 44100); return round([x[0].slice(0, n), x[1].slice(0, n)], over); };
/** Two ears that hear nearly the same: `same` of it is in both. */
export const ears = (make: () => Buf, same = 0.4): Pair => { const m = make(), l = make(), r = make(), n = Math.min(m.length, l.length, r.length), a = Math.sqrt(same), b = Math.sqrt(1 - same), L = buf(n / 44100), R = buf(n / 44100); for (let i = 0; i < n; i++) { L[i] = m[i] * a + l[i] * b; R[i] = m[i] * a + r[i] * b; } return [L, R]; };
/** A row of the same thing at given moments, each made anew. */
export const row = (at: number[], make: (i: number) => Buf | Pair): Pair => both(...at.map((t, i) => [wide(make(i)), 1, t] as [Pair, number, number]));
