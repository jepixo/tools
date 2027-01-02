// Plays the finished songs in a browser as slow as a phone, from the moment they open to their end, then jumps about in them. Prints how long they took to open, every wait, and how much sound was lost.
//   node e2e/studio/phone-speed.mjs http://localhost:4173 5 "Neon Bazaar"      a fifth of this computer's speed; without a name, all six songs
// Only on Linux and as root: every thread of the page gets a share of one core through cgroups, the audio thread too. The browser's own way of slowing a page down leaves out the audio.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import { chromium } from '@playwright/test';

const [url = 'http://localhost:4173', slow = '5', ...only] = process.argv.slice(2), SONGS = ['The Borrowed Hour', 'Faster Than Thought', 'Platform Four', 'Neon Bazaar', 'Glass Elevator', 'Für Elise'], CG = '/sys/fs/cgroup/cpu/phone-speed', PERIOD = 5000, wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (!fs.existsSync('/sys/fs/cgroup/cpu')) { console.error('This needs cgroups of version 1 with cpu shares.'); process.exit(1); } fs.mkdirSync(CG, { recursive: true });

/** Holds back every thread of the pages of this script, new ones as they come. */
function brake(speed) {
  const own = String(process.pid), known = new Set(); let pages = [];
  const look = () => { const all = execSync('ps -eo pid,ppid,args --no-headers').toString().split('\n').map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean), up = new Map(all.map((m) => [m[1], m[2]])); pages = all.filter((m) => m[3].includes('--type=renderer')).map((m) => m[1]).filter((p) => { while (p && p !== '1' && p !== own) p = up.get(p); return p === own; }); };
  const hold = () => { for (const pid of pages) { let l = []; try { l = fs.readdirSync(`/proc/${pid}/task`); } catch { continue; } for (const t of l) if (!known.has(t)) { known.add(t); const d = `${CG}/${own}_${t}`; try { const name = fs.readFileSync(`/proc/${pid}/task/${t}/comm`, 'utf8'); fs.mkdirSync(d); fs.writeFileSync(`${d}/cpu.cfs_period_us`, String(PERIOD)); fs.writeFileSync(`${d}/cpu.cfs_quota_us`, String(Math.max(1000, Math.round(PERIOD / speed)))); if (/udio/.test(name)) execSync(`chrt -o -p 0 ${t}`, { stdio: 'pipe' }); fs.writeFileSync(`${d}/tasks`, t); } catch { /* it is gone already */ } } } };
  look(); hold(); const a = setInterval(hold, 40), b = setInterval(look, 3000); return () => { clearInterval(a); clearInterval(b); for (const d of fs.readdirSync(CG)) if (d.startsWith(`${own}_`)) try { fs.rmdirSync(`${CG}/${d}`); } catch { /* still in use */ } };
}

let bad = 0;
for (const name of only.length ? only : SONGS) {
  const b = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'], ...(process.env.CHROMIUM && { executablePath: process.env.CHROMIUM }) }), c = await b.newContext({ viewport: { width: 393, height: 851 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(); p.setDefaultTimeout(300_000); await p.goto(`${url}/#/audio-studio`, { waitUntil: 'networkidle' });
  await p.evaluate(() => { window.P = () => { const el = document.querySelector('.ms'); let f = el[Object.keys(el).find((k) => k.startsWith('__reactFiber'))]; const seen = []; for (; f; f = f.return) seen.push(f.memoizedProps?.value, f.alternate?.memoizedProps?.value); const player = seen.find((v) => v?.player && v.patchTrack)?.player; return player && { player, project: player.project }; }; });
  const release = brake(Number(slow)), t0 = Date.now(); await p.getByRole('button', { name: new RegExp(`^${name}`) }).first().click(); await p.waitForFunction(() => window.P()?.project.tracks.length > 2); const opened = Date.now() - t0;
  await p.evaluate(() => { const w = (window.W = { waits: [], lost: 0 }); let from = 0, was = null, last = 0; setInterval(() => { const pl = window.P().player, h = pl.how, now = performance.now(), s = h.ctx?.playbackStats; if (pl.playing && h.waits && !from) from = now; if (from && !h.waits) { w.waits.push(Math.round(now - from)); from = 0; } if (s) { if (was !== h.ctx) { was = h.ctx; last = s.underrunDuration; } if (pl.playing) w.lost += s.underrunDuration - last; last = s.underrunDuration; } }, 50); });
  const got = () => p.evaluate(() => { const r = { waits: window.W.waits.splice(0), lost: +window.W.lost.toFixed(2) }; window.W.lost = 0; return r; });
  await p.locator('.ms-play:visible').first().click(); const end = await p.evaluate(() => Math.max(...window.P().project.tracks.flatMap((k) => k.clips.map((c) => c.start + c.to - c.from)))); await wait(5000); while (await p.evaluate(() => window.P().player.playing)) await wait(2000); const all = await got();
  const jumps = []; for (const f of [0.55, 0.2, 0.75, 0.4, 0.62, 0.05, 0.68, 0.7]) { await p.evaluate((t) => { const pl = window.P().player; pl.seek(t); if (!pl.playing) void pl.play(t); }, f * end); await wait(3500); jumps.push(await got()); }
  const lost = all.lost + jumps.reduce((n, x) => n + x.lost, 0); if (lost > 0.3) bad++; console.log(`${name}: opened in ${opened} ms, lost ${all.lost} s of ${end.toFixed(0)} s, waited ${all.waits.join(' + ') || 0} ms; jumps lost ${jumps.map((x) => x.lost).join(' ')}, waited ${jumps.map((x) => x.waits.join('+') || 0).join(' ')} ms`); release(); await b.close(); await wait(300);
}
try { fs.rmdirSync(CG); } catch { /* other runs are still going */ } process.exit(bad ? 1 : 0);
