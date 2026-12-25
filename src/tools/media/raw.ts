import UTIF from 'utif';

/** Photos straight from the sensor. DNG files are developed here from the sensor's own values; other makers' files give the large picture their camera put in. */
export const RAWS = /\.(dng|cr2|cr3|crw|nef|nrw|arw|srf|sr2|raf|orf|rw2|pef|srw|3fr|fff|erf|kdc|dcr|mrw|iiq|rwl)$/i;

/** A picture with more than 8 bits, where bright parts go on above 1. Rows run from the bottom up, as the graphics card wants them. */
export interface Deep { w: number; h: number; data: Uint16Array }
const F = new Float32Array(1), I = new Uint32Array(F.buffer);
export const half = (v: number) => { F[0] = v; const x = I[0], s = (x >>> 16) & 0x8000, e = ((x >>> 23) & 255) - 112; if (e <= 0) return s; if (e >= 31) return s | 0x7bff; return s | (e << 10) | ((x >>> 13) & 0x3ff); };

type Ifd = Record<string, number[]> & { width: number; height: number; data: Uint8Array; isLE: boolean; subIFD?: Ifd[] };
const inverse = (m: number[]) => { const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C || 1e-9; return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((x) => x / D); };
const times = (a: number[], b: number[]) => Array.from({ length: 9 }, (_, k) => { const r = Math.floor(k / 3), c = k % 3; return a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; });
const XYZ = [3.2406, -1.5372, -0.4986, -0.9689, 1.8758, 0.0415, 0.0557, -0.204, 1.057];

/** Reads the numbers of the sensor, whatever size they were packed in. */
function values(im: Ifd, per: number): Uint16Array {
  const n = im.width * im.height * per, d = im.data, bits = Math.round((d.length * 8) / n) >= 16 ? 16 : im.t258?.[0] ?? 16, out = new Uint16Array(n);
  if (bits === 16) { for (let i = 0; i < n; i++) out[i] = im.isLE ? d[i * 2] | (d[i * 2 + 1] << 8) : (d[i * 2] << 8) | d[i * 2 + 1]; return out; }
  if (bits === 8) { out.set(d.subarray(0, n)); return out; }
  const line = Math.ceil((im.width * per * bits) / 8), W = im.width * per; for (let y = 0; y < im.height; y++) { let at = y * line, have = 0, word = 0; for (let x = 0; x < W; x++) { while (have < bits) { word = ((word << 8) | d[at++]) & 0xffffff; have += 8; } have -= bits; out[y * W + x] = (word >>> have) & ((1 << bits) - 1); } } return out;
}

