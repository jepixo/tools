import type { Page } from '@playwright/test';
import { apply, diff, same, under } from '../../src/tools/media/merge';
import { file } from '../fixtures';
import { open } from '../kit';
import { ALL, at, enter, expect, give, lay, reach, seek, still, test, undo } from './kit';

/* One project open in several tabs: everybody sees what the others do, nobody loses anything, and undoing only takes back one's own work. */

const S = <T,>(page: Page, fn: (s: any) => T) => page.evaluate(`(${fn.toString()})(window.S())`) as Promise<T>;
const A = <T,>(page: Page, fn: (s: any) => T) => page.evaluate(`(${fn.toString()})(window.A())`) as Promise<T>;
const text = (says: string) => ({ text: says, size: 80, font: 'Lexend', color: '#ffffff', box: '', outline: '', align: 'center', motion: 'none', x: 0, y: 0, rotation: 0 });
const write = (page: Page, says: string) => page.evaluate((t) => window.S().addText(t), text(says));
const texts = (page: Page) => S(page, (s) => s.root.texts.map((t: any) => t.text).sort());
const saved = (page: Page) => expect(page.locator('.pj-open').first()).toHaveClass(/is-saved/, { timeout: 15_000 });
/** The same project in another tab. */
const guest = async (page: Page, slug = 'video-studio') => {
  if (slug === 'video-studio') await S(page, (s) => { if (s.sel) s.select(null); }); await saved(page); const other = await page.context().newPage(); await other.addInitScript(reach); await open(other, slug);
  await other.locator('.pj-card .pj-pic').first().click(); await expect(other.locator('.pj')).toHaveCount(0); await expect(other.locator('.pj-crowd')).toBeVisible(); await expect(page.locator('.pj-crowd')).toBeAttached(); return other;
};
/** Both hold the same thing. */
const alike = (a: Page, b: Page) => expect.poll(async () => { const read = (p: Page) => S(p, (s) => JSON.stringify([s.root, s.assets.filter((x: any) => !x.line).map((x: any) => x.id).sort()])); const [x, y] = [await read(a), await read(b)]; return x === y; }, { timeout: 15_000 }).toBe(true);

test.describe('on paper', () => {
  const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  type Bag = { [k: string]: any };
  let made = 0; const item = (r: () => number, deep = 0): Bag => ({ id: `i${made++}`, v: Math.floor(r() * 9), ...(r() < 0.4 && { set: { a: r(), b: [1, 2, r()] } }), ...(deep < 2 && r() < 0.5 && { kids: Array.from({ length: Math.floor(r() * 4) }, () => item(r, deep + 1)) }) });
  const start = (r: () => number): Bag => ({ name: 'x', list: Array.from({ length: 5 }, () => item(r)), flat: [1, 2, 3], none: undefined });
  const turned = (x: Bag, r: () => number, deep = 0): Bag => {
    const o = { ...x }, k = r(); if (k < 0.2) o.name = `n${r()}`; else if (k < 0.3) o.flat = [r()]; else if (k < 0.4) delete o.set; else if (k < 0.5) o.v = r();
    const key = 'list' in o ? 'list' : 'kids'; if (o[key] && deep < 4) { let l = [...o[key]]; const h = r(), i = Math.floor(r() * l.length); if (h < 0.25) l.splice(i, 0, item(r)); else if (h < 0.45) l.splice(i, 1); else if (h < 0.65 && l.length) l.push(...l.splice(i, 1)); else if (l.length) l = l.map((v, j) => (j === i ? turned(v, r, deep + 1) : v)); o[key] = l; } return o;
  };
  test('what was changed, put onto the old, gives the new', () => {
    const r = dice(7); for (let i = 0; i < 4000; i++) { const a = start(r); let b = a; for (let j = 0; j < 1 + r() * 6; j++) b = turned(b, r); const l = diff(a, b), c = apply(a, structuredClone(l)); expect(same(c, b), JSON.stringify({ a, b, l, c })).toBe(true); expect(diff(c, b)).toEqual([]); }
  });
  test('nothing changed means nothing to send, and what is not touched stays the same thing', () => {
    const r = dice(3), a = start(r); expect(diff(a, structuredClone(a))).toEqual([]); const b = { ...a, list: a.list.map((x: Bag, i: number) => (i === 2 ? { ...x, v: 99 } : x)) }, c = apply(a, diff(a, b)); expect(c.list[0]).toBe(a.list[0]); expect(c.list[2]).not.toBe(a.list[2]); expect(c.flat).toBe(a.flat);
  });
  test('two people change different things, and both changes are there, in either order', () => {
    const r = dice(11); for (let i = 0; i < 1500; i++) {
      const a = start(r), [p, q] = [0, 3], x = { ...a, list: a.list.map((v: Bag, j: number) => (j === p ? { ...v, v: 'mine' } : v)) }, y = { ...a, list: [...a.list.map((v: Bag, j: number) => (j === q ? { ...v, v: 'yours' } : v)), item(r)] };
      const one = apply(apply(a, diff(a, x)), diff(a, y)), two = apply(apply(a, diff(a, y)), diff(a, x)); for (const o of [one, two]) { expect(o.list.length).toBe(6); expect(o.list[p].v).toBe('mine'); expect(o.list[q].v).toBe('yours'); } expect(same(one, two)).toBe(true);
    }
  });
  test('a change to something that is gone by now does no harm', () => {
    const r = dice(5); for (let i = 0; i < 3000; i++) { const a = start(r); let b = a, c = a; for (let j = 0; j < 4; j++) { b = turned(b, r); c = turned(c, r); } const got = apply(c, diff(a, b)); const ids = got.list.map((v: Bag) => v.id); expect(new Set(ids).size).toBe(ids.length); expect(got.list.every((v: Bag) => v && typeof v.id === 'string')).toBe(true); }
  });
  test('a part can be taken out of the changes', () => { expect(under([{ p: ['project', 'clips', 'a', 'x'], v: 1 }, { p: ['name'], v: 'n' }], 'project')).toEqual([{ p: ['clips', 'a', 'x'], v: 1 }]); });
});

