import { type Page } from '@playwright/test';
import fs from 'node:fs';
import JSZip from 'jszip';
import { got, save } from './files';
import { file, wav } from '../fixtures';
import { ALL, at, choose, expect, finger, lay, menu, press, test, undo } from './kit';
import { hz, level, lufs, wave } from './sound';

/* The audio studio: mixer, automation in the tracks, and the files it writes. */
const GAIN = (db: number, more = {}) => ({ id: `g${db}`, kind: 'gain', on: true, p: { gain: db, width: 1, flip: 0, ...more } });
const kinds = (page: Page) => page.evaluate(() => { const p = window.A().project; return [...p.tracks.map((k: any) => k.fx.map((d: any) => d.id)), p.master.fx.map((d: any) => d.id)]; });
const tone = (dir: string, name: string, seconds: number, of: object) => { const p = `${dir}/${name}`; fs.writeFileSync(p, wav(seconds, of)); return p; };
/** Opens the export, sets it and reads the file. */
async function out(page: Page, set: { format?: string; pick?: [string, string][] } = {}) {
  if (!(await page.locator('.is-go button').count())) await press(page, 'Export', page.viewportSize()!.width < 1000); const box = page.locator('.is-project').filter({ has: page.locator('.is-go') });
  if (set.format) await box.getByRole('radio', { name: set.format }).or(box.getByRole('button', { name: set.format, exact: true })).first().click();
  for (const [label, value] of set.pick ?? []) { await box.getByRole('combobox', { name: label, exact: true }).click(); await page.locator(`.ms-options:popover-open [role=option][data-value="${value}"]`).click(); }
  const [d] = await Promise.all([page.waitForEvent('download'), box.locator('.is-go button').click()]); return { name: d.suggestedFilename(), b: (await got(d)).bytes };
}

test.describe('what comes out', () => {
  test('a wav is the sound that went in', async ({ aud: page }, info) => {
    fs.mkdirSync(info.outputDir, { recursive: true }); await lay(page, tone(info.outputDir, 'a.wav', 3, { hz: 440, level: 0.25 })); const f = await out(page, { pick: [['Depth', '32']] }), w = wave(f.b);
    expect(w.chans[0].length / w.rate).toBeCloseTo(3, 1); expect(Math.abs(hz(w.chans[0], w.rate) - 440)).toBeLessThan(3); expect(level(w.chans[0])).toBeCloseTo(0.25 / Math.SQRT2, 2);
  });
  test('gain, pan, mute, solo and the master are in the mix', async ({ aud: page }, info) => {
    fs.mkdirSync(info.outputDir, { recursive: true }); await lay(page, tone(info.outputDir, 'a.wav', 2, { hz: 440, level: 0.2 }), tone(info.outputDir, 'b.wav', 2, { hz: 1000, level: 0.2 }));
    const mix = async () => wave((await out(page, { pick: [['Depth', '32']] })).b), id = await page.evaluate(() => window.A().project.tracks.filter((k: any) => k.clips.length).map((k: any) => k.id)); expect(id).toHaveLength(2);
    await page.evaluate((id) => window.A().patchTrack(id, { muted: true }), id[1]); let w = await mix(); const one = level(w.chans[0]); expect(Math.abs(hz(w.chans[0], w.rate) - 440)).toBeLessThan(3);
    await page.evaluate((id) => window.A().patchTrack(id, { muted: false, solo: true }), id[1]); w = await mix(); expect(Math.abs(hz(w.chans[0], w.rate) - 1000)).toBeLessThan(3);
    await page.evaluate((id) => { window.A().patchTrack(id[1], { muted: true, solo: false }); }, id); await page.evaluate((id) => window.A().patchTrack(id[0], { pan: -1 }), id); w = await mix(); expect(level(w.chans[1])).toBeLessThan(0.001); expect(level(w.chans[0])).toBeGreaterThan(one * 0.9);
    await page.evaluate((id) => window.A().patchTrack(id[0], { pan: 0 }), id); await page.evaluate((d) => window.A().setFx('master', () => [d]), GAIN(-6)); w = await mix(); expect(level(w.chans[0]) / one).toBeCloseTo(0.501, 1);
    await page.evaluate(() => window.A().setMaster(0.5)); w = await mix(); expect(level(w.chans[0]) / one).toBeCloseTo(0.25, 1);
  });
  test('automation moves the level over time', async ({ aud: page }, info) => {
    fs.mkdirSync(info.outputDir, { recursive: true }); await lay(page, tone(info.outputDir, 'a.wav', 4, { hz: 440, level: 0.25 }));
    await page.evaluate(() => { const a = window.A(), k = a.project.tracks.find((k: any) => k.clips.length); a.putKeys([{ at: { home: k.id }, id: 'gain', keys: [{ t: 0, v: 0, how: 'line' }, { t: 4, v: 1, how: 'line' }] }]); }); const w = wave((await out(page, { pick: [['Depth', '32']] })).b), at = (t: number) => level(w.chans[0].subarray(t * w.rate, (t + 0.1) * w.rate));
    expect(at(0.95) / at(2.95)).toBeCloseTo(1 / 3, 1); expect(at(1.95) / at(2.95)).toBeCloseTo(2 / 3, 1);
  });
  for (const loud of [-14, -23]) test(`loudness of ${loud} LUFS is met`, async ({ aud: page }) => {
    await lay(page, file('stereo.wav')); const w = wave((await out(page, { pick: [['Depth', '32'], ['Loudness', String(loud)]] })).b), peak = Math.max(...w.chans.map((c) => c.reduce((a, v) => Math.max(a, Math.abs(v)), 0)));
    if (peak < 0.85) expect(Math.abs(lufs(w.chans, w.rate) - loud)).toBeLessThan(0.5); else expect(lufs(w.chans, w.rate)).toBeLessThan(loud + 0.5);
  });
  for (const [bits, tag] of [['16', 1], ['24', 1], ['32', 3]] as const) test(`${bits} bit at 44.1 kHz`, async ({ aud: page }) => {
    await lay(page, file('tone.wav')); const f = await out(page, { pick: [['Depth', bits], ['Sample rate', '44100']] }), at = f.b.indexOf('fmt '); expect([f.b.readUInt16LE(at + 8), f.b.readUInt32LE(at + 12), f.b.readUInt16LE(at + 22)]).toEqual([tag, 44100, Number(bits)]);
  });
  test('each track on its own comes as a zip', async ({ aud: page }) => {
    await lay(page, file('tone.wav'), file('short.wav')); const f = await out(page, { pick: [['Part', 'tracks']] }), z = await JSZip.loadAsync(f.b), l = await Promise.all(Object.values(z.files).map((x) => x.async('nodebuffer'))); expect(l).toHaveLength(2); expect(l[0].length).toBe(l[1].length);
  });
  test('opus can be opened again', async ({ aud: page }) => { await lay(page, file('tone.wav')); const f = await out(page, { format: 'Opus' }); expect(f.name).toMatch(/\.opus$/); expect(f.b.toString('latin1', 0, 4)).toBe('OggS'); });
});

