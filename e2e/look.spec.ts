import fs from 'node:fs'; import { test } from './kit'; fs.mkdirSync('shots', { recursive: true });
for (const k of [1, 2, 3]) test('preview steps ' + k, async ({ browser }) => {
  const c = await browser.newContext({ colorScheme: 'dark', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, baseURL: 'http://localhost:4173' }), p = await c.newPage(), out: string[] = []; p.on('pageerror', (e) => out.push('ERR ' + e.message));
  await p.addInitScript(() => addEventListener('click', (e) => { (window as any).hit = (e.target as HTMLElement).id || (e.target as HTMLElement).tagName; }, true));
  const say = async (w: string) => out.push(w + ' -> ' + await p.evaluate(() => [(window as any).hit, document.getElementById('now')!.textContent, document.getElementById('all')!.textContent, document.querySelector<HTMLElement>('canvas.px')?.dataset.act].join(' / ')) + ' ms');
  await p.goto('/preview/index.html'); await p.waitForTimeout(1500); await say('open'); await p.getByRole('button', { name: 'Fairy lights' }).tap(); await say('card');
  for (const id of ['dice', 'intro', 'all']) { await p.locator('#' + id).tap(); await p.waitForTimeout(200); await say(id); }
  await p.waitForTimeout(6000); await say('later'); await p.locator('#all').tap(); await p.waitForTimeout(200); await say('stop'); await p.locator('#light').tap(); await say('light'); fs.writeFileSync(`shots/steps-${k}.txt`, out.join('\n'));
});
