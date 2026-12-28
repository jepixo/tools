import { type Page } from '@playwright/test';
import fs from 'node:fs';
import { FABRICS } from '../../src/tools/video/cloth/fabrics';
import { dress, sewShirt, shirtOf, weigh } from '../../src/tools/video/cloth/dress';
import { clothAt, flatOf, piecesOf } from '../../src/tools/video/cloth/nodes';
import { moved, placeOn, reachOf, readCut, type Cutting } from '../../src/tools/video/cloth/pattern';
import type { ColourNode } from '../../src/tools/video/nodes';
import '../../src/tools/video/render/nodes';
import { pose, readBody, skin } from '../../src/tools/video/cloth/person';
import { Solver, type Scene } from '../../src/tools/video/cloth/solver';
import { settled } from '../../src/tools/video/group';
import { newNode } from '../../src/tools/video/nodes';
import { CLOTH_SETS, drape } from '../../src/tools/video/cloth/presets';
import { ALL, at, choose, expect, menu, seek, shut, still, test, undo } from './kit';

/* Cloth in the node editor: it falls, hangs and lies on things, it is the same every time, it takes a print, it tears, seams pull pieces together, and it can be made ahead. A machine for tests has no graphics card, so these cloths are small. */
type Node = { id: string; [k: string]: any };
const sh = (id: string, op: string, ins: Record<string, string> = {}, v: Record<string, number> = {}, more: object = {}): Node => ({ id, kind: 'shade', op, ins, from: [], v: Object.fromEntries(Object.entries(v).map(([k, x]) => [`s.${op}.${k}`, x])), ...more });
const RED = { 'col.r': 0.9, 'col.g': 0.05, 'col.b': 0.05, 'two.r': 0.9, 'two.g': 0.05, 'two.b': 0.05 };
/** A red sheet that hangs from its upper edge, in the middle of the picture. */
const SHEET = (piece: Record<string, number> = {}, more: Record<string, string> = {}, sim: Record<string, number> = {}, wires: Record<string, string> = {}): Node[] => [sh('fab', 'clothfabric', {}, RED), sh('pins', 'clothpin'), sh('sheet', 'clothpiece', { fabric: 'fab', i1: 'pins', ...more }, { wide: 1, high: 1, detail: 16, 'pos.y': 1, ...piece }), sh('sim', 'clothsim', { p1: 'sheet', ...wires }, { fine: 4, ...sim }), sh('cloth', 'cloth', { sim: 'sim' }, { above: 0, back: 1, dark: 0 })];
const OVER: Node = { id: 'z', v: {}, kind: 'merge', how: 'over', from: ['in', 'cloth'], out: true };
const lay = async (page: Page, l: Node[]) => { await page.evaluate((l) => { const s = window.S(); s.onNodes(s.project.clips.at(-1).id, () => l, `l${Math.random()}`, 'nodes'); }, l); await page.waitForTimeout(300); };
const nodes = (page: Page): Promise<Node[]> => page.evaluate(() => (window.S().project.clips.at(-1)?.nodes ?? []).map(({ baked, ...n }: any) => ({ ...n, baked: baked && Object.fromEntries(Object.entries(baked.shows).map(([k, l]: any) => [k, l.length])) })));
const show = async (page: Page) => { await page.evaluate(() => window.S().show('nodes', { mode: 'nodes' })); await page.locator('.ng-view:visible').first().waitFor(); await page.waitForTimeout(500); };
const box = (page: Page, id: string) => page.locator(`.ng-node[data-node="${id}"]`).first();
/** The picture at a time, 64 by 36 points, once the cloth has fallen up to there. */
const exact = async (page: Page, t: number): Promise<number[]> => { await seek(page, t); return page.evaluate(async () => { const b = await createImageBitmap(await window.S().engine.photo()), c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d')!; g.drawImage(b, 0, 0, 64, 36); return [...g.getImageData(0, 0, 64, 36).data]; }); };
/** The mean colour of a part of it, in shares of its width and height. */
const mean = (d: number[], x0 = 0, y0 = 0, x1 = 1, y1 = 1) => { const o = [0, 0, 0]; let n = 0; for (let y = Math.floor(y0 * 36); y < Math.ceil(y1 * 36); y++) for (let x = Math.floor(x0 * 64); x < Math.ceil(x1 * 64); x++) { for (let k = 0; k < 3; k++) o[k] += d[(y * 64 + x) * 4 + k]; n++; } return o.map((v) => v / n); };
/** How many points show the red cloth. */
const red = (d: number[]) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 40 && d[i] > d[i + 1] * 2) n++; return n; };
const apart = (a: number[], b: number[]) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0) / a.length;
const black = async (page: Page) => { page.setDefaultTimeout(15_000); await still(page, '#000000'); };

