/** Cutting and joining, in samples. */
/** What someone typed as a time: 75, 1:15 or 0:01:15.5. NaN when it is none. */
export function timeIn(s: string): number { const m = /^\s*(?:(?:(\d+):)?(\d+):)?(\d+(?:[.,]\d*)?|[.,]\d+)\s*s?\s*$/.exec(s); return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3].replace(',', '.')) : NaN; }
/** A time as it is typed. */
export function timeOut(t: number): string { const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = Math.floor((t % 60) * 100 + 1e-6) / 100, two = (n: number) => String(n).padStart(2, '0'); return `${h ? `${h}:${two(m)}` : m}:${s < 10 ? '0' : ''}${s.toFixed(2).replace(/\.?0+$/, '')}`; }

const like = (n: number, b: AudioBuffer, channels = b.numberOfChannels) => new AudioBuffer({ length: Math.max(1, n), numberOfChannels: channels, sampleRate: b.sampleRate });
/** Keeps the part between two times, or leaves it out. The seam of what is left out is made soft, so that it does not click. */
export function cutTo(b: AudioBuffer, from: number, to: number, out: boolean, fadeIn = 0, fadeOut = 0): AudioBuffer {
  const sr = b.sampleRate, a = Math.max(0, Math.min(b.length - 1, Math.round(from * sr))), z = Math.max(a + 1, Math.min(b.length, Math.round(to * sr))), soft = out ? Math.min(Math.round(sr * 0.008), a, b.length - z) : 0, n = out ? Math.max(1, b.length - (z - a) - soft) : z - a, o = like(n, b), i1 = Math.min(n, Math.round(fadeIn * sr)), o1 = Math.min(n, Math.round(fadeOut * sr));
  for (let c = 0; c < b.numberOfChannels; c++) {
    const d = o.getChannelData(c), s = b.getChannelData(c); if (!out) d.set(s.subarray(a, z)); else if (b.length - (z - a) > 0) { d.set(s.subarray(0, a)); d.set(s.subarray(z + soft), a); for (let i = 0; i < soft; i++) { const k = i / soft; d[a - soft + i] = s[a - soft + i] * Math.cos((k * Math.PI) / 2) + s[z + i] * Math.sin((k * Math.PI) / 2); } }
    for (let i = 0; i < i1; i++) d[i] *= i / i1; for (let i = 0; i < o1; i++) d[n - 1 - i] *= i / o1;
  }
  return o;
}
/** One after the other, at the rate of the first. `between` is a pause in seconds, or how long two sounds overlap when it is below 0. All have to come at the same rate. */
export function joined(list: AudioBuffer[], between: number, gains: number[] = []): AudioBuffer {
  const sr = list[0].sampleRate, channels = Math.min(2, Math.max(...list.map((b) => b.numberOfChannels))), gap = Math.max(0, Math.round(between * sr)), starts = [0], laps = [0];
  for (let i = 1; i < list.length; i++) { const lap = Math.min(Math.round(Math.max(0, -between) * sr), Math.floor(list[i - 1].length / 2), Math.floor(list[i].length / 2)); laps.push(lap); starts.push(starts[i - 1] + list[i - 1].length + gap - lap); }
  const o = like(starts[list.length - 1] + list[list.length - 1].length, list[0], channels);
  for (let c = 0; c < channels; c++) { const d = o.getChannelData(c); for (const [i, b] of list.entries()) { const s = b.getChannelData(Math.min(c, b.numberOfChannels - 1)), a = starts[i], g = gains[i] ?? 1, l1 = laps[i], l2 = laps[i + 1] ?? 0, n = b.length; for (let k = 0; k < n; k++) d[a + k] += s[k] * g * (k < l1 ? Math.sin(((k + 0.5) / l1) * (Math.PI / 2)) : 1) * (k >= n - l2 ? Math.cos(((k - (n - l2) + 0.5) / l2) * (Math.PI / 2)) : 1); } }
  return o;
}
