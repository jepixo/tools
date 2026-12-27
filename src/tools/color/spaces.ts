/* Colours in every way of writing them. All of it goes over XYZ as seen in daylight (D65), with the numbers of the CSS Color 4 standard,
   and nothing is rounded or cut to what a screen can show until it is written out. */

export type V3 = [number, number, number];
export interface Paint { /** XYZ with a white of Y 1, in D65. It can lie outside what sRGB shows. */ xyz: V3; alpha: number }
type M = readonly [V3, V3, V3];
const by = (m: M, v: V3): V3 => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as V3;

const FROM_RGB: M = [[506752 / 1228815, 87881 / 245763, 12673 / 70218], [87098 / 409605, 175762 / 245763, 12673 / 175545], [7918 / 409605, 87881 / 737289, 1001167 / 1053270]];
const TO_RGB: M = [[12831 / 3959, -329 / 214, -1974 / 3959], [-851781 / 878810, 1648619 / 878810, 36519 / 878810], [705 / 12673, -2585 / 12673, 705 / 667]];
const FROM_P3: M = [[608311 / 1250200, 189793 / 714400, 198249 / 1000160], [35783 / 156275, 247089 / 357200, 198249 / 2500400], [0, 32229 / 714400, 5220557 / 5000800]];
/** CSS measures LAB and LCH in the warmer light that print uses (D50). This is the Bradford step there and back. */
const TO_D50: M = [[1.0479297925449969, 0.022946870601609652, -0.05019226628920524], [0.02962780877005599, 0.9904344267538799, -0.017073799063418826], [-0.009243040646204504, 0.015055191490298152, 0.7518742814281371]];
const TO_D65: M = [[0.955473421488075, -0.02309845494876471, 0.06325924320057072], [-0.0283697093338637, 1.0099953980813041, 0.021041441191917323], [0.012314014864481998, -0.020507649298898964, 1.330365926242124]];
const WHITE: V3 = [0.3457 / 0.3585, 1, (1 - 0.3457 - 0.3585) / 0.3585];
const TO_LMS: M = [[0.819022437996703, 0.3619062600528904, -0.1288737815209879], [0.0329836539323885, 0.9292868615863434, 0.0361446663506424], [0.0481771893596242, 0.2642395317527308, 0.6335478284694309]];
const FROM_LMS: M = [[1.2268798758459243, -0.5578149944602171, 0.2813910456659647], [-0.0405757452148008, 1.112286803280317, -0.0717110580655164], [-0.0763729366746601, -0.4214933324022432, 1.5869240198367816]];
const TO_OK: M = [[0.210454268309314, 0.7936177747023054, -0.0040720430116193], [1.9779985324311684, -2.4285922420485799, 0.450593709617411], [0.0259040424655478, 0.7827717124575296, -0.8086757549230774]];
const FROM_OK: M = [[1, 0.3963377773761749, 0.2158037573099136], [1, -0.1055613458156586, -0.0638541728258133], [1, -0.0894841775298119, -1.2914855480194092]];

const lit = (v: number) => (Math.abs(v) <= 0.04045 ? v / 12.92 : Math.sign(v) * ((Math.abs(v) + 0.055) / 1.055) ** 2.4), unlit = (v: number) => (Math.abs(v) <= 0.0031308 ? v * 12.92 : Math.sign(v) * (1.055 * Math.abs(v) ** (1 / 2.4) - 0.055));
const each = (v: V3, f: (x: number) => number) => v.map(f) as V3;
const round = ([l, a, b]: V3): V3 => [l, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360], flat = ([l, c, h]: V3): V3 => [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];

/** Red, green and blue from 0 to 1, or beyond where the screen cannot show the colour. */
export const rgbOf = (x: V3) => each(by(TO_RGB, x), unlit), ofRgb = (v: V3) => by(FROM_RGB, each(v, lit));
const K = 24389 / 27, E = 216 / 24389;
export const labOf = (x: V3): V3 => { const [a, b, c] = by(TO_D50, x).map((v, i) => { const t = v / WHITE[i]; return t > E ? Math.cbrt(t) : (K * t + 16) / 116; }); return [116 * b - 16, 500 * (a - b), 200 * (b - c)]; };
export const ofLab = ([l, a, b]: V3): V3 => { const y = (l + 16) / 116, x = a / 500 + y, z = y - b / 200, back = (t: number) => (t ** 3 > E ? t ** 3 : (116 * t - 16) / K); return by(TO_D65, [back(x) * WHITE[0], (l > K * E ? y ** 3 : l / K) * WHITE[1], back(z) * WHITE[2]]); };
export const okOf = (x: V3) => by(TO_OK, each(by(TO_LMS, x), Math.cbrt)), ofOk = (v: V3) => by(FROM_LMS, each(by(FROM_OK, v), (t) => t ** 3));

