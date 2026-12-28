import fs from 'node:fs';
import { choose, menu, shut, still, test } from './kit';
/* A clip as the studio exports it: name in the menu, how many seconds. */
for (const [name, words, to] of [['beach', 'Waves on a beach', 6]] as const) test(`clip ${name} end`, async ({ vid: page }) => {
  test.setTimeout(6_600_000); page.setDefaultTimeout(60_000); const said: string[] = []; page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('ReadPixels')) said.push(m.text()); }); page.on('pageerror', (e) => said.push('PAGE ' + e.message + (e.stack ?? ''))); fs.mkdirSync('out', { recursive: true });
  await still(page, '#a9bcc0', 1280, 720); await page.evaluate(() => { const s = window.S(), p = s.project; s.onProject({ ...p, aspect: 'own', set: { ...p.set, own: [1280, 720], short: 720 } }); }); await page.waitForTimeout(400);
  await page.evaluate(() => { const s = window.S(); s.onNodes(s.project.clips.at(-1).id, () => [{ id: 'z', v: {}, from: ['in'], out: true }], 'x', 'nodes'); s.show('nodes', { mode: 'nodes' }); }); await page.locator('.ng-view:visible').first().waitFor(); await page.waitForTimeout(500); await menu(page, page.locator('.ng-node[data-node="z"]').first());
  await choose(page, 'Add a node', 'Water', words); await shut(page); await page.waitForTimeout(6000); await page.screenshot({ path: `out/${name}-live.png` }).catch(() => {});
  const t0 = Date.now(), b64 = await page.evaluate(async ({ to }) => { const b = await window.S().engine.film({ what: 'video', ext: 'mp4', short: 720, fps: 30, bits: 20e6, from: 0, to, silent: true }); const u = new Uint8Array(await b!.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, { to });
  fs.writeFileSync(`out/${name}.mp4`, Buffer.from(b64, 'base64')); said.push(await page.evaluate(() => { const s = window.S(), l = s.project.clips.at(-1).nodes; return JSON.stringify(l.find((n: any) => n.op === 'watersim')?.v) + ' ' + (s.engine.trouble ?? ''); })); fs.writeFileSync(`out/${name}.txt`, `${(Date.now() - t0) / 1000} s\n${said.join('\n')}`);
});