/** Develops a DNG. Large ones are read at half size, one point from each square of four, which also needs no guessing of colours. */
function develop(buf: ArrayBuffer): { deep: Deep; turn: number } | null {
  const top = UTIF.decode(buf) as unknown as Ifd[], all = top.flatMap((x) => [x, ...(x.subIFD ?? [])]), im = all.filter((x) => (x.t262?.[0] === 32803 || x.t262?.[0] === 34892) && x.t256).sort((a, b) => b.t256[0] - a.t256[0])[0], main = top[0]; if (!im || !main) return null;
  const comp = im.t259?.[0] ?? 1; if (![1, 7, 8].includes(comp)) return null; (UTIF as unknown as { decodeImage: (b: ArrayBuffer, i: Ifd, l: Ifd[]) => void }).decodeImage(buf, im, top); if (!im.data?.length) return null;
  const mosaic = im.t262[0] === 32803, per = mosaic ? 1 : im.t277?.[0] ?? 3; if (!mosaic && per !== 3) return null; const d = values(im, per), W = im.width, line = im.t50712, dim = im.t33421 ?? [2, 2]; if (mosaic && (dim[0] !== 2 || dim[1] !== 2)) return null;
  if (line) for (let i = 0; i < d.length; i++) d[i] = line[Math.min(line.length - 1, d[i])];
  const area = im.t50829 ?? [0, 0, im.height, W], crop = im.t50719, size = im.t50720, y0 = area[0] + Math.round(crop?.[1] ?? 0), x0 = area[1] + Math.round(crop?.[0] ?? 0), w = Math.min(W - x0, Math.round(size?.[0] ?? area[3] - area[1])), h = Math.min(im.height - y0, Math.round(size?.[1] ?? area[2] - area[0]));
  const white = im.t50717?.[0] ?? 2 ** (im.t258?.[0] ?? 16) - 1, bl = im.t50714 ?? [0], bd = im.t50713 ?? [1, 1], black = (y: number, x: number, c: number) => bl[bl.length === 1 ? 0 : mosaic ? ((y - area[0]) % bd[0]) * bd[1] + ((x - area[1]) % bd[1]) : c % bl.length] ?? bl[0];
  const pat = Array.from(im.t33422 ?? [0, 1, 1, 2]), cfa = (y: number, x: number) => pat[(((y - area[0]) & 1) << 1) | ((x - area[1]) & 1)]; if (mosaic && pat.some((c) => c > 2)) return null;
  const neutral = main.t50728?.length === 3 ? main.t50728 : [0.5, 1, 0.6], g = neutral[1] || 1, wb = neutral.map((x) => g / Math.max(1e-3, x)), cm = main.t50722?.length === 9 ? main.t50722 : main.t50721?.length === 9 ? main.t50721 : undefined;
  let M = [1, 0, 0, 0, 1, 0, 0, 0, 1]; if (cm) { M = times(XYZ, inverse(cm)); M = M.map((v, k) => v * neutral[k % 3]); } for (let r = 0; r < 3; r++) { const s = M[r * 3] + M[r * 3 + 1] + M[r * 3 + 2] || 1; for (let c = 0; c < 3; c++) M[r * 3 + c] /= s; } // white stays white
  const two = mosaic && Math.max(w, h) > 4000, ow = two ? w >> 1 : w, oh = two ? h >> 1 : h, rgb = new Float32Array(ow * oh * 3), hot = Math.min(...wb), at = (y: number, x: number, c = 0) => { const yy = Math.min(im.height - 1, Math.max(0, y)), xx = Math.min(W - 1, Math.max(0, x)), b = black(yy, xx, c); return Math.max(0, d[(yy * W + xx) * per + c] - b) / Math.max(1, white - b); };
  // Places next to the picture's edge are mirrored, so that a neighbour keeps its colour.
  const near = (y: number, x: number) => at(y < 0 ? -y : y >= im.height ? 2 * im.height - 2 - y : y, x < 0 ? -x : x >= W ? 2 * W - 2 - x : x), sum = [0, 0, 0], num = [0, 0, 0];
  for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
    let r = 0, gr = 0, b = 0;
    if (!mosaic) { r = at(y0 + y, x0 + x, 0); gr = at(y0 + y, x0 + x, 1); b = at(y0 + y, x0 + x, 2); }
    else if (two) { sum.fill(0); num.fill(0); for (let k = 0; k < 4; k++) { const yy = y0 + y * 2 + (k >> 1), xx = x0 + x * 2 + (k & 1), c = cfa(yy, xx); sum[c] += at(yy, xx); num[c]++; } r = sum[0] / num[0]; gr = sum[1] / num[1]; b = sum[2] / num[2]; }
    else {
      const Y = y0 + y, X = x0 + x, c = cfa(Y, X), me = near(Y, X), far = near(Y - 2, X) + near(Y + 2, X) + near(Y, X - 2) + near(Y, X + 2), cross = near(Y - 1, X) + near(Y + 1, X) + near(Y, X - 1) + near(Y, X + 1), diag = near(Y - 1, X - 1) + near(Y - 1, X + 1) + near(Y + 1, X - 1) + near(Y + 1, X + 1);
      if (c === 1) { const side = near(Y, X - 1) + near(Y, X + 1), up = near(Y - 1, X) + near(Y + 1, X), hs = near(Y, X - 2) + near(Y, X + 2), vs = near(Y - 2, X) + near(Y + 2, X), p = (5 * me + 4 * side - diag - hs + 0.5 * vs) / 8, q = (5 * me + 4 * up - diag - vs + 0.5 * hs) / 8; gr = me; if (cfa(Y, X + 1) === 0) { r = p; b = q; } else { b = p; r = q; } }
      else { gr = (4 * me + 2 * cross - far) / 8; const o = (6 * me + 2 * diag - 1.5 * far) / 8; if (c === 0) { r = me; b = o; } else { b = me; r = o; } }
    }
    // A colour the sensor could not count any further turns towards white instead of pink.
    const over = Math.min(1, Math.max(0, (Math.max(r, gr, b) - 0.9) / 0.09)); r = Math.max(0, r * wb[0]); gr = Math.max(0, gr * wb[1]); b = Math.max(0, b * wb[2]); if (over > 0) { const m = Math.max(r, gr, b, hot); r += (m - r) * over; gr += (m - gr) * over; b += (m - b) * over; }
    const o = (y * ow + x) * 3; for (let k = 0; k < 3; k++) rgb[o + k] = Math.max(0, M[k * 3] * r + M[k * 3 + 1] * gr + M[k * 3 + 2] * b);
  }
  // As bright as cameras show it: nearly the brightest point becomes white, unless that would be a big step. What is above stays there for later.
  const list: number[] = []; for (let i = 0; i < rgb.length; i += 3 * 41) list.push(0.2126 * rgb[i] + 0.7152 * rgb[i + 1] + 0.0722 * rgb[i + 2]); list.sort((a, b) => a - b); const lift = Math.min(4, Math.max(1, 0.9 / (list[Math.floor(list.length * 0.985)] || 1))) * 2 ** (main.t50730?.[0] ? Math.min(1, Math.max(-1, main.t50730[0])) * 0.5 : 0);
  const data = new Uint16Array(ow * oh * 4), one = half(1); for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) { const o = (y * ow + x) * 3, t = ((oh - 1 - y) * ow + x) * 4; for (let k = 0; k < 3; k++) data[t + k] = half(Math.pow(rgb[o + k] * lift, 1 / 2.2)); data[t + 3] = one; } return { deep: { w: ow, h: oh, data }, turn: main.t274?.[0] ?? 1 };
}
const whole = (v: number) => { const e = (v >> 10) & 31, m = v & 1023; return e ? 2 ** (e - 15) * (1 + m / 1024) : 0; };

