import gifenc from 'gifenc';
import { decompressFrames, parseGIF } from 'gifuct-js';
import { body, drop, expect, open, run, save, test, warn } from './kit';
import { clear, feed, look, near, slide } from './media-read';
import { unzip } from './pdf-read';

const RED = [255, 0, 0, 255], WHITE = [255, 255, 255, 255];
const latin = (b: Buffer, from: number, to: number) => b.toString('latin1', from, to);
const MAGIC: Record<string, [ext: string, (b: Buffer) => boolean]> = {
  jpg: ['jpg', (b) => b.readUInt16BE(0) === 0xffd8], png: ['png', (b) => latin(b, 1, 4) === 'PNG'], webp: ['webp', (b) => latin(b, 8, 12) === 'WEBP'], avif: ['avif', (b) => latin(b, 4, 12) === 'ftypavif'],
  gif: ['gif', (b) => latin(b, 0, 6) === 'GIF89a'], bmp: ['bmp', (b) => latin(b, 0, 2) === 'BM'], ico: ['ico', (b) => b.readUInt32BE(0) === 0x100], icns: ['icns', (b) => latin(b, 0, 4) === 'icns' && b.readUInt32BE(4) === b.length],
  tiff: ['tiff', (b) => ['II', 'MM'].includes(latin(b, 0, 2))], psd: ['psd', (b) => latin(b, 0, 4) === '8BPS'], tga: ['tga', (b) => b[2] === 2], qoi: ['qoi', (b) => latin(b, 0, 4) === 'qoif'], pnm: ['ppm', (b) => latin(b, 0, 2) === 'P6'],
  svg: ['svg', (b) => latin(b, 0, 4) === '<svg'], base64: ['txt', (b) => latin(b, 0, 22) === 'data:image/png;base64,'],
};

