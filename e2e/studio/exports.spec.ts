import { type Page } from '@playwright/test';
import JSZip from 'jszip';
import { file } from '../fixtures';
import { expect, give, test } from './kit';
import { lufs, wave } from './sound';

/* Every kind of file the video studio writes, read back and measured. */
type Got = { size: number; type: string; b64: string };
const make = (page: Page, job: object): Promise<Got> => page.evaluate(async (job) => {
  const b: Blob = await window.S().engine.film(job), u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return { size: b.size, type: b.type, b64: btoa(s) };
}, { ext: 'webm', short: 180, fps: 10, bits: 6e5, ...job });
const bytes = (g: Got) => Buffer.from(g.b64, 'base64');
/** Plays the file in a video element: how long it is, how large, and the colours at a place and time. */
const watch = (page: Page, g: Got, at: [number, number, number][]) => page.evaluate(async ({ g, at }) => {
  const v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([Uint8Array.from(atob(g.b64), (c) => c.charCodeAt(0))], { type: g.type })); await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error(v.error?.message)); });
  const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d')!, seen: number[][] = [];
  for (const [t, px, py] of at) { await new Promise((ok) => { v.onseeked = ok; v.currentTime = t; }); x.clearRect(0, 0, c.width, c.height); x.drawImage(v, 0, 0); seen.push([...x.getImageData(px * c.width, py * c.height, 1, 1).data]); } return { long: v.duration, w: c.width, h: c.height, seen };
}, { g, at });
const hear = (page: Page, g: Got) => page.evaluate(async (g) => {
  const b = await new OfflineAudioContext(2, 48000, 48000).decodeAudioData(Uint8Array.from(atob(g.b64), (c) => c.charCodeAt(0)).buffer), d = b.getChannelData(0); let up = 0; const from = Math.floor(d.length * 0.25), to = Math.floor(d.length * 0.75); for (let i = from + 1; i < to; i++) if (d[i - 1] <= 0 && d[i] > 0) up++;
  return { long: b.duration, hz: (up * b.sampleRate) / (to - from), peak: d.reduce((a, v) => Math.max(a, Math.abs(v)), 0) };
}, g);

