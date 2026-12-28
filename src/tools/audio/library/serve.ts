import { Dice, SR, done } from './bench';
import { BOOK } from './book';

/** Makes one sound of the book, ready to play. The same take is always the same. */
export function serve(id: string, turn = 0): { rate: number; l: Float32Array[]; loop?: boolean } { const r = BOOK.find((x) => x.id === id); if (!r) throw new Error(`There is no sound called ${id}`); return { rate: SR, l: done(r.make(new Dice(id, turn)), r.loop), loop: r.loop }; }
