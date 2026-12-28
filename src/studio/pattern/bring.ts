import { toast } from '../../ui';
import { mirroredSubs } from '../twins';
import { rebox } from '../commands';
import { newPattern } from '../boards';
import { make, uid, type Node, type PathNode } from '../model';
import { edit, set, setPage } from '../store';
import { readDxf, type Cuts } from './dxf';
import { patternNow } from './seams';

/* A pattern from a file of another program, laid out on the canvas as pieces to go on with. */

/** The pieces as layers. They lie as they did in the file, or in rows where that would put one on another. */
export function laidOut(c: Cuts): Node[] {
  const l = c.pieces.map((p) => { const subs = p.subs.map((s, k) => ({ ...s, pts: s.pts.map((q, i) => (!k && p.fold?.includes(i) ? { ...q, id: uid('p') } : q)) })), n = { ...rebox(make.path({ x: 0, y: 0, w: 1, h: 1 }, [], { name: p.name, fill: '#8a929980', stroke: null }) as PathNode, subs), ...(p.fold && { cloth: { fold: [subs[0].pts[p.fold[0]].id!, subs[0].pts[p.fold[1]].id!] as [string, string] } }) } as PathNode; return { p, n }; });
  /** The room a piece takes, with its other half behind the fold or its second one beside it. */
  const room = ({ p, n }: (typeof l)[number]) => { if (!p.fold) return { x: n.x, y: n.y, w: n.w + (p.twice ? n.w + 40 : 0), h: n.h }; const [a, b] = p.fold.map((i) => p.subs[0].pts[i]), up = Math.abs(a.y - b.y) > Math.abs(a.x - b.x), at = up ? (a.x + b.x) / 2 : (a.y + b.y) / 2; return up ? { x: Math.min(n.x, 2 * at - n.x - n.w), y: n.y, w: Math.max(n.x + n.w - at, at - n.x) * 2, h: n.h } : { x: n.x, y: Math.min(n.y, 2 * at - n.y - n.h), w: n.w, h: Math.max(n.y + n.h - at, at - n.y) * 2 }; };
  const rooms = l.map(room), over = rooms.some((a, i) => rooms.some((b, j) => j > i && Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 10 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 10)), wide = Math.max(...rooms.map((r) => r.w), Math.sqrt(rooms.reduce((s, r) => s + (r.w + 60) * (r.h + 60), 0) * 1.6)); let x = 0, y = 0, deep = 0;
  return l.flatMap(({ p, n }, i) => { const r = rooms[i]; let q = n; if (over) { if (x && x + r.w > wide) { x = 0; y += deep + 60; deep = 0; } q = { ...n, x: n.x + x - r.x, y: n.y + y - r.y }; x += r.w + 60; deep = Math.max(deep, r.h); } if (!p.twice) return [q]; const id = uid(), left = /\b(left|right)\b/i.test(p.name) ? p.name : `Left ${p.name[0].toLowerCase()}${p.name.slice(1)}`; return [{ ...q, name: left, twin: id }, { ...q, id, twin: q.id, name: left.replace(/left/i, (w) => (w[0] === 'L' ? 'Right' : 'right')), x: q.x + q.w + 40, subs: mirroredSubs(q.subs, q.w) }]; });
}
/** Puts the pattern of a file onto the pattern in view, or onto a new one. */
export async function bringDxf(f: File, done?: () => void) {
  try {
    if (f.size > 40e6) throw new Error('This file is too large for a pattern.'); const b = await f.arrayBuffer(); let text = new TextDecoder('utf-8').decode(b); if (text.includes('\ufffd')) text = new TextDecoder('windows-1252').decode(b); const c = readDxf(text), nodes = laidOut(c); let page = patternNow(); if (!page || page.nodes.length) { newPattern(); page = patternNow(); } if (!page) return;
    edit((d) => setPage(d, page.id, (p) => ({ ...p, nodes: [...p.nodes, ...nodes] }))); set({ sel: [], tool: 'sew' }); done?.();
    const n = c.pieces.length, marks = c.pieces.reduce((s, p) => s + p.notches + p.inner, 0); toast(`${n} ${n > 1 ? 'pieces' : 'piece'} from ${f.name}${c.sizes.length > 1 ? `, size ${c.size}` : ''}. The file doesn’t say what is sewn to what, so tap the edges that belong together.${marks ? ' Notches and inner lines aren’t taken over yet.' : ''}`, 'ok', 9000);
  } catch (e) { toast(e instanceof Error ? e.message : 'This file could not be read.'); }
}
/** Asks for the file. */
export function askDxf(done?: () => void) { const i = document.createElement('input'); i.type = 'file'; i.accept = '.dxf'; i.dataset.for = 'pattern'; i.onchange = () => { const f = i.files?.[0]; if (f) void bringDxf(f, done); i.remove(); }; i.hidden = true; document.body.append(i); i.click(); }
