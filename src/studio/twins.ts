import { find, mapNodes, named, spin, walk, type Doc, type Node, type Page, type PathNode, type Pt, type Sub } from './model';

/* Two layers with the same form, one the mirror of the other. Whatever is changed on one of them is changed on both. Where each lies and how it is turned stays its own. */

/** The name of a point on the other side of the mirror. */
export const across = (id: string) => (id.endsWith('~') ? id.slice(0, -1) : `${id}~`);
const crossed = (p: Pt) => (p.id ? { id: across(p.id) } : named(p));
/** Lines seen in the mirror, in a box that is `w` wide. */
export const mirroredSubs = (l: Sub[], w: number): Sub[] => l.map((s) => ({ ...s, pts: s.pts.map((p) => ({ x: w - p.x, y: p.y, ...(p.ix !== undefined && { ix: w - p.ix, iy: p.iy }), ...(p.ox !== undefined && { ox: w - p.ox, oy: p.oy }), ...crossed(p) })) }));
/** The other one of two, if they still belong together. */
export const twinOf = (nodes: Node[], n: Node): PathNode | undefined => { const t = n.type === 'path' && n.twin ? find(nodes, n.twin) : undefined; return t?.type === 'path' && t.twin === n.id ? t : undefined; };
/** What was done to one of two is done to the other. */
export function twinned(d: Doc, was: Doc): Doc {
  if (d.pages === was.pages) return d; let any = false;
  const pages = d.pages.map((p): Page => {
    const before = was.pages.find((q) => q.id === p.id); if (!before || before.nodes === p.nodes) return p; const to = new Map<string, PathNode>(), done = new Set<string>();
    walk(p.nodes, (n) => { if (n.type !== 'path' || !n.twin || done.has(n.id)) return; const t = twinOf(p.nodes, n), n0 = find(before.nodes, n.id), t0 = t && find(before.nodes, t.id); if (!t || n0?.type !== 'path' || t0?.type !== 'path') return; done.add(n.id).add(t.id); const a = n.subs !== n0.subs, b = t.subs !== t0.subs; if (a === b && !a) return;
      const [from, from0, on] = a ? [n, n0, t] : [t, t0, n];
      // An outline that grew to the left grows to the right in the mirror. When both were changed at once, each is already where it belongs.
      const mid = (q: Node) => [q.x + q.w / 2, q.y + q.h / 2], [ax, ay] = mid(from), [bx, by] = mid(from0), [dx, dy] = a && b ? [0, 0] : spin(ax - bx, ay - by, 0, 0, -from.rot), [mx, my] = spin(-dx, dy, 0, 0, on.rot), [cx, cy] = mid(on);
      to.set(on.id, { ...on, subs: mirroredSubs(from.subs, from.w), w: from.w, h: from.h, x: cx + mx - from.w / 2, y: cy + my - from.h / 2 }); });
    if (!to.size) return p; any = true; return { ...p, nodes: mapNodes(p.nodes, (n) => to.get(n.id) ?? n) };
  });
  return any ? { ...d, pages } : d;
}
