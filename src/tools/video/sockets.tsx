import React, { useRef, useState, useSyncExternalStore } from 'react';
import { wordFor, wordOfDial } from './mesh/words';
import { IconLogout2, IconMathFunction, IconPlugConnected, IconPlugConnectedX, IconTimeline } from '@tabler/icons-react';
import { cx } from '../../ui';
import { type Acts } from '../media/Ctx';
import { dotOf } from '../media/curves';
import { dialMenu } from '../media/dial';
import { pointActs } from '../media/functions';
import { keyNear, type Key } from '../media/keys';
import { clamp, uid } from '../media/kit';
import { effectOf } from './effects';
import { inside, said, still, valueOf, type Dial, type Item, type Layer, type Selection } from './model';
import { DETAIL, HDR, KEYER, LOGS, LUTMIX, MIX, MIXER, NODE_DIALS, OP_DIALS, PRIMARY, RANGES, SOURCE_DIALS, WARP, WHEELS, WINDOW, ZONES, labelOf, named, nodeDial, nodeValue, partsOf, type ColourNode } from './nodes';
import { NUMBERS, leans, numOf, type NumKind } from './numbers';
import { INPUTS } from './physics/falls';
import { dialId, inputsOf, moreDials, optDial, optsOf, outputsOf, shaderOf, sockDials, type Sock } from './shaders';
import { wireOf } from './shade';
import { above, doorSays, doors, isGroup, portName, shown, type Door } from './group';
import { patternAt } from './cloth/garment';
import { isDrawn, isFitted } from './cloth/nodes';
import type { Studio } from './studio';
import { Select } from '../media/Select';
import { turnOf } from './follow';

/** An item at one moment. All sliders that ask for the same moment share the answer. */
const kept = new WeakMap<Item, { k: number; /** The turn of what it hangs on. */ on: number; bare?: Item; full?: Item }>();
/** The same, worked out anew: what drives a formula may have changed though the item has not. */
export const drivenIn = (x: Item, k: number): Item => still(x, k);
export const momentIn = (x: Item, k: number, bare: boolean): Item => { let c = kept.get(x); if (!c || c.k !== k || c.on !== turnOf()) kept.set(x, (c = { k, on: turnOf() })); return bare ? (c.bare ??= still(x, k, true)) : (c.full ??= still(x, k)); };
/** A slider's value at the playhead. Whoever uses it is only drawn again when that value changes. */
export const useValue = (s: Studio, sel: NonNullable<Selection>, id: string, bare: boolean) => { const its = inside(s.project, sel); return useSyncExternalStore(s.engine.clock.sub, () => (its ? valueOf(momentIn(its.item, its.of(s.engine.clock.t), bare), id) : 0)); };
export const feedOf = (x: Item | undefined, id: string): ColourNode | undefined => { const c = x as Layer | undefined, from = c?.drives?.[id]; return from ? c!.nums?.find((n) => n.id === from) : undefined; };

