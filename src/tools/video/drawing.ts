import { useSyncExternalStore } from 'react';
import type { Doc } from '../../studio/model';
import type { ImageApi } from '../image/studio/context';
import type { Op } from '../media/merge';
import type { Asset } from './model';
import type { Studio } from './studio';

/* The design that is being drawn on inside a video. The studio around it is only loaded once a drawing panel is open; what the rest of the video studio has to know of it is here. */

export interface Drawing { /** The clip whose design is open, or nothing. */ clip: string; /** A sewing pattern that is open in its place, while this layer is chosen or none. */ paper?: { asset: string; page: string; layer: string }; studio?: Studio; api?: ImageApi; past: number; future: number; undo: () => void; redo: () => void; /** Takes a key. True when it did something with it. */ key: (e: KeyboardEvent) => boolean }
const none = () => undefined, shut: Drawing = { clip: '', past: 0, future: 0, undo: none, redo: none, key: () => false };
let now = shut; const subs = new Set<() => void>();
export const drawing = () => now;
export const tell = (p: Partial<Drawing>) => { now = { ...now, ...p }; subs.forEach((f) => f()); };
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useDrawing = <T,>(pick: (d: Drawing) => T): T => useSyncExternalStore(sub, () => pick(now));

/** For the changes that others make to a design. Filled while the drawing panels are there. */
export const others: { /** This version of a design is one that is open already. */ mine: (d: Doc) => void; put: (ops: Op[]) => void } = { mine: none, put: none };

/** The panels of the image studio that are here as well, by the name they have there. */
export const DRAW = ['canvas', 'brush', 'colour', 'stroke', 'props', 'outliner', 'moves', 'time', 'library'].map((x) => `d.${x}`);
export const isDraw = (id: string) => id.startsWith('d.');

/** A number for each version of a design, so that saving notices when one has changed. */
const stamps = new WeakMap<Doc, number>(); let count = 0;
export const stampOf = (a: Asset) => { if (!a.design) return ''; let n = stamps.get(a.design.doc); if (!n) stamps.set(a.design.doc, (n = ++count)); return `:${n}`; };