/** Hue in degrees, and how far the strongest and the weakest of the three are apart. */
const wheel = ([r, g, b]: V3) => { const hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo; return { hi, lo, d, h: d < 1e-9 ? 0 : (60 * (hi === r ? (g - b) / d + 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4)) % 360 }; };
const spun = (h: number): V3 => [5, 3, 1].map((n) => { const k = (n + (((h % 360) + 360) % 360) / 60) % 6; return 1 - Math.max(0, Math.min(k, 4 - k, 1)); }) as V3;
const ofHsv = (h: number, s: number, v: number) => each(spun(h), (x) => v * (1 - s + s * x));
const ofHsl = (h: number, s: number, l: number) => { const v = l + s * Math.min(l, 1 - l); return ofHsv(h, v ? 2 * (1 - l / v) : 0, v); };
const ofHwb = (h: number, w: number, b: number): V3 => (w + b >= 1 ? each([0, 0, 0], () => w / (w + b)) : each(spun(h), (x) => x * (1 - w - b) + w));

/* ---------- names ---------- */
const NAMES: Record<string, string> = Object.fromEntries('aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc bisque ffe4c4 black 000000 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a burlywood deb887 cadetblue 5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50 cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey a9a9a9 darkkhaki bdb76b darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00 darkorchid 9932cc darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b darkslategray 2f4f4f darkslategrey 2f4f4f darkturquoise 00ced1 darkviolet 9400d3 deeppink ff1493 deepskyblue 00bfff dimgray 696969 dimgrey 696969 dodgerblue 1e90ff firebrick b22222 floralwhite fffaf0 forestgreen 228b22 fuchsia ff00ff gainsboro dcdcdc ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 green 008000 greenyellow adff2f grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082 ivory fffff0 khaki f0e68c lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd lightblue add8e6 lightcoral f08080 lightcyan e0ffff lightgoldenrodyellow fafad2 lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightslategrey 778899 lightsteelblue b0c4de lightyellow ffffe0 lime 00ff00 limegreen 32cd32 linen faf0e6 magenta ff00ff maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd mediumorchid ba55d3 mediumpurple 9370db mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a mediumturquoise 48d1cc mediumvioletred c71585 midnightblue 191970 mintcream f5fffa mistyrose ffe4e1 moccasin ffe4b5 navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000 olivedrab 6b8e23 orange ffa500 orangered ff4500 orchid da70d6 palegoldenrod eee8aa palegreen 98fb98 paleturquoise afeeee palevioletred db7093 papayawhip ffefd5 peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6 purple 800080 rebeccapurple 663399 red ff0000 rosybrown bc8f8f royalblue 4169e1 saddlebrown 8b4513 salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d silver c0c0c0 skyblue 87ceeb slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa springgreen 00ff7f steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347 turquoise 40e0d0 violet ee82ee wheat f5deb3 white ffffff whitesmoke f5f5f5 yellow ffff00 yellowgreen 9acd32'.split(' ').reduce<[string, string][]>((l, x, i, all) => (i % 2 ? [...l, [all[i - 1], x]] : l), []));
const bytes = (hex: string): V3 => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as V3;
let places: [string, V3][] | undefined;
/** The colour name that looks most like it. */
const nearest = (x: V3) => { places ??= Object.entries(NAMES).map(([n, h]) => [n, okOf(ofRgb(bytes(h)))]); const o = okOf(x); let best = '', far = Infinity; for (const [n, p] of places) { const d = Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]); if (d < far - 1e-9) { far = d; best = n; } } return best; };

/* ---------- reading ---------- */
const NUMBER = '[+-]?(?:\\d+\\.?\\d*|\\.\\d+)(?:e[+-]?\\d+)?', PART = new RegExp(`^(${NUMBER})(%|deg|grad|rad|turn|°)?$`);
interface Part { v: number; unit: string }
const part = (s: string): Part | null => { if (s === 'none') return { v: 0, unit: '' }; const m = PART.exec(s); return m ? { v: Number(m[1]), unit: m[2] ?? '' } : null; };
const TURN: Record<string, number> = { '': 1, deg: 1, '°': 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };
const isShare = (p: Part) => p.unit === '%' || !p.unit;
/** A number that may also be a percentage, where 100% stands for `full`. */
const span = (p: Part, full: number) => (p.unit === '%' ? (p.v / 100) * full : p.v);
/** A percentage, whether its sign was written or not. */
const cent = (p: Part) => p.v / 100, unit = (v: number) => Math.min(1, Math.max(0, v));
const painted = (rgb: V3, alpha = 1): Paint => ({ xyz: ofRgb(rgb), alpha });

