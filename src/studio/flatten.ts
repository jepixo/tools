import { addCanvas, assets, newCanvas } from './assets';
import { canPath, rebox, toPath } from './commands';
import { family } from './fonts';
import { make, spin, unionBox, walk, type GroupNode, type Node, type PathNode, type Pt, type Rect, type Sub, type TableNode, type TextNode } from './model';
import { bakeIn, mergeAll } from './ops';
import { edges, expand, trace } from './paths';
import { cellsOf } from './cells';
import { rasterNodes, rasterPage } from './render';
import { colName, show } from './sheet/formula';
import { curPage, edit, endGesture, fresh, get, mark, set, setNodes, setPage } from './store';
import { flow, setType } from './text';
import { toast } from '../ui';

/** How a picture is turned into shapes: in black alone, or in so many colours. */
export type Colours = 'bw' | 'few' | 'many';
export interface ToShapes { /** Every letter becomes a shape of its own. */ letters?: boolean; /** Pictures are redrawn too. */ pictures?: Colours; /** Outlines become shapes as well. */ lines?: boolean }
type P = [number, number];
const pause = () => new Promise<void>((ok) => setTimeout(ok));
const areaOfLoop = (l: { x: number; y: number }[]) => { let a = 0; for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; a += p.x * q.y - q.x * p.y; } return a / 2; };

