import type { Clip, Stand, TextItem } from './model';

/* Depth without 3D. Layers stand at different distances, and a camera drifts in front of them. What is near moves more than what is far, looks larger, and throws a wider shadow. */

/** A slow, even wander between -1 and 1 that never repeats in a way one would notice. */
const drift = (t: number, k: number) => (Math.sin(t * 1.03 + k) + Math.sin(t * 0.61 + k * 2.3) * 0.7 + Math.sin(t * 0.27 + k * 4.1) * 0.5) / 2.2;
/** Where the camera is at a moment. */
export const eyeAt = (s: Stand, t: number) => { const p = t * s.pace * Math.PI * 2, far = s.sway * 0.09; return { x: s.x * 0.5 + drift(p, 0) * far, y: s.y * 0.5 + drift(p, 1.7) * far * 0.6 }; };
/** Moves a layer to where the camera sees it. */
export function posed<T extends Clip | TextItem>(x: T, s: Stand, t: number): T {
  const z = x.deep ?? 0; if (!z) return x; const eye = eyeAt(s, t), k = 1 + z * s.near, put = { x: x.x * k - eye.x * z, y: x.y * k - eye.y * z };
  // What is far behind fills a little more than the picture, so that its edges stay outside while the camera drifts.
  return 'text' in x ? { ...x, ...put, size: x.size * k } : { ...x, ...put, scale: x.scale * (z < 0 ? 1 - z * s.sway * 0.2 : k) };
}
/** The shadow of a layer: how dark, how soft and how far below, in shares of the picture's shorter side. Only what stands in front throws one. */
export const shadowOf = (x: { deep?: number }, s: Stand) => { const z = Math.max(0, x.deep ?? 0); return z && s.shade ? { dark: s.shade * (1 - z * 0.35), soft: 0.012 + z * 0.06, down: 0.008 + z * 0.045 } : undefined; };
