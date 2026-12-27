import { deflateSync, crc32 } from 'node:zlib';
import type { Made } from './make-docs';

/* Photos whose every point is known, made on the spot. */
export type Paint = (x: number, y: number) => number[];
export function png(name: string, w: number, h: number, paint: Paint): Made {
  const rows = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, b, a = 255] = paint(x, y), i = y * (w * 4 + 1) + 1 + x * 4; rows[i] = r; rows[i + 1] = g; rows[i + 2] = b; rows[i + 3] = a; }
  const part = (id: string, d: Buffer) => { const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length); o.write(id, 4, 'latin1'); d.copy(o, 8); o.writeUInt32BE(crc32(o.subarray(4, d.length + 8)) >>> 0, d.length + 8); return o; }, head = Buffer.alloc(13); head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 6;
  return { name, bytes: Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(rows, { level: 1 })), part('IEND', Buffer.alloc(0))]) };
}
export const RED = [200, 40, 40], GREEN = [40, 170, 60], BLUE = [40, 60, 200];
/** Red, green, blue, and a strip from dark to bright grey. */
export const CARD = png('card.png', 300, 200, (x, y) => (y < 100 ? (x < 150 ? RED : GREEN) : x < 150 ? BLUE : Array(3).fill(20 + Math.round(((x - 150) / 149) * 215))));
/** A soft scene with detail everywhere, so that no effect passes over it unseen. */
export const SCENE: Paint = (x, y) => { const s = Math.sin(x / 9) * Math.cos(y / 7) * 40, d = Math.hypot(x - 220, y - 50) < 24 ? 90 : 0; return [110 + s + d + (y / 200) * 50, 120 - s * 0.6 + d + (x / 300) * 40, 150 + s * 0.4 - (y / 200) * 70 + d * 0.6].map((v) => Math.max(0, Math.min(255, Math.round(v)))); };
export const VIEW = png('view.png', 300, 200, SCENE);
/** One person in front of a green wall. */
export const WALL = png('wall.png', 300, 200, (x, y) => (Math.hypot(x - 150, y - 110) < 50 ? [220, 170, 140] : [30, 200, 60]));

/** A photo straight from a sensor: 16 bit values under a red, green, green, blue pattern. */
export function dng(name = 'sensor.dng', w = 64, h = 48, [r, g, b] = [30_000, 20_000, 9_000]): Made {
  const px = Buffer.alloc(w * h * 2); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) px.writeUInt16LE(y % 2 ? (x % 2 ? b : g) : x % 2 ? g : r, (y * w + x) * 2);
  const S = 3, L = 4, B = 1, R = 5, tags: [number, number, number, number[]][] = [[254, L, 1, [0]], [256, L, 1, [w]], [257, L, 1, [h]], [258, S, 1, [16]], [259, S, 1, [1]], [262, S, 1, [32803]], [273, L, 1, [0]], [277, S, 1, [1]], [278, L, 1, [h]], [279, L, 1, [px.length]], [33421, S, 2, [2, 2]], [33422, B, 4, [0, 1, 1, 2]], [50706, B, 4, [1, 4, 0, 0]], [50714, S, 1, [0]], [50717, L, 1, [65535]], [50728, R, 3, [1, 1, 1, 1, 1, 1]]];
  const more = 8 + 2 + tags.length * 12 + 4, head = Buffer.alloc(more + 24); head.write('II', 0); head.writeUInt16LE(42, 2); head.writeUInt32LE(8, 4); head.writeUInt16LE(tags.length, 8);
  tags.forEach(([id, type, n, v], i) => { const o = 10 + i * 12; head.writeUInt16LE(id, o); head.writeUInt16LE(type, o + 2); head.writeUInt32LE(n, o + 4); if (type === R) { head.writeUInt32LE(more, o + 8); v.forEach((x, k) => head.writeUInt32LE(x, more + k * 4)); } else if (id === 273) head.writeUInt32LE(head.length, o + 8); else v.forEach((x, k) => (type === B ? head.writeUInt8(x, o + 8 + k) : type === S ? head.writeUInt16LE(x, o + 8 + k * 2) : head.writeUInt32LE(x, o + 8))); });
  return { name, bytes: Buffer.concat([head, px]) };
}
/** A table of colours that makes each one its opposite. */
export const CUBE = { name: 'negative.cube', bytes: Buffer.from(`TITLE "Negative"\nLUT_3D_SIZE 2\n${[0, 1].flatMap((b) => [0, 1].flatMap((g) => [0, 1].map((r) => `${1 - r} ${1 - g} ${1 - b}`))).join('\n')}\n`) };
