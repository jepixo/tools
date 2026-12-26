import { T } from '../strings';
import { assets } from '../assets';
import { cssFont } from '../fonts';
import { filterCss } from '../render';
import { onPage } from '../../tools/media/links';
import { cellsOf, edgesOf, gridOf } from '../cells';
import { make, outline, pathFrom, rad, shift, toD, type Blend, type Field, type Node, type Page, type Pt, type Sub } from '../model';
import { colName, show } from '../sheet/formula';
import { behind, flow, type Line, type Piece } from '../text';
import { lineOf } from '../line';
import { painted } from '../strokes';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const f = (v: number) => +v.toFixed(3);
/* ---------- write ---------- */
export const pageSvg = (p: Page, fields: Field[], source?: string): string => onPage(p.id, () => written(p, fields, source));
function written(p: Page, fields: Field[], source?: string): string {
  const defs: string[] = [];
  const lines = (ls: Line[], s: Parameters<typeof cssFont>[0] & { letter: number; underline: boolean; strike: boolean }, x: number, y: number, fill: string) => {
    const deco = [s.underline && 'underline', s.strike && 'line-through'].filter(Boolean).join(' ');
    return `<g style="font:${esc(cssFont(s))};letter-spacing:${s.letter}px${deco ? `;text-decoration:${deco}` : ''}" fill="${fill}" xml:space="preserve">${ls.flatMap((l) => (l.words ?? [{ text: l.text, x: l.x }]).map((w: Piece) => { const q = w.s, by = y + l.y - (q?.up ?? 0), dec = q && [q.underline && 'underline', q.strike && 'line-through'].filter(Boolean).join(' '); return `${q?.back ? `<rect x="${f(x + w.x)}" y="${f(by - q.size * 0.92)}" width="${f(w.w ?? 0)}" height="${f(q.size * 1.2)}" fill="${q.back}"/>` : ''}<text x="${f(x + w.x)}" y="${f(by)}"${q ? ` style="font:${esc(cssFont(q))}${dec ? `;text-decoration:${dec}` : ''}"${q.fill ? ` fill="${q.fill}"` : ''}` : ''}>${esc(w.text)}</text>`; })).join('')}</g>`;
  };
  /** The outline: as attributes of the shape itself, as shapes to fill, and all of it as something that stands alone. */
  /** A line with a brush goes in as the picture the brush leaves. */
  const brush = (n: Node) => { const p = n.ink && n.stroke && n.strokeW ? painted(n, 2) : null; return p?.c?.width ? `<image href="${p.c.toDataURL('image/png')}" preserveAspectRatio="none" x="${f(p.box.x)}" y="${f(p.box.y)}" width="${f(p.box.w)}" height="${f(p.box.h)}"/>` : ''; };
  const penOf = (n: Node): { attr: string; fill: string; all: string } => {
    const l = lineOf(n); if (!l) return { attr: '', fill: '', all: '' }; const d = toD(outline(n)); const attr = l.width ? ` stroke="${n.stroke}" stroke-width="${f(l.width)}" stroke-linecap="${l.cap}" stroke-linejoin="${l.join}"${l.join === 'miter' ? ' stroke-miterlimit="10"' : ''}${l.dash ? ` stroke-dasharray="${l.dash.map(f).join(' ')}"${l.shift ? ` stroke-dashoffset="${f(l.shift)}"` : ''}` : ''}` : '';
    const fill = l.fill ? `<path d="${toD(l.fill)}" fill="${n.stroke}"/>` : ''; let all = `${attr ? `<path d="${d}" fill="none"${attr}/>` : ''}${fill}`;
    if (l.keep) { const id = `c${defs.length}`, m = f(n.strokeW * 12 + 10); defs.push(`<clipPath id="${id}"><path d="${l.keep === 'out' ? `M-${m} -${m}H${f(n.w + m)}V${f(n.h + m)}H-${m}Z` : ''}${d}"${l.keep === 'out' || (n.type === 'path' && n.evenodd) ? ' clip-rule="evenodd"' : ''}/></clipPath>`); all = `<g clip-path="url(#${id})">${all}</g>`; } return { attr, fill, all };
  };
  const draw = (n: Node): string => {
    if (n.hidden) return '';
    const st: string[] = []; if (n.blend !== 'normal') st.push(`mix-blend-mode:${n.blend}`); const flt = filterCss(n.adjust); const sh = n.shadow ? `drop-shadow(${n.shadow.x}px ${n.shadow.y}px ${n.shadow.blur / 2}px ${n.shadow.color})` : ''; if (flt !== 'none' || sh) st.push(`filter:${[flt !== 'none' && flt, sh].filter(Boolean).join(' ')}`);
    const at = `${n.opacity < 1 ? ` opacity="${f(n.opacity)}"` : ''}${st.length ? ` style="${st.join(';')}"` : ''}`;
    if (n.type === 'group') return `<g${at}>${n.kids.map(draw).join('')}</g>`;
    const tr = `translate(${f(n.x)} ${f(n.y)})${n.rot ? ` rotate(${f(n.rot)} ${f(n.w / 2)} ${f(n.h / 2)})` : ''}`; let fill = n.fill ?? 'none';
    if (n.grad) {
      const id = `g${defs.length}`, a = rad(n.grad.angle), L = (Math.abs(Math.cos(a)) * n.w + Math.abs(Math.sin(a)) * n.h) / 2, cx = n.w / 2, cy = n.h / 2; const stops = n.grad.stops.map((s) => `<stop offset="${f(s.at)}" stop-color="${s.color}"/>`).join('');
      defs.push(n.grad.kind === 'radial' ? `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f(cx)}" cy="${f(cy)}" r="${f(Math.hypot(n.w, n.h) / 2)}">${stops}</radialGradient>` : `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(cx - Math.cos(a) * L)}" y1="${f(cy - Math.sin(a) * L)}" x2="${f(cx + Math.cos(a) * L)}" y2="${f(cy + Math.sin(a) * L)}">${stops}</linearGradient>`); fill = `url(#${id})`;
    }
    const line = n.stroke && n.strokeW ? ` stroke="${n.stroke}" stroke-width="${n.strokeW}"${n.dash?.length ? ` stroke-dasharray="${n.dash.join(' ')}"` : ''}` : ''; let inner = '';
    if (n.type === 'text') { const fl = flow(show(n.text, fields), n, n.w, n.list); inner = lines(fl.lines, n, 0, n.valign === 'middle' ? (n.h - fl.h) / 2 : n.valign === 'bottom' ? n.h - fl.h : 0, fill); inner = behind(n).map((b) => `<rect x="${f(b.x)}" y="${f(b.y)}" width="${f(b.w)}" height="${f(b.h)}" fill="${b.fill}"/>`).join('') + inner; }
    else if (n.type === 'image') {
      const c = assets.get(n.asset)?.canvas; if (!c) return ''; const k = n.crop ?? { x: 0, y: 0, w: 1, h: 1 }; const id = `c${defs.length}`; defs.push(`<clipPath id="${id}"><path d="${toD(outline(n))}"/></clipPath>`);
      const fl = n.flipX || n.flipY ? ` transform="translate(${n.flipX ? f(n.w) : 0} ${n.flipY ? f(n.h) : 0}) scale(${n.flipX ? -1 : 1} ${n.flipY ? -1 : 1})"` : '';
      inner = `<g clip-path="url(#${id})"><g${fl}><image href="${c.toDataURL('image/png')}" preserveAspectRatio="none" x="${f((-k.x * n.w) / k.w)}" y="${f((-k.y * n.h) / k.h)}" width="${f(n.w / k.w)}" height="${f(n.h / k.h)}"/></g></g>${penOf(n).all}`;
    } else if (n.type === 'table') {
      inner = `<rect width="${f(n.w)}" height="${f(n.h)}" fill="${fill}"/>`;
      const grid = () => (line ? `<path d="${[...gridOf(n)].map(([a, b, x, y]) => `M${f(a)} ${f(b)}L${f(x)} ${f(y)}`).join('')}" fill="none"${line}/>` : ''), all = [...cellsOf(n, fields)]; if (n.sheet) inner += grid();
      for (const p of all) if (p.s.bg) inner += `<rect x="${f(p.box.x)}" y="${f(p.box.y)}" width="${f(p.box.w)}" height="${f(p.box.h)}" fill="${p.s.bg}"/>`; for (const p of all) if (p.bar) inner += `<rect x="${f(p.bar.x)}" y="${f(p.bar.y)}" width="${f(p.bar.w)}" height="${f(p.bar.h)}" fill="${p.bar.color}"/>`; for (const p of all) if (p.t) inner += lines(p.lines, p.s, p.x, p.y, p.s.color);
      if (!n.sheet) inner += grid(); for (const p of all) for (const e of edgesOf(p)) inner += `<path d="M${f(e.l[0])} ${f(e.l[1])}L${f(e.l[2])} ${f(e.l[3])}" fill="none" stroke="${e.color}" stroke-width="${e.w}"${e.dash ? ` stroke-dasharray="${e.dash.join(' ')}"` : ''}/>`;
    } else if (n.type === 'field') { inner = `<rect width="${f(n.w)}" height="${f(n.h)}" fill="${n.origin ? 'none' : fill}"${n.origin ? '' : line}/>`; if (n.value && n.kind !== 'check' && n.kind !== 'radio') inner += `<text x="2" y="${f(n.h / 2 + n.size * 0.35)}" font-family="Helvetica, Arial" font-size="${n.size}">${esc(n.value)}</text>`; else if (n.value) inner += `<path d="M${f(n.w * 0.22)} ${f(n.h * 0.52)}L${f(n.w * 0.43)} ${f(n.h * 0.74)}L${f(n.w * 0.8)} ${f(n.h * 0.26)}" fill="none" stroke="#293132" stroke-width="${f(n.w / 9)}"/>`; }
    else { const eo = n.type === 'path' && n.evenodd ? ' fill-rule="evenodd"' : '', l = lineOf(n), pen = penOf(n); inner = l && !l.keep && l.width ? `<path d="${toD(outline(n))}" fill="${fill}"${eo}${pen.attr}/>${pen.fill}` : `<path d="${toD(outline(n))}" fill="${fill}"${eo}/>${pen.all}${brush(n)}`; }
    return `<g transform="${tr}"${at}>${inner}</g>`;
  };
  const kids = p.nodes.map(draw).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f(p.w)}" height="${f(p.h)}" viewBox="0 0 ${f(p.w)} ${f(p.h)}">${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${p.bg ? `<rect width="100%" height="100%" fill="${p.bg}"/>` : ''}${source ? `<image href="${source}" width="${f(p.w)}" height="${f(p.h)}"/>` : ''}${kids}</svg>`;
}