/** Turns a picture the way its camera was held. */
function turned(d: Deep, way: number): Deep {
  if (way < 2 || way > 8) return d; const { w, h } = d, swap = way > 4, W = swap ? h : w, H = swap ? w : h, out = new Uint16Array(d.data.length);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { let x = X, y = Y; if (way === 2) x = w - 1 - X; else if (way === 3) { x = w - 1 - X; y = h - 1 - Y; } else if (way === 4) y = h - 1 - Y; else if (way === 5) { x = Y; y = X; } else if (way === 6) { x = Y; y = h - 1 - X; } else if (way === 7) { x = w - 1 - Y; y = h - 1 - X; } else if (way === 8) { x = w - 1 - Y; y = X; } const s = ((h - 1 - y) * w + x) * 4, t = ((H - 1 - Y) * W + X) * 4; for (let k = 0; k < 4; k++) out[t + k] = d.data[s + k]; } return { w: W, h: H, data: out };
}

/** The largest JPEG inside a file. */
function inner(b: Uint8Array): { from: number; w: number; h: number; exif: boolean } | null {
  let best: { from: number; w: number; h: number; exif: boolean } | null = null;
  for (let i = 0; i < b.length - 12; i++) {
    if (b[i] !== 0xff || b[i + 1] !== 0xd8 || b[i + 2] !== 0xff) continue; let p = i + 2, exif = false;
    for (let k = 0; k < 40 && b[p] === 0xff; k++) { const m = b[p + 1], len = (b[p + 2] << 8) | b[p + 3]; if (m === 0xe1 && b[p + 4] === 0x45) exif = true; if (m >= 0xc0 && m <= 0xc2) { const h = (b[p + 5] << 8) | b[p + 6], w = (b[p + 7] << 8) | b[p + 8]; if (b[p + 4] === 8 && w * h > (best ? best.w * best.h : 0)) best = { from: i, w, h, exif }; break; } if (m === 0xc3 || m === 0xda || len < 2) break; p += 2 + len; }
  }
  return best;
}
const blobOf = (c: HTMLCanvasElement) => new Promise<Blob>((ok, no) => c.toBlob((x) => (x ? ok(x) : no(new Error('Too large'))), 'image/jpeg', 0.95));

/** A file every browser can show, and with a DNG also the picture in full depth. */
export async function readRaw(file: File): Promise<{ file: File; deep?: Deep }> {
  const buf = await file.arrayBuffer(), name = `${file.name.replace(/\.[^.]+$/, '')}.jpg`;
  if (/\.dng$/i.test(file.name)) { try { const r = develop(buf); if (r) { const deep = turned(r.deep, r.turn), c = document.createElement('canvas'); c.width = deep.w; c.height = deep.h; const g = c.getContext('2d')!, im = g.createImageData(deep.w, deep.h); for (let y = 0; y < deep.h; y++) for (let x = 0; x < deep.w; x++) { const s = ((deep.h - 1 - y) * deep.w + x) * 4, t = (y * deep.w + x) * 4; for (let k = 0; k < 3; k++) im.data[t + k] = whole(deep.data[s + k]) * 255; im.data[t + 3] = 255; } g.putImageData(im, 0, 0); return { file: new File([await blobOf(c)], name, { type: 'image/jpeg' }), deep }; } } catch (e) { console.warn('This DNG shows the picture inside it', e); } }
  const b = new Uint8Array(buf), j = inner(b); if (!j || j.w < 300) throw new Error('No picture in this RAW file can be read'); const cut = new Blob([b.subarray(j.from)], { type: 'image/jpeg' }); let way = 1; if (!j.exif) { try { way = (UTIF.decode(buf) as unknown as Ifd[])[0]?.t274?.[0] ?? 1; } catch { /* not that kind of file */ } }
  const bmp = await createImageBitmap(cut), swap = way > 4, c = document.createElement('canvas'); c.width = swap ? bmp.height : bmp.width; c.height = swap ? bmp.width : bmp.height; const g = c.getContext('2d')!; g.translate(c.width / 2, c.height / 2); if (way === 3) g.rotate(Math.PI); else if (way === 6) g.rotate(Math.PI / 2); else if (way === 8) g.rotate(-Math.PI / 2); g.drawImage(bmp, -bmp.width / 2, -bmp.height / 2); return { file: new File([await blobOf(c)], name, { type: 'image/jpeg' }) };
}
