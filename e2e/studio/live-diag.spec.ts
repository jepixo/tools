import { enter, reach, test } from './kit';
import { cameras, live } from './cameras';
test('diag recording', async ({ page }) => {
  page.on('console', (m) => console.log('CON', m.type(), m.text().slice(0, 300))); await cameras(page); await page.addInitScript(reach); await page.addInitScript(`window.L=${live.toString()}`); await enter(page, 'live-studio');
  const got = await page.evaluate(async () => { const L = () => (window as any).L(), wait = (ms: number) => new Promise((r) => setTimeout(r, ms)); await L().camera(); await L().microphone(); await wait(300); L().goLive(L().shots[0].id, true); await wait(300); const log: any[] = [];
    const t0 = performance.now(), say = (n: string, x?: any) => log.push([Math.round(performance.now() - t0), n, x]); const VE = VideoEncoder.prototype as any, conf = VE.configure; VE.configure = function (c: any) { say('video', c.codec); return conf.call(this, c); }; const AE = AudioEncoder.prototype as any, ac = AE.configure; AE.configure = function (c: any) { say('audio', `${c.codec} ${c.sampleRate}`); return ac.call(this, c); };
    let ve: any; const enc = VE.encode; VE.encode = function (...a: any[]) { ve = this; return enc.apply(this, a); };
    const o = L().outs; await o.record('x'); say('started', [!!o.tape, !!o.recorder, !!o.rec]); for (let i = 0; i < 6; i++) { await wait(500); say('at', [o.tape?.size(), o.tape?.long(), ve?.encodeQueueSize]); } const e = o.record('x'); await Promise.race([e, wait(20000)]); say('ended', ve?.encodeQueueSize); return log; });
  console.log(got.map((x) => JSON.stringify(x)).join('\n'));
});