/** Reads a colour the way people write it: any format, with commas or spaces, or a name. Null when it is none. */
export function readColor(text: string): Paint | null {
  const s = text.trim().toLowerCase().replace(/;$/, '').trim(); if (!s) return null;
  if (Object.hasOwn(NAMES, s)) return painted(bytes(NAMES[s])); if (s === 'transparent') return painted([0, 0, 0], 0);
  const hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(s)?.[1]; if (hex) { const h = hex.length < 6 ? [...hex].map((c) => c + c).join('') : hex; return painted(bytes(h), h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1); }
  const f = /^([a-z][a-z-]*)\s*\(([^()]*)\)$/.exec(s) ?? /^(rgb|hsl|hwb|hsv|hsb|cmyk|lab|lch|oklab|oklch|xyz)a?\s*[: ]\s*([^()]+)$/.exec(s), bare = !f && /^[\d.,%\s/+-]+$/.test(s) ? s : ''; if (!f && !bare) return null;
  let how = f ? f[1] : 'rgb', inner = f ? f[2] : bare; if (how === 'color') { const m = /^\s*([a-z][a-z0-9-]*)\s+(.*)$/.exec(inner); if (!m) return null; how = `color ${m[1]}`; inner = m[2]; } else if (/^(rgb|hsl|hsv|hsb)a$/.test(how)) how = how.slice(0, -1);
  const halves = inner.split('/'); if (halves.length > 2) return null; const list = halves[0].trim().split(/\s*,\s*|\s+/), n = /cmyk$/.test(how) ? 4 : 3, last = halves[1] !== undefined ? halves[1].trim() : list.length === n + 1 ? list.pop()! : '1';
  const p = list.map(part), al = part(last); if (p.length !== n || p.some((x) => !x) || !al || !isShare(al)) return null; const [a, b, c, k] = p as Part[], alpha = unit(span(al, 1)), hue = (x: Part) => (x.unit in TURN ? x.v * TURN[x.unit] : NaN), whole = (xyz: V3): Paint | null => (xyz.every(Number.isFinite) ? { xyz, alpha } : null), plain = (...l: Part[]) => l.every(isShare);
  if (how === 'rgb') return plain(a, b, c) ? painted([a, b, c].map((x) => span(x, 255) / 255) as V3, alpha) : null;
  if (how === 'hsl' || how === 'hsv' || how === 'hsb' || how === 'hwb') return plain(b, c) ? whole(ofRgb((how === 'hsl' ? ofHsl : how === 'hwb' ? ofHwb : ofHsv)(hue(a), Math.max(0, cent(b)), Math.max(0, cent(c))))) : null;
  if (/^(device-)?cmyk$/.test(how)) { if (!plain(a, b, c, k)) return null; /* CSS counts ink from 0 to 1, everybody else in percent. */ const l = [a, b, c, k], small = l.every((x) => !x.unit && x.v <= 1), [C, M, Y, B] = l.map((x) => unit(small ? x.v : cent(x))); return painted([C, M, Y].map((x) => (1 - x) * (1 - B)) as V3, alpha); }
  if (how === 'lab') return plain(a, b, c) ? whole(ofLab([Math.min(100, Math.max(0, a.v)), span(b, 125), span(c, 125)])) : null;
  if (how === 'lch') return plain(a, b) ? whole(ofLab(flat([Math.min(100, Math.max(0, a.v)), Math.max(0, span(b, 150)), hue(c)]))) : null;
  /* Design apps often leave the sign off, so a lightness over 1 is taken as a percentage. */ const light = () => unit(a.unit || a.v > 1 ? cent(a) : a.v);
  if (how === 'oklab') return plain(a, b, c) ? whole(ofOk([light(), span(b, 0.4), span(c, 0.4)])) : null;
  if (how === 'oklch') return plain(a, b) ? whole(ofOk(flat([light(), Math.max(0, span(b, 0.4)), hue(c)]))) : null;
  if (!plain(a, b, c)) return null; const v = [a, b, c].map((x) => span(x, 1)) as V3;
  if (how === 'xyz') return whole(v.some((x) => x > 1.5) ? each(v, (x) => x / 100) : v); if (how === 'color xyz' || how === 'color xyz-d65') return whole(v); if (how === 'color xyz-d50') return whole(by(TO_D65, v));
  if (how === 'color srgb') return painted(v, alpha); if (how === 'color srgb-linear') return whole(by(FROM_RGB, v)); if (how === 'color display-p3') return whole(by(FROM_P3, each(v, lit))); return null;
}