/* ---------- letters ---------- */
interface Glyph { path: { commands: { command: string; args: number[] }[] }; codePoints: number[] }
interface Font { unitsPerEm: number; hasGlyphForCodePoint: (c: number) => boolean; layout: (t: string, features?: string[]) => { glyphs: Glyph[]; positions: { xAdvance: number; xOffset: number; yOffset: number }[] } }
const fonts = new Map<string, Promise<Font>>();
const fontFile = (url: string) => { let f = fonts.get(url); if (!f) { f = (async () => { const [kit, r] = await Promise.all([import('@pdf-lib/fontkit'), fetch(url)]); if (!r.ok) throw new Error('The font file is missing.'); return kit.default.create(new Uint8Array(await r.arrayBuffer())) as unknown as Font; })(); fonts.set(url, f); f.catch(() => fonts.delete(url)); } return f; };
const probe = document.createElement('canvas').getContext('2d')!;
/** The outline of one letter, with its foot at 0, 0. */
function glyph(g: Glyph, k: number, dx: number, dy: number, lean: number): Sub[] {
  const out: Sub[] = []; let s: Sub | null = null, cx = 0, cy = 0; const at = (x: number, y: number): P => [dx + x * k + y * k * lean, dy - y * k], add = (x: number, y: number, a?: P, b?: P) => { const [X, Y] = at(x, y), last = s!.pts[s!.pts.length - 1]; if (a) { last.ox = a[0]; last.oy = a[1]; } s!.pts.push({ x: X, y: Y, ...(b && { ix: b[0], iy: b[1] }) }); cx = x; cy = y; };
  const close = () => { if (!s) return; const a = s.pts[0], z = s.pts[s.pts.length - 1]; if (s.pts.length > 1 && Math.hypot(a.x - z.x, a.y - z.y) < k * 0.5) { if (z.ix !== undefined) { a.ix = z.ix; a.iy = z.iy; } s.pts.pop(); } if (s.pts.length > 1) out.push(s); s = null; };
  for (const { command: c, args: a } of g.path.commands) {
    if (c === 'moveTo') { close(); const [x, y] = at(a[0], a[1]); s = { closed: true, pts: [{ x, y }] }; cx = a[0]; cy = a[1]; } else if (!s) continue; else if (c === 'lineTo') add(a[0], a[1]);
    else if (c === 'quadraticCurveTo') add(a[2], a[3], at(cx + (2 / 3) * (a[0] - cx), cy + (2 / 3) * (a[1] - cy)), at(a[2] + (2 / 3) * (a[0] - a[2]), a[3] + (2 / 3) * (a[1] - a[3]))); else if (c === 'bezierCurveTo') add(a[4], a[5], at(a[0], a[1]), at(a[2], a[3])); else if (c === 'closePath') close();
  }
  close(); return out;
}
interface Letter { name: string; subs: Sub[] }
/** Straight from the font: exactly as drawn. Null if the font has no file or lacks a letter, or would come out differently. */
async function exact(n: TextNode, t: string): Promise<Letter[] | null> {
  const f = family(n.font), ws = Object.keys(f.ttf ?? {}).map(Number); if (!ws.length || n.along || (n.weight >= 600 && Math.max(...ws) < 600)) return null; if (n.marks?.length) return null; const w = ws.reduce((a, b) => (Math.abs(b - n.weight) < Math.abs(a - n.weight) ? b : a)); let font: Font; const own = n.italic && f.lean?.[w]; try { font = await fontFile(own || f.ttf![w]!); } catch (e) { console.warn(e); return null; }
  const l = flow(t, n, n.w, n.list), y0 = n.valign === 'middle' ? (n.h - l.h) / 2 : n.valign === 'bottom' ? n.h - l.h : 0, k = n.size / font.unitsPerEm, out: Letter[] = [], bars: { x: number; y: number; w: number }[] = [], thick = Math.max(0.6, n.size / 16); setType(probe, n);
  for (const line of l.lines) {
    for (const p of line.words ?? [{ text: line.text, x: line.x }]) {
      if (!p.text) continue; if ([...p.text].some((c) => !font.hasGlyphForCodePoint(c.codePointAt(0)!))) return null; const run = font.layout(p.text); let x = p.x, wide = 0; const from = out.length;
      run.glyphs.forEach((g, i) => { const o = run.positions[i], subs = glyph(g, k, x + o.xOffset * k, y0 + line.y - o.yOffset * k, n.italic && !own ? 0.25 : 0), step = o.xAdvance * k + n.letter + (g.codePoints.includes(32) ? n.word : 0); if (subs.length) out.push({ name: String.fromCodePoint(...g.codePoints), subs }); x += step; wide += step; });
      if (Math.abs(wide - probe.measureText(p.text).width) > Math.max(0.6, n.size * 0.02 * Math.sqrt(p.text.length))) { out.length = from; return null; }
    }
    if (line.w && n.underline) bars.push({ x: line.x, y: y0 + line.y + n.size * 0.12, w: line.w }); if (line.w && n.strike) bars.push({ x: line.x, y: y0 + line.y - n.size * 0.27, w: line.w });
  }
  // A line through the letters turns the same way as they do, or it would cut holes where the two cross.
  const all = out.flatMap((o) => o.subs), big = all.reduce((m, s) => { const a = areaOfLoop(s.pts); return Math.abs(a) > Math.abs(m) ? a : m; }, 0);
  for (const b of bars) { const pts: Pt[] = [{ x: b.x, y: b.y }, { x: b.x + b.w, y: b.y }, { x: b.x + b.w, y: b.y + thick }, { x: b.x, y: b.y + thick }]; out.push({ name: 'Line', subs: [{ closed: true, pts: big < 0 ? pts.reverse() : pts }] }); } return out;
}
const plain = (n: Node): Node => ({ ...n, rot: 0, opacity: 1, blend: 'normal', shadow: undefined, adjust: undefined, nodes: undefined, comp: undefined, nums: undefined, drives: undefined, mask: undefined, cut: undefined, fade: undefined, clip: undefined, styles: undefined, hidden: undefined, keys: undefined, fns: undefined, rest: undefined, span: undefined }) as Node;
/** Where an edge runs in a canvas, as curves in units of the page. */
const around = (a: (x: number, y: number) => number, w: number, h: number, k: number, ox: number, oy: number, tol: number, least = 5) => edges(a, w, h).filter((l) => l.length > 5 && Math.abs(areaOfLoop(l.map(([x, y]) => ({ x, y })))) > least).map((l) => trace(l.map(([x, y]): P => [(x - 0.5) / k + ox, (y - 0.5) / k + oy]), true, tol / k, 60));
/** Drawn large, and its edge followed: for every font and script there is. */
function followed(n: TextNode): Letter[] {
  const p = { ...plain(n), fill: '#000000', grad: undefined, stroke: null } as Node, pad = n.size * 0.6 + (n.along?.lift ?? 0), k = Math.min(Math.max(1, 220 / n.size), 7000 / (Math.max(n.w, n.h) + pad * 2)), r = rasterNodes([p], get().doc.fields, k, pad), w = r.canvas.width, h = r.canvas.height, d = r.canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, w, h).data;
  const subs = around((x, y) => d[(y * w + x) * 4 + 3], w, h, w / r.w, r.x - n.x, r.y - n.y, 0.7), box = subs.map((s) => { const xs = s.pts.map((q) => q.x), ys = s.pts.map((q) => q.y); return { s, a: Math.min(...xs), b: Math.max(...xs), c: Math.min(...ys), d: Math.max(...ys) }; }).sort((x, y) => (y.b - y.a) * (y.d - y.c) - (x.b - x.a) * (x.d - x.c)), sets: (typeof box)[] = [];
  // Holes and dots go with the letter they lie in or over.
  for (const b of box) { const home = sets.find(([m]) => { const over = Math.min(m.b, b.b) - Math.max(m.a, b.a), inside = b.a >= m.a && b.b <= m.b && b.c >= m.c && b.d <= m.d; return inside || (!n.along && over > (b.b - b.a) * 0.6 && Math.abs((b.c + b.d - m.c - m.d) / 2) < n.size * 0.75); }); if (home) home.push(b); else sets.push([b]); }
  return sets.sort((x, y) => (Math.abs(x[0].c - y[0].c) > n.size * 0.7 ? x[0].c - y[0].c : x[0].a - y[0].a)).map((l, i) => ({ name: `Letter ${i + 1}`, subs: l.map((q) => q.s) }));
}
/** What a layer keeps when it becomes something else. */
const looks = (n: Node): Partial<PathNode> => { const { name, x, y, w, h, rot, opacity, blend, hidden, locked, clip, shadow, adjust, styles, mask, cut, fade, nodes, comp, nums, drives, keys, fns, rest, span, fill, grad, stroke, strokeW, dash, edge, ink } = n; return { name, x, y, w, h, rot, opacity, blend, hidden, locked, clip, shadow, adjust, styles, mask, cut, fade, nodes, comp, nums, drives, keys, fns, rest, span, fill, grad, stroke, strokeW, dash, edge, ink }; };
const tied = (n: Node) => !!(n.mask || n.cut || n.nodes?.length || n.comp?.length || n.fade || n.keys || n.fns || n.shadow || n.styles);
async function letters(n: TextNode, o: ToShapes): Promise<Node[]> {
  const t = show(n.text, get().doc.fields); if (!t.trim()) return [n]; if (/\p{Extended_Pictographic}/u.test(t) && !/^[\d\s#*©®™]*$/u.test(t)) return coloured(n, 'many');
  const l = (await exact(n, t)), list = l ?? followed(n); if (!list.length) return [n];
  // What hangs on the box of the text, like a mask or a flow of colours, needs that box to stay as it is.
  const stay = tied(n) || !!n.grad, style = { ...looks(n), ...(n.stroke && { edge: { ...n.edge, join: 'round' as const } }), ...(!l && { evenodd: true }) }, one = (subs: Sub[], more: Partial<PathNode>) => { const p = make.path({ x: n.x, y: n.y, w: n.w, h: n.h }, subs, { ...style, ...more }); return stay ? p : rebox(p, subs); };
  if (!o.letters || list.length < 2 || n.mask || n.cut || n.nodes?.length || n.comp?.length || n.keys || n.fns) return [{ ...one(list.flatMap((q) => q.subs), {}), id: n.id }];
  const kids = list.map((q) => one(q.subs, { name: q.name, opacity: 1, blend: 'normal', hidden: undefined, locked: undefined, clip: undefined, shadow: undefined, styles: undefined, adjust: undefined, fade: undefined, span: undefined })), { opacity, blend, hidden, locked, clip, shadow, styles, adjust, fade, span } = n; return [{ ...make.group(kids, n.name), id: n.id, opacity, blend, hidden, locked, clip, shadow, styles, adjust, fade, span }];
}

/* ---------- pictures ---------- */
/** Finds the colours a picture is best told in. */
function palette(d: Uint8ClampedArray, n: number): number[][] {
  const seen: number[][] = [], step = Math.max(4, Math.floor(d.length / 4 / 12000) * 4); for (let i = 0; i < d.length; i += step) if (d[i + 3] > 127) seen.push([d[i], d[i + 1], d[i + 2]]); if (!seen.length) return [];
  const far = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 * 0.3 + (a[1] - b[1]) ** 2 * 0.59 + (a[2] - b[2]) ** 2 * 0.2; const c = [seen[seen.length >> 1]], gap = seen.map((s) => far(s, c[0]));
  while (c.length < n) { let top = 0; gap.forEach((g, i) => { if (g > gap[top]) top = i; }); if (gap[top] < 60) break; c.push(seen[top]); seen.forEach((s, i) => { gap[i] = Math.min(gap[i], far(s, seen[top])); }); }
  for (let turn = 0; turn < 8; turn++) { const sum = c.map(() => [0, 0, 0, 0]); for (const s of seen) { let b = 0, m = Infinity; for (let i = 0; i < c.length; i++) { const q = far(s, c[i]); if (q < m) { m = q; b = i; } } const u = sum[b]; u[0] += s[0]; u[1] += s[1]; u[2] += s[2]; u[3]++; } sum.forEach((u, i) => { if (u[3]) c[i] = [u[0] / u[3], u[1] / u[3], u[2] / u[3]]; }); } return c;
}
const hex = (c: number[]) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
/** Redraws what a layer looks like in flat colours. */
async function coloured(n: Node, how: Colours): Promise<Node[]> {
  if (n.type === 'image' && !assets.get(n.asset)?.canvas) return [n]; const own = n.type === 'image' ? assets.get(n.asset) : undefined, pic = { ...n, rot: 0, opacity: 1, blend: 'normal', shadow: undefined, clip: undefined, fade: undefined, hidden: undefined } as Node, k = Math.min((how === 'few' ? 900 : 1300) / Math.max(n.w, n.h), own?.w ? Math.max(1, own.w / n.w) : 8), r = rasterNodes([pic], get().doc.fields, k, 0);
  // A frame of nothing all round, so that every shape is closed.
  const w = r.canvas.width + 4, h = r.canvas.height + 4, c = newCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true })!; if (how !== 'bw') g.filter = 'blur(0.7px)'; g.drawImage(r.canvas, 2, 2); if (how !== 'bw') { g.filter = 'none'; g.drawImage(r.canvas, 2, 2, r.canvas.width, r.canvas.height); } const d = g.getImageData(0, 0, w, h).data, N = w * h, kk = r.canvas.width / r.w, ox = r.x - n.x - 2 / kk, oy = r.y - n.y - 2 / kk, base = { x: n.x, y: n.y, w: n.w, h: n.h, rot: n.rot, stroke: null, strokeW: 1 };
  const solid = (() => { for (let y = 2; y < h - 2; y += 3) for (let x = 2; x < w - 2; x += 3) if (d[(y * w + x) * 4 + 3] < 128) return false; return true; })(); const shape = (subs: Sub[], fill: string, name: string) => { const p = make.path({ x: n.x, y: n.y, w: n.w, h: n.h }, subs, { ...base, fill, name, evenodd: true }); return rebox(p, subs); };
  if (how === 'bw') { let lo = 255, hi = 0; for (let i = 0; i < N; i++) if (d[i * 4 + 3] > 127) { const v = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11; lo = Math.min(lo, v); hi = Math.max(hi, v); } const mid = hi - lo < 24 ? 256 : (lo + hi) / 2, dark = (x: number, y: number) => { const i = (y * w + x) * 4, v = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; return Math.max(0, Math.min(255, 127.5 + (mid - v))) * (d[i + 3] / 255); }; const subs = around(dark, w, h, kk, ox, oy, 0.8); if (!subs.length) return [n]; const { opacity, blend, hidden, locked, clip } = n; return [{ ...shape(subs, '#000000', n.name), id: n.id, opacity, blend, hidden, locked, clip }]; }
  const C = palette(d, how === 'few' ? 6 : 18); if (!C.length) return [n]; const at = new Uint8Array(N).fill(255), many = C.map(() => 0), known = new Map<number, number>();
  for (let i = 0; i < N; i++) { const q = i * 4; if (d[q + 3] < 128) continue; const id = ((d[q] >> 2) << 12) | ((d[q + 1] >> 2) << 6) | (d[q + 2] >> 2); let b = known.get(id); if (b === undefined) { let m = Infinity; b = 0; for (let j = 0; j < C.length; j++) { const e = (d[q] - C[j][0]) ** 2 * 0.3 + (d[q + 1] - C[j][1]) ** 2 * 0.59 + (d[q + 2] - C[j][2]) ** 2 * 0.2; if (e < m) { m = e; b = j; } } known.set(id, b); } at[i] = b; many[b]++; }
  // The most common colour lies at the bottom, and each reaches under those above it, so no gap can show.
  const row = C.map((_, i) => i).filter((i) => many[i]).sort((a, b) => many[b] - many[a]), rank = new Uint8Array(256); row.forEach((q, i) => { rank[q] = i; }); const kids: Node[] = [], soft = new Uint8ClampedArray(N);
  for (let i = 0; i < row.length; i++) {
    const on = (j: number) => (at[j] !== 255 && rank[at[j]] >= i ? 1 : 0); if (!i && solid && n.type === 'image' && !n.radius) { kids.push(shape([{ closed: true, pts: [{ x: 0, y: 0 }, { x: n.w, y: 0 }, { x: n.w, y: n.h }, { x: 0, y: n.h }] }], hex(C[row[0]]), 'Ground')); continue; }
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const j = y * w + x; soft[j] = ((on(j) * 4 + (on(j - 1) + on(j + 1) + on(j - w) + on(j + w)) * 2 + on(j - w - 1) + on(j - w + 1) + on(j + w - 1) + on(j + w + 1)) * 255) / 16; }
    const subs = around((x, y) => soft[y * w + x], w, h, kk, ox, oy, 0.8, how === 'few' ? 14 : 7); if (subs.length) kids.push(shape(subs, hex(C[row[i]]), `Colour ${kids.length + 1}`)); await pause();
  }
  if (!kids.length) return [n]; const { opacity, blend, hidden, locked, clip, shadow, fade } = n; return [{ ...make.group(kids, n.name), open: false, id: n.id, opacity, blend, hidden, locked, clip, shadow, fade }];
}

