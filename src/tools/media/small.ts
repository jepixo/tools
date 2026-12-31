/* Kept apart from everything that needs a page, so that plain logic can use it, also in tests. */
export const uid = () => Math.random().toString(36).slice(2, 10);
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** The playhead. It moves on every frame, so only what shows it listens to it and the rest of the studio stays still. */
export class Clock {
  t = 0;
  private subs = new Set<() => void>();
  set(t: number) { if (t === this.t) return; this.t = t; this.subs.forEach((f) => f()); }
  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  get = () => this.t;
}
export function peaksOf(buffer: AudioBuffer, rate: number): Float32Array {
  const step = buffer.sampleRate / rate, out = new Float32Array(Math.ceil(buffer.length / step));
  for (let ch = 0; ch < Math.min(2, buffer.numberOfChannels); ch++) {
    const d = buffer.getChannelData(ch);
    for (let i = 0; i < out.length; i++) { let top = out[i]; for (let j = Math.floor(i * step), end = Math.min(d.length, Math.floor((i + 1) * step)); j < end; j++) { const v = Math.abs(d[j]); if (v > top) top = v; } out[i] = top; }
  }
  return out;
}
