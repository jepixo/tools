import type { V3 } from '../fire/grid';
import type { Mesh } from '../mesh/mesh';
import type { ColourNode } from '../nodes';

/* What the rest of the studio knows about physics. The solver is large, so it is only fetched when a layer has a body in it. Until then, and for every other layer, all that happens is one look at the list of nodes. */

/** Where a thing is. `mesh` is for one that fell into its loose parts, which then stand where they are by themselves. */
export interface Moved { pos: V3; turn: V3; scale: V3; /** Metres a second. */ goes?: V3; /** A character that stands on nothing. */ air?: boolean; mesh?: Mesh }
/** What a Motion number can be about. The order is that of its choice in the graph. */
export const MOTIONS = ['Speed', 'Speed of its spin', 'Place X', 'Place Y', 'Place Z', 'Strength of the last hit', 'Seconds since the last hit', 'Hits so far', 'Things in the area'] as const;
/** What a Player input number can be about. */
export const INPUTS = ['Left and right', 'Forwards and back', 'Jump', 'Run', 'Act', 'Fire', 'Turning round', 'Turning up and down', 'A key'] as const;
export interface Falls { /** By the name of its node. Nothing when it is where its sliders say. */ moved: Map<string, Moved>; /** One of `MOTIONS` for a thing, by its place in that list. */ motion: (thing: string, what: number) => number; /** What a game changed in the nodes besides. */ also?: (l: ColourNode[]) => ColourNode[]; /** What a number that whoever plays gives, or a value of the game, is now. */ given?: (n: ColourNode) => number }
export const drop: {
  /** What moved in a layer at a moment, in the layer's own seconds. */ at?: (raw: object, t: number) => Falls | undefined;
  /** Writes that into its nodes. */ lay?: <T extends { nodes?: ColourNode[] }>(x: T, f: Falls) => T;
  /** 0 when what was last asked for is final. While it is still being worked out this counts on, so that no picture of it is kept. */ mark?: (raw: object) => number;
  load: () => Promise<unknown>; /** Everything has to be exact, however long it takes, as in an export. */ exact: boolean; /** Goes up when a moment may look different from what was said about it before. */ round: number; /** Tells whoever draws that there is more to see. */ again: Set<() => void>;
} = { load: () => import('./film').then((m) => m.ready()), exact: false, round: 0, again: new Set() };
/** Nodes with which something moves by itself. */ const MOVERS = new Set(['body3d', 'walker3d', 'chase3d', 'game3d', 'script3d']);
/** Whether something in a layer falls, rolls or is pushed. */
export const falls = (x: object) => !!(x as { nodes?: ColourNode[] }).nodes?.some((n) => MOVERS.has(n.op!) && n.kind === 'shade' && !n.off) || !!(x as { nums?: ColourNode[] }).nums?.some((n) => n.num === 'input' || n.num === 'value');
/** The nodes that say how. */
export const FALL_OPS = new Set(['body3d', 'joint3d', 'world3d', 'walker3d', 'chase3d']);
let asked: Promise<unknown> | undefined; const tell = () => { drop.round++; for (const f of [...drop.again]) f(); };
/** Fetches what is needed. Nothing once it is there. */
export const fetched = (): Promise<unknown> | undefined => (drop.at ? undefined : (asked ??= drop.load().then(tell, (e) => { asked = undefined; throw e; })));
/** What moved. Fetches the solver when it is not there yet. */
export const fallen = (raw: object, t: number): Falls | undefined => { if (!drop.at) { void fetched()?.catch(() => {}); return undefined; } return drop.at(raw, t); };
/** Goes into the word that pictures are kept under. */
export const unsettled = (raw: object) => ({ toJSON: () => (drop.at ? drop.mark!(raw) : -1) });
