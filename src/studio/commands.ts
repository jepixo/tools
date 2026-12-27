import { T } from './strings';
import type { Geom } from 'polygon-clipping';
import { addCanvas } from './assets';
import { bez, boxOf, find, make, mapNodes, moveBy, outline, pathFrom, reId, rotateBy, spin, uid, unionBox, walk, type Node, type Page, type PathNode, type Sub } from './model';
import { paintedBox, rasterNodes } from './render';
import { add, curPage, edit, get, patch, selected, set, setNodes } from './store';

let clip: Node[] = [];
export const CLIP = 'application/x-jpxo-layers';
export const hasClip = () => clip.length > 0;
export const copy = () => { const s = selected(); if (s.length) clip = s; return s; };
export function paste(nodes = clip, at?: { x: number; y: number }) { if (!nodes.length) return; const b = unionBox(nodes); const dx = at ? at.x - b.x - b.w / 2 : 12, dy = at ? at.y - b.y - b.h / 2 : 12; const out = nodes.map((n) => ({ ...moveBy(reId(n), dx, dy), locked: undefined }) as Node); if (!at && nodes === clip) clip = out; add(out); }
export const duplicate = () => { const s = selected(); if (s.length) add(s.map((n) => ({ ...moveBy(reId(n), 12, 12), locked: undefined }) as Node)); };
export const selectAll = () => set({ sel: curPage().nodes.filter((n) => !n.locked && !n.hidden).map((n) => n.id) });
export function group() { const s = get().sel; if (!s.length) return; const ids = new Set(s), p = curPage(); const picked: Node[] = []; walk(p.nodes, (n, par) => { if (ids.has(n.id) && !(par && ids.has(par.id))) picked.push(n); }); const g = make.group(picked); const top = p.nodes.findIndex((n) => n.id === picked[picked.length - 1].id); edit((d) => setNodes(d, p.id, (ns) => { const below = top < 0 ? ns.length : ns.slice(0, top + 1).filter((n) => !ids.has(n.id)).length; const rest = mapNodes(ns, (n) => (ids.has(n.id) ? null : n)); return [...rest.slice(0, below), g, ...rest.slice(below)]; }), '', { sel: [g.id] }); }
export function ungroup() { const s = selected().filter((n) => n.type === 'group'); if (!s.length) return; const ids = new Set(s.map((n) => n.id)); const open = (ns: Node[]): Node[] => ns.flatMap((n) => (n.type !== 'group' ? [n] : ids.has(n.id) ? n.kids.map((k) => ({ ...k, opacity: k.opacity * n.opacity })) : [{ ...n, kids: open(n.kids) }])); edit((d) => setNodes(d, get().page, open), '', { sel: s.flatMap((n) => (n.type === 'group' ? n.kids.map((k) => k.id) : [])) }); }
export function order(how: 'front' | 'forward' | 'backward' | 'back') {
  const ids = new Set(get().sel); const go = (ns: Node[]): Node[] => { const hit = ns.filter((n) => ids.has(n.id)); if (!hit.length) return ns.map((n) => (n.type === 'group' ? { ...n, kids: go(n.kids) } : n)); const rest = ns.filter((n) => !ids.has(n.id)); if (how === 'front') return [...rest, ...hit]; if (how === 'back') return [...hit, ...rest]; const o = [...ns]; if (how === 'forward') { for (let i = o.length - 2; i >= 0; i--) if (ids.has(o[i].id) && !ids.has(o[i + 1].id)) [o[i], o[i + 1]] = [o[i + 1], o[i]]; } else for (let i = 1; i < o.length; i++) if (ids.has(o[i].id) && !ids.has(o[i - 1].id)) [o[i], o[i - 1]] = [o[i - 1], o[i]]; return o; };
  edit((d) => setNodes(d, get().page, go));
}
export type Align = 'l' | 'c' | 'r' | 't' | 'm' | 'b';
/** One layer aligns to the page; several align to each other. */
export function align(how: Align) { const s = selected(), p = curPage(); if (!s.length) return; const b = s.length > 1 ? unionBox(s) : { x: 0, y: 0, w: p.w, h: p.h }; patch(get().sel, (n) => { const r = boxOf(n); const dx = how === 'l' ? b.x - r.x : how === 'c' ? b.x + (b.w - r.w) / 2 - r.x : how === 'r' ? b.x + b.w - r.w - r.x : 0, dy = how === 't' ? b.y - r.y : how === 'm' ? b.y + (b.h - r.h) / 2 - r.y : how === 'b' ? b.y + b.h - r.h - r.y : 0; return moveBy(n, dx, dy); }); }
export function spread(axis: 'x' | 'y') { const s = selected(); if (s.length < 3) return; const k = axis === 'x' ? 'w' : 'h'; const o = s.map((n) => ({ id: n.id, b: boxOf(n) })).sort((a, b) => a.b[axis] - b.b[axis]); const span = o[o.length - 1].b[axis] + o[o.length - 1].b[k] - o[0].b[axis], gap = (span - o.reduce((t, q) => t + q.b[k], 0)) / (o.length - 1); let at = o[0].b[axis]; const to = new Map(o.map((q) => { const d = at - q.b[axis]; at += q.b[k] + gap; return [q.id, d]; })); patch(get().sel, (n) => moveBy(n, axis === 'x' ? to.get(n.id)! : 0, axis === 'y' ? to.get(n.id)! : 0)); }
export const toggle = (k: 'locked' | 'hidden') => { const s = selected(); const v = !s.every((n) => n[k]); patch(get().sel, { [k]: v || undefined } as Partial<Node>); };
export const rotateSel = (deg: number) => { const b = unionBox(selected()); patch(get().sel, (n) => rotateBy(n, deg, b.x + b.w / 2, b.y + b.h / 2)); };

