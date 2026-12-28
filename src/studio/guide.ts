import { get } from './store';
import type { Doc, DrawGuide, GuideKind, Mirror, Page, Rect, Unit } from './model';
import { rad } from './model';

type XY = { x: number; y: number };
export const GUIDES: [GuideKind, string][] = [['square', 'Grid'], ['iso', 'Isometric'], ['tri', 'Triangles'], ['diagonal', 'Diagonal'], ['one', 'One-point perspective'], ['two', 'Two-point perspective'], ['three', 'Three-point perspective'], ['circle', 'Circles'], ['ellipse', 'Ellipse'], ['ruler', 'Straight ruler']];
export const MIRRORS: [Mirror['kind'], string][] = [['x', 'Left and right'], ['y', 'Top and bottom'], ['both', 'Four ways'], ['turn', 'Around a point'], ['kaleido', 'Kaleidoscope']];
/** The room a new guide is laid out in: the page, or for the loose room what is on the screen. */
export function newGuide(kind: GuideKind, r: Rect, was?: DrawGuide): DrawGuide {
  const at = (x: number, y: number): XY => ({ x: Math.round(r.x + r.w * x), y: Math.round(r.y + r.h * y) }), big = Math.max(r.w, r.h), nice = 10 ** Math.floor(Math.log10(big / 12)), size = [1, 2, 5, 10].map((k) => k * nice).find((k) => k >= big / 24)!;
  const pts = { square: [{ x: r.x, y: r.y }], iso: [at(0.5, 0.5)], tri: [at(0.5, 0.5)], diagonal: [at(0.5, 0.5)], one: [at(0.5, 0.42)], two: [at(-0.15, 0.42), at(1.15, 0.42)], three: [at(-0.1, 0.3), at(1.1, 0.3), at(0.5, 1.5)], circle: [at(0.5, 0.5)], ellipse: [at(0.5, 0.5), at(0.78, 0.5), at(0.5, 0.68)], ruler: [at(0.2, 0.65), at(0.8, 0.35)] }[kind];
  return { kind, snap: true, size: was?.size ?? size, parts: was?.parts ?? 4, angle: 0, color: was?.color ?? '#3f8cff', alpha: was?.alpha ?? 0.45, pts };
}
const C30 = Math.cos(Math.PI / 6);
/** Sets of straight lines: their direction in degrees and how far apart they are. */
const sets = (g: DrawGuide): [number, number][] => ({ square: [[0, g.size], [90, g.size]], iso: [[30, g.size * C30], [150, g.size * C30], [90, g.size * C30]], tri: [[0, g.size * C30], [60, g.size * C30], [120, g.size * C30]], diagonal: [[45, g.size], [135, g.size]] } as Partial<Record<GuideKind, [number, number][]>>)[g.kind]?.map(([a, d]) => [a + g.angle, d]) ?? [];

