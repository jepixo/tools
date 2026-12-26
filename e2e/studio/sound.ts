/** What the tests measure sound with. None of it is taken from the studios, so that a fault of theirs cannot hide in here. */
export const wave = (b: Buffer) => { let at = 12, rate = 0, n = 2, from = 0, size = 0; while (at < b.length) { const id = b.toString('latin1', at, at + 4), long = b.readUInt32LE(at + 4); if (id === 'fmt ') { n = b.readUInt16LE(at + 10); rate = b.readUInt32LE(at + 12); if (b.readUInt16LE(at + 22) !== 32) throw new Error('Only for 32 bit float'); } if (id === 'data') { from = at + 8; size = Math.min(long, b.length - from); break; } at += 8 + long + (long & 1); } const count = Math.floor(size / 4 / n); return { rate, chans: Array.from({ length: n }, (_, c) => Float32Array.from({ length: count }, (_, i) => b.readFloatLE(from + (i * n + c) * 4))) }; };
export const level = (x: Float32Array) => Math.sqrt(x.reduce((a, v) => a + v * v, 0) / Math.max(1, x.length));
/** The pitch of a plain tone, from the middle of it. */
export const hz = (x: Float32Array, rate: number) => { const from = Math.floor(x.length * 0.25), to = Math.floor(x.length * 0.75); let up = 0; for (let i = from + 1; i < to; i++) if (x[i - 1] <= 0 && x[i] > 0) up++; return (up * rate) / (to - from); };
/** Loudness by the book (ITU-R BS.1770), for any sample rate. */
export function lufs(chans: Float32Array[], rate = 48000) {
  const run = (x: Float32Array, [b0, b1, b2, a1, a2]: number[]) => { const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y; };
  const shelf = () => { const q = 0.7071752369554196, k = Math.tan((Math.PI * 1681.974450955533) / rate), h = 10 ** (3.999843853973347 / 20), m = h ** 0.4996667741545416, a = 1 + k / q + k * k; return [(h + (m * k) / q + k * k) / a, (2 * (k * k - h)) / a, (h - (m * k) / q + k * k) / a, (2 * (k * k - 1)) / a, (1 - k / q + k * k) / a]; };
  const high = () => { const q = 0.5003270373238773, k = Math.tan((Math.PI * 38.13547087602444) / rate), a = 1 + k / q + k * k; return [1, -2, 1, (2 * (k * k - 1)) / a, (1 - k / q + k * k) / a]; };
  const long = Math.round(rate * 0.4), step = Math.round(rate * 0.1), k = chans.map((c) => run(run(c, shelf()), high())), blocks: number[] = [];
  for (let s = 0; s + long <= chans[0].length; s += step) blocks.push(k.reduce((sum, c) => { let e = 0; for (let i = s; i < s + long; i++) e += c[i] * c[i]; return sum + e / long; }, 0));
  const db = (e: number) => -0.691 + 10 * Math.log10(e), mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, loud = blocks.filter((e) => db(e) > -70), gate = db(mean(loud)) - 10; return db(mean(loud.filter((e) => db(e) > gate)));
}
