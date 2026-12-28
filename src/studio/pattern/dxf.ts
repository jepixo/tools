import type { Pt, Sub } from '../model';
import { trace } from '../curves';
import { along, longOf, nearest, parted, roomIn, type XY } from '../points';

/* Patterns out of other programs, such as CLO and Marvelous Designer. They hand them out as DXF in the forms that the clothing trade agreed on (AAMA 292 and ASTM D6673): each piece is a block, and the layer of a line says what it is. A plain DXF works too: there every closed line is a piece. */

export interface Cut { name: string; /** Millimetres, y down, where the piece lay in the file. */ subs: Sub[]; /** Two points of the first line that lie on the fold. */ fold?: [number, number]; /** It is cut twice, once in the mirror. */ twice: boolean; notches: number; inner: number }
export interface Cuts { pieces: Cut[]; /** What the numbers in the file were taken for. */ unit: 'mm' | 'cm' | 'in' | 'm'; /** The size that was taken, and all there are. */ size?: string; sizes: string[] }

type Tags = [number, string][];
interface Thing { kind: string; layer: string; tags: Tags }
interface Path { layer: string; pts: XY[]; closed: boolean; /** The corners as the file had them, before rounds were walked. */ raw: XY[] }
interface Block { name: string; base: XY; things: Thing[] }
const num = (t: Thing, code: number, or = 0) => { const v = t.tags.find((x) => x[0] === code)?.[1], n = v === undefined ? NaN : parseFloat(v); return Number.isFinite(n) ? n : or; };
const at = (t: Thing, x = 10): XY => [num(t, x), num(t, x + 10)];