at(ALL, () => {
  test('the Add menu has whole cloths in it: a curtain comes as one node with its dials, and one step takes it back', async ({ vid: page }) => {
    test.setTimeout(180_000); await black(page); page.setDefaultTimeout(60_000); await lay(page, [{ id: 'z', v: {}, from: ['in'], out: true }]); await show(page); await menu(page, box(page, 'z')); await choose(page, 'Add a node', 'Cloth', 'Curtain'); await expect.poll(async () => (await nodes(page)).filter((n) => n.kind === 'group').map((n) => n.name), { timeout: 60_000 }).toEqual(['Curtain']); await shut(page);
    const l = await nodes(page), g = l.find((n) => n.kind === 'group')!; expect(g.face.knobs.map((k: { id: string }) => k.id)).toEqual(['g.size', 'g.wind', 'g.soft', 'g.detail']); expect(mean(await exact(page, 0.5), 0.35, 0.3, 0.65, 0.5)[0]).toBeGreaterThan(50); await undo(page); await expect.poll(async () => (await nodes(page)).length, { timeout: 60_000 }).toBe(1);
  });
});
test('a sheet hangs from its pins, and falls when they let go', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); await lay(page, [...SHEET(), OVER]); const hangs = await exact(page, 0.8); expect(red(hangs)).toBeGreaterThan(200); expect(mean(hangs, 0.45, 0.4, 0.55, 0.6)[0]).toBeGreaterThan(60);
  await lay(page, [...SHEET().map((n) => (n.id === 'pins' ? { ...n, v: { 's.clothpin.off': 0.1 } } : n)), OVER]); const fell = await exact(page, 1.4); expect(red(fell)).toBeLessThan(red(hangs) * 0.5); expect(mean(fell, 0.4, 0.2, 0.6, 0.5)[0]).toBeLessThan(5);
});
test('a cloth is the same every time it gets to a moment', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); await lay(page, [sh('wind', 'fireforce', {}, { power: 6, 'dir.z': 1 }), ...SHEET({}, {}, {}, { o1: 'wind' }), OVER]); const a = await exact(page, 0.9), other = await exact(page, 0.3), b = await exact(page, 0.9); expect(apart(a, other)).toBeGreaterThan(1); expect(apart(a, b)).toBeLessThan(0.5);
});
test('what the layer shows is printed on it, and lies the right way up', async ({ vid: page }) => {
  test.setTimeout(120_000); page.setDefaultTimeout(15_000); await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 640; c.height = 360; const g = c.getContext('2d')!; g.fillStyle = '#10c020'; g.fillRect(0, 0, 640, 180); g.fillStyle = '#1030e0'; g.fillRect(0, 180, 640, 180); await window.S().take([new File([await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!)))], 'half.png', { type: 'image/png' })], true); }); await expect.poll(() => page.evaluate(() => window.S().project.clips.length)).toBe(1);
  await lay(page, [...SHEET({}, { print: 'in' }), { id: 'z', v: {}, from: ['cloth'], out: true }]); const d = await exact(page, 0.6), up = mean(d, 0.46, 0.3, 0.54, 0.42), low = mean(d, 0.46, 0.6, 0.54, 0.72); expect(up[1]).toBeGreaterThan(up[2] * 2); expect(low[2]).toBeGreaterThan(low[1] * 2);
});
test('cloth that is pulled too hard tears, and cloth that never tears does not', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); const pulled = (tears: number) => [...SHEET({}, { i2: 'hand' }).map((n) => (n.id === 'fab' ? { ...n, v: { ...n.v, 's.clothfabric.tears': tears, 's.clothfabric.tear': 0.3 } } : n)), sh('hand', 'clothpin', {}, { side: 2, 'move.y': -1.2 }), OVER], low = (d: number[]) => mean(d, 0.4, 0.78, 0.6, 0.9)[0];
  await lay(page, pulled(1)); const torn = await exact(page, 1.2); await lay(page, pulled(0)); const whole = await exact(page, 1.2); expect(low(whole)).toBeGreaterThan(40); expect(low(torn)).toBeLessThan(low(whole) / 3); expect(mean(torn, 0.4, 0.3, 0.6, 0.6)[0]).toBeGreaterThan(40);
});
test('a seam pulls two pieces together', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); const two = (speed: number) => [sh('fab', 'clothfabric', {}, RED), sh('pins', 'clothpin'), sh('l', 'clothpiece', { fabric: 'fab', i1: 'pins' }, { wide: 0.6, high: 1, detail: 14, 'pos.x': -0.55, 'pos.y': 1 }), sh('r', 'clothpiece', { fabric: 'fab', i1: 'pins' }, { wide: 0.6, high: 1, detail: 14, 'pos.x': 0.55, 'pos.y': 1 }), sh('seam', 'clothseam', { a: 'l', b: 'r' }, { sideA: 1, sideB: 3, speed, from: 0.5, till: 1 }), sh('sim', 'clothsim', { p1: 'l', p2: 'r', s1: 'seam' }, { fine: 4 }), sh('cloth', 'cloth', { sim: 'sim' }, { above: 0, back: 1, dark: 0 }), OVER];
  await lay(page, two(0.01)); const open = mean(await exact(page, 1), 0.48, 0.32, 0.52, 0.42)[0]; await lay(page, two(2)); const shut_ = mean(await exact(page, 1), 0.48, 0.32, 0.52, 0.42)[0]; expect(open).toBeLessThan(8); expect(shut_).toBeGreaterThan(30);
});
test('a cloth is baked and plays from its pictures', async ({ vid: page }) => {
  test.setTimeout(180_000); await black(page); await page.evaluate(() => { const s = window.S(); s.onClip(s.project.clips[0].id, { to: 0.4 }); }); await lay(page, [...SHEET(), OVER]); const live = await exact(page, 0.3); await show(page); const b = box(page, 'cloth'), un = b.getByRole('button', { name: 'Unfold', exact: true }).first(); if (await un.count()) await un.evaluate((x) => (x as HTMLElement).click());
  await b.getByRole('button', { name: 'Bake', exact: true }).evaluate((x) => (x as HTMLElement).click()); await expect(b.getByRole('button', { name: 'Baked', exact: true })).toBeAttached({ timeout: 120_000 }); await seek(page, 0.3); await page.waitForTimeout(500); expect(apart(live, await exact(page, 0.3))).toBeLessThan(4);
});
test('a cloth moves while the film plays', async ({ vid: page }) => {
  test.setTimeout(120_000); await black(page); await lay(page, [...SHEET().map((n) => (n.id === 'pins' ? { ...n, v: { 's.clothpin.off': 0.05 } } : n)), OVER]); await exact(page, 0); const count = () => page.evaluate(() => { const c = window.S().engine.picture as HTMLCanvasElement, g = document.createElement('canvas'); g.width = 32; g.height = 18; const x = g.getContext('2d')!; x.drawImage(c, 0, 0, 32, 18); const d = x.getImageData(8, 3, 16, 5).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 40) n++; return n; });
  expect(await count()).toBeGreaterThan(20); await page.evaluate(() => { const e = window.S().engine; e.quality = 0.5; e.play(); }); await expect.poll(count, { timeout: 40_000, intervals: [100] }).toBeLessThan(8); await page.evaluate(() => window.S().engine.pause());
});
test('a mannequin gets sewn into a dress and walks in it', async ({ vid: page }) => {
  test.setTimeout(240_000); await black(page); page.setDefaultTimeout(60_000); await lay(page, [{ id: 'z', v: {}, from: ['in'], out: true }]); await show(page); await menu(page, box(page, 'z')); await choose(page, 'Add a node', 'Cloth', 'Mannequin in a dress'); await expect.poll(async () => (await nodes(page)).some((n) => n.op === 'clothbody'), { timeout: 60_000 }).toBe(true); await shut(page);
  const l = await nodes(page); await lay(page, l.map((n) => (n.op === 'clothpiece' ? { ...n, v: { ...n.v, 's.clothpiece.detail': 24 } } : n))); const d = await exact(page, 2.6), body = mean(d, 0.47, 0.35, 0.53, 0.5), legs = mean(d, 0.44, 0.78, 0.56, 0.92); expect(body[0]).toBeGreaterThan(50); expect(body[0]).toBeGreaterThan(body[1] * 2); expect(legs[1]).toBeGreaterThan(10); expect(legs[0]).toBeLessThan(legs[1] * 1.5);
});
for (const detail of [64, 96, 128]) test(`the dress stays on through a walk at ${detail}`, () => {
  test.setTimeout(240_000); const f = fs.readFileSync('src/tools/video/cloth/person.bin'), b = readBody(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer), who = { x: new Float32Array(b.n * 3), n: new Float32Array(b.n * 3), firm: b.firm, rough: 0.5 };
  const s: Scene = { ...dress(FABRICS.find((x) => x.id === 'silk')!.feel, detail), solids: [], bodies: [who], cuts: [], forces: [], gravity: 9.81, air: 1, floor: true, floorRough: 0.5, self: true, fine: 8, seed: 3 }; let cloth: Solver | undefined, chest = 0;
  for (let i = 0; i <= 200; i++) { const p = pose(i / 60, { pace: 0.6, dressed: 1.1 }); skin(b, p, who.x, who.n); s.gravity = weigh(i / 60); cloth ??= new Solver(s); cloth.step(s); chest = p.at[2][1]; }
  const { m, x } = cloth!; let low = 9; for (let i = 0; i < m.n; i++) if (m.uv[i * 2 + 1] > m.size[0][1] * 0.93) low = Math.min(low, x[i * 4 + 1]); expect(low - chest).toBeGreaterThan(0.15);
});
test('a finger pulls at the cloth while the film stands, and what it did can stay in the film', async ({ vid: page }) => {
  test.setTimeout(150_000); page.setDefaultTimeout(30_000); await black(page); await lay(page, [...SHEET(), OVER]); const calm = await exact(page, 0.5); await page.evaluate(() => { const s = window.S(); s.select({ kind: 'clip', id: s.project.clips.at(-1).id }); }); await show(page); await page.evaluate(() => window.S().setColour({ board: 'nodes', node: 'sheet' })); await page.locator('.fv-body:visible').first().waitFor();
  const pull = async (hold: number) => { const b = (await page.locator('.fv-body:visible').first().boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height * 0.55; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + b.width * 0.1, y, { steps: 4 }); await page.mouse.move(x + b.width * 0.22, y - b.height * 0.1, { steps: 6 }); await page.waitForTimeout(hold); }, look = () => page.evaluate(() => { const p = window.S().engine.picture, c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d')!; g.drawImage(p, 0, 0, 64, 36); return [...g.getImageData(0, 0, 64, 36).data]; });
  await pull(2500); expect(apart(await look(), calm)).toBeGreaterThan(2); expect(await page.evaluate(() => window.S().playing)).toBe(false); await page.mouse.up(); expect((await nodes(page)).some((n) => n.name === 'Hand')).toBe(false); expect(apart(await exact(page, 0.5), calm)).toBeLessThan(1);
  await page.locator('.fv-ways:visible').getByRole('button', { name: 'Keep what I pull in the film', exact: true }).click(); await pull(600); await page.mouse.up(); await expect.poll(async () => (await nodes(page)).filter((n) => n.name === 'Hand').length).toBe(1);
  const l = await nodes(page), hand = l.find((n) => n.name === 'Hand')!; expect(Object.values(l.find((n) => n.id === 'sheet')!.ins)).toContain(hand.id); expect(await page.evaluate((id) => window.S().project.clips.at(-1).keys[`n:${id}:s.clothpin.to.x`].length, hand.id)).toBeGreaterThan(1); await undo(page); await expect.poll(async () => (await nodes(page)).some((n) => n.name === 'Hand')).toBe(false);
});
test('a tear line opens at its time, and the lower half falls away', async ({ vid: page }) => {
  test.setTimeout(150_000); await black(page); const line = sh('line', 'clothtear', {}, { opens: 1, late: 0.3, takes: 0.2, wander: 0, x1: 0, y1: 0.5, x2: 1, y2: 0.5 }); await lay(page, [line, ...SHEET({}, { t1: 'line' }), OVER]);
  const whole = red(await exact(page, 0.2)), open = red(await exact(page, 1.6)); expect(whole).toBeGreaterThan(50); expect(open).toBeLessThan(whole * 0.7); expect(open).toBeGreaterThan(whole * 0.3);
});
test('a pillow keeps its air, beans stay in a heap, and a cape stays with the person who wears it', () => {
  const still_: Omit<Scene, 'pieces' | 'seams'> = { solids: [], cuts: [], forces: [], gravity: 9.81, air: 1, floor: true, floorRough: 0.5, self: true, fine: 8, seed: 3 }, cotton = { ...FABRICS.find((x) => x.id === 'cotton')!.feel, tear: 0 };
  const high = (full: number) => { const side = (z: number) => ({ piece: { kind: 'sheet' as const, size: [0.6, 0.45] as [number, number], pos: [0, 0.2 + z, 0] as [number, number, number], turn: [-90, 0, 0] as [number, number, number], detail: 24, form: 'flat' as const, much: 0, thick: 0.004 }, fabric: cotton, pins: [] }), s: Scene = { ...still_, pieces: [side(0.02), side(-0.02)], full: [full, full], seams: [0, 1, 2, 3].map((i) => ({ a: 0, aSide: i, b: 1, bSide: i, flip: false, speed: 1, tear: 0, on: true })) }, c = new Solver(s); for (let i = 0; i < 150; i++) c.step(s); let top = 0; for (let i = 0; i < c.m.n; i++) top = Math.max(top, c.x[i * 4 + 1]); return top; };
  expect(high(0.9)).toBeGreaterThan(0.1); expect(high(0.9)).toBeGreaterThan(high(0) * 1.5);
  const round = (z: number) => ({ piece: { kind: 'round' as const, size: [0.86, 0.86] as [number, number], pos: [0, 0.45 + z * 0.64, z * 0.77] as [number, number, number], turn: [-40, 0, 0] as [number, number, number], detail: 28, form: 'flat' as const, much: 0, thick: 0.004 }, fabric: { ...FABRICS.find((x) => x.id === 'denim')!.feel, tear: 0 }, pins: [] }), sack: Scene = { ...still_, pieces: [round(0.02), round(-0.02)], full: [0.68, 0.68], heavy: [25, 25], seams: [0, 1, 2, 3].map((i) => ({ a: 0, aSide: i, b: 1, bSide: i, flip: false, speed: 1, tear: 0, on: true })) }, bag = new Solver(sack), top = () => { let t = 0; for (let i = 0; i < bag.m.n; i++) t = Math.max(t, bag.x[i * 4 + 1]); return t; };
  for (let i = 0; i < 90; i++) bag.step(sack); const heap = top(); for (let i = 0; i < 150; i++) bag.step(sack); expect(heap).toBeGreaterThan(0.25); expect(Math.abs(top() - heap)).toBeLessThan(0.02);
  const f = fs.readFileSync('src/tools/video/cloth/person.bin'), b = readBody(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer), who = { x: new Float32Array(b.n * 3), n: new Float32Array(b.n * 3), firm: b.firm, rough: 0.5 }, s: Scene = { ...still_, bodies: [who], seams: [], pieces: [{ piece: { kind: 'cape', size: [1.15, 1.28], pos: [0, 0.84, -0.06], turn: [6, 0, 0], detail: 32, form: 'flat', much: 0, thick: 0.004 }, fabric: cotton, pins: [{ how: 'points', worn: true, side: 0, many: 60, wide: 0, move: [0, 0, 0], turn: [0, 0, 0], gather: 0.92, on: true, firm: 1 }] }] }; let c: Solver | undefined, chest = [0, 0, 0];
  for (let i = 0; i <= 200; i++) { const p = pose(i / 60, { pace: 1, dressed: 0 }); skin(b, p, who.x, who.n); c ??= new Solver(s); c.step(s); chest = p.at[3]; } const { m, x } = c!; for (const i of m.edge(0, 0)) expect(Math.hypot(x[i * 4] - chest[0], x[i * 4 + 1] - chest[1], x[i * 4 + 2] - chest[2])).toBeLessThan(0.35); for (let i = 0; i < m.n; i++) expect(Math.abs(x[i * 4 + 1] - 0.9)).toBeLessThan(1.2);
});
test('sleeves stay on the arms while a person in a shirt walks', () => {
  test.setTimeout(240_000); const f = fs.readFileSync('src/tools/video/cloth/person.bin'), b = readBody(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer), who = { x: new Float32Array(b.n * 3), n: new Float32Array(b.n * 3), firm: b.firm, rough: 0.5 }, W = 0.9, H = 0.66, feel = { ...FABRICS.find((x) => x.id === 'jersey')!.feel, tear: 0 };
  const s: Scene = { pieces: [true, false].map((front) => ({ piece: { kind: 'panel', size: [W, H], pos: [0, 1.21, front ? 0.19 : -0.17], turn: [0, 0, 0], detail: 64, form: 'flat', much: 0, thick: 0.004, cutout: shirtOf(W, H, front) }, fabric: feel, pins: [] })), seams: sewShirt(W, H).map(([side, from, till]) => ({ a: 0, aSide: side, b: 1, bSide: side, flip: false, part: [from, till], speed: 0.9, tear: 0, on: true })), solids: [], bodies: [who], cuts: [], forces: [], gravity: 9.81, air: 1, floor: false, floorRough: 0.5, self: true, fine: 8, seed: 3 }; let c: Solver | undefined, at: number[][] = [];
  for (let i = 0; i <= 200; i++) { const p = pose(i / 60, { pace: 0.6, dressed: 1.1 }); skin(b, p, who.x, who.n); s.gravity = weigh(i / 60); c ??= new Solver(s); c.step(s); at = p.at; }
  // The seam above each arm is still outside of the arm, close to it.
  const { m, x } = c!, top = m.edge(0, 0); for (const [end, upper, elbow] of [[top[0], 13, 14], [top[top.length - 1], 6, 7]]) { const a = at[upper], e = at[elbow], q = [0, 1, 2].map((k) => x[end * 4 + k]), l = e.map((v, k) => v - a[k]), t = l.reduce((r, v, k) => r + v * (q[k] - a[k]), 0) / l.reduce((r, v) => r + v * v, 0); expect(t).toBeGreaterThan(0.4); expect(Math.hypot(...q.map((v, k) => v - a[k] - l[k] * t))).toBeLessThan(0.16); }
});
test('cloth falls on every shape of a 3D Object, right where it is seen', () => {
  for (const [kind, name] of ['box', 'ball', 'tube', 'cone', 'ring', 'plane', 'round plane', 'prism'].entries()) {
    const l = [sh('fab', 'clothfabric', {}, { tear: 0 }), sh('sheet', 'clothpiece', { fabric: 'fab' }, { wide: 0.9, high: 0.9, detail: 28, 'pos.y': 0.75, 'turn.x': -90 }), sh('thing', 'object3d', {}, { kind, 'size.x': 0.5, 'size.y': 0.4, 'size.z': 0.5, 'pos.y': kind === 5 || kind === 6 ? 0.4 : 0 }), sh('sim', 'clothsim', { p1: 'sheet', x1: 'thing:x' }, { floor: 1 })] as ColourNode[], s = clothAt(l, l[3], 0, piecesOf(l, l[3])), c = new Solver(s); expect(s.solids.length).toBeGreaterThan(0.5); for (let i = 0; i < 100; i++) c.step(s);
    let top = 0; for (let i = 0; i < c.m.n; i++) top = Math.max(top, c.x[i * 4 + 1]); expect(top, name).toBeGreaterThan(0.39); expect(top, name).toBeLessThan(0.45);
  }
});
/** A ready-made cloth without its picture, some steps on. `v` turns the dials of its group. */
const ready = (id: string, v: Record<string, number> = {}, /** A share of its points, as the preview takes for its quick version. */ share = 1) => {
  const all = drape([newNode()], CLOTH_SETS.find((x) => x.id === id)!).list; Object.assign(all.find((n) => n.kind === 'group')!.v, v); const l = settled(all), sim = l.find((n) => n.op === 'clothsim')!, pieces = piecesOf(l, sim, [], share).map((p) => ({ ...p, detail: p.laid ? p.detail : Math.max(8, Math.round(p.detail * share)) })), body = l.find((n) => n.op === 'clothbody'), f = fs.readFileSync('src/tools/video/cloth/person.bin'), b = readBody(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer), who = { x: new Float32Array(b.n * 3), n: new Float32Array(b.n * 3), firm: b.firm, rough: 0.5 }, moves = { pace: body?.v['s.clothbody.pace'] ?? 0.6, dressed: body?.v['s.clothbody.dressed'] ?? 0, apart: body?.v['s.clothbody.apart'] ?? 0 }; let c: Solver | undefined, i = 0, person = pose(0, moves);
  return { to: (last: number) => { for (; i <= last; i++) { const s = clothAt(l, sim, i / 60, pieces); if (body) { person = pose(i / 60, moves); skin(b, person, who.x, who.n); s.bodies = [who]; } c ??= new Solver(s); c.step(s); } return c!; }, at: () => person.at, who };
};
/** Places of the points of a piece. */
const points = (c: Solver, piece: number) => Array.from({ length: c.m.n }, (_, i) => i).filter((i) => c.m.of[i] === piece).map((i) => [c.x[i * 4], c.x[i * 4 + 1], c.x[i * 4 + 2]]), split = (c: Solver, [a, b]: number[]) => Math.hypot(...[0, 1, 2].map((k) => c.x[a * 4 + k] - c.x[b * 4 + k]));
test('a rope hangs as deep as its length says, and a bridge keeps its planks until it snaps', () => {
  const rope = ready('rope').to(200), low = Math.min(...points(rope, 0).map((p) => p[1])); /* 1.62 m wide and 22 percent longer than that. */ expect(1.24 - low).toBeGreaterThan(0.4); expect(1.24 - low).toBeLessThan(0.6); expect(rope.long().mean).toBeLessThan(0.02);
  const whole = ready('bridge').to(150), tied = whole.sewn(); expect(tied.length).toBeGreaterThanOrEqual(80); for (const q of tied) expect(split(whole, q)).toBeLessThan(0.02); expect(Math.min(...points(whole, 0).map((p) => p[1]))).toBeGreaterThan(0);
  const snaps = ready('bridge', { 'g.snap': 0.5 }), c = snaps.to(300); expect(Math.min(...points(c, 0).map((p) => p[1]))).toBeLessThan(-0.6); for (const q of c.sewn()) expect(split(c, q)).toBeLessThan(0.03); /* Nothing is left in the middle. */ expect(points(c, 0).filter((p) => Math.abs(p[0]) < 0.4).length).toBe(0);
});
test('balloons pull their strings tight, and keep their air', () => {
  const c = ready('balloons').to(240), size = (piece: number) => { const l = points(c, piece); return [0, 1, 2].map((k) => Math.max(...l.map((p) => p[k])) - Math.min(...l.map((p) => p[k]))); }; for (let k = 0; k < 5; k++) { const [x, y, z] = size(k), low = Math.min(...points(c, k).map((p) => p[1])); expect(low).toBeGreaterThan(0.7); expect(y).toBeGreaterThan(0.4); expect(Math.min(x, z)).toBeGreaterThan(0.36); expect(Math.max(x, z)).toBeLessThan(0.62); } for (const q of c.sewn()) expect(split(c, q)).toBeLessThan(0.02);
});
for (const id of ['rope', 'bridge', 'balloons', 'washing', 'trousers', 'jacket', 'puffer']) test(`the quick version of ${id} is where the fine one is`, () => {
  test.setTimeout(240_000); const mid = (c: Solver, k: number) => { const l = points(c, k); return [0, 1, 2].map((e) => l.reduce((r, p) => r + p[e], 0) / l.length); }, fine = ready(id).to(150);
  for (const share of [0.45, 0.6, 0.7, 0.8]) { const c = ready(id, {}, share).to(150), n = c.m.of.slice(0, c.m.n).reduce((r, k) => Math.max(r, k), 0) + 1; for (let k = 0; k < n; k++) { const a = mid(fine, k), b = mid(c, k); expect(Math.hypot(...a.map((q, e) => q - b[e])), `${share}, piece ${k}`).toBeLessThan(id === 'balloons' || id === 'washing' ? 0.25 : 0.1); } }
});
for (const [id, piece] of [['trousers', 0], ['jacket', 0], ['puffer', 0]] as const) test(`${id} stay on a person who walks`, () => {
  test.setTimeout(240_000); const all = ready(id), c = all.to(300), at = all.at(), own = points(c, piece), ys = own.map((p) => p[1]), gaps = c.sewn().map((q) => split(c, q)); /* Only corners where several panels meet may gape a little; the picture closes them. */ expect(gaps.reduce((a, q) => a + q, 0) / gaps.length).toBeLessThan(0.002); expect(Math.max(...gaps)).toBeLessThan(0.05);
  if (id === 'trousers') { /* The waistband is above the hips, and the legs reach down to the ankles. */ expect(Math.max(...ys) - at[0][1]).toBeGreaterThan(0.05); expect(Math.min(...ys)).toBeLessThan(0.22);
    /* The waistband is straight, though an arm hangs beside it, and the hems lie over the feet, not in them. */ const { m, x } = c, top = m.laid[0]!.ends[1].map((i) => x[i * 4 + 1]), f = fs.readFileSync('src/tools/video/cloth/person.bin'), b = readBody(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer), { who } = all; expect(Math.max(...top) - Math.min(...top)).toBeLessThan(0.025);
    let low = 0, inside = 0; for (let k = 0; k < m.count * 4; k += 4) { const p = [0, 1, 2].map((e) => [0, 1, 2, 3].reduce((r, q) => r + x[m.quads[k + q] * 4 + e] / 4, 0)); if (p[1] > 0.3) continue; low++; let near = 9e-4, best = -1; for (const g of b.firm) { const d = [0, 1, 2].reduce((r, e) => r + (who.x[g * 3 + e] - p[e]) ** 2, 0); if (d < near) { near = d; best = g; } } if (best >= 0 && [0, 1, 2].reduce((r, e) => r + (p[e] - who.x[best * 3 + e]) * who.n[best * 3 + e], 0) < 0) inside++; } expect(low).toBeGreaterThan(200); expect(inside / low).toBeLessThan(0.005); }
  else { /* The collar is around the neck, and each sleeve has its end at a wrist. */ expect(Math.abs(Math.max(...ys) - at[3][1])).toBeLessThan(0.12); for (const wrist of [8, 15]) expect(Math.min(...own.map((p) => Math.hypot(...p.map((v, k) => v - at[wrist][k]))))).toBeLessThan(0.14); }
});
for (const id of ['jacket', 'puffer']) test(`the jeans stay under the ${id} while a person walks`, () => {
  test.setTimeout(240_000); const all = ready(id); let out = 0, seen = 0;
  for (let to = 95; to <= 260; to += 15) {
    const c = all.to(to), { m, x } = c, n = new Float64Array(m.n * 3), low = Math.min(...points(c, 0).map((p) => p[1])), dot = (a: number, b: number) => n[a * 3] * n[b * 3] + n[a * 3 + 1] * n[b * 3 + 1] + n[a * 3 + 2] * n[b * 3 + 2];
    for (let k = 0; k < m.count * 4; k += 4) { const [a, b, , d] = [0, 1, 2, 3].map((e) => m.quads[k + e] * 4), u = [0, 1, 2].map((e) => x[b + e] - x[a + e]), v = [0, 1, 2].map((e) => x[d + e] - x[a + e]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (let e = 0; e < 4; e++) for (let o = 0; o < 3; o++) n[m.quads[k + e] * 3 + o] += f[o]; }
    for (let k = 0; k < m.n; k++) {
      if (m.of[k] !== 1 || x[k * 4 + 1] < low + 0.02) continue; let near = 0.03 * 0.03, best = -1; for (let g = 0; g < m.n; g++) { if (m.of[g] !== 0 || dot(g, k) <= 0) continue; const d = [0, 1, 2].reduce((r, e) => r + (x[g * 4 + e] - x[k * 4 + e]) ** 2, 0); if (d < near) { near = d; best = g; } }
      if (best < 0) continue; seen++; if ([0, 1, 2].reduce((r, e) => r + (x[k * 4 + e] - x[best * 4 + e]) * n[best * 3 + e], 0) > 0) out++;
    }
  }
  /* A point or two may touch the hem for a moment. Without `under` in the solver it is 2 to 3 in a hundred. */ expect(seen).toBeGreaterThan(200); expect(out / seen).toBeLessThan(0.008);
});
test('a flag waves, but does not tremble from picture to picture', () => {
  const all = ready('flag'), last: Float32Array[] = []; let sum = 0, many = 0; for (let t = 0; t <= 180; t++) { const c = all.to(t); last.push(c.x.slice(0, c.m.n * 4)); if (last.length > 5) last.shift(); if (t < 60) continue; const [a, b, d, e, f] = last; for (let i = 0; i < c.m.n; i++) { sum += Math.hypot(...[0, 1, 2].map((k) => (a[i * 4 + k] - 4 * b[i * 4 + k] + 6 * d[i * 4 + k] - 4 * e[i * 4 + k] + f[i * 4 + k]) / 16)); many++; } }
  /* Metres that a point is off a smooth way. It was twice as much when the wind lifted every ripple at once. */ expect(sum / many).toBeLessThan(0.0045);
});
test('clothes are taken in at one place, and let out at another', () => {
  test.setTimeout(240_000); /* How wide a piece is between two heights, in the middle of the body. */ const wide = (c: Solver, piece: number, low: number, high: number) => { const l = points(c, piece).filter((p) => p[1] > low && p[1] < high && Math.abs(p[0]) < 0.3); return Math.max(...l.map((p) => p[2])) - Math.min(...l.map((p) => p[2])); }, around = (id: string, v: Record<string, number>, low: number, high: number) => wide(ready(id, v).to(100), 0, low, high);
  const waist = [0, 1, 2].map((x) => around('jacket', { 'g.waist': x }, 0.98, 1.05)); expect(waist[0]).toBeLessThan(waist[1] - 0.03); expect(waist[2]).toBeGreaterThan(waist[1]);
  /* Nothing changes elsewhere, and a dial that rests changes nothing at all. */ const chest = [0, 1].map((x) => around('jacket', { 'g.waist': x }, 1.25, 1.32)); expect(Math.abs(chest[0] - chest[1])).toBeLessThan(0.05); const a = ready('jacket', { 'g.waist': 1 }).to(40), b = ready('jacket').to(40); expect(Array.from(a.x)).toEqual(Array.from(b.x));
});
test('clothes are laid flat, and cut anew where an outline was moved', () => {
  test.setTimeout(240_000); const l = settled(drape([newNode()], CLOTH_SETS.find((x) => x.id === 'trousers')!).list), legs = l.find((n) => n.op === 'clothpiece')!, sim = l.find((n) => n.op === 'clothsim')!, all = flatOf(l, legs); expect(all.map((p) => p.name)).toEqual(['Right front leg', 'Right back leg', 'Left front leg', 'Left back leg']); expect(all[0].twin).toEqual({ name: 'Left front leg', flip: true });
  /* Threads are as long flat as they are worn, but for a little that no body allows. */ const made = piecesOf(l, sim)[0].laid!, reach = reachOf(made), p = made.panels![0], at = placeOn(all[0]); let off = 0; for (let j = 0; j < p.ny; j++) { const a = at(0.5, j / p.ny), b = at(0.5, (j + 1) / p.ny), i = p.o + j * (p.nx + 1) + p.nx / 2; off += Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) / reach(Math.floor(i), Math.floor(i) + p.nx + 1) - 1) / p.ny; } expect(off).toBeLessThan(0.06);
  /* Shorts: the hems of both legs go up, on both sides of the body. */ let c: Cutting = { pieces: {} }; for (const name of ['Right front leg', 'Right back leg']) for (const t of [0, 1]) c = moved(c, all, name, { side: 0, t, by: [0, 40] }); expect(Object.keys(c.pieces).length).toBe(4); expect(readCut(JSON.stringify(c))).toEqual(c); expect(readCut('{"pieces":{"a":{"moves":[{"side":9}]}}}')).toEqual({ pieces: {} });
  const cut = [...l.map((n) => (n === legs ? { ...n, ins: { ...n.ins, cut: 'paper:t' } } : n)), { ...newNode(), id: 'paper', kind: 'shade', op: 'clothcut', ins: {}, say: { cut: JSON.stringify(c) } } as ColourNode], less = piecesOf(cut, sim)[0].laid!; expect(Math.min(...less.x.filter((_, i) => i % 3 === 1))).toBeGreaterThan(0.42); expect(less.panels![0].ny).toBeLessThan(p.ny - 5);
  /* An empty pattern changes nothing. */ expect(piecesOf(cut.map((n) => (n.id === 'paper' ? { ...n, say: {} } : n)), sim)[0].laid!.x).toEqual(made.x);
  /* A longer front of a jacket is still sewn to its sleeves stitch by stitch, also when there are few points. */ const J = settled(drape([newNode()], CLOTH_SETS.find((x) => x.id === 'jacket')!).list), worn = J.find((n) => n.op === 'clothpiece' && flatOf(J, n).length === 6)!, sew = J.find((n) => n.op === 'clothsim')!, F = flatOf(J, worn); let long: Cutting = { pieces: {} }; for (const g of F[0].grips.filter((g) => g.side === 0)) long = moved(long, F, F[0].name, { side: 0, t: g.t, by: [0, -11] });
  const J2 = [...J.map((n) => (n === worn ? { ...n, ins: { ...n.ins, cut: 'paper' } } : n)), { ...newNode(), id: 'paper', kind: 'shade', op: 'clothcut', ins: {}, say: { cut: JSON.stringify(long) } } as ColourNode], holes = (l: ColourNode[], share: number) => { const m = piecesOf(l, sew, [], share).map((x) => x.laid!).find((x) => x.panels!.length === 6)!, of = (i: number) => m.panels!.findLastIndex((q) => i >= q.o); return m.sewn!.filter(([a, b]) => of(a) !== of(b) && Math.max(of(a), of(b)) > 3).length; }; for (const share of [1, 0.5]) expect(holes(J2, share)).toBe(holes(J, share));
});

at(['desktop', 'upright'], () => {
  test('the pattern of trousers opens from their node, and a hem pulled down makes both legs longer, in one step back', async ({ vid: page }) => {
    test.setTimeout(180_000); await black(page); page.setDefaultTimeout(60_000); await lay(page, [sh('denim', 'clothfabric'), sh('jeans', 'clothpiece', { fabric: 'denim' }, { kind: 11 }, { open: true }), { id: 'z', v: {}, from: ['in'], out: true }]); await show(page);
    await box(page, 'jeans').getByRole('button', { name: 'Open the pattern' }).evaluate((b: HTMLElement) => b.click()); const table = page.locator('.ct-table:visible'); await table.waitFor(); await expect(table.locator('.ct-piece')).toHaveCount(2); await expect(table.locator('.ct-name').first()).toHaveText('Front leg ×2'); /* On a phone a piece is tapped first, and comes closer. */ if (page.viewportSize()!.width < 600) { await expect(table.locator('.ct-grip')).toHaveCount(0); await table.locator('.ct-piece').first().click(); } else await expect(table.locator('.ct-grip').first()).toBeVisible();
    const cut = async (): Promise<Cutting> => readCut((await nodes(page)).find((n) => n.op === 'clothcut')?.say?.cut), hem = await table.locator('g > path.ct-grab').first().evaluate((e) => { const q = e as SVGPathElement, p = q.getPointAtLength(q.getTotalLength() * 0.3), m = q.getScreenCTM()!; return [p.x * m.a + m.e, p.y * m.d + m.f]; });
    await page.mouse.move(hem[0], hem[1]); await page.mouse.down(); await page.mouse.move(hem[0], hem[1] - 40, { steps: 4 }); await expect(page.locator('.ct-says:visible')).toContainText('Moved'); await page.mouse.up(); await expect.poll(async () => Object.keys((await cut()).pieces).sort()).toEqual(['Left front leg', 'Right front leg']); const a = await cut(); for (const l of Object.values(a.pieces)) for (const m of l.moves!) expect(m.by[1]).toBeGreaterThan(3); await expect(table.locator('.ct-was')).toHaveCount(1); expect((await nodes(page)).find((n) => n.id === 'jeans')!.ins.cut).toBeTruthy();
    await undo(page); await expect.poll(async () => (await nodes(page)).some((n) => n.op === 'clothcut')).toBe(false);
  });
});
