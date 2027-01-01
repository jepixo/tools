import type { ColourNode } from '../nodes';
import { isFire, kinOf, sceneOf, timingOf } from '../fire/nodes';
import { CLOTH } from '../cloth/cloths';
import { clothTiming, clothWait } from '../cloth/nodes';
import { beforeOf, flightOf, swarmsIn } from '../swarm/nodes';
import type { Kind } from '../water/runs';
import { waterTiming } from '../water/nodes';
import { WATER } from '../water/waters';
import { own } from '../mesh/nodes';
import { falls, fetched } from '../physics/falls';
import { clothIn, fireIn, objectsOf, waterIn } from './nodes';

/** Scenes as one more kind of picture that `Runs` keeps going. The renderer itself is only fetched when a film has a scene in it. */
let loaded: typeof import('./scenes') | undefined;
const word = (l: ColourNode[], moving: unknown) => JSON.stringify([l.map((n) => [n.id, n.op, n.off ? 1 : 0, n.v, n.ins, own(n), n.op === 'object3d' ? n.say : 0, ...(isFire(n) ? [] : [n.kind, n.asset, n.from, n.curves, n.say])]), moving ?? 0]);
/** How many points of the screen the player's picture is wide. While a film plays, more than that is work that nobody sees. */
const shown = { at: -1e9, many: 1e4 }; export const across = () => { const now = performance.now(); if (typeof document !== 'undefined' && now - shown.at > 1000) { shown.at = now; const r = document.querySelector('.ms-frame')?.getBoundingClientRect(), many = r && Math.max(r.width, r.height) * devicePixelRatio; shown.many = many ? Math.max(960, Math.ceil(many / 32) * 32) : 1e4; } return shown.many; };
/** What decides how particles fly: they themselves, and the things of the scene if they can hit them. */
const flown = (l: ColourNode[], id: string, moving: unknown) => { const s = swarmsIn(l, id); if (!s.length) return ''; const own = [...new Set(s.flatMap((x) => kinOf(l, x.n.id)))], hits = s.some((x) => (x.n.v['s.swarm.hit'] ?? 0) > 0); return word(flightOf([...own, ...(hits ? objectsOf(l, id) : [])]), moving); };
export const SPACE: Kind = {
  slow: 13, sorry: 'This device cannot draw things in space: its graphics card has no fine enough numbers', sim: (l, id) => { const n = l.find((x) => x.id === id); return n?.off ? undefined : n; },
  // Without anything that has to happen first, any moment can be drawn right away.
  timing: (l, sim) => { const c = clothIn(l, sim.id), u = waterIn(l, sim.id), f = fireIn(l, sim.id); return u ? waterTiming(l, u.sim) : c ? clothTiming(l, c) : f ? timingOf(l, f) : swarmsIn(l, sim.id).length ? { rate: 60, speed: 1, before: beforeOf(l, sim.id), idle: false } : { rate: 1e-6, speed: 1, before: 0, idle: false }; },
  words: (q, now) => { const l = q.moving ? q.at(q.from) : now; const u = waterIn(l, q.step.id), f = fireIn(l, q.step.id); return { run: (clothIn(l, q.step.id) ? CLOTH.words(q, now).run : '') + (u ? word(kinOf(l, u.sim.id), q.moving) : '') + (f ? word(kinOf(l, f.id), q.moving) : '') + flown(l, q.step.id, q.moving), look: word(kinOf(now, q.step.id), q.moving), stuff: q.stuff }; },
  frame: (l, sim, card, q) => { const c = clothIn(l, sim.id); const u = waterIn(l, sim.id), f = fireIn(l, sim.id); return (c ? CLOTH.frame(l, c, card) : '') + (u ? WATER.frame(l, u.sim, card, q) : '') + (f ? JSON.stringify(sceneOf(l, f, 0, { half: [1, 1], at: [0, 1, 0] }).box) : ''); }, make: (card) => loaded && new loaded.SceneWork(card), /* Whatever stands still is sharp, and drawn lines always are. */ most: (q, now) => { const lines = /^[23]$/.test(String(now.find((n) => n.id === q.step.id)?.v['s.scene3d.look'] ?? 0)); return q.how !== 'live' ? 1920 : lines ? Math.min(1920, Math.ceil(across() * 1.15)) : Math.min(1280, across()); },
  wait: (l, sim) => { const c = clothIn(l, sim.id), p = falls({ nodes: l }) ? fetched() : undefined; return loaded ? p ?? (c && clothWait(l, c)) : import('./scenes').then((m) => { loaded = m; return p; }); },
};
