import { MOVE, Mixer, whole } from './mix';

/* Small pictures of the ways from one shot to the next. Each is the way itself, stopped on the go between two plain pictures. */
const W = 160, H = 90, done = new Map<string, string>(); let mixer: Mixer | undefined, two: HTMLCanvasElement[] = [], left = 0;
const plain = (a: string, b: string, c: string) => { const x = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = x.getContext('2d')!; g.fillStyle = a; g.fillRect(0, 0, W, H); g.fillStyle = b; g.beginPath(); g.arc(W / 2, H * 0.42, 17, 0, 7); g.fill(); g.beginPath(); g.arc(W / 2, H * 1.12, 36, 0, 7); g.fill(); g.fillStyle = c; g.fillRect(12, 70, 44, 7); return x; };
function portrait(id: string): string | undefined {
  const had = done.get(id); if (had) return had; if (typeof document === 'undefined') return undefined; mixer ??= new Mixer(); if (!two.length) two = [plain('#3f86c8', '#dcebf7', '#ffffff'), plain('#e0a030', '#fff1d2', '#252525')];
  const out = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = out.getContext('2d')!;
  // A move shows the same person in both places.
  if (id === MOVE.id) { g.fillStyle = '#3c3c3c'; g.fillRect(0, 0, W, H); for (const [x, y, k, a] of [[0, 0, 1, 0.28], [0.2, 0.14, 0.78, 0.55], [0.44, 0.36, 0.5, 1]]) { g.globalAlpha = a; g.drawImage(two[0], x * W + 6, y * H + 3, W * k * 0.92, H * k * 0.92); } g.globalAlpha = 1; }
  else { if (!mixer.works) return undefined; mixer.sized(W, H); try { mixer.draw(whole(two[0], 1), whole(two[1], 1), id, id === 'cut' ? 1 : id === 'black' ? 0.2 : id === 'white' ? 0.42 : id === 'glitch' ? 0.45 : 0.5, []); } catch (e) { console.warn(e); return undefined; } g.drawImage(mixer.canvas, 0, 0); if (id === 'cut') g.drawImage(two[0], 0, 0, W / 2, H, 0, 0, W / 2, H); }
  const url = out.toDataURL('image/webp', 0.8); done.set(id, url); clearTimeout(left); left = window.setTimeout(() => { mixer?.quit(); mixer = undefined; }, 3000); return url;
}

const queue: [string, (url: string) => void][] = []; let busy = 0;
/** Gives the small picture of a way, now if it is there and otherwise soon. They are made one at a time, so that a show that is running never waits for them. */
export function portrayed(id: string, on: (url: string) => void): string | undefined {
  const had = done.get(id); if (had) return had; queue.push([id, on]); mixer ??= new Mixer(); mixer.ready(id); clearTimeout(left);
  const go = () => { const x = queue.shift(); if (!x) { busy = 0; return; } const url = portrait(x[0]); if (url) x[1](url); busy = window.setTimeout(go, 40); }; if (!busy) busy = window.setTimeout(go, 120); return undefined;
}