/* ---------- tables and the rest ---------- */
/** Puts something that lies in the box of a layer on the page, turned with it. */
const placed = (n: Node, r: Rect): Rect & { rot: number } => { const [x, y] = spin(n.x + r.x + r.w / 2, n.y + r.y + r.h / 2, n.x + n.w / 2, n.y + n.h / 2, n.rot); return { x: x - r.w / 2, y: y - r.h / 2, w: r.w, h: r.h, rot: n.rot }; };
async function grid(n: TableNode, o: ToShapes): Promise<Node[]> {
  const kids: Node[] = [], fields = get().doc.fields, box = (r: Rect, fill: string, name: string) => { const p = placed(n, r); kids.push(toPath({ ...make.rect(p, { fill, stroke: null, name }), rot: p.rot })); }; if (n.fill) box({ x: 0, y: 0, w: n.w, h: n.h }, n.fill, 'Ground');
  for (const q of cellsOf(n, fields)) { const { s, t } = q; if (s.bg) box(q.box, s.bg, 'Cell'); if (q.bar) box(q.bar, q.bar.color, 'Bar'); if (!t) continue; const p = placed(n, { x: q.x, y: q.y, w: Math.max(1, q.box.w - n.pad * 2), h: Math.max(1, q.lines.length * s.size * s.line) }), { font, size, weight, italic, underline, strike, align, line, letter, word } = s; kids.push(...(await letters({ ...make.text(p, t, { font, size, weight, italic, underline, strike, align, line, letter, word, fill: s.color, auto: false, name: t.slice(0, 30) }), rot: p.rot }, o))); }
  if (n.stroke && n.strokeW) { const subs: Sub[] = []; let x = 0, y = 0; for (const w of [0, ...n.cols]) { x += w; subs.push({ closed: false, pts: [{ x, y: 0 }, { x, y: n.h }] }); } for (const h of [0, ...n.rows]) { y += h; subs.push({ closed: false, pts: [{ x: 0, y }, { x: n.w, y }] }); } kids.push(make.path({ x: n.x, y: n.y, w: n.w, h: n.h }, subs, { rot: n.rot, stroke: n.stroke, strokeW: n.strokeW, fill: null, name: 'Lines' })); }
  if (!kids.length) return [n]; const { opacity, blend, hidden, locked, clip, shadow, styles, fade } = n; return [{ ...make.group(kids, n.name), id: n.id, open: false, opacity, blend, hidden, locked, clip, shadow, styles, fade }];
}
/** One layer as shapes, without a word about it. The small tools ask for it directly. */
export async function shaped(n: Node, o: ToShapes): Promise<Node[]> {
  if (n.locked) return [n]; if (n.type === 'group') { const kids: Node[] = []; for (const k of n.kids) kids.push(...(await shaped(k, o))); return kids.some((k, i) => k !== n.kids[i]) ? [{ ...n, kids, ...unionBox(kids) } as GroupNode] : [n]; }
  if (n.type === 'text') return letters(n, o); if (n.type === 'table') return grid(n, o); if (n.type === 'redact') return [{ ...toPath({ ...make.rect({ x: n.x, y: n.y, w: n.w, h: n.h }, { fill: '#000000', stroke: null, name: n.name }), rot: n.rot }), id: n.id }]; if (n.type === 'image') return o.pictures ? coloured(n, o.pictures) : [n]; return canPath(n) ? [toPath(n)] : [n];
}
/** The layers meant, without those that lie in a group that is meant too. */
const meant = (ids: string[]) => { const S = new Set(ids), l: Node[] = []; walk(curPage().nodes, (n, up) => { if (S.has(n.id) && !(up && S.has(up.id))) l.push(n); }); return l; };
let busy = false;
/** Turns layers into shapes whose points can be moved. */
export async function toShapes(ids = get().sel, o: ToShapes = {}) {
  if (busy) return; const page = get().page, l = meant(ids).filter((n) => n.type !== 'adjust' && n.type !== 'field'); if (!l.length) { toast('Select what should become shapes.'); return; } busy = true; const slow = window.setTimeout(() => toast('Turning it into shapes…'), 500);
  try {
    const to = new Map<string, { was: Node; now: Node[] }>(); for (const n of l) { const now = await shaped(n, o); if (now.length !== 1 || now[0] !== n) to.set(n.id, { was: n, now }); } clearTimeout(slow);
    const join = mark(); if (to.size) { const key = `g:shapes${performance.now()}`; const go = (q: Node[]): Node[] => { let hit = false; const r = q.flatMap((n) => { const t = to.get(n.id); if (t && t.was === n) { hit = true; return t.now; } if (n.type !== 'group') return [n]; const kids = go(n.kids); if (kids === n.kids) return [n]; hit = true; return [{ ...n, kids, ...unionBox(kids) }]; }); return hit ? r : q; }; edit((d) => setNodes(d, page, go), key, { sel: get().page === page ? l.map((n) => n.id) : get().sel, editing: null, cell: null, mask: null }); endGesture(); }
    if (o.lines && l.some((n) => canPath(n) && n.stroke && n.strokeW)) { await expand(); join(); } else if (!to.size) toast(l.every((n) => n.locked) ? 'Unlock it first.' : l.some((n) => n.type === 'image') ? 'Choose how many colours the picture should be drawn in.' : 'These are shapes already.'); else toast(to.size > 1 ? `${to.size} layers are shapes now` : 'It is made of shapes now', 'ok');
  } catch (e) { clearTimeout(slow); console.error(e); toast('That could not be turned into shapes', 'bad'); } finally { busy = false; }
}
/** Turns layers into pictures, each on its own. */
export function toPixels(ids = get().sel) { const l = meant(ids).filter((n) => n.type !== 'adjust' && !n.locked), key = `g:bake${performance.now()}`; if (!l.length) return; l.forEach((n) => bakeIn(n.id, key)); endGesture(); toast(l.length > 1 ? `${l.length} layers are pictures now` : 'It is a picture now', 'ok'); }