/** Makes a number node and wires it to a slider. It starts with values that suit that slider. */
export function drive(s: Studio, layer: Layer, sel: NonNullable<Selection>, d: Dial, kind: NumKind, pos?: [number, number]) {
  const k = d.scale ?? 1, its = inside(s.project, sel)!, now = valueOf(momentIn(its.item, its.of(s.engine.clock.t), false), d.id) * k, far = d.max * k, near = d.min * k, high = far - now > now - near ? now + (far - now) / 2 : now, low = high === now ? now - (now - near) / 2 : now, u = (id: string) => `u.${kind}.${id}`, r = (x: number) => Math.round(x * 1000) / 1000;
  const v: Record<string, number> = kind === 'number' ? { [u('v')]: r(now) } : kind === 'wave' || kind === 'wiggle' || kind === 'random' || kind === 'sound' ? { [u('low')]: r(low), [u('high')]: r(high) } : kind === 'blend' ? { [u('a')]: r(low), [u('b')]: r(high) } : kind === 'range' ? { [u('b0')]: r(low), [u('b1')]: r(high) } : kind === 'choose' ? { [u('yes')]: r(high), [u('no')]: r(low) } : kind === 'math' ? { [u('a')]: r(now) } : kind === 'steps' ? { [u('v')]: r(now) } : { [u('from')]: r(now) };
  const n: ColourNode = { id: uid(), num: kind, v, pos }, tag = `drive${n.id}`; s.onNodes(layer.id, (l) => [...l, n], tag, 'nums'); s.feed(layer.id, d.id, n.id, tag); return n.id;
}
/** Writes what a wire does into keyframes and takes the wire off. */
export const bake = (s: Studio, sel: NonNullable<Selection>, d: Dial) => {
  const its = inside(s.project, sel); if (!its) return; const a = its.of(its.from), b = its.of(its.to), n = Math.min(900, Math.max(2, Math.ceil(Math.abs(b - a) * 12))), all: Key[] = []; for (let i = 0; i <= n; i++) { const t = a + ((b - a) * i) / n; all.push({ t, v: valueOf(still(its.item, t), d.id), how: 'line' }); }
  // Points that lie on the line between their neighbours are not needed.
  const near = (d.max - d.min) / 1000, out = [all[0]]; for (let i = 1, from = 0; i < all.length; i++) { if (i === all.length - 1) { out.push(all[i]); break; } let fits = true; for (let j = from + 1; j <= i && fits; j++) fits = Math.abs(all[from].v + ((all[i + 1].v - all[from].v) * (all[j].t - all[from].t)) / (all[i + 1].t - all[from].t) - all[j].v) < near; if (!fits) { out.push(all[i]); from = i; } }
  const tag = `bake${d.id}${Date.now()}`; s.setKeys(sel, d.id, out, undefined, tag); s.feed(sel.id, d.id, undefined, tag);
};
/** Puts a setting of a node that is in a group on the outside of that group, or takes it off. */
const outsideActs = (s: Studio, layer: Layer, id: string): Acts => { if (!id.startsWith('n:')) return []; const l = layer.nodes ?? [], [g] = above(l, partsOf(id)[0]), n = l.find((x) => x.id === g); if (!n) return []; const on = !!n.face?.rows?.includes(id); return [{ name: on ? `Take it off the outside of ${labelOf(n, l)}` : `Put it on the outside of ${labelOf(n, l)}`, icon: <IconLogout2 size={17} />, run: () => s.onNodes(layer.id, (q) => shown(q, g, 'rows', id)) }]; };
/** What the menu of any slider of a layer offers to let numbers drive it. */
export const driveActs = (s: Studio, sel: NonNullable<Selection>, d: Dial, pos?: [number, number]): Acts => {
  const layer = inside(s.project, sel)?.item as Layer | undefined; if (!layer || sel.kind === 'audio') return []; const from = feedOf(layer, d.id), nums = (layer.nums ?? []).filter((n) => n.id !== from?.id && !(d.id.startsWith('n:') && leans(layer.drives ?? {}, n.id, d.id.split(':')[1])));
  return [{ name: 'Drive it with', icon: <IconPlugConnected size={17} />, more: () => [...NUMBERS.map((m) => ({ name: m.name, run: () => { drive(s, layer, sel, d, m.id, pos); } })), nums.length > 0 && 'Already here', ...nums.map((n) => ({ name: nameOf(n, layer.nums!), run: () => s.feed(layer.id, d.id, n.id) }))] },
    ...outsideActs(s, layer, d.id),
    from && { name: 'Take its wire off', icon: <IconPlugConnectedX size={17} />, run: () => s.feed(layer.id, d.id) }, from && { name: 'Turn the wire into points', icon: <IconTimeline size={17} />, run: () => bake(s, sel, d) }];
};
export const nameOf = (n: ColourNode, l: ColourNode[]) => { if (n.name) return n.name; const m = numOf(n), same = l.filter((x) => !x.name && numOf(x) === m); return same.length > 1 ? `${m.name} ${same.indexOf(n) + 1}` : m.name; };

