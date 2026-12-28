/** Checksums that take a file bit by bit, so its size does not matter. */
export const HASHES = ['MD5', 'SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;
export type HashName = (typeof HASHES)[number];
interface Hash { block: number; add: (b: Uint8Array) => void; end: () => Uint8Array }

/** Cuts what comes in into blocks and puts the length at the end, as all of these want it. */
function feed(block: number, step: (b: Uint8Array, at: number) => void, big: boolean): { add: (b: Uint8Array) => void; close: () => void } {
  const rest = new Uint8Array(block); let have = 0, total = 0;
  const add = (b: Uint8Array) => { total += b.length; let i = 0; if (have) { const n = Math.min(block - have, b.length); rest.set(b.subarray(0, n), have); have += n; i = n; if (have < block) return; step(rest, 0); have = 0; } for (; i + block <= b.length; i += block) step(b, i); rest.set(b.subarray(i)); have = b.length - i; };
  const close = () => {
    const size = block === 128 ? 16 : 8, pad = new Uint8Array((have + 1 + size > block ? 2 : 1) * block - have); pad[0] = 0x80; const bits = [Math.floor(total / 0x20000000), (total << 3) >>> 0], v = new DataView(pad.buffer), at = pad.length - 8;
    if (big) { v.setUint32(at, bits[0]); v.setUint32(at + 4, bits[1]); } else { v.setUint32(at, bits[1], true); v.setUint32(at + 4, bits[0], true); } add(pad);
  };
  return { add, close };
}
const bytesOf = (w: ArrayLike<number>, n: number, little = false) => { const out = new Uint8Array(n), v = new DataView(out.buffer); for (let i = 0; i < n / 4; i++) v.setUint32(i * 4, w[i] >>> 0, little); return out; };

const MD_K = Int32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) | 0), MD_R = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
function md5(): Hash {
  const s = new Int32Array([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476]), x = new Int32Array(16);
  const step = (m: Uint8Array, at: number) => {
    for (let i = 0; i < 16; i++, at += 4) x[i] = m[at] | (m[at + 1] << 8) | (m[at + 2] << 16) | (m[at + 3] << 24);
    let a = s[0], b = s[1], c = s[2], d = s[3];
    for (let i = 0; i < 64; i++) {
      const q = i >> 4, f = q === 0 ? (b & c) | (~b & d) : q === 1 ? (d & b) | (~d & c) : q === 2 ? b ^ c ^ d : c ^ (b | ~d), g = q === 0 ? i : q === 1 ? (5 * i + 1) & 15 : q === 2 ? (3 * i + 5) & 15 : (7 * i) & 15, r = MD_R[q * 4 + (i & 3)], t = (a + f + MD_K[i] + x[g]) | 0;
      a = d; d = c; c = b; b = (b + ((t << r) | (t >>> (32 - r)))) | 0;
    }
    s[0] += a; s[1] += b; s[2] += c; s[3] += d;
  };
  const f = feed(64, step, false); return { block: 64, add: f.add, end: () => { f.close(); return bytesOf(s, 16, true); } };
}
function sha1(): Hash {
  const s = new Int32Array([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]), w = new Int32Array(80);
  const step = (m: Uint8Array, at: number) => {
    for (let i = 0; i < 16; i++, at += 4) w[i] = (m[at] << 24) | (m[at + 1] << 16) | (m[at + 2] << 8) | m[at + 3]; for (let i = 16; i < 80; i++) { const n = w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]; w[i] = (n << 1) | (n >>> 31); }
    let a = s[0], b = s[1], c = s[2], d = s[3], e = s[4];
    for (let i = 0; i < 80; i++) { const f = i < 20 ? ((b & c) | (~b & d)) + 0x5a827999 : i < 40 ? (b ^ c ^ d) + 0x6ed9eba1 : i < 60 ? ((b & c) | (b & d) | (c & d)) + 0x8f1bbcdc : (b ^ c ^ d) + 0xca62c1d6, t = (((a << 5) | (a >>> 27)) + f + e + w[i]) | 0; e = d; d = c; c = (b << 30) | (b >>> 2); b = a; a = t; }
    s[0] += a; s[1] += b; s[2] += c; s[3] += d; s[4] += e;
  };
  const f = feed(64, step, true); return { block: 64, add: f.add, end: () => { f.close(); return bytesOf(s, 20); } };
}
/** The first bits behind the point of the roots of the first primes: where the SHA-2 constants come from. */
const PRIMES = (() => { const out: number[] = []; for (let n = 2; out.length < 80; n++) if (out.every((p) => n % p)) out.push(n); return out; })();
function root(p: number, cube: boolean): bigint { const n = BigInt(p) << (cube ? 192n : 128n); let lo = 0n, hi = 1n << 70n; while (lo < hi) { const m = (lo + hi + 1n) >> 1n; if ((cube ? m * m * m : m * m) <= n) lo = m; else hi = m - 1n; } return lo & 0xffffffffffffffffn; }
const K64 = PRIMES.map((p) => root(p, true)), K = Int32Array.from(K64.slice(0, 64), (k) => Number(k >> 32n) | 0), KH = Int32Array.from(K64, (k) => Number(k >> 32n) | 0), KL = Int32Array.from(K64, (k) => Number(k & 0xffffffffn) | 0);
function sha256(): Hash {
  const s = Int32Array.from(PRIMES.slice(0, 8), (p) => Number(root(p, false) >> 32n) | 0), w = new Int32Array(64);
  const step = (m: Uint8Array, at: number) => {
    for (let i = 0; i < 16; i++, at += 4) w[i] = (m[at] << 24) | (m[at + 1] << 16) | (m[at + 2] << 8) | m[at + 3];
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + w[i - 7] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10))) | 0; }
    let a = s[0], b = s[1], c = s[2], d = s[3], e = s[4], f = s[5], g = s[6], h = s[7];
    for (let i = 0; i < 64; i++) { const t = (h + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, u = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0; h = g; g = f; f = e; e = (d + t) | 0; d = c; c = b; b = a; a = (t + u) | 0; }
    s[0] += a; s[1] += b; s[2] += c; s[3] += d; s[4] += e; s[5] += f; s[6] += g; s[7] += h;
  };
  const f = feed(64, step, true); return { block: 64, add: f.add, end: () => { f.close(); return bytesOf(s, 32); } };
}
/** SHA-384 and SHA-512: 64-bit sums in two halves each. */
function sha512(size: 48 | 64): Hash {
  const first = PRIMES.slice(size === 48 ? 8 : 0, size === 48 ? 16 : 8).map((p) => root(p, false)), sh = Int32Array.from(first, (v) => Number(v >> 32n) | 0), sl = Int32Array.from(first, (v) => Number(v & 0xffffffffn) | 0), wh = new Int32Array(80), wl = new Int32Array(80);
  const step = (m: Uint8Array, at: number) => {
    for (let i = 0; i < 16; i++, at += 8) { wh[i] = (m[at] << 24) | (m[at + 1] << 16) | (m[at + 2] << 8) | m[at + 3]; wl[i] = (m[at + 4] << 24) | (m[at + 5] << 16) | (m[at + 6] << 8) | m[at + 7]; }
    for (let i = 16; i < 80; i++) {
      const xh = wh[i - 15], xl = wl[i - 15], yh = wh[i - 2], yl = wl[i - 2];
      const ah = ((xh >>> 1) | (xl << 31)) ^ ((xh >>> 8) | (xl << 24)) ^ (xh >>> 7), al = ((xl >>> 1) | (xh << 31)) ^ ((xl >>> 8) | (xh << 24)) ^ ((xl >>> 7) | (xh << 25)), bh = ((yh >>> 19) | (yl << 13)) ^ ((yl >>> 29) | (yh << 3)) ^ (yh >>> 6), bl = ((yl >>> 19) | (yh << 13)) ^ ((yh >>> 29) | (yl << 3)) ^ ((yl >>> 6) | (yh << 26));
      const lo = (al >>> 0) + (wl[i - 7] >>> 0) + (bl >>> 0) + (wl[i - 16] >>> 0); wl[i] = lo; wh[i] = ah + wh[i - 7] + bh + wh[i - 16] + Math.floor(lo / 2 ** 32);
    }
    let ah = sh[0], al = sl[0], bh = sh[1], bl = sl[1], ch = sh[2], cl = sl[2], dh = sh[3], dl = sl[3], eh = sh[4], el = sl[4], fh = sh[5], fl = sl[5], gh = sh[6], gl = sl[6], hh = sh[7], hl = sl[7];
    for (let i = 0; i < 80; i++) {
      const s1h = ((eh >>> 14) | (el << 18)) ^ ((eh >>> 18) | (el << 14)) ^ ((el >>> 9) | (eh << 23)), s1l = ((el >>> 14) | (eh << 18)) ^ ((el >>> 18) | (eh << 14)) ^ ((eh >>> 9) | (el << 23));
      const tl = (hl >>> 0) + (s1l >>> 0) + (((el & fl) ^ (~el & gl)) >>> 0) + (KL[i] >>> 0) + (wl[i] >>> 0), th = (hh + s1h + ((eh & fh) ^ (~eh & gh)) + KH[i] + wh[i] + Math.floor(tl / 2 ** 32)) | 0, t0 = tl | 0;
      const s0h = ((ah >>> 28) | (al << 4)) ^ ((al >>> 2) | (ah << 30)) ^ ((al >>> 7) | (ah << 25)), s0l = ((al >>> 28) | (ah << 4)) ^ ((ah >>> 2) | (al << 30)) ^ ((ah >>> 7) | (al << 25)), ul = (s0l >>> 0) + (((al & bl) ^ (al & cl) ^ (bl & cl)) >>> 0), uh = (s0h + ((ah & bh) ^ (ah & ch) ^ (bh & ch)) + Math.floor(ul / 2 ** 32)) | 0, u0 = ul | 0;
      hh = gh; hl = gl; gh = fh; gl = fl; fh = eh; fl = el; const e = (dl >>> 0) + (t0 >>> 0); eh = (dh + th + Math.floor(e / 2 ** 32)) | 0; el = e | 0; dh = ch; dl = cl; ch = bh; cl = bl; bh = ah; bl = al; const a = (t0 >>> 0) + (u0 >>> 0); ah = (th + uh + Math.floor(a / 2 ** 32)) | 0; al = a | 0;
    }
    const v = [ah, al, bh, bl, ch, cl, dh, dl, eh, el, fh, fl, gh, gl, hh, hl]; for (let i = 0; i < 8; i++) { const lo = (sl[i] >>> 0) + (v[i * 2 + 1] >>> 0); sh[i] = sh[i] + v[i * 2] + Math.floor(lo / 2 ** 32); sl[i] = lo; }
  };
  const f = feed(128, step, true); return { block: 128, add: f.add, end: () => { f.close(); const w = new Int32Array(16); for (let i = 0; i < 8; i++) { w[i * 2] = sh[i]; w[i * 2 + 1] = sl[i]; } return bytesOf(w, size); } };
}
export const start = (name: HashName): Hash => (name === 'MD5' ? md5() : name === 'SHA-1' ? sha1() : name === 'SHA-256' ? sha256() : sha512(name === 'SHA-384' ? 48 : 64));
/** The same with a key mixed in (HMAC), as servers sign things. */
export function keyed(name: HashName, key: Uint8Array): Hash {
  const inner = start(name), outer = start(name), k = new Uint8Array(inner.block); k.set(key.length > inner.block ? (() => { const h = start(name); h.add(key); return h.end(); })() : key);
  inner.add(k.map((b) => b ^ 0x36)); return { block: inner.block, add: inner.add, end: () => { outer.add(k.map((b) => b ^ 0x5c)); outer.add(inner.end()); return outer.end(); } };
}
export const hex = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
/** Which of them somebody's checksum is, whatever stands around it: capitals, colons, or the file's name behind it. */
export const matching = (all: Partial<Record<HashName, string>>, given: string) => { const words = given.toLowerCase().replace(/(?<=\b[0-9a-f]{2}):(?=[0-9a-f]{2}\b)/g, '').split(/[^0-9a-f]+/); return HASHES.find((h) => all[h] && words.includes(all[h]!)) ?? null; };
