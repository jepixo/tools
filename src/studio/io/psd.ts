import { readPsd, type BezierPath, type Color, type EffectNoiseGradient, type EffectSolidGradient, type ExtraGradientInfo, type Layer, type UnitsValue } from 'ag-psd';
import { baseName } from '../../utils/format';
import { newNode, type ColourNode } from '../../tools/video/nodes';
import { addCanvas, ctx2d, newCanvas } from '../assets';
import { maskRect } from '../fx';
import { make, pathFrom, type Doc, type Gradient, type Node, type Page, type Sub, type TextNode } from '../model';
import { T } from '../strings';
import { fit } from '../text';
import { away, blendOf, cutTo, docOf, grows, heavy, hexOf, inkOf, leans, nearest, notes, pack, turn, turns, type M } from './kit';

/** Any colour of Photoshop. */
function inked(c: Color | undefined, a = 1): string {
  if (!c) return hexOf(0, 0, 0, a); if ('fr' in c) return hexOf(c.fr, c.fg, c.fb, a); if ('r' in c) return hexOf(c.r / 255, c.g / 255, c.b / 255, a); if ('c' in c) return inkOf(c.c / 255, c.m / 255, c.y / 255, c.k / 255, a);
  if ('h' in c) { const f = (n: number) => { const k = (n + c.h * 6) % 6; return c.b - c.b * c.s * Math.max(0, Math.min(k, 4 - k, 1)); }; return hexOf(f(5), f(3), f(1), a); }
  if ('l' in c) { const y = (c.l + 16) / 116, g = (t: number) => (t > 6 / 29 ? t ** 3 : 3 * (6 / 29) ** 2 * (t - 4 / 29)), X = 0.9505 * g(y + c.a / 500), Y = g(y), Z = 1.089 * g(y - c.b / 200), s = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055); return hexOf(s(3.2406 * X - 1.5372 * Y - 0.4986 * Z), s(-0.9689 * X + 1.8758 * Y + 0.0415 * Z), s(0.0557 * X - 0.204 * Y + 1.057 * Z), a); }
  const k = 1 - c.k / 255; return hexOf(k, k, k, a);
}
const px = (v: UnitsValue | undefined, dpi = 72) => (v ? v.value * ({ Points: dpi / 72, Inches: dpi, Picas: dpi / 6, Millimeters: dpi / 25.4, Centimeters: dpi / 2.54 } as Record<string, number>)[v.units] || v.value : 0);
const live = <X extends { enabled?: boolean }>(l: X[] | X | undefined): X | undefined => (Array.isArray(l) ? l : l ? [l] : []).find((x) => x.enabled !== false);
function graded(g: (EffectSolidGradient | EffectNoiseGradient) & ExtraGradientInfo): Gradient | undefined {
  if (g.type !== 'solid' || !g.colorStops.length) return undefined; const os = [...(g.opacityStops ?? [])].sort((a, b) => a.location - b.location), at = (t: number) => { const i = os.findIndex((o) => o.location >= t); if (!os.length) return 1; if (i < 0) return os[os.length - 1].opacity; if (!i) return os[0].opacity; const a = os[i - 1], b = os[i]; return a.opacity + ((b.opacity - a.opacity) * (t - a.location)) / Math.max(1e-6, b.location - a.location); };
  const l = g.colorStops.map((s) => ({ at: g.reverse ? 1 - s.location : s.location, color: inked(s.color, at(s.location)) })).sort((a, b) => a.at - b.at); return { kind: g.style === 'radial' || g.style === 'diamond' ? 'radial' : 'linear', angle: -(g.angle ?? 90), stops: l };
}
const subsOf = (paths: BezierPath[]): Sub[] => paths.filter((p) => p.knots.length > 1).map((p) => ({ closed: !p.open, pts: p.knots.map(({ points: [ix, iy, x, y, ox, oy] }) => ({ x, y, ...(Math.hypot(ix - x, iy - y) > 0.01 ? { ix, iy } : {}), ...(Math.hypot(ox - x, oy - y) > 0.01 ? { ox, oy } : {}) })) }));
const holed = (paths: BezierPath[]) => paths.some((p) => p.fillRule === 'even-odd' || p.operation === 'subtract' || p.operation === 'exclude');

