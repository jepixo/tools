/** The two kinds of small sound that old cameras and recorders put in AVI and WAV files. No browser plays them, so they are made into plain 16-bit sound here. */
const STEPS = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
const ADAPT = [230, 230, 230, 230, 307, 409, 512, 614, 768, 614, 512, 409, 307, 230, 230, 230], ONE = [256, 512, 0, 192, 240, 460, 392], TWO = [0, -256, 0, 64, 0, -208, -232];
const clip = (v: number) => (v < -32768 ? -32768 : v > 32767 ? 32767 : v);
export const IMA = 0x11, MICROSOFT = 2;

/** Unpacks whole blocks. A block cut short at the end gives what is in it. */
export function unpacked(d: Uint8Array, tag: number, ch: number, block: number): Int16Array<ArrayBuffer> {
  const v = new DataView(d.buffer, d.byteOffset, d.byteLength), head = ch * (tag === IMA ? 4 : 7), per = (size: number) => (size < head ? 0 : tag === IMA ? 1 + Math.floor((size - head) / (4 * ch)) * 8 : 2 + Math.floor(((size - head) * 2) / ch)), whole = Math.floor(d.length / block), out = new Int16Array((whole * per(block) + per(d.length - whole * block)) * ch); let o = 0;
  for (let at = 0; at < d.length; at += block) {
    const size = Math.min(block, d.length - at), n = per(size); if (!n) break;
    if (tag === IMA) for (let c = 0; c < ch; c++) {
      let now = v.getInt16(at + c * 4, true), k = Math.min(88, d[at + c * 4 + 2]); out[o + c] = now;
      for (let i = 0; i < n - 1; i++) { const byte = d[at + head + (i >> 3) * 4 * ch + c * 4 + ((i & 7) >> 1)], x = i & 1 ? byte >> 4 : byte & 15, s = STEPS[k], by = (s >> 3) + (x & 1 ? s >> 2 : 0) + (x & 2 ? s >> 1 : 0) + (x & 4 ? s : 0); now = clip(x & 8 ? now - by : now + by); k = Math.max(0, Math.min(88, k + (x & 4 ? ((x & 3) + 1) * 2 : -1))); out[o + (i + 1) * ch + c] = now; }
    } else for (let c = 0; c < ch; c++) {
      const kind = Math.min(6, d[at + c]); let step = v.getInt16(at + ch + c * 2, true), a = v.getInt16(at + ch * 3 + c * 2, true), b = v.getInt16(at + ch * 5 + c * 2, true); out[o + c] = b; out[o + ch + c] = a;
      for (let i = 0; i < n - 2; i++) { const j = i * ch + c, byte = d[at + head + (j >> 1)], x = j & 1 ? byte & 15 : byte >> 4, now = clip(((a * ONE[kind] + b * TWO[kind]) >> 8) + (x > 7 ? x - 16 : x) * step); step = Math.max(16, (ADAPT[x] * step) >> 8); b = a; a = now; out[o + (i + 2) * ch + c] = now; }
    }
    o += n * ch;
  }
  return out;
}
