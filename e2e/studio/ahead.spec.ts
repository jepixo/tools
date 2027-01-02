// Big songs on small devices: the finished sound is made ahead of the playhead, so nothing crackles, whatever is jumped to or changed. And the kinds of sounds in the Library on a phone.
import { at, expect, press, test } from './kit';
import type { Page } from '@playwright/test';

/** Opens a song and treats this device as one that cannot keep up. */
const open = async (page: Page, song: string) => { await page.getByRole('button', { name: new RegExp(`^${song}`) }).click(); await expect.poll(() => page.evaluate(() => window.A()?.project.tracks.length ?? 0), { timeout: 20_000 }).toBeGreaterThan(2); await page.evaluate(() => { const pl = window.A().player; pl.slow = pl.late_ = pl.frost.all = true; pl.mix.load(window.A().project); pl.mix.need(0); }); };
const whole = (page: Page) => expect.poll(() => page.evaluate(() => window.A().player.mix.covered(0) === Infinity), { timeout: 90_000 }).toBe(true);
/** Plays for a while and says how it went: how long nothing was ready, how much sound was lost, how loud it was at the quietest. */
const listen = (page: Page, ms: number) => page.evaluate(async (ms) => { const pl = window.A().player, t0 = performance.now(); let waited = 0, last = t0, low = 1; const lost0 = pl.how.ctx?.playbackStats?.underrunDuration ?? 0; while (performance.now() - t0 < ms) { await new Promise((r) => setTimeout(r, 15)); const now = performance.now(); if (pl.how.waits) waited += now - last; else if (now - t0 > waited + 400) low = Math.min(low, Math.max(...pl.ear().peaks())); last = now; } return { waited, low, lost: (pl.how.ctx?.playbackStats?.underrunDuration ?? 0) - lost0, t: pl.clock.t, mixing: pl.how.mixing, on: pl.playing }; }, ms);

