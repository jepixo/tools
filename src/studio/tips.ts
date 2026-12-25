import { newCanvas } from './assets';
import { SHAPES, drawShape } from './shapes';

/** The shapes a brush can have. Each is drawn once as a white stamp and coloured when it is used. */
export const TIPS: [string, string][] = [['round', 'Round'], ['square', 'Square'], ['slant', 'Slanted'], ['flat', 'Flat'], ['pencil', 'Pencil'], ['charcoal', 'Charcoal'], ['chalk', 'Chalk'], ['bristle', 'Bristles'], ['dry', 'Dry paint'], ['sponge', 'Sponge'], ['spray', 'Spray'], ['splat', 'Splashes'], ['cloud', 'Cloud'], ['hair', 'Hair'], ['dots', 'Dots'], ['leaf', 'Leaf'], ['grass', 'Grass'], ['star', 'Star'], ['spark', 'Spark'], ['triangle', 'Triangle'], ['ring', 'Ring'], ...SHAPES.map(([k, name]) => [k, name] as [string, string])];
/** Tips that would show a pattern if they always lay the same way. */
export const TUMBLES = new Set(['chalk', 'spray', 'star', 'charcoal', 'sponge', 'splat', 'cloud', 'dots', 'leaf', 'triangle']);

/** Random numbers that come out the same again for the same start, so that a stroke can be drawn anew. */
export function dice(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const TIP_MOST = 512;

export function makeTip(kind: string, r: number, hard: number): HTMLCanvasElement {
  const mine = kind.startsWith('own:') ? own.get(kind.slice(4)) : undefined, d = Math.max(3, Math.ceil(r * 2) + 2), c = newCanvas(d, d), g = c.getContext('2d')!, m = d / 2, R = dice(kind.length * 977 + 13), P = Math.PI * 2; g.fillStyle = g.strokeStyle = '#fff';
  if (mine) { const k = (r * 2) / Math.max(mine.canvas.width, mine.canvas.height), w = mine.canvas.width * k, h = mine.canvas.height * k; g.imageSmoothingQuality = 'high'; if (hard < 0.95) g.filter = `blur(${(1 - hard) * r * 0.2}px)`; g.drawImage(mine.canvas, m - w / 2, m - h / 2, w, h); return c; }
  const ball = () => { const h = Math.min(0.985, hard), q = g.createRadialGradient(m, m, 0, m, m, r); q.addColorStop(0, '#fff'); q.addColorStop(h, '#fff'); for (let i = 1; i < 6; i++) q.addColorStop(h + (1 - h) * (i / 6), `rgba(255,255,255,${(0.5 + 0.5 * Math.cos((i / 6) * Math.PI)).toFixed(3)})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, d, d); g.fillStyle = '#fff'; };
  const specks = (n: number, k: number, how: GlobalCompositeOperation, most = 1) => { g.globalCompositeOperation = how; for (let i = 0; i < n; i++) { const a = R() * P, q = Math.sqrt(R()) * r, s = k * (0.4 + R()); g.globalAlpha = R() * most; g.fillRect(m + Math.cos(a) * q - s / 2, m + Math.sin(a) * q - s / 2, s, s); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  const dot = (x: number, y: number, q: number) => { g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); };
  switch (kind) {
    case 'square': { if (hard < 0.98) g.filter = `blur(${(1 - hard) * r * 0.35}px)`; const s = r * (0.6 + 0.38 * hard); g.fillRect(m - s, m - s, s * 2, s * 2); break; }
    case 'slant': g.translate(m, m); g.rotate(-Math.PI / 4); g.scale(1, 0.22); g.translate(-m, -m); ball(); break;
    case 'flat': { if (hard < 0.98) g.filter = `blur(${(1 - hard) * r * 0.1}px)`; g.beginPath(); g.roundRect(m - r * 0.95, m - r * 0.17, r * 1.9, r * 0.34, r * 0.08); g.fill(); break; }
    case 'pencil': ball(); specks(260, Math.max(0.8, r / 9), 'destination-out', 0.9); break;
    case 'charcoal': g.translate(m, m); g.scale(1, 0.7); g.translate(-m, -m); ball(); specks(700, Math.max(0.8, r / 13), 'destination-out', 1); break;
    case 'chalk': ball(); specks(420, Math.max(0.7, r / 12), 'destination-out', 1); break;
    case 'bristle': for (let i = 0; i < 46; i++) { const x = (R() * 2 - 1) * 0.95, q = r * (0.02 + 0.05 * R()); g.globalAlpha = 0.35 + 0.65 * R(); dot(m + x * r, m + (R() - 0.5) * r * 0.28 * Math.sqrt(1 - x * x), Math.max(0.5, q)); } break;
    case 'dry': for (let i = 0; i < 90; i++) { const x = (R() * 2 - 1) * 0.98, h = Math.sqrt(1 - x * x) * r * (0.3 + 0.5 * R()); g.globalAlpha = 0.15 + 0.5 * R(); g.fillRect(m + x * r, m - h, Math.max(0.6, r * 0.03 * R() + r * 0.01), h * 2); } specks(300, Math.max(0.7, r / 16), 'destination-out', 0.9); break;
    case 'sponge': for (let i = 0; i < 60; i++) { const a = R() * P, q = Math.sqrt(R()) * r * 0.85; g.globalAlpha = 0.3 + 0.6 * R(); dot(m + Math.cos(a) * q, m + Math.sin(a) * q, r * (0.05 + 0.13 * R())); } specks(260, Math.max(0.8, r / 9), 'destination-out', 1); break;
    case 'spray': { const k = Math.max(0.5, r / 45); for (let i = 0; i < 190; i++) { const a = R() * P, q = Math.pow(R(), 0.7) * r * 0.98; g.globalAlpha = 0.3 + R() * 0.7; dot(m + Math.cos(a) * q, m + Math.sin(a) * q, k * (0.5 + R())); } break; }
    case 'splat': { dot(m, m, r * 0.33); for (let i = 0; i < 26; i++) { const a = R() * P, q = r * (0.25 + 0.68 * R()), s = r * (0.02 + 0.11 * R() * (1.1 - q / r)); dot(m + Math.cos(a) * q, m + Math.sin(a) * q, s); if (i % 3 === 0) { g.lineWidth = s * 0.8; g.beginPath(); g.moveTo(m, m); g.lineTo(m + Math.cos(a) * q, m + Math.sin(a) * q); g.stroke(); } } break; }
    case 'cloud': for (let i = 0; i < 34; i++) { const a = R() * P, q = R() * r * 0.55, s = r * (0.16 + 0.26 * R()), x = m + Math.cos(a) * q, y = m + Math.sin(a) * q, w = g.createRadialGradient(x, y, 0, x, y, s); w.addColorStop(0, 'rgba(255,255,255,.22)'); w.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = w; g.fillRect(0, 0, d, d); } break;
    case 'hair': for (let i = 0; i < 13; i++) dot(m + (R() * 2 - 1) * r * 0.95, m + (R() * 2 - 1) * r * 0.12, Math.max(0.45, r * 0.018)); break;
    case 'dots': for (let i = 0; i < 9; i++) { const a = (i / 9) * P + R(), q = i ? r * (0.35 + 0.5 * R()) : 0; dot(m + Math.cos(a) * q, m + Math.sin(a) * q, r * (0.06 + 0.12 * R())); } break;
    case 'leaf': g.beginPath(); g.moveTo(m - r, m); g.quadraticCurveTo(m - r * 0.1, m - r * 0.75, m + r, m); g.quadraticCurveTo(m - r * 0.1, m + r * 0.75, m - r, m); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = Math.max(0.6, r * 0.05); g.beginPath(); g.moveTo(m - r * 0.8, m); g.lineTo(m + r * 0.7, m); g.stroke(); break;
    case 'grass': for (let i = 0; i < 7; i++) { const x = m + (i - 3) * r * 0.16, t = (i - 3) * r * 0.24 + (R() - 0.5) * r * 0.3, h = r * (1.1 + 0.8 * R()); g.beginPath(); g.moveTo(x - r * 0.06, m + r * 0.95); g.quadraticCurveTo(x, m + r * 0.2, x + t, m + r * 0.95 - h); g.quadraticCurveTo(x + r * 0.08, m + r * 0.2, x + r * 0.06, m + r * 0.95); g.fill(); } break;
    case 'star': case 'spark': { const n = kind === 'star' ? 10 : 8, inn = kind === 'star' ? 0.42 : 0.14; g.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * P - Math.PI / 2, q = i % 2 ? r * inn : r * (kind === 'spark' && i % 4 ? 0.55 : 1); g.lineTo(m + Math.cos(a) * q, m + Math.sin(a) * q); } g.closePath(); g.fill(); break; }
    case 'triangle': g.beginPath(); for (let i = 0; i < 3; i++) { const a = (i / 3) * P - Math.PI / 2; g.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); } g.closePath(); g.fill(); break;
    case 'ring': g.lineWidth = Math.max(1, r * 0.16); g.beginPath(); g.arc(m, m, r * 0.88, 0, 7); g.stroke(); break;
    default: if (!drawShape(kind, g, m, r, hard, R)) ball();
  }
  return c;
}

/* ---------- tips made from pictures ---------- */
export interface OwnTip { id: string; name: string; canvas: HTMLCanvasElement; src: string }
const own = new Map<string, OwnTip>(), KEY = 'jpxo_image_tips'; let told: (() => void)[] = [];
export const onTips = (f: () => void) => { told.push(f); return () => { told = told.filter((x) => x !== f); }; };
export const ownTips = () => [...own.values()];
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify([...own.values()].map(({ id, name, src }) => ({ id, name, src })))); } catch { throw new Error('There is no room left to keep this brush.'); } finally { told.forEach((f) => f()); } };
if (typeof localStorage !== 'undefined') try { for (const t of JSON.parse(localStorage.getItem(KEY) ?? '[]') as OwnTip[]) { const i = new Image(); i.onload = () => { const c = newCanvas(i.width, i.height); c.getContext('2d')!.drawImage(i, 0, 0); own.set(t.id, { ...t, canvas: c }); told.forEach((f) => f()); }; i.src = t.src; } } catch { /* nothing kept */ }
/** Turns a picture into a tip. Without see-through parts its dark areas paint. */
export function addTip(name: string, from: HTMLCanvasElement): string | null {
  const k = Math.min(1, 256 / Math.max(from.width, from.height)), w = Math.max(1, Math.round(from.width * k)), h = Math.max(1, Math.round(from.height * k)), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true })!; g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, w, h); const im = g.getImageData(0, 0, w, h), d = im.data; let solid = true; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { solid = false; break; }
  let x0 = w, y0 = h, x1 = -1, y1 = -1; for (let i = 0; i < d.length; i += 4) { const dark = 1 - (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, a = solid ? dark * 255 : d[i + 3] * (0.25 + 0.75 * dark); d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = a; if (a > 12) { const p = i / 4, x = p % w, y = (p - x) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
  if (x1 < 0) return null; g.putImageData(im, 0, 0); const o = newCanvas(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d')!.drawImage(c, -x0, -y0); const id = Date.now().toString(36); own.set(id, { id, name, canvas: o, src: o.toDataURL('image/png') }); keep(); return `own:${id}`;
}
export const dropTip = (id: string) => { own.delete(id.replace('own:', '')); keep(); };

/* ---------- paper ---------- */
export const PAPERS: [string, string][] = [['', 'Smooth'], ['paper', 'Paper'], ['canvas', 'Canvas'], ['linen', 'Linen'], ['rough', 'Rough'], ['wood', 'Wood'], ['stipple', 'Dots'], ['lines', 'Lines'], ['halftone', 'Halftone']];
const papers = new Map<string, HTMLCanvasElement>();
/** A tile that is most opaque where the paper is highest. */
export function paperOf(kind: string, depth: number): HTMLCanvasElement {
  const key = `${kind}${depth.toFixed(2)}`, had = papers.get(key); if (had) return had; const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!, im = g.createImageData(S, S), R = dice(77), T = Math.PI * 2;
  const field = (n: number) => { const v = Array.from({ length: n * n }, R); return (x: number, y: number) => { const a = (x / S) * n, b = (y / S) * n, i = Math.floor(a), j = Math.floor(b), u = a - i, w = b - j, s = u * u * (3 - 2 * u), t = w * w * (3 - 2 * w), q = (p: number, o: number) => v[((o + n) % n) * n + ((p + n) % n)]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; }; }, a = field(128), b = field(48), e = field(12), long = field(64);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let v = 0; if (kind === 'canvas') v = 0.5 + 0.28 * Math.sin((x / S) * T * 32) * Math.sin((y / S) * T * 32) * 1.6 + (a(x, y) - 0.5) * 0.4; else if (kind === 'linen') v = 0.5 + 0.22 * Math.sin((x / S) * T * 64) + 0.22 * Math.sin((y / S) * T * 64) + (long(x, y * 0.25) - 0.5) * 0.5; else if (kind === 'rough') v = 0.15 + b(x, y) * 0.65 + e(x, y) * 0.35 + (a(x, y) - 0.5) * 0.4; else if (kind === 'wood') v = 0.5 + 0.35 * Math.sin((y / S) * T * 14 + e(x * 0.5, y) * 6) + (long(x * 0.12, y) - 0.5) * 0.5;
    else if (kind === 'stipple') { const u = (x % 8) - 3.5, w = (y % 8) - 3.5; v = 1.25 - Math.hypot(u, w) / 3.2; } else if (kind === 'lines') v = 0.5 + 0.6 * Math.sin(((x + y) / S) * T * 32); else if (kind === 'halftone') { const u = (x % 16) - 7.5, w = ((y + (Math.floor(x / 16) % 2) * 8) % 16) - 7.5; v = 1.5 - Math.hypot(u, w) / 5; } else v = a(x, y) * 0.6 + b(x, y) * 0.5;
    const i = (y * S + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = 255 * Math.min(1, Math.max(0, 1 - depth * 1.7 * Math.max(0, 0.78 - v)));
  }
  g.putImageData(im, 0, 0); if (papers.size > 24) papers.clear(); papers.set(key, c); return c;
}