test.describe('converting', () => {
  for (const [to, [ext, real]] of Object.entries(MAGIC)) test(`PNG to ${to}, and one pixel to ${to}`, async ({ page }) => {
    await open(page, `image-to-${to}`); await drop(page, 'photo.png');
    const made = await save(page); expect(made.name).toBe(`photo.${ext}`); expect(real(made.bytes)).toBe(true);
    if (!['ico', 'icns', 'base64'].includes(to)) {
      // Read it back with the tool itself: the picture is the same size and colour.
      await open(page, 'image-to-png'); await clear(page); await feed(page, made);
      const was = await look(page, { name: 'photo.png', bytes: (await import('node:fs')).readFileSync((await import('./fixtures')).file('photo.png')) }, [0.1, 0.1], [0.5, 0.5], [0.9, 0.9]);
      const now = await look(page, await save(page), [0.1, 0.1], [0.5, 0.5], [0.9, 0.9]);
      expect([now.w, now.h]).toEqual([320, 200]); now.at.forEach((c, i) => expect(near(c, was.at[i], 20), `${c} ${was.at[i]}`).toBe(true));
    }
    await open(page, `image-to-${to}`); await clear(page); await drop(page, 'dot.png'); expect(real((await save(page)).bytes)).toBe(true);
  });

  for (const from of ['photo.jpg', 'photo.webp', 'pic.svg', 'four.gif']) test(`${from} to PNG`, async ({ page }) => {
    await open(page, 'image-to-png'); await drop(page, from); const { w } = await look(page, await save(page)); expect(w).toBe({ 'pic.svg': 120, 'four.gif': 40 }[from] ?? 320);
  });
  test('see-through turns white in a JPG and stays in a PNG', async ({ page }) => {
    await open(page, 'image-to-jpg'); await drop(page, 'clear.png'); expect(near((await look(page, await save(page), [0.9, 0.5])).at[0], WHITE)).toBe(true);
    await open(page, 'image-to-png'); await clear(page); await drop(page, 'clear.png'); expect((await look(page, await save(page), [0.9, 0.5])).at[0][3]).toBe(0);
  });
  test('two files of the same name both come out', async ({ page }) => {
    await open(page, 'image-to-webp'); await drop(page, 'photo.png', 'photo.jpg', 'tall.jpg');
    await expect(page.locator('.dl-link')).toContainText('3'); expect(Object.keys(await unzip((await save(page)).bytes)).sort()).toEqual(['photo-2.webp', 'photo.webp', 'tall.webp']);
  });
  test('one bad file does not stop the others', async ({ page }) => {
    await open(page, 'image-to-webp'); await drop(page, 'broken.png', 'photo.png'); await expect(warn(page)).toContainText('broken.png'); await expect(page.locator('.dl-link')).toContainText('photo.webp');
  });
  for (const bad of ['broken.png', 'empty.png']) test(`says so for ${bad}`, async ({ page }) => { await open(page, 'compress-image'); await drop(page, bad); await expect(warn(page)).toContainText(bad); });
  for (const ext of ['heic', 'tiff', 'psd', 'tga', 'qoi', 'ppm']) test(`says so for a broken .${ext}`, async ({ page }) => { await open(page, 'image-to-png'); await feed(page, { name: `bad.${ext}`, bytes: Buffer.from('nonsense nonsense nonsense') }); await expect(warn(page)).toContainText(`bad.${ext}`, { timeout: 20_000 }); });
  test('reads a packed TGA', async ({ page }) => { const b = Buffer.from([0, 0, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 1, 0, 24, 0x20, 0x81, 0, 0, 255, 0x01, 255, 0, 0, 0, 255, 0]); await open(page, 'image-to-png'); await feed(page, { name: 'x.tga', bytes: b }); expect((await look(page, await save(page), [0, 0], [0.3, 0], [0.55, 0], [0.8, 0])).at).toEqual([RED, RED, [0, 0, 255, 255], [0, 255, 0, 255]]); });
  for (const [kind, text] of [['P1', 'P1\n2 1\n1 0\n'], ['P2', 'P2\n2 1\n255\n0 255\n'], ['P3', 'P3\n2 1\n255\n0 0 0 255 255 255\n'], ['P4', Buffer.from([0x50, 0x34, 10, 0x32, 32, 0x31, 10, 0x80])], ['P6 of 0 to 15', Buffer.from([...Buffer.from('P6 2 1 15\n'), 0, 0, 0, 15, 15, 15])]] as const)
    test(`reads a ${kind} picture`, async ({ page }) => { await open(page, 'image-to-png'); await feed(page, { name: 'x.ppm', bytes: Buffer.from(text as string) }); const p = await look(page, await save(page), [0, 0], [0.9, 0]); expect(p.at).toEqual([[0, 0, 0, 255], WHITE]); });
});