/** An adjustment of Photoshop as dials and curves. */
function dials(l: Layer): Partial<ColourNode> | null {
  const a = l.adjustment!, all = (f: (v: number) => number, n = 16): [number, number][] => Array.from({ length: n + 1 }, (_, i) => [i / n, Math.min(1, Math.max(0, f(i / n)))]), v: Record<string, number> = {}; const same = (p: [number, number][]) => ({ r: p, g: p, b: p }) as ColourNode['curves'];
  switch (a.type) {
    case 'brightness/contrast': return { v: { 'offset.y': (a.brightness ?? 0) / 400, con: 1 + (a.contrast ?? 0) / 150 } };
    case 'exposure': return { v: { 'gain.y': 2 ** ((a.exposure ?? 0) / 2.2), 'offset.y': a.offset ?? 0, 'gamma.y': Math.log2(a.gamma || 1) } };
    case 'vibrance': return { v: { boost: (a.vibrance ?? 0) / 100, sat: 1 + (a.saturation ?? 0) / 100 } };
    case 'hue/saturation': { const m = a.master; if (!m) return { v }; if ([a.reds, a.yellows, a.greens, a.cyans, a.blues, a.magentas].some((c) => c && (c.hue || c.saturation || c.lightness))) notes.add('Hue changes of single colours are left out.'); if (m.hue) v.hue = m.hue; if (m.saturation) v.sat = 1 + m.saturation / 100; if (m.lightness > 0) v['lift.y'] = m.lightness / 100; if (m.lightness < 0) v['gain.y'] = 1 + m.lightness / 100; return { v }; }
    case 'levels': { const f = (c: { shadowInput: number; highlightInput: number; shadowOutput: number; highlightOutput: number; midtoneInput: number } | undefined) => c && all((x) => (c.shadowOutput + Math.min(1, Math.max(0, (x * 255 - c.shadowInput) / Math.max(1, c.highlightInput - c.shadowInput))) ** (1 / (c.midtoneInput || 1)) * (c.highlightOutput - c.shadowOutput)) / 255); const [y, r, g, b] = [0, 1, 2, 3].map((i) => f(a.channels?.[i])); return { v, curves: { ...(y ? { y } : {}), ...(r ? { r } : {}), ...(g ? { g } : {}), ...(b ? { b } : {}) } }; }
    case 'curves': { const f = (c?: { input: number; output: number }[]): [number, number][] | undefined => { if (!c || c.length < 2) return undefined; const p = c.map((k): [number, number] => [k.input / 255, k.output / 255]).sort((m, n) => m[0] - n[0]); if (p[0][0] > 0) p.unshift([0, p[0][1]]); if (p[p.length - 1][0] < 1) p.push([1, p[p.length - 1][1]]); return p; }; const [y, r, g, b] = [0, 1, 2, 3].map((i) => f(a.channels?.[i])); return { v, curves: { ...(y ? { y } : {}), ...(r ? { r } : {}), ...(g ? { g } : {}), ...(b ? { b } : {}) } }; }
    case 'invert': return { v, curves: same([[0, 1], [1, 0]]) };
    case 'black & white': return { v: { sat: 0 } };
    case 'threshold': { const t = (a.level ?? 128) / 255; return { v: { sat: 0 }, curves: same([[0, 0], [Math.max(0.001, t - 0.004), 0], [Math.min(0.999, t + 0.004), 1], [1, 1]]) }; }
    case 'posterize': { const n = Math.max(2, Math.min(12, a.levels ?? 4)), p: [number, number][] = []; for (let i = 0; i < n; i++) p.push([i ? i / n + 0.003 : 0, i / (n - 1)], [i === n - 1 ? 1 : (i + 1) / n - 0.003, i / (n - 1)]); return { v, curves: same(p) }; }
    case 'gradient map': { const s = [...(a.colorStops ?? [])].map((c) => ({ at: a.reverse ? 1 - c.location : c.location, c: inked(c.color) })).sort((m, n) => m.at - n.at); if (s.length < 2) return null; const f = (i: number) => { const p = s.map((x): [number, number] => [x.at, parseInt(x.c.slice(1 + i * 2, 3 + i * 2), 16) / 255]); if (p[0][0] > 0) p.unshift([0, p[0][1]]); if (p[p.length - 1][0] < 1) p.push([1, p[p.length - 1][1]]); return p; }; return { v: { sat: 0 }, curves: { r: f(0), g: f(1), b: f(2) } }; }
    case 'color balance': { const put = (d: string, c: { cyanRed: number; magentaGreen: number; yellowBlue: number } | undefined, k: number, rest = 0) => { if (c) ([['r', c.cyanRed], ['g', c.magentaGreen], ['b', c.yellowBlue]] as const).forEach(([ch, x]) => { if (x) v[`${d}.${ch}`] = rest + (x / 100) * k; }); }; put('lift', a.shadows, 0.12); put('gamma', a.midtones, 0.4); put('gain', a.highlights, 0.2); return { v }; }
    case 'photo filter': { const h = inked(a.color), d = (a.density ?? 25) / 100; (['r', 'g', 'b'] as const).forEach((c, i) => { v[`gain.${c}`] = (parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255 - 1) * d; }); return { v }; }
    case 'channel mixer': { const rows = a.monochrome ? [a.gray, a.gray, a.gray] : [a.red, a.green, a.blue]; rows.forEach((r, i) => { if (!r) return; const o = 'rgb'[i]; v[`mix.${o}r`] = r.red / 100; v[`mix.${o}g`] = r.green / 100; v[`mix.${o}b`] = r.blue / 100; if (r.constant) v[`offset.${o}`] = r.constant / 100; }); return { v }; }
    default: return null;
  }
}

