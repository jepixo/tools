import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { IconSearch } from '@tabler/icons-react';
import { cx, toast } from '../../ui';
import { clamp, uid } from '../media/kit';
import type { Acts } from '../media/Ctx';
import { useGrade, type Then } from './colour';
import { EFFECTS, GROUPS } from './effects';
import { IN, MOST, crowd, after, ahead, apart, beside, connect, firm, outOf, outside, pin, room, type Port } from './graph';
import { works } from './grader';
import { inside, layerOf, listOf, selOf, type Asset } from './model';
import { NUMBERS, type NumKind } from './numbers';
import { bare, givesPicture, passes, portOf, suits } from './shade';
import { above, isGroup, tailOf } from './group';
import { FIRE_LOOKS, FIRE_SETS, handheld, ignite, lookNode, type FireLook } from './fire/presets';
import { pictureOf } from './fire/handles';
import { FIRE_GROUP } from './fire/nodes';
import { WATER_GROUP } from './water/nodes';
import { CLOTH_GROUP } from './cloth/nodes';
import { CLOTH_SETS, drape, fabricNode } from './cloth/presets';
import { FRESH, SPACE_GROUP } from './render/nodes';
import { SPACE_SETS, STUFFS, matterNode } from './render/presets';
import { FALL_GROUP } from './physics/nodes';
import { GAME_GROUP } from './game/nodes';
import { FALL_SETS } from './physics/presets';
import { FABRICS } from './cloth/fabrics';
import { WATER_LOOKS, WATER_SETS, stuffNode, type WaterStuff } from './water/presets';
import { filmAt } from './follow';
import { TRACKING } from './placing';
import { freshTracker } from './tracks';
import { SHADERS, SHADE_GROUPS, inputsOf, outputsOf, type SockKind } from './shaders';
import { TILES } from './sockets';
import type { ColourView, Studio } from './studio';
import { NONE, OPLIST as OPS, newNode, type ColourNode, type Join, type WindowKind } from './nodes';
import { MESH_GROUP, MOD_GROUP, RIG_GROUP } from './mesh/nodes';

