import { useSyncExternalStore } from 'react';
import type { Show, Session } from './session';

/** Which game is running in the studio, for every panel that has to do with it. */
export interface Live { /** Counts up with each start. 0 is no game. */ on: number; scene: string; show?: Show; session?: Session }
let now: Live = { on: 0, scene: '' }, count = 0; const subs = new Set<() => void>();
const put = (l: Live) => { now = l; subs.forEach((f) => f()); };
export const live = () => now, useLive = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => now);
export const start = (scene = '') => put({ on: ++count, scene }), halt = () => put({ ...now, on: 0, session: undefined }), hear = (show: Show, session: Session) => { if (now.on) put({ ...now, show, session }); };

/** What stands over the studio: the list of things to add, the kinds of game, or the settings of the game. */
export type Box = '' | 'add' | 'set' | 'new'; let box: Box = ''; const waits = new Set<() => void>();
export const ask = (b: Box) => { box = b; waits.forEach((f) => f()); }, useBox = () => useSyncExternalStore((f) => { waits.add(f); return () => { waits.delete(f); }; }, () => box);
/** Panels that are open and could show a game. */ export const seats = { play: 0, view: 0 };