at(ALL, () => {
  test('mixer: slots, switches, a plugin added, and moved by hand to the master', async ({ aud: page, size }) => {
    await lay(page, file('tone.wav')); const id = await page.evaluate((l) => { const a = window.A(), k = a.project.tracks.find((k: any) => k.clips.length); a.setFx(k.id, () => l); a.pick(k.id, ''); return k.id; }, [{ ...GAIN(1), id: 'one' }, { ...GAIN(2), id: 'two' }]);
    await press(page, size === 'desktop' ? 'Mix' : 'Mixer', size !== 'desktop'); await page.locator('.au-strip:not(.is-bus):not(.is-master)').first().dispatchEvent('pointerdown'); const fx = () => page.evaluate((id) => window.A().project.tracks.find((k: any) => k.id === id).fx.map((d: any) => d.id + (d.on ? '' : ' off')), id), slots = page.locator('.au-slots li');
    if (!(await slots.count())) test.skip(true, 'No slots at this size'); await expect(slots.nth(1)).toBeVisible(); await page.locator('.au-lamp').first().evaluate((b) => (b as HTMLElement).click()); await expect.poll(fx).toEqual(['one off', 'two']);
    const carry = (from: string, to: string) => page.evaluate(async ([from, to]) => { const a = document.querySelectorAll('.au-slots li')[Number(from)], b = document.querySelector(to)!, dataTransfer = new DataTransfer(), go = (n: Element, t: string) => n.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer })); go(a, 'dragstart'); go(b, 'dragover'); await new Promise((r) => setTimeout(r, 60)); go(b, 'drop'); go(a, 'dragend'); }, [from, to]);
    await carry('1', '.au-slots li'); await expect.poll(fx).toEqual(['two', 'one off']); await undo(page); await expect.poll(fx).toEqual(['one off', 'two']);
    const had = (await kinds(page)).flat().length; await carry('1', '.au-strip.is-master'); await expect.poll(async () => (await kinds(page)).at(-1)!.length).toBeGreaterThan(0); expect((await kinds(page)).flat().length).toBeGreaterThanOrEqual(had);
    await page.locator('.au-strip:not(.is-bus):not(.is-master)').first().dispatchEvent('pointerdown'); const n = (await fx()).length; await page.locator('.au-slots .is-free button').first().evaluate((b) => (b as HTMLElement).click()); await page.locator('.pn-kinds button').filter({ hasText: /Reverb/ }).first().click(); await expect.poll(async () => (await fx()).length).toBe(n + 1);
  });
});
at(['upright', 'sideways'], () => {
  test('automation is a strip in the track: a point is dragged, one is added, and its name has a menu', async ({ aud: page }, info) => {
    fs.mkdirSync(info.outputDir, { recursive: true }); await lay(page, tone(info.outputDir, 'a.wav', 4, { hz: 440, level: 0.25 })); await page.evaluate(() => { const a = window.A(), k = a.project.tracks.find((k: any) => k.clips.length); a.pick(k.id, ''); a.putKeys([{ at: { home: k.id }, id: 'gain', keys: [{ t: 0.3, v: 0.2, how: 'line' }, { t: 1.5, v: 1.2, how: 'smooth' }, { t: 3, v: 0.5, how: 'line' }] }]); });
    await press(page, 'Automation', true); const keys = () => page.evaluate(() => window.A().project.tracks.find((k: any) => k.clips.length).keys.gain.map((k: any) => [k.t, k.v])), hand = await finger(page), was = await keys(); await expect(page.locator('.is-strip').first()).toBeVisible();
    const dot = (await page.locator('.is-strip .st-key').nth(1).boundingBox())!; await hand.swipe(dot.x + dot.width / 2, dot.y + dot.height / 2, 18, 14, 230); const now = await keys(); expect(now).toHaveLength(3); expect(now[1][0]).toBeGreaterThan(was[1][0]); expect(now[1][1]).toBeLessThan(was[1][1]);
    const on = await page.evaluate(() => { const v = document.querySelector<SVGSVGElement>('.is-strip svg.st-in')!, p = v.querySelectorAll('path')[1], r = v.getBoundingClientRect(), a = [...document.querySelectorAll('.is-strip .st-key')].slice(0, 2).map((k) => { const q = k.getBoundingClientRect(); return q.x + q.width / 2 - r.x; }), mid = (a[0] + a[1]) / 2; let s = 0; while (s < p.getTotalLength() && p.getPointAtLength(s).x < mid) s++; const m = p.getPointAtLength(s); return [r.x + m.x, r.y + m.y]; }); await hand.tap(on[0], on[1]); await expect.poll(async () => (await keys()).length).toBe(4);
    await page.evaluate(() => window.A().player?.seek?.(0)); await menu(page, page.locator('.is-strip .st-name').first()); await expect(page.locator('[role^=menuitem]').first()).toBeVisible(); await page.keyboard.press('Escape');
  });
});
test('strips: a plugin dial gets one from the menu, with a function on it', async ({ page, into, size }) => {
  void page; void size; const p = await into('audio'); await lay(p, file('tone.wav')); await p.evaluate(() => { const a = window.A(), k = a.project.tracks.find((k: any) => k.clips.length); a.setFx(k.id, () => [{ id: 'gg', kind: 'gain', on: true, p: { gain: 0, width: 1, flip: 0 } }]); a.pick(k.id, ''); });
  await press(p, 'Automate', false); const more = p.locator('.is-more button').first(); if (!(await more.count())) test.skip(true, 'The desktop shows its strips in the lanes'); await more.click(); await choose(p, 'Gain', 'Gain'); await expect(p.locator('.is-strip')).not.toHaveCount(0);
});
test('a project comes back from its file', async ({ aud: page }) => {
  await lay(page, file('tone.wav')); await page.evaluate((d) => { const a = window.A(), k = a.project.tracks.find((k: any) => k.clips.length); a.setFx(k.id, () => [d]); a.patchTrack(k.id, { pan: -0.4 }); }, GAIN(3)); await page.waitForTimeout(300); const f = await save(page); await page.evaluate(() => { const a = window.A(); a.edit(() => []); });
  await page.locator('.pj-open').first().evaluate((b) => (b as HTMLElement).click()); await page.locator('.pj input[type=file]').setInputFiles({ name: f.name, mimeType: '', buffer: f.b }); await expect.poll(() => page.evaluate(() => window.A()?.project.tracks.filter((k: any) => k.clips.length).map((k: any) => [k.pan, k.fx[0]?.p.gain]))).toEqual([[-0.4, 3]]);
});