/** All the things in a file, in the order they stand there. */
function things(text: string): Thing[] {
  const l = text.split(/\r\n|\n|\r/), out: Thing[] = []; let now: Thing | undefined; for (let i = 0; i + 1 < l.length; i += 2) { const code = parseInt(l[i], 10), v = l[i + 1]; if (Number.isNaN(code)) { i--; continue; } if (code === 0) out.push((now = { kind: v.trim().toUpperCase(), layer: '0', tags: [] })); else if (now) { if (code === 8) now.layer = v.trim(); now.tags.push([code, v.trim()]); } } return out;
}
const STEP = Math.PI / 48;
const arc = (c: XY, r: number, a: number, b: number): XY[] => { const n = Math.max(2, Math.ceil(Math.abs(b - a) / STEP)); return Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)] as XY; }); };
/** Corners with how far the way to the next one bulges out. */
function bulged(l: { p: XY; k: number }[], closed: boolean): XY[] {
  const out: XY[] = []; l.forEach(({ p, k }, i) => { out.push(p); const q = l[(i + 1) % l.length]?.p; if (!k || !q || (!closed && i === l.length - 1)) return; const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy); if (!d) return; const h = (1 - k * k) / (4 * k), c: XY = [(p[0] + q[0]) / 2 - dy * h, (p[1] + q[1]) / 2 + dx * h], r = Math.hypot(p[0] - c[0], p[1] - c[1]), a = Math.atan2(p[1] - c[1], p[0] - c[0]); out.push(...arc(c, r, a, a + 4 * Math.atan(k)).slice(1, -1)); }); return out;
}
/** A B-spline walked in small steps (de Boor). */
function spline(t: Thing): XY[] {
  const all = (code: number) => t.tags.filter((x) => x[0] === code).map((x) => parseFloat(x[1])), k = num(t, 71, 3), xs = all(10), ys = all(20), knots = all(40), w = all(41), c = xs.map((x, i) => [x, ys[i], w[i] ?? 1] as [number, number, number]), n = c.length; if (n < k + 1 || knots.length < n + k + 1) { const fx = all(11), fy = all(21); return fx.length > 1 ? fx.map((x, i): XY => [x, fy[i]]) : xs.map((x, i): XY => [x, ys[i]]); }
  const out: XY[] = [], a = knots[k], b = knots[n], many = Math.max(24, (n - k) * 12); for (let j = 0; j <= many; j++) { const u = j === many ? b : a + ((b - a) * j) / many; let s = k; while (s < n - 1 && u >= knots[s + 1]) s++; const d = Array.from({ length: k + 1 }, (_, i) => { const [x, y, q] = c[i + s - k]; return [x * q, y * q, q]; }); for (let r = 1; r <= k; r++) for (let i = k; i >= r; i--) { const lo = knots[i + s - k], hi = knots[i + 1 + s - r], f = hi === lo ? 0 : (u - lo) / (hi - lo); for (let e = 0; e < 3; e++) d[i][e] = (1 - f) * d[i - 1][e] + f * d[i][e]; } out.push([d[k][0] / d[k][2], d[k][1] / d[k][2]]); } return out;
}
/** The lines among some things. */
function pathsOf(l: Thing[]): Path[] {
  const out: Path[] = []; for (let i = 0; i < l.length; i++) { const t = l[i], put = (pts: XY[], closed: boolean, raw = pts) => { if (pts.length > 1) out.push({ layer: t.layer, pts, closed, raw }); };
    if (t.kind === 'POLYLINE') { const v: { p: XY; k: number }[] = [], closed = !!(num(t, 70) & 1); while (l[i + 1]?.kind === 'VERTEX') { i++; if (!(num(l[i], 70) & 16)) v.push({ p: at(l[i]), k: num(l[i], 42) }); } put(bulged(v, closed), closed, v.map((q) => q.p)); }
    else if (t.kind === 'LWPOLYLINE') { const v: { p: XY; k: number }[] = []; for (const [c, x] of t.tags) { if (c === 10) v.push({ p: [parseFloat(x), 0], k: 0 }); else if (c === 20 && v.length) v[v.length - 1].p[1] = parseFloat(x); else if (c === 42 && v.length) v[v.length - 1].k = parseFloat(x); } const closed = !!(num(t, 70) & 1); put(bulged(v, closed), closed, v.map((q) => q.p)); }
    else if (t.kind === 'LINE') put([at(t), at(t, 11)], false); else if (t.kind === 'CIRCLE') put(arc(at(t), num(t, 40), 0, 2 * Math.PI).slice(0, -1), true); else if (t.kind === 'ARC') { const a = (num(t, 50) * Math.PI) / 180; let b = (num(t, 51) * Math.PI) / 180; if (b <= a) b += 2 * Math.PI; put(arc(at(t), num(t, 40), a, b), false); }
    else if (t.kind === 'ELLIPSE') { const c = at(t), m = at(t, 11), r = num(t, 40, 1), a = num(t, 41), b = num(t, 42, 2 * Math.PI), full = b - a > 6.28, n = 96, p = Array.from({ length: n + 1 }, (_, j): XY => { const u = a + ((b - a) * j) / n; return [c[0] + m[0] * Math.cos(u) - m[1] * r * Math.sin(u), c[1] + m[1] * Math.cos(u) + m[0] * r * Math.sin(u)]; }); put(full ? p.slice(0, -1) : p, full); } else if (t.kind === 'SPLINE') put(spline(t), !!(num(t, 70) & 1)); }
  return out;
}
const far = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Open lines whose ends meet become one, and closed where they come back to where they began. */
function tied(l: Path[]): Path[] {
  const all = l.flatMap((p) => [p.pts]).flat(), size = Math.max(1e-9, Math.max(...all.map((p) => p[0])) - Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[1])) - Math.min(...all.map((p) => p[1]))), near = size * 1e-3, out = l.filter((p) => p.closed), open = l.filter((p) => !p.closed).map((p) => ({ ...p, pts: [...p.pts] }));
  while (open.length) { const p = open.shift()!; for (let more = true; more && far(p.pts[0], p.pts[p.pts.length - 1]) > near;) { more = false; for (let i = 0; i < open.length; i++) { const q = open[i].pts, a = p.pts[0], z = p.pts[p.pts.length - 1], b = q[0], y = q[q.length - 1]; if (far(z, b) <= near) p.pts.push(...q.slice(1)); else if (far(z, y) <= near) p.pts.push(...[...q].reverse().slice(1)); else if (far(a, y) <= near) p.pts.unshift(...q.slice(0, -1)); else if (far(a, b) <= near) p.pts.unshift(...[...q].reverse().slice(0, -1)); else continue; open.splice(i, 1); more = true; break; } }
    const shut = p.pts.length > 3 && far(p.pts[0], p.pts[p.pts.length - 1]) <= near; out.push({ ...p, pts: shut ? p.pts.slice(0, -1) : p.pts, closed: shut, raw: p.pts }); }
  return out;
}
const same = (a: XY, b: XY) => far(a, b) < 1e-3;
/** A line as the program that made it had it: corners, and two handles between two corners where the way is bent. Nothing where it doesn't read like that, or doesn't lie on the outline. */
function exact(raw: XY[], turns: XY[], line: XY[]): Sub | undefined {
  const is = (p: XY) => turns.some((q) => same(p, q)), first = raw.findIndex(is); if (first < 0 || raw.length > 4000) return undefined; const v = [...raw.slice(first), ...raw.slice(0, first), raw[first]], N = v.length - 1, on = v.map(is), next = new Int32Array(N + 1).fill(-1);
  // From each corner the next one is right behind it, or two handles further on. A handle can lie on its corner, so the way is looked for from the end.
  for (let i = N - 1; i >= 0; i--) if (on[i]) next[i] = on[i + 1] && !same(v[i], v[i + 1]) && (i + 1 === N || next[i + 1] > 0) ? 1 : i + 3 <= N && on[i + 3] && !same(v[i], v[i + 3]) && (i + 3 === N || next[i + 3] > 0) ? 3 : -1;
  if (next[0] < 0) return undefined; const pts: Pt[] = [{ x: v[0][0], y: v[0][1] }]; for (let i = 0; i < N; i += next[i]) { const p = pts[pts.length - 1], [x, y] = v[i + next[i]], q: Pt = { x, y }; if (next[i] === 3) { [p.ox, p.oy] = v[i + 1]; [q.ix, q.iy] = v[i + 2]; } pts.push(q); }
  const e = pts.pop()!; if (pts.length < 2) return undefined; if (e.ix !== undefined) { pts[0].ix = e.ix; pts[0].iy = e.iy; } const s: Sub = { closed: true, pts }, all: Sub = { closed: true, pts: line.map(([x, y]) => ({ x, y })) }, size = Math.sqrt(Math.abs(roomIn(all))) || 1, walk = pts.flatMap((_, i) => along(s, i, (i + 1) % pts.length)); return walk.every(([x, y]) => (nearest(all, x, y)?.far ?? 1e9) < size * 0.004) ? s : undefined;
}
/** An outline with corners where the file says there are some, and as few curves as will do in between. */
function drawn(p: Path, turns: XY[], more: Path[], tol: number): Sub {
  for (const m of more) { const s = m.closed && m.raw.length <= p.pts.length + 40 ? exact(m.raw, turns, p.pts) : undefined; if (s) return s; }
  const l = p.pts.filter((q, i) => !i || !same(q, p.pts[i - 1])); if (l.length > 1 && same(l[0], l[l.length - 1])) l.pop(); const cuts = l.flatMap((q, i) => (turns.some((t) => far(t, q) < tol * 2) ? [i] : [])); if (cuts.length < 2 || cuts.length > l.length * 0.6 + 4) return trace(l, true, tol);
  const out: Pt[] = []; cuts.forEach((a, k) => { const b = cuts[(k + 1) % cuts.length], run: XY[] = [l[a]]; for (let i = (a + 1) % l.length; ; i = (i + 1) % l.length) { run.push(l[i]); if (i === b) break; } const s = trace(run, false, tol), had = out[out.length - 1]; if (had) { if (s.pts[0].ox !== undefined) { had.ox = s.pts[0].ox; had.oy = s.pts[0].oy; } out.push(...s.pts.slice(1)); } else out.push(...s.pts); });
  const e = out.pop()!; if (e.ix !== undefined) { out[0].ix = e.ix; out[0].iy = e.iy; } return { closed: true, pts: out };
}
const boxed = (l: XY[]) => { const x = l.map((p) => p[0]), y = l.map((p) => p[1]); return { x: Math.min(...x), y: Math.min(...y), w: Math.max(...x) - Math.min(...x), h: Math.max(...y) - Math.min(...y) }; };
const said = (l: Thing[], what: RegExp) => { for (const t of l) if (t.kind === 'TEXT' || t.kind === 'MTEXT') { const m = what.exec(t.tags.find((x) => x[0] === 1)?.[1] ?? ''); if (m) return m[1].trim(); } return undefined; };

