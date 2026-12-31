import { enter, reach, test } from './kit';
import { cameras, live } from './cameras';
for (const [name, kin, rests] of [['neither', false, false], ['kin', true, false], ['rests', false, true], ['both', true, true]] as const) test(`why ${name}`, async ({ page }) => {
  test.setTimeout(150_000); await cameras(page); await page.addInitScript(reach); await page.addInitScript(`window.L=${live.toString()}`); await enter(page, 'live-studio');
  const got = await page.evaluate(async ([kin, rests]) => {
    const L = () => (window as any).L(), wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), d = L().director, was = d.engine.bind(d), set = (e: any) => { if (!kin) e.kin = ''; e.rests = rests; return e; }; d.engine = () => set(was()); set(d.main); await L().camera(); await wait(300);
    const rows: any[] = [], parts: Record<string, number> = {}; let n = 0, f0 = performance.now(); const spy = (o: any, k: string) => { const w = o[k].bind(o); o[k] = (...a: any[]) => { const s = performance.now(); try { return w(...a); } finally { parts[k] = (parts[k] ?? 0) + performance.now() - s; if (k === 'frame') n++; } }; }; ['drawn', 'preview', 'pictures', 'frame'].forEach((k) => spy(d, k));
    const note = (name: string) => { const s = (performance.now() - f0) / 1000; rows.push(`${name}: ${(n / s).toFixed(1)} fps, ${Object.entries(parts).map(([k, v]) => `${k} ${(v / Math.max(1, n)).toFixed(0)}`).join(' ')} ms`); n = 0; Object.keys(parts).forEach((k) => delete parts[k]); f0 = performance.now(); };
    await L().addPlace('stage'); await wait(400); await L().addPlace('stage'); await wait(8000); note('made'); L().goLive(L().shots.at(-2).id, true); await wait(8000); note('on air'); await wait(4000); note('resting'); L().setLive({ way: { kind: 'move', long: 3 } }); await wait(50); L().goLive(L().shots.at(-1).id); await wait(3200); note('moving'); await wait(4000); note('landed'); return rows;
  }, [kin, rests] as const); console.log(got.map((x: string) => `WHY ${name} | ${x}`).join('\n'));
});