export type G = ReturnType<typeof useGrade>;
/** The node that new ones go behind: the chosen one, or the last one while none is chosen. */
export const spotOf = (g: G) => { const id = g.s.colour.node === NONE ? outOf(g.nodes) : tailOf(g.nodes, g.node?.id ?? ''); return g.into && !above(g.nodes, id).includes(g.into) ? tailOf(g.nodes, g.into) : id; };
/** Puts a new node beside the one with this id and chooses it. */
export const plant = (g: G, id: string, fn: (l: ColourNode[], id: string, n: ColourNode) => ColourNode[] | null, more: Partial<ColourNode> = {}, then?: Then) => { if (!g.clip) return; if (crowd(g.nodes) >= MOST) { toast(`There is room for ${MOST} nodes`); return; } const n = { ...newNode(), ...more }; g.edit((l) => { const out = fn(l, tailOf(l, id), n); return out ? room(out) : l; }, undefined, then); g.s.setColour({ board: g.board, node: n.id }); };
export const MASKS: [WindowKind, string][] = [['circle', 'Circle'], ['box', 'Box'], ['fade', 'Gradient'], ['pen', 'Pen outline'], ['roto', 'Roto shapes'], ['magic', 'Magic mask']];
/** Makes a node that is only a mask and wires it into the mask socket of another one. */
export const maskFor = (g: G, id: string, kind: WindowKind) => {
  if (!g.clip) return; if (crowd(g.nodes) >= MOST) { toast(`There is room for ${MOST} nodes`); return; } const free = kind === 'pen' || kind === 'roto' || kind === 'magic', n: ColourNode = { ...newNode(), name: `${MASKS.find(([k]) => k === kind)![1]} mask`, window: kind, from: [IN], ...(kind === 'pen' ? { pen: [] } : kind === 'roto' ? { roto: [] } : {}), ...(free ? { v: { 'w.w': kind === 'pen' ? 1 : 1, 'w.h': 1, 'w.soft': kind === 'pen' ? 0.05 : 0 } } : {}) };
  g.edit((l) => { const w = firm(l), goal = w.find((x) => x.id === id && x.kind !== 'source' && x.kind !== 'masks'), all = firm([n, ...w]), had = goal?.mask; if (!goal) return room(all);
    // A socket that is taken keeps its mask: both go through a mixer.
    if (had) { const m: ColourNode = { ...newNode(), kind: 'masks', how: 'add', from: [had, n.id] }; return room(firm([...all.map((x) => (x.id === id ? { ...x, mask: m.id } : x)), m])); } return room(connect(all, n.id, id, 'mask') ?? all); });
  g.s.setColour({ board: g.board, node: n.id, tool: kind === 'pen' || kind === 'roto' || kind === 'magic' ? kind : '', shape: '', window: true });
};
/** Brings in another file and lays it over what comes out of a node. */
export const topped = (g: G, id: string, asset: string, below = false) => { if (crowd(g.nodes) > MOST - 2) return; const src: ColourNode = { ...newNode(), kind: 'source', asset, from: [] }, m: ColourNode = { ...newNode(), kind: 'merge', how: 'over' }; g.edit((l) => { const w = after(firm(l), tailOf(l, id), m); return room(firm([src, ...w.map((n) => (n.id === m.id ? { ...n, from: below ? [src.id, n.from![0]] : [n.from![0], src.id] } : n))])); }); g.s.setColour({ board: g.board, node: m.id }); };
/** Adds an effect after a node, or in it while it is still untouched. */
/** What an effect carries when it is dragged onto the graph. */
export const FX_CARD = 'text/x-jpxo-effect';
export const plantEffect = (g: G, fx: string, id = spotOf(g)) => { const l = g.clip ? g.nodes : [], n = l.find((x) => x.id === id); if (n && !n.kind && !n.fx && !works(n) && !n.key && !n.window && !n.mask && !n.tool) { g.edit((q) => q.map((x) => (x.id === id ? { ...x, fx } : x))); g.s.setColour({ board: g.board, node: id }); } else plant(g, id, after, { fx }); };
/** Puts an effect on a clip, a text or a sticker, after everything that is on it already, and opens its sliders where the settings are shown. */
export const layEffect = (s: Studio, id: string, fx: string) => { const clip = layerOf(s.project, id); if (!clip) return; const board = 'nodes' as const, nodes = listOf(clip, board), last = outOf(nodes), edit = (fn: (l: ColourNode[]) => ColourNode[], tag?: string) => s.onNodes(clip.id, fn, tag, board); s.select(selOf(clip)); plantEffect({ s, clip, nodes, board, edit, node: nodes.find((n) => n.id === last) } as G, fx, last); s.show('props', { tab: 'fx' }, true); };
export const effectList = (on: (id: string) => void): Acts => GROUPS.map((name) => ({ name, more: () => EFFECTS.filter((e) => e.group === name).map((e) => ({ name: e.name, run: () => on(e.id) })) }));
/** Lets someone choose a file and hands it over once it is read. */
const fromDevice = (s: Studio, on: (a: Asset) => void) => { const el = document.createElement('input'); el.type = 'file'; el.accept = 'image/*,video/*,.mkv,.avi,.mov,.dng,.svg'; el.onchange = () => { if (el.files?.length) void s.take([...el.files], false).then((l) => { const a = l.find((x) => x.kind !== 'audio'); if (a) on(a); else toast('Only pictures and videos have a place in this graph'); }); }; el.click(); };
/** Pictures, videos and single frames as nodes. */
export const bringActs = (g: G, id = spotOf(g)): Acts => {
  const { s, clip } = g, files = s.assets.filter((a) => a.kind !== 'audio' && !a.hidden), own = clip && 'asset' in clip ? clip.asset as string : undefined, all = (on: (a: Asset) => void): Acts => [...files.map((a) => ({ name: a.name, run: () => on(a) })), null, { name: 'From this device', run: () => fromDevice(s, on) }];
  return [{ name: 'On top', more: () => all((a) => topped(g, id, a.id)) }, { name: 'Underneath', more: () => all((a) => topped(g, id, a.id, true)) }, { name: 'Without a wire', more: () => all((a) => loose(g, id, { asset: a.id })) }, own && { name: 'This frame, standing still', run: () => loose(g, id, stillOf(g, own)) }];
};
const stillOf = (g: G, asset: string): Partial<ColourNode> => ({ kind: 'source', asset, name: 'Still frame', v: { 's.hold': 1, 's.at': Math.round((inside(g.s.project, g.sel)?.of(g.s.engine.clock.t) ?? 0) * 1000) / 1000 } });
/** Puts a file in the graph that is not wired to anything yet. */
const loose = (g: G, id: string, more: Partial<ColourNode>) => plant(g, id, (l, _, x) => firm([x, ...l.map((y, i) => (i ? y : { ...y, from: y.from ?? [IN] }))]), { ...more, kind: 'source' });
/** A node for one colour tool, or for all of them together. */
const COLOURS: [string, Partial<ColourNode>][] = [['All colour tools', {}], ...TILES.map((t): [string, Partial<ColourNode>] => [t.name, { name: t.name, tool: t.id, tiles: [t.id, ...(t.parts ? [t.parts[0].id] : [])], open: true }])];
export const colourActs = (g: G, id = spotOf(g)): Acts => COLOURS.map(([name, more]) => ({ name, run: () => plant(g, id, after, more) }));
/** One thing that can be added to the graph. `node` is what it is made of, `run` how it is added when there is more to it than one node behind the chosen one. */
interface Kind { name: string; group: string; /** Other words to find it by. */ words?: string; keys?: string; node?: Partial<ColourNode>; /** What to open for it in the player. */ tool?: ColourView['tool']; /** What it takes in and gives out: `p` a picture, `m` a mask. */ takes: string; gives: string; run?: () => void; /** Asks for a file first. */ ask?: (on: (a: Asset) => void) => void; /** A file, by its picture. */ thumb?: string }
const ROTO: Partial<ColourNode> = { fx: 'cutm', v: { 'w.w': 1, 'w.h': 1, 'w.soft': 0 } };
const kindOf = (window: WindowKind, name: string): Partial<ColourNode> => { const free = window === 'pen' || window === 'roto' || window === 'magic'; return { name, window, ...(window === 'pen' ? { pen: [] } : window === 'roto' ? { roto: [] } : {}), ...(free ? { v: { 'w.w': 1, 'w.h': 1, 'w.soft': window === 'pen' ? 0.05 : 0 } } : {}) }; }, toolOf = (w: WindowKind) => (w === 'pen' || w === 'roto' || w === 'magic' ? w : undefined);
/** A colour node that already has a shape on it. */
export const shaped = (g: G, w: WindowKind) => { plant(g, spotOf(g), after, { ...kindOf(w, ''), name: undefined }); g.s.setColour({ tool: toolOf(w) ?? '', shape: '', window: true }); };
export const splitUp = (g: G, id = spotOf(g)) => { if (!g.clip) return; if (crowd(g.nodes) + 4 > MOST) toast(`There is room for ${MOST} nodes`); else g.edit((l) => room(apart(l, id))); };
/** The ways to put a colour node next to another one, with the keys that colourists know. */
const PLACES: [string, string, (l: ColourNode[], id: string, n: ColourNode) => ColourNode[], boolean?][] = [['Serial, after this one', 'Alt S', after], ['Serial, before this one', 'Shift S', ahead, true], ['Parallel', 'Alt P', (l, a, x) => beside(l, a, x, 'parallel'), true], ['Layer on top', 'Alt L', (l, a, x) => beside(l, a, x, 'layers'), true], ['Outside its mask', 'Alt O', outside], ['At the end', 'Alt K', (l, _, x) => after(l, outOf(l), x)]];
export const place = (g: G, keys: string, id = spotOf(g)) => { const p = PLACES.find((x) => x[1] === keys), kind = g.nodes.find((x) => x.id === id)?.kind; if (p && !(kind && p[3]) && !(p[2] === outside && kind === 'merge')) plant(g, id, p[2]); };
const single = (g: G, id: string, node: Partial<ColourNode>) => plant(g, id, (l, _, x) => firm([...l, x]), { ...node, from: [] });
/** Puts a whole fire into the graph, over what the layer shows. */
const LOOKS_GROUP = 'Fire looks';
export const burnIn = (g: G, set = FIRE_SETS[0]) => { if (!g.clip) return; if (crowd(g.nodes) + Object.keys(set.nodes).length + 1 > MOST) { toast(`There is room for ${MOST} nodes`); return; } const made = ignite(g.nodes, set, handheld()); g.edit(() => room(made.list)); g.s.setColour({ board: g.board, node: made.id }); };
/** Everything that only films have, because it needs time to happen. */
const SIMS = [FIRE_GROUP, TRACKING, WATER_GROUP, CLOTH_GROUP, SPACE_GROUP, MESH_GROUP, MOD_GROUP, RIG_GROUP, FALL_GROUP, GAME_GROUP];
/** Puts a whole cloth into the graph. */
export const drapeIn = (g: G, set = CLOTH_SETS[0]) => { if (!g.clip) return; if (crowd(g.nodes) + Object.keys(set.nodes).length + 2 > MOST) { toast(`There is room for ${MOST} nodes`); return; } const made = drape(g.nodes, set, handheld()); g.edit(() => room(made.list)); g.s.setColour({ board: g.board, node: made.id }); };
/** Puts a look into the graph. The fire that is chosen takes it right away, and so does the only one there is. */
export const dress = (g: G, look: FireLook, id = spotOf(g)) => { const own = isGroup(g.node) && !g.idle && g.node!.face?.pick; if (own && own.list === 'fire') { g.edit((l) => l.map((n) => (n.id === own.node ? { ...n, ...lookNode(look), id: n.id } : n))); return; } const fires = g.nodes.filter((n) => n.op === 'fire'), fire = pictureOf(g.nodes, id, ['fire']) ?? (fires.length === 1 ? fires[0] : undefined); plant(g, id, (l, _, x) => firm([...l.map((n) => (n.id === fire?.id ? { ...n, ins: { ...n.ins, dye: x.id } } : n)), x]), { ...lookNode(look), from: [] }); };
/** Turns the water that is chosen, or the only one, into another liquid. */
const STUFF_GROUP = 'Water looks';
export const soak = (g: G, look: WaterStuff, id = spotOf(g)) => { const own = isGroup(g.node) && !g.idle && g.node!.face?.pick; if (own && own.list === 'water') { g.edit((l) => l.map((n) => (n.id === own.node ? { ...n, ...stuffNode(look), id: n.id } : n))); return; } const all = g.nodes.filter((n) => n.op === 'water'), water = all.find((n) => n.id === g.node?.id) ?? (all.length === 1 ? all[0] : undefined); plant(g, id, (l, _, x) => firm([...l.map((n) => (n.id === water?.id ? { ...n, ins: { ...n.ins, look: x.id } } : n)), x]), { ...stuffNode(look), from: [] }); };
/** The second of the tracked film that is seen now. */
const filmNow = ({ s, clip }: G) => { const t = s.project.tracks?.find((x) => clip!.nodes?.some((n) => n.say?.track === x.id)) ?? s.project.tracks?.[0]; return t ? Math.round(filmAt(s.project, s.byId, clip!, inside(s.project, selOf(clip!))?.of(s.engine.clock.t) ?? 0, t.file) * 1e4) / 1e4 : 0; };
/** Everything there is to add. All menus are made from this list. */
export const kindsOf = (g: G, id = spotOf(g)): Kind[] => {
  const { s, clip } = g, own = clip && 'asset' in clip ? (clip.asset as string) : undefined, kind = g.nodes.find((x) => x.id === id)?.kind, files = s.assets.filter((a) => a.kind !== 'audio' && !a.hidden), mask = (w: WindowKind, name: string): Kind => ({ name: `${name} mask`, group: 'Masks', node: kindOf(w, `${name} mask`), tool: toolOf(w) ?? '', takes: '', gives: 'm', run: () => maskFor(g, id, w) });
  return [
    ...COLOURS.map(([name, node]): Kind => ({ name, group: 'Colour', node, takes: 'pm', gives: node.tool === 'key' || node.tool === 'window' ? 'pm' : 'p' })),
    ...PLACES.filter((p) => !(kind && p[3]) && !(p[2] === outside && kind === 'merge')).map(([name, keys]): Kind => ({ name, keys, group: 'Next to the chosen one', takes: '', gives: '', run: () => place(g, keys, id) })),
    { name: 'Splitter and combiner', keys: 'Alt Y', group: 'Next to the chosen one', takes: '', gives: '', run: () => splitUp(g, id) },
    ...GROUPS.flatMap((group): Kind[] => [...(group === 'Matte' ? [{ name: 'Roto, drawn shapes', group, node: { ...ROTO, name: 'Roto', window: 'roto' as const, roto: [] }, tool: 'roto' as const, takes: 'pm', gives: 'pm' }, { name: 'Magic mask cut-out', group, node: { ...ROTO, name: 'Magic mask', window: 'magic' as const }, tool: 'magic' as const, takes: 'pm', gives: 'pm' }] : []), ...EFFECTS.filter((e) => e.group === group).map((e): Kind => ({ name: e.name, group, node: { fx: e.id }, takes: 'pm', gives: group === 'Keying' || group === 'Matte' ? 'pm' : 'p', run: () => plantEffect(g, e.id, id) }))]),
    ...OPS.flatMap(([, l]) => l.map(([how, name]): Kind => ({ name: `Merge: ${name}`, group: 'Merge', keys: how === 'over' ? 'M' : undefined, node: { kind: 'merge', how }, takes: 'pm', gives: 'p' }))),
    ...([['Parallel mixer', 'parallel'], ['Layer mixer', 'layers'], ['Channel mixer', 'channels']] as [string, Join][]).map(([name, how]): Kind => ({ name, group: 'Merge', node: { kind: 'merge', how }, takes: 'pm', gives: 'p', run: () => single(g, id, { kind: 'merge', how }) })),
    ...MASKS.map(([w, name]) => mask(w, name)), { name: 'Mask mixer', group: 'Masks', node: { kind: 'masks', how: 'add' }, takes: 'm', gives: 'm', run: () => single(g, id, { kind: 'masks', how: 'add' }) },
    ...files.map((a): Kind => ({ name: a.name, group: 'Files', thumb: a.thumb, node: { kind: 'source', asset: a.id }, takes: '', gives: 'pm', run: () => topped(g, id, a.id) })),
    ...(own ? [{ name: 'This frame, standing still', group: 'Files', node: stillOf(g, own), takes: '', gives: 'pm', run: () => loose(g, id, stillOf(g, own)) }] : []), { name: 'From this device', group: 'Files', takes: '', gives: 'pm', ask: (on) => fromDevice(s, on) },
    ...(s.fire ? FIRE_SETS : []).map((x): Kind => ({ name: x.name, group: FIRE_GROUP, words: `fire ready made whole ${x.words}`, takes: '', gives: '', run: () => burnIn(g, x) })), ...(s.fire ? FIRE_LOOKS : []).map((x): Kind => ({ name: x.name, group: LOOKS_GROUP, words: `fire look shading material preset colours ${x.words}`, node: lookNode(x), takes: '', gives: '', run: () => dress(g, x, id) })),
    ...(s.fire ? WATER_SETS : []).map((x): Kind => ({ name: x.name, group: WATER_GROUP, words: `water liquid ready made whole ${x.words}`, takes: '', gives: '', run: () => burnIn(g, x) })), ...(s.fire ? WATER_LOOKS : []).map((x): Kind => ({ name: x.name, group: STUFF_GROUP, words: `water liquid look material preset ${x.words}`, node: stuffNode(x), takes: '', gives: '', run: () => soak(g, x, id) })), ...(s.fire ? CLOTH_SETS : []).map((x): Kind => ({ name: x.name, group: CLOTH_GROUP, words: `cloth fabric ready made whole ${x.words}`, takes: '', gives: '', run: () => drapeIn(g, x) })), ...(s.fire ? FABRICS : []).map((x): Kind => { const node = fabricNode(x); return { name: x.name, group: 'Fabrics', words: 'cloth fabric material preset', node, takes: '', gives: '', run: () => single(g, id, node) }; }),
    ...(s.fire ? [...SPACE_SETS, ...FALL_SETS] : []).map((x): Kind => ({ name: x.name, group: FALL_SETS.includes(x) ? FALL_GROUP : SPACE_GROUP, words: `3d space render ready made whole ${x.words}`, takes: '', gives: '', run: () => burnIn(g, x) })), ...(s.fire ? STUFFS : []).map((x): Kind => { const node = matterNode(x); return { name: x.name, group: 'Materials', words: `3d material preset ${x.words}`, node, takes: '', gives: '', run: () => single(g, id, node) }; }),
    ...(s.fire && clip ? (s.project.tracks ?? []) : []).map((t, _, l): Kind => { const node = freshTracker(t), name = s.byId.get(t.file)?.name; return { name: l.length > 1 && name ? `Tracker of ${name}` : 'Tracker', group: TRACKING, words: 'track tracking camera solve follow', node, takes: '', gives: '', run: () => single(g, id, node) }; }), ...(s.fire && !s.project.tracks?.length ? [{ name: 'Tracker', group: TRACKING, words: 'track tracking camera solve follow', takes: '', gives: '', run: () => { toast('Track a film first, then its Tracker is here', 'info'); s.show('track'); } }] : []),
    ...SHADERS.filter((sh) => (s.fire || !SIMS.includes(sh.group)) && sh.id !== 'tracker').map((sh): Kind => { const node: Partial<ColourNode> = { kind: 'shade', op: sh.id, ...(sh.id === 'place' && clip && { v: { 's.place.t': filmNow(g) } }), ...(sh.id === 'scene3d' && { v: { ...FRESH } }) }, n = { ...newNode(), ...node }; return { name: sh.name, group: sh.group, words: sh.keys, node, takes: '', gives: '', run: () => (passes(n) ? plant(g, id, after, node) : single(g, id, node)) }; }),
    ...NUMBERS.map((m): Kind => ({ name: m.name, group: 'Numbers', takes: '', gives: '', run: () => plantNum(g, m.id) }))];
};
export const plantNum = (g: G, num: NumKind, pos?: [number, number]) => { const n: ColourNode = { id: uid(), num, v: {}, pos: pos?.map(Math.round) as [number, number] | undefined }; if (g.clip) g.s.onNodes(g.clip.id, (l) => [...l, n], undefined, 'nums'); return n.id; };
/** A wire that was let go over nothing: where it comes from or where it goes, and the spot. */
export interface Loose { a?: string; b?: { id: string; port: Port; slot: number }; port: Port; at: [number, number]; /** How wide a new node is drawn. */ wide: number }
/** The kind of socket a wire into this input needs. */
const wants = (l: ColourNode[], b: { id: string; port: Port }): SockKind => { const n = l.find((x) => x.id === b.id); return (n?.kind === 'shade' && b.port.startsWith('ins:') && inputsOf(n).find((i) => i.id === b.port.slice(4))?.t) || 'p'; };
/** The output of a new node that a loose wire can start from. */
const outFor = (n: ColourNode, to: SockKind) => outputsOf(n).find((o) => suits(n, o.id, to))?.id;
const fits = (k: Kind, q: Loose, l: ColourNode[]) => { const from = q.a ? l.find((x) => x.id === bare(q.a!)) : undefined, port = portOf(q.a ?? ''), to = q.b ? wants(l, q.b) : 'p'; if (k.node?.kind === 'shade') { const n = { ...newNode(), ...k.node }; return q.a ? q.port !== 'mask' && inputsOf(n).some((i) => suits(from, port, i.t)) : !!outFor(n, to); } if (q.a ? from?.kind === 'shade' && !givesPicture(from, port) : !suits(undefined, '', to)) return false; const t = q.port === 'mask' ? 'm' : 'p'; return q.a ? k.takes.includes(t) : k.gives.includes(t); };
/** Puts a new node at the end of a loose wire. */
const hang = (g: G, q: Loose, node: Partial<ColourNode>, tool?: ColourView['tool']) => {
  if (!g.clip) return; if (crowd(g.nodes) >= MOST) { toast(`There is room for ${MOST} nodes`); return; }
  const out = q.b?.id === 'out' ? outOf(g.nodes) : IN, n: ColourNode = { ...newNode(), ...node, pos: [Math.round(q.at[0] - (q.a ? 0 : q.wide)), Math.round(q.at[1] - 28)], from: node.kind === 'source' || node.kind === 'masks' || node.kind === 'shade' ? [] : node.kind ? (q.a || out === IN ? [] : [out]) : [q.b ? out : IN] };
  g.edit((l) => { const all = firm([...pin(l), n]); return (q.a ? connect(all, q.a, n.id, q.port === 'mask' && node.kind !== 'masks' ? 'mask' : 'from') : connect(all, n.kind === 'shade' ? `${n.id}:${outFor(n, wants(l, q.b!)) ?? ''}` : n.id, q.b!.id, q.b!.port, q.b!.slot)) ?? all; });
  g.s.setColour({ board: g.board, node: n.id, ...(tool === undefined ? {} : { tool, shape: '', window: true }) });
};
const add = (g: G, k: Kind, hold?: Loose, id = spotOf(g)) => {
  if (k.ask) k.ask((a) => (hold ? hang(g, hold, { kind: 'source', asset: a.id }) : topped(g, id, a.id)));
  else if (hold) hang(g, hold, k.node!, k.tool);
  else if (k.run) k.run(); else { plant(g, id, after, k.node); if (k.tool !== undefined) g.s.setColour({ tool: k.tool, shape: '', window: true }); }
};
/** The same list as entries of a right-click menu, sorted into kinds. */
export const nodeTypes = (g: G, id = spotOf(g), num?: (k: NumKind) => void): Acts => {
  const all = kindsOf(g, id), of = (group: string, cut = 0): Acts => all.filter((k) => k.group === group).map((k) => ({ name: cut ? k.name.slice(cut) : k.name, keys: k.keys, run: () => add(g, k, undefined, id) }));
  return ['Add a node', { name: 'Shader', more: () => SHADE_GROUPS.filter((name) => !SIMS.includes(name)).map((name) => ({ name: name.replace('Shader ', '').replace(/^./, (c) => c.toUpperCase()), more: () => of(name) })) }, g.s.fire && { name: FIRE_GROUP, more: () => [...of(FIRE_GROUP).slice(0, FIRE_SETS.length), null, { name: LOOKS_GROUP, more: () => of(LOOKS_GROUP) }, null, ...of(FIRE_GROUP).slice(FIRE_SETS.length)] }, g.s.fire && { name: WATER_GROUP, more: () => [...of(WATER_GROUP).slice(0, WATER_SETS.length), null, { name: STUFF_GROUP, more: () => of(STUFF_GROUP) }, null, ...of(WATER_GROUP).slice(WATER_SETS.length)] }, g.s.fire && { name: CLOTH_GROUP, more: () => [...of(CLOTH_GROUP).slice(0, CLOTH_SETS.length), null, { name: 'Fabrics', more: () => of('Fabrics') }, null, ...of(CLOTH_GROUP).slice(CLOTH_SETS.length)] }, g.s.fire && { name: FALL_GROUP, more: () => [...of(FALL_GROUP).slice(0, FALL_SETS.length), null, ...of(FALL_GROUP).slice(FALL_SETS.length)] }, g.s.fire && { name: GAME_GROUP, more: () => of(GAME_GROUP) }, g.s.fire && { name: SPACE_GROUP, more: () => [...of(SPACE_GROUP).slice(0, SPACE_SETS.length), null, { name: 'Materials', more: () => of('Materials') }, null, ...of(SPACE_GROUP).slice(SPACE_SETS.length)] }, g.s.fire && { name: TRACKING, more: () => of(TRACKING) }, { name: 'Colour tool', more: () => of('Colour') }, { name: 'Next to the chosen one', more: () => of('Next to the chosen one') }, { name: 'Effect', more: () => GROUPS.map((name) => ({ name, more: () => of(name) })) },
    { name: 'Merge', more: () => [...OPS.map(([group, l]) => ({ name: group, more: () => l.map(([how, name]) => ({ name, run: () => plant(g, id, after, { kind: 'merge', how }) })) })), null, ...of('Merge').filter((a) => a && typeof a === 'object' && !a.name.startsWith('Merge:'))] },
    { name: 'Mask it with a shape', more: () => of('Masks') }, { name: 'Picture, video or frame', more: () => bringActs(g, id) }, { name: 'Number node', more: () => NUMBERS.map((m) => ({ name: m.name, run: () => { if (num) num(m.id); else plantNum(g, m.id); } })) }];
};

