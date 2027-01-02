import type { Page } from '@playwright/test';
import { ALL, at, enter, expect as quick, press, reach, shut, test as base, type Size } from './kit';
import { cameras, live } from './cameras';
/* The live studio: nothing starts by itself, shots go on air the way they should, words change while they are seen, and what is recorded is what was shown. */

const expect = quick.configure({ timeout: 60_000 });
const test = base.extend<{ show: Page }>({ show: async ({ page }, use) => { await cameras(page); await page.addInitScript(reach); await page.addInitScript(`window.L=${live.toString()}`); await enter(page, 'live-studio'); await use(page); } });
const L = <T,>(page: Page, fn: (l: any) => T) => page.evaluate(`(${fn.toString()})(window.L())`) as Promise<T>;
const S = <T,>(page: Page, fn: (s: any) => T) => page.evaluate(`(${fn.toString()})(window.S())`) as Promise<T>;
/** A colour in what goes out, by its place from 0 to 1. It is read in the same breath as it is drawn. */
const out = (page: Page, x: number, y: number) => page.evaluate(([x, y]) => new Promise<number[]>((ok) => { const d = (window as any).L().director, v = document.createElement('canvas'), off = d.show(v); let n = 0; const look = () => { if (n++ < 2 || !v.width) { requestAnimationFrame(look); return; } off(); ok([...v.getContext('2d')!.getImageData(Math.round(x * (v.width - 1)), Math.round(y * (v.height - 1)), 1, 1).data]); }; look(); }), [x, y]);
const near = (a: number[], b: number[], by = 40) => a.slice(0, 3).every((v, i) => Math.abs(v - b[i]) < by);
const WALL = [30, 42, 58], WOOD = [185, 138, 94];
const two = async (page: Page) => { await L(page, (l) => l.camera()); await L(page, (l) => l.camera()); await expect.poll(() => L(page, (l) => l.shots.length)).toBe(2); };

