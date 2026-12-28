/* What can be told from a recording by listening to it: its pitch, where it hits, and how fast it goes. */

/** The pitch of a sound as a key, if it has a clear one. Compares the loudest stretch with itself, moved along bit by bit. */
export function pitchOf(b: AudioBuffer): number | undefined {
  const d = b.getChannelData(0), sr = b.sampleRate, by = Math.max(1, Math.floor(sr / 12000)), rate = sr / by, n = Math.min(4096, Math.floor(d.length / by / 2)); if (n < 400) return undefined;
  let best = 0, top = 0; for (let s = Math.floor(sr * 0.02); s + n * 2 * by < d.length; s += Math.max(n * by >> 1, 1)) { let e = 0; for (let i = 0; i < n; i += 4) e += d[s + i * by] ** 2; if (e > top) { top = e; best = s; } if (s > sr * 6) break; } if (top < 1e-4) return undefined;
  const x = new Float32Array(n * 2); for (let i = 0; i < x.length; i++) { let v = 0; for (let k = 0; k < by; k++) v += d[best + i * by + k] ?? 0; x[i] = v / by; }
  const most = Math.min(n - 1, Math.floor(rate / 40)), least = Math.max(3, Math.floor(rate / 2000)), diff = new Float32Array(most + 1); let sum = 0, at = -1; diff[0] = 1;
  for (let t = 1; t <= most; t++) { let v = 0; for (let i = 0; i < n; i++) { const q = x[i] - x[i + t]; v += q * q; } sum += v; diff[t] = sum ? (v * t) / sum : 1; }
  for (let t = least; t < most; t++) if (diff[t] < 0.18) { while (t + 1 < most && diff[t + 1] < diff[t]) t++; at = t; break; } if (at < 0) return undefined;
  const a = diff[at - 1], c = diff[at], e = diff[at + 1], f = rate / (at + (a - e) / (2 * (a - 2 * c + e) || 1)); return Math.round(69 + 12 * Math.log2(f / 440));
}
/** Moments at which something hits, in seconds from the start of the stretch. */
export function hits(b: AudioBuffer, from = 0, to = b.duration, close = 0.07): number[] {
  const d = b.getChannelData(0), sr = b.sampleRate, hop = Math.round(sr * 0.005), a = Math.floor(from * sr), n = Math.floor((Math.min(to, b.duration) * sr - a) / hop), e = new Float32Array(Math.max(0, n)); let was = 0;
  for (let i = 0; i < n; i++) { let v = 0; for (let j = 0; j < hop; j++) { const x = d[a + i * hop + j], q = x - was * 0.9; was = x; v += q * q; } e[i] = Math.log10(v / hop + 1e-9); }
  const rise = e.map((v, i) => Math.max(0, v - Math.max(e[i - 1] ?? -9, e[i - 2] ?? -9, e[i - 3] ?? -9))), out: number[] = [], top = Math.max(...e, -9);
  for (let i = 0; i < n; i++) if (rise[i] > 0.42 && e[i] > top - 3 && rise[i] >= Math.max(...rise.slice(Math.max(0, i - 4), i + 5)) && (!out.length || i * 0.005 - out[out.length - 1] > close)) out.push(i * 0.005); return out;
}
/** Cuts a stretch where it hits, into no more than so many pieces. */
export function chopped(b: AudioBuffer, from: number, to: number, most: number): AudioBuffer[] {
  let at = hits(b, from, to); if (at.length < 2) at = Array.from({ length: Math.min(most, 8) }, (_, i) => ((to - from) * i) / Math.min(most, 8)); at = at.slice(0, most); const sr = b.sampleRate;
  return at.map((t, i) => { const a = Math.max(0, Math.floor((from + t - 0.003) * sr)), z = Math.floor(Math.min(to, from + (at[i + 1] ?? to - from)) * sr), out = new AudioBuffer({ length: Math.max(1, z - a), numberOfChannels: b.numberOfChannels, sampleRate: sr }), fade = Math.min(200, (z - a) >> 2); for (let c = 0; c < b.numberOfChannels; c++) { const d = out.getChannelData(c); d.set(b.getChannelData(c).subarray(a, z)); for (let k = 0; k < fade; k++) d[d.length - 1 - k] *= k / fade; } return out; });
}
/** How many beats a minute a loop has, if it can be told: the length has to come out as whole bars. */
export function tempoOf(b: AudioBuffer): number | undefined {
  const h = hits(b); if (h.length < 4) return undefined; let best = 0, score = 0; for (let bpm = 70; bpm <= 180; bpm += 0.25) { const q = 15 / bpm; let s = 0; for (const t of h) { const x = (t - h[0]) / q; s += Math.max(0, 1 - Math.abs(x - Math.round(x)) * 4) * (Math.round(x) % 4 === 0 ? 1.4 : 1); } const bars = b.duration / (240 / bpm); if (Math.abs(bars - Math.round(bars)) < 0.012 && Math.round(bars) > 0) s *= 1.35; if (s > score) { score = s; best = bpm; } } return score > h.length * 0.85 ? Math.round(best * 100) / 100 : undefined;
}
