// Nothing sounds on by itself: pausing ends every sound, and so does letting go of anything that was touched.
import type { Page } from '@playwright/test';
import { ALL, at, expect, finger, press, test, type Size } from './kit';

/** An ear at the very end, where the browser plays what it was given. It knows nothing of the studio. */
const ear = () => {
  const ears: AnalyserNode[] = [], was = AudioNode.prototype.connect as any, buf = new Float32Array(2048);
  AudioNode.prototype.connect = function (this: AudioNode, to: any, ...l: any[]) { if (to instanceof AudioDestinationNode && this.context instanceof AudioContext) { const a = this.context.createAnalyser(); a.fftSize = 2048; was.call(this, a); ears.push(a); } return was.call(this, to, ...l); } as any;
  (window as any).heard = () => Math.max(0, ...ears.map((a) => { a.getFloatTimeDomainData(buf); return buf.reduce((m, v) => Math.max(m, Math.abs(v)), 0); }));
  /** The loudest there is for so long. */
  (window as any).loudest = async (ms: number) => { const end = performance.now() + ms; let m = 0; while (performance.now() < end) { m = Math.max(m, (window as any).heard()); await new Promise((r) => setTimeout(r, 15)); } return m; };
};
const loudest = (page: Page, ms: number) => page.evaluate((ms) => (window as any).loudest(ms), ms) as Promise<number>;
const down = (page: Page) => page.evaluate(() => window.A().band.down.size);
/** What a sound may still be, 80 dB under full, and how soon it has to be gone. */
const NONE = 1e-4, SOON = 200;
const still = async (page: Page, what: string, wait = SOON, least = 700) => { await page.waitForTimeout(wait); expect(await loudest(page, least), what).toBeLessThan(NONE); };
/** For a note that was let go: it may ring out as its sound does, and then it is over. */
const rings = async (page: Page, what: string) => { await expect.poll(() => down(page), { message: `${what}: a key stays down`, timeout: 1500 }).toBe(0); await expect.poll(() => loudest(page, 120), { message: `${what}: a sound stays`, timeout: 6000 }).toBeLessThan(NONE); };
test.beforeEach(async ({ page }) => { await page.addInitScript(ear); });

/** The song is made ahead of the playhead, as for a device that cannot keep up. */
const slow = (page: Page) => page.evaluate(() => { const pl = window.A().player; pl.slow = pl.late_ = pl.frost.all = true; pl.mix.load(window.A().project); pl.mix.need(0); });
const song = async (page: Page, name = 'Lo-fi') => { await page.getByRole('button', { name: new RegExp(`^${name}`) }).click(); await expect.poll(() => page.evaluate(() => window.A().project.tracks.length)).toBeGreaterThan(2); };
/** Long echoes and halls on a track, on the master and inside an instrument. */
const wet = (page: Page) => page.evaluate(() => {
  const a = window.A(), dev = (kind: string, p: object) => ({ id: Math.random().toString(36).slice(2), kind, on: true, p }), hall = { decay: 9, size: 1, pre: 40, damp: 0.1, low: 60, wide: 1, mix: 0.7 }, echo = { time: 420, back: 0.9, ping: 1, low: 60, high: 12000, mix: 0.6 };
  a.setFx('master', (l: any[]) => [...l, dev('reverb', hall)]); a.setFx(a.project.tracks[1].id, (l: any[]) => [...l, dev('delay', echo), dev('shimmer', { mix: 0.6 })]);
  a.band.setInst(a.project.tracks[2].id, (l: any[]) => l.map((d: any) => ({ ...d, p: { ...d.p, room: 0.8, room_time: 9, echo: 0.7, echo_back: 0.85 } })));
});
const playing = (page: Page) => page.evaluate(() => window.A().player.playing);
const toggle = (page: Page) => page.locator('.ms-play:visible').first().click();
/** Opens a panel at a certain place in it. */
const show = async (page: Page, id: string, opt: object = {}) => { await page.evaluate(([id, opt]) => window.A().band.show(id as string, opt as Record<string, unknown>), [id, opt] as const); await page.waitForTimeout(500); };
/** One instrument with a few notes, and its notes open. */
const roll = async (page: Page, preset = { kind: 'wave', name: 'Soft poly', p: {} } as object) => {
  await page.evaluate((r) => { const b = window.A().band; (window as any).trk = b.cast(r); }, preset); await page.waitForTimeout(200);
  await page.evaluate(() => { const b = window.A().band; b.write((window as any).trk, 'Notes', [{ id: 'n1', p: 60, t: 0.5, d: 2, v: 0.8 }], 8, 0); }); await page.waitForTimeout(200);
  await page.evaluate(() => { const a = window.A(), k = a.project.tracks[0]; a.pick(k.id, k.clips[0].id); }); await show(page, 'notes', { px: 60, row: 16, tool: 'draw' });
  const c = page.locator('canvas[aria-label^="Notes of"]').first(); await expect(c).toBeVisible(); return (await c.boundingBox())!;
};
/** Where the note lies, by its colour. */
const noteAt = (page: Page) => page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('canvas[aria-label^="Notes of"]')!, r = c.getBoundingClientRect(), g = c.getContext('2d')!, k = c.width / r.width, d = g.getImageData(0, 0, c.width, c.height).data, hue = window.A().project.tracks[0].hue as string, n = hue.match(/\w\w/g)!.map((x) => parseInt(x, 16)); const l: [number, number][] = []; for (let y = Math.round(30 * k); y < c.height * 0.8; y += 2) for (let x = Math.round(80 * k); x < c.width; x += 2) { const i = (y * c.width + x) * 4; if (Math.abs(d[i] - n[0]) + Math.abs(d[i + 1] - n[1]) + Math.abs(d[i + 2] - n[2]) < 90) l.push([x / k, y / k]); } const mid = (i: 0 | 1) => { const s = l.map((p) => p[i]).sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; }; return { x: r.x + mid(0), y: r.y + mid(1), n: l.length }; });