at(ALL, () => {
  test('cameras start only when asked for, and go on air one after the other', async ({ show: page }) => {
    expect(await page.evaluate(() => (window as any).asked)).toEqual([]); await two(page); expect(await page.evaluate(() => (window as any).asked)).toEqual(['camera', 'camera']);
    expect(await L(page, (l) => l.director.air)).toBe(''); await expect.poll(async () => near(await out(page, 0.9, 0.9), [0, 0, 0], 8)).toBe(true);
    await L(page, (l) => l.goLive(l.shots[0].id)); await expect.poll(async () => near(await out(page, 0.04, 0.6), WALL)).toBe(true);
    await L(page, (l) => l.goLive(l.shots[1].id)); await expect.poll(async () => near(await out(page, 0.04, 0.9), WOOD)).toBe(true); await expect.poll(() => L(page, (l) => [l.director.air === l.shots[1].id, l.director.change === undefined])).toEqual([true, true]);
  });
  test('everything can be reached and nothing sticks out', async ({ show: page, size }) => {
    await two(page); if (size === 'desktop') { for (const n of ['Live', 'Build', 'Nodes', 'Sound', 'Send']) { await page.getByRole('tab', { name: n, exact: true }).click(); await page.waitForTimeout(250); } } else for (const n of ['Sources', 'Titles', 'Switch', 'Send', 'Depth', 'Sound']) { expect(await press(page, n, true), n).toBe(true); await shut(page); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});

// Where there is no graphics card every picture is worked out by the processor, and two of these at once leave too little for either.
test.describe.configure({ mode: 'default', timeout: 180_000 });
test('every way from one shot to the next begins with the one and ends with the other', async ({ show: page }) => {
  await two(page); await L(page, (l) => l.goLive(l.shots[0].id, true)); await page.waitForTimeout(200); const wrong: string[] = []; page.on('console', (m) => { if (m.type() === 'error') wrong.push(m.text()); });
  const ways = await page.locator('.lv-ways button').evaluateAll((l) => l.length); expect(ways).toBeGreaterThan(15); await expect(page.locator('.lv-ways img[src^="data:"]')).toHaveCount(ways);
  for (let i = 0; i < ways; i++) {
    await page.locator('.lv-ways button').nth(i).evaluate((b: HTMLElement) => b.click()); await page.waitForTimeout(60); const name = await page.locator('.lv-ways button').nth(i).textContent();
    await L(page, (l) => { l.director.bar(l.shots[1].id, 0.004); }); if (name !== 'Move' && name !== 'Glitch') expect(near(await out(page, 0.04, 0.6), WALL, 60), `${name} begins`).toBe(true);
    await L(page, (l) => { l.director.bar(l.shots[1].id, 0.5); }); await out(page, 0.5, 0.5);
    await L(page, (l) => { l.director.bar(l.shots[1].id, 0.996); }); if (name !== 'Glitch') expect(near(await out(page, 0.04, 0.9), WOOD, 60), `${name} ends`).toBe(true); await L(page, (l) => { l.director.bar(l.shots[1].id, 0); });
  }
  expect(wrong).toEqual([]);
});
test('Cut and the way swap what is ready with what is on air, by key as well', async ({ show: page }) => {
  await two(page); const ids = await L(page, (l) => l.shots.map((x: any) => x.id)); await page.keyboard.press('1'); await expect.poll(() => L(page, (l) => l.open)).toBe(ids[0]); await page.keyboard.press('Space'); await expect.poll(() => L(page, (l) => l.director.air)).toBe(ids[0]);
  await page.keyboard.press('2'); await expect.poll(() => L(page, (l) => l.open)).toBe(ids[1]); await page.keyboard.press('Enter'); await expect.poll(() => L(page, (l) => [l.director.air, l.open])).toEqual([ids[1], ids[0]]);
});
test('a title comes and goes over the shot, and its words change on air', async ({ show: page }) => {
  await two(page); await L(page, (l) => l.goLive(l.shots[1].id, true)); await page.getByRole('button', { name: 'Name', exact: true }).click(); await page.getByRole('switch', { name: 'Name 1 on air' }).click();
  // The red plate behind the first line.
  const red = async () => { for (let x = 0.08; x < 0.5; x += 0.01) for (const y of [0.74, 0.77, 0.8]) if (near(await out(page, x, y), [224, 49, 49], 30)) return true; return false; }; await expect.poll(red, { timeout: 60_000 }).toBe(true);
  await page.getByRole('textbox', { name: 'Words in Name 1' }).first().fill('Somebody else'); await expect.poll(() => L(page, (l) => l.overs[0].project.texts[0].text)).toBe('Somebody else'); expect(await L(page, (l) => l.director.projectOf(l.overs[0].id).texts[0].text)).toBe('Somebody else');
  await page.getByRole('switch', { name: 'Name 1 on air' }).click(); await expect.poll(red, { timeout: 60_000 }).toBe(false);
});
test('changes can be held back until they are sent', async ({ show: page }) => {
  await two(page); await L(page, (l) => l.goLive(l.open, true)); await L(page, (l) => l.director.hold(true)); await S(page, (s) => s.onClip(s.project.clips[0].id, { x: 0.3 })); await page.waitForTimeout(200);
  expect(await L(page, (l) => [l.director.waiting, l.director.projectOf(l.open).clips[0].x])).toEqual([true, 0]); await page.getByRole('button', { name: 'Send changes' }).click(); expect(await L(page, (l) => [l.director.waiting, l.director.projectOf(l.open).clips[0].x])).toEqual([false, 0.3]);
});
test('Move glides a camera from its place in one shot to its place in the other', async ({ show: page }) => {
  await L(page, (l) => l.camera()); await S(page, (s) => s.copyLine(s.root.lines[0].id)); await expect.poll(() => L(page, (l) => l.shots.length)).toBe(2); await L(page, (l) => l.edit(l.shots[1].id)); await expect.poll(() => S(page, (s) => s.trail[0]?.name)).toContain('copy'); await S(page, (s) => s.onClip(s.project.clips[0].id, { scale: 0.4, x: 0.25 }));
  await L(page, (l) => { l.setLive({ way: { kind: 'move', long: 1 } }); l.goLive(l.shots[0].id, true); }); await page.waitForTimeout(150); await L(page, (l) => l.director.bar(l.shots[1].id, 0.5)); expect(await L(page, (l) => l.director.change.way)).toBe('move');
  // Half way, its left edge stands between the two places: black outside, the wall inside.
  expect(near(await out(page, 0.1, 0.5), [0, 0, 0], 12)).toBe(true); expect(near(await out(page, 0.32, 0.72), WALL, 60)).toBe(true);
});
test('what is recorded is a film with sound of what was on air', async ({ show: page }) => {
  await two(page); await L(page, (l) => l.microphone()); await L(page, (l) => l.goLive(l.shots[0].id, true)); await page.getByRole('button', { name: 'Record' }).click(); await page.waitForTimeout(1500); await L(page, (l) => l.goLive(l.shots[1].id, true)); await page.waitForTimeout(1500);
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 30_000 }), page.locator('.lv-rec').click()]); expect(d.suggestedFilename()).toMatch(/^Untitled show .*\.(mp4|webm)$/); const { readFile } = await import('node:fs/promises'), b64 = (await readFile(await d.path())).toString('base64');
  const got = await page.evaluate(async (b64) => { const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), v = document.createElement('video'); v.muted = true; v.src = URL.createObjectURL(new Blob([bytes])); await new Promise((r, j) => { v.onloadeddata = r; v.onerror = j; }); const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const at = async (t: number) => { v.currentTime = t; await new Promise((r) => { v.onseeked = r; }); c.getContext('2d')!.drawImage(v, 0, 0); return [...c.getContext('2d')!.getImageData(Math.round(c.width * 0.04), Math.round(c.height * 0.9), 1, 1).data]; }; const a = await at(0.5), z = await at(v.duration - 0.3), s = await new AudioContext().decodeAudioData(bytes.buffer), ch = s.getChannelData(0); let loud = 0; for (const x of ch) loud = Math.max(loud, Math.abs(x)); return { w: c.width, h: c.height, a, z, loud, long: v.duration, heard: s.duration }; }, b64);
  expect([got.w, got.h]).toEqual([1280, 720]); expect(near(got.a, WOOD)).toBe(false); expect(near(got.z, WOOD)).toBe(true); expect(got.loud).toBeGreaterThan(0.02); expect(got.long).toBeGreaterThan(2.5); expect(got.long).toBeLessThan(12); expect(Math.abs(got.long - got.heard)).toBeLessThan(0.25);
});
test('a stream goes out by WebRTC and arrives, and its key is kept nowhere', async ({ show: page }) => {
  await two(page); await L(page, (l) => l.goLive(l.shots[1].id, true));
  // The service is a second connection in the same page.
  await page.evaluate(() => { const was = window.fetch; (window as any).got = {}; window.fetch = async (u: any, o: any) => { if (!String(u).includes('/whip')) return was(u, o); const g = (window as any).got; if (o.method === 'DELETE') { g.gone = true; return new Response(); } g.auth = o.headers.Authorization; const pc = (g.pc = new RTCPeerConnection()); pc.ontrack = (e) => { if (e.track.kind !== 'video') return; const v = (g.v = document.createElement('video')); v.muted = true; v.srcObject = new MediaStream([e.track]); void v.play(); }; await pc.setRemoteDescription({ type: 'offer', sdp: o.body }); await pc.setLocalDescription(await pc.createAnswer()); await new Promise<void>((r) => { if (pc.iceGatheringState === 'complete') r(); pc.onicegatheringstatechange = () => pc.iceGatheringState === 'complete' && r(); setTimeout(r, 2000); }); return new Response(pc.localDescription!.sdp, { status: 201, headers: { Location: '/whip/1' } }); }; });
  await L(page, (l) => { void l.outs.send('https://localhost/whip', 'test-key'); }); await expect.poll(() => L(page, (l) => l.outs.cast?.state), { timeout: 60_000 }).toBe('live'); expect(await page.evaluate(() => (window as any).got.auth)).toBe('Bearer test-key');
  await expect.poll(() => page.evaluate(() => { const v = (window as any).got.v; if (!v?.videoWidth) return false; const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const g = c.getContext('2d')!; g.drawImage(v, 0, 0); const p = g.getImageData(Math.round(c.width * 0.04), Math.round(c.height * 0.9), 1, 1).data; return Math.abs(p[0] - 185) < 40 && Math.abs(p[2] - 94) < 40; }), { timeout: 60_000 }).toBe(true);
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }))).not.toContain('test-key'); await L(page, (l) => l.outs.end()); await expect.poll(() => page.evaluate(() => (window as any).got.gone)).toBe(true);
});
test('a show is there again after a reload, with its cameras off', async ({ show: page }) => {
  await two(page); await page.getByRole('button', { name: 'Name', exact: true }).click(); await S(page, (s) => s.setName('My show')); await page.waitForTimeout(400); await page.keyboard.press('Control+s'); await page.waitForTimeout(800); await page.reload(); await expect.poll(() => S(page, (s) => s?.name), { timeout: 60_000 }).toBe('My show');
  await expect.poll(() => L(page, (l) => [l.shots.length, l.overs.length, l.sources.all.size, l.director.air])).toEqual([2, 1, 0, '']); expect(await page.evaluate(() => (window as any).asked)).toEqual([]);
  await L(page, (l) => { const a = [...l.director.assets.values()].find((x: any) => x.live); return l.wake(a); }); await expect.poll(() => L(page, (l) => l.sources.all.size)).toBe(1);
});
export type { Size };
test('a green wall goes away, and the source keeps that on its next shot', async ({ show: page }) => {
  await L(page, (l) => l.camera()); await L(page, (l) => l.camera()); await L(page, (l) => l.camera()); await expect.poll(() => L(page, (l) => l.shots.length)).toBe(3); await L(page, (l) => l.goLive(l.shots[2].id, true)); await expect.poll(async () => near(await out(page, 0.04, 0.5), [31, 174, 75], 30)).toBe(true);
  await L(page, (l) => l.green([...l.director.assets.values()].find((a: any) => a.id === l.shots[2].project.clips[0].asset), true)); await expect.poll(async () => near(await out(page, 0.04, 0.5), [0, 0, 0], 30), { timeout: 60_000 }).toBe(true); expect(near(await out(page, 0.5, 0.95), [59, 77, 143], 40)).toBe(true);
  for (const id of ['news', 'stage']) { await page.evaluate((id) => (window as any).L().addPlace(id), id); await page.waitForTimeout(300); } await expect.poll(() => L(page, (l) => l.shots.length)).toBe(5); expect(await L(page, (l) => l.shots.slice(3).map((s: any) => s.project.clips.at(-1).nodes?.some((n: any) => n.fx === 'chroma')))).toEqual([true, true]);
  await L(page, (l) => l.goLive(l.shots[3].id, true)); await expect.poll(async () => { const c = await out(page, 0.04, 0.5); /* Blue wall, no green. */ return c[2] > c[0] + 25 && c[2] > c[1] + 15; }, { timeout: 60_000 }).toBe(true);
});
test('a camera flies through the 3D stage from one shot to the next', async ({ show: page }) => {
  for (let i = 1; i < 3; i++) { await L(page, (l) => l.addPlace('stage')); await expect.poll(() => L(page, (l) => l.shots.filter((s: any) => s.name.startsWith('3D stage')).length)).toBe(i); }
  expect(await L(page, (l) => l.shots.slice(-2).map((s: any) => s.project.clips[0].nodes.find((n: any) => n.op === 'firecam').v['s.firecam.round']))).toEqual([0, -26]);
  await L(page, (l) => { l.setLive({ way: { kind: 'move', long: 1 } }); l.goLive(l.shots.at(-2).id, true); }); await page.waitForTimeout(400); await L(page, (l) => l.director.bar(l.shots.at(-1).id, 0.5));
  // Half way the camera is half way round.
  await expect.poll(() => L(page, (l) => Math.round(l.director.mid?.was?.clips.at(-1).nodes.find((n: any) => n.op === 'firecam').v['s.firecam.round'] ?? 0)), { timeout: 60_000 }).toBe(-13);
});
test('cameras that are asked for one right after the other all stay on', async ({ show: page }) => {
  await page.evaluate(async () => { const w = window as any; await w.L().camera(); await w.L().camera(); await w.L().camera(); }); await page.waitForTimeout(600); expect(await L(page, (l) => [...l.sources.all.values()].filter((s: any) => s.stream?.active).length)).toBe(3);
});
test('a scene in space that stands still is drawn once, and drawn anew when it is changed', async ({ show: page }) => {
  await L(page, (l) => l.addPlace('stage')); await expect.poll(() => L(page, (l) => l.shots.filter((s: any) => s.name.startsWith('3D stage')).length)).toBe(1); await L(page, (l) => l.goLive(l.shots.at(-1).id, true));
  // The wall of the stage is there, and stays there once the picture is kept.
  const lit = async () => { const c = await out(page, 0.5, 0.2); return c[0] + c[1] + c[2]; }; await expect.poll(lit, { timeout: 60_000 }).toBeGreaterThan(60); await page.waitForTimeout(6000); expect(await lit()).toBeGreaterThan(60);
  await L(page, (l) => { const s = l.shots.at(-1); l.write(s.id, (p: any) => ({ ...p, clips: p.clips.map((c: any, i: number) => (i ? c : { ...c, nodes: c.nodes.map((n: any) => (n.op === 'room3d' ? { ...n, v: { ...n.v, 's.room3d.bright': 0 } } : n)) })) })); }); await expect.poll(lit, { timeout: 60_000 }).toBeLessThan(40);
});

