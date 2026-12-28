import type { Laid } from './ropes';
import { posed, type V3 } from './things';

/** A sheet of cloth before anything happens to it. */
export interface Piece {
  kind: 'sheet' | 'round' | 'pennant' | 'picture' | 'panel' | 'sail' | 'cape'; /** Metres. */ size: [number, number]; /** Where its middle is, and how it is turned. Without a turn it stands upright and looks at you. */ pos: V3; turn: V3;
  /** Points on its longest side. */ detail: number;
  /** Flat, in folds like a curtain, bent round into a tube, or crumpled. */ form: 'flat' | 'folds' | 'tube' | 'crumpled'; /** How much of that. */ much: number;
  /** For a sheet that is cut like a picture: how much is there, the lowest row first. */ mask?: { w: number; h: number; d: Uint8Array };
  /** For a panel of a garment: how wide it is at the bottom, below the sleeve and at the top as shares of its width, and how far the shoulders slope and the neck dips as shares of its height, with how wide the neck is. */ cutout?: { hem: number; /** How wide it is at the waist, and how high up that is. */ waist?: [number, number]; chest: number; at: number; top: number; slope: number; neck: number; dip: number; /** With sleeves it is as wide as from cuff to cuff. How wide the body is, how high up the sleeves begin, and by how much of its height they hang down at the cuff and get narrower to there. */ sleeve?: { body: number; under: number; drop: number; taper: number } };
  /** Thickness of its fabric in metres. */ thick: number;
  /** It is laid out already, and not cut from a sheet. */ laid?: Laid;
  /** Quilted: metres from one line of stitches to the next, and how far it stands out between them. */ quilt?: [every: number, high: number];
}
/** Sides of a sheet, in the order that the menus have them. */
export const SIDES = ['Top', 'Right', 'Bottom', 'Left', 'What is closest'];
/** Points in rows and columns, and the squares between them. When it tears, points double and squares go to one of the two. */
export interface Mesh {
  /** Points there are, and that there is room for. */ n: number; room: number; roomQ: number; /** Squares there are. */ count: number;
  /** Where the points begin. */ x: Float32Array; /** Metres along and across the sheet. */ uv: Float32Array; /** Column and row. */ at: Int32Array; /** The sheet a point is of. */ of: Uint8Array; /** Something by chance for each point, from 0 to 1. */ lot: Float32Array;
  /** Corners: down left, down right, up right, up left. */ quads: Int32Array; /** Neighbours: left, right, down, up. -1 is an edge. */ nb: Int32Array;
  /** The first point of each sheet, before anything tears. */ first: number[]; /** Metres between points, for each sheet. */ gap: number[]; size: [number, number][]; thick: number; /** Counts whenever squares change. */ version: number;
  /** Where a tear ends: 1 when it goes on up or down, 2 to the side, 3 either way. It takes much less to go on there than to begin somewhere else. */ tip: Uint8Array; /** Points that a tear went close by. */ worn: Uint8Array;
  /** Sides of squares that are open now and were not in the beginning, six numbers each: the sheet, from where to where in metres, and how far open it is. */ readonly torn: Float32Array;
  /** Ropes: the points of each in order with -1 after it, and how thick each is. */ strands: Int32Array; girths: Float32Array; /** What was laid out, for each piece that was. */ laid: (Laid | undefined)[]; /** How thick each piece is if it is made of boards, or 0, and for a closed skin the point where it is tied, counted from 1. */ boards: number[]; closed: number[]; /** Which pieces are quilted, and how. */ quilts?: ([number, number] | undefined)[]; /** How far each point is from the edge of its panel, for clothes that are made of several. */ hems?: Float32Array; /** Points where several of its panels meet. */ meets?: number[]; /** Cuts a rope between two points that follow each other. */ snap: (a: number, b: number) => boolean; /** Metres between two points as they were made. */ apart: (a: number, b: number) => number; /** Points at the start or the end of what was laid out. */ ends: (piece: number, end: number) => number[];
  edge: (piece: number, side: number) => number[]; corners: (piece: number, side: number) => number[]; middle: (piece: number) => number[];
  rim: (i: number) => boolean; /** Gives the squares that `mine` names a point of their own in place of this one. */ part: (i: number, mine: (square: number) => boolean) => number; split: (i: number, towards: number, crook?: number) => number; drop: (squares: number[]) => void; /** Finds out again who is next to whom, after `part`. */ near: () => void; /** Takes away bits of fewer squares than this that hang on to nothing. */ crumbs: (least: number) => void;
}
/** Every net counts its changes from a number of its own, so that nobody takes one for another. */
const SPAN = 1e6; let made = 0; export const untouched = (m: Pick<Mesh, 'version'>) => m.version % SPAN === 0;
const mix32 = (n: number) => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const round9 = (x: number) => Math.round(x * 1e7) / 1e7;

