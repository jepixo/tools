/**
 * What there is to hear while an animation plays. Every sound is a recording of a real thing: paper, scissors, a typewriter, rain. Where each comes
 * from is in SOURCES.md. One without a score is silent.
 */
export interface Cue {
  /** Seconds into the animation, how loud from 0 to 1, how fast it runs (1 as recorded), how long it lasts at most, and where from, -1 left to 1 right. */
  at: number; name: string; loud: number; speed: number; last?: number; side: number;
}
/** How many takes there are of each. One is picked at random, so the same thing never sounds exactly the same twice. */
export const TAKES: Record<string, number> = { snip: 4, pencil: 1, key: 5, ding: 1, zip: 1, lever: 2, latch: 1, clunk: 1, chain: 2, ratchet: 1, thunder: 1, rain: 1, crowd: 1, clapping: 1, crickets: 1, spark: 1, roar: 1, wave: 2, spring: 1, clang: 1, flap: 1, shutter: 1, tick: 2, unlock: 1, bang: 2, monkey: 1, gasp: 1, slide: 4, shove: 2, place: 3, shuffle: 1, shake: 1, throw: 2, thump: 2, creak: 3, cloth: 2, page: 1, punch: 2, plank: 3, glass: 2, metal: 3, plate: 3, soft: 2, wood: 3, step: 4, switch: 3 };

const hit = (at: number, name: string, loud = .6, speed = 1, side = 0, last?: number): Cue => ({ at, name, loud, speed, side, last });
/** One that goes on for `last` seconds. */
const run = (at: number, last: number, name: string, loud = .4, speed = 1, side = 0): Cue => ({ at, name, loud, speed, side, last });
const each = <T,>(n: number, f: (k: number) => T | T[]): T[] => Array.from({ length: n }, (_, k) => f(k)).flat() as T[];
/** From the left end of the word to the right one, for the letter `i`. */
const from = (i: number) => (i - 2) * .3;

/** Evens them out, so that none is much louder than the others. */
export const LEVEL: Record<string, number> = { crop: 1.7, scanner: 1.35, signature: 1.35, whiteout: 1.35, 'stack-up': 1.55, 'film-strip': 1.75, 'dice-roll': 1.9, checkmate: 1.2, 'rain-song': 1.2, 'one-punch': 1.25, fireworks: 1.3, 'six-seven': 1.5, robot: 1.2, 'first-show': .7, 'almost-man': .7, 'off-screen-man': .85, 'awkward-monkey': .85, kraken: .85 };

