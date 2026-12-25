import { Xvid, type Film4 } from './xvid';

const it = new Xvid();
/** One piece of the file goes in, and the pictures that can be shown now come out. Without data it gives the last one. */
self.onmessage = (e: MessageEvent<{ setup?: Uint8Array; data?: Uint8Array }>) => {
  const { setup, data } = e.data; let films: Film4[] = [], bad: string | undefined; try { if (setup) { it.setup(setup); return; } films = data ? it.feed(data) : it.flush(); } catch (x) { bad = x instanceof Error ? x.message : 'A damaged picture'; if (setup) return; }
  (self as unknown as { postMessage: (m: unknown, t: Transferable[]) => void }).postMessage({ films, bad, plan: !!it.plan }, films.map((f) => f.data.buffer as ArrayBuffer));
};
