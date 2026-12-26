/** Texts of a video that wear the looks and movements of the image studio. They are drawn by the same code, so they look the same in both. */
import { drawNodeAt } from '../../studio/at';
import type { TextLook } from '../../studio/looks';
import { wearLook } from '../../studio/looks';
import { make, styleReach, type Field, type Show, type TextNode } from '../../studio/model';
import { actOf, playOf } from '../../studio/show';
import { wordsReady } from '../../studio/fonts';
import { formed, show } from '../../studio/sheet/formula';
import type { TextItem } from './model';

/** What a text says once its formulas are worked out. */
export const said = (t: string) => (formed(t) ? show(t, NOTHING) : t); const NOTHING: Field[] = [];
/** The text with its words worked out. The same one comes back when it holds no formula. */
export const told = (x: TextItem): TextItem => (formed(x.text) ? { ...x, text: said(x.text) } : x);
const LINE = 1.25, weightOf = (x: TextItem) => x.weight ?? (x.font === 'Lexend' ? 700 : 400);
/** Whether a text needs more than plain letters. Those without stay as they always were. */
export const isRich = (x: TextItem) => x.weight !== undefined || !!(x.italic || x.grad || x.letter || x.styles || x.shadow || x.show) || x.line !== undefined;
/** The look of a text, with its background and outline as parts of it. Sizes count in letter heights. */
const lookOf = (x: TextItem): TextLook => ({ id: '', name: '', set: '', font: x.font, weight: weightOf(x), italic: x.italic, fill: x.color, grad: x.grad, letter: x.letter, line: x.line ?? LINE, shadow: x.shadow, styles: { ...(x.box && { plate: { color: x.box, x: 0.42, y: 0.18, round: 0.32 } }), ...(x.outline && { outline: { color: x.outline, size: 0.08 } }), ...x.styles } });
const nodes = new Map<string, { key: string; node: TextNode }>();
/** The text as a layer of the image studio, for a frame whose shorter side is 720. The same one comes back while nothing changes. */
export function nodeOf(x: TextItem): TextNode {
  const key = JSON.stringify([x.text, x.font, x.size, x.color, x.box, x.outline, x.align, x.weight, x.italic, x.grad, x.letter, x.line, x.styles, x.shadow, x.show, document.fonts.status, fresh]), old = nodes.get(x.id); if (old?.key === key) return old.node;
  const n = { ...wearLook({ ...make.text({ x: 0, y: 0, w: 10, h: x.size }, x.text, { size: x.size, align: x.align }), id: x.id }, lookOf(x)), show: x.show } as TextNode, node = { ...n, x: -n.w / 2, y: -n.h / 2 };
  nodes.delete(x.id); nodes.set(x.id, { key, node }); if (nodes.size > 200) nodes.delete(nodes.keys().next().value!); return node;
}
const marks = new WeakMap<TextNode, number>(); let count = 0; /** A number for each state of a text. */ export const made = (n: TextNode) => { let m = marks.get(n); if (!m) marks.set(n, (m = ++count)); return m; };
let fresh = 0; /** New letters arrived: every text is measured again. */ export const remeasure = () => { fresh++; };
/** The space around the letters that its look and its movements can reach, in letter heights. */
export const roomOf = (x: TextItem, n: TextNode) => (styleReach(n.styles) + (n.shadow ? Math.max(Math.abs(n.shadow.x), Math.abs(n.shadow.y)) + n.shadow.blur : 0)) / n.size + (x.show ? 1.5 : 0);
const NONE: [] = [], calm = () => {};
/** Writes a text around the middle of the canvas as it stands. `k` is how many pixels one unit has. */
export function writeRich(g: CanvasRenderingContext2D, x: TextItem, t: number, k: number, q = 1) { g.save(); g.scale(k, k); drawNodeAt(g, nodeOf(x), { fields: NONE, scale: k * q, ready: calm }, t, x.duration); g.restore(); }

/** Every way a text can be told to move, those from before included. */
const play = (id: string, long: number) => { const a = actOf(id, 'in'); return a && { ...playOf(a), long }; };
const OLD: Record<TextItem['motion'], () => Show | undefined> = { none: () => undefined, fade: () => ({ in: play('fade', 0.45), out: play('fade', 0.3) }), pop: () => ({ in: play('pop', 0.45) }), rise: () => ({ in: play('rise', 0.45), out: play('fade', 0.3) }), type: () => ({ in: play('type', 1.2) }) };
export const showOf = (x: TextItem): Show | undefined => x.show ?? OLD[x.motion]?.();
/** Plain dark letters suit a white page. Over a film they would be lost, so they turn white there. */
const bare = (l: TextLook) => !l.grad && !l.styles && [1, 3, 5].every((i) => parseInt(l.fill.slice(i, i + 2), 16) < 128);
/** What a look changes on a text. Its words, size and place stay. */
export const worn = (l: TextLook): Partial<TextItem> => ({ font: l.font, weight: l.weight, italic: l.italic, color: bare(l) ? '#ffffff' : l.fill, grad: l.grad, letter: l.letter, line: l.line ?? 1.15, styles: l.styles, shadow: l.shadow, box: '', outline: '' });
/** Waits until every text can be drawn in its own letters. */
export const lettered = (texts: TextItem[], ms?: number) => wordsReady(texts.map((x) => ({ font: x.font, weight: weightOf(x), italic: !!x.italic, text: x.text })), ms).then(remeasure);
