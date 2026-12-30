/** Materials that are a picture of a lit ball: the way a place looks at you says which colour it takes. All of them are worked out here from a few lamps. */
type C = [number, number, number];
interface Lamp { d: C; c: C; /** How far it wraps round. */ wrap?: number; k?: number; /** Shine: how strong and how small. */ s?: number; g?: number }
export interface Mat { id: string; name: string; group: 'Clay' | 'Skin and wax' | 'Metal' | 'Glossy' | 'Drawn'; base: C; dark: C; lamps: Lamp[]; /** Light along the edge. */ rim?: C; rimk?: number; /** Colour that comes through from inside. */ deep?: C; /** Rings of a mirrored room. */ mirror?: number; special?: 'normal' | 'zebra' | 'toon' | 'ink' | 'flat' | 'xray' | 'hollow' }
const KEY: C = [-0.45, 0.62, 0.64], FILL: C = [0.75, 0.1, 0.62], LOW: C = [0.1, -0.85, 0.35], W: C = [1, 1, 1];
const three = (s = 0.12, g = 24, k = 0.78): Lamp[] => [{ d: KEY, c: [1, 0.98, 0.95], k, wrap: 0.25, s, g }, { d: FILL, c: [0.75, 0.85, 1], k: 0.26, wrap: 0.4 }, { d: LOW, c: [1, 0.8, 0.66], k: 0.1, wrap: 0.3 }];
export const MATS: Mat[] = [
  { id: 'redwax', name: 'Red clay', group: 'Clay', base: [0.5, 0.135, 0.085], dark: [0.075, 0.012, 0.014], lamps: three(0.2, 30, 0.98), rim: [0.55, 0.25, 0.2], rimk: 0.12, deep: [0.24, 0.035, 0.02] },
  { id: 'grey', name: 'Grey clay', group: 'Clay', base: [0.62, 0.61, 0.6], dark: [0.1, 0.1, 0.115], lamps: three(0.1, 18), rim: [0.6, 0.65, 0.75], rimk: 0.1 },
  { id: 'chalk', name: 'Chalk', group: 'Clay', base: [0.86, 0.85, 0.83], dark: [0.3, 0.31, 0.35], lamps: three(0.02, 8, 0.66) },
  { id: 'terra', name: 'Terracotta', group: 'Clay', base: [0.76, 0.42, 0.27], dark: [0.17, 0.07, 0.055], lamps: three(0.05, 12) },
  { id: 'green', name: 'Green clay', group: 'Clay', base: [0.42, 0.55, 0.36], dark: [0.055, 0.09, 0.07], lamps: three(0.16, 22) },
  { id: 'blue', name: 'Slate blue', group: 'Clay', base: [0.36, 0.45, 0.6], dark: [0.04, 0.055, 0.11], lamps: three(0.2, 26) },
  { id: 'sand', name: 'Sandstone', group: 'Clay', base: [0.79, 0.69, 0.52], dark: [0.19, 0.14, 0.1], lamps: three(0.03, 10) },
  { id: 'charcoal', name: 'Charcoal', group: 'Clay', base: [0.21, 0.21, 0.225], dark: [0.02, 0.02, 0.025], lamps: three(0.2, 14), rim: [0.5, 0.55, 0.65], rimk: 0.2 },
  { id: 'skin', name: 'Skin', group: 'Skin and wax', base: [0.87, 0.64, 0.53], dark: [0.24, 0.07, 0.06], lamps: three(0.16, 20), deep: [0.5, 0.12, 0.08], rim: [1, 0.7, 0.6], rimk: 0.14 },
  { id: 'umber', name: 'Deep skin', group: 'Skin and wax', base: [0.46, 0.27, 0.19], dark: [0.08, 0.03, 0.03], lamps: three(0.3, 22), deep: [0.3, 0.07, 0.04], rim: [0.9, 0.65, 0.5], rimk: 0.16 },
  { id: 'wax', name: 'Wax', group: 'Skin and wax', base: [0.93, 0.84, 0.66], dark: [0.4, 0.21, 0.12], lamps: three(0.3, 40, 0.6), deep: [0.55, 0.3, 0.1] },
  { id: 'jade', name: 'Jade', group: 'Skin and wax', base: [0.3, 0.66, 0.47], dark: [0.02, 0.14, 0.1], lamps: three(0.6, 70, 0.6), deep: [0.1, 0.4, 0.25], rim: [0.7, 1, 0.8], rimk: 0.24 },
  { id: 'zombie', name: 'Dead skin', group: 'Skin and wax', base: [0.6, 0.66, 0.5], dark: [0.1, 0.1, 0.09], lamps: three(0.24, 26), deep: [0.2, 0.16, 0.06] },
  { id: 'steel', name: 'Steel', group: 'Metal', base: [0.55, 0.57, 0.6], dark: [0.035, 0.04, 0.05], lamps: three(1.1, 46, 0.5), mirror: 0.55 },
  { id: 'chrome', name: 'Chrome', group: 'Metal', base: [0.75, 0.77, 0.8], dark: [0.02, 0.02, 0.03], lamps: three(1.5, 160, 0.2), mirror: 1 },
  { id: 'gold', name: 'Gold', group: 'Metal', base: [0.95, 0.67, 0.24], dark: [0.16, 0.06, 0.015], lamps: three(1.2, 44, 0.55), mirror: 0.55 },
  { id: 'bronze', name: 'Bronze', group: 'Metal', base: [0.55, 0.34, 0.17], dark: [0.05, 0.022, 0.015], lamps: three(0.95, 34, 0.62), mirror: 0.32, rim: [0.4, 0.6, 0.5], rimk: 0.1 },
  { id: 'copper', name: 'Copper', group: 'Metal', base: [0.88, 0.45, 0.31], dark: [0.12, 0.03, 0.02], lamps: three(1.1, 40, 0.55), mirror: 0.5 },
  { id: 'toy', name: 'Plastic', group: 'Glossy', base: [0.9, 0.9, 0.9], dark: [0.24, 0.25, 0.3], lamps: three(0.8, 110, 0.66) },
  { id: 'lacquer', name: 'Lacquer', group: 'Glossy', base: [0.55, 0.03, 0.05], dark: [0.05, 0, 0.005], lamps: three(1.3, 150, 0.8), mirror: 0.16, rim: [1, 0.5, 0.45], rimk: 0.18 },
  { id: 'pearl', name: 'Pearl', group: 'Glossy', base: [0.9, 0.86, 0.85], dark: [0.34, 0.3, 0.4], lamps: [{ d: KEY, c: [1, 0.94, 0.9], k: 0.5, wrap: 0.6, s: 0.7, g: 60 }, { d: FILL, c: [0.7, 0.9, 1], k: 0.3, wrap: 0.7, s: 0.3, g: 16 }, { d: LOW, c: [1, 0.6, 0.85], k: 0.24, wrap: 0.6 }] },
  { id: 'obsidian', name: 'Obsidian', group: 'Glossy', base: [0.05, 0.05, 0.065], dark: [0, 0, 0.004], lamps: three(1.4, 90, 0.6), mirror: 0.24, rim: [0.4, 0.5, 0.8], rimk: 0.3 },
  { id: 'velvet', name: 'Velvet', group: 'Glossy', base: [0.27, 0.06, 0.22], dark: [0.02, 0, 0.022], lamps: three(0, 8, 0.6), rim: [0.95, 0.5, 0.85], rimk: 0.75 },
  { id: 'normal', name: 'Normals', group: 'Drawn', base: W, dark: W, lamps: [], special: 'normal' },
  { id: 'zebra', name: 'Zebra', group: 'Drawn', base: W, dark: W, lamps: [], special: 'zebra' },
  { id: 'toon', name: 'Toon', group: 'Drawn', base: [0.96, 0.8, 0.62], dark: [0.5, 0.3, 0.4], lamps: [], special: 'toon' },
  { id: 'ink', name: 'Ink outline', group: 'Drawn', base: W, dark: [0.05, 0.05, 0.06], lamps: [], special: 'ink' },
  { id: 'flat', name: 'Flat colour', group: 'Drawn', base: W, dark: W, lamps: [], special: 'flat' },
  { id: 'xray', name: 'X-ray', group: 'Drawn', base: [0.35, 0.8, 1], dark: [0.01, 0.03, 0.08], lamps: [], special: 'xray' },
];
export const matOf = (id?: string) => MATS.find((m) => m.id === id) ?? MATS[0];
const dot = (a: C, b: C) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], hold = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x), unit = (a: C): C => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a: C, b: C, k: number): C => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], ease = (a: number, b: number, x: number) => { const t = hold((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** What colour a place has that looks this way; Z is towards you. */
export const lit = (m: Mat, n: C): C => {
  if (m.special === 'normal') return [n[0] * 0.5 + 0.5, n[1] * 0.5 + 0.5, n[2] * 0.5 + 0.5]; if (m.special === 'flat') return [1, 1, 1]; if (m.special === 'zebra') { const s = 0.5 + 0.5 * Math.tanh(Math.sin((n[1] + n[0] * 0.18) * 26) * 6); return mix([0.05, 0.05, 0.06], [0.95, 0.95, 0.96], s); }
  const key = dot(n, unit(KEY)); if (m.special === 'toon') { const k = 0.34 * ease(0.02, 0.06, key) + 0.4 * ease(0.42, 0.46, key) + 0.26; return key > 0.93 ? [1, 1, 1] : n[2] < 0.24 ? [0.16, 0.08, 0.12] : mix(m.dark, m.base, k); } if (m.special === 'ink') return mix(m.dark, m.base, ease(0.26, 0.42, n[2])); if (m.special === 'xray') return mix(m.dark, m.base, (1 - n[2]) ** 1.6);
  let o: C = [...m.dark]; for (const l of m.lamps) { const d = unit(l.d), w = l.wrap ?? 0, q = hold((dot(n, d) + w) / (1 + w)), k = (l.k ?? 1) * q ** 1.15; for (let i = 0; i < 3; i++) o[i] += m.base[i] * l.c[i] * k; if (l.s) { const h = unit([d[0], d[1], d[2] + 1]), e = l.s * hold(dot(n, h)) ** (l.g ?? 30) * 0.6; for (let i = 0; i < 3; i++) o[i] += e * l.c[i] * (m.mirror ? 0.35 + m.base[i] * 0.65 : 1); } }
  if (m.deep) { const k = hold(1 - Math.abs(key - 0.05) * 1.7) * 0.32; for (let i = 0; i < 3; i++) o[i] += m.deep[i] * k; }
  if (m.mirror) { const r: C = [2 * n[2] * n[0], 2 * n[2] * n[1], 2 * n[2] * n[2] - 1], sky = 0.08 + 0.75 * ease(-0.02, 0.05, r[1]) * (1 - 0.55 * ease(0.1, 0.9, r[1])) + 0.7 * ease(0.62, 0.7, r[1]) * ease(0.96, 0.9, r[1]) + 0.12 * ease(-0.2, -0.9, r[1]); for (let i = 0; i < 3; i++) o[i] = o[i] * (1 - m.mirror * 0.55) + sky * m.base[i] * m.mirror * 0.85; }
  if (m.rim) { const k = (1 - n[2]) ** 3 * (m.rimk ?? 0.2) * (0.55 + 0.45 * hold(n[1] + 0.4)); for (let i = 0; i < 3; i++) o[i] += m.rim[i] * k * 1.6; } return o;
};
export const BALL = 256;
/** The picture of the ball. Outside of it the edge goes on, so that nothing shows a seam. */
export const matData = (m: Mat, size = BALL): Uint8ClampedArray<ArrayBuffer> => { const d = new Uint8ClampedArray(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { let u = ((x + 0.5) / size) * 2 - 1, v = 1 - ((y + 0.5) / size) * 2; const r = Math.hypot(u, v), k = 0.995; if (r > k) { u *= k / r; v *= k / r; } const c = lit(m, [u, v, Math.sqrt(Math.max(0, 1 - u * u - v * v))]), i = (y * size + x) * 4; for (let e = 0; e < 3; e++) d[i + e] = (c[e] <= 0.0031308 ? 12.92 * c[e] : 1.055 * Math.min(1.6, c[e]) ** (1 / 1.6) - 0.055) * 255; d[i + 3] = 255; } return d; };
/** A small ball to choose it by, see-through round it. */
export const matPic = (m: Mat, size = 56): ImageData => { const d = matData(m, size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) d[(y * size + x) * 4 + 3] = 255 * hold((1 - Math.hypot(((x + 0.5) / size) * 2 - 1, ((y + 0.5) / size) * 2 - 1)) * size * 0.5); return new ImageData(d, size, size); };