/** What a node shows on itself, from top to bottom: sliders, or something of its own that is so many rows high. */
export type Line = ShadeLine | { dial: Dial; /** The input of a shader node that this number belongs to. */ sock?: Sock; extra?: undefined; rows?: undefined; tile?: undefined; part?: undefined } | { extra: 'how' | 'key' | 'file' | 'rest' | 'blend' | 'first' | 'alphaOut' | 'maskOut'; rows: number; sock?: undefined; dial?: undefined; tile?: undefined; part?: undefined } | { extra: Show; rows: number; part: Part; sock?: undefined; dial?: undefined; tile?: undefined } | TileLine;
/** What only shader nodes show: their sockets, folds, and what is drawn or written on them. */
export interface ShadeLine { shade: 'out' | 'in' | 'dye' | 'fold' | 'ramp' | 'curve' | 'code' | 'say' | 'bake' | 'pick' | 'enter' | 'table' | 'paper' | 'about'; id: string; /** The socket of a node inside that this one of a group stands for. */ door?: Door; mask?: boolean; name: string; rows: number; sock?: Sock; /** Sockets that end here while this is folded. */ holds?: string[]; /** Settings that are inside. */ dials?: Dial[]; open?: boolean; fed?: boolean; used?: boolean; say?: [string, string]; extra?: undefined; dial?: undefined; part?: undefined; tile?: undefined }
export const isShade = (x: Line): x is ShadeLine => 'shade' in x;
export interface TileLine { tile: Part; open: boolean; used: boolean; deep: number; rows: 1; extra?: undefined; dial?: undefined; part?: undefined }
export const isTile = (x: Line): x is TileLine => !!x.tile;
type Show = 'wheel' | 'net' | 'curve' | 'chosen' | 'window';
/** One thing a node can do to colours: a tile that unfolds into its sliders, or into more tiles. */
export interface Part { id: string; name: string; dials: Dial[]; parts?: Part[]; /** What is drawn above its sliders, and how many rows high. */ show?: [Show, number]; /** Only sliders that are in use get a row. */ few?: boolean }
const starts = (l: Dial[], id: string) => l.filter((d) => d.id.startsWith(`${id}.`)), wheels = (l: readonly (readonly [string, string, ...unknown[]])[], from: Dial[]): Part[] => l.map(([id, name]) => ({ id, name, dials: starts(from, id), show: ['wheel', 6] })), every = (p: Part): Dial[] => [...p.dials, ...(p.parts ?? []).flatMap(every)];
export const TILES: Part[] = [{ id: 'prim', name: 'Primaries', dials: PRIMARY }, { id: 'wheels', name: 'Wheels', dials: [], parts: wheels(WHEELS, NODE_DIALS) }, { id: 'log', name: 'Log wheels', dials: RANGES, parts: wheels(LOGS, NODE_DIALS) }, { id: 'hdr', name: 'HDR wheels', dials: [], parts: wheels(ZONES, HDR) }, { id: 'curves', name: 'Curves', dials: [], show: ['curve', 8] }, { id: 'warp', name: 'Colour warper', dials: WARP, show: ['net', 8], few: true }, { id: 'mixer', name: 'Mixer', dials: MIXER }, { id: 'detail', name: 'Blur and grain', dials: DETAIL }, { id: 'key', name: 'Colour mask', dials: KEYER, show: ['chosen', 1] }, { id: 'window', name: 'Window', dials: WINDOW, show: ['window', 1] }];
export const inPart = every, tilesOf = (n: ColourNode): string[] => n.tiles ?? [...(!n.window && !n.key && !n.fx ? ['prim'] : []), ...(n.window ? ['window'] : []), ...(n.key ? ['key'] : [])];
export const ROW = 24, OPEN = 188;
/** What some numbers are about, in a word: a thing of the scene, a key, or a value of the game. */
const ABOUT: Record<string, [string, string]> = { motion: ['thing', 'Thing'], input: ['key', 'Key'], value: ['name', 'Value'] }, KEYED = INPUTS.length - 1;
export const linesOf = (n: ColourNode, x: Layer, l: ColourNode[] = x.nodes ?? []): Line[] => {
  const at = (d: Dial): Line => ({ dial: nodeDial(named(n.id, d.id)) }); if (n.num) { const about = ABOUT[n.num]; return [...numOf(n).dials.slice(0, 1).map(at), ...(about && (n.num !== 'input' || Math.round(nodeValue(n, 'u.input.what')) === KEYED) ? [{ shade: 'about', id: about[0], name: about[1], rows: 1 } as ShadeLine] : []), ...numOf(n).dials.slice(1).map(at)]; } if (n.kind === 'shade') return shadeLines(n, x); if (isGroup(n)) return groupLines(n, l);
  const e = effectOf(n.fx), used = (d: Dial) => { const id = named(n.id, d.id); return d.id in n.v || !!x.keys?.[id] || !!x.fns?.[id] || !!x.drives?.[id]; }, open = new Set(tilesOf(n));
  const main: Dial[] = n.kind === 'source' ? SOURCE_DIALS.filter((d) => (nodeValue(n, 's.hold') > 0.5 ? d.id !== 's.late' && d.id !== 's.speed' : d.id !== 's.at') || used(d)) : n.kind === 'masks' ? [] : [...(e?.dials ?? []), ...(OP_DIALS[n.how!] ?? []), ...(n.lut ? [LUTMIX] : []), MIX];
  const worked = (p: Part): boolean => (p.id === 'curves' ? !!Object.keys(n.curves ?? {}).length || !!Object.keys(n.shapes ?? {}).some((k) => k !== 'pen' && !k.startsWith('r:')) : p.id === 'key' ? !!n.key : p.id === 'window' ? !!n.window : every(p).some(used));
  const tile = (p: Part, deep: number): Line[] => { const on = open.has(p.id), use = worked(p); if ((e || (n.tool && !deep && n.tool !== p.id)) && !use && !on) return []; const l: Line[] = [{ tile: p, open: on, used: use, deep, rows: 1 }]; if (!on) return l; if (p.show) l.push({ extra: p.show[0], rows: p.show[1], part: p }); if ((p.id === 'key' && !n.key) || (p.id === 'window' && (!n.window || n.window === 'magic'))) return l; return [...l, ...p.dials.filter((d) => !p.few || used(d)).map(at), ...(p.parts ?? []).flatMap((q) => tile(q, deep + 1))]; };
  const own: Line[] = ([['blend', !n.kind || n.how === 'layers'], ['first', (n.kind === 'merge' || n.kind === 'masks') && (n.from?.length ?? 0) > 1], ['alphaOut', n.alpha], ['maskOut', n.mask || n.how === 'hold']] as const).flatMap(([extra, on]) => (on ? [{ extra, rows: 1 }] : []));
  return [...(n.kind === 'merge' || n.kind === 'masks' ? [{ extra: 'how' as const, rows: 1 }] : []), ...(n.kind === 'source' ? [{ extra: 'file' as const, rows: 1 }] : []), ...(e?.group === 'Keying' && e.names.includes('hue') ? [{ extra: 'key' as const, rows: 2 }] : []), ...(n.when ? [{ extra: 'rest' as const, rows: 1 }] : []), ...main.map(at), ...own, ...(n.kind ? [] : TILES.flatMap((p) => tile(p, 0)))];
};
/** The outside of a group: its outputs, its ready-made looks, its dials, settings from inside, its inputs, and the way in. */
const groupLines = (n: ColourNode, l: ColourNode[]): Line[] => {
  const { ins, outs } = doors(l, n.id), called = (x: ColourNode) => labelOf(x, l), sock = (d: Door): Line => { const { t, name, mask } = doorSays(l, d, called), same = (d.out ? outs : ins).filter((q) => doorSays(l, q, called).name === name).length > 1, id = d.out ? d.a! : portName(d.node, d.port, d.slot); return { shade: d.out ? 'out' : 'in', id, name: same ? `${name} of ${called(l.find((q) => q.id === d.node)!)}` : name, rows: 1, sock: { id, name, t, def: [], min: 0, max: 0 }, holds: [id], fed: !d.out && !!d.a, door: d, mask }; };
  return [...outs.map(sock), ...(n.face?.pick ? [{ shade: 'pick' as const, id: 'pick', name: 'Look', rows: 1 }] : []), ...(n.face?.knobs ?? []).map((k): Line => ({ dial: nodeDial(named(n.id, k.id)) })), ...(n.face?.rows ?? []).filter((id) => l.some((x) => x.id === partsOf(id)[0])).map((id): Line => ({ dial: nodeDial(id) })), ...ins.map(sock), ...(patternAt(l, n) ? [{ shade: 'table' as const, id: 'table', name: 'Pattern', rows: 1 }] : []), { shade: 'enter', id: 'enter', name: 'Open', rows: 1 }];
};
const shadeLines = (n: ColourNode, x: Layer): Line[] => {
  const sh = shaderOf(n.op), has = n as { op?: string; v: Record<string, number> }, o = optsOf(has), open = new Set(n.tiles ?? []), full = (d: Dial): Dial => nodeDial(named(n.id, d.id)), used = (d: Dial) => { const id = named(n.id, d.id); return d.id in n.v || !!x.keys?.[id] || !!x.fns?.[id] || !!x.drives?.[id]; }, more = Object.fromEntries(moreDials(sh).map((d) => [d.id.slice(dialId(sh.id, '').length), d]));
  const says = sh.says ?? [], own = (i: Sock): Line[] => { const dials = sockDials(sh.id, i), fed = !!wireOf(n, i.id), say = i.t === 't' && !fed ? says.find(([k]) => k === i.id) : undefined; if (!fed && dials.length === 1) return [{ dial: full(dials[0]), sock: i }]; if (fed || !dials.length) return [{ shade: 'in', id: i.id, name: i.name, rows: 1, sock: i, fed, holds: [i.id], dials, say: say && [say[0], say[2] ?? ''] }]; const on = open.has(i.id); return [{ shade: 'in', id: i.id, name: i.name, rows: 1, sock: i, holds: [i.id], dials, open: on }, ...(on ? dials.map((d) => ({ dial: full(d) })) : [])]; };
  const l: Line[] = [...outputsOf(has).map((i): Line => ({ shade: 'out', id: i.id, name: i.name, rows: 1, sock: i })), ...sh.opts.filter((c) => !c.when || c.when(o)).map((c): Line => ({ dial: full(optDial(sh.id, c)) }))], ins = ((all) => { const free = all.find((i) => i.many && !wireOf(n, i.id)); return all.filter((i) => !i.many || i === free || !!wireOf(n, i.id)); })(n.mesh ? [] : inputsOf(has)), done = new Set<string>();
  if (['fire', 'water', 'cloth', 'scene3d'].includes(sh.id)) l.push({ shade: 'bake', id: 'bake', name: 'Bake', rows: 1 });
  if (n.op === 'clothcut') l.push({ shade: 'paper', id: 'paper', name: 'Pattern', rows: 6 }); else if (isFitted(n) || isDrawn(n)) l.push({ shade: 'table', id: 'table', name: 'Pattern', rows: 1 });
  if (sh.show === 'code') l.push({ shade: 'code', id: 'code', name: says[0][1], rows: 6, say: [says[0][0], says[0][2] ?? ''] });
  if (sh.show === 'curve') l.push({ shade: 'curve', id: 'curve', name: 'Curve', rows: 8 });
  if (sh.show === 'ramp') { const count = Math.round(nodeValue(n, more.n.id)), i = Math.min(count - 1, Number([...open].find((k) => k.startsWith('stop:'))?.slice(5) ?? 0)), dye = ['r', 'g', 'b'].map((k) => more[k + i]), on = open.has('dye'); l.push({ shade: 'ramp', id: String(i), name: 'Stops', rows: 3, dials: Object.values(more) }, { dial: full(more[`p${i}`]) }, { shade: 'dye', id: 'dye', name: 'Colour', rows: 1, dials: dye, open: on }, ...(on ? dye.map((d) => ({ dial: full(d) })) : []), { dial: full(more[`a${i}`]) }); }
  if (sh.show === 'text') for (const [k, name, rest] of says) if (!sh.ins.some((i) => i.id === k && i.t === 't')) l.push({ shade: 'say', id: k, name, rows: 1, say: [k, rest ?? ''] });
  for (const i of ins) { if (!i.fold) { l.push(...own(i)); continue; } if (done.has(i.fold)) continue; done.add(i.fold); const id = `fold:${i.fold}`, mine = ins.filter((q) => q.fold === i.fold), on = open.has(id), dials = mine.flatMap((q) => sockDials(sh.id, q)); l.push({ shade: 'fold', id, name: i.fold, rows: 1, open: on, dials, holds: mine.map((q) => q.id), used: mine.some((q) => !!wireOf(n, q.id)) || dials.some(used) }); if (on) l.push(...mine.flatMap(own)); }
  return l.map((x) => (x.dial ? ({ ...x, dial: { ...x.dial, name: wordOfDial(x.dial.id, x.dial.name) } } as Line) : 'shade' in x && x.shade !== 'out' ? { ...x, name: wordFor(sh.id, x.id, x.name) } : x));
};
/** How far down the socket of a shader node is. */
export const sockTop = (l: Line[], id: string, out = false) => { let y = 0; for (const x of l) { if (isShade(x) ? (out ? x.shade === 'out' && x.id === id : (x.shade === 'in' && x.id === id) || (x.shade === 'fold' && !x.open && x.holds!.includes(id))) : !out && !!x.dial && 'sock' in x && x.sock?.id === id) return y + ROW / 2; y += (x.dial ? 1 : x.rows) * ROW; } return -1; };
export const highOf = (l: Line[]) => l.reduce((a, x) => a + (x.dial ? 1 : x.rows) * ROW, 0) + (l.length ? 8 : 0);

