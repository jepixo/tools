import { expect, test } from '@playwright/test';
import { S, enter, say, shot } from './kit';
test.use({ viewport: { width: 1440, height: 860 }, colorScheme: 'dark' });
const three = async (page: any) => { await page.waitForURL('**/3d-studio', { timeout: 60000 }); await page.waitForFunction(() => !!(window as any).studio3d?.scene(), null, { timeout: 60000 }); await page.waitForTimeout(2500); return page.evaluate(() => { const s = (window as any).studio3d; return { scene: s.scene(), many: s.scene().things?.map((t: any) => [t.name, s.mesh(t.name)?.faces.length]) }; }); };
for (const fine of [0.12, 1]) test(`to the 3D studio and back, ${fine}`, async ({ page }) => {
  test.setTimeout(150000); const n = fine < 1 ? 'few' : 'many'; await enter(page); say(`${n} points ${await S(page, new Function('s', `const d = s.desk, old = d.active; s.acts.addThing(d, 'head', ${fine}); d.things = d.things.filter((t) => t.id !== old); d.past = []; d.thing.matrix[12] = 1.5; d.tell(); s.fit(true); return d.thing.form.many + ' faces ' + d.thing.form.faces;`) as any)}`);
  await page.getByRole('tab', { name: 'Files' }).or(page.getByRole('button', { name: 'Files', exact: true })).first().click(); await page.getByRole('button', { name: 'Open in the 3D Studio' }).click();
  const a = await three(page); say(`${n} there ${JSON.stringify(a).slice(0, 900)}`); await shot(page, `there-${n}`);
  await enter(page); await page.getByRole('tab', { name: 'Files' }).or(page.getByRole('button', { name: 'Files', exact: true })).first().click(); await page.getByRole('button', { name: 'Bring things from there' }).click(); await page.waitForTimeout(800); await shot(page, `list-${n}`); await page.locator('.sc-outs button').filter({ hasText: /Head|Sculpt/ }).filter({ hasNotText: 'Everything' }).first().click(); await page.waitForTimeout(1500); await shot(page, `found-${n}`); await page.locator('.sc-outs button').filter({ hasText: 'points' }).first().click(); await page.waitForTimeout(1200);
  say(`${n} back ${await S(page, (s) => JSON.stringify(s.desk.things.map((t: any) => [t.name, t.form.many, t.form.faces, [...t.matrix].map((x: number) => +x.toFixed(3)), t.home])))}`);
  await S(page, (s) => { const t = s.desk.thing; for (const i of [0, 1]) void i; s.desk.divide(); }); const more = await S(page, (s) => s.desk.thing.form.faces); await shot(page, `clay-${n}`);
  await page.getByRole('button', { name: 'Put back where it came from' }).click(); const b = await three(page); say(`${n} again ${more} ${JSON.stringify(b).slice(0, 900)}`); await shot(page, `again-${n}`); expect(b.scene).toBeTruthy();
});