/** Draws the lines. The context is in page units; `v` is what can be seen of the page. */
export function paintGuide(c: CanvasRenderingContext2D, g: DrawGuide, v: Rect, z: number) {
  const px = 1 / z, corners = [[v.x, v.y], [v.x + v.w, v.y], [v.x, v.y + v.h], [v.x + v.w, v.y + v.h]], far = Math.hypot(v.w, v.h) * 2 + 10, O = g.pts[0]; c.save(); c.strokeStyle = c.fillStyle = g.color; const pen = (a: number, w = 1) => { c.globalAlpha = g.alpha * a; c.lineWidth = w * px; };
  const line = (x: number, y: number, a: number) => { c.moveTo(x - Math.cos(a) * far, y - Math.sin(a) * far); c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); };
  for (const [deg, gap] of sets(g)) {
    const a = rad(deg), nx = -Math.sin(a), ny = Math.cos(a), on = corners.map(([x, y]) => (x - O.x) * nx + (y - O.y) * ny), lo = Math.min(...on), hi = Math.max(...on), all = (by: number, skip: number) => { if (by * z < 4) return; c.beginPath(); for (let i = Math.ceil(lo / by); i <= hi / by; i++) if (!skip || i % skip) { const m = Math.hypot(v.w, v.h) / 2, tx = v.x + v.w / 2, ty = v.y + v.h / 2, t = (tx - O.x) * Math.cos(a) + (ty - O.y) * Math.sin(a), x = O.x + nx * i * by + Math.cos(a) * t, y = O.y + ny * i * by + Math.sin(a) * t; c.moveTo(x - Math.cos(a) * m, y - Math.sin(a) * m); c.lineTo(x + Math.cos(a) * m, y + Math.sin(a) * m); } c.stroke(); };
    if (g.parts > 1) { pen(0.4, 0.7); all(gap / g.parts, g.parts); } let k = 1; while (gap * k * z < 6) k *= 5; pen(1); all(gap * k, 0);
  }
  if (g.kind === 'one' || g.kind === 'two' || g.kind === 'three') { const n = Math.max(6, g.parts * 9); g.pts.forEach((p) => { pen(0.75); c.beginPath(); for (let i = 0; i < n; i++) line(p.x, p.y, (i / n) * Math.PI); c.stroke(); }); pen(2, 1.6); c.beginPath(); line(O.x, O.y, g.kind === 'one' ? rad(g.angle) : Math.atan2(g.pts[1].y - O.y, g.pts[1].x - O.x)); c.stroke(); }
  if (g.kind === 'circle') { const d = corners.map(([x, y]) => Math.hypot(x - O.x, y - O.y)), inside = O.x > v.x && O.y > v.y && O.x < v.x + v.w && O.y < v.y + v.h; let by = g.size; while (by * z < 6) by *= 5; pen(1); c.beginPath(); for (let r = inside ? by : Math.max(by, Math.floor(Math.min(...d) / by - 40) * by); r < Math.max(...d); r += by) { c.moveTo(O.x + r, O.y); c.arc(O.x, O.y, r, 0, 7); } c.stroke(); pen(0.6); c.beginPath(); const n = Math.max(2, g.parts * 2); for (let i = 0; i < n; i++) line(O.x, O.y, rad(g.angle) + (i / n) * Math.PI); c.stroke(); }
  if (g.kind === 'ellipse') { const e = oval(g); pen(2, 1.6); c.beginPath(); c.ellipse(O.x, O.y, e.a, e.b, e.t, 0, 7); c.stroke(); pen(0.6); c.beginPath(); line(O.x, O.y, e.t); line(O.x, O.y, e.t + Math.PI / 2); c.stroke(); }
  if (g.kind === 'ruler') { const a = Math.atan2(g.pts[1].y - O.y, g.pts[1].x - O.x), L = Math.hypot(g.pts[1].x - O.x, g.pts[1].y - O.y); pen(2, 1.6); c.beginPath(); line(O.x, O.y, a); c.stroke(); let by = g.size / Math.max(1, g.parts); while (by * z < 5) by *= 5; pen(1.6); c.beginPath(); for (let i = 0, t = 0; t <= L; i++, t = i * by) { const h = (i % Math.max(1, g.parts) ? 5 : 11) * px, x = O.x + Math.cos(a) * t, y = O.y + Math.sin(a) * t; c.moveTo(x, y); c.lineTo(x - Math.sin(a) * h, y + Math.cos(a) * h); } c.stroke(); }
  c.restore();
}
const oval = (g: DrawGuide) => { const [o, p, q] = g.pts, t = Math.atan2(p.y - o.y, p.x - o.x); return { a: Math.max(1, Math.hypot(p.x - o.x, p.y - o.y)), b: Math.max(1, Math.abs(-(q.x - o.x) * Math.sin(t) + (q.y - o.y) * Math.cos(t))), t }; };