at(['desktop', 'upright'], () => {
  for (const how of ['', 'made ahead: ']) {
    test(`${how}pausing ends everything at once, echoes and halls too, and going on does not bring them back`, async ({ aud: page }) => {
      await song(page); await wet(page); if (how) await slow(page); await page.waitForTimeout(300); await toggle(page); await expect.poll(() => playing(page)).toBe(true); await page.waitForTimeout(2600); await expect.poll(() => loudest(page, 300), { message: 'the song is heard', timeout: 10_000 }).toBeGreaterThan(0.02);
      await toggle(page); await expect.poll(() => playing(page)).toBe(false); await still(page, 'after pausing');
      // With every track silenced, all that could be heard now is what was left in an effect.
      await page.evaluate(() => { const a = window.A(); a.project.tracks.forEach((k: any) => a.patchTrack(k.id, { muted: true })); }); await page.waitForTimeout(150); await toggle(page); await expect.poll(() => playing(page)).toBe(true); expect(await loudest(page, 900), 'an old echo after going on').toBeLessThan(NONE); await toggle(page);
      await page.evaluate(() => { const a = window.A(); a.project.tracks.forEach((k: any) => a.patchTrack(k.id, { muted: false })); }); await page.waitForTimeout(150); await toggle(page); await expect.poll(() => loudest(page, 500), { message: 'the song goes on', timeout: 10_000 }).toBeGreaterThan(0.02); await toggle(page); await still(page, 'after pausing again');
    });
    test(`${how}pausing and playing in quick turns always ends as it should`, async ({ aud: page }) => {
      await song(page, 'House'); await wet(page); if (how) await slow(page); await page.waitForTimeout(300); await page.evaluate(async () => { const p = window.A().player; for (let i = 0; i < 7; i++) { p.toggle(); await new Promise((r) => setTimeout(r, i % 2 ? 15 : 120)); } }); await page.waitForTimeout(700); expect(await playing(page)).toBe(true); await expect.poll(() => loudest(page, 400), { message: 'it plays', timeout: 10_000 }).toBeGreaterThan(0.02);
      await page.evaluate(() => window.A().player.stop()); await still(page, 'after the last pause');
    });
    test(`${how}a song that comes to its end rings out`, async ({ aud: page }) => {
      await song(page); await wet(page); if (how) await slow(page); const end = await page.evaluate(() => { const a = window.A(), t = Math.max(...a.project.tracks.flatMap((k: any) => k.clips.map((c: any) => c.start + c.to - c.from))); a.player.seek(t - 1.2); return t; }); expect(end).toBeGreaterThan(2); await toggle(page); await expect.poll(() => playing(page), { timeout: 6000 }).toBe(false); expect(await loudest(page, 300), 'its hall').toBeGreaterThan(1e-3);
    });
  }
  test('pausing ends launched patterns, the metronome, held keys and a sound that is tried out', async ({ aud: page }) => {
    await song(page, 'House'); await page.evaluate(() => { const a = window.A(), b = a.band; b.setTick(true); b.player.launch(a.project.tracks.filter((k: any) => k.cells && Object.keys(k.cells).length).map((k: any) => ({ track: k.id, scene: Object.keys(k.cells)[0] })), true); }); await page.waitForTimeout(1500);
    await page.evaluate(() => { const b = window.A().band; b.strike(60, 0.9, window.A().project.tracks[1].id); b.strike(64, 0.9, window.A().project.tracks[1].id); b.strike(60, 0.9, window.A().project.tracks[2].id); }); await page.waitForTimeout(300); expect(await loudest(page, 400)).toBeGreaterThan(0.02);
    await page.evaluate(() => window.A().player.stop()); await still(page, 'patterns, clicks and keys'); expect(await down(page), 'no key stays down').toBe(0);
  });
});

