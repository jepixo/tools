import { towards, type View } from '../fire/look';
import { add, cross, dot, len, mul, sub, unit, type V3 } from './mesh';

/** How a viewport looks at the scene. It turns like a table: up stays up. */
export interface Cam { /** What it goes round. */ at: V3; round: number; up: number; far: number; /** Everything the same size, near or far. */ flat: boolean; /** Focal length in mm. */ lens: number; /** Through the camera of the scene. */ through: boolean; /** Inside the picture of the camera: how large it is shown and where. */ zoom: number; pan: [number, number] }
export const HOME: Cam = { at: [0, 0, 0], round: 42, up: 27, far: 15, flat: false, lens: 50, through: false, zoom: 1, pan: [0, 0] };
/** Half of what is seen one metre away, up and down. */
const TALL = (lens: number) => 18 / lens;
export interface Sight { eye: V3; x: V3; y: V3; /** Out of the screen. */ z: V3; tall: number; flat: boolean; far: number; near: number; end: number; w: number; h: number; vp: Float32Array; /** Moves the picture, in half screens. */ off: [number, number] }
export const matrix = (s: Omit<Sight, 'vp'>): Float32Array => {
  const { eye: e, x, y, z, w, h } = s, a = w / h, m = new Float32Array(16), t = s.flat ? s.tall * s.far : s.tall, sx = 1 / (t * a), sy = 1 / t, n = s.near, f = s.end, ex = -dot(x, e), ey = -dot(y, e), ez = -dot(z, e);
  const row = (r: V3, q: number): [number, number, number, number] => [r[0], r[1], r[2], q], X = row(x, ex), Y = row(y, ey), Z = row(z, ez), A = s.flat ? -2 / (f - n) : -(f + n) / (f - n), B = s.flat ? -(f + n) / (f - n) : (-2 * f * n) / (f - n);
  for (let c = 0; c < 4; c++) { const wc = s.flat ? (c === 3 ? 1 : 0) : -Z[c]; m[c * 4] = X[c] * sx + s.off[0] * wc; m[c * 4 + 1] = Y[c] * sy + s.off[1] * wc; m[c * 4 + 2] = Z[c] * A + (c === 3 ? B : 0); m[c * 4 + 3] = wc; } return m;
};
export const axesIn = (c: Cam): [V3, V3, V3] => { const z = towards(c.round, c.up) as V3, r = (c.round * Math.PI) / 180, x: V3 = [Math.cos(r), 0, -Math.sin(r)]; return [x, cross(z, x), z]; };
/** The same in two steps, for shaders that light in the space of the viewer: `proj` times `view` is `vp`. */
export const parts = (s: Sight): { view: Float32Array; proj: Float32Array } => { const t = s.flat ? s.tall * s.far : s.tall, a = s.w / s.h, n = s.near, f = s.end, view = new Float32Array(16); [s.x, s.y, s.z].forEach((r, i) => { for (let c = 0; c < 3; c++) view[c * 4 + i] = r[c]; view[12 + i] = -dot(r, s.eye); }); view[15] = 1; const proj = new Float32Array(16); proj[0] = 1 / (t * a); proj[5] = 1 / t; if (s.flat) { proj[10] = -2 / (f - n); proj[14] = -(f + n) / (f - n); proj[12] = s.off[0]; proj[13] = s.off[1]; proj[15] = 1; } else { proj[10] = -(f + n) / (f - n); proj[14] = (-2 * f * n) / (f - n); proj[8] = -s.off[0]; proj[9] = -s.off[1]; proj[11] = -1; } return { view, proj }; };
/** `view` is what the camera of the scene sees, `ratio` how wide its picture is against its height. */
export const sightOf = (c: Cam, w: number, h: number, view?: View, ratio = 16 / 9): Sight => {
  if (c.through && view) { const fit = Math.min(1, w / h / ratio) * 0.9 * c.zoom, s = { eye: view.eye as V3, x: view.x as V3, y: view.y as V3, z: mul(view.z as V3, -1), tall: view.tall / fit, flat: false, far: 5, near: 0.02, end: 2000, w, h, off: c.pan }; return { ...s, vp: matrix(s) }; }
  const [x, y, z] = axesIn(c), s = { eye: add(c.at, mul(z, c.flat ? c.far * 20 : c.far)), x, y, z, tall: TALL(c.lens), flat: c.flat, far: c.far, near: c.flat ? 0 : Math.max(1e-4, c.far * 0.01), end: c.flat ? c.far * 40 : c.far * 400, w, h, off: [0, 0] as [number, number] }; return { ...s, vp: matrix(s) };
};
/** Where a place is on the screen, in points from the top left. Behind the eye there is nothing. */
export const seenAt = (s: Sight, p: V3): [number, number, number] | undefined => { const m = s.vp, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], q = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return q <= 1e-6 ? undefined : [((x / q) * 0.5 + 0.5) * s.w, (0.5 - (y / q) * 0.5) * s.h, q]; };
/** The line that goes into the scene at a point of the screen. */
export const rayAt = (s: Sight, px: number, py: number): { o: V3; d: V3 } => { const u = ((px / s.w) * 2 - 1 - s.off[0]) * s.tall * (s.w / s.h), v = (1 - (py / s.h) * 2 - s.off[1]) * s.tall; if (s.flat) return { o: add(s.eye, add(mul(s.x, u * s.far), mul(s.y, v * s.far))), d: mul(s.z, -1) }; return { o: s.eye, d: unit(add(add(mul(s.x, u), mul(s.y, v)), mul(s.z, -1))) }; };
/** How long a point of the screen is in the scene, at a place. */
export const scaleAt = (s: Sight, p: V3) => ((s.flat ? s.far : Math.max(1e-6, dot(sub(s.eye, p), s.z))) * s.tall * 2) / s.h;
export const meets = (r: { o: V3; d: V3 }, at: V3, way: V3): V3 | undefined => { const k = dot(r.d, way); if (Math.abs(k) < 1e-6) return undefined; const t = dot(sub(at, r.o), way) / k; return t < 0 && Math.abs(k) < 0.9999 ? undefined : add(r.o, mul(r.d, t)); };
/** The view as the renderer wants it. A flat one is seen from very far away. */
export const forPaint = (s: Sight): View => { const back = s.flat ? s.far * 40 : 0; return { eye: s.flat ? add(s.eye, mul(s.z, back - s.far * 20)) : s.eye, x: s.x, y: s.y, z: mul(s.z, -1), tall: s.flat ? (s.tall * s.far) / back : s.tall, ...(s.flat && { back }) }; };
/** Moves the camera so that a box fills most of the view. */
export const framed = (c: Cam, a: V3, b: V3, ratio: number): Cam => { const mid = mul(add(a, b), 0.5), r = Math.max(0.05, len(sub(b, a)) / 2); return { ...c, through: false, at: mid, far: Math.max(0.02, (r / (TALL(c.lens) * Math.min(1, ratio))) * 1.25) }; };
/** The numbered views: from the front, from the right, from above, and from the other side. */
export const FACES: Record<string, [number, number]> = { front: [0, 0], back: [180, 0], right: [90, 0], left: [-90, 0], top: [0, 90], bottom: [0, -90] };
export const faceOf = (c: Cam): string => { if (c.through) return ''; const r = ((c.round % 360) + 540) % 360 - 180; for (const [k, [a, b]] of Object.entries(FACES)) if (Math.abs(c.up - b) < 0.01 && Math.abs((((r - a) % 360) + 540) % 360 - 180) < 0.01) return k; return ''; };