export const SCORES: Record<string, () => Cue[]> = {
  // Tools
  crop: () => [run(.15, .6, 'shove', .4), run(1.05, .8, 'slide', .5, .75, .3), hit(1.95, 'switch', .55), run(3.3, .7, 'slide', .5, .7, .1), hit(4.15, 'switch', .5, .9), hit(4.65, 'snip', .7)],
  scanner: () => [hit(.05, 'clunk', .45, 1.1), run(.25, 1.55, 'zip', .3, .72, -.3), hit(1.9, 'latch', .4), run(2.15, 1.5, 'zip', .3, .8, .3), hit(3.72, 'clunk', .4)],
  cassette: () => [hit(.3, 'clunk', .55, 1.15), hit(.95, 'latch', .5), hit(1.35, 'lever', .75), run(1.5, 3.4, 'rain', .05, 1.5), ...each(9, (k) => hit(1.6 + k * .37, 'tick', .07, 1.5)), hit(4.95, 'lever', .8, .9), hit(5.4, 'clunk', .45)],
  typing: () => [...each(5, (k) => hit(.75 + k * .19, 'key', .5, 1.12, from(4 - k))), ...each(5, (k) => hit(1.97 + k * .3, 'key', .7, 1, from(k))), hit(3.55, 'ding', .3, 1.25)],
  password: () => [...each(5, (k) => hit(.17 + k * .2, 'key', .45, 1.2, from(k))), hit(1.5, 'latch', .4), hit(1.85, 'chain', .6), hit(2.1, 'chain', .5, 1.1), hit(2.75, 'unlock', .7), ...each(5, (k) => hit(3.25 + k * .13, 'wood', .25, 1.3, from(k)))],
  signature: () => [run(.3, 1.25, 'pencil', .6, .95, -.3), run(1.5, .75, 'pencil', .6, 1.1, .2), run(2.4, .5, 'slide', .5, .8), hit(2.95, 'lever', .3, 1.3)],
  whiteout: () => [...each(3, (k) => run(.3 + k * .55, .5, 'zip', .34, 1.35 + k * .08)), run(2.7, 1.2, 'pencil', .5, 1, -.3), run(3.8, 1.05, 'pencil', .5, 1.08, .3)],
  redacted: () => [...each(6, (k) => run(.28 + k * .32, .3, 'slide', .5, .85 + (k % 3) * .06, [-.3, .3, -.3, .5, .5, -.6][k])), hit(2.88, 'thump', 1, .85), hit(2.9, 'plank', .4, .8), run(4.6, .5, 'shove', .4)],
  'press-down': () => [hit(.85, 'metal', .3, .7), hit(1.05, 'creak', .4, .8), hit(1.75, 'creak', .5, .62), hit(2.35, 'creak', .55, .5), hit(2.7, 'plank', .5, .6), hit(3.62, 'clunk', .5), hit(3.75, 'spring', .6, .95)],
  claw: () => [run(.2, .8, 'ratchet', .25, 1.1, .3), hit(1, 'chain', .35), hit(1.5, 'latch', .5), hit(1.95, 'soft', .4), hit(2.6, 'chain', .35), hit(3.1, 'latch', .6, .9), run(3.3, .7, 'ratchet', .3, 1.2), hit(4.8, 'latch', .4), hit(5.05, 'soft', .9), hit(5.3, 'soft', .4, 1.2)],
  'stack-up': () => [...each(5, (k) => hit(.42 + k * .3, 'place', .7, 1, from(k))), run(2.6, .7, 'shuffle', .5), hit(3.3, 'thump', .6), hit(3.5, 'shutter', .3), run(4.4, .6, 'shuffle', .4, 1.1)],
  'film-strip': () => [...each(3, (k) => [run(1.2 + k * 1.2, .75, 'ratchet', .28, 1.5), hit(1.98 + k * 1.2, 'shutter', .55)])],
  'dice-roll': () => [run(.8, 1.2, 'shake', .6), hit(2.05, 'throw', .8), ...each(13, (k) => hit(2.4 + 1.5 * (1 - (1 - (k + 1) / 14) ** (1 / 3)), 'wood', .28, 1.15)), hit(3.95, 'ding', .35)],
  // Famous and popular
  press: () => [...each(4, (k) => hit(.4 + k * .39, 'cloth', .5, .9, -.5 + k * .33)), hit(2, 'creak', .5, .8), hit(2.38, 'plank', .8, .7), hit(2.42, 'thump', .7), hit(2.95, 'creak', .4, .9), run(3.2, .5, 'page', .5)],
  checkmate: () => [hit(1.78, 'wood', .7), hit(3.28, 'wood', .9, .9, .5), hit(3.36, 'gasp', .5), hit(4.45, 'wood', .7, .8, .5), hit(4.62, 'wood', .4, 1.05, .5), hit(4.72, 'wood', .2, 1.15, .5)],
  'rain-song': () => [run(.2, 6.6, 'rain', .32), hit(.85, 'flap', .7, .9), run(1.5, 2.8, 'thunder', .45), ...each(3, (k) => run(2.2 + k * 1.2, .5, 'step', .15, .8)), hit(4.4, 'flap', .7, .75), hit(4.75, 'flap', .5, .9, .4)],
  'first-show': () => [run(.2, 1.7, 'crowd', .22), hit(1.7, 'plank', .5, .7), run(1.7, 4.6, 'clapping', .4), run(1.75, 4.5, 'crowd', .5, 1.12)],
  'one-punch': () => [hit(.5, 'cloth', .5, .8, -.5), hit(1.4, 'punch', 1), hit(1.43, 'plank', .5, .7), hit(1.5, 'glass', .35, .9, .4), run(1.75, 3.2, 'thunder', .5, .55), ...each(4, (k) => hit(5.75 + k * .2, 'soft', .7 - k * .08, 1, from(k + 1))), hit(6.6, 'step', .2)],
  fireworks: () => each(11, (k) => [hit(.3 + k * .42 + .4, 'bang', .5 + (k % 3) * .12, .85 + (k % 4) * .11, [-.6, .4, 0, .7, -.3][k % 5])]),
  // Memes
  'six-seven': () => each(11, (k) => hit(.88 + k * .37, 'wood', .75, k % 2 ? 1.22 : .88, k % 2 ? .35 : -.35)),
  'off-screen-man': () => [...each(6, (k) => hit(.6 + k * .28, 'step', .5, 1, -.8 + k * .3)), hit(2.25, 'punch', .7, 1, .9), hit(2.5, 'glass', .6, 1, .9), hit(2.72, 'metal', .5, .8, .9), hit(2.95, 'punch', .8, .9, .9), hit(3.2, 'plank', .7, .7, .9), hit(3.4, 'clang', .3, .8, .9), hit(3.62, 'plank', .7, .6), run(3.75, 2.4, 'crowd', .45, 1.08)],
  // Everybody already cheers for him, and then nobody does.
  'almost-man': () => [...each(4, (k) => hit(.65 + k * .27, 'step', .5, .9, -.7 + k * .2)), hit(1.95, 'metal', .3, .9), run(2, 1.3, 'thunder', .6, 1.25), run(1.9, 1.35, 'crowd', .55, 1.15), hit(3.25, 'spark', .9, 1, .3, .5), hit(3.27, 'punch', .7, .8), hit(3.87, 'clang', .5, 1.05), run(4.35, 2.2, 'crickets', .55)],
  'awkward-monkey': () => [run(1.5, 3, 'crickets', .3), hit(2.5, 'wood', .2, 1.3), hit(4.1, 'plate', .12, 1.4), run(4.15, 1.4, 'monkey', .75)],
  // Rare ones
  kraken: () => [run(.1, 3.2, 'wave', .5, .85), hit(1, 'soft', .6, .7), run(1.6, 2.4, 'roar', .6, .72), ...each(3, (k) => hit(2.9 + k * .5, 'creak', .5, .6 + k * .08)), hit(3.9, 'plank', .5, .6), run(4.5, 2, 'roar', .35, .9), run(5.7, 2.2, 'wave', .7, 1.05), hit(5.8, 'soft', .8, .8)],
  robot: () => { const n = 21, wait = (k: number) => (k * 7 % n) / n; return [
    hit(.25, 'metal', .3, .7), hit(.45, 'latch', .4), run(.75, 1.6, 'ratchet', .22, .9), run(1.7, 1.4, 'ratchet', .2, 1.05),
    ...each(n, (k) => (k % 2 ? [] : [hit(1.8 + wait(k) * 1.1, ['latch', 'plate', 'metal'][k % 3], .22 + (k % 5) * .05, .8 + (k % 4) * .1, ((k % 5) - 2) * .2)])), hit(3.05, 'plate', .7, .6), hit(3.32, 'lever', .5),
    ...each(4, (k) => hit(5.07 + k * .35, 'metal', .45, .55 + (k % 2) * .06, k % 2 ? .25 : -.25)), run(6.2, .8, 'spark', .3, .6), run(6.95, 1.5, 'ratchet', .22, 1.1),
    ...each(n, (k) => (k % 2 ? [hit(7.95 + (1 - wait(k)) * 1.1, ['latch', 'plate'][k % 4 > 1 ? 1 : 0], .2 + (k % 5) * .05, .9 + (k % 4) * .1, ((k % 5) - 2) * .2)] : [])), hit(9.1, 'clunk', .6, .8)]; },
};
