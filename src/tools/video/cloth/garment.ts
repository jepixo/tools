import { above } from '../group';
import type { ColourNode } from '../nodes';
import { isDrawn, isFitted } from './nodes';

/** The piece that is sewn from a pattern, when a node is one or holds one, and a Pattern node itself. */
export const patternAt = (l: ColourNode[], n: ColourNode) => (isDrawn(n) || isFitted(n) || n.op === 'clothcut' ? n : n.kind === 'group' ? l.find((q) => (isDrawn(q) || isFitted(q)) && above(l, q.id).includes(n.id)) : undefined);
