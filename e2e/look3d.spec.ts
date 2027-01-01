import { mkdirSync, appendFileSync } from 'node:fs';
import { test, expect, SIZES, reach } from './studio/kit';
import { open } from './kit';
mkdirSync('out', { recursive: true });
/** A small scene, built the way an agent does it. */
const build = () => { const a = (window as any).studio3d, r: any[] = [], go = (...l: any[]) => r.push(a.batch(l)); a.chosen = [];
  go(['select.all'], ['object.delete']);
  go(['mesh.primitive_plane_add', { across: 14, name: 'Floor' }], ['material.new', { like: 'Concrete' }]);
  go(['mesh.primitive_cube_add', { at: [-1.7, 0.6, 1], name: 'Block' }], ['object.modifier_add', { type: 'Bevel' }], ['object.set', { name: 'Block', socket: 'turn', to: [0, 0, 24] }], ['object.shade', { how: 'Smooth by angle' }], ['material.new', { like: 'Car paint' }]);
  go(['mesh.primitive_torus_add', { across: 2.2, tube: 0.3, at: [1.3, -0.6, 0.42], name: 'Ring' }], ['object.shade', { how: 'Smooth' }], ['material.new', { like: 'Copper' }]);
  go(['mesh.primitive_uv_sphere_add', { across: 1.5, at: [1.3, -0.6, 1.4], name: 'Ball' }], ['object.shade', { how: 'Smooth' }], ['material.new', { like: 'Glazed ceramic' }]);
  go(['mesh.primitive_cylinder_add', { across: 0.9, high: 2.6, up: 14, at: [0.2, 2.3, 1.3], name: 'Twist' }], ['object.modifier_add', { type: 'Simple Deform' }], ['object.shade', { how: 'Smooth by angle' }], ['material.new', { like: 'Plastic' }]);
  go(['mesh.primitive_ico_sphere_add', { across: 1, up: 1, at: [-0.4, -1.9, 0.5], name: 'Gem' }], ['material.new', { like: 'Glazed ceramic' }]);
  go(['object.camera_add', { name: 'Camera', lens: 40, at: [7, -7, 4.6] }], ['object.empty_add', { name: 'Aim', at: [0.1, 0, 0.8] }], ['select.object', { names: ['Camera'] }], ['object.track_set', { to: 'Aim' }]);
  go(['object.light_point_add', { name: 'Key', at: [3.5, -3.2, 5.4], power: 60 }]); go(['object.light_point_add', { name: 'Fill', at: [-4.5, -2, 3.4], power: 16 }]);
  go(['select.object', { names: ['Block'] }], ['anim.keyframe_insert', { what: 'Location & Rotation' }]); a.frame(60); go(['transform.translate', { by: [0, 0, 1.4] }], ['transform.rotate', { angle: 120 }], ['anim.keyframe_insert', { what: 'Location & Rotation' }]); a.frame(1);
  return { said: r, scene: a.scene() }; };
const PART: Record<string, string[]> = { desktop: ['blender', 'blender-a', 'blender-b', 'blender-c', 'maya', 'cinema', 'max'], upright: ['blender', 'blender-a'] };
for (const size of ['desktop', 'upright'] as const) for (const run of PART[size]) test(`${size} ${run}`, async ({ browser }) => { test.setTimeout(170_000); const [way, piece = ''] = run.split('-');
  const c = await browser.newContext({ viewport: size === 'desktop' ? { width: 1600, height: 900 } : SIZES[size], hasTouch: size !== 'desktop', isMobile: size !== 'desktop', deviceScaleFactor: size === 'desktop' ? 1 : 2, baseURL: 'http://localhost:4173' }), page = await c.newPage(), log = (m: string) => appendFileSync(`out/${size}-${run}.txt`, `${m}\n`);
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log(`${m.type()} ${m.text().slice(0, 600)}`); }); page.on('pageerror', (e) => log(`PAGE ${e.stack?.slice(0, 900)}`)); await page.addInitScript(reach); await page.addInitScript((w) => { localStorage.setItem('jpxo_3d', JSON.stringify({ way: w })); }, way);
  await open(page, '3d-studio'); await expect(page.locator('.ms')).toBeVisible({ timeout: 30000 }); const shot = async (n: string) => { await page.waitForTimeout(700); await page.screenshot({ path: `out/${size}-${run}-${n}.png` }); };
  await page.waitForTimeout(size === 'desktop' ? 3500 : 6000); if (!piece) await shot('1'); const v = page.locator('.v3 canvas').first(); if (!(await v.count())) return; const b = (await v.boundingBox())!;
  const made = await page.evaluate(build); if (run === 'blender') log(JSON.stringify(made).slice(0, 6000)); await page.waitForTimeout(1500); if (!piece) await shot('2');
  if (size === 'upright') { await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await shot('3'); for (const n of piece ? ['Nodes', 'Render'] : ['Outliner', 'Keyframes', 'Curves']) { await page.locator('.ms-foot').getByRole('button', { name: n, exact: true }).click(); await page.waitForTimeout(1200); await shot(`4${n.replace(' ', '')}`); } return; }
  if (way !== 'blender') return; if (!piece) { for (const [n, name] of [['3', 'Material Preview'], ['4', 'Rendered'], ['5', 'Wireframe'], ['6', 'Solid']]) { await page.getByRole('radio', { name }).first().click(); await page.waitForTimeout(1800); await shot(n); }
  await page.mouse.move(b.x + 420, b.y + 420); await page.keyboard.press('Shift+a'); await shot('7'); await page.keyboard.press('Escape'); await page.keyboard.press('F3'); await page.keyboard.type('bevel'); await shot('8'); await page.keyboard.press('Escape'); await page.keyboard.press('Numpad0'); await shot('9'); return; }
  let i = 10; for (const t of (await page.locator('.pn-spaces [role=tab]').allTextContents()).slice({ a: 1, b: 4, c: 6 }[piece]!, { a: 4, b: 6, c: 8 }[piece])) { await page.locator('.pn-spaces').getByRole('tab', { name: t, exact: true }).click(); await page.waitForTimeout(1500); await shot(`${i++}-${t.replace(/\W/g, '')}`); }
});