/* ---------- whole pages ---------- */
/** Joins everything on a page, its colour included, into one picture. */
export async function flattenPage(id = get().page) {
  const p = get().doc.pages.find((q) => q.id === id); if (!p) return; if (p.loose) { set({ page: id }); mergeAll(); return; }
  try { const c = await rasterPage(p, get().doc.fields, Math.min(4, 6000 / Math.max(p.w, p.h), Math.max(2, ...p.nodes.map((n) => (n.type === 'image' ? (assets.get(n.asset)?.w ?? 0) / Math.max(1, n.w) : 0))))), a = addCanvas(c, p.name); fresh.add(a.id); const n = make.image({ x: 0, y: 0, w: p.w, h: p.h }, a.id, { name: p.name }); edit((d) => setPage(d, id, (q) => ({ ...q, src: undefined, nodes: [n] })), '', { page: id, sel: [n.id], mask: null, area: null }); fresh.delete(a.id); toast('The page is one picture now', 'ok'); } catch (e) { console.error(e); toast('The page could not be flattened', 'bad'); }
}
/** Every layer of a page, as far as it can be changed. */
export const onPage = (what: 'pixels' | 'text' | 'shapes', id = get().page, o: ToShapes = {}) => { if (get().page !== id) set({ page: id, sel: [], mask: null }); const l: string[] = []; if (what === 'text') walk(curPage().nodes, (n) => { if (n.type === 'text' || n.type === 'table') l.push(n.id); }); else l.push(...curPage().nodes.filter((n) => !n.hidden).map((n) => n.id)); if (!l.length) { toast(what === 'text' ? 'There is no text on this page.' : 'There is nothing on this page.'); return; } if (what === 'pixels') toPixels(l); else void toShapes(l, o); };