/* ---------- paths ---------- */
/** Refit the box after its points changed, keeping rotated paths where they are. */
export function rebox(n: PathNode, subs: Sub[]): PathNode { const t = pathFrom(subs); const [cx, cy] = spin(n.x + t.x + t.w / 2, n.y + t.y + t.h / 2, n.x + n.w / 2, n.y + n.h / 2, n.rot); return { ...n, subs: t.subs, w: t.w, h: t.h, x: cx - t.w / 2, y: cy - t.h / 2 }; }
export const canPath = (n: Node) => ['rect', 'ellipse', 'polygon', 'star', 'path'].includes(n.type);
export function toPath(n: Node): PathNode { if (n.type === 'path') return n; const { x, y, w, h, id, name, rot, opacity, blend, fill, grad, stroke, strokeW, dash, shadow, adjust, locked, hidden, nodes, comp, nums, drives, keys, fns, rest, span, mask, clip, styles, cut, fade, edge, ink } = n; return { type: 'path', subs: outline(n), x, y, w, h, id, name, rot, opacity, blend, fill, grad, stroke, strokeW, dash, shadow, adjust, locked, hidden, nodes, comp, nums, drives, keys, fns, rest, span, mask, clip, styles, cut, fade, edge, ink }; }
export function editPoints() { const n = selected()[0]; if (!n || !canPath(n)) return; if (n.type !== 'path') patch([n.id], toPath); set({ tool: 'nodes', sel: [n.id] }); }
export type Mix = 'union' | 'intersection' | 'xor' | 'difference';
/** One shape out of several, the lowest first, or null if nothing of them is left. */
export async function combined(s: Node[], how: Mix): Promise<PathNode | null> {
  if (s.length < 2) return null; const pc = (await import('polygon-clipping')).default;
  const geom = (n: Node): Geom => { const rings = outline(n).map((q) => { const o: [number, number][] = []; q.pts.forEach((p, i) => { const r = q.pts[(i + 1) % q.pts.length]; const curved = p.ox !== undefined || r.ix !== undefined; for (let t = 0; t < (curved ? 24 : 1); t++) { const [x, y] = curved ? bez(p, r, t / 24) : [p.x, p.y]; o.push(spin(n.x + x, n.y + y, n.x + n.w / 2, n.y + n.h / 2, n.rot)); } }); o.push(o[0]); return o; }).filter((r) => r.length > 3); return rings.length === 1 ? [rings[0]] : n.type === 'path' && n.evenodd ? pc.xor([rings[0]], ...rings.slice(1).map((r) => [r])) : pc.union([rings[0]], ...rings.slice(1).map((r) => [r])); };
  const g = s.map(geom), out = pc[how](g[0], ...g.slice(1)); const top = s[s.length - 1], base = how === 'difference' ? s[0] : top; if (!out.length) return null;
  return pathFrom(out.flatMap((poly) => poly.map((r): Sub => ({ closed: true, pts: r.slice(0, -1).map(([x, y]) => ({ x, y })) }))), { fill: base.fill, grad: base.grad, stroke: base.stroke, strokeW: base.strokeW, opacity: base.opacity, blend: base.blend, evenodd: true, name: base.name });
}
export async function combine(how: Mix): Promise<boolean> {
  const s = curPage().nodes.filter((n) => get().sel.includes(n.id) && canPath(n)), p = await combined(s, how); if (!p) return false; const top = s[s.length - 1], ids = new Set(s.map((n) => n.id));
  edit((d) => setNodes(d, get().page, (ns) => ns.flatMap((n) => (n.id === top.id ? [p] : ids.has(n.id) ? [] : [n]))), '', { sel: [p.id] }); return true;
}
export function rasterise() { const s = selected(), st = get(); if (!s.length) return; const u = unionBox(s), big = paintedBox(s, st.doc.fields); const k = Math.min(3, 4000 / Math.max(unionBox(s).w, unionBox(s).h)); const r = rasterNodes(s, st.doc.fields, k, 2 + Math.max(u.x - big.x, u.y - big.y, big.x + big.w - u.x - u.w, big.y + big.h - u.y - u.h, 0)); const ids = new Set(st.sel); const n = make.image({ x: r.x, y: r.y, w: r.w, h: r.h }, addCanvas(r.canvas, s[0].name).id, { name: s[0].name }); let placed = false; edit((d) => setNodes(d, st.page, (ns) => mapNodes(ns, (q) => { if (!ids.has(q.id)) return q; if (placed) return null; placed = true; return n; })), '', { sel: [n.id] }); }