test('the clean window shows what is on air and nothing else', async ({ show: page }) => {
  await two(page); await L(page, (l) => l.goLive(l.shots[0].id, true)); await expect.poll(() => L(page, (l) => l.director.air === l.shots[0].id)).toBe(true); const [w] = await Promise.all([page.waitForEvent('popup'), L(page, (l) => l.outs.open())]);
  expect(await w.title()).toBe('Live output'); expect(await w.evaluate(() => document.body.children.length)).toBe(1);
  const spot = (x: number, y: number) => w.evaluate(([x, y]) => { const c = document.querySelector('canvas')!; return [...c.getContext('2d')!.getImageData(Math.round(x * c.width), Math.round(y * c.height), 1, 1).data]; }, [x, y]);
  await expect.poll(async () => near(await spot(0.04, 0.6), WALL)).toBe(true); await L(page, (l) => l.goLive(l.shots[1].id, true)); await expect.poll(async () => near(await spot(0.04, 0.9), WOOD)).toBe(true);
  expect(await L(page, (l) => l.outs.watched)).toBe(true); await w.close(); await expect.poll(() => L(page, (l) => l.outs.opened)).toBe(false);
});

for (const [name, size] of [['sideways', { width: 844, height: 390 }], ['upright', { width: 390, height: 844 }]] as const) test(`only the picture fills a phone held ${name}`, async ({ show: page }) => {
  await page.setViewportSize(size); await page.evaluate(() => { Element.prototype.requestFullscreen = () => Promise.reject(new Error('none')); }); await two(page); await L(page, (l) => l.goLive(l.shots[0].id, true)); await expect.poll(() => L(page, (l) => l.director.air === l.shots[0].id)).toBe(true);
  const home = await L(page, (l) => l.director.mixer.canvas.parentElement.className); await L(page, (l) => l.bare()); const box = page.locator('.lv-bare'); await expect(box).toBeVisible();
  expect(await box.evaluate((b) => { const r = b.getBoundingClientRect(), top = [[0.02, 0.02], [0.98, 0.02], [0.5, 0.5], [0.02, 0.98], [0.98, 0.98]].every(([x, y]) => document.elementFromPoint(x * innerWidth, y * innerHeight) === b); return [r.width === innerWidth, r.height === innerHeight, top, b.textContent]; })).toEqual([true, true, true, '']);
  const { width: w, height: h } = size, swipe = async (by: number) => { await page.mouse.move(w / 2, h / 2); await page.mouse.down(); await page.mouse.move(w / 2 + by, h / 2 + 5, { steps: 3 }); await page.mouse.up(); };
  await swipe(-120); await expect.poll(() => L(page, (l) => [l.director.air === l.shots[1].id, !l.director.change])).toEqual([true, true]); await swipe(120); await expect.poll(() => L(page, (l) => [l.director.air === l.shots[0].id, !l.director.change])).toEqual([true, true]);
  await page.mouse.dblclick(w / 2, h / 2); await expect(box).toHaveClass(/is-filled/); await page.mouse.down(); await expect(box).toHaveCount(0); await page.mouse.up();
  expect(await L(page, (l) => [l.director.mixer.canvas.parentElement?.className, l.director.only])).toEqual([home, false]);
});