/** Reads the pieces out of a DXF file. Nothing in it is run, and what isn't understood is left out. */
export function readDxf(text: string): Cuts {
  if (/^AutoCAD Binary DXF/.test(text)) throw new Error('This DXF is a binary one. Please export it as text.'); const all = things(text), blocks: Block[] = [], loose: Thing[] = [], inserts: Thing[] = []; let part = '', block: Block | undefined;
  for (const t of all) { if (t.kind === 'SECTION') part = t.tags.find((x) => x[0] === 2)?.[1] ?? ''; else if (t.kind === 'ENDSEC') part = ''; else if (part === 'BLOCKS') { if (t.kind === 'BLOCK') blocks.push((block = { name: t.tags.find((x) => x[0] === 2)?.[1] ?? '', base: at(t), things: [] })); else if (t.kind === 'ENDBLK') block = undefined; else block?.things.push(t); } else if (part === 'ENTITIES') (t.kind === 'INSERT' ? inserts : loose).push(t); }
  const head = (name: string) => { for (const t of all) { if (t.kind !== 'SECTION') continue; const i = t.tags.findIndex((x) => x[0] === 9 && x[1].toUpperCase() === name); if (i >= 0) return t.tags[i + 1]?.[1]; } return undefined; };
  interface Raw { name: string; size?: string; many: string; lines: Path[]; more: Path[]; holes: Path[]; turns: XY[]; mirror?: Path; notches: number; inner: number; dx: number; dy: number }
  const layer = (l: string) => /^(?:layer[ _-]*)?0*(\d+)$/i.exec(l)?.[1] ?? l; let raws: Raw[] = [];
  const raw = (b: Block, dx: number, dy: number): Raw | undefined => {
    const lines = pathsOf(b.things).map((p) => ({ ...p, layer: layer(p.layer) })), on = (n: string) => lines.filter((p) => p.layer === n), room = (p: Path) => Math.abs(roomIn({ closed: true, pts: p.pts.map(([x, y]) => ({ x, y })) })), best = (n: string) => tied(on(n)).filter((p) => p.closed).sort((x, y) => room(y) - room(x)); const cut = best('1'), sewn = best('14');
    // Where a file has both the line to cut and the line to sew on, the cloth is what lies inside the seam.
    let edge = cut[0], more = on('84'); if (sewn[0] && (!edge || (room(sewn[0]) < room(edge) && room(sewn[0]) > room(edge) * 0.5))) { edge = sewn[0]; more = on('87'); } if (!edge && ![...lines].some((p) => /^\d+$/.test(p.layer) && p.layer !== '0')) { const any = tied(lines).filter((p) => p.closed).sort((x, y) => room(y) - room(x)); edge = any[0]; if (edge) return { name: b.name, many: '1', lines: [edge], more: [], holes: any.slice(1), turns: [], notches: 0, inner: 0, dx, dy }; } if (!edge) return undefined;
    const turns = b.things.filter((t) => t.kind === 'POINT' && layer(t.layer) === '2').map((t) => at(t)); return { name: said(b.things, /piece\s*name\s*:\s*(.+)/i) ?? b.name, size: said(b.things, /^\s*size\s*:\s*(.+)/i), many: said(b.things, /quantity\s*:\s*(.+)/i) ?? '1', lines: [edge], more, holes: tied(on('11')).filter((p) => p.closed), turns, mirror: on('6')[0], notches: b.things.filter((t) => ['4', '80', '81', '82', '83'].includes(layer(t.layer)) && t.kind !== 'VERTEX' && t.kind !== 'SEQEND').length, inner: on('8').length, dx, dy };
  };
  const set = inserts.flatMap((t) => { const b = blocks.find((x) => x.name === t.tags.find((y) => y[0] === 2)?.[1]); return b ? raw(b, num(t, 10) - b.base[0], num(t, 20) - b.base[1]) ?? [] : []; }); raws = set.length ? set : blocks.filter((b) => !b.name.startsWith('*')).flatMap((b) => raw(b, 0, 0) ?? []);
  if (!raws.length) { // Lines without blocks: what is closed is a piece, and what is closed inside one is a hole in it.
    const l = tied(pathsOf(loose)).filter((p) => p.closed && p.pts.length > 2), inside = (p: XY, q: XY[]) => { let in_ = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > p[1] !== q[j][1] > p[1] && p[0] < ((q[j][0] - q[i][0]) * (p[1] - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) in_ = !in_; return in_; }, deep = l.map((p) => l.filter((q) => q !== p && inside(p.pts[0], q.pts))); l.forEach((p, i) => { if (deep[i].length % 2) return; raws.push({ name: '', many: '1', lines: [p], more: [], holes: l.filter((_, j) => deep[j].length === deep[i].length + 1 && deep[j].includes(p)), turns: [], notches: 0, inner: 0, dx: 0, dy: 0 }); });
  }
  if (!raws.length) throw new Error('There are no closed outlines in this DXF.');
  const sizes = [...new Set(raws.flatMap((r) => r.size ?? []))], main = said(loose, /sample\s*size\s*:\s*(.+)/i), size = sizes.length > 1 ? (main && sizes.includes(main) ? main : sizes[sizes.length >> 1]) : sizes[0]; if (sizes.length > 1) raws = raws.filter((r) => !r.size || r.size === size);
  // The unit: what the file says, unless clothes of that size could not be worn by anyone.
  const say = said(loose, /units?\s*:\s*(\w+)/i)?.toLowerCase(), ins = head('$INSUNITS'), told: Cuts['unit'] | undefined = say ? (/^(engl|imp|in)/.test(say) ? 'in' : /^cm|centi/.test(say) ? 'cm' : 'mm') : ({ 1: 'in', 4: 'mm', 5: 'cm', 6: 'm' } as Record<string, Cuts['unit']>)[ins ?? ''], per = { mm: 1, cm: 10, in: 25.4, m: 1000 }, most = Math.max(...raws.map((r) => { const b = boxed(r.lines[0].pts); return Math.max(b.w, b.h); })), fits = (u: Cuts['unit']) => most * per[u] > 150 && most * per[u] < 3500, unit = told && fits(told) ? told : (['mm', 'cm', 'in', 'm'] as const).find(fits) ?? told ?? 'mm', k = per[unit];
  const pieces = raws.slice(0, 200).map((r, i): Cut => {
    const mm = (dx: number, dy: number) => ([x, y]: XY): XY => [(x + dx) * k, -(y + dy) * k], f = mm(r.dx, r.dy), go = (p: Path): Path => ({ ...p, pts: p.pts.map(f), raw: p.raw.map(f) }), edge = go(r.lines[0]), turns = r.turns.map(f); let outer = drawn(edge, turns, r.more.map(go), 0.4), fold: Cut['fold'];
    if (r.mirror) { const [a, b] = [f(r.mirror.pts[0]), f(r.mirror.pts[r.mirror.pts.length - 1])], put = (p: XY) => { const q = nearest(outer, ...p); if (!q || q.far > 4) return -1; const had = outer.pts.findIndex((o) => far([o.x, o.y], [q.x, q.y]) < 3); if (had >= 0) return had; const n = parted(outer, q.i, q.t); outer = n.sub; return n.at; }, i1 = put(a), i2 = put(b), i0 = i1 < 0 ? -1 : put(a); if (i0 >= 0 && i2 >= 0 && i0 !== i2) { const one = longOf(along(outer, i0, i2)), two = longOf(along(outer, i2, i0)), straight = far([outer.pts[i0].x, outer.pts[i0].y], [outer.pts[i2].x, outer.pts[i2].y]); if (one < straight * 1.02) fold = [i0, i2]; else if (two < straight * 1.02) fold = [i2, i0]; }
      // Where the outline goes straight on along the fold, that is on the fold as well.
      if (fold) { const l = outer.pts, N = l.length, [ax, ay] = [l[fold[0]].x, l[fold[0]].y], [zx, zy] = [l[fold[1]].x, l[fold[1]].y], L = far([ax, ay], [zx, zy]), off = (q: Pt) => Math.abs((q.x - ax) * (zy - ay) - (q.y - ay) * (zx - ax)) / L; for (let g = 0; g < N && off(l[(fold[0] - 1 + N) % N]) < 0.6 && (fold[0] - 1 + N) % N !== fold[1]; g++) fold[0] = (fold[0] - 1 + N) % N; for (let g = 0; g < N && off(l[(fold[1] + 1) % N]) < 0.6 && (fold[1] + 1) % N !== fold[0]; g++) fold[1] = (fold[1] + 1) % N; const a = l[fold[0]], z = l[fold[1]], gone = new Set<Pt>(); for (let i = (fold[0] + 1) % N; i !== fold[1]; i = (i + 1) % N) gone.add(l[i]); outer = { ...outer, pts: l.filter((q) => !gone.has(q)) }; fold = [outer.pts.indexOf(a), outer.pts.indexOf(z)]; } }
    const n = r.many.split(',').map((q) => parseInt(q, 10)).filter((q) => q > 0), name = r.name.trim(); return { name: !name || /^(pattern2d|\*?u?\d|block)[_ ]?\d*/i.test(name) ? `Piece ${i + 1}` : name[0].toUpperCase() + name.slice(1), subs: [outer, ...r.holes.map((h) => drawn(go(h), [], [], 0.4))], fold, twice: !fold && (n.length > 1 || (n[0] ?? 1) === 2), notches: r.notches, inner: r.inner };
  });
  return { pieces, unit, size, sizes };
}
