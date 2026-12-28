import { addCanvas, assets } from '../assets';
import { fancy } from '../fx';
import { styleReach, make, type Field, type Node, type Page } from '../model';
import { reach } from '../line';
import { odd, plainFade } from '../mix';
import { rasterNodes, rasterPage } from '../render';

const deep = (l: Node[], f: (n: Node) => boolean): boolean => l.some((n) => !n.hidden && (f(n) || (n.type === 'group' && deep(n.kids, f))));
const special = (n: Node) => fancy(n) || (n.type === 'text' && !!n.along);
export const needsBake = (p: Page) => deep(p.nodes, (n) => n.type === 'adjust' || !!n.clip || odd(n) || special(n));
/** Turns what SVG, PDF and PSD have no words for into pictures. `light` only does so for adjustment layers. Call `done` once the file is written. */
export async function bake(p: Page, fields: Field[], scale: number, light = false, /** Told which layer became which picture. */ tell?: (id: string, was: Node) => void): Promise<{ page: Page; done: () => void }> {
  const made: string[] = [], done = () => made.forEach((id) => assets.delete(id));
  const shot = (ns: Node[], keep: Partial<Node>, pad: number): Node => { const r = rasterNodes(ns, fields, scale, pad), a = addCanvas(r.canvas, ns[0].name); made.push(a.id); const n = make.image({ x: r.x, y: r.y, w: r.w, h: r.h }, a.id, { ...(keep as object), name: ns[0].name }); tell?.(n.id, ns[0]); return n; };
  const extra = (n: Node) => Math.max(n.strokeW * 2, reach(n)) + (n.shadow ? n.shadow.blur * 2 + Math.max(Math.abs(n.shadow.x), Math.abs(n.shadow.y)) : 0) + styleReach(n.styles) + (n.type === 'image' ? 2 : 0.15 * Math.max(n.w, n.h));
  const list = (l: Node[]): Node[] => {
    const out: Node[] = []; for (let i = 0; i < l.length; i++) {
      const n = l[i]; let j = i + 1; while (l[j]?.clip) j++; const on = l.slice(i + 1, j).filter((k) => !k.hidden); i = j - 1; if (n.hidden) continue; const flat = { ...n, opacity: 1, blend: 'normal' } as Node, keep = { opacity: n.opacity, blend: n.blend };
      if (on.length) out.push(shot([flat, ...on], keep, extra(n))); else if (special(n)) out.push(shot([flat], keep, extra(n))); else out.push(n.type === 'group' ? { ...n, kids: list(n.kids) } : n);
    } return out;
  };
  // Photoshop knows the other ways to blend, but not what a layer shows by brightness.
  const sees = (n: Node) => n.type === 'adjust' || (light ? !plainFade(n.fade) : odd(n)); let last = -1; p.nodes.forEach((n, i) => { if (!n.hidden && (sees(n) || (n.type === 'group' && deep(n.kids, sees)))) last = i; }); let page = p;
  if (last >= 0) { while (p.nodes[last + 1]?.clip) last++; const c = await rasterPage({ ...p, nodes: p.nodes.slice(0, last + 1) }, fields, scale), a = addCanvas(c, p.name); made.push(a.id); page = { ...p, bg: null, src: undefined, nodes: [make.image({ x: 0, y: 0, w: p.w, h: p.h }, a.id, { name: p.name }), ...p.nodes.slice(last + 1)] }; }
  return { page: light ? page : { ...page, nodes: list(page.nodes) }, done };
}
