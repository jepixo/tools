import type { Page } from '@playwright/test';
import { open } from '../kit';
import { expect, reach, test } from './kit';

/** The 3D Studio, worked the way an agent works it, and with the keys and the pointer. */
const studio = async (page: Page) => { const bad: string[] = []; page.on('pageerror', (e) => bad.push(String(e.stack).slice(0, 500))); await page.addInitScript(reach); await open(page, '3d-studio'); await expect(page.locator('.ms')).toBeVisible(); await page.waitForFunction(() => 'studio3d' in window && !!(window as any).studio3d.scene()); return bad; };
const ask = <T>(page: Page, f: (a: any) => T | Promise<T>) => page.evaluate(`(${f.toString()})(window.studio3d)`) as Promise<T>;

test('a scene is there, and a batch of changes is one step', async ({ page }) => {
  const bad = await studio(page); expect(await ask(page, (a) => a.scene().things.map((t: any) => t.name))).toEqual(['Camera', 'Cube', 'Light']);
  expect(await ask(page, (a) => a.batch([['mesh.primitive_torus_add', { name: 'Ring', at: [0, 0, 2] }], ['material.new', { like: 'Copper' }]]))).toMatchObject({ ok: true }); await page.keyboard.press('Control+z'); await expect.poll(() => ask(page, (a) => a.scene().things.length)).toBe(3);
  // One that goes wrong changes nothing at all.
  expect(await ask(page, (a) => a.batch([['mesh.primitive_cube_add', {}], ['object.no_such_thing']]))).toMatchObject({ ok: false, at: 1 }); expect(await ask(page, (a) => a.scene().things.length)).toBe(3); expect(bad).toEqual([]);
});
test('a cube is modelled with the keys', async ({ page }) => {
  const bad = await studio(page), b = (await page.locator('.v3 canvas').first().boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2; await ask(page, (a) => { a.batch([['select.object', { names: ['Cube'] }]]); }); await page.mouse.move(x, y); await page.keyboard.press('Tab'); await page.keyboard.press('3'); await page.keyboard.press('a'); await expect.poll(() => ask(page, (a) => a.scene().mode)).toBe('edit');
  await page.keyboard.press('Control+b'); await page.mouse.move(x + 400, y + 30, { steps: 4 }); await page.mouse.click(x + 400, y + 30); const m = await ask(page, (a) => a.mesh('Cube')); expect(m.points.length).toBeGreaterThan(8); expect(Math.max(...m.points.flat().map(Math.abs))).toBeLessThanOrEqual(1.0001); expect(bad).toEqual([]);
});
test('models go out and come back as they were', async ({ page }) => {
  await studio(page); const l = await ask(page, async (a) => { a.batch([['mesh.primitive_cylinder_add', { name: 'Can', at: [3, 1, 2], turn: [20, 0, 40] }], ['object.shade', { how: 'Smooth by angle' }], ['material.new', { like: 'Glass' }]]); const out: any[] = []; for (const k of ['glb', 'obj', 'stl']) { const files = await a.save(k, { only: true }), had = a.scene().things.length, r = await a.open(files.map((f: any) => new File([f.blob], f.file))), t = a.scene().things.at(-3) && a.scene().things.find((q: any) => q.name !== 'Can' && a.scene().chosen.includes(q.name)); out.push({ k, ok: r.ok, more: a.scene().things.length - had, vertices: t?.vertices }); a.batch([['object.delete'], ['select.object', { names: ['Can'] }]]); } return out; });
  expect(l).toEqual(['glb', 'obj', 'stl'].map((k) => ({ k, ok: true, more: 1, vertices: 64 })));
});
test('a picture goes on a material and comes off again', async ({ page }) => {
  const bad = await studio(page); expect(await ask(page, (a) => a.batch([['select.object', { names: ['Cube'] }], ['material.picture', { from: 'Checker', many: 2 }]]))).toMatchObject({ ok: true }); await page.waitForTimeout(1500); expect(await ask(page, (a) => a.batch([['material.picture', { from: 'File', file: 'nope.png' }]]))).toMatchObject({ ok: false, said: expect.stringContaining('nope.png') }); expect(await ask(page, (a) => a.batch([['material.picture', { from: 'None' }]]))).toMatchObject({ ok: true }); expect(bad).toEqual([]);
});
test('scripts in Blood and in Python change the scene in one step', async ({ page }) => {
  test.setTimeout(120_000); await studio(page); expect(await ask(page, (a) => a.script('blood', 'fn main() { for i in 0..5 { mesh.primitive_cube_add(name: "Box ${i}", at: vec3(f64(i) * 3, 0, 1)) } print("five") }'))).toEqual({ ok: true, printed: 'five' }); expect(await ask(page, (a) => a.scene().things.length)).toBe(8);
  expect(await ask(page, (a) => a.script('blood', 'fn main() {\n  mesh.primitive_cub_add()\n}'))).toMatchObject({ ok: false, printed: expect.stringContaining('Line 2') }); expect(await ask(page, (a) => a.scene().things.length)).toBe(8);
  const p = await ask(page, (a) => a.script('python', 'import studio\nstudio["Cube"].location = (1, 2, 3)\nprint(studio["Cube"].location)')); expect(p).toMatchObject({ ok: true, printed: expect.stringContaining('1') }); expect(await ask(page, (a) => a.scene().things.find((t: any) => t.name === 'Cube').at)).toEqual([1, 2, 3]);
});
test.describe('on a phone', () => { test.use({ size: 'upright' }); test('everything is within reach', async ({ page }) => { const bad = await studio(page); for (const n of ['Properties', 'Outliner', 'Keyframes', 'Script', 'Export']) { await page.getByRole('button', { name: n, exact: true }).last().click(); await page.waitForTimeout(400); } expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); expect(bad).toEqual([]); }); });
