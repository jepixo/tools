import { HOME, rayAt, sightOf } from '../mesh/cam';
import { BRUSHES, type Brush } from './brushes';
import { Desk, Thing } from './desk';
import type { Core, Plain } from './engine';
import { Hand, type Host } from './hand';
import { lit, matOf } from './mats';

/** Pictures of the brushes. Each one is what that brush really does: a stroke on a small piece of clay. */
const N = 88, made = new Map<string, string>(), hear = new Set<() => void>(); let going = false, start: (() => void) | undefined;
export const brushPic = (id: string) => made.get(id); export const onPics = (f: () => void) => { hear.add(f); start?.(); return () => { hear.delete(f); }; }; export const picCount = () => made.size;
const patch = (bumps: 0 | 1 | 2): Plain => { const p = new Float32Array(N * N * 3), f = new Uint32Array((N - 1) * (N - 1) * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x / (N - 1)) * 2 - 1, v = 1 - (y / (N - 1)) * 2, r = u * u + v * v, i = (y * N + x) * 3; p[i] = u; p[i + 1] = v; p[i + 2] = -r * 0.24 + (bumps === 1 ? Math.sin(u * 10 + 1) * Math.sin(v * 9) * 0.09 : bumps === 2 ? -0.035 * (Math.max(0, Math.cos(u * 22)) ** 12 + Math.max(0, Math.cos(v * 22)) ** 12) : 0); } let k = 0; for (let y = 0; y + 1 < N; y++) for (let x = 0; x + 1 < N; x++) { const a = y * N + x; f[k++] = a; f[k++] = a + N; f[k++] = a + N + 1; f[k++] = a + 1; } return { p, f }; };
const draw = (core: Core, b: Brush): ImageData => {
  const d = new Desk(core), t = d.add(new Thing('p', 'p', core.form(patch(['Smooth', 'Flatten'].includes(b.group) || b.id === 'sharpen' ? 1 : b.group === 'Move' || b.id === 'pinch' ? 2 : 0), false))), S = 200, cam = { ...HOME, round: 0, up: 0, flat: true, far: 1 / 0.36 }, sight = sightOf(cam, S, S), h: Host = { sight, cam, look() {}, redraw() {} }, hand = new Hand(d); d.set((q) => { q.brush = b.id; q.size = b.stroke === 'grab' ? 44 : 27; q.sym.on = false; q.lazy.on = false; q.paint = b.group === 'Paint' ? 'rgb' : 'off'; q.own[b.id] = { z: b.group === 'Flatten' ? 90 : b.group === 'Smooth' ? 100 : Math.min(100, b.z * 1.7) }; });
  const T = (x: number, y: number, press: number) => ({ x, y, press, lean: [0, 0] as [number, number], twist: 0, time: 0, kind: 'pen' as const, ...rayAt(sight, x, y) }), K = { shift: false, ctrl: false, alt: false, button: 0, buttons: 1 };
  const way: [number, number, number][] = b.stroke === 'grab' ? [[88, 112, 1], [128, 78, 1]] : b.stroke === 'dragrect' ? [[100, 100, 1], [152, 78, 1]] : Array.from({ length: 34 }, (_, i) => { const k = i / 33; return [38 + k * 124, 100 - Math.sin((k - 0.5) * 5.2) * 34, Math.min(1, 0.35 + Math.sin(k * Math.PI) * 0.75)] as [number, number, number]; });
  for (let i = ['Smooth', 'Flatten'].includes(b.group) ? 5 : 1; i > 0; i--) { hand.down(T(...way[0]), K, h); way.slice(1).forEach((p) => { hand.move([T(...p)], K, h); while (hand.work(1e9)); }); hand.up(K, h); } const n = t.form.n, c = t.form.c, m = matOf('grey'), o = new ImageData(N, N); for (let i = 0; i < N * N; i++) { const q = lit(m, [n[i * 3], n[i * 3 + 1], Math.max(0, n[i * 3 + 2])]), x = (i % N) / (N - 1) - 0.5, y = Math.floor(i / N) / (N - 1) - 0.5, hold = 1 - (c[i * 4 + 3] / 255) * 0.65; for (let e = 0; e < 3; e++) o.data[i * 4 + e] = Math.min(255, 255 * Math.max(0, q[e]) ** 0.62 * hold * (c[i * 4 + e] / 255)); o.data[i * 4 + 3] = 255 * Math.min(1, Math.max(0, (0.5 - Math.hypot(x, y)) * N * 0.9)); } t.free(); return o;
};
/** Makes them one after the other whenever the page has a moment, from when somebody wants to see them. */
export const makePics = (core: Core) => { start = () => { start = undefined; if (!going) make(core); }; if (hear.size) start(); };
const make = (core: Core) => { going = true; const l = BRUSHES.filter((b) => !b.shape && !b.makes), next = () => { const t0 = performance.now(); while (l.length && performance.now() - t0 < 14) { const b = l.shift()!; try { const i = draw(core, b), c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d')!.putImageData(i, 0, 0); made.set(b.id, c.toDataURL()); } catch (e) { console.warn(b.id, e); } } hear.forEach((f) => f()); if (l.length) setTimeout(next, 30); }; setTimeout(next, 200); };
export const drawBrush = draw;