at(['upright'], () => {
  test('a song opens at once, and the sounds of the Library join it one by one', async ({ aud: page }) => {
    // The makers of sounds are held up, as on a slow phone.
    await page.evaluate(() => { const W = window.Worker, post = W.prototype.postMessage; W.prototype.postMessage = function (this: Worker, m: { id?: string; turn?: number }, ...r: unknown[]) { if (m?.turn !== undefined) { setTimeout(() => post.call(this, m, ...(r as [])), 2500); return; } post.call(this, m, ...(r as [])); } as typeof post; });
    const t0 = Date.now(); await page.getByRole('button', { name: /^Neon Bazaar/ }).click(); await expect.poll(() => page.evaluate(() => window.A()?.project.tracks.length ?? 0), { timeout: 20_000, intervals: [50] }).toBeGreaterThan(2); expect(Date.now() - t0).toBeLessThan(2400);
    const names = () => page.evaluate(() => window.A().project.tracks.map((k: { name: string; bus?: boolean }) => k.name + (k.bus ? '*' : ''))); expect(await names()).not.toContain('Market'); await expect.poll(names, { timeout: 30_000 }).toEqual(expect.arrayContaining(['Market', 'Riser', 'Soft impact', 'Reverse cymbal']));
    const l = await names(); expect(l.slice(8, 12)).toEqual(['Riser', 'Soft impact', 'Reverse cymbal', 'Market']); expect(l.slice(12).every((n: string) => n.endsWith('*'))).toBe(true);
    // They are part of the song and nothing to undo.
    await page.evaluate(() => window.A().patchTrack(window.A().project.tracks[0].id, { gain: 0.5 })); await page.locator('button[aria-label^="Undo"]:visible').first().click(); await page.waitForTimeout(200); expect(await names()).toEqual(l);
  });

  test('a big song plays, and jumps anywhere while it plays, without losing any sound', async ({ aud: page }) => {
    await open(page, 'Neon Bazaar'); await page.locator('.ms-play:visible').click(); const a = await listen(page, 8000); expect(a.mixing).toBe(true); expect(a.on).toBe(true); expect(a.waited).toBeLessThan(6000); expect(a.lost).toBeLessThan(0.03); expect(a.low).toBeGreaterThan(0.005);
    for (const t of [70, 20, 96, 45, 100, 98]) { await page.evaluate((t) => window.A().player.seek(t), t); await expect.poll(() => page.evaluate(() => window.A().player.waits), { message: `jump to ${t}`, timeout: 10_000, intervals: [50] }).toBe(false); const r = await listen(page, 1300); expect(r.waited, `after the jump to ${t}`).toBe(0); expect(r.lost, `jump to ${t}`).toBeLessThan(0.03); expect(r.t).toBeGreaterThan(t - 0.1); expect(r.t).toBeLessThan(t + 2.5); }
  });

  test('all of a long song gets ready, even with little memory, and nothing piles up while it plays', async ({ aud: page }) => {
    await open(page, 'Neon Bazaar'); await page.evaluate(() => { const pl = window.A().player; pl.frost.room = 40e6; pl.mix.room = 60; });
    // Going through the song, what is next is always there, and what was heard is let go.
    for (const t of [0, 25, 50, 75, 86, 100, 110]) { await page.evaluate((t) => window.A().player.seek(t), t); await expect.poll(() => page.evaluate((t) => window.A().player.mix.covered(t) > 6, t), { timeout: 30_000 }).toBe(true); const m = await page.evaluate(() => { const pl = window.A().player; return { slabs: pl.mix.slabs.size, bytes: pl.ahead.bytes, runs: pl.mix.runs.size }; }); expect(m.slabs).toBeLessThanOrEqual(60); expect(m.runs).toBeLessThanOrEqual(3); expect(m.bytes, `at ${t}`).toBeLessThan(130e6); }
  });

  test('it sounds like the song itself, also after a jump into the middle', async ({ aud: page }) => {
    await open(page, 'Glass Elevator'); await whole(page);
    const r = await page.evaluate(async () => { const pl = window.A().player, m = pl.mix, L = (await pl.mixdown(0, 60)).getChannelData(0), level = (f: (k: number) => number) => { let s = 0; for (let k = 0; k < m.size; k++) s += f(k) ** 2; return 10 * Math.log10(s / m.size + 1e-9); }; const of = () => [...m.slabs].filter(([i]) => i > 0 && i < 118).map(([i, s]) => ({ i, far: level((k) => (s.pcm[k * 2] * s.top) / 32767) - level((k) => L[i * m.size + k] ?? 0), diff: level((k) => (s.pcm[k * 2] * s.top) / 32767 - (L[i * m.size + k] ?? 0)) })).filter((x) => level((k) => L[x.i * m.size + k] ?? 0) > -45); const a = of(); m.halt(); m.slabs = new Map(); m.need(40); while (m.covered(40) < 12) await new Promise((r) => setTimeout(r, 30)); m.halt(); const b = of(); return { early: Math.max(...a.filter((x) => x.i < 20).map((x) => x.diff)), all: Math.max(...a.map((x) => Math.abs(x.far))), jump: b.filter((x) => x.i >= 88).map((x) => Math.abs(x.far)) }; });
    expect(r.early, 'the same, apart from the hiss in the drums').toBeLessThan(-20); expect(r.all).toBeLessThan(4); expect(r.jump.length).toBeGreaterThan(8); expect(Math.max(...r.jump)).toBeLessThan(4);
  });

  test('a change made while it plays takes over without a gap', async ({ aud: page }) => {
    await open(page, 'Glass Elevator'); await whole(page); await page.evaluate(() => window.A().player.play(20)); await listen(page, 600);
    const swap = (f: string) => page.evaluate(async (f) => { const pl = window.A().player; const c0 = pl.how.ctx.currentTime, p0 = pl.clock.t; new Function('a', f)(window.A()); for (let i = 0; i < 200 && !pl.reel.stale; i++) await new Promise((r) => setTimeout(r, 5)); let low = 1, waits = false; const t0 = performance.now(); while (pl.reel.stale && performance.now() - t0 < 15000) { await new Promise((r) => setTimeout(r, 10)); low = Math.min(low, Math.max(...pl.ear().peaks())); waits ||= pl.how.waits; } const ms = performance.now() - t0; await new Promise((r) => setTimeout(r, 300)); return { ms, low, waits, slip: Math.abs(pl.clock.t - p0 - (pl.how.ctx.currentTime - c0)), peak: Math.max(...pl.ear().peaks()) }; }, f);
    const one = await swap("a.band.cast({ kind: 'organ', name: 'Chapel pipes', p: {} }, a.project.tracks[0].id)"); expect(one.ms).toBeLessThan(6000); expect(one.waits).toBe(false); expect(one.low).toBeGreaterThan(0.002); expect(one.slip, 'the song keeps its time').toBeLessThan(0.12);
    const two = await swap('a.edit((l) => l.map((k) => ({ ...k, muted: true })))'); expect(two.ms).toBeLessThan(6000); await expect.poll(() => page.evaluate(() => Math.max(...window.A().player.ear().peaks())), { timeout: 8000 }).toBeLessThan(0.01);
  });

  test('a loop goes round without waiting, and pause ends everything', async ({ aud: page }) => {
    await open(page, 'Neon Bazaar'); await whole(page); await page.evaluate(() => { const a = window.A(); a.setRange({ a: 40, b: 41.5 }); }); await page.waitForTimeout(300); await page.evaluate(() => { const a = window.A(); a.player.loop = true; a.player.range = { a: 40, b: 41.5 }; void a.player.play(40); });
    const r = await page.evaluate(async () => { const pl = window.A().player; let turns = 0, was = 0, out = 0, low = 1; const t0 = performance.now(); while (performance.now() - t0 < 5200) { await new Promise((r) => setTimeout(r, 12)); const t = pl.clock.t; if (t < was - 0.5) turns++; was = t; out = Math.max(out, t); if (performance.now() - t0 > 400) low = Math.min(low, Math.max(...pl.ear().peaks())); } return { turns, out, low, waits: pl.how.waits }; }); expect(r.turns).toBeGreaterThanOrEqual(3); expect(r.turns).toBeLessThanOrEqual(4); expect(r.out).toBeLessThan(41.6); expect(r.low).toBeGreaterThan(0.005); expect(r.waits).toBe(false);
    await page.locator('.ms-play:visible').click(); await page.waitForTimeout(160); expect(await page.evaluate(() => Math.max(...window.A().player.reel.tap.peaks()))).toBeLessThan(0.001); expect(await page.evaluate(() => window.A().player.playing)).toBe(false);
  });

  test('a sound of the Library that joins while the song plays does not stop it, and is in it after a pause', async ({ aud: page }) => {
    await page.evaluate(() => { const W = window.Worker, post = W.prototype.postMessage; W.prototype.postMessage = function (this: Worker, m: { turn?: number }, ...r: unknown[]) { if (m?.turn !== undefined) { setTimeout(() => post.call(this, m, ...(r as [])), 5000); return; } post.call(this, m, ...(r as [])); } as typeof post; });
    await open(page, 'Neon Bazaar'); await page.locator('.ms-play:visible').click(); await expect.poll(() => page.evaluate(() => { const pl = window.A().player; return pl.playing && !pl.waits; }), { timeout: 15_000 }).toBe(true); const r = await listen(page, 9000); expect(r.waited, 'it never waits').toBe(0); expect(r.low).toBeGreaterThan(0.003); expect(r.lost).toBeLessThan(0.03); await expect.poll(() => page.evaluate(() => window.A().project.tracks.some((k: { name: string }) => k.name === 'Market')), { timeout: 20_000 }).toBe(true);
    await page.locator('.ms-play:visible').click(); await expect.poll(() => page.evaluate(() => { const m = window.A().player.mix; return m.covered(0) === Infinity && [...m.slabs.values()].every((s: { cold: boolean; ids: string[] }) => !s.cold && s.ids.length > 11); }), { timeout: 45_000 }).toBe(true);
  });

  for (const [how, way] of [['starts none', 'throw'], ['starts them and they fail', 'fail']] as const) test(`where a page may not use workers, a big song still plays: the browser ${how}`, async ({ aud: page }) => {
    await page.evaluate((way) => { const W = window.Worker; window.Worker = class extends W { constructor(u: string | URL, o?: WorkerOptions) { const stem = o?.name; if (stem && way === 'throw') throw new Error('No workers here'); super(stem ? 'data:text/javascript,throw 1' : u, o); } } as typeof Worker; }, way);
    await open(page, 'Glass Elevator'); await page.locator('.ms-play:visible').click(); await expect.poll(() => page.evaluate(() => { const pl = window.A().player; return pl.how.mixing && !pl.waits && pl.clock.t > 1.5; }), { timeout: 40_000 }).toBe(true); expect((await listen(page, 1500)).low).toBeGreaterThan(0.002); expect(await page.evaluate(() => window.A().player.mix.broken)).toBe(false);
  });

  test('long recordings are made in parts that no one hears, and a small phone never has to set aside room for all of them', async ({ aud: page }) => {
    await page.evaluate(() => { const O = window.OfflineAudioContext, w = window as unknown as { most: number }; w.most = 0; window.OfflineAudioContext = class extends O { constructor(c: number, n: number, r: number) { super(c, n, r); w.most = Math.max(w.most, n / r); } } as typeof O;
      const l = [220, 277, 330].map((hz, i) => { const b = new AudioBuffer({ length: 8000 * 340, sampleRate: 8000, numberOfChannels: 1 }), d = b.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = 0.2 * Math.sin((2 * Math.PI * hz * k) / 8000); return { id: `long${i}`, name: `Tone ${hz}`, buffer: b, start: 0, from: 0, to: 340, fadeIn: 0, fadeOut: 0, gain: 0, fx: [] }; }); window.A().lay(l); });
    await expect.poll(() => page.evaluate(() => window.A().project.tracks.length)).toBe(3); await page.evaluate(() => { const pl = window.A().player; pl.slow = pl.late_ = true; pl.mix.load({ ...window.A().project }); pl.mix.need(0); }); await expect.poll(() => page.evaluate(() => window.A().player.mix.covered(0) > 320), { timeout: 60_000 }).toBe(true);
    const r = await page.evaluate(() => { const m = window.A().player.mix; let step = 0, was = 0, low = 1; for (let i = 1; i < 640; i++) { const s = m.slabs.get(i); let top = 0; for (let k = 0; k < m.size; k++) { const v = (s.pcm[k * 2] * s.top) / 32767; if (i > 1 || k) step = Math.max(step, Math.abs(v - was)); was = v; top = Math.max(top, Math.abs(v)); } low = Math.min(low, top); } return { step, low, most: (window as unknown as { most: number }).most, slope: (0.2 * 2 * Math.PI * (220 + 277 + 330)) / m.rate }; });
    expect(r.most).toBeLessThan(160); expect(r.low).toBeGreaterThan(0.4); expect(r.step, 'no step where two parts meet').toBeLessThan(r.slope * 1.1);
  });

  test('while a song is not ready the play button says so, and pressing it again gives up', async ({ aud: page }) => {
    await open(page, 'Neon Bazaar'); await page.evaluate(() => { const m = window.A().player.mix; m.halt(); m.slabs = new Map(); m.need = () => undefined; }); await page.locator('.ms-play:visible').click(); await expect(page.locator('.ms-play.is-waiting')).toBeVisible(); await expect(page.getByRole('status', { name: 'Getting ready' })).toContainText('%'); const box = await page.locator('.ms-deck > div').boundingBox(); expect(box!.x + box!.width).toBeLessThanOrEqual(376);
    await page.locator('.ms-play:visible').click(); await expect(page.locator('.ms-play.is-waiting')).toHaveCount(0); expect(await page.evaluate(() => window.A().player.playing)).toBe(false);
  });

  test('a small song keeps its instruments live, so that every knob is heard at once', async ({ aud: page }) => {
    await page.getByRole('button', { name: /^Lo-fi/ }).click(); await expect.poll(() => page.evaluate(() => window.A()?.project.tracks.length ?? 0)).toBe(4); await expect.poll(() => page.evaluate(() => { const pl = window.A().player; return pl.mix.cost > 0; }), { timeout: 20_000 }).toBe(true); /* A phone of ordinary speed, however busy this computer is. */ await page.evaluate(() => { const m = window.A().player.mix; m.cost = m.peak = 0.02; }); await expect.poll(() => page.evaluate(() => window.A().player.heavy), { timeout: 20_000 }).toBe(false); await page.locator('.ms-play:visible').click(); await page.waitForTimeout(500); expect(await page.evaluate(() => window.A().player.how.mixing)).toBe(false); await page.evaluate(() => window.A().player.stop());
  });

  test('the kinds of sounds are one row, and the button at its end lists them all', async ({ aud: page }) => {
    await page.getByRole('button', { name: /^Lo-fi/ }).click(); await press(page, 'Browser', true); const row = page.locator('.in-catrow').first(), chips = row.locator('.in-cats'), list = row.getByRole('combobox', { name: 'All filters' }); await expect(row).toBeVisible(); await expect.poll(() => chips.locator('button').count()).toBeGreaterThan(25);
    const tops = await chips.locator('button').evaluateAll((l) => new Set(l.map((b) => Math.round(b.getBoundingClientRect().top))).size); expect(tops, 'one row').toBe(1); const n = await chips.locator('button').count(); await expect(list).toContainText(`All ${n}`); const b = (await list.boundingBox())!; expect(b.x + b.width).toBeLessThanOrEqual(375); expect(b.height).toBeGreaterThanOrEqual(32);
    const seen = () => chips.evaluate((el) => { const on = el.querySelector('[aria-pressed=true]')!.getBoundingClientRect(), r = el.getBoundingClientRect(); return on.left >= r.left - 1 && on.right <= r.right + 1; });
    await list.tap(); const opts = page.locator('.ms-options:popover-open [role=option]'); await expect(opts).toHaveCount(n + 1); const last = await opts.last().textContent(); await opts.last().tap(); await expect(chips.locator('[aria-pressed=true]')).toHaveCount(1); expect(last).toContain((await chips.locator('[aria-pressed=true]').evaluate((e) => e.firstChild!.textContent))!); await expect.poll(seen, { message: 'what was picked in the list is in sight in the row' }).toBe(true);
    await list.tap(); await opts.filter({ hasText: /^Footsteps/ }).tap(); await expect.poll(seen).toBe(true); expect(await chips.locator('[aria-pressed=true]').textContent()).toContain('Footsteps'); await list.tap(); await opts.filter({ hasText: /^All sounds/ }).tap(); await expect(chips.locator('[aria-pressed=true]')).toHaveCount(0);
    await chips.locator('button').nth(1).tap(); await expect(chips.locator('button').nth(1)).toHaveAttribute('aria-pressed', 'true');
  });
});