/* ---------- tree moves ---------- */
export function moveNodes(ids: string[], parent: string | null, index: number) {
  const p = curPage(); const mv: Node[] = []; walk(p.nodes, (n) => { if (ids.includes(n.id)) mv.push(n); }); if (!mv.length || (parent && mv.some((n) => n.id === parent || (n.type === 'group' && find(n.kids, parent))))) return; const S = new Set(ids);
  const put = (ns: Node[]) => { const k = ns.slice(0, index).filter((n) => !S.has(n.id)).length; const r = ns.filter((n) => !S.has(n.id)); return [...r.slice(0, k), ...mv, ...r.slice(k)]; };
  const go = (ns: Node[], id: string | null): Node[] => { const base = id === parent ? put(ns) : ns.filter((n) => !S.has(n.id)); return base.flatMap((n) => { if (n.type !== 'group' || S.has(n.id)) return [n]; const kids = go(n.kids, n.id); return kids.length ? [{ ...n, kids, ...unionBox(kids) }] : []; }); };
  edit((d) => setNodes(d, p.id, (ns) => go(ns, null)));
}
/* ---------- pages ---------- */
export function addPage(copyOf?: Page) { const c = curPage(); const p = copyOf ? { ...copyOf, id: uid('p'), nodes: copyOf.nodes.map(reId) } : make.page(c.w, c.h, `${T.page} ${get().doc.pages.length + 1}`, { bg: c.bg, margin: c.margin }); edit((d) => { const i = d.pages.findIndex((q) => q.id === c.id); return { ...d, pages: [...d.pages.slice(0, i + 1), p, ...d.pages.slice(i + 1)] }; }, '', { page: p.id, sel: [] }); }
export function removePage(id: string) { const { doc, page } = get(); if (doc.pages.length < 2) return; const i = doc.pages.findIndex((p) => p.id === id); const pages = doc.pages.filter((p) => p.id !== id); edit((d) => ({ ...d, pages }), '', { sel: [], page: page === id ? pages[Math.min(i, pages.length - 1)].id : page }); }
export function movePage(id: string, to: number) { edit((d) => { const i = d.pages.findIndex((p) => p.id === id); if (i < 0 || to === i || to === i + 1) return d; const pages = [...d.pages], [p] = pages.splice(i, 1); pages.splice(to > i ? to - 1 : to, 0, p); return { ...d, pages }; }); }
export function rotatePage(id: string) { edit((d) => ({ ...d, pages: d.pages.map((p) => { if (p.id !== id) return p; const turn = (n: Node): Node => { const c = n.type === 'group' ? unionBox(n.kids) : n; const r = rotateBy(n, 90, c.x + c.w / 2, c.y + c.h / 2); const cx = c.x + c.w / 2, cy = c.y + c.h / 2; const m = moveBy(r, p.h - cy - cx, cx - cy); return n.type === 'field' ? { ...m, x: p.h - cy - n.h / 2, y: cx - n.w / 2, w: n.h, h: n.w, rot: 0 } as Node : m; }; return { ...p, w: p.h, h: p.w, src: p.src && { ...p.src, rot: (p.src.rot + 90) % 360 }, nodes: p.nodes.map(turn) }; }) })); }
