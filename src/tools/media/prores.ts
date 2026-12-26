/** Reads one ProRes picture: every kind from Proxy to 4444 XQ, whole or in two fields, with or without see-through parts. */
const WHOLE = [0, 1, 8, 9, 2, 3, 10, 11, 16, 17, 24, 25, 18, 19, 26, 27, 4, 5, 12, 20, 13, 6, 7, 14, 21, 28, 29, 22, 15, 23, 30, 31, 32, 33, 40, 48, 41, 34, 35, 42, 49, 56, 57, 50, 43, 36, 37, 44, 51, 58, 59, 52, 45, 38, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63];
const FIELDS = [0, 8, 1, 9, 16, 24, 17, 25, 2, 10, 3, 11, 18, 26, 19, 27, 32, 40, 33, 34, 41, 48, 56, 49, 42, 35, 43, 50, 57, 58, 51, 59, 4, 12, 5, 6, 13, 20, 28, 21, 14, 7, 15, 22, 29, 36, 44, 37, 30, 23, 31, 38, 45, 52, 60, 53, 46, 39, 47, 54, 61, 62, 55, 63];
const DC = [0x04, 0x28, 0x28, 0x4d, 0x4d, 0x70, 0x70], RUN = [6, 6, 5, 5, 4, 0x29, 0x29, 0x29, 0x29, 0x28, 0x28, 0x28, 0x28, 0x28, 0x28, 0x4c], LEVEL = [4, 0x0a, 5, 6, 4, 0x28, 0x28, 0x28, 0x28, 0x4c];

/** Reads bits from a stretch of bytes. Past its end there are only zeros. */
class Bits {
  at: number; end: number; private b: Uint8Array;
  constructor(b: Uint8Array, from: number, to: number) { this.b = b; this.at = from * 8; this.end = to * 8; }
  /** The next 32 bits, without moving on. */
  peek() { const p = this.at >> 3, s = this.at & 7, { b } = this, last = this.end >> 3, g = (i: number) => (i < last ? b[i] : 0), w = ((g(p) << 24) | (g(p + 1) << 16) | (g(p + 2) << 8) | g(p + 3)) >>> 0; return s ? ((w << s) | (g(p + 4) >> (8 - s))) >>> 0 : w; }
  get(n: number) { const v = this.peek() >>> (32 - n); this.at += n; return v; }
  code(book: number) {
    const w = this.peek(), q = Math.clz32(w), flip = book & 3, exp = (book >> 2) & 7, rice = book >> 5;
    if (q > flip) { const n = exp - flip + (q << 1); if (n > 31) throw new Error('A damaged picture'); this.at += n; return (w >>> (32 - n)) - (1 << exp) + ((flip + 1) << rice); }
    this.at += q + 1 + rice; return rice ? (q << rice) + ((w << (q + 1)) >>> (32 - rice)) : q;
  }
  done() { const left = this.end - this.at; return left <= 0 || (left < 32 && this.peek() === 0); }
}

const C = Array.from({ length: 8 }, (_, k) => Math.cos((k * Math.PI) / 16) / 2), H = Math.SQRT1_2 / 2, tmp = new Float32Array(64);
/** Eight numbers from waves back to steps. `s` lies between them in the list. */
function line(a: Float32Array, i: number, s: number, o: Float32Array, j: number, r: number) {
  const x0 = a[i], x1 = a[i + s], x2 = a[i + 2 * s], x3 = a[i + 3 * s], x4 = a[i + 4 * s], x5 = a[i + 5 * s], x6 = a[i + 6 * s], x7 = a[i + 7 * s];
  const p = (x0 + x4) * H, q = (x0 - x4) * H, u = x2 * C[2] + x6 * C[6], v = x2 * C[6] - x6 * C[2], e0 = p + u, e1 = q + v, e2 = q - v, e3 = p - u;
  const o0 = x1 * C[1] + x3 * C[3] + x5 * C[5] + x7 * C[7], o1 = x1 * C[3] - x3 * C[7] - x5 * C[1] - x7 * C[5], o2 = x1 * C[5] - x3 * C[1] + x5 * C[7] + x7 * C[3], o3 = x1 * C[7] - x3 * C[5] + x5 * C[3] - x7 * C[1];
  o[j] = e0 + o0; o[j + r] = e1 + o1; o[j + 2 * r] = e2 + o2; o[j + 3 * r] = e3 + o3; o[j + 4 * r] = e3 - o3; o[j + 5 * r] = e2 - o2; o[j + 6 * r] = e1 - o1; o[j + 7 * r] = e0 - o0;
}
function block(c: Float32Array, at: number, out: Float32Array, to: number, stride: number) {
  let flat = true; for (let i = 1; i < 64; i++) if (c[at + i]) { flat = false; break; }
  if (flat) { const v = c[at] / 8; for (let y = 0; y < 8; y++) out.fill(v, to + y * stride, to + y * stride + 8); return; }
  for (let y = 0; y < 8; y++) line(c, at + y * 8, 1, tmp, y * 8, 1); for (let x = 0; x < 8; x++) line(tmp, x, 8, out, to + x, stride);
}