test.describe('changing', () => {
  const width = (page: import('@playwright/test').Page, v: string) => page.getByPlaceholder(/original/i).fill(v);
  for (const [v, w, h] of [['100', 100, 63], ['1', 1, 1], ['1000', 1000, 625], ['0', 320, 200], ['-5', 320, 200], ['', 320, 200]] as const) test(`resize to "${v}"`, async ({ page }) => {
    await open(page, 'resize-image'); await width(page, v); await drop(page, 'photo.png'); await page.waitForTimeout(100);
    const made = await look(page, await save(page)); expect([made.w, made.h]).toEqual([w, h]);
  });
  test('a width no browser can draw is refused in words', async ({ page }) => { await open(page, 'resize-image'); await width(page, '900000'); await drop(page, 'photo.png'); await expect(warn(page)).toBeVisible({ timeout: 20_000 }); });
  test('black and white', async ({ page }) => { await open(page, 'black-and-white-image'); await drop(page, 'photo.png'); const [r, g, b] = (await look(page, await save(page), [0.05, 0.05])).at[0]; expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(8); });
  test('flip and rotate', async ({ page }) => {
    await open(page, 'image-to-png'); await page.getByLabel(/flip/i).check(); await drop(page, 'clear.png'); let p = await look(page, await save(page), [0.1, 0.5], [0.9, 0.5]); expect(p.at[0][3]).toBe(0); expect(p.at[1]).toEqual(RED);
    await clear(page); await page.getByRole('button', { name: /rotate 90/i }).click(); await drop(page, 'clear.png'); p = await look(page, await save(page), [0.5, 0.1], [0.5, 0.9]); expect([p.w, p.h]).toEqual([60, 100]); expect(p.at[0]).toEqual(RED); expect(p.at[1][3]).toBe(0);
  });
  for (const text of ['Mine', 'मेरा फ़ोटो', 'x'.repeat(400)]) test(`watermark "${text.slice(0, 12)}"`, async ({ page }) => {
    await open(page, 'image-to-png'); await drop(page, 'photo.png'); const plain = await save(page); await body(page).locator('input.input:not([type=number])').fill(text); await page.waitForTimeout(600); expect((await save(page)).bytes.equals(plain.bytes)).toBe(false);
  });
  // An Exif block that says "turn me a quarter", put in front of a JPG.
  const tagged = async () => { const b = (await import('node:fs')).readFileSync((await import('./fixtures')).file('photo.jpg')); const tiff = Buffer.from('4d4d002a00000008000101120003000000010006000000000000', 'hex'), body = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]), head = Buffer.from([0xff, 0xe1, 0, body.length + 2]); return { name: 'phone.jpg', bytes: Buffer.concat([b.subarray(0, 2), head, body, b.subarray(2)]) }; };
  test('phone photo: metadata gone, right way up', async ({ page }) => {
    await open(page, 'strip-photo-metadata'); const phone = await tagged(); expect(latin(phone.bytes, 0, 40)).toContain('Exif'); await feed(page, phone);
    const made = await save(page); expect(made.bytes.includes('Exif')).toBe(false); const p = await look(page, made); expect([p.w, p.h]).toEqual([200, 320]);
  });
  for (const kb of [150, 400]) test(`compress to under ${kb} KB, and close to it`, async ({ page }) => {
    await open(page, 'image-to-jpg'); await page.getByLabel(/target/i).check(); await body(page).locator('input[type=number][min="10"]').fill(String(kb)); await drop(page, 'noise.jpg');
    const size = (await save(page)).bytes.length / 1024; expect(size).toBeLessThanOrEqual(kb); expect(size).toBeGreaterThan(kb * 0.6);
  });
  test('says when a size cannot be reached', async ({ page }) => { await open(page, 'image-to-jpg'); await page.getByLabel(/target/i).check(); await body(page).locator('input[type=number][min="10"]').fill('10'); await drop(page, 'noise.jpg'); await expect(warn(page)).toContainText('10 KB', { timeout: 20_000 }); await expect(page.locator('.dl-link')).toBeVisible(); });
  test('exam photo: 300 wide, under 40 KB', async ({ page }) => { await open(page, 'exam-photo-and-signature'); await drop(page, 'noise.jpg'); const made = await save(page); expect(made.bytes.length).toBeLessThanOrEqual(40 * 1024); expect((await look(page, made)).w).toBe(300); });
});

/** What each frame of a GIF looks like at a point, drawn by the browser's own decoder. */
const { GIFEncoder } = gifenc;
const halves = () => { const g = GIFEncoder(), left = Uint8Array.from({ length: 200 }, (_, i) => (i % 20 < 10 ? 1 : 0)), right = left.map((v) => 1 - v); for (const f of [left, right]) g.writeFrame(f, 20, 10, { palette: [[0, 0, 0], [255, 0, 0]], transparent: true, transparentIndex: 0, dispose: 2, delay: 100 }); g.finish(); return g.bytes(); };

