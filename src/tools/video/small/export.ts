import { EMPTY } from '../../audio/mixer';
import { Engine, formats, type Job } from '../engine';
import { canFilm } from '../film';
import { shortOf, sizeOf, type Asset, type Project } from '../model';
import { Reels } from '../sound';

export type Ext = 'mp4' | 'webm';
export interface Order { project: Project; assets: Map<string, Asset>; fps: number; /** Pixels on the short side, or nothing for as many as the project has. */ short?: number; ext: Ext; bits?: number; weight: number; silent?: boolean; clear?: boolean }
export type Tell = (part: number) => void;
/** Bits for each point of each picture. */
export const WEIGHT = { small: 0.06, good: 0.13, best: 0.3 };
/** The largest picture H.264 has a level for. */
const LONG = 4096, POINTS = 4096 * 2304;
/** Size of the finished picture, no larger than can be written. */
export function finished(p: Project, short = 0): { short: number; w: number; h: number } { const want = short || shortOf(p), { w, h } = sizeOf(p, want, 1e6), k = Math.min(1, LONG / Math.max(w, h), Math.sqrt(POINTS / (w * h))), s = k < 1 ? Math.floor(want * k) : want; return { short: s, ...sizeOf(p, s) }; }
const pause = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/** Writes the files of one small tool with an engine of its own, so that the player stays as it is meanwhile. */
export class Writer {
  private e = new Engine(new Reels()); private off = false; private from = 0;
  constructor(private o: Order, private tell: Tell) { this.e.load(o.project, o.assets, EMPTY); }
  get gone() { return this.off; }
  stop() { this.off = true; this.e.cancel(); }
  close() { this.e.clear(); this.e.dispose(); }
  /** One job, told as the stretch from `a` to `b` of all there is to do. */
  private async run(job: Omit<Job, 'short'> & { short: number }, a = 0, b = 1): Promise<Blob | null> {
    if (this.off) return null; const from = job.from ?? 0, to = job.to ?? 0; let was = 0; this.from = from;
    const sub = this.e.clock.sub(() => { const now = performance.now(); if (!this.e.exporting || now - was < 90) return; was = now; this.tell(a + (b - a) * Math.min(1, Math.max(0, (this.e.clock.t - this.from) / Math.max(1e-3, to - from)))); });
    try { const blob = await this.e.film(job); return this.off ? null : blob; } finally { sub(); }
  }
  /** A film. Where a picture is too small for the browser's encoder it is written larger. */
  async film(from: number, to: number, a = 0, b = 1, bits?: number): Promise<Blob | null> {
    const { project, fps, ext, weight, silent, clear } = this.o; let { short, w, h } = finished(project, this.o.short); const want = () => ({ ext, w, h, fps, bits: Math.round(bits ?? this.o.bits ?? Math.max(150_000, w * h * fps * weight)), clear });
    let can = await canFilm(want()); for (let i = 0; i < 5 && !can && short < 240; i++) { ({ short, w, h } = finished(project, short * 2)); can = await canFilm(want()); }
    if (can) return this.run({ what: 'video', ext, short, fps, bits: want().bits, from, to, silent, clear }, a, b);
    // Without an encoder the film is played once and recorded, which only works from its start to its end.
    const mime = formats().find((x) => x.ext === ext)?.mime; if (!mime || clear || from > 0.01 || Math.abs(to - this.total) > 0.05 || typeof VideoEncoder !== 'undefined') throw new Error('This browser cannot write that');
    return this.e.export({ short, fps: Math.round(fps), mime, bits: want().bits });
  }
  total = 0;
  /** A film that takes up no more than so many bytes, as long as that is possible at all. An encoder can only go so low, so the picture may get smaller too if it is `free` to. */
  async under(bytes: number, seconds: number, sound: boolean, free: boolean): Promise<Blob | null> {
    const least = 40_000, tries = 4; let bits = Math.max(least, (bytes * 8 * 0.95) / Math.max(0.1, seconds) - (sound ? 192_000 : 0)), best: Blob | null = null;
    for (let i = 0; i < tries; i++) {
      const blob = await this.film(0, seconds, i / tries, (i + 1) / tries, bits); if (!blob) return null; if (!best || blob.size < best.size) best = blob; if (blob.size <= bytes) break;
      const over = blob.size / bytes, { short } = finished(this.o.project, this.o.short), next = Math.max(144, Math.floor(short / Math.sqrt(over * 1.15)));
      // Far over means that it did not listen to the bits it was given.
      if (free && next < short && (over > 1.4 || i > 0 || bits <= least)) this.o.short = next; else if (bits <= least) break; else bits = Math.max(least, bits / over * 0.93);
    }
    return best;
  }
  gif(from: number, to: number, short: number, rate: number) { return this.run({ what: 'gif', ext: 'gif', short, fps: rate, bits: 0, from, to, clear: this.o.clear }); }
  /** Single pictures, a few at a time so that they never all lie in memory at full size. `each` gets them in order. */
  async pictures(from: number, count: number, rate: number, type: string, each: (b: Blob, i: number) => void): Promise<boolean> {
    const { default: JSZip } = await import('jszip'), { short } = finished(this.o.project, this.o.short), step = 24;
    for (let i = 0; i < count; i += step) {
      const n = Math.min(step, count - i), zip = await this.run({ what: 'frames', ext: 'zip', short, fps: rate, bits: 0, name: 'p', from: from + i / rate, to: from + (i + n) / rate, clear: this.o.clear }, i / count, (i + n) / count); if (!zip) return false;
      const files = Object.values((await JSZip.loadAsync(zip)).files).sort((a, b) => (a.name < b.name ? -1 : 1)); for (let k = 0; k < Math.min(n, files.length); k++) { if (this.off) return false; each(await as(new Blob([await files[k].async('blob')], { type: 'image/png' }), type), i + k); } await pause(0);
    }
    return true;
  }
}

/** A PNG as another kind of picture. */
async function as(png: Blob, type: string): Promise<Blob> {
  if (type === 'image/png') return png; const bmp = await createImageBitmap(png), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; const g = c.getContext('2d')!; if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); } g.drawImage(bmp, 0, 0); bmp.close();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('A picture is too large'))), type, 0.92));
}