export function sheet(pieces: Piece[], seed: number): Mesh {
  const X: number[] = [], UV: number[] = [], AT: number[] = [], OF: number[] = [], Q: number[] = [], first: number[] = [], gap: number[] = [], ids: { nx: number; ny: number; id: Int32Array }[] = [], strands: number[] = [], girths: number[] = [], NB: [number, number[]][] = [];
  pieces.forEach((p, k) => {
    if (p.laid) { const { laid: l } = p, o = X.length / 3; first.push(o); gap.push(l.gap); l.x.forEach((q, i) => X.push(round9(q + (mix32(i + seed * 7 + k * 991) - 0.5) * (l.board ? 0 : 1e-4)))); UV.push(...l.uv); AT.push(...l.at); for (let i = 0; i < l.x.length / 3; i++) OF.push(k); Q.push(...l.quads.map((q) => q + o)); strands.push(...l.strands.map((q) => (q < 0 ? -1 : q + o))); girths.push(...l.girths); if (l.nb) NB.push([o, l.nb]); ids.push({ nx: 0, ny: 0, id: new Int32Array(0) }); return; }
    const [w, h] = p.size.map((x) => Math.max(0.02, x)), g = Math.max(w, h) / Math.max(4, Math.round(p.detail)), nx = Math.max(2, Math.round(w / g)) + 1, ny = Math.max(2, Math.round(h / g)) + 1, gx = w / (nx - 1), gy = h / (ny - 1), to = posed({ pos: p.pos, turn: p.turn, size: [1, 1, 1] }), id = new Int32Array(nx * ny).fill(-1), offset = X.length / 3; first.push(offset); gap.push((gx + gy) / 2);
    // A square is there when the middle of it is on the sheet.
    const there = (i: number, j: number) => {
      const u = (i + 0.5) / (nx - 1), v = (j + 0.5) / (ny - 1); if (p.kind === 'round') { const a = u * 2 - 1, b = v * 2 - 1; return a * a + b * b < 1; } if (p.kind === 'pennant') return Math.abs(v * 2 - 1) < 1 - u * 0.97;
      if (p.cutout?.sleeve && v < p.cutout.sleeve.under && Math.abs(u * 2 - 1) > p.cutout.sleeve.body) return false;
      if (p.kind === 'picture' && p.mask) { const { w: W, h: H, d } = p.mask, r = 0.6; for (const [a, b] of [[0, 0], [-r, 0], [r, 0], [0, -r], [0, r]]) { const x = Math.floor(((i + 0.5 + a) / (nx - 1)) * W), y = Math.floor(((j + 0.5 + b) / (ny - 1)) * H); if (x >= 0 && y >= 0 && x < W && y < H && d[y * W + x] > 100) return true; } return false; } return true;
    };
    const point = (i: number, j: number) => {
      const o = j * nx + i; if (id[o] >= 0) return id[o]; id[o] = X.length / 3; let u = i * gx, v = j * gy;
      // The edge of a round sheet follows the circle.
      if (p.kind === 'round' && [[0, 0], [1, 0], [0, 1], [1, 1]].some(([a, b]) => i < a || j < b || i - a >= nx - 1 || j - b >= ny - 1 || !there(i - a, j - b))) { const a = (u / w) * 2 - 1, b = (v / h) * 2 - 1, l = Math.sqrt(a * a + b * b); u = ((a / l + 1) / 2) * w; v = ((b / l + 1) / 2) * h; }
      if (p.kind === 'cape') { u = w / 2 + (u - w / 2) * (1 - 0.62 * (v / h) ** 1.3); v += 0.05 * h * (((u / w) * 2 - 1) ** 2) * (1 - v / h); }
      if (p.kind === 'sail') u *= 1 - 0.8 * (v / h) + 0.09 * Math.sin((v / h) * Math.PI);
      if (p.kind === 'panel' && p.cutout?.sleeve) {
        const { sleeve: { body, under, drop, taper }, hem, waist, slope, neck, dip } = p.cutout, f = u / w, z = Math.abs(f * 2 - 1), e = v / h, soft = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); }, out = Math.max(0, z - body * 0.6) / (1 - body * 0.6), in_ = z / Math.max(0.02, neck), low = (in_ < 1 ? dip * (1 - in_ * in_) ** 0.6 : 0) + slope * Math.min(1, z / body);
        const thin = e < under ? 1 + (hem - 1) * (1 - e / under) - (waist ? (1 - waist[0]) * (1 - Math.min(1, Math.abs(e - waist[1]) / 0.3) ** 2) : 0) : 1; u = w / 2 + (f - 0.5) * w * thin; const mid = (1 + under) / 2, narrow = e > under ? mid + (e - mid) * (1 - taper * Math.max(0, z - body) / (1 - body)) : e;
        v = h * (narrow - drop * out * soft(e / under) - low * e ** 3);
      } else if (p.kind === 'panel' && p.cutout) {
        const { hem, waist, chest, at, top, slope, neck, dip } = p.cutout, f = u / w, z = Math.abs(f * 2 - 1), e = v / h, soft = (t: number) => t * t * (3 - 2 * t), broad = e < at ? (!waist ? hem + (chest - hem) * (e / at) : e < waist[1] ? waist[0] + (hem - waist[0]) * (1 - e / waist[1]) ** 1.25 : waist[0] + (chest - waist[0]) * soft((e - waist[1]) / (at - waist[1]))) : chest + (top - chest) * soft((e - at) / (1 - at)), in_ = z / Math.max(0.05, neck), low = slope * z + (in_ < 1 ? dip * (1 - in_ * in_) ** 0.6 : 0); u = w / 2 + (f - 0.5) * w * broad; v = h * e * (1 - low * e ** 3);
      }
      const a = u - w / 2, b = v - h / 2, m = Math.min(1, Math.max(0, p.much)); let q: V3 = [a, b, 0];
      if (p.form === 'folds') { const wave = Math.max(2, Math.round(w / 0.16)), deep = (w / wave) * 0.32 * m * 2, t = (u / w) * wave * Math.PI * 2; q = [a * (1 - m * 0.55), b, deep * Math.sin(t) + deep * 0.15 * Math.sin(t * 0.37 + 1)]; }
      else if (p.form === 'tube') { const t = (u / w) * Math.PI * 2 * m, r = m > 0.01 ? w / (Math.PI * 2 * m) : 0; q = r ? [Math.sin(t - Math.PI * m) * r, b, (Math.cos(t - Math.PI * m) - 1) * r + r * m] : q; }
      else if (p.form === 'crumpled') { const n = (s: number) => { let z = 0; for (const [f, e] of [[3, 1], [7, 0.5], [15, 0.25]]) z += e * Math.sin(u * f * 2.1 + s + e * 9) * Math.sin(v * f * 2.3 + s * 1.7 + e * 5); return z; }; const c = 1 - m * 0.5; q = [a * c + n(1 + seed) * 0.03 * m, b * c + n(4 + seed) * 0.03 * m, n(9 + seed) * 0.12 * m * Math.min(w, h)]; }
      // A sheet that is perfectly flat could not decide which way to fold.
      const c = X.length / 3, tiny = 2e-4; q = [q[0] + (mix32(c * 3 + seed) - 0.5) * tiny, q[1] + (mix32(c * 3 + 1 + seed) - 0.5) * tiny, q[2] + (mix32(c * 3 + 2 + seed) - 0.5) * tiny]; X.push(...to.out(q).map(round9)); UV.push(u, v); AT.push(i, j); OF.push(k); return id[o];
    };
    // From the top row to the bottom one, so that points that hang from each other are close to each other.
    for (let j = ny - 2; j >= 0; j--) for (let i = 0; i < nx - 1; i++) if (there(i, j)) { const d = point(i, j + 1), c = point(i + 1, j + 1), a = point(i, j), b = point(i + 1, j); Q.push(a, b, c, d); } ids.push({ nx, ny, id });
  });
  const n0 = X.length / 3, room = Math.ceil(n0 * 1.6) + 64, count = Q.length / 4, wide = <T extends Float32Array | Int32Array | Uint8Array>(T: new (n: number) => T, l: number[], per: number): T => { const a = new T(room * per); a.set(l); return a; }; first.push(n0);
  const lot = new Float32Array(room); for (let i = 0; i < room; i++) lot[i] = mix32(i * 7 + seed * 131 + 5);
  // What is open from the beginning, so that only tears count as torn. A side is called by the column and row it begins at, and which way it goes.
  const name = (a: number, b: number) => { const { at, of } = m, i = at[a * 2] + at[a * 2 + 1] < at[b * 2] + at[b * 2 + 1] ? a : b; return ((of[i] * 256 + at[i * 2 + 1]) * 256 + at[i * 2]) * 2 + (at[a * 2 + 1] === at[b * 2 + 1] ? 0 : 1); }, open = () => { const sides = new Map<number, [number, number, number]>(), q = m.quads; for (let k = 0; k < m.count * 4; k += 4) for (let e = 0; e < 4; e++) { const a = q[k + e], b = q[k + ((e + 1) & 3)], key = a < b ? a * m.room + b : b * m.room + a, s = sides.get(key); if (s) s[2]++; else sides.set(key, [a, b, 1]); } return sides; }, around = () => { const n = new Uint8Array(m.n); for (let k = 0; k < m.count * 4; k++) n[m.quads[k]]++; return n; };
  let torn = new Float32Array(0), tornAt = -1;
  /** Each side of a round sheet is a quarter of the way round. */
  const quarter = (k: number, side: number) => { const [w, h] = pieces[k].size, on = around(), l: [number, number][] = []; for (let i = 0; i < n0; i++) { if (m.of[i] !== k || on[i] === 4) continue; const a = UV[i * 2] / w - 0.5, b = UV[i * 2 + 1] / h - 0.5, [far, off] = side === 0 ? [b, a] : side === 1 ? [a, b] : side === 2 ? [-b, a] : [-a, b]; if (far > 0 && Math.abs(off) <= far * 1.0001) l.push([i, off / far]); } return l.sort((a, b) => a[1] - b[1]).map((q) => q[0]); };
  const m: Mesh = {
    get torn() {
      if (tornAt === m.version || untouched(m)) return torn; tornAt = m.version; const l: number[] = [], had = new Set<number>(), full = around(), { uv, of } = m;
      for (const [a, b, n] of open().values()) { if (n > 1) continue; const k = name(a, b); if (whole.has(k) && !had.has(k)) { had.add(k); l.push(of[a], uv[a * 2], uv[a * 2 + 1], uv[b * 2], uv[b * 2 + 1], full[a] === 4 || full[b] === 4 ? 0.4 : 1); } } return (torn = Float32Array.from(l));
    },
    n: n0, room, roomQ: count, count, x: wide(Float32Array, X, 3), uv: wide(Float32Array, UV, 2), at: wide(Int32Array, AT, 2), of: wide(Uint8Array, OF, 1), lot, quads: Int32Array.from(Q), nb: new Int32Array(room * 4), first, gap, size: pieces.map((p) => p.size), thick: Math.max(0.001, ...pieces.map((p) => p.thick)), version: ++made * SPAN, tip: new Uint8Array(room), worn: new Uint8Array(room),
    strands: Int32Array.from(strands), girths: Float32Array.from(girths), laid: pieces.map((p) => p.laid), boards: pieces.map((p) => p.laid?.board ?? 0), quilts: pieces.some((p) => p.quilt) ? pieces.map((p) => p.quilt) : undefined, meets: pieces.some((p) => p.laid?.corners) ? pieces.flatMap((p, k) => (p.laid?.corners ?? []).map((i) => i + first[k])) : undefined, hems: pieces.some((p) => p.laid?.rim) ? Float32Array.from(pieces.flatMap((p, k) => p.laid?.rim ?? Array.from({ length: (first[k + 1] ?? X.length / 3) - first[k] }, () => -1))) : undefined, closed: pieces.map((p, k) => (p.laid?.closed ? first[k] + p.laid.ends[0][0] + 1 : 0)), ends: (k, end) => (pieces[k].laid?.ends[end] ?? []).map((i) => i + first[k]),
    apart: (a, b) => { const laid = pieces[m.of[a]]?.laid; if (laid?.shaped || laid?.strands.length) { const x = m.x[a * 3] - m.x[b * 3], y = m.x[a * 3 + 1] - m.x[b * 3 + 1], z = m.x[a * 3 + 2] - m.x[b * 3 + 2]; return Math.sqrt(x * x + y * y + z * z); } const x = m.uv[a * 2] - m.uv[b * 2], y = m.uv[a * 2 + 1] - m.uv[b * 2 + 1]; return Math.sqrt(x * x + y * y); },
    snap: (a, b) => { const l = m.strands; let own = 0; for (let i = 0; i + 1 < l.length; i++) { if (l[i] < 0) own++; if (!((l[i] === a && l[i + 1] === b) || (l[i] === b && l[i + 1] === a))) continue; m.strands = Int32Array.from([...l.subarray(0, i + 1), -1, ...l.subarray(i + 1)]); m.girths = Float32Array.from([...m.girths.subarray(0, own + 1), m.girths[own], ...m.girths.subarray(own + 1)]); m.version++; near(); return true; } return false; },
    edge: (k, side) => { const q = ids[k]; if (!q) return []; if (pieces[k].laid) return side === 0 ? m.ends(k, 1) : side === 2 ? m.ends(k, 0) : Array.from({ length: first[k + 1] - first[k] }, (_, i) => first[k] + i); if (side > 3) return Array.from({ length: first[k + 1] - first[k] }, (_, i) => first[k] + i); if (pieces[k].kind === 'round') return quarter(k, side); const out: number[] = [], along = side % 2 ? q.ny : q.nx, deep = side % 2 ? q.nx : q.ny; for (let a = 0; a < along; a++) for (let b = 0; b < deep; b++) { const i = side === 0 ? a : side === 1 ? deep - 1 - b : side === 2 ? a : b, j = side === 0 ? deep - 1 - b : side === 1 ? a : side === 2 ? b : a, p = q.id[j * q.nx + i]; if (p >= 0) { if (pieces[k].kind !== 'picture' || b < deep / 2) out.push(p); break; } } return out; },
    corners: (k, side) => { const e = m.edge(k, side); return e.length ? [e[0], e[e.length - 1]] : []; }, middle: (k) => { const q = ids[k]; if (!q) return []; if (pieces[k].laid) return [first[k] + ((first[k + 1] - first[k]) >> 1)]; let best = -1, far = 1e9; q.id.forEach((p, o) => { if (p < 0) return; const a = (o % q.nx) - (q.nx - 1) / 2, b = Math.floor(o / q.nx) - (q.ny - 1) / 2, d = a * a + b * b; if (d < far) { far = d; best = p; } }); return best < 0 ? [] : [best]; },
    rim: (i) => m.nb[i * 4] < 0 || m.nb[i * 4 + 1] < 0 || m.nb[i * 4 + 2] < 0 || m.nb[i * 4 + 3] < 0,
    part: (i, mine) => { const { quads: q } = m, own: number[] = []; let others = 0; for (let k = 0; k < m.count * 4; k++) if (q[k] === i) { if (mine(k >> 2)) own.push(k); else others++; } if (!own.length || !others || m.n >= room) return -1; const c = m.n++; m.worn[i] = m.worn[c] = 1; m.tip[c] = m.tip[i]; for (const k of own) q[k] = c; m.uv.copyWithin(c * 2, i * 2, i * 2 + 2); m.at.copyWithin(c * 2, i * 2, i * 2 + 2); m.of[c] = m.of[i]; m.version++; return c; },
    split: (i, towards, crook = 0) => {
      const { quads: q, at } = m, along = at[towards * 2] !== at[i * 2], up = along ? at[towards * 2] > at[i * 2] : at[towards * 2 + 1] > at[i * 2 + 1], mine: number[] = [], other: number[] = [];
      for (let k = 0; k < m.count * 4; k++) if (q[k] === i) { const c = k & 3, right = c === 0 || c === 3, top = c === 0 || c === 1; ((along ? right : top) === up ? mine : other).push(k); }
      // With nothing on the other side it is the end of the cloth already.
      if (!mine.length || !other.length || m.n >= room) return -1; const { nb, tip, worn } = m, ends = along ? [nb[i * 4 + 2], nb[i * 4 + 3]] : [nb[i * 4], nb[i * 4 + 1]]; for (const e of ends) if (e >= 0) tip[e] |= m.lot[e] < crook ? 3 : along ? 1 : 2; tip[i] &= along ? 2 : 1;
      let ring = [i]; for (let k = 0; k < 4; k++) { const next: number[] = []; for (const e of ring) { worn[e] = 1; for (let d = 0; d < 4; d++) if (nb[e * 4 + d] >= 0) next.push(nb[e * 4 + d]); } ring = next; }
      const c = m.n++; tip[c] = tip[i]; worn[c] = 1; for (const k of mine) q[k] = c; m.uv.copyWithin(c * 2, i * 2, i * 2 + 2); m.at.copyWithin(c * 2, i * 2, i * 2 + 2); m.of[c] = m.of[i]; m.version++; near(); return c;
    },
    near: () => near(),
    drop: (l) => { const gone = new Set(l); let k = 0; for (let i = 0; i < m.count; i++) { if (gone.has(i)) continue; if (k !== i) m.quads.copyWithin(k * 4, i * 4, i * 4 + 4); k++; } m.count = k; m.version++; near(); const round = new Uint8Array(m.n); for (let i = 0; i < k * 4; i++) round[m.quads[i]]++; for (let i = 0; i < m.n; i++) if (round[i] === 3) m.tip[i] = 3; },
    crumbs: (least) => { const up = Int32Array.from({ length: m.n }, (_, i) => i), root = (i: number) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, q = m.quads, many = new Int32Array(m.n), out: number[] = []; if (m.laid.some((q) => q)) return; for (let k = 0; k < m.count * 4; k += 4) { const a = root(q[k]); for (let e = 1; e < 4; e++) up[root(q[k + e])] = a; } for (let k = 0; k < m.count; k++) many[root(q[k * 4])]++; for (let k = 0; k < m.count; k++) if (many[root(q[k * 4])] < least) out.push(k); if (out.length) m.drop(out); },
  };
  const near = () => { const { nb, quads: q } = m; nb.fill(-1); for (let k = 0; k < m.count * 4; k += 4) { const a = q[k], b = q[k + 1], c = q[k + 2], d = q[k + 3]; nb[a * 4 + 1] = b; nb[b * 4] = a; nb[d * 4 + 1] = c; nb[c * 4] = d; nb[a * 4 + 3] = d; nb[d * 4 + 2] = a; nb[b * 4 + 3] = c; nb[c * 4 + 2] = b; }
    for (const [o, l] of NB) l.forEach((q, i) => { nb[o * 4 + i] = q < 0 ? -1 : q + o; }); const { strands: s, at } = m; for (let i = 0; i + 1 < s.length; i++) { const a = s[i], b = s[i + 1]; if (a < 0 || b < 0) continue; /* Where one rope is tied to another, only the one that ends there goes on. */ if (at[a * 2] === at[b * 2]) { nb[a * 4 + 3] = b; nb[b * 4 + 2] = a; } } };
  near(); const whole = new Set<number>(); for (const [a, b, n] of open().values()) if (n > 1) whole.add(name(a, b)); return m;
}
