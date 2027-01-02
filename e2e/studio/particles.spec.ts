import { type Page } from '@playwright/test';
import { expect, seek, still, test } from './kit';
import { bandsOf, loudAt, tune } from '../../src/tools/video/hear';
import { BLANK, newAudio, newClip, type Asset, type Clip } from '../../src/tools/video/model';

/* Particles in a 3D Scene: they fly, hit what stands there, burst into others, and come out the same each time. A machine for tests has no graphics card, so there are few of them. */
type Node = { id: string; [k: string]: any };
const sh = (id: string, op: string, ins: Record<string, string> = {}, v: Record<string, number> = {}, more: object = {}): Node => ({ id, kind: 'shade', op, ins, from: [], v: Object.fromEntries(Object.entries(v).map(([k, x]) => [`s.${op}.${k}`, x])), ...more });
const OVER: Node = { id: 'z', v: {}, kind: 'merge', how: 'over', from: ['in', 'scene'], out: true }, GROUND = (as: number) => sh('ground', 'object3d', {}, { kind: 5, as, 'size.x': 8, 'size.z': 8 });
const lay = async (page: Page, l: Node[]) => { await page.evaluate((l) => { const s = window.S(); s.onNodes(s.project.clips.at(-1).id, () => l, `l${Math.random()}`, 'nodes'); }, l); await page.waitForTimeout(300); };
/** The picture at a time as an export has it, 64 by 36 points. */
const exact = async (page: Page, t = 0): Promise<number[]> => { await seek(page, t); return page.evaluate(async () => { const b = await createImageBitmap(await window.S().engine.photo()), c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d')!; g.drawImage(b, 0, 0, 64, 36); return [...g.getImageData(0, 0, 64, 36).data]; }); };
/** The film is small, because here every point is worked out without a graphics chip. */
const film = async (page: Page, colour: string) => { page.setDefaultTimeout(15_000); await still(page, colour); await page.evaluate(() => window.S().onProject({ set: { short: 180 } })); };
const FLOOR = sh('floor', 'object3d', {}, { kind: 5, 'size.x': 6, 'size.z': 6 }), HIGH = sh('high', 'fireshape', {}, { kind: 1, 'pos.y': 0.8, 'size.x': 0.5, 'size.y': 0.02, 'size.z': 0.3 }), NIGHT = sh('night', 'room3d', {}, { kind: 3, bright: 0.1 });
const GREEN = { 'col.r': 0, 'col.g': 1, 'col.b': 0, 'col2.r': 0, 'col2.g': 1, 'col2.b': 0, glow: 3, size: 0.06, vary: 0.2 }, scene = (ins: Record<string, string>, v: Record<string, number> = {}) => sh('scene', 'scene3d', { t1: 'floor', room: 'night', ...ins }, { 'size.x': 1.8, 'size.y': 1, 'size.z': 1.4, above: 12, ...v });
const green = (d: number[], from = 0, to = 36) => { let n = 0; for (let i = from * 256; i < to * 256; i += 4) if (d[i + 1] > 60 && d[i + 1] > d[i] * 1.6 && d[i + 1] > d[i + 2] * 1.6) n++; return n; };

test('particles fall, stay on the floor or go through it, and come out the same whichever way one gets there', async ({ vid: page }) => {
  test.setTimeout(240_000); await film(page, '#101010'); const rain = (hit: number) => sh('p', 'swarm', { shape: 'high' }, { ...GREEN, rate: 0, pop: 60, time: 2, long: 0.1, life: 8, speed: 0, fall: 6, hit });
  await lay(page, [FLOOR, HIGH, NIGHT, rain(2), scene({ swarm: 'p' }), OVER]); const high = await exact(page, 0.1), down = await exact(page, 1.2); expect(green(high)).toBeGreaterThan(8); expect(green(down)).toBeGreaterThan(8); expect(green(down, 0, 14)).toBe(0); expect(green(high, 0, 18)).toBeGreaterThan(4);
  await exact(page, 0.3); expect(await exact(page, 1.2)).toEqual(down); await lay(page, [FLOOR, HIGH, NIGHT, rain(0), scene({ swarm: 'p' }), OVER]); expect(green(await exact(page, 1.2))).toBe(0);
});
test('where one ends many begin', async ({ vid: page }) => {
  test.setTimeout(240_000); await film(page, '#101010'); const up = sh('up', 'swarm', { shape: 'dot' }, { ...GREEN, rate: 0, pop: 1, time: 2, long: 0.1, life: 0.5, vary: 0, speed: 1.4, spread: 0 }), dot = sh('dot', 'fireshape', {}, { 'size.x': 0.01, 'size.y': 0.01, 'size.z': 0.01 }), burst = sh('burst', 'swarm', { from: 'up' }, { ...GREEN, of: 4, each: 80, life: 2, speed: 1, spread: 180, keep: 0 });
  await lay(page, [FLOOR, NIGHT, dot, up, burst, scene({ swarm: 'up', swarm2: 'burst' }), OVER]); const one = green(await exact(page, 0.4)), many = green(await exact(page, 0.9)); expect(one).toBeGreaterThan(0); expect(many).toBeGreaterThan(one * 5);
});
test('particles that are things throw shadows, in every look', async ({ vid: page }) => {
  test.setTimeout(240_000); await film(page, '#101010'); const ball = sh('ball', 'object3d', {}, { kind: 1 }), day = sh('night', 'room3d'), drop = sh('p', 'swarm', { shape: 'high', look: 'ball' }, { as: 5, rate: 0, pop: 8, time: 2, long: 0.1, life: 8, vary: 0, speed: 0, fall: 0, drag: 0, size: 0.22 }), floor = (d: number[]) => { const l: number[] = []; for (let y = 22; y < 34; y++) for (let x = 14; x < 50; x++) l.push(d[(y * 64 + x) * 4]); return l; };
  for (const look of [0, 1, 2]) { const v = { look, passes: 4 }; await lay(page, [FLOOR, HIGH, day, ball, drop, scene({}, v), OVER]); const empty = floor(await exact(page, 0.3)); await lay(page, [FLOOR, HIGH, day, ball, drop, scene({ swarm: 'p' }, v), OVER]); const full = floor(await exact(page, 0.3)), darker = empty.map((q, i) => q - full[i]); expect(Math.max(...darker)).toBeGreaterThan(20); /* All of them, not only one. */ expect(darker.filter((q) => q > 8).length).toBeGreaterThan(8); }
});
test('solid ones rest beside each other on what they fell on, and lie in each other only when told to', async ({ vid: page }) => {
  test.setTimeout(240_000); await film(page, '#101010'); const ball = sh('ball', 'object3d', { stuff: 'red' }, { kind: 1 }), red = sh('red', 'stuff3d', {}, { 'col.r': 1, 'col.g': 0, 'col.b': 0, rough: 0.9 }), day = sh('night', 'room3d'), heap = (meet: number) => sh('p', 'swarm', { shape: 'high', look: 'ball' }, { as: 5, hit: 1, meet, rate: 0, pop: 24, time: 2, long: 0.1, life: 9, vary: 0, speed: 0, spin: 0, fall: 9, drag: 0, bounce: 0, grip: 1, size: 0.3 }), tight = { ...HIGH, v: { ...HIGH.v, 's.fireshape.size.x': 0.12, 's.fireshape.size.z': 0.12 } };
  const seen: number[] = []; for (const meet of [0, 1]) { await lay(page, [FLOOR, tight, day, red, ball, heap(meet), scene({ swarm: 'p' }), OVER]); const d = await exact(page, 1.6); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 60 && d[i] > d[i + 1] * 2) n++; seen.push(n); }
  console.log('red points', seen); expect(seen[1]).toBeGreaterThan(8); expect(seen[0]).toBeGreaterThan(seen[1] * 1.8);
});
test('a Sound number knows how loud the film is, band by band, for layers that start later too', () => {
  const rate = 8000, d = new Float32Array(rate * 2); for (let i = 0; i < d.length; i++) { const t = i / rate; d[i] = t < 1 ? Math.sin(2 * Math.PI * 60 * t) * 0.8 : Math.sin(2 * Math.PI * 3600 * t) * 0.4; } const b = { duration: 2, sampleRate: rate, length: d.length, numberOfChannels: 1, getChannelData: () => d } as unknown as AudioBuffer, [all, bass, , highs] = bandsOf(b);
  expect(bass[30]).toBeGreaterThan(0.8); expect(bass[90]).toBeLessThan(0.1); expect(highs[30]).toBeLessThan(0.1); expect(highs[90]).toBeGreaterThan(0.8); expect(all[30]).toBeGreaterThan(all[90]);
  const a = { id: 'a', kind: 'audio', name: '', url: '', duration: 2, w: 0, h: 0 } as Asset, pic = (id: string) => newClip({ ...a, id, kind: 'image', run: 4 } as Asset), first = pic('one'), second = pic('two'), places = (l: Clip[]) => { let at = 0; return l.map((clip) => ({ clip, start: at, end: (at += clip.to - clip.from) })); }; tune({ ...BLANK, clips: [first, second], audios: [newAudio(a, 4)] }, (id) => (id === 'a' ? b : undefined));
  expect(loudAt(first, 0.5, 1, 0, places)).toBe(0); expect(loudAt(second, 0.5, 1, 0, places)).toBeGreaterThan(0.6); expect(loudAt(second, 1.5, 1, 0, places)).toBeLessThan(0.1); expect(loudAt(second, 1.05, 1, 1, places)).toBeGreaterThan(0.5); tune({ ...BLANK, audios: [{ ...newAudio(a, 0), muted: true }] }, (id) => (id === 'a' ? b : undefined)); expect(loudAt(second, 0.5, 0, 0, places)).toBe(0);
});