/** Leads a stroke along the guide. The direction is settled by the first bit of the stroke. */
export function steer(g: DrawGuide | undefined, s: XY, z: number): ((p: XY) => XY) | null {
  if (!g || g.off || !g.snap) return null; const along = (o: XY, a: number) => (p: XY) => { const t = (p.x - o.x) * Math.cos(a) + (p.y - o.y) * Math.sin(a); return { x: o.x + Math.cos(a) * t, y: o.y + Math.sin(a) * t }; }, O = g.pts[0];
  if (g.kind === 'ruler') { const a = Math.atan2(g.pts[1].y - O.y, g.pts[1].x - O.x), f = along(O, a)(s); return along(Math.hypot(f.x - s.x, f.y - s.y) * z < 34 ? f : s, a); }
  if (g.kind === 'ellipse') { const e = oval(g), c = Math.cos(e.t), n = Math.sin(e.t), into = (p: XY) => { const x = p.x - O.x, y = p.y - O.y; return [(x * c + y * n) / e.a, (-x * n + y * c) / e.b]; }, q = into(s); let r = Math.hypot(q[0], q[1]) || 1; if (Math.abs(r - 1) * Math.min(e.a, e.b) * z < 34) r = 1; return (p) => { const [u, v] = into(p), l = Math.hypot(u, v) || 1, x = (u / l) * r * e.a, y = (v / l) * r * e.b; return { x: O.x + x * c - y * n, y: O.y + x * n + y * c }; }; }
  let way: ((p: XY) => XY) | null = null; const to = (p: XY) => Math.atan2(p.y - s.y, p.x - s.x);
  return (p) => {
    if (way) return way(p); const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy); if (d * z < 9) return s;
    if (g.kind === 'circle') { const r = Math.hypot(s.x - O.x, s.y - O.y), a = to(O); way = r * z < 6 || Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) > d * 0.75 ? along(s, r * z < 6 ? to(p) : a) : (q) => { const t = Math.atan2(q.y - O.y, q.x - O.x); return { x: O.x + Math.cos(t) * r, y: O.y + Math.sin(t) * r }; }; return way(p); }
    const up = rad(g.angle), dirs = sets(g).map(([a]) => rad(a)); if (g.kind === 'one') dirs.push(to(O), up, up + Math.PI / 2); if (g.kind === 'two') dirs.push(to(O), to(g.pts[1]), Math.PI / 2); if (g.kind === 'three') dirs.push(...g.pts.map(to));
    way = along(s, dirs.reduce((best, a) => (Math.abs(dx * Math.cos(a) + dy * Math.sin(a)) > Math.abs(dx * Math.cos(best) + dy * Math.sin(best)) ? a : best))); return way(p);
  };
}
/** The nearest place where lines cross, if it is close by. */
export function crossing(g: DrawGuide | undefined, p: XY, z: number): XY {
  if (!g || g.off || !g.snap) return p; const l = sets(g); if (l.length < 2) { const v = g.pts.find((q) => Math.hypot(q.x - p.x, q.y - p.y) * z < 10); return v ? { ...v } : p; }
  const [[a, d], [b, e]] = l, A = rad(a), B = rad(b), O = g.pts[0], k = g.kind === 'square' || g.kind === 'diagonal' ? Math.max(1, g.parts) : 1, na = [-Math.sin(A), Math.cos(A)], nb = [-Math.sin(B), Math.cos(B)], x = p.x - O.x, y = p.y - O.y, u = Math.round((x * na[0] + y * na[1]) / (d / k)) * (d / k), v = Math.round((x * nb[0] + y * nb[1]) / (e / k)) * (e / k), det = na[0] * nb[1] - na[1] * nb[0], q = { x: O.x + (u * nb[1] - v * na[1]) / det, y: O.y + (na[0] * v - nb[0] * u) / det }; return Math.hypot(q.x - p.x, q.y - p.y) * z < 9 ? q : p;
}

/** Where else every stroke appears, as moves of the page. The first is the stroke itself. */
export function mirrors(m: Mirror | undefined): DOMMatrix[] {
  const one = new DOMMatrix(); if (!m || m.off) return [one]; const about = (f: (d: DOMMatrix) => DOMMatrix) => f(new DOMMatrix().translate(m.x, m.y)).translate(-m.x, -m.y), side = (a: number) => about((d) => d.rotate(a).scale(-1, 1).rotate(-a)), n = Math.max(2, Math.min(32, Math.round(m.n)));
  if (m.kind === 'x') return [one, side(m.angle)]; if (m.kind === 'y') return [one, side(m.angle + 90)]; if (m.kind === 'both') return [one, side(m.angle), side(m.angle + 90), about((d) => d.rotate(180))];
  const round = Array.from({ length: n }, (_, i) => about((d) => d.rotate((i * 360) / n))); return m.kind === 'turn' ? round : round.flatMap((d) => [d, d.multiply(side(m.angle))]);
}
export const newMirror = (kind: Mirror['kind'], r: Rect, was?: Mirror): Mirror => ({ n: 6, x: Math.round(r.x + r.w / 2), y: Math.round(r.y + r.h / 2), angle: 0, ...was, kind, off: undefined });

/* ---------- what is counted in ---------- */
export const UNITS: [Unit, string][] = [['px', 'Pixels'], ['mm', 'Millimetres'], ['cm', 'Centimetres'], ['in', 'Inches'], ['pt', 'Points']];
/** Page units in one unit of the ruler, with the scale of the drawing worked in. */
export function perUnit(d: Doc): number { const own = countOf(d); if (own) return perUnit({ ...d, boards: undefined, ...own }); const dpi = d.dpi ?? 96; return ({ px: 1, mm: dpi / 25.4, cm: dpi / 2.54, in: dpi, pt: dpi / 72 })[d.unit ?? 'px'] / (d.ratio || 1); }
/** What the canvas in view counts in, where it has a measure of its own. */
const countOf = (d: Doc): Required<Pick<Doc, 'unit' | 'dpi' | 'ratio'>> | undefined => { if (!d.boards?.some((b) => b.unit)) return undefined; const on = d.pages.find((p) => p.id === get().page)?.board, b = d.boards.find((q) => q.id === on); return b?.unit && { unit: b.unit, dpi: b.dpi ?? 96, ratio: 1 }; };
export const unitOf = (d: Doc): Unit => countOf(d)?.unit ?? d.unit ?? 'px';
export const say = (d: Doc, v: number) => { const q = v / perUnit(d); return `${+q.toFixed(Math.abs(q) < 10 ? 2 : Math.abs(q) < 100 ? 1 : 0)} ${unitOf(d)}`; };
export type { Page };