at(['upright', 'sideways'], () => {
  test('a note that is pulled up and down the keys goes quiet when it is let go', async ({ aud: page }) => {
    await roll(page); const f = await finger(page);
    for (const [dy, hold] of [[-70, 0], [64, 0], [-110, 60], [90, 250]] as const) { const n = await noteAt(page); expect(n.n, 'the note is in sight').toBeGreaterThan(20); await f.swipe(n.x, n.y, 0, dy, hold); await rings(page, `pulled by ${dy}`); }
  });
  test('sliding along the keys beside the notes, a second finger, and a touch the system takes away', async ({ aud: page }) => {
    const b = await roll(page), f = await finger(page), c = await page.context().newCDPSession(page), touch = (type: string, ...l: [number, number][]) => c.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: l.map(([x, y], id) => ({ x, y, id })) }); void f; const x = b.x + 20, y = b.y + b.height * 0.5;
    await touch('touchStart', [x, y]); for (let i = 1; i < 9; i++) { await touch('touchMove', [x, y - i * 9]); await page.waitForTimeout(12); } await touch('touchEnd'); await rings(page, 'sliding along the keys');
    await touch('touchStart', [x, y]); await page.waitForTimeout(80); await touch('touchStart', [x, y], [x + 120, y - 30]); await page.waitForTimeout(80); await touch('touchMove', [x, y], [x + 150, y - 50]); await touch('touchEnd', [x, y]); await touch('touchEnd'); await rings(page, 'a second finger');
    await touch('touchStart', [x, y]); await page.waitForTimeout(80); await touch('touchCancel'); await rings(page, 'a touch taken away'); const n = await noteAt(page);
    await touch('touchStart', [n.x, n.y]); for (let i = 1; i < 5; i++) { await touch('touchMove', [n.x, n.y - i * 14]); await page.waitForTimeout(12); } await touch('touchCancel'); await rings(page, 'a pulled note taken away');
  });
});

at(['upright'], () => {
  test('a key that is held is let go when its panel closes, the sound is changed or the page goes away', async ({ aud: page }) => {
    const b = await roll(page), c = await page.context().newCDPSession(page), touch = (type: string, ...l: [number, number][]) => c.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: l.map(([x, y], id) => ({ x, y, id })) }), x = b.x + 20, y = b.y + b.height * 0.5;
    await touch('touchStart', [x, y]); await page.waitForTimeout(120); expect(await down(page)).toBe(1); await show(page, 'mixer'); await touch('touchEnd'); await rings(page, 'its panel closed');
    await show(page, 'notes'); await touch('touchStart', [x, y]); await page.waitForTimeout(120); await page.evaluate(() => { const b = window.A().band; b.cast({ kind: 'fm', name: 'Suitcase glow', p: {} }, (window as any).trk); }); await page.waitForTimeout(200); await touch('touchEnd'); await rings(page, 'another sound');
    await touch('touchStart', [x, y]); await page.waitForTimeout(120); expect(await down(page)).toBe(1); await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); await rings(page, 'the page went away'); await touch('touchEnd');
  });
  test('notes that are tried out in turn all end, on one track or on two', async ({ aud: page }) => {
    await song(page); await page.evaluate(async () => { const a = window.A(), b = a.band, [x, y, z] = a.project.tracks.map((k: any) => k.id); void z; for (const p of [60, 62, 64, 60, 65]) { b.ping(p, 0.8, x); b.ping(p, 0.8, y); await new Promise((r) => setTimeout(r, 40)); } b.strike(70, 0.8, x); b.strike(70, 0.8, y); await new Promise((r) => setTimeout(r, 60)); b.release(70); }); await rings(page, 'one after another');
  });
});