/** The one menu that nodes are added from. The + button, Shift A and a wire let go over nothing open it. `at` is a spot on the screen. */
export const AddMenu: React.FC<{ g: G; at: [number, number]; hold?: Loose; num?: (k: NumKind) => void; shut: () => void }> = ({ g, at, hold, num, shut }) => {
  const box = useRef<HTMLDivElement>(null), list = useRef<HTMLDivElement>(null), [q, setQ] = useState(''), [i, setI] = useState(-1), [put, setPut] = useState<[number, number]>(at), id = spotOf(g), close = useRef(shut); close.current = shut;
  const all = useMemo(() => kindsOf(g, id).filter((k) => !hold || fits(k, hold, g.nodes)), [id, g.nodes, g.s.assets, hold]); // eslint-disable-line react-hooks/exhaustive-deps
  const w = q.trim().toLowerCase(), first = (k: Kind) => Number(k.name.toLowerCase().replace('merge: ', '').startsWith(w)), l = w ? all.filter((k) => `${k.name} ${k.group} ${k.words ?? ''}`.toLowerCase().includes(w)).sort((a, b) => first(b) - first(a)) : all, groups = [...new Set(l.map((k) => k.group))], k = Math.min(i < 0 && w ? 0 : i, l.length - 1);
  useLayoutEffect(() => { const el = box.current!; el.showPopover(); setPut([clamp(at[0], 8, Math.max(8, innerWidth - el.offsetWidth - 8)), clamp(at[1], 8, Math.max(8, innerHeight - el.offsetHeight - 8))]); if (!matchMedia('(pointer: coarse)').matches) el.querySelector('input')!.focus({ preventScroll: true }); else el.focus({ preventScroll: true }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // The press that closes the menu does nothing else.
  useEffect(() => { const out = (e: PointerEvent) => { if (box.current?.contains(e.target as Node)) return; e.stopPropagation(); close.current(); }, gone = () => close.current(); window.addEventListener('pointerdown', out, true); window.addEventListener('resize', gone); return () => { window.removeEventListener('pointerdown', out, true); window.removeEventListener('resize', gone); }; }, []);
  const go = (x?: Kind) => { if (!x) return; shut(); const m = x.group === 'Numbers' && num && NUMBERS.find((y) => y.name === x.name); if (m) num(m.id); else add(g, x, hold, id); }, to = (name: string) => { setQ(''); requestAnimationFrame(() => { const el = list.current, h = el?.querySelector<HTMLElement>(`[data-group="${name}"]`); if (h) el!.scrollTop = h.offsetTop; }); };
  const hop = (d: number) => { const n = clamp(k + d, 0, l.length - 1); setI(n); list.current?.querySelectorAll('[role=option]')[n]?.scrollIntoView({ block: 'nearest' }); }; let j = -1;
  return <div ref={box} popover="manual" data-placed="" className="pn-pop ng-add" role="dialog" aria-label="Add a node" tabIndex={-1} style={{ left: put[0], top: put[1] }} onPointerDown={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()} onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }}
    onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); shut(); } else if (e.key === 'Enter' && (e.target as Element).tagName !== 'BUTTON') { e.preventDefault(); go(l[Math.max(0, k)]); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); hop(e.key === 'ArrowDown' ? 1 : -1); } }}>
    <label className="ng-seek"><IconSearch size={16} /><input type="text" autoComplete="off" spellCheck={false} placeholder={hold ? 'What fits this wire' : 'Find a node'} aria-label="Find a node" value={q} onChange={(e) => { setQ(e.target.value); setI(-1); if (list.current) list.current.scrollTop = 0; }} /></label>
    {!w && groups.length > 1 && <nav aria-label="Kinds">{groups.map((name) => <button key={name} type="button" onClick={() => to(name)}>{name}</button>)}</nav>}
    <div role="listbox" aria-label="Nodes" ref={list} className={cx((!!w || groups.length < 2) && 'is-wide')}>{(w ? [''] : groups).map((name) => <React.Fragment key={name}>{name && <h4 data-group={name}>{name}</h4>}{l.filter((x) => !name || x.group === name).map((x) => { const n = ++j; return <button key={`${x.group}${x.name}${n}`} type="button" role="option" aria-selected={n === k} onClick={() => go(x)}>{x.thumb && <img src={x.thumb} alt="" />}<span>{x.name}</span>{w ? <em>{x.group}</em> : x.keys && <kbd>{x.keys}</kbd>}</button>; })}</React.Fragment>)}{!l.length && <p className="ms-note">Nothing with that name.</p>}</div></div>;
};
