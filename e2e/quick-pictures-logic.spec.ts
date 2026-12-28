// Sizes, frames, sheets and codes, without a page.
import { expect, test } from '@playwright/test';
import { inside, pulled, shaped } from '../src/tools/image/crop';
import { clashes, fitBytes, padded, place, type Goal } from '../src/tools/image/size';
import { gridOf, sheetCss, sheetJson } from '../src/tools/image/sprites';
import { code128, contentOf, ean13, qr, svgOf, withCheck } from '../src/tools/codes/codes';

const goal = (p: Partial<Goal>): Goal => ({ unit: 'px', w: 0, h: 0, dpi: 300, shape: 'cut', ...p }), pic = { width: 320, height: 200 };
const wh = (p: Partial<Goal>, of = pic) => { const b = place(of, goal(p)); return [b.w, b.h]; };

test('a new size, by one side, both, percent and paper', () => {
  expect(wh({})).toEqual([320, 200]); expect(wh({ w: 100 })).toEqual([100, 63]); expect(wh({ h: 100 })).toEqual([160, 100]); expect(wh({ w: -5 })).toEqual([320, 200]); expect(wh({ w: 1 })).toEqual([1, 1]);
  expect(wh({ unit: 'percent', w: 50 })).toEqual([160, 100]); expect(wh({ unit: 'percent', w: 0.1 })).toEqual([1, 1]); expect(wh({ unit: 'cm', w: 3.5, h: 4.5 })).toEqual([413, 531]); expect(wh({ unit: 'inch', w: 2, dpi: 100 })).toEqual([200, 125]); expect(wh({ w: NaN, h: Infinity })).toEqual([320, 200]);
  expect(place(pic, goal({ w: 100, h: 100 }))).toEqual({ w: 100, h: 100, bw: 160, bh: 100, x: -30, y: 0 }); expect(place(pic, goal({ w: 100, h: 100, shape: 'fill' }))).toEqual({ w: 100, h: 100, bw: 100, bh: 62.5, x: 0, y: 18.75 }); expect(wh({ w: 100, h: 100, shape: 'inside' })).toEqual([100, 63]); expect(wh({ w: 100, h: 100, shape: 'stretch' })).toEqual([100, 100]);
  expect(clashes(pic, goal({ w: 100, h: 100 }))).toBe(true); expect(clashes(pic, goal({ w: 160, h: 100 }))).toBe(false); expect(clashes(pic, goal({ w: 160 }))).toBe(false);
});
test('the best file under a size: quality first, then the picture gets smaller', async () => {
  let calls = 0; const make = (whole: number) => async (k: number, q: number) => { calls++; return { size: Math.round(whole * k * k * (q / 100)), k, q }; };
  const a = await fitBytes(make(100_000), 80_000, { lossy: true, scale: true, from: 95 }); expect(a.fits).toBe(true); expect(a.scale).toBe(1); expect(a.made.q).toBe(80); const b = await fitBytes(make(1_000_000), 20_000, { lossy: true, scale: true, from: 95 }); expect(b.fits).toBe(true); expect(b.scale).toBeLessThan(1); expect(b.made.size).toBeGreaterThan(14_000); expect(b.made.q).toBeGreaterThanOrEqual(50);
  const c = await fitBytes(make(1_000_000), 100, { lossy: true, scale: false }); expect(c.fits).toBe(false); expect(c.made.q).toBe(5); const d = await fitBytes(make(1_000_000), 50_000, { lossy: false, scale: true }); expect(d.fits).toBe(true); expect(d.made.size).toBeGreaterThan(20_000); expect(calls).toBeLessThan(60);
});
test('a JPEG made up to a lowest size', () => {
  const j = new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 1, 2, 0xff, 0xd9]); for (const least of [9, 12, 5000, 65_545, 200_000]) { const p = padded(j, least); expect(p.length).toBeGreaterThanOrEqual(least); expect(p.length).toBeLessThan(least + 8); expect([...p.subarray(0, 4)]).toEqual([0xff, 0xd8, 0xff, 0xfe]); let at = 2; while (p[at + 1] === 0xfe) at += 2 + ((p[at + 2] << 8) | p[at + 3]); expect([...p.subarray(at)]).toEqual([...j.subarray(2)]); }
  expect(padded(j, 3)).toBe(j); expect(padded(new Uint8Array([1, 2]), 50)).toHaveLength(2);
});
test('the crop frame stays inside and keeps its shape', () => {
  expect(shaped(pic, 0)).toEqual({ x: 32, y: 20, w: 256, h: 160 }); expect(shaped(pic, 1)).toEqual({ x: 60, y: 0, w: 200, h: 200 }); expect(shaped({ width: 1, height: 1 }, 0)).toEqual({ x: 0, y: 0, w: 1, h: 1 }); expect(inside({ x: 900, y: -9, w: 0, h: 999 }, pic)).toEqual({ x: 319, y: 0, w: 1, h: 200 }); const from = { x: 100, y: 50, w: 100, h: 100 };
  for (const side of ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw']) for (const ratio of [0, 1, 16 / 9, 0.8]) for (const [dx, dy] of [[0, 0], [40, 40], [-500, -500], [500, 500], [-500, 500], [7, -90]]) {
    const start = ratio ? shaped(pic, ratio) : from, small = ratio ? inside({ x: 100, y: 50, w: 80, h: 80 / ratio }, pic) : start, c = pulled(small, side, dx, dy, pic, ratio), say = `${side} ${ratio} ${dx},${dy} ${JSON.stringify(c)}`;
    expect(c.w >= 1 && c.h >= 1 && c.x >= 0 && c.y >= 0 && c.x + c.w <= 320 && c.y + c.h <= 200, say).toBe(true); if (ratio && c.h > 12) expect(Math.abs(c.w / c.h - ratio) / ratio, say).toBeLessThan(0.12); if (!ratio && !side.includes('w')) expect(c.x, say).toBe(small.x);
  }
});
test('sprite sheets: where each one is, and its code', () => {
  expect(gridOf(3, 0, 320, 200, 0)).toEqual({ w: 960, h: 200, at: [{ x: 0, y: 0 }, { x: 320, y: 0 }, { x: 640, y: 0 }] }); const g = gridOf(5, 2, 10, 20, 4); expect([g.w, g.h]).toEqual([24, 68]); expect(g.at[4]).toEqual({ x: 0, y: 48 }); expect(gridOf(100, 0, 10, 10, 0).w).toBe(100); expect(gridOf(1, 99, 5, 5, 9)).toEqual({ w: 5, h: 5, at: [{ x: 0, y: 0 }] });
  const names = ['run 1', 'run 1', '???', 'कूद']; const css = sheetCss(names, gridOf(4, 2, 10, 10, 0), 10, 10); expect(css).toContain('.sprite-run-1 { background-position: 0px 0px; }'); expect(css).toContain('.sprite-run-1-2 { background-position: -10px 0px; }'); expect(css).toContain('.sprite-picture '); expect(css).toContain('.sprite-कूद { background-position: -10px -10px; }'); expect(Object.keys(JSON.parse(sheetJson(names, gridOf(4, 2, 10, 10, 0), 10, 10)).frames)).toHaveLength(4);
});
test('what goes into a code', () => {
  expect(contentOf('wifi', { ssid: 'My;Net', pass: 'a"b\\c', lock: 'WPA' })).toBe('WIFI:T:WPA;S:My\\;Net;P:a\\"b\\\\c;;'); expect(contentOf('wifi', { ssid: 'x', lock: 'nopass' })).toBe('WIFI:T:nopass;S:x;;'); expect(contentOf('wifi', { ssid: 'x', lock: 'WPA' })).toBe('');
  expect(contentOf('upi', { vpa: 'asha@okbank', payee: 'Asha & Co', amount: '1,250.5', note: 'Lunch 50%' })).toBe('upi://pay?pa=asha@okbank&pn=Asha%20%26%20Co&am=1250.50&cu=INR&tn=Lunch%2050%25'); expect(contentOf('upi', { vpa: 'asha', amount: '5' })).toBe(''); expect(contentOf('upi', { vpa: 'a@b', amount: 'x' })).toBe('upi://pay?pa=a@b&cu=INR');
  for (const [phone, n] of [['98765 43210', '919876543210'], ['+91 98765-43210', '919876543210'], ['0049 151 23456789', '4915123456789'], ['+1 (415) 555-0123', '14155550123']]) expect(contentOf('whatsapp', { phone })).toBe(`https://wa.me/${n}`); expect(contentOf('whatsapp', { phone: '+919876543210', message: 'Hi & नमस्ते' })).toContain('?text=Hi%20%26%20'); expect(contentOf('whatsapp', { phone: '123' })).toBe('');
  const v = contentOf('contact', { name: 'Asha Rao; PhD', phone: '+91 98 (76)', org: 'A, B' }); expect(v).toContain('FN:Asha Rao\\; PhD'); expect(v).toContain('ORG:A\\, B'); expect(v).toContain(':+919876'); expect(v.split('\n').at(-1)).toBe('END:VCARD'); expect(contentOf('contact', { phone: '1' })).toBe('');
  expect(contentOf('ean13', { digits: '4006381333931' })).toBe('4006381333931'); expect(contentOf('ean13', { digits: '400638133393' })).toBe('4006381333931'); expect(contentOf('ean13', { digits: '4006381333930' })).toBe(''); expect(withCheck('890123456789')).toHaveLength(13); expect(contentOf('code128', { code: 'नम' })).toBe('');
});
test('bars and squares', () => {
  const bits = (c: { w: number; on: (x: number, y: number) => boolean }) => Array.from({ length: c.w }, (_, i) => (c.on(i, 0) ? 1 : 0)).join('');
  expect(bits(ean13('4006381333931'))).toHaveLength(95); expect(bits(ean13('4006381333931'))).toMatch(/^101.{42}01010.{42}101$/);
  // "Wikipedia" is start B, nine letters, the check letter 88 and the stop.
  const w = bits(code128('Wikipedia')); expect(w).toHaveLength(11 * 11 + 13); expect(w.startsWith('11010010000')).toBe(true); expect(w.slice(11 * 10, 11 * 11)).toBe('11110010010'); expect(w.endsWith('1100011101011')).toBe(true); expect(bits(code128('12345678')).length).toBe(11 * 6 + 13); expect(bits(code128('A1234567')).length).toBeLessThan(11 * 10 + 13);
  expect(qr('x', false).w).toBe(21); expect(() => qr('x'.repeat(3000), false)).toThrow(); expect(() => qr('नमस्ते '.repeat(20), true)).not.toThrow(); expect(svgOf(code128('a<b&'), { front: '#000000', back: '#ffffff', logo: null, words: 'a<b&' })).toContain('a&#60;b&#38;');
});
