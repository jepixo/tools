import fs from 'node:fs';
import { FIRE_SETS, ignite } from '../../src/tools/video/fire/presets';
import { newNode, type ColourNode } from '../../src/tools/video/nodes';
import { enter, test } from './kit';
/* The Campfire as it was and as it is, exported from the studio. Only on the scratch branch. */
const OLD: Record<string, Record<string, number>> = { firesim: { swirl: 0.5, shred: 9, life: 0.2, close: 0 }, fireshape: { 'size.x': 0.34, 'size.z': 0.34, rough: 1.2, grain: 9, pace: 2.5 } };
for (const name of ['old', 'new']) test(`camp ${name}`, async ({ vid: page }) => {
  test.setTimeout(2_400_000); page.setDefaultTimeout(60_000); fs.mkdirSync('out', { recursive: true }); await enter(page, 'video-studio');
  await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 720; c.height = 900; const g = c.getContext('2d')!, l = g.createLinearGradient(0, 0, 0, 900); l.addColorStop(0, '#0b1020'); l.addColorStop(0.86, '#171a26'); l.addColorStop(0.87, '#14110f'); l.addColorStop(1, '#0c0a09'); g.fillStyle = l; g.fillRect(0, 0, 720, 900); await window.S().take([new File([await new Promise<Blob>((r) => c.toBlob((b) => r(b!)))], 'night.png', { type: 'image/png' })], true); }); await page.waitForTimeout(1500);
  const set = FIRE_SETS.find((x) => x.id === 'camp')!; const list = ignite([newNode()], set).list.map((n): ColourNode => { const o = name === 'old' ? OLD[n.op!] : undefined; return { ...n, v: { ...n.v, ...(o && Object.fromEntries(Object.entries(o).map(([k, x]) => [`s.${n.op}.${k}`, x]))), ...(n.op === 'firesim' && { 's.firesim.before': 1.2 }) } }; });
  await page.evaluate((l) => { const s = window.S(), id = s.project.clips[0].id; s.onClip(id, { to: 3 }); s.onNodes(id, () => l, undefined, 'nodes'); }, list as any); await page.waitForTimeout(1000); console.log(name, await page.evaluate(() => JSON.stringify([window.S().project.clips[0].from, window.S().project.clips[0].to])));
  const t = Date.now(), b64 = await page.evaluate(async () => { const b: Blob = await window.S().engine.film({ ext: 'mp4', short: 720, fps: 30, bits: 8e6 }), u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }); fs.writeFileSync(`out/camp-${name}.mp4`, Buffer.from(b64, 'base64')); console.log(name, 'film', Math.round((Date.now() - t) / 1000), 's');
});