function dressed(n: Node, l: Layer): Node {
  const e = l.effects; if (!e || e.disabled) return n; const o: Partial<Node> = {}, s: NonNullable<Node['styles']> = {}, off = (a = 120, d = 0) => ({ x: Math.round(-Math.cos((a * Math.PI) / 180) * d * 10) / 10, y: Math.round(Math.sin((a * Math.PI) / 180) * d * 10) / 10 });
  const d = live(e.dropShadow), i = live(e.innerShadow), g = live(e.outerGlow), b = live(e.bevel), f = live(e.solidFill), st = live(e.stroke), gr = live(e.gradientOverlay);
  if (d) o.shadow = { ...off(d.angle, px(d.distance)), blur: px(d.size), color: inked(d.color, d.opacity ?? 0.75) }; if (i) s.inner = { ...off(i.angle, px(i.distance)), blur: px(i.size), color: inked(i.color, i.opacity ?? 0.75) }; if (g) s.glow = { color: inked(g.color ?? { r: 255, g: 255, b: 190 }), size: px(g.size), strength: g.opacity ?? 0.75 };
  if (b) s.bevel = { size: px(b.size), amount: Math.min(1, (b.highlightOpacity ?? 0.75) * Math.min(1.5, b.strength ?? 1)), angle: b.angle ? 180 + -b.angle + 180 : 240 }; if (f) s.tint = { color: inked(f.color), amount: f.opacity ?? 1 }; if (st?.color) s.outline = { color: inked(st.color, st.opacity ?? 1), size: px(st.size) }; if (gr?.gradient) { const q = graded({ ...gr.gradient, angle: gr.angle, reverse: gr.reverse, style: gr.type } as EffectSolidGradient & ExtraGradientInfo); if (q) s.blendGrad = { grad: q, amount: gr.opacity ?? 1 }; }
  if (live(e.innerGlow) || live(e.satin) || live(e.patternOverlay)) notes.add('Inner glow, satin and pattern overlays are left out.'); return { ...n, ...o, ...(Object.keys(s).length ? { styles: s } : {}) } as Node;
}