at(ALL, () => {
  test('touching anything that plays leaves nothing sounding', async ({ aud: page, size }) => {
    const phone = (size as Size) !== 'desktop', f = await finger(page); await song(page, 'House'); await page.evaluate(() => { const a = window.A(); a.pick(a.project.tracks[1].id, ''); });
    /** A finger or a mouse goes over the middle of something. */
    const over = async (sel: string, what: string, dx: number, dy: number) => { const l = page.locator(sel), n = await l.count(); if (!n) throw new Error(`Nothing to touch: ${what}`); const b = (await l.first().boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2; if (phone) await f.swipe(x, y, dx, dy); else { await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx, y + dy, { steps: 8 }); await page.mouse.up(); } await rings(page, what); };
    await show(page, 'keys'); await over('.ky-keys', 'the keys', 90, 0); await over('.ky-keys', 'off the keys', 10, -160);
    await show(page, 'steps'); await over('.st-head .st-name', 'the name of a line', 0, 0); await over('.st-head .st-name', 'pulling at a name', 0, 60);
    await page.evaluate(() => { const a = window.A(), k = a.project.tracks[0]; a.pick(k.id, ''); a.band.show('rack', { aim: 'track', dev: k.inst[0].id, node: undefined }); }); await page.waitForTimeout(500); await over('.wr-n.is-pad', 'a pad', 0, 0); await over('.wr-n.is-pad', 'pulling at a pad', 40, 50);
    await show(page, 'keys'); await over('.ky-pads button, .ky-keys', 'the drum pads', 60, 40); void press;
  });
});

at(['desktop'], () => {
  test('pausing a film ends its echoes as well', async ({ vid: page }) => {
    await page.evaluate(async () => { const c = new OfflineAudioContext(2, 48000 * 6, 48000), o = c.createOscillator(); o.frequency.value = 220; o.connect(c.destination); o.start(); const b = await c.startRendering(), d = b.getChannelData(0), v = new DataView(new ArrayBuffer(44 + d.length * 2)), s = (at: number, t: string) => [...t].forEach((x, i) => v.setUint8(at + i, x.charCodeAt(0))); s(0, 'RIFF'); v.setUint32(4, 36 + d.length * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 48000, true); v.setUint32(28, 96000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, d.length * 2, true); d.forEach((x, i) => v.setInt16(44 + i * 2, x * 20000, true)); await window.S().take([new File([v.buffer], 'tone.wav', { type: 'audio/wav' })], true); });
    await expect.poll(() => page.evaluate(() => window.S().project.audios.length)).toBe(1); await page.evaluate(() => window.A().setFx('master', (l: any[]) => [...l, { id: 'hall', kind: 'reverb', on: true, p: { decay: 9, size: 1, pre: 40, damp: 0.1, low: 60, wide: 1, mix: 0.7 } }, { id: 'echo', kind: 'delay', on: true, p: { time: 420, back: 0.9, ping: 1, low: 60, high: 12000, mix: 0.6 } }])); await page.waitForTimeout(300);
    for (let i = 0; i < 2; i++) { await page.evaluate(() => window.S().engine.play()); await page.waitForTimeout(1600); expect(await loudest(page, 300), 'the film is heard').toBeGreaterThan(0.02); await page.evaluate(() => window.S().engine.pause()); await still(page, 'the paused film'); }
  });
});
