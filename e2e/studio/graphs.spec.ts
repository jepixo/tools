// A graph is seen whole when it opens and can always be brought back to that, however many parts it has and however small the screen is.
import type { Page } from '@playwright/test';
import { ALL, at, expect, finger, test } from './kit';
import { PRESETS } from '../../src/tools/audio/synth/presets';
import { shown } from '../../src/tools/audio/synth/spots';
import { INSTRUMENTS } from '../../src/tools/audio/synth/instruments';
import { device } from './synth';

/** One sound of every instrument: the one with the most parts. */
const parts = (p: (typeof PRESETS)[number]) => (p.kind === 'nodes' ? p.own?.graph?.bricks.length ?? 0 : shown(device(p.kind, p.p, p.own)).nodes.length), kinds = [...new Set(PRESETS.map((p) => p.kind))].filter((k) => INSTRUMENTS[k]);
const BIGGEST = kinds.map((k) => PRESETS.filter((p) => p.kind === k).sort((a, b) => parts(b) - parts(a))[0]);

const VIEW = '.wr-view, .gr', PART = '.wr-n, .gr-node';
/** How many parts can't be seen whole, and how large the letters are. */
const out = (page: Page) => page.evaluate(([v, n]) => { const view = document.querySelector(v)!.getBoundingClientRect(), l = [...document.querySelectorAll(`${v} `.split(',').map((x) => n.split(',').map((y) => `${x.trim()} ${y.trim()}`)).flat().join())].map((e) => e.getBoundingClientRect()); return { all: l.length, lost: l.filter((r) => r.left < view.left - 1 || r.right > view.right + 1 || r.top < view.top - 1 || r.bottom > view.bottom + 1).length, wide: l[0]?.width ?? 0 }; }, [VIEW, PART] as const);
const whole = (page: Page, what: string) => expect.poll(async () => (await out(page)).lost, { message: what }).toBe(0);
const pinch = async (page: Page, from: number, to: number) => {
  const c = await page.context().newCDPSession(page), b = (await page.locator(VIEW).first().boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2, send = (type: string, g?: number) => c.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: g === undefined ? [] : [{ x: x - g / 2, y, id: 0 }, { x: x + g / 2, y, id: 1 }] });
  await send('touchStart', from); for (let i = 1; i <= 8; i++) { await send('touchMove', from + ((to - from) * i) / 8); await page.waitForTimeout(12); } await send('touchEnd'); await page.waitForTimeout(350);
};

at(ALL, () => {
  test('every instrument opens with all its parts in sight, and comes back to that', async ({ aud: page, size }) => {
    const phone = size !== 'desktop'; expect(BIGGEST.length).toBeGreaterThan(6); test.setTimeout(90_000);
    for (const p of BIGGEST) {
      await page.evaluate(async (p) => { const a = window.A(), k = a.project.tracks[0], id = a.band.cast(p, k?.id); await new Promise((r) => setTimeout(r, 120)); const n = window.A(), t = n.project.tracks.find((x: any) => x.id === id); n.pick(id, ''); n.band.show('rack', { aim: 'track', dev: t.inst[0].id, node: undefined }); }, JSON.parse(JSON.stringify(p))); await page.waitForTimeout(450);
      const first = await out(page); expect(first.all, p.name).toBeGreaterThan(1); await whole(page, `${p.kind}, ${p.name}, when it opens`);
      if (phone) await pinch(page, 60, 170); else { const b = (await page.locator(VIEW).first().boundingBox())!; await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.keyboard.down('Control'); await page.mouse.wheel(0, -500); await page.keyboard.up('Control'); await page.waitForTimeout(350); }
      const near = await out(page); expect(near.wide, `${p.name} grows`).toBeGreaterThan(first.wide * 1.3); if (phone) { await pinch(page, 170, 40); await pinch(page, 170, 40); } else { const b = (await page.locator(VIEW).first().boundingBox())!; await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.keyboard.down('Control'); for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 500); await page.keyboard.up('Control'); await page.waitForTimeout(350); }
      expect((await out(page)).wide, `${p.name} shrinks past the whole`).toBeLessThan(first.wide * 1.01); await page.locator('.gr-tools').getByRole('button', { name: 'Show all of it' }).click(); await page.waitForTimeout(300); await whole(page, `${p.name}, shown whole again`); expect((await out(page)).wide).toBeCloseTo(first.wide, 0);
    }
  });
  test('a part that is picked is large enough to read and in sight, and letting it go shows the whole again', async ({ aud: page }) => {
    const p = BIGGEST.find((x) => x.kind === 'wave')!; await page.evaluate(async (p) => { const id = window.A().band.cast(p); await new Promise((r) => setTimeout(r, 120)); const n = window.A(), t = n.project.tracks.find((x: any) => x.id === id); n.pick(id, ''); n.band.show('rack', { aim: 'track', dev: t.inst[0].id, node: undefined }); }, JSON.parse(JSON.stringify(p))); await page.waitForTimeout(450);
    const ids = await page.locator('.wr-n').evaluateAll((l) => l.map((e) => (e as HTMLElement).dataset.node!)); for (const id of [ids[0], ids[Math.floor(ids.length / 2)], ids.at(-1)!]) {
      await page.locator(`.wr-n[data-node="${id}"]`).click(); await page.waitForTimeout(400); const r = await page.evaluate((id) => { const v = document.querySelector('.wr-view')!.getBoundingClientRect(), n = document.querySelector(`.wr-n[data-node="${id}"]`)!.getBoundingClientRect(); return { on: document.querySelector(`.wr-n[data-node="${id}"]`)!.getAttribute('aria-pressed'), in: n.left >= v.left - 1 && n.right <= v.right + 1 && n.top >= v.top - 1 && n.bottom <= v.bottom + 1, high: n.height }; }, id); expect(r, id).toMatchObject({ on: 'true', in: true }); expect(r.high).toBeGreaterThan(40); await page.getByRole('button', { name: 'Done with this part' }).click(); await page.waitForTimeout(350); await whole(page, `after ${id}`);
    }
  });
});
at(['upright'], () => {
  test('a finger moves the graph without picking anything, and a tap picks', async ({ aud: page }) => {
    const p = BIGGEST.find((x) => x.kind === 'wave')!, f = await finger(page); await page.evaluate(async (p) => { const id = window.A().band.cast(p); await new Promise((r) => setTimeout(r, 120)); const n = window.A(), t = n.project.tracks.find((x: any) => x.id === id); n.pick(id, ''); n.band.show('rack', { aim: 'track', dev: t.inst[0].id, node: undefined }); }, JSON.parse(JSON.stringify(p))); await page.waitForTimeout(450); await pinch(page, 90, 130);
    const n = page.locator('.wr-n').filter({ visible: true }), v = (await page.locator('.wr-view').boundingBox())!, i = await n.evaluateAll((l, v) => l.findIndex((e) => { const r = e.getBoundingClientRect(); return r.left > v.x && r.right < v.x + v.width && r.top > v.y && r.bottom < v.y + v.height - 30; }), v); expect(i).toBeGreaterThanOrEqual(0); const one = n.nth(i), a = (await one.boundingBox())!; await f.swipe(a.x + a.width / 2, a.y + a.height / 2, 30, 20); await page.waitForTimeout(300); const b = (await one.boundingBox())!; expect(b.x - a.x).toBeGreaterThan(15); await expect(page.locator('.wr-n[aria-pressed=true]')).toHaveCount(0);
    await f.tap(b.x + b.width / 2, b.y + b.height / 2); await expect(page.locator('.wr-n[aria-pressed=true]')).toHaveCount(1);
  });
});