function written(l: Layer, dpi: number): Node | null {
  const t = l.text!, tr = (t.transform ?? [1, 0, 0, 1, 0, 0]) as M; if (!t.text.trim() || t.orientation === 'vertical' || (t.warp && t.warp.style && t.warp.style !== 'none') || t.textPath) { if (t.text.trim()) notes.add('Bent or upright text comes in as a picture.'); return null; }
  const runs = [...(t.styleRuns ?? [])].sort((a, b) => b.length - a.length), st = { ...t.style, ...runs[0]?.style }, k = grows(tr), kinds = new Set(runs.map((r) => JSON.stringify([r.style.font?.name, r.style.fontSize, r.style.fillColor]))); if (kinds.size > 1) notes.add('Text with several looks in one box takes its main look.');
  const name = st.font?.name ?? 'Helvetica', size = (st.fontSize ?? 12) * k * (st.verticalScale ?? 1), deg = turns(tr), just = { ...t.paragraphStyle, ...t.paragraphStyleRuns?.[0]?.style }.justification ?? 'left', text = t.text.replace(/\r\n?|\u0003/g, '\n').replace(/\n$/, ''), box = t.shapeType === 'box' && t.boxBounds, line = st.autoLeading !== false || !st.leading ? 1.2 : (st.leading * k) / size;
  const look: Partial<TextNode> = { name: l.name || text.slice(0, 24), font: nearest(name), size, weight: st.fauxBold ? 700 : heavy(name), italic: leans(name) || !!st.fauxItalic, underline: st.underline, strike: st.strikethrough, letter: ((st.tracking ?? 0) / 1000) * size, line, fill: inked(st.fillColor), align: /center/.test(just) && !/justify/.test(just) ? 'center' : just === 'right' ? 'right' : /justify/.test(just) ? 'justify' : 'left', auto: !box };
  void dpi; const shown = st.fontCaps === 2 ? text.toUpperCase() : text; if (box) { const [x0, y0, x1, y1] = box; const n = make.text({ x: tr[4] + x0 * k, y: tr[5] + y0 * k, w: (x1 - x0) * k, h: (y1 - y0) * k }, shown, look); return turn({ ...n, y: n.y - ((line - 1) / 2) * size * 0.5 }, deg, tr[4], tr[5]); }
  const n = fit(make.text({ x: tr[4], y: 0, w: 4, h: size * line }, shown, look), shown), w = n.w; return turn({ ...n, x: tr[4] - (look.align === 'center' ? w / 2 : look.align === 'right' ? w : 0), y: tr[5] - ((line * size - size) / 2 + size * 0.9) }, deg, tr[4], tr[5]);
}