test.describe('animation', () => {
  test('GIF from pictures', async ({ page }) => {
    await open(page, 'gif-maker'); await drop(page, 'photo.png', 'tall.jpg', 'clear.png'); await run(page); const made = await save(page); expect(made.name).toBe('animation.gif');
    const frames = decompressFrames(parseGIF(new Uint8Array(made.bytes).buffer as ArrayBuffer), true); expect(frames.length).toBe(3); expect([frames[0].dims.width, frames[0].dims.height]).toEqual([320, 200]); expect(Math.abs(frames[0].delay - 167)).toBeLessThan(8);
    // The tall picture keeps its shape, so beside it there is only background; so does what was see-through.
    const px = (n: number, x: number, y: number) => [...frames[n].patch.slice((y * 320 + x) * 4, (y * 320 + x) * 4 + 3)]; expect(near(px(1, 5, 100), [255, 255, 255])).toBe(true); expect(near(px(2, 300, 100), [255, 255, 255])).toBe(true);
  });
  test('APNG from pictures', async ({ page }) => { await open(page, 'apng-maker'); await drop(page, 'photo.png', 'photo.jpg'); await run(page); const made = await save(page); expect(made.bytes.includes('acTL')).toBe(true); expect((await look(page, { ...made, name: 'a.png' })).w).toBe(320); });
  test('sprite sheet', async ({ page }) => { await open(page, 'sprite-sheet-builder'); await drop(page, 'photo.png', 'photo.jpg', 'tall.jpg'); await run(page); const p = await look(page, await save(page), [0.67, 0.5]); expect([p.w, p.h]).toEqual([960, 200]); expect(p.at[0][3]).toBe(0); });
  test('frames out of a GIF', async ({ page }) => { await open(page, 'extract-gif-frames'); await drop(page, 'four.gif'); await run(page); const all = await unzip((await save(page)).bytes); expect(Object.keys(all)).toEqual(['frame-001.png', 'frame-002.png', 'frame-003.png', 'frame-004.png']); expect((await look(page, { name: 'f.png', bytes: all['frame-002.png'] }, [0.5, 0.5])).at[0]).toEqual([0, 255, 0, 255]); });
  test('a frame that is cleared does not show through the next', async ({ page }) => { await open(page, 'extract-gif-frames'); await feed(page, { name: 'half.gif', bytes: halves() }); await run(page); const all = await unzip((await save(page)).bytes); const p = await look(page, { name: 'f.png', bytes: all['frame-002.png'] }, [0.2, 0.5], [0.8, 0.5]); expect(p.at[0][3]).toBe(0); expect(p.at[1]).toEqual(RED); });
  for (const slug of ['gif-maker', 'apng-maker', 'sprite-sheet-builder']) test(`${slug} says so for a broken picture`, async ({ page }) => { await open(page, slug); await drop(page, 'photo.png', 'broken.png'); await run(page); await expect(warn(page)).toBeVisible(); await expect(body(page).locator('button.btn').first()).toBeEnabled(); });
  test('a broken GIF', async ({ page }) => { await open(page, 'extract-gif-frames'); await feed(page, { name: 'bad.gif', bytes: Buffer.from('GIF89a nothing') }); await run(page); await expect(warn(page)).toBeVisible(); });
});

