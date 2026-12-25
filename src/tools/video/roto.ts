import { nodeValue, type ColourNode, type Pt, type RotoShape } from './nodes';

/** Draws the shapes and strokes of a mask as a black and white picture. Shapes are kept with the window's centre at 0 and its edges at 1, so moving, turning or following the window takes all of them along. */
const box = document.createElement('canvas'), one = document.createElement('canvas');
/** A shape's points come in threes: the point itself, then the handles before and after it, both measured from the point. */
export const anchors = (p: Pt[]): [Pt, Pt, Pt][] => { const out: [Pt, Pt, Pt][] = []; for (let i = 0; i + 2 < p.length; i += 3) out.push([p[i], p[i + 1], p[i + 2]]); return out; };
/** The way along a shape, for the canvas and for the outline on the picture. `at` turns its own places into the ones wanted. */
export function wayOf(x: RotoShape, at: (p: Pt) => Pt, open = false): string {
  const f = (p: Pt) => at(p).map((v) => v.toFixed(2)).join(' '); if (x.brush) return x.p.map((p, i) => `${i ? 'L' : 'M'}${f(p)}`).join('') + (x.p.length === 1 ? `L${f([x.p[0][0] + 1e-4, x.p[0][1]])}` : '');
  const l = anchors(x.p); if (!l.length) return ''; let d = `M${f(l[0][0])}`; for (let i = 1; i <= (open ? l.length - 1 : l.length); i++) { const a = l[i - 1], b = l[i % l.length]; d += `C${f([a[0][0] + a[2][0], a[0][1] + a[2][1]])} ${f([b[0][0] + b[1][0], b[0][1] + b[1][1]])} ${f(b[0])}`; } return open ? d : `${d}Z`;
}
/** The mask of a node, white where it works. `asp` is the picture's width over its height. */
export function rotoMask(n: ColourNode, asp: number, high = 720): HTMLCanvasElement {
  const H = Math.min(high, 1080), W = Math.max(2, Math.round(H * asp)), v = (id: string) => nodeValue(n, id), a = (v('w.turn') * Math.PI) / 180, zx = (v('w.w') / 2) * H, zy = (v('w.h') / 2) * H, X = (0.5 + v('w.x')) * W, Y = (0.5 + v('w.y')) * H, c = Math.cos(a), s = Math.sin(a), at = ([x, y]: Pt): Pt => [X + x * zx * c - y * zy * s, Y + x * zx * s + y * zy * c], all = v('w.soft');
  if (box.width !== W || box.height !== H) { box.width = one.width = W; box.height = one.height = H; } const g = box.getContext('2d')!, k = one.getContext('2d')!; g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  const l = (n.roto ?? []).filter((x) => !x.off && (x.brush ? x.p.length > 0 : x.p.length >= 9)); if (l.length && l[0].op !== 'add') { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }
  for (const x of l) {
    const soft = (v(`r.${x.id}.soft`) + all * 0.5) ** 1.5 * H * 0.35, grow = v(`r.${x.id}.grow`) * H, way = new Path2D(wayOf(x, at)); k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, W, H); k.lineJoin = k.lineCap = 'round'; k.fillStyle = k.strokeStyle = '#fff';
    // The soft edge is the shadow of a shape that lies outside the picture: every browser can draw that.
    const far = soft > 0.4 ? W * 2 + 400 : 0; k.save(); if (far) { k.shadowColor = '#fff'; k.shadowBlur = soft; k.shadowOffsetX = far; k.translate(-far, 0); }
    if (x.brush) { k.lineWidth = Math.max(0.5, (x.size ?? 0.05) * H * (v('w.h') || 1) + grow * 2); k.stroke(way); } else if (grow > 0 && far) { k.lineWidth = grow * 2; k.stroke(way); k.fill(way); } else { k.fill(way); if (grow > 0) { k.lineWidth = grow * 2; k.stroke(way); } } k.restore();
    if (!x.brush && grow < 0) { k.save(); k.globalCompositeOperation = 'destination-out'; if (far) { k.shadowColor = '#fff'; k.shadowBlur = soft; k.shadowOffsetX = far; k.translate(-far, 0); } k.lineWidth = -grow * 2; k.stroke(way); k.restore(); }
    const alpha = v(`r.${x.id}.alpha`); if (x.op === 'cross') { k.globalCompositeOperation = 'destination-over'; k.fillStyle = '#000'; k.fillRect(0, 0, W, H); g.globalCompositeOperation = 'multiply'; } else { if (x.op === 'take') { k.globalCompositeOperation = 'source-in'; k.fillStyle = '#000'; k.fillRect(0, 0, W, H); } g.globalCompositeOperation = 'source-over'; }
    g.globalAlpha = alpha; g.drawImage(one, 0, 0); g.globalAlpha = 1;
  }
  return box;
}
/** Fits the window around all shapes, so that they turn around their middle and are followed as one. */
export function centred(n: ColourNode, asp: number): ColourNode {
  const l = n.roto ?? [], pts = l.flatMap((x) => (x.brush ? x.p : anchors(x.p).map((a) => a[0]))); if (pts.length < 2) return n; const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, rx = Math.max(0.01, (Math.max(...xs) - Math.min(...xs)) / 2), ry = Math.max(0.01, (Math.max(...ys) - Math.min(...ys)) / 2);
  if (rx < 0.02 || ry < 0.02 || n.v['w.turn']) return n; const v = (id: string) => nodeValue(n, id), w = v('w.w') * rx, h = v('w.h') * ry; if (w > 2 || h > 2) return n;
  const move = (p: Pt[], brush?: boolean) => p.map((q, i): Pt => (brush || i % 3 === 0 ? [(q[0] - cx) / rx, (q[1] - cy) / ry] : [q[0] / rx, q[1] / ry])), brush = new Set(l.filter((x) => x.brush).map((x) => `r:${x.id}`));
  return { ...n, roto: l.map((x) => ({ ...x, p: move(x.p, x.brush), size: x.size && x.size / ry })), shapes: n.shapes && Object.fromEntries(Object.entries(n.shapes).map(([k, q]) => [k, k.startsWith('r:') ? q!.map((z) => ({ ...z, p: move(z.p, brush.has(k)) })) : q])), v: { ...n.v, 'w.x': v('w.x') + (cx * v('w.w')) / 2 / asp, 'w.y': v('w.y') + (cy * v('w.h')) / 2, 'w.w': w, 'w.h': h } };
}
