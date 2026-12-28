import { above } from '../group';
import type { ColourNode } from '../nodes';
import { bare } from '../shade';
import { opt } from '../fire/nodes';
import { isDrawn, isFitted } from './nodes';

/** The garments of a graph that have a pattern. */
export const garments = (l: ColourNode[]) => l.filter((n) => n.op === 'clothpiece' && !n.off && isFitted(n));
/** What it is called, unless it was given a name. */
export const garmentName = (n: ColourNode) => n.name || (opt(n, 'kind') === 12 ? 'Jacket' : 'Trousers');
/** The Pattern node of a garment, when it was changed. */
export const paperOf = (l: ColourNode[], n: ColourNode) => { const id = n.ins?.cut; return id ? l.find((x) => x.id === bare(id) && x.op === 'clothcut') : undefined; };
/** The garment that a node is, changes, or holds. */
export const garmentOf = (l: ColourNode[], n: ColourNode) => (isFitted(n) ? n : n.op === 'clothcut' ? l.find((q) => q.ins?.cut && bare(q.ins.cut) === n.id) : n.kind === 'group' ? l.find((q) => isFitted(q) && above(l, q.id).includes(n.id)) : undefined);
/** The piece that is sewn from a drawn pattern, when a node is one, holds one, or is its pattern. A Pattern node on its own counts too. */
export const drawnOf = (l: ColourNode[], n: ColourNode) => (isDrawn(n) || (n.op === 'clothcut' && !garmentOf(l, n)) ? n : n.kind === 'group' ? l.find((q) => isDrawn(q) && above(l, q.id).includes(n.id)) : undefined);
