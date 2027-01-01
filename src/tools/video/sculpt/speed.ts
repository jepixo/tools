import { HOME, parts, rayAt, sightOf } from '../mesh/cam';
import { Painter } from './draw';
import { Desk, Thing } from './desk';
import type { Core } from './engine';
import { Hand, type Host } from './hand';
import { startOf } from './start';

/** How this device does with clay of one size: a picture alone, and a picture with a stroke going on, in milliseconds until it is really there. */
export interface Speed { points: number; still: number; work: number; slow: number; /** What the engine alone took of it. */ engine: number }
/** Sculpts a ball of its own, finer every time, until it gets slow. Nothing on the table is touched. */
export async function measure(core: Core, w: number, h: number, ratio: number, most: number, tell: (l: Speed[]) => void): Promise<Speed[]> {
  const canvas = document.createElement('canvas'); canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); const g = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!g) throw new Error('This device cannot draw things in space');
  const desk = new Desk(core), hand = new Hand(desk), paint = new Painter(g), cam = { ...HOME, round: 0, up: 0, far: 3.2 * Math.max(1, h / w) }, sight = sightOf(cam, w, h), host: Host = { sight, cam, look() {}, redraw() {} }, out: Speed[] = [], one = new Uint8Array(4), keys = { shift: false, ctrl: false, alt: false, button: 0, buttons: 1 }, rest = () => new Promise((r) => setTimeout(r, 20));
  const show = () => { const { view, proj } = parts(sight); g.viewport(0, 0, canvas.width, canvas.height); g.clearColor(0.13, 0.13, 0.13, 1); g.depthMask(true); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); paint.draw(desk.things.map((t) => ({ form: t.form, at: t.matrix, look: { ...desk.look, ...t.look } })), { view, proj, vp: sight.vp, eye: sight.eye, flat: sight.flat, w: canvas.width, h: canvas.height, ratio, dark: true, shading: 'solid' }, false); /* Reading a dot waits until the picture is there. */ g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one); };
  try {
    desk.add(new Thing('speed', 'Clay', core.form(startOf('ball').make(0.6, core)))); desk.set((t) => { t.brush = 'clay'; t.size = Math.min(w, h) * 0.09; t.lazy.on = false; });
    for (;;) {
      const n = desk.thing!.form.many, touch = (i: number) => { const a = i * 0.24, x = w / 2 + Math.cos(a) * Math.min(w, h) * 0.16, y = h / 2 + Math.sin(a * 1.3) * Math.min(w, h) * 0.16; return { x, y, press: 0.7, lean: [0, 0] as [number, number], twist: 0, time: i * 16, kind: 'pen' as const, ...rayAt(sight, x, y) }; };
      show(); show(); let t = performance.now(); for (let i = 0; i < 6; i++) show(); const still = (performance.now() - t) / 6, l: number[] = []; let engine = 0; hand.down(touch(0), keys, host); for (let i = 1; i <= 40; i++) { t = performance.now(); hand.move([touch(i)], keys, host); while (hand.work(1e9)); engine += performance.now() - t; show(); l.push(performance.now() - t); if (i % 10 === 0) await rest(); } hand.up(keys, host);
      l.sort((a, b) => a - b); out.push({ points: n, still, work: l.reduce((a, b) => a + b, 0) / l.length, slow: l[Math.floor(l.length * 0.95)], engine: engine / 40 }); tell([...out]); desk.past = []; if (out.at(-1)!.work > 90 || n * 4 > most) break; await rest(); desk.divide(); desk.dropLevels('lower'); desk.past = []; await rest();
    }
  } finally { desk.things.forEach((t) => t.free()); paint.free(); g.getExtension('WEBGL_lose_context')?.loseContext(); }
  return out;
}
/** The finest clay that still follows the hand with thirty pictures a second. */
export const smooth = (l: Speed[]) => l.filter((q) => q.work < 34).at(-1)?.points ?? 0;