export interface Shot { w: number; h: number; rgba: Uint8ClampedArray<ArrayBuffer>; /** Has see-through parts. */ clear: boolean }
/** Whether pictures of this kind can be see-through, from the first bytes of one. */
export const seeThrough = (d: Uint8Array) => (d[8 + 17] & 15) > 0;

export function prores(d: Uint8Array): Shot {
  const u16 = (p: number) => (d[p] << 8) | d[p + 1], u32 = (p: number) => ((d[p] << 24) | (d[p + 1] << 16) | (d[p + 2] << 8) | d[p + 3]) >>> 0; if (u32(4) !== 0x69637066) throw new Error('Not a ProRes picture');
  const F = 8, head = u16(F), w = u16(F + 8), h = u16(F + 10), kind = (d[F + 12] >> 2) & 3, full = d[F + 12] >> 6 === 3, deep = d[F + 17] & 15, flags = d[F + 19]; let q = F + 20;
  const table = () => { const l = Float32Array.from(d.subarray(q, q + 64)); q += 64; return l; }, my = flags & 2 ? table() : new Float32Array(64).fill(4), mc = flags & 1 ? table() : my;
  const across = (w + 15) >> 4, fields = kind ? 2 : 1, down = kind ? (h + 31) >> 5 : (h + 15) >> 4, W = across * 16, all = down * 16 * fields, cw = full ? W : W / 2, scan = kind ? FIELDS : WHOLE;
  const Y = new Float32Array(W * all), U = new Float32Array(cw * all), V = new Float32Array(cw * all), A = deep ? new Float32Array(W * all).fill(255) : undefined, coef = new Float32Array(64 * 32);

  const plane = (from: number, to: number, mbs: number, per: number, m: Float32Array, scale: number, out: Float32Array, start: number, stride: number, luma: boolean) => {
    const n = mbs * per, used = coef.fill(0, 0, n * 64), b = new Bits(d, from, to); if (to <= from) return;
    let code = b.code(0xb8), dc = (code >> 1) ^ -(code & 1), sign = 0; used[0] = dc; code = 5;
    for (let i = 1; i < n; i++) { code = b.code(DC[Math.min(code, 6)]); if (code) sign ^= -(code & 1); else sign = 0; dc += (((code + 1) >> 1) ^ sign) - sign; used[i * 64] = dc; }
    const bits = 31 - Math.clz32(n), top = n * 64; let run = 4, level = 2;
    for (let pos = n - 1; !b.done();) { run = b.code(RUN[Math.min(run, 15)]); pos += run + 1; if (pos >= top) break; level = b.code(LEVEL[Math.min(level, 9)]) + 1; used[(pos & (n - 1)) * 64 + scan[pos >> bits]] = b.get(1) ? -level : level; }
    for (let i = 0; i < n; i++) for (let k = 0; k < 64; k++) used[i * 64 + k] *= (m[k] * scale) / 16; // In steps of 8 bits: a quarter for 10 bits, and a quarter again.
    for (let i = 0; i < n; i++) { const mb = Math.floor(i / per), k = i % per, x = per === 2 ? mb * 8 : mb * 16 + (luma ? k & 1 : k >> 1) * 8, y = per === 2 ? k * 8 : (luma ? k >> 1 : k & 1) * 8; block(used, i * 64, out, start + x + y * stride, stride); }
  };
  const holes = (from: number, to: number, mbs: number, start: number, stride: number) => {
    const b = new Bits(d, from, to), n = deep === 1 ? 8 : 16, small = deep === 1 ? 4 : 7, mask = (1 << n) - 1, wide = mbs * 16, total = wide * 16; let v = mask, i = 0;
    const put = () => { if (i < total) A![start + (i % wide) + Math.floor(i / wide) * stride] = deep === 1 ? v : v / 257; i++; };
    while (i < total) { do { if (b.get(1)) v = (v + b.get(n)) & mask; else { const x = b.get(small), size = (x + 2) >> 1; v = (v + (x & 1 ? -size : size)) & mask; } put(); } while (i < total && b.at < b.end && b.get(1)); if (i >= total) break; let many = b.get(4); if (!many) many = b.get(11); if (!many && b.at >= b.end) break; while (many-- > 0) put(); }
  };

  let pic = F + head;
  for (let f = 0; f < fields; f++) {
    const size = u32(pic + 1), most = 1 << (d[pic + 7] >> 4); let list = pic + (d[pic] >> 3), widths: number[] = []; const second = fields === 2 && (kind === 1 ? f : 1 - f), step = fields;
    for (let x = 0; x < across;) { let n = most; while (across - x < n) n >>= 1; widths.push(n); x += n; }
    let at = list + widths.length * down * 2;
    for (let y = 0; y < down; y++) for (let k = 0, x = 0; k < widths.length; x += widths[k++]) {
      const n = widths[k], long = u16(list), hs = d[at] >> 3, qs = Math.min(224, Math.max(1, d[at + 1])), scale = qs > 128 ? (qs - 96) << 2 : qs, a = u16(at + 2), b = u16(at + 4), rest = long - hs - a - b, c = hs > 7 ? u16(at + 6) : rest, p = at + hs, row = y * 16 * step + (second ? 1 : 0); list += 2;
      plane(p, p + a, n, 4, my, scale, Y, row * W + x * 16, W * step, true); const cx = row * cw + x * (full ? 16 : 8);
      plane(p + a, p + a + b, n, full ? 4 : 2, mc, scale, U, cx, cw * step, false); plane(p + a + b, p + a + b + c, n, full ? 4 : 2, mc, scale, V, cx, cw * step, false);
      if (A && rest > c) holes(p + a + b + c, at + long, n, row * W + x * 16, W * step); at += long;
    }
    pic += size; widths = [];
  }

  // The colours of film are kept as brightness and two differences. 16 to 235 is black to white.
  const m = d[F + 16], [kr, kb] = m === 9 || m === 10 ? [0.2627, 0.0593] : m === 6 || m === 5 || (m !== 1 && h < 720) ? [0.299, 0.114] : [0.2126, 0.0722], kg = 1 - kr - kb, g1 = 255 / 219, g2 = 255 / 112, rv = (1 - kr) * g2, bu = (1 - kb) * g2, gu = (-(1 - kb) * kb * g2) / kg, gv = (-(1 - kr) * kr * g2) / kg, rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
    let u: number, v: number; if (full) { u = U[y * cw + x]; v = V[y * cw + x]; } else { const i = y * cw + (x >> 1); u = U[i]; v = V[i]; if (x & 1 && (x >> 1) + 1 < cw) { u = (u + U[i + 1]) / 2; v = (v + V[i + 1]) / 2; } }
    const l = (Y[y * W + x] + 112) * g1; rgba[o] = l + rv * v; rgba[o + 1] = l + gu * u + gv * v; rgba[o + 2] = l + bu * u; rgba[o + 3] = A ? A[y * W + x] : 255;
  }
  return { w, h, rgba, clear: !!A };
}