at(['desktop'], () => {
  test('a computer that falls behind changes over to the song made ahead, and goes on', async ({ aud: page }) => {
    await page.getByRole('button', { name: /^Glass Elevator/ }).click(); await expect.poll(() => page.evaluate(() => window.A()?.project.tracks.length ?? 0), { timeout: 20_000 }).toBeGreaterThan(2); await page.locator('.ms-play:visible').click(); await page.waitForTimeout(2500); expect(await page.evaluate(() => window.A().player.how)).toMatchObject({ mixing: false, slow: false, late: false });
    // The clock of the sound falls behind the one on the wall.
    await page.evaluate(() => { const pl = window.A().player, was = pl.listen.bind(pl), t0 = performance.now(); pl.listen = (c: AudioContext, t: number) => was({ currentTime: c.currentTime - (performance.now() - t0) / 5000 } as AudioContext, t); }); await expect.poll(() => page.evaluate(() => window.A().player.how.mixing), { timeout: 30_000 }).toBe(true); const r = await listen(page, 1500); expect(r.on).toBe(true); expect(r.waited).toBeLessThan(300); expect(r.t).toBeGreaterThan(3);
  });
  test('on a big screen the kinds of sounds stay a field of buttons', async ({ aud: page }) => { await page.getByRole('button', { name: /^Lo-fi/ }).click(); await page.waitForTimeout(400); await expect(page.locator('.in-catrow')).toHaveCount(0); });
});
