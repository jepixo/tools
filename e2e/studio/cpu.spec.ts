import { FIRE_SETS, ignite } from '../../src/tools/video/fire/presets';
import { newNode, type ColourNode } from '../../src/tools/video/nodes';
import { plays } from './chip.spec';
import { test } from './kit';
/* What the page itself works on while fires play. Only on the scratch branch. */
for (const [name, many] of [['one', 1], ['three', 3]] as const) test(`cpu ${name}`, async ({ vid: page }) => {
  test.setTimeout(600_000); page.setDefaultTimeout(30_000); await page.setViewportSize({ width: 390, height: 780 }); await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 1280; c.height = 720; await window.S().take([new File([await new Promise<Blob>((r) => c.toBlob((b) => r(b!)))], 'night.png', { type: 'image/png' })], true); }); await page.waitForTimeout(1000);
  // Without a chip drawing takes seconds, so nothing is drawn here: only the work of the page counts.
  await page.evaluate(() => { const P = WebGL2RenderingContext.prototype as any; for (const n of ['drawArrays', 'drawArraysInstanced', 'drawElements']) P[n] = () => {}; });
  const set = FIRE_SETS.find((x) => x.name === 'Campfire')!; let list: ColourNode[] = [newNode()]; for (let i = 0; i < many; i++) { const had = new Set(list.map((n) => n.id)); list = ignite(list, set, true).list.map((n) => (many > 1 && !had.has(n.id) && n.op === 'fire' ? { ...n, v: { ...n.v, 's.fire.place.x': [-1, 0.2, 1.1][i], 's.fire.scale': [0.9, 0.35, 0.5][i] } } : n)); }
  await page.evaluate((l) => { const s = window.S(), id = s.project.clips[0].id; s.select({ kind: 'clip', id }); s.onNodes(id, () => l, undefined, 'nodes'); }, list as any); await page.waitForTimeout(2000); await plays(page, 0.2, 2);
  const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); const { pic, ...r } = await plays(page, 0.2, 3); const { profile } = await cdp.send('Profiler.stop'); console.log(name, JSON.stringify(r));
  const self = new Map<string, number>(), all = new Map<string, number>(), by = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map<number, number>(); profile.nodes.forEach((n) => n.children?.forEach((c) => up.set(c, n.id))); const label = (id: number) => { const c = by.get(id)!.callFrame; return `${c.functionName || '(no name)'} ${c.url.split('/').pop()}:${c.lineNumber + 1}:${c.columnNumber}`; };
  profile.samples!.forEach((id, i) => { const ms = profile.timeDeltas![i] / 1000, had = new Set<string>(); self.set(label(id), (self.get(label(id)) ?? 0) + ms); for (let q: number | undefined = id; q; q = up.get(q)) { const l = label(q); if (!had.has(l)) { had.add(l); all.set(l, (all.get(l) ?? 0) + ms); } } }); const frames = r.draws * 5.2, show = (m: Map<string, number>, k: number) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([l, v]) => `  ${(v / frames).toFixed(2)} ms ${l}`).join('\n');
  console.log(`own time a picture\n${show(self, 28)}\nwith what it calls\n${show(all, 40)}`);
});