test.describe('single picture tools', () => {
  test('crop', async ({ page }) => { await open(page, 'crop-image'); await drop(page, 'photo.png'); await run(page); const p = await look(page, await save(page)); expect([p.w, p.h]).toEqual([256, 160]); });
  test('crop pushed against the edge has nothing empty in it', async ({ page }) => { await open(page, 'crop-image'); await drop(page, 'photo.png'); await slide(page, 'left', 90); await slide(page, 'top', 90); await run(page); const p = await look(page, await save(page), [0.99, 0.99]); expect([p.w, p.h]).toEqual([32, 20]); expect(p.at[0][3]).toBe(255); });
  test('crop one pixel', async ({ page }) => { await open(page, 'crop-image'); await drop(page, 'dot.png'); await run(page); const p = await look(page, await save(page)); expect([p.w, p.h]).toEqual([1, 1]); });
  test('palette', async ({ page }) => { await open(page, 'color-palette-from-image'); await drop(page, 'photo.png'); await expect(page.locator('.stat-card').first()).toContainText(/#[0-9A-F]{6}/); });
  test('palette leaves out what is see-through', async ({ page }) => { await open(page, 'color-palette-from-image'); await drop(page, 'clear.png'); await expect(page.locator('.stat-card').first()).toBeVisible(); expect((await page.locator('.stat-card').allTextContents()).join()).not.toContain('#000000'); });
  test('favicon pack', async ({ page }) => {
    await open(page, 'favicon-pack'); await drop(page, 'tall.jpg'); await run(page); const all = await unzip((await save(page)).bytes);
    for (const s of [16, 32, 48, 180, 192, 512]) expect((await look(page, { name: 'i.png', bytes: all[`icon-${s}x${s}.png`] })).w).toBe(s);
    expect(all['favicon.ico'].readUInt16LE(4)).toBe(4); expect(JSON.parse(all['site.webmanifest'].toString()).icons).toHaveLength(2);
    // Tall picture, square icon: the sides stay empty instead of the picture being squashed.
    expect((await look(page, { name: 'i.png', bytes: all['icon-512x512.png'] }, [0.05, 0.5], [0.5, 0.5])).at.map((c) => c[3])).toEqual([0, 255]);
  });
  test('passport sheet keeps the shape of the photo', async ({ page }) => { await open(page, 'passport-photo-sheet'); await drop(page, 'tall.jpg'); await run(page); const p = await look(page, await save(page), [240 / 1800, 0.1], [40 / 1800, 0.1]); expect([p.w, p.h]).toEqual([1800, 1200]); expect(near(p.at[0], WHITE)).toBe(false); expect(near(p.at[1], WHITE)).toBe(true); });
  for (const [c, r] of [['0', '0'], ['', ''], ['-3', '2'], ['999', '999'], ['1.5', '1']]) test(`passport sheet of "${c}" by "${r}"`, async ({ page }) => { await open(page, 'passport-photo-sheet'); await drop(page, 'photo.jpg'); await body(page).locator('input[type=number]').nth(0).fill(c); await body(page).locator('input[type=number]').nth(1).fill(r); await run(page); const p = await look(page, await save(page), ...Array.from({ length: 81 }, (_, i) => [0.1 + (i % 9) * 0.1, 0.1 + Math.floor(i / 9) * 0.1] as [number, number])); expect(p.at.some((x) => !near(x, WHITE))).toBe(true); });
  for (const slug of ['crop-image', 'color-palette-from-image', 'favicon-pack', 'passport-photo-sheet']) test(`${slug} says so for a broken picture`, async ({ page }) => { await open(page, slug); await drop(page, 'broken.png'); if (/pack|sheet/.test(slug)) await run(page); await expect(warn(page)).toBeVisible(); });
});

test.describe('stress @stress', () => {
  for (const to of ['jpg', 'png', 'webp', 'gif', 'bmp', 'tiff', 'tga', 'qoi', 'pnm', 'psd', 'svg', 'avif']) test(`48 megapixels to ${to}`, async ({ page }) => {
    await open(page, `image-to-${to}`); await drop(page, 'huge.jpg'); const link = page.locator('.dl-link'); await expect(link.or(warn(page)).first()).toBeVisible({ timeout: 240_000 }); expect(await warn(page).allTextContents()).toEqual([]); expect(MAGIC[to][1]((await save(page)).bytes)).toBe(true);
  });
  test('150 pictures at once', async ({ page }) => { await open(page, 'image-to-webp'); const { readFileSync } = await import('node:fs'), { file } = await import('./fixtures'), bytes = readFileSync(file('photo.png')); await feed(page, ...Array.from({ length: 150 }, (_, i) => ({ name: `p${i}.png`, bytes }))); await expect(page.locator('.dl-link')).toContainText('150', { timeout: 200_000 }); expect(Object.keys(await unzip((await save(page)).bytes))).toHaveLength(150); });
  test('a GIF of 120 frames, and back', async ({ page }) => { await open(page, 'gif-maker'); const { readFileSync } = await import('node:fs'), { file } = await import('./fixtures'), bytes = readFileSync(file('photo.png')); await feed(page, ...Array.from({ length: 120 }, (_, i) => ({ name: `p${i}.png`, bytes }))); await run(page); const link = page.locator('.dl-link'); await expect(link).toBeVisible({ timeout: 200_000 }); const made = await save(page); await open(page, 'extract-gif-frames'); await clear(page); await feed(page, made); await run(page); await expect(link).toBeVisible({ timeout: 200_000 }); expect(Object.keys(await unzip((await save(page)).bytes))).toHaveLength(120); });
  test('every slider of quality in a hurry ends on the last', async ({ page }) => { await open(page, 'image-to-jpg'); await drop(page, 'noise.jpg'); const q = body(page).locator('input[type=range]').first(); for (let v = 100; v >= 10; v -= 5) await q.fill(String(v)); await expect(page.locator('.dl-link')).toBeEnabled(); await page.waitForTimeout(1500); expect((await save(page)).bytes.length).toBeLessThan(600_000); });
});