/** The format a text is in, as far as transparency can be written in it. CMYK has none, and neither has a name. */
export const formatOf = (text: string): Format => { const f = /^\s*(rgb|hsl|hwb|hsv|hsb|oklab|oklch|lab|lch|xyz|color)/i.exec(text)?.[1].toLowerCase(); return f === 'hsb' ? 'hsv' : f === 'color' ? 'xyz' : ((f ?? 'hex') as Format); };

/* ---------- writing ---------- */
export type Format = 'hex' | 'rgb' | 'hsl' | 'hwb' | 'name' | 'hsv' | 'cmyk' | 'oklch' | 'oklab' | 'lab' | 'lch' | 'xyz';
/** The formats that can only say what a normal screen shows. */
export const NARROW: Format[] = ['hex', 'rgb', 'hsl', 'hwb', 'name', 'hsv', 'cmyk'];
export interface Written { all: Record<Format, string>; /** Its hex without transparency, for the picker. */ solid: string; /** The colour lies outside sRGB, and the narrow formats say what is left of it. */ clipped: boolean; /** The name is only the nearest one. */ near: boolean }
const fix = (v: number, digits: number) => { const s = v.toFixed(digits); return String(Number(s) === 0 ? 0 : Number(s)); };

export function writeColor({ xyz, alpha }: Paint): Written {
  const raw = rgbOf(xyz), rgb = each(raw, unit), eight = each(rgb, (v) => Math.round(v * 255)), part2 = (v: number) => v.toString(16).padStart(2, '0'), solid = `#${eight.map(part2).join('')}`, al = fix(alpha, 3), some = Number(al) < 1, end = some ? ` / ${al}` : '', a = some ? 'a' : '', tail = some ? `, ${al}` : '';
  // Half a step of 8 bits off is what rounding does, and nobody can see it.
  const clipped = raw.some((v) => v < -0.002 || v > 1.002), { hi, lo, d, h } = wheel(rgb), pc = (v: number) => `${fix(v * 100, 1)}%`, l = (hi + lo) / 2, grey = (share: number) => Number(fix(share * 100, 1)) === 0, turn = (share: number) => (grey(share) ? '0' : fix(Number(fix(h, 1)) % 360, 1));
  const sl = d < 1e-9 ? 0 : d / (1 - Math.abs(2 * l - 1)), sv = hi ? d / hi : 0, key = 1 - hi, ink = (v: number) => (hi ? (hi - v) / hi : 0), exact = Object.keys(NAMES).find((n) => `#${NAMES[n]}` === solid && !clipped);
  const lab = labOf(xyz), lch = round(lab), ok = okOf(xyz), okh = round(ok), way = (c: string, deg: number) => (Number(c) === 0 ? 'none' : fix(Number(fix(deg, 2)) % 360, 2)), c1 = fix(lch[1], 2), c2 = fix(okh[1], 5);
  return { solid, clipped, near: !(alpha === 0 && solid === '#000000') && (!exact || some), all: {
    hex: `${solid}${some ? part2(Math.round(alpha * 255)) : ''}`.toUpperCase(), rgb: `rgb${a}(${eight.join(', ')}${tail})`, hsl: `hsl${a}(${turn(sl)}, ${pc(sl)}, ${pc(l)}${tail})`, hwb: `hwb(${turn(d)} ${pc(lo)} ${pc(1 - hi)}${end})`, name: alpha === 0 && solid === '#000000' ? 'transparent' : exact ?? nearest(ofRgb(rgb)),
    hsv: `hsv${a}(${turn(sv)}, ${pc(sv)}, ${pc(hi)}${tail})`, cmyk: `cmyk(${rgb.map((v) => pc(ink(v))).join(', ')}, ${pc(key)})`,
    oklch: `oklch(${fix(okh[0] * 100, 2)}% ${c2} ${way(c2, okh[2])}${end})`, oklab: `oklab(${fix(ok[0] * 100, 2)}% ${fix(ok[1], 5)} ${fix(ok[2], 5)}${end})`, lab: `lab(${fix(lab[0], 2)}% ${fix(lab[1], 2)} ${fix(lab[2], 2)}${end})`, lch: `lch(${fix(lch[0], 2)}% ${c1} ${way(c1, lch[2])}${end})`, xyz: `color(xyz-d65 ${xyz.map((v) => fix(v, 5)).join(' ')}${end})`,
  } };
}
