import { bez, make, outline, shift, toD, type Pt, type Sub } from '../../studio/model';
import { mapSubs, parseD } from '../../studio/io/svg';

const NS = 'http://www.w3.org/2000/svg';
export const SHAPES = 'path,rect,circle,ellipse,line,polyline,polygon,text,image,use';
const HIDDEN = 'defs,clipPath,mask,symbol,pattern,marker';
export interface Box { x: number; y: number; w: number; h: number }
/** One edit to a shape. It is shown on the page's copy while dragging, then made in the code. */
export interface Change { /** The kind of element it turns into. */ tag?: string; attrs?: Record<string, string>; subs?: Sub[]; paint?: Record<string, string> }
export const r3 = (v: number) => +v.toFixed(3);

/** The code as a document, or the line its error is on. */
export function read(code: string): { root: Element } | { line: number } {
  let src = code; const open = /<svg(?=[\s>/])[^>]*/i.exec(code);
  if (open && !/\sxmlns\s*=/.test(open[0])) src = src.replace(/<svg(?=[\s>/])/i, `<svg xmlns="${NS}"`);
  if (open && /\sxlink:/.test(code) && !/xmlns:xlink/.test(code)) src = src.replace(/<svg(?=[\s>/])/i, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
  const doc = new DOMParser().parseFromString(src, 'image/svg+xml'), bad = doc.querySelector('parsererror');
  if (bad || doc.documentElement.localName !== 'svg' || doc.documentElement.namespaceURI !== NS) return { line: +(/line(?: number)?\s+(\d+)/i.exec(bad?.textContent ?? '')?.[1] ?? 1) };
  return { root: doc.documentElement };
}
/** Back to code; whatever stood before the drawing stays. */
export const write = (root: Element, was: string) => was.slice(0, Math.max(0, was.search(/<svg(?=[\s>/])/i))) + new XMLSerializer().serializeToString(root);
/** Every element in the order of the code, so a shape has the same number in the code and on the page. */
export const all = (root: Element) => [root, ...root.querySelectorAll('*')];
export const isShape = (el?: Element | null): el is SVGGraphicsElement => !!el?.matches(SHAPES) && !el.closest(HIDDEN);

export function boxOf(root: Element): Box {
  const v = (root.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number);
  if (v.length === 4 && v.every(Number.isFinite) && v[2] > 0 && v[3] > 0) return { x: v[0], y: v[1], w: v[2], h: v[3] };
  const n = (a: string, or: number) => { const s = root.getAttribute(a) ?? ''; return !s.includes('%') && parseFloat(s) > 0 ? parseFloat(s) : or; };
  return { x: 0, y: 0, w: n('width', 300), h: n('height', 150) };
}

/** A copy that is safe to put on the page: a file must not run anything or load anything from elsewhere. The code itself is left as it is. */
export function forPage(root: Element, box: Box): { svg: SVGSVGElement; list: Element[] } {
  const copy = root.cloneNode(true) as SVGSVGElement, list = all(copy);
  const away = /url\(\s*['"]?(?!['"]?(#|data:))[^)]*\)/gi;
  for (const el of list) {
    if (el.namespaceURI !== NS || /^(script|foreignObject|animate\w*|set|handler|discard)$/i.test(el.localName)) { if (el !== copy) el.remove(); continue; }
    if (el.localName === 'style') el.textContent = (el.textContent ?? '').replace(/@import[^;]*;?/gi, '').replace(away, 'none');
    for (const a of [...el.attributes]) {
      if (/^on/i.test(a.localName) || (a.localName === 'href' && (el.localName === 'a' || !/^\s*(#|data:image\/)/i.test(a.value)))) el.removeAttributeNode(a);
      else if (a.value.search(away) >= 0) a.value = a.value.replace(away, 'none');
    }
  }
  copy.removeAttribute('style'); copy.style.overflow = 'visible';
  for (const k of ['x', 'y'] as const) copy.setAttribute(k, `${box[k]}`);
  copy.setAttribute('width', `${box.w}`); copy.setAttribute('height', `${box.h}`); copy.setAttribute('viewBox', `${box.x} ${box.y} ${box.w} ${box.h}`);
  return { svg: document.adoptNode(copy), list };
}

const val = (el: Element, n: string) => (el as unknown as Record<string, SVGAnimatedLength | undefined>)[n]?.baseVal?.value ?? 0;
/** The points of a shape on the page, or nothing for text and pictures. */
export function subsOf(el: Element): Sub[] | null {
  const V = (n: string) => val(el, n);
  switch (el.localName) {
    case 'path': return parseD(el.getAttribute('d') ?? '');
    case 'line': return [{ closed: false, pts: [{ x: V('x1'), y: V('y1') }, { x: V('x2'), y: V('y2') }] }];
    case 'polyline': case 'polygon': return [{ closed: el.localName === 'polygon', pts: [...(el as SVGPolygonElement).points].map((p) => ({ x: p.x, y: p.y })) }];
    case 'rect': return shift(outline(make.rect({ x: 0, y: 0, w: V('width'), h: V('height') }, { radius: V('rx') || V('ry') })), V('x'), V('y'));
    case 'circle': case 'ellipse': { const rx = V('r') || V('rx'), ry = V('r') || V('ry'); return shift(outline(make.ellipse({ x: 0, y: 0, w: rx * 2, h: ry * 2 })), V('cx') - rx, V('cy') - ry); }
    default: return null;
  }
}
/** Moves a shape: `here` in its own units, `out` in those of what it sits in. */
export function moved(el: Element, here: [number, number], out: [number, number]): Change {
  const by = (o: Record<string, 0 | 1>): Change => ({ attrs: Object.fromEntries(Object.entries(o).map(([k, i]) => [k, `${r3(val(el, k) + here[i])}`])) });
  switch (el.localName) {
    case 'path': return { subs: shift(subsOf(el)!, ...here) };
    case 'line': return by({ x1: 0, y1: 1, x2: 0, y2: 1 });
    case 'rect': return by({ x: 0, y: 1 });
    case 'circle': case 'ellipse': return by({ cx: 0, cy: 1 });
    case 'polyline': case 'polygon': return { attrs: { points: subsOf(el)![0].pts.map((p) => `${r3(p.x + here[0])},${r3(p.y + here[1])}`).join(' ') } };
    default: return { attrs: { transform: `translate(${r3(out[0])} ${r3(out[1])}) ${el.getAttribute('transform') ?? ''}`.trim().replace(/^translate\(([-\d.e]+) ([-\d.e]+)\) translate\(([-\d.e]+)[ ,]+([-\d.e]+)\)/, (_, a, b, c, d) => `translate(${r3(+a + +c)} ${r3(+b + +d)})`) } };
  }
}
/** Stretches or turns a shape by `m`, given in its own units. `was` leads from those to the units of what it sits in. Stretching changes the measurements themselves where it can, so lines keep their width. */
export function mapped(el: Element, m: DOMMatrix, was: DOMMatrix, turn: boolean): Change {
  const at = (x: number, y: number) => [r3(m.a * x + m.c * y + m.e), r3(m.b * x + m.d * y + m.f)], str = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, `${r3(v)}`]));
  const V = (n: string) => val(el, n), straight = Math.abs(m.b) + Math.abs(m.c) < 1e-6 * (Math.abs(m.a) + Math.abs(m.d)), sx = Math.abs(m.a), sy = Math.abs(m.d);
  if (!turn) switch (el.localName) {
    case 'path': return { subs: mapSubs(subsOf(el)!, m) };
    case 'line': { const [x1, y1] = at(V('x1'), V('y1')), [x2, y2] = at(V('x2'), V('y2')); return { attrs: str({ x1, y1, x2, y2 }) }; }
    case 'polyline': case 'polygon': return { attrs: { points: subsOf(el)![0].pts.map((p) => at(p.x, p.y).join(',')).join(' ') } };
    case 'rect': case 'image': if (straight && (el.localName === 'rect' || (m.a > 0 && m.d > 0 && V('width') && V('height')))) { const [x, y] = at(V('x'), V('y')), w = V('width') * sx, h = V('height') * sy; return { attrs: { ...str({ x: m.a < 0 ? x - w : x, y: m.d < 0 ? y - h : y, width: w, height: h }), ...(el.localName === 'image' && { preserveAspectRatio: 'none' }) } }; } break;
    case 'circle': case 'ellipse': if (straight) { const [cx, cy] = at(V('cx'), V('cy')), r = V('r'); if (r && Math.abs(sx - sy) < 1e-4) return { attrs: str({ cx, cy, r: r * sx }) }; return { tag: 'ellipse', attrs: str({ cx, cy, rx: (r || V('rx')) * sx, ry: (r || V('ry')) * sy }) }; } break;
  }
  const f = was.multiply(m); return { attrs: { transform: `matrix(${[f.a, f.b, f.c, f.d, f.e, f.f].map((v) => +v.toFixed(5)).join(' ')})` } };
}
const GEOMETRY = ['x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'points'];
/** Makes a change and returns the element, which is a new one when a rectangle or circle had to become a path. */
export function apply(el: Element, c: Change): Element {
  const tag = c.subs ? 'path' : c.tag;
  if (tag && el.localName !== tag) {
    const next = el.ownerDocument.createElementNS(NS, el.prefix ? `${el.prefix}:${tag}` : tag);
    for (const a of [...el.attributes]) if (!GEOMETRY.includes(a.name)) next.setAttributeNS(a.namespaceURI, a.name, a.value);
    next.append(...el.childNodes); el.replaceWith(next); el = next;
  }
  if (c.subs) el.setAttribute('d', toD(c.subs));
  for (const [k, v] of Object.entries(c.attrs ?? {})) el.setAttribute(k, v);
  // Rules in a style sheet win over attributes, so a shape with a class takes its colour as a style.
  for (const [k, v] of Object.entries(c.paint ?? {})) { const st = (el as SVGElement).style; if (el.hasAttribute('class') || el.ownerDocument.querySelector('style') || st.getPropertyValue(k)) st.setProperty(k, v); else el.setAttribute(k, v); }
  return el;
}
export function insert(root: Element, tag: string, attrs: Record<string, string>): void {
  const el = root.ownerDocument.createElementNS(NS, root.prefix ? `${root.prefix}:${tag}` : tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  root.append(/\n\s*$/.test(root.lastChild?.nodeValue ?? '') ? '  ' : '\n  ', el, '\n');
}

/* Points. A point is known by its line and its place in it: "0:3". */
export const id = (s: number, i: number) => `${s}:${i}`;
const edit = (subs: Sub[], f: (p: Pt, s: number, i: number) => Pt) => subs.map((u, s) => ({ ...u, pts: u.pts.map((p, i) => f(p, s, i)) }));
export const movePoints = (subs: Sub[], on: Set<string>, dx: number, dy: number) => edit(subs, (p, s, i) => (on.has(id(s, i)) ? shift([{ closed: false, pts: [p] }], dx, dy)[0].pts[0] : p));
export function moveHandle(subs: Sub[], at: string, side: 'i' | 'o', x: number, y: number, alone: boolean): Sub[] {
  return edit(subs, (p, s, i) => {
    if (id(s, i) !== at) return p; const q = { ...p };
    const mine = side === 'i' ? [p.ix ?? p.x, p.iy ?? p.y] : [p.ox ?? p.x, p.oy ?? p.y], other = side === 'i' ? [p.ox, p.oy] : [p.ix, p.iy];
    if (side === 'i') { q.ix = x; q.iy = y; } else { q.ox = x; q.oy = y; }
    if (!alone && other[0] !== undefined) {
      // On a round point the other handle turns along.
      const ax = mine[0] - p.x, ay = mine[1] - p.y, bx = other[0] - p.x, by = other[1]! - p.y, a = Math.hypot(ax, ay), b = Math.hypot(bx, by), now = Math.hypot(x - p.x, y - p.y);
      if (a && b && now && (ax * bx + ay * by) / (a * b) < -.998) { const nx = p.x - (x - p.x) / now * b, ny = p.y - (y - p.y) / now * b; if (side === 'i') { q.ox = nx; q.oy = ny; } else { q.ix = nx; q.iy = ny; } }
    }
    return q;
  });
}
const curved = (p: Pt) => p.ix !== undefined || p.ox !== undefined;
export const isRound = (subs: Sub[], on: Set<string>) => [...on].some((k) => { const [s, i] = k.split(':').map(Number), p = subs[s]?.pts[i]; return !!p && curved(p); });
export const setRound = (subs: Sub[], on: Set<string>, round: boolean) => edit(subs, (p, s, i) => {
  if (!on.has(id(s, i))) return p; if (!round) return { x: p.x, y: p.y };
  const { pts, closed } = subs[s], n = pts.length, a = pts[i - 1] ?? (closed ? pts[n - 1] : p), b = pts[i + 1] ?? (closed ? pts[0] : p), tx = (b.x - a.x) / 5, ty = (b.y - a.y) / 5;
  return { x: p.x, y: p.y, ...((i > 0 || closed) && { ix: p.x - tx, iy: p.y - ty }), ...((i < n - 1 || closed) && { ox: p.x + tx, oy: p.y + ty }) };
});
export const dropPoints = (subs: Sub[], on: Set<string>) => subs.map((u, s) => ({ ...u, pts: u.pts.filter((_, i) => !on.has(id(s, i))) })).filter((u) => u.pts.length > 1);
/** Adds a point on the line after point `i` without changing its shape. */
export function split(subs: Sub[], s: number, i: number, t = .5): Sub[] {
  return subs.map((u, n) => {
    if (n !== s) return u; const pts = u.pts.map((p) => ({ ...p })), j = (i + 1) % pts.length, p = pts[i], q = pts[j]; if (j === i || (!j && !u.closed)) return u;
    const mix = (a: number, b: number) => a + (b - a) * t, [x, y] = bez(p, q, t); let at: Pt = { x, y };
    if (p.ox === undefined && q.ix === undefined) at = { x: mix(p.x, q.x), y: mix(p.y, q.y) };
    else {
      const a = [p.ox ?? p.x, p.oy ?? p.y], b = [q.ix ?? q.x, q.iy ?? q.y], m = [mix(a[0], b[0]), mix(a[1], b[1])], p1 = [mix(p.x, a[0]), mix(p.y, a[1])], q1 = [mix(b[0], q.x), mix(b[1], q.y)];
      p.ox = p1[0]; p.oy = p1[1]; q.ix = q1[0]; q.iy = q1[1]; at = { x, y, ix: mix(p1[0], m[0]), iy: mix(p1[1], m[1]), ox: mix(m[0], q1[0]), oy: mix(m[1], q1[1]) };
    }
    pts.splice(i + 1, 0, at); return { ...u, pts };
  });
}
/** The place on a line closest to a spot. */
export function nearest(subs: Sub[], x: number, y: number): { s: number; i: number; t: number; far: number } {
  const best = { s: 0, i: 0, t: 0, far: Infinity };
  subs.forEach((u, s) => { for (let i = 0; i < u.pts.length - (u.closed ? 0 : 1); i++) for (let t = .04; t < 1; t += .04) { const p = u.pts[i], q = u.pts[(i + 1) % u.pts.length], [a, b] = p.ox === undefined && q.ix === undefined ? [p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t] : bez(p, q, t), far = Math.hypot(a - x, b - y); if (far < best.far) Object.assign(best, { s, i, t, far }); } });
  return best;
}
/** Cuts the line after point `i` out: a closed outline opens there, an open one falls into two. */
export const cut = (subs: Sub[], s: number, i: number): Sub[] => subs.flatMap((u, n) => (n !== s ? [u] : u.closed ? [{ closed: false, pts: [...u.pts.slice(i + 1), ...u.pts.slice(0, i + 1)] }] : [{ closed: false, pts: u.pts.slice(0, i + 1) }, { closed: false, pts: u.pts.slice(i + 1) }])).filter((u) => u.pts.length > 1);

/* Islands: the separate areas of one shape, such as the letters of a logo. The holes in one belong to it. */
type Ring = [number, number][];
const ring = (u: Sub): Ring => u.pts.flatMap((p, i) => { const q = u.pts[i + 1] ?? (u.closed ? u.pts[0] : undefined); return !q || (p.ox === undefined && q.ix === undefined) ? [[p.x, p.y] as [number, number]] : Array.from({ length: 12 }, (_, k) => bez(p, q, k / 12)); });
const within = (r: Ring, x: number, y: number) => { let on = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < ((r[j][0] - r[i][0]) * (y - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; };
const area = (r: Ring) => Math.abs(r.reduce((a, [x, y], i) => { const [p, q] = r[(i + 1) % r.length]; return a + x * q - p * y; }, 0) / 2);
export interface Isles { groups: number[][]; rings: Ring[]; sizes: number[] }
export function isles(subs: Sub[]): Isles {
  const rings = subs.map(ring), sizes = rings.map(area); if (subs.length > 400) return { rings, sizes, groups: subs.map((_, s) => [s]) };
  const around = rings.map((r, s) => (r.length ? rings.flatMap((o, n) => (n !== s && sizes[n] > sizes[s] && within(o, r[0][0], r[0][1]) ? [n] : [])) : [])), groups = new Map<number, number[]>();
  around.forEach((a, s) => { if (a.length % 2 === 0) groups.set(s, [s]); });
  around.forEach((a, s) => { if (a.length % 2) groups.get(a.filter((n) => groups.has(n)).sort((p, q) => sizes[p] - sizes[q])[0])?.push(s); });
  return { rings, sizes, groups: [...groups.values()] };
}
export const isleAt = ({ groups, rings, sizes }: Isles, x: number, y: number) => groups.filter(([s, ...holes]) => within(rings[s], x, y) && !holes.some((h) => within(rings[h], x, y))).sort((a, b) => sizes[a[0]] - sizes[b[0]])[0];
export const boxAround = (pts: [number, number][]): Box => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of pts) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return { x: a, y: b, w: c - a, h: d - b }; };
export const ringsBox = (subs: Sub[]) => boxAround(subs.flatMap(ring));

/** From and to of the nth element's opening tag in the code, and the element a place in the code belongs to. */
function tags(code: string) { return [...code.matchAll(/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<![^>]*>|<[A-Za-z_][\w:.-]*(?:"[^"]*"|'[^']*'|[^'">])*>/g)].filter((m) => /^<[A-Za-z_]/.test(m[0])).map((m) => [m.index, m.index + m[0].length] as const); }
export const tagAt = (code: string, n: number) => tags(code)[n];
export const elementAt = (code: string, at: number) => tags(code).filter(([from]) => from <= at).length - 1;
export { mapSubs, toD };
export type { Pt, Sub };