/** One setting on a node. Drag across it to change it, press it to type, and wire a number into the socket on its left. */
export const Row: React.FC<{ s: Studio; sel: NonNullable<Selection>; dial: Dial; zoom: () => number; lit: boolean; /** Another socket than the one for numbers, as long as no number is wired in. */ port?: React.ReactNode; onPort: (e: React.PointerEvent) => void; /** Moves the graph when a finger goes up or down instead of along. */ pan?: (dy: number) => void; pos?: () => [number, number] }> = ({ s, sel, dial: d, zoom, lit, port, onPort, pan, pos }) => {
  const its = inside(s.project, sel), item = its?.item, from = feedOf(item, d.id), v = useValue(s, sel, d.id, !from), points = item?.keys?.[d.id], fns = item?.fns?.[d.id] ?? [], box = useRef<HTMLInputElement>(null), [typed, setTyped] = useState<string>();
  const here = useSyncExternalStore(s.engine.clock.sub, () => !!its && !!keyNear(points, its.of(s.engine.clock.t))); if (!its) return null;
  const wide = d.max - d.min > 500 && !d.unit, turn = (x: number, tag = d.id) => s.turn(sel, { [d.id]: clamp(x, d.min, d.max) }, tag), k = its.of(s.engine.clock.t), say = (x: number) => said(d, x), text = say(v), p = clamp((v - d.min) / (d.max - d.min), 0, 1);
  const dot = dotOf(points, k, v, 'smooth', (keys, last) => s.setKeys(sel, d.id, keys, last), (x) => { s.engine.pause(); s.engine.seek(its.at(x)); }), acts = (): Acts => [...driveActs(s, sel, d, pos?.()), null, ...pointActs({ dot, fns, at: its.of(its.from), setFns: (l) => s.setFns(sel, d.id, l), clear: () => s.setKeys(sel, d.id, undefined, v), graph: () => { s.select(sel); s.graph(d.id); } })];
  const type = () => { setTyped((v * (d.scale ?? 1)).toFixed(d.digits ?? 0)); requestAnimationFrame(() => box.current?.select()); }, done = () => { const x = parseFloat((typed ?? '').replace(',', '.')); if (Number.isFinite(x)) turn(x / (d.scale ?? 1), `t${Date.now()}`); setTyped(undefined); };
  const down = (e: React.PointerEvent<HTMLElement>) => {
    e.stopPropagation(); const fixed = !!from || !!d.names, finger = e.pointerType === 'touch'; if (e.button || typed !== undefined || (fixed && !finger)) return; const el = e.currentTarget, id = e.pointerId, x0 = e.clientX, y0 = e.clientY, v0 = v, tag = `row${Date.now()}`; let far = false, y = 0, rolls = false; el.setPointerCapture(id);
    const move = (ev: PointerEvent) => { if (ev.pointerId !== id) return; const dx = ev.clientX - x0, dy = ev.clientY - y0; if (rolls) { pan?.(ev.clientY - y); y = ev.clientY; return; } if (finger && pan && !far && Math.abs(dy) > 6 && Math.abs(dy) > Math.abs(dx)) { rolls = true; y = ev.clientY; return; } if (fixed) return; if (!far && Math.abs(dx) < 4) return; far = true; const by = (dx / zoom()) * (d.id.endsWith(':s.at') ? 0.05 : wide ? Math.max(0.1, Math.abs(v0) / 100) : (d.max - d.min) / (OPEN - 20)) * (ev.shiftKey ? 0.1 : 1), st = d.step ?? 0.01; turn(Math.round((v0 + by) / st) * st, tag); }, up = (ev: PointerEvent) => { if (ev.pointerId !== id) return; el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); if (!far && !rolls && !fixed && ev.type === 'pointerup') type(); };
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  };
  return <div className={cx('nr', from && 'is-fed', lit && 'is-goal')} data-dial={d.id} {...dialMenu({ name: d.name, value: v, min: d.min, max: d.max, say, def: d.reset, set: (x) => turn(x), type: from || d.names ? undefined : type }, acts)}>
    {(!from && port) || <i className={cx('ng-port is-num', from && 'has')} title={from ? `Driven by ${nameOf(from, (item as Layer).nums!)}` : 'Number in'} onPointerDown={onPort} />}
    <div className="nr-bar" role={d.names || typed !== undefined ? undefined : 'slider'} aria-label={d.name} aria-valuemin={d.min} aria-valuemax={d.max} aria-valuenow={v} aria-valuetext={text} tabIndex={from || d.names || typed !== undefined ? undefined : 0} onPointerDown={down} onKeyDown={(e) => { if (typed !== undefined) return; const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); if (!from) turn(v + by * (d.step ?? 0.01) * (e.shiftKey ? 10 : 1)); } else if (e.key === 'Enter' && !from) { e.preventDefault(); e.stopPropagation(); type(); } }}>
      {!wide && !d.names && <s style={{ width: `${p * 100}%` }} />}<span>{d.name}</span>{fns.some((f) => !f.off) && <IconMathFunction size={11} stroke={2.6} />}
      {typed !== undefined ? <input ref={box} autoFocus aria-label={d.name} value={typed} onChange={(e) => setTyped(e.target.value)} onPointerDown={(e) => e.stopPropagation()} onBlur={done} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setTyped(undefined); }} />
        : d.names ? (from ? <b>{d.names[Math.round(v - d.min)]}</b> : <Select label={d.name} value={Math.round(v)} items={d.names.map((x, i) => [d.min + i, x] as const)} onChange={turn} />) : <b>{text}</b>}</div>
    <button type="button" className={cx('nr-key', !!points?.length && 'has', here && 'is-here')} disabled={!!from} aria-label={`${d.name}: ${here ? 'remove this point' : 'add a point here'}`} aria-pressed={here} onPointerDown={(e) => e.stopPropagation()} onClick={dot.toggle}><i /></button>
  </div>;
};
/** The number a node gives right now. */
export const Gives: React.FC<{ s: Studio; sel: NonNullable<Selection>; read: (t: number) => number }> = ({ s, sel, read }) => { const its = inside(s.project, sel), v = useSyncExternalStore(s.engine.clock.sub, () => (its ? Math.round(read(its.of(s.engine.clock.t)) * 100) / 100 : 0)); return <em className="nr-gives">{v}</em>; };
