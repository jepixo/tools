import fs from 'node:fs';
import { enter, reach, test } from './kit';
import { live } from './cameras';
// The browser makes the camera pictures itself here, outside the page, as it would for real ones.
test.use({ size: 'desktop', launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream=device-count=3,fps=30'] } });
for (const slow of [1, 4]) test(`speed at ${slow}`, async ({ page }) => {
  test.setTimeout(240_000); { const t = await page.evaluate(async () => { const t: number[] = []; await new Promise<void>((ok) => { const f = (n: number) => { t.push(n); if (n - t[0] < 2000) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); }); return ((t.length - 1) * 1000) / (t.at(-1)! - t[0]); }); console.log(JSON.stringify({ name: 'an empty page', fps: +t.toFixed(1) })); } fs.mkdirSync('out', { recursive: true }); page.on('pageerror', (e) => console.log('PAGE', e.message)); await page.addInitScript(reach); await page.addInitScript(`window.L=${live.toString()}`); await enter(page, 'live-studio');
  const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: slow });
  const got = await page.evaluate(async () => {
    const L = () => (window as any).L(), wait = (ms: number) => new Promise((r) => setTimeout(r, ms)); await L().camera(); await wait(300); const ds = (await navigator.mediaDevices.enumerateDevices()).filter((x) => x.kind === 'videoinput'); await L().camera(ds[1]?.deviceId); await wait(600); const d = L().director, proto = Object.getPrototypeOf(d), g = document.createElement('canvas').getContext('webgl2')!, x = g.getExtension('WEBGL_debug_renderer_info');
    L().write(L().shots[1].id, (p: any) => ({ ...p, clips: [...p.clips, { ...p.clips[0], id: 'small', asset: L().shots[0].project.clips[0].asset, scale: 0.3, x: 0.31, y: 0.29, deep: 0.4, fill: false }], stage: { x: 0, y: 0, near: 0, sway: 0.2, pace: 0.25, shade: 0.6 } })); await wait(300);
    const rows: any[] = [], run = async (name: string, more?: () => void) => {
      d.want(d.wanted, d.aim); const t: number[] = [], parts: Record<string, number> = {}, un: (() => void)[] = []; const spy = (o: any, k: string, as = k) => { const was = o[k].bind(o); o[k] = (...a: any[]) => { const s = performance.now(); try { return was(...a); } finally { parts[as] = (parts[as] ?? 0) + performance.now() - s; } }; un.push(() => { delete o[k]; }); };
      for (const k of ['drawn', 'preview', 'pictures', 'judge']) spy(d, k); spy(d.mixer, 'draw', 'mixer'); spy(d, 'frame'); const f = d.frame; d.frame = (n: number) => { t.push(performance.now()); f(n); };
      const w = more ? setInterval(more, 1100) : 0; more?.(); await wait(4000); clearInterval(w); un.forEach((u) => u()); delete d.frame; const gaps = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b);
      rows.push({ name, asked: `${d.aim} at ${d.wanted}`, fps: +(((t.length - 1) * 1000) / (t.at(-1)! - t[0])).toFixed(1), p95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1), worst: +gaps.at(-1)!.toFixed(1), drawn: d.short, late: Math.round(d.stats.late), ms: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, +(v / t.length).toFixed(2)])) });
    };
    // What the machine gives a page that does nothing at all, to hold the rest against.
    { const t: number[] = []; await new Promise<void>((ok) => { const f = (n: number) => { t.push(n); if (n - t[0] < 3000) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); }); const gaps = t.slice(1).map((x, i) => x - t[i]).sort((a, b) => a - b); rows.push({ name: 'the bare browser beat with the studio open', fps: +((t.length - 1) * 1000 / (t.at(-1)! - t[0])).toFixed(1), p95: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1) }); }
    const title = (n: string) => [...document.querySelectorAll<HTMLElement>('.lv-add button')].find((b) => b.textContent!.trim() === n)!.click(); title('Name'); await wait(200); title('Score'); await wait(200); L().edit(L().shots[0].id); await wait(300); let i = 0;
    for (const [short, fps] of [[720, 30], [1080, 60]]) {
      d.want(short, fps); L().goLive(L().shots[0].id, true); await run('one camera'); L().overs.forEach((o: any) => d.over(o.id, true)); await wait(1000); await run('camera and 6 texts in 2 titles');
      for (const way of ['dissolve', 'cube', 'swap', 'move']) await run(`the same, ${way} each second`, () => d.take(L().shots[++i % 2].id, { kind: way, long: 1 })); L().overs.forEach((o: any) => d.over(o.id, false)); await wait(800);
    } void proto; return { gl: x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '', rows };
  });
  fs.writeFileSync(`out/speed-${slow}.json`, JSON.stringify(got, null, 1)); console.log(got.gl); console.log(got.rows.map((r: any) => JSON.stringify(r)).join('\n'));
});