at(ALL, () => {
  test('both work at once, and each undoes only their own', async ({ vid: page }) => {
    await still(page); await write(page, 'first'); const other = await guest(page); await alike(page, other);
    await Promise.all([write(page, 'mine'), write(other, 'yours')]); await expect.poll(() => texts(page)).toEqual(['first', 'mine', 'yours']); await expect.poll(() => texts(other)).toEqual(['first', 'mine', 'yours']);
    await undo(page); await expect.poll(() => texts(page)).toEqual(['first', 'yours']); await expect.poll(() => texts(other)).toEqual(['first', 'yours']);
    await undo(other); await expect.poll(() => texts(page)).toEqual(['first']); await alike(page, other);
  });
  test('a sound studio is shared as well', async ({ aud: page }) => {
    await lay(page, file('tone.wav')); const other = await guest(page, 'audio-studio'); const read = (p: Page) => A(p, (a) => a.project.tracks.map((k: any) => [k.id, k.name, k.gain, k.clips.map((c: any) => [c.id, Math.round(c.buffer.duration * 10)])]));
    await expect.poll(async () => JSON.stringify(await read(other)) === JSON.stringify(await read(page))).toBe(true);
    await A(page, (a) => { a.patchTrack(a.project.tracks[0].id, { gain: 0.3 }); }); await expect.poll(() => A(other, (a) => a.project.tracks[0].gain)).toBe(0.3);
    await lay(other, file('short.wav')); await expect.poll(() => A(page, (a) => a.project.tracks.flatMap((k: any) => k.clips).length)).toBe(2); await expect.poll(async () => JSON.stringify(await read(other)) === JSON.stringify(await read(page))).toBe(true);
    expect(await A(page, (a) => a.project.tracks.flatMap((k: any) => k.clips).every((c: any) => c.buffer.length > 100))).toBe(true);
  });
});