test.describe('files out of the video studio', () => {
  test('webm: length, size and picture', async ({ vid: page, film }) => {
    await give(page, await film('short', { seconds: 12 })); const got = await make(page, { what: 'video', from: 2, to: 6 }), v = await watch(page, got, [[0.5, 0.5 / 16, 0.12], [0.5, 1.5 / 16, 0.12], [1.5, 0.5 / 16, 0.12]]);
    expect(v.long).toBeCloseTo(4, 0); expect(v.h).toBe(180); expect(v.seen.map((c) => c[1] > 128)).toEqual([false, true, true]);
  });
  test('mp4, where the browser can write it', async ({ vid: page, film }) => {
    test.skip(!(await page.evaluate(async () => (await VideoEncoder.isConfigSupported({ codec: 'avc1.42001f', width: 320, height: 180 })).supported)), 'This browser cannot write H.264');
    await give(page, await film('short', { seconds: 12 })); const got = await make(page, { what: 'video', ext: 'mp4', from: 2, to: 6 }), v = await watch(page, got, [[1.5, 0.5 / 16, 0.12]]); expect(bytes(got).toString('latin1', 4, 8)).toBe('ftyp'); expect(v.long).toBeCloseTo(4, 0); expect(v.seen[0][1]).toBeGreaterThan(128);
  });
  test('see-through webm keeps its holes', async ({ vid: page }) => {
    await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d')!; g.fillStyle = '#ff2020'; g.fillRect(0, 0, 160, 180); await window.S().take([new File([await new Promise<Blob>((r) => c.toBlob((b) => r(b!)))], 'half.png', { type: 'image/png' })], true); }); await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBe(1);
    const v = await watch(page, await make(page, { what: 'video', clear: true, silent: true, from: 0, to: 1 }), [[0.5, 0.25, 0.5], [0.5, 0.75, 0.5]]); expect(v.seen[0][3]).toBeGreaterThan(240); expect(v.seen[0][0]).toBeGreaterThan(200); expect(v.seen[1][3]).toBeLessThan(10);
  });
  test('gif: all frames, and it repeats', async ({ vid: page, film }) => {
    await give(page, await film('short', { seconds: 12 })); const b = bytes(await make(page, { what: 'gif', from: 0, to: 2 })), text = b.toString('latin1'); expect(text.slice(0, 6)).toBe('GIF89a'); expect(text).toContain('NETSCAPE2.0');
    const n = await page.evaluate(async (l) => { const d = new ImageDecoder({ data: new Uint8Array(l), type: 'image/gif' }); await d.tracks.ready; await d.completed; return [d.tracks.selectedTrack!.frameCount, d.tracks.selectedTrack!.repetitionCount]; }, [...b]); expect(n[0]).toBeGreaterThan(15); expect(n[1]).toBe(Infinity);
  });
  test('frames: one picture for each', async ({ vid: page, film }) => {
    await give(page, await film('short', { seconds: 12 })); const zip = await JSZip.loadAsync(bytes(await make(page, { what: 'frames', from: 0, to: 1.5, name: 'f' }))), l = Object.values(zip.files); expect(l).toHaveLength(15); expect((await l[0].async('nodebuffer')).toString('latin1', 1, 4)).toBe('PNG');
  });
  test('twice as fast is half as long, picture and sound', async ({ vid: page, film }) => {
    await give(page, await film('short', { seconds: 12 })); await page.evaluate(() => { const s = window.S(); s.onClip(s.project.clips[0].id, { speed: 2 }); }); await expect.poll(() => page.evaluate(() => window.S().total)).toBeCloseTo(6, 0);
    const got = await make(page, { what: 'video' }), v = await watch(page, got, [[4.25, 3.5 / 16, 0.12], [3.75, 3.5 / 16, 0.12]]); expect(v.long).toBeCloseTo(6, 0); expect(v.seen.map((c) => c[1] > 128)).toEqual([true, false]); expect((await hear(page, got)).long).toBeCloseTo(6, 0);
  });
  test('a film without its sound has none', async ({ vid: page, film }) => {
    await give(page, await film('short', { seconds: 12 })); await page.evaluate(() => { const s = window.S(); s.onClip(s.project.clips[0].id, { muted: true }); }); await page.waitForTimeout(200); expect(await make(page, { what: 'sound', ext: 'wav' }).catch((e) => String(e))).toContain('There is no sound to export');
  });
  for (const ext of ['wav', 'm4a', 'opus'] as const) test(`the sound alone as ${ext}`, async ({ vid: page }) => {
    if (ext === 'm4a') test.skip(!(await page.evaluate(async () => (await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 })).supported)), 'This browser cannot write AAC');
    await give(page, file('tone.wav')); const got = await make(page, { what: 'sound', ext }), want = await page.evaluate(() => window.S().total), h = await hear(page, got); expect(Math.abs(h.long - want)).toBeLessThan(0.1); expect(h.hz).toBeGreaterThan(100); expect(h.peak).toBeGreaterThan(0.05);
  });
  for (const loud of [-14, -23]) test(`loudness of ${loud} LUFS is met`, async ({ vid: page }) => {
    await give(page, file('stereo.wav')); const w = wave(bytes(await make(page, { what: 'sound', ext: 'wav', depth: 32, loud }))), peak = Math.max(...w.chans.map((c) => c.reduce((a, v) => Math.max(a, Math.abs(v)), 0))); expect(w.rate).toBe(48000); const l = lufs(w.chans);
    // It never goes over full, so a quiet sound with a high peak may stay below.
    if (peak < 0.85) expect(Math.abs(l - loud)).toBeLessThan(0.5); else expect(l).toBeLessThan(loud + 0.5); expect(peak).toBeLessThanOrEqual(1);
  });
});
