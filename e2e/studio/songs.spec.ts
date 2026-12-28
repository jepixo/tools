// The finished songs: that each is written without a mistake, opens beside other work, and plays from what was worked out ahead without sounding different.
import { at, expect, test } from './kit';
import type { Page } from '@playwright/test';

const SONGS = [['The Borrowed Hour', '1:34'], ['Faster Than Thought', '2:10'], ['Platform Four', '2:06'], ['Neon Bazaar', '1:58'], ['Glass Elevator', '1:36'], ['Für Elise', '1:00']] as const;
const open = async (page: Page, song: string) => { await page.getByRole('button', { name: new RegExp(`^${song}`) }).click(); await expect.poll(() => page.evaluate(() => window.A().project.tracks.length), { timeout: 40_000 }).toBeGreaterThan(2); };

at(['desktop'], () => {
  for (const [name, long] of SONGS) test(`${name} opens whole, with every part, pattern and bus in place`, async ({ aud: page }) => {
    await open(page, name); const r = await page.evaluate(() => { const p = window.A().project, bar = ((p.set.beats * 4) / p.set.unit) * (60 / p.set.bpm); return { end: Math.max(...p.tracks.filter((k: { inst?: unknown }) => k.inst).flatMap((k: { clips: { start: number; from: number; to: number }[] }) => k.clips.map((c) => c.start + c.to - c.from))), bar, name: p.tracks.map((k: { name: string }) => k.name), parts: p.tracks.filter((k: { inst?: unknown }) => k.inst).map((k: { name: string; clips: { start: number; notes: { p: number; t: number; d: number; v: number }[]; span: number }[]; cells: Record<string, { notes: unknown[] }> }) => ({ name: k.name, clips: k.clips.length, cells: Object.keys(k.cells).length, bad: k.clips.flatMap((c) => c.notes).filter((n) => n.p < 21 || n.p > 108 || n.d <= 0 || n.v <= 0 || n.v > 1).length, off: k.clips.filter((c) => Math.abs(c.start / bar - Math.round(c.start / bar)) > 1e-6).length })), sends: p.tracks.flatMap((k: { sends: Record<string, number> }) => Object.keys(k.sends)).every((id: string) => p.tracks.some((k: { id: string; bus?: boolean }) => k.id === id && k.bus)), scenes: p.scenes.length }; });
    expect(`${Math.floor(r.end / 60)}:${String(Math.round(r.end % 60)).padStart(2, '0')}`).toBe(long); expect(new Set(r.name).size, 'every track has a name of its own').toBe(r.name.length); expect(r.sends).toBe(true); expect(r.scenes).toBeGreaterThan(3);
    for (const k of r.parts) { expect(k.clips, k.name).toBeGreaterThan(0); expect(k.cells, k.name).toBeGreaterThan(0); expect(k.bad, `${k.name} has notes out of reach`).toBe(0); expect(k.off, `${k.name} is off the grid`).toBe(0); }
  });
});

at(['desktop', 'upright'], () => {
  test('a song from the browser opens as its own project and leaves the open one stored', async ({ aud: page, size }) => {
    await page.getByRole('button', { name: /^Lo-fi/ }).click(); await expect.poll(() => page.evaluate(() => window.A().project.tracks.length)).toBe(4); const was = await page.evaluate(() => window.A().project.tracks[0].id); await page.waitForTimeout(1200); await page.evaluate(() => window.A().pick('', '')); void size;
    await page.evaluate(() => void window.A().band.openSong('Für Elise')); await expect.poll(() => page.evaluate(() => window.A().project.tracks.map((k: { name: string }) => k.name).join()), { timeout: 40_000 }).toContain('Right hand'); expect(await page.evaluate((id) => window.A().project.tracks.some((k: { id: string }) => k.id === id), was)).toBe(false);
    const kept = await page.evaluate(async () => { const l = await indexedDB.databases(); let n = 0; for (const d of l) { const db = await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(d.name!); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); for (const s of db.objectStoreNames) { const all = await new Promise<unknown[]>((ok) => { const r = db.transaction(s).objectStore(s).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => ok([]); }); n += all.filter((x) => (x as { kind?: string; name?: string })?.kind === 'audio' && (x as { name?: string }).name === 'Lo-fi').length; } db.close(); } return n; }); expect(kept).toBeGreaterThan(0);
  });
  test('what is worked out ahead is played in place of the notes, and a change goes back to the instrument at once', async ({ aud: page }) => {
    await open(page, 'Für Elise'); await page.evaluate(() => { const a = window.A(); a.pick('', ''); a.player.frost.least = 1; a.player.frost.wake(1); }); await expect.poll(() => page.evaluate(() => { const s = window.A().player.ahead; return s.ready / s.all; }), { timeout: 50_000 }).toBe(1);
    const play = (t: number) => page.evaluate(async (t) => { const a = window.A(); await a.player.play(t); await new Promise((r) => setTimeout(r, 500)); let top = 0; for (let i = 0; i < 25; i++) { await new Promise((r) => setTimeout(r, 20)); top = Math.max(top, ...a.player.rig.tap.peaks()); } return { top, cold: a.player.rig.bits.filter((b: { cold?: string; old?: boolean }) => b.cold && !b.old).length, told: [...a.player.rig.told.values()].reduce((n: number, l) => n + (l as number[]).length, 0) }; }, t);
    const one = await play(21); expect(one.cold).toBeGreaterThan(3); expect(one.told).toBe(0); expect(one.top).toBeGreaterThan(0.02);
    // A new sound for the right hand while it plays.
    await page.evaluate(() => { const a = window.A(); a.band.cast({ kind: 'organ', name: 'Chapel pipes', p: {} }, a.project.tracks[0].id); }); await page.waitForTimeout(250); const two = await page.evaluate(() => { const a = window.A(), id = a.project.tracks[0].id; return { cold: a.player.rig.bits.filter((b: { cold?: string; old?: boolean; track: string }) => b.cold && !b.old && b.track === id).length, told: a.player.rig.told.get(id)?.length ?? 0, others: a.player.rig.bits.filter((b: { cold?: string; old?: boolean; track: string }) => b.cold && !b.old && b.track !== id).length }; });
    expect(two.cold).toBe(0); expect(two.told).toBeGreaterThan(10); expect(two.others).toBeGreaterThan(0); await page.evaluate(() => window.A().player.stop());
  });
});
