/** Flutter's motion vocabulary, as Billblaze uses it. See design/billblaze-language.md. */
export const D = {
  short1: 50, short2: 100, short3: 150, short4: 200,
  medium1: 250, medium2: 300, medium3: 350, medium4: 400,
  long1: 450, long2: 500, long3: 550, long4: 600,
  extralong1: 700, extralong2: 800, extralong3: 900, extralong4: 1000,
} as const;

/** Cubic beziers copied from Flutter's Curves class. */
export const CURVE = {
  ease: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
  easeIn: 'cubic-bezier(0.42, 0, 1, 1)',
  easeOut: 'cubic-bezier(0, 0, 0.58, 1)',
  easeInOut: 'cubic-bezier(0.42, 0, 0.58, 1)',
  easeInOutExpo: 'cubic-bezier(1, 0, 0, 1)',
  easeOutBack: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
  decelerate: 'cubic-bezier(0.165, 0.33, 0.5, 1)',
} as const;

/** Flutter Curves.elasticOut (period 0.4), used by the pie menu bounce. */
export function elasticOut(t: number, period = 0.4): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const s = period / 4;
  return 2 ** (-10 * t) * Math.sin(((t - s) * (Math.PI * 2)) / period) + 1;
}

/** Flutter Curves.bounceOut. */
export function bounceOut(t: number): number {
  if (t < 1 / 2.75) return 7.5625 * t * t;
  if (t < 2 / 2.75) { const u = t - 1.5 / 2.75; return 7.5625 * u * u + 0.75; }
  if (t < 2.5 / 2.75) { const u = t - 2.25 / 2.75; return 7.5625 * u * u + 0.9375; }
  const u = t - 2.625 / 2.75;
  return 7.5625 * u * u + 0.984375;
}

/** Sample a JS easing into a CSS linear() timing function so WAAPI and CSS can use it. */
export function toLinear(fn: (t: number) => number, steps = 48): string {
  const pts = Array.from({ length: steps + 1 }, (_, i) => fn(i / steps).toFixed(4));
  return `linear(${pts.join(',')})`;
}
export const ELASTIC_OUT = toLinear(elasticOut);
export const BOUNCE_OUT = toLinear(bounceOut);

export const reducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Drive a value from 0 to 1. Returns a cancel function. */
export function tween(ms: number, ease: (t: number) => number, onFrame: (v: number, t: number) => void, onDone?: () => void) {
  if (reducedMotion() || ms <= 0) { onFrame(1, 1); onDone?.(); return () => {}; }
  let raf = 0;
  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / ms);
    onFrame(ease(t), t);
    if (t < 1) raf = requestAnimationFrame(step);
    else onDone?.();
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}
/** Flutter Curves.easeOut evaluated in JS. */
export const easeOut = (t: number) => 1 - (1 - t) ** 1.9;
