import { expect, test } from '@playwright/test';
import { IMA, MICROSOFT, unpacked } from '../../src/tools/media/adpcm';
import { prores } from '../../src/tools/media/prores';
import { Xvid } from '../../src/tools/media/xvid';

/* Films from old cameras, made here bit by bit: each one has the oddity of a real file that once came out wrong. */
const bits = (...l: (string | [number, number])[]) => { const s = l.map((x) => (typeof x === 'string' ? x : x[0].toString(2).padStart(x[1], '0'))).join(''); return Uint8Array.from((s + '0' + '1'.repeat(7 - (s.length % 8))).match(/.{8}/g)!, (b) => parseInt(b, 2)); };
const part = (kind: number, b: Uint8Array) => [0, 0, 1, kind, ...b], text = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
/** The head of a film of MPEG-4. */
const head = (w: number, h: number, o: { laced?: boolean; camera?: boolean }) => part(0x20, bits('0', [1, 8], '1', [2, 4], [1, 3], [1, 4], '0', '00', '1', [25, 16], '1', '0', '1', [w, 13], '1', [h, 13], '1', o.laced ? '1' : '0', '1', o.camera ? '10' + '000001' + '00' + '0' : '00', '0', '0', '0', '1', '1', '0', '0', '0'));
const picture = (type: number, tick: number, ...rest: (string | [number, number])[]) => part(0xb6, bits([type, 2], '0', '1', [tick, 5], '1', '1', ...rest));
/** A square of one colour, `d` steps of brightness away from the one before. */
const flat = (d: number) => { const n = Math.abs(d) ? 32 - Math.clz32(Math.abs(d)) : 0, size = ['011', '11', '10', '010', '001', '0001', '00001'][n]; return '1' + '0' + '0011' + size + (n ? (d > 0 ? d : (1 << n) - 1 + d).toString(2).padStart(n, '0') : '') + '011'.repeat(3) + '11' + '11'; };

test.describe('old films, bit by bit', () => {
  for (const early of [true, false]) test(`the camera moves in a film of ${early ? 'the first DivX 5' : 'any other kind'}`, () => {
    const x = new Xvid(), who = early ? part(0xb2, text('DivX500Build413p')) : [], move = 16;
    const one = Uint8Array.from([...who, ...head(32, 16, { camera: true }), ...picture(0, 0, '000', [8, 5], flat(20), flat(-40))]); expect(x.feed(one)).toHaveLength(0);
    // Lengths of a move: 5 bits have the code 110. The early kind has no mark between the two numbers.
    x.feed(Uint8Array.from(picture(3, 1, '0', '000', '110', [move, 5], ...(early ? [] : ['1']), '00', '1', [8, 5], '001', '1', '1'))); const [f] = x.flush(); expect(f.w).toBe(32);
    const row = [0, 7, 8, 15, 16, 31].map((i) => f.data[i]), dark = row[5], light = row[0]; expect(light).toBeGreaterThan(dark + 50); expect(row).toEqual([light, light, dark, dark, dark, dark]);
  });
  test('alpha in ProRes counts from the last value', () => {
    // Without data for the colours the picture is grey, and then one word of alpha: a full number of 0 is a step of 0 from "solid".
    const alpha = [...bits('1', [0, 16], '0', '0000', [255, 11])], slice = [8 << 3, 4, 0, 0, 0, 0, 0, 0, ...alpha], pic = [8 << 3, 0, 0, 0, 0, 0, 1, 0, 0, slice.length, ...slice]; const size = pic.length; pic[1] = size >>> 24; pic[2] = (size >> 16) & 255; pic[3] = (size >> 8) & 255; pic[4] = size & 255;
    const frame = [0, 20, 0, 1, 0, 0, 0, 0, 0, 16, 0, 16, 0xc0, 0, 1, 1, 1, 2, 0, 0], all = [0, 0, 0, 0, ...text('icpf'), ...frame, ...pic]; const s = prores(Uint8Array.from(all)); expect([s.w, s.h, s.clear]).toEqual([16, 16, true]); expect(new Set(s.rgba.filter((_, i) => i % 4 === 3))).toEqual(new Set([255]));
  });
  test('small sound of both kinds comes out as it went in', () => {
    const N = 505, tone = Array.from({ length: N }, (_, i) => Math.round(Math.sin(i / 12) * 9000));
    const near = (l: Int16Array, ch: number, c: number) => { let far = 0; for (let i = 60; i < N; i++) far = Math.max(far, Math.abs(l[i * ch + c] - (c ? -tone[i] : tone[i]))); return far; };
    // The nearest of the sixteen steps each time, by asking the reader itself.
    for (const [kind, headLen, first] of [[IMA, 4, 1], [MICROSOFT, 7, 2]] as const) for (const ch of [1, 2]) {
      const block = kind === IMA ? headLen * ch + ((N - 1) / 2) * ch : headLen * ch + Math.ceil(((N - 2) * ch) / 2), d = new Uint8Array(block), v = new DataView(d.buffer), want = (i: number, c: number) => (c ? -tone[i] : tone[i]);
      for (let c = 0; c < ch; c++) if (kind === IMA) { v.setInt16(c * 4, want(0, c), true); d[c * 4 + 2] = 40; } else { v.setInt16(ch + c * 2, 200, true); v.setInt16(ch * 3 + c * 2, want(1, c), true); v.setInt16(ch * 5 + c * 2, want(0, c), true); }
      for (let i = first; i < N; i++) for (let c = 0; c < ch; c++) { const k = i - first, j = k * ch + c, at = kind === IMA ? headLen * ch + (k >> 3) * 4 * ch + c * 4 + ((k & 7) >> 1) : headLen * ch + (j >> 1), up = kind === IMA ? k & 1 : 1 - (j & 1); let best = 0, off = Infinity; const was = d[at]; for (let x = 0; x < 16; x++) { d[at] = was | (up ? x << 4 : x); const far = Math.abs(unpacked(d, kind, ch, block)[i * ch + c] - want(i, c)); if (far < off) { off = far; best = x; } } d[at] = was | (up ? best << 4 : best); }
      const out = unpacked(d, kind, ch, block); expect(out.length).toBeGreaterThanOrEqual(N * ch); for (let c = 0; c < ch; c++) expect(near(out, ch, c), `${kind} ${ch} ${c}`).toBeLessThan(900);
      expect(unpacked(d.subarray(0, block - 40), kind, ch, block).length).toBeLessThan(out.length); expect(unpacked(new Uint8Array(3), kind, ch, block)).toHaveLength(0);
    }
  });
});