/** Photoshop files, with text, shapes, masks, effects and adjustments that can still be changed. */
export async function readPsdFile(file: File): Promise<Doc> {
  let p: ReturnType<typeof readPsd>; try { p = readPsd(await file.arrayBuffer(), { skipThumbnail: true }); } catch (e) { const m = e instanceof Error ? e.message : ''; throw new Error(/color mode|bit|depth/i.test(m) ? 'This Photoshop file uses a colour mode that cannot be read here. Save it as RGB with 8 bits, then open it again.' : m || T.unreadable); }
  const W = p.width, H = p.height, dpi = p.imageResources?.resolutionInfo?.horizontalResolution ?? 72, boards: Page[] = [];
  const masked = (n: Node, l: Layer): Node => {
    let o = n; const v = l.vectorMask; if (v && !l.vectorFill && v.paths.length) { const s = subsOf(v.paths); if (s.length) { o = cutTo(o, s, { evenodd: holed(v.paths) || undefined, invert: v.invert || undefined, feather: l.mask?.vectorMaskFeather || undefined }); if (v.disable && o.cut) o = { ...o, cut: { ...o.cut, off: true } }; } }
    const m = l.mask; if (!m?.canvas || m.fromVectorData || !m.canvas.width) return o; const r = maskRect(o), k = Math.min(1, 6000 / Math.max(r.w, r.h)), c = newCanvas(r.w * k, r.h * k), g = ctx2d(c), src = newCanvas(m.canvas.width, m.canvas.height), sg = ctx2d(src); sg.drawImage(m.canvas, 0, 0); const d = sg.getImageData(0, 0, src.width, src.height); for (let i = 0; i < d.data.length; i += 4) { d.data[i + 3] = d.data[i]; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; } sg.putImageData(d, 0, 0);
    const x = ((m.left ?? 0) - o.x - r.x) * k, y = ((m.top ?? 0) - o.y - r.y) * k; if (m.defaultColor) { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.clearRect(x, y, src.width * k, src.height * k); } g.drawImage(src, x, y, src.width * k, src.height * k);
    return { ...o, mask: { asset: addCanvas(c, 'Mask').id, off: m.disabled || undefined, density: m.userMaskDensity ?? undefined, feather: m.userMaskFeather || undefined } };
  };
  const conv = (l: Layer): Node | null => {
    const o = { name: l.name || 'Layer', opacity: l.opacity ?? 1, hidden: l.hidden || undefined, blend: blendOf(l.blendMode === 'pass through' ? 'normal' : l.blendMode), clip: l.clipping || undefined, locked: l.protected?.position && l.protected?.composite ? true : undefined } as Partial<Node>, full = { x: 0, y: 0, w: W, h: H }; let n: Node | null = null;
    if (l.children) { const k = l.children.map(conv).filter((x): x is Node => !!x); if (!k.length && !l.artboard) return null; if (l.artboard) { const r = l.artboard.rect, c = l.artboard; boards.push(make.page(r.right - r.left, r.bottom - r.top, l.name || T.page, { bg: c.backgroundType === 3 ? null : inked(c.color ?? { r: 255, g: 255, b: 255 }), margin: 0, at: { x: r.left, y: r.top }, nodes: away(k, -r.left, -r.top) })); return null; } n = pack(k, l.name || 'Group', o); return dressed(masked(n, l), l); }
    if (l.adjustment) { const d = dials(l); if (!d) { notes.add(`The adjustment “${l.name}” has no match here and is left out.`); return null; } return masked(make.adjust(full, { ...o, nodes: [{ ...newNode(), ...d, v: d.v ?? {} }] } as object), l); }
    const F = l.vectorFill, S = l.vectorStroke, fo = l.fillOpacity ?? 1;
    if (l.text) n = written(l, dpi); if (n) n = { ...n, ...o, opacity: (o.opacity ?? 1) * (l.effects ? 1 : fo) } as Node;
    if (!n && F && F.type !== 'pattern') {
      const look = { ...o, fill: S?.fillEnabled === false ? null : F.type === 'color' ? inked(F.color, fo) : null, grad: S?.fillEnabled === false || F.type === 'color' ? undefined : graded(F as EffectSolidGradient & ExtraGradientInfo), stroke: S?.strokeEnabled && S.content ? (S.content.type === 'color' ? inked(S.content.color, S.opacity ?? 1) : '#000000') : null, strokeW: S?.strokeEnabled ? px(S.lineWidth, dpi) : 0, dash: S?.lineDashSet?.length ? S.lineDashSet.map((x) => x.value * (x.units === 'None' ? px(S.lineWidth, dpi) : 1)) : undefined, edge: S?.strokeEnabled ? { side: S.lineAlignment === 'inside' ? 'in' : S.lineAlignment === 'outside' ? 'out' : 'mid', cap: S.lineCapType ?? 'butt', join: S.lineJoinType ?? 'miter' } : undefined };
      const ps = l.vectorMask?.paths, s = ps && subsOf(ps); if (ps?.some((x) => x.operation === 'intersect')) notes.add('Shapes made from overlaps may look different.'); n = s?.length ? pathFrom(s, { ...look, evenodd: holed(ps!) || undefined } as object) : make.rect(full, look as object);
    }
    if (!n) { if (!l.canvas || !l.canvas.width || !l.canvas.height) return null; n = make.image({ x: l.left ?? 0, y: l.top ?? 0, w: l.canvas.width, h: l.canvas.height }, addCanvas(l.canvas, l.name || 'Layer').id, { ...o, opacity: (o.opacity ?? 1) * (l.effects && fo < 0.02 ? 1 : fo) } as object); }
    return dressed(masked(n, l), l);
  };
  let nodes = (p.children ?? []).map(conv).filter((n): n is Node => !!n); if (!nodes.length && !boards.length && p.canvas) nodes = [make.image({ x: 0, y: 0, w: W, h: H }, addCanvas(p.canvas, T.background).id, { name: T.background })];
  const gs = p.imageResources?.gridAndGuidesInformation?.guides ?? [], guides = gs.length ? { x: gs.filter((g) => g.direction === 'vertical').map((g) => g.location), y: gs.filter((g) => g.direction === 'horizontal').map((g) => g.location) } : undefined;
  if (boards.length) return docOf(file.name, [{ name: baseName(file.name), pages: boards, loose: nodes }], { dpi }); return docOf(file.name, [{ name: baseName(file.name), pages: [make.page(W, H, T.canvasName, { bg: null, margin: 0, nodes, ...(guides ? { guides } : {}) })] }], { dpi });
}