/* ---------- read ---------- */
/** SVG arc to cubics (SVG 1.1 appendix F.6). */
function arc(x1: number, y1: number, rx: number, ry: number, phi: number, big: boolean, sweep: boolean, x2: number, y2: number): number[][] {
  rx = Math.abs(rx); ry = Math.abs(ry); if (!rx || !ry || (x1 === x2 && y1 === y2)) return [[x1, y1, x2, y2, x2, y2]];
  const c = Math.cos(rad(phi)), s = Math.sin(rad(phi)), dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, xp = c * dx + s * dy, yp = -s * dx + c * dy; const l = (xp / rx) ** 2 + (yp / ry) ** 2; if (l > 1) { rx *= Math.sqrt(l); ry *= Math.sqrt(l); }
  const q = Math.sqrt(Math.max(0, ((rx * ry) ** 2 - (rx * yp) ** 2 - (ry * xp) ** 2) / ((rx * yp) ** 2 + (ry * xp) ** 2))) * (big === sweep ? -1 : 1), cxp = (q * rx * yp) / ry, cyp = (-q * ry * xp) / rx, cx = c * cxp - s * cyp + (x1 + x2) / 2, cy = s * cxp + c * cyp + (y1 + y2) / 2;
  const a0 = Math.atan2((yp - cyp) / ry, (xp - cxp) / rx); let da = Math.atan2((-yp - cyp) / ry, (-xp - cxp) / rx) - a0; if (sweep && da < 0) da += Math.PI * 2; if (!sweep && da > 0) da -= Math.PI * 2;
  const n = Math.ceil(Math.abs(da) / (Math.PI / 2)), d = da / n, t = (4 / 3) * Math.tan(d / 4); const P = (a: number, k: number): [number, number] => { const x = rx * (Math.cos(a) - k * Math.sin(a)), y = ry * (Math.sin(a) + k * Math.cos(a)); return [cx + c * x - s * y, cy + s * x + c * y]; };
  return Array.from({ length: n }, (_, i) => { const a = a0 + i * d; return [...P(a, t), ...P(a + d, -t), ...P(a + d, 0)]; });
}
export function parseD(d: string): Sub[] {
  const subs: Sub[] = []; let cur: Sub | null = null, x = 0, y = 0, sx = 0, sy = 0, px = 0, py = 0, prev = '';
  const tok = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? []; let i = 0, cmd = ''; const num = () => Number(tok[i++]);
  const flag = () => { const t = tok[i]; if (t.length > 1 && /^[01]/.test(t)) { tok[i] = t.slice(1); return t[0] === '1'; } i++; return t === '1'; };
  const to = (nx: number, ny: number, h?: number[]) => { if (!cur) { cur = { closed: false, pts: [{ x, y }] }; subs.push(cur); } if (h) { const l = cur.pts[cur.pts.length - 1]; l.ox = h[0]; l.oy = h[1]; } cur.pts.push({ x: nx, y: ny, ...(h && { ix: h[2], iy: h[3] }) }); x = nx; y = ny; };
  while (i < tok.length) {
    if (/[a-z]/i.test(tok[i])) cmd = tok[i++]; const C = cmd.toUpperCase(), r = cmd !== C, ox = r ? x : 0, oy = r ? y : 0;
    if (C === 'Z') { if (cur) { const c: Sub = cur; c.closed = true; const a = c.pts[0], b = c.pts[c.pts.length - 1]; if (c.pts.length > 1 && Math.hypot(a.x - b.x, a.y - b.y) < 1e-4) { a.ix = b.ix; a.iy = b.iy; c.pts.pop(); } } x = sx; y = sy; cur = null; prev = C; if (i < tok.length && !/[a-z]/i.test(tok[i])) i++; continue; }
    if (C === 'M') { x = sx = num() + ox; y = sy = num() + oy; cur = { closed: false, pts: [{ x, y }] }; subs.push(cur); cmd = r ? 'l' : 'L'; } else if (C === 'L') to(num() + ox, num() + oy); else if (C === 'H') to(num() + ox, y); else if (C === 'V') to(x, num() + oy);
    else if (C === 'C' || C === 'S') { const a = C === 'S' ? (/[CS]/.test(prev) ? [2 * x - px, 2 * y - py] : [x, y]) : [num() + ox, num() + oy]; const b = [num() + ox, num() + oy]; px = b[0]; py = b[1]; to(num() + ox, num() + oy, [...a, ...b]); }
    else if (C === 'Q' || C === 'T') { const q = C === 'T' ? (/[QT]/.test(prev) ? [2 * x - px, 2 * y - py] : [x, y]) : [num() + ox, num() + oy]; const ex = num() + ox, ey = num() + oy; px = q[0]; py = q[1]; to(ex, ey, [x + (2 / 3) * (q[0] - x), y + (2 / 3) * (q[1] - y), ex + (2 / 3) * (q[0] - ex), ey + (2 / 3) * (q[1] - ey)]); }
    else if (C === 'A') { const rx = num(), ry = num(), ph = num(), big = flag(), sw = flag(), ex = num() + ox, ey = num() + oy; for (const h of arc(x, y, rx, ry, ph, big, sw, ex, ey)) to(h[4], h[5], h); } else break;
    prev = C;
  }
  return subs.filter((s) => s.pts.length > 1);
}
const hex = (css: string, alpha = 1): string | null => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/.exec(css); if (!m) return null; const a = (m[4] === undefined ? 1 : +m[4]) * alpha; if (!a) return null; const h = (v: number) => Math.round(v).toString(16).padStart(2, '0'); return `#${h(+m[1])}${h(+m[2])}${h(+m[3])}${a < 1 ? h(a * 255) : ''}`; };
export const mapSubs = (subs: Sub[], m: { a: number; b: number; c: number; d: number; e: number; f: number }): Sub[] => { const T = (x: number, y: number) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f]; return subs.map((s) => ({ ...s, pts: s.pts.map((p): Pt => { const [x, y] = T(p.x, p.y); const o: Pt = { x, y }; if (p.ix !== undefined) [o.ix, o.iy] = T(p.ix, p.iy!); if (p.ox !== undefined) [o.ox, o.oy] = T(p.ox, p.oy!); return o; }) })); };
/** Shapes and text become editable layers. Anything else in the file is reported so the caller can fall back to an image. */
export function readSvg(src: string): { w: number; h: number; nodes: Node[]; lossy: boolean } {
  const root = new DOMParser().parseFromString(src, 'image/svg+xml').documentElement as unknown as SVGSVGElement; if (root.nodeName !== 'svg') throw new Error(T.notSvg);
  root.querySelectorAll('script,foreignObject').forEach((e) => e.remove()); root.querySelectorAll('*').forEach((e) => [...e.attributes].forEach((a) => { if (/^on/i.test(a.name) || (/href$/i.test(a.name) && !/^(#|data:image)/.test(a.value))) e.removeAttribute(a.name); }));
  const vb = root.viewBox.baseVal; const w = vb?.width || parseFloat(root.getAttribute('width') ?? '') || 300, h = vb?.height || parseFloat(root.getAttribute('height') ?? '') || 150;
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-9999px;top:0;visibility:hidden'; const sh = host.attachShadow({ mode: 'closed' }); root.setAttribute('width', `${w}`); root.setAttribute('height', `${h}`); sh.append(root); document.body.append(host);
  const lossy = !!root.querySelector('image,use,mask,pattern,filter,clipPath,linearGradient,radialGradient');
  try {
    const go = (el: Element): Node[] => [...el.children].flatMap((e): Node[] => {
      if (/^(defs|style|title|desc|metadata|symbol)$/i.test(e.tagName)) return []; const s = getComputedStyle(e); if (s.display === 'none') return [];
      if (e.tagName === 'g' || e.tagName === 'svg' || e.tagName === 'a') { const k = go(e); return k.length > 1 ? [{ ...make.group(k, e.id || 'Group'), opacity: +s.opacity, open: false }] : k; }
      const g = e as SVGGeometryElement; if (!('getCTM' in g)) return []; const m = g.getCTM(); if (!m) return []; const k = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
      const V = (n: string) => (e as unknown as Record<string, SVGAnimatedLength>)[n]?.baseVal?.value ?? 0; let subs: Sub[] = [];
      const pen = { fill: hex(s.fill, +s.fillOpacity), stroke: hex(s.stroke, +s.strokeOpacity), strokeW: parseFloat(s.strokeWidth) * k || 1, opacity: +s.opacity, blend: (s.mixBlendMode as Blend) || 'normal', name: e.id || e.tagName };
      if (e.tagName === 'text') { const b = (e as SVGTextElement).getBBox(); return [make.text({ x: m.a * b.x + m.e, y: m.d * b.y + m.f, w: b.width * k, h: b.height * k }, e.textContent?.trim() ?? '', { size: parseFloat(s.fontSize) * k, weight: +s.fontWeight >= 600 ? 700 : 400, font: /serif/i.test(s.fontFamily) && !/sans/i.test(s.fontFamily) ? 'Times' : 'Helvetica', fill: pen.fill ?? '#000000' })]; }
      if (e.tagName === 'path') subs = parseD(e.getAttribute('d') ?? ''); else if (e.tagName === 'line') subs = [{ closed: false, pts: [{ x: V('x1'), y: V('y1') }, { x: V('x2'), y: V('y2') }] }];
      else if (/^poly/.test(e.tagName)) subs = [{ closed: e.tagName === 'polygon', pts: [...(e as SVGPolygonElement).points].map((p) => ({ x: p.x, y: p.y })) }]; else if (e.tagName === 'rect') subs = shift(outline(make.rect({ x: 0, y: 0, w: V('width'), h: V('height') }, { radius: V('rx') || V('ry') })), V('x'), V('y'));
      else if (e.tagName === 'circle' || e.tagName === 'ellipse') { const rx = V('r') || V('rx'), ry = V('r') || V('ry'); subs = shift(outline(make.ellipse({ x: 0, y: 0, w: rx * 2, h: ry * 2 })), V('cx') - rx, V('cy') - ry); }
      return subs.length ? [{ ...pathFrom(mapSubs(subs, m)), ...pen, evenodd: s.fillRule === 'evenodd' }] : [];
    });
    return { w, h, nodes: go(root), lossy };
  } finally { host.remove(); }
}