test.describe('two tabs', () => {
  test('new files arrive, and show', async ({ vid: page, film }) => {
    await still(page); const other = await guest(page); await S(other, (s) => { s.engine.seek(1); }); await expect.poll(() => other.evaluate(() => window.seen(0.5, 0.5)[0])).toBeGreaterThan(180);
    await give(page, await film('short', { seconds: 12 })); await expect.poll(() => S(other, (s) => s.assets.filter((a: any) => a.file).length), { timeout: 30_000 }).toBe(2); await alike(page, other);
    const t = await S(page, (s) => { let t = 0; for (const c of s.project.clips) { if (s.byId.get(c.asset).kind === 'video') return t + 4.5; t += (c.to - c.from) / (c.speed || 1); } return -1; }); await seek(other, t); await expect.poll(() => other.evaluate(() => window.second()), { timeout: 20_000 }).toBe(4);
  });
  test('the first one goes, the other goes on and stores it', async ({ vid: page }) => {
    await still(page); const other = await guest(page); await write(page, 'last words'); await page.close(); await expect.poll(() => texts(other)).toEqual(['last words']); await expect(other.locator('.pj-crowd')).toHaveCount(0);
    await write(other, 'after'); await other.waitForTimeout(1200); await saved(other); await other.reload(); await enter(other, 'video-studio'); await expect.poll(() => texts(other)).toEqual(['after', 'last words']);
  });
  test('either can reload and is back in', async ({ vid: page }) => {
    await still(page); const other = await guest(page);
    for (const [p, says] of [[other, 'one'], [page, 'two'], [other, 'three']] as const) { await write(p, says); await alike(page, other); await saved(p); await p.reload(); await expect(p.locator('.ms')).toBeVisible(); await expect(page.locator('.pj-crowd')).toBeVisible({ timeout: 15_000 }); await expect(other.locator('.pj-crowd')).toBeVisible({ timeout: 15_000 }); await alike(page, other); }
    await write(page, 'four'); await expect.poll(() => texts(other)).toEqual(['four', 'one', 'three', 'two']);
  });
  test('the name, and what is deleted', async ({ vid: page }) => {
    await still(page); await write(page, 'gone soon'); const other = await guest(page); await S(page, (s) => s.setName('Ours')); await expect.poll(() => S(other, (s) => s.name)).toBe('Ours');
    await S(other, (s) => { s.select({ kind: 'text', id: s.root.texts[0].id }); }); await other.waitForTimeout(200); await other.locator('.ms').press('Delete'); await expect.poll(() => texts(page)).toEqual([]); await undo(other); await expect.poll(() => texts(page)).toEqual(['gone soon']);
  });
  test('timelines are shared, and two folds at once never make a circle', async ({ vid: page }) => {
    await still(page); await S(page, (s) => s.fold('sel')); await expect.poll(() => S(page, (s) => s.root.lines?.length)).toBe(1); await S(page, (s) => s.addLine()); await expect.poll(() => S(page, (s) => s.root.lines?.length)).toBe(2); await S(page, (s) => s.closeLine());
    const other = await guest(page); await alike(page, other); const [a, b] = await S(page, (s) => s.root.lines.map((l: any) => l.id));
    // One puts B into A while the other puts A into B.
    await S(page, (s) => s.openLine(s.root.lines[0].id)); await S(other, (s) => s.openLine(s.root.lines[1].id)); await expect.poll(() => S(page, (s) => s.trail.length)).toBe(1); await expect.poll(() => S(other, (s) => s.trail.length)).toBe(1);
    await Promise.all([page.evaluate((id) => { const s = window.S(), l = s.byId.get(id); if (l) s.place([l]); }, b), other.evaluate((id) => { const s = window.S(), l = s.byId.get(id); if (l) s.place([l]); }, a)]);
    await alike(page, other); const inside = await S(page, (s) => s.root.lines.map((l: any) => l.project.clips.map((c: any) => c.asset))); expect(inside[0].includes(b) && inside[1].includes(a)).toBe(false); expect(inside[0].includes(b) || inside[1].includes(a)).toBe(true);
  });
  test('one sees where the other is, only in the same timeline', async ({ vid: page }) => {
    await still(page); const other = await guest(page); await seek(other, 2); await expect(page.locator('.ms-other')).toHaveCount(1); const id = await S(other, (s) => { const id = s.root.clips[0].id; s.select({ kind: 'clip', id }); return id; });
    await expect.poll(() => page.evaluate((id) => getComputedStyle(document.querySelector(`.ms [data-id="${id}"]`)!).outlineStyle, id)).toBe('solid');
    const x = () => page.locator('.ms-other').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m41), before = await x(); await seek(other, 3); await expect.poll(x).toBeGreaterThan(before);
    await S(other, (s) => s.fold('sel')); await expect.poll(() => S(other, (s) => s.root.lines?.length)).toBe(1); await S(other, (s) => s.openLine(s.root.lines[0].id)); await expect(page.locator('.ms-other')).toHaveCount(0); await expect(page.locator('.pj-crowd')).toBeVisible();
  });
  test('a drawing is shared, and undone by its own hand only', async ({ vid: page }) => {
    await S(page, (s) => s.draw()); await expect(page.locator('.im-room .stage')).toBeVisible(); await page.waitForTimeout(800);
    const other = await guest(page), docs = (p: Page) => S(p, (s) => s.assets.filter((a: any) => a.design).map((a: any) => a.design.doc.pages.map((g: any) => g.nodes.map((n: any) => n.id)))); await expect.poll(() => docs(other)).toEqual(await docs(page));
    const drop = (p: Page, color: string) => p.evaluate(async (color) => { const el = document.querySelector('.im-room .stage')!, r = el.getBoundingClientRect(), d = new DataTransfer(); d.items.add(await window.paint(color, 200, 200, `${color}.png`)); for (const k of ['dragover', 'drop']) el.dispatchEvent(new DragEvent(k, { bubbles: true, cancelable: true, dataTransfer: d, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 })); }, color);
    await drop(page, '#e01010'); await expect.poll(async () => (await docs(other)).flat(2).length).toBe(1); await seek(other, 0.5); await expect.poll(() => other.evaluate(() => { const l = []; for (let i = 1; i < 20; i++) l.push(window.seen(i / 20, 0.5)); return l.some((c) => c[0] > 180 && c[1] < 70); }), { timeout: 15_000 }).toBe(true);
    await S(other, (s) => { s.select({ kind: 'clip', id: s.project.clips[0].id }); }); await other.waitForTimeout(500); if (!(await other.locator('.im-room .stage').count())) await S(other, (s) => s.draw()); await expect(other.locator('.im-room .stage')).toBeVisible(); await other.waitForTimeout(800);
    await drop(other, '#1010e0'); await expect.poll(async () => (await docs(page)).flat(2).length).toBe(2); const [first] = (await docs(page)).flat(2);
    await other.locator('.im-room .stage').click({ position: { x: 6, y: 6 } }); /* The keys belong to what was pressed last. */ await other.keyboard.press('Control+z'); await expect.poll(async () => (await docs(page)).flat(2)).toEqual([first]); await expect.poll(async () => (await docs(other)).flat(2)).toEqual([first]);
  });
  test('a copy is still a project of its own', async ({ vid: page }) => {
    await still(page); await saved(page); await page.locator('.pj-open').first().click(); await page.locator('.pj-card').first().locator('button').last().click(); await page.locator('[role^=menuitem]').filter({ hasText: 'Duplicate' }).last().click(); await expect(page.locator('.pj-card')).toHaveCount(2);
    const other = await page.context().newPage(); await other.addInitScript(reach); await open(other, 'video-studio'); await other.locator('.pj-card .pj-pic[aria-label*="copy"]').click(); await expect(other.locator('.pj')).toHaveCount(0); await write(other, 'elsewhere'); await other.waitForTimeout(1200); expect(await texts(page)).toEqual([]); await expect(other.locator('.pj-crowd')).toHaveCount(0);
  });
  test('@stress three tabs, hundreds of changes at random, and all three agree', async ({ vid: page }) => {
    test.setTimeout(240_000); await still(page); await write(page, 'seed'); const b = await guest(page), c = await guest(page), all = [page, b, c];
    await Promise.all(all.map((p, n) => p.evaluate(async (n) => {
      let seed = 77 + n * 1000; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, any = <T,>(l: T[]) => l[Math.floor(r() * l.length)], T = (says: string) => ({ text: says, size: 80, font: 'Lexend', color: '#ffffff', box: '', outline: '', align: 'center', motion: 'none', x: 0, y: 0, rotation: 0 });
      for (let i = 0; i < 120; i++) {
        const s = window.S(), k = r(), t = any<any>(s.root.texts), clip = any<any>(s.root.clips);
        if (k < 0.3) s.addText(T(`${n}-${i}`)); else if (k < 0.6 && t) s.onText(t.id, { x: r() }); else if (k < 0.75 && clip) s.onClip(clip.id, { x: r(), y: r() }); else if (k < 0.9) (document.querySelector('button[aria-label^="Undo"]') as HTMLButtonElement)?.click(); else (document.querySelector('button[aria-label^="Redo"]') as HTMLButtonElement)?.click();
        await new Promise((ok) => setTimeout(ok, r() * 60));
      }
    }, n)));
    await alike(page, b); await alike(b, c); const ids = await S(page, (s) => s.root.texts.map((t: any) => t.id)); expect(new Set(ids).size).toBe(ids.length); expect(ids.length).toBeGreaterThan(5);
    await page.close(); await write(b, 'the end'); await expect.poll(async () => (await texts(c)).includes('the end'), { timeout: 15_000 }).toBe(true); await alike(b, c);
  });
});
