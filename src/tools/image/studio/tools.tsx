import React from 'react';
import { IconCheckbox, IconEyeOff, IconForms, IconHighlight, IconSquareFilled, IconArrowUpRight, IconBandage, IconBlur, IconBrush, IconBucketDroplet, IconCircle, IconCircleDashed, IconColorPicker, IconCrop, IconDropletHalf2, IconEraser, IconFlame, IconFrame, IconGradienter, IconHandFinger, IconHandStop, IconLasso, IconLetterT, IconLine, IconMarquee2, IconPencil, IconLayersIntersect, IconPaint, IconPhotoSquareRounded, IconPointer, IconPolygon, IconRectangle, IconRubberStamp, IconRuler2, IconSparkles, IconStar, IconSun, IconTable, IconTriangle, IconVectorBezier, IconVectorSpline, IconWand, IconZoomIn } from '@tabler/icons-react';
import { areaBox, areaOf, choose, chooseShape, none, things, wand } from '../../../studio/area';
import { newCanvas } from '../../../studio/assets';
import { boardOf, newPage, spotOf } from '../../../studio/boards';
import { KINDS, Painter, between, isPaint, livePaint, neat, pen as stylus, source, target, type XY } from '../../../studio/brush';
import { fillArea } from '../../../studio/ops';
import { addStrokes } from '../../../studio/inks';
import { canLive, strokeFrom } from '../../../studio/strokes';
import { mirrors, steer } from '../../../studio/guide';
import { measured } from './drawing';
import { PATTERN_TOOLS, SEWING, sewing } from '../../../studio/pattern/Sewing';
import { make, type Node, type Rect, type Sub } from '../../../studio/model';
import { zoom, type Gesture, type ToolAt } from '../../../studio/Stage';
import { add, curPage, endGesture, forget, get, selected, set, undo, type Tool } from '../../../studio/store';
import { toast } from '../../../ui';

type Icon = typeof IconPointer;
/** Every tool: its name, its picture and its key. */
export const TOOLS: Partial<Record<Tool, [string, Icon, string?, string?]>> = {
  select: ['Move', IconPointer, 'V'], hand: ['Hand', IconHandStop, 'H'], zoom: ['Zoom', IconZoomIn, 'Z', 'Hold Alt to zoom out'], page: ['Page', IconFrame, 'A', 'Drag on the canvas to add a page, or pull the edges of one'], crop: ['Crop', IconCrop, 'C'],
  marquee: ['Box selection', IconMarquee2, 'M', 'Shift adds, Alt takes away'], oval: ['Oval selection', IconCircleDashed, undefined, 'Shift adds, Alt takes away'], lasso: ['Lasso', IconLasso, 'L', 'Shift adds, Alt takes away'], quick: ['Quick selection', IconSparkles, 'W', 'Paint over a thing to select it'], magic: ['Magic wand', IconWand, undefined, 'Selects one colour'],
  brush: ['Brush', IconBrush, 'B'], eraser: ['Eraser', IconEraser, 'E'], heal: ['Healing brush', IconBandage, 'J', 'Paint over a flaw'], clone: ['Clone stamp', IconRubberStamp, 'S', 'Alt and click picks what to copy'], blur: ['Blur', IconBlur], sharpen: ['Sharpen', IconTriangle], smudge: ['Smudge', IconHandFinger], mixer: ['Mixing brush', IconPaint, undefined, 'Mixes its paint with what is there'], melt: ['Blend into background', IconLayersIntersect, undefined, 'Paint over an edge to let the layer flow into what is behind'], dodge: ['Lighten', IconSun], burn: ['Darken', IconFlame], sponge: ['Sponge', IconDropletHalf2, undefined, 'Takes colour away or adds it'],
  bucket: ['Fill', IconBucketDroplet, 'G'], gradient: ['Gradient', IconGradienter], pick: ['Colour picker', IconColorPicker, 'I'],
  pen: ['Pen', IconVectorBezier, 'P'], nodes: ['Points', IconVectorSpline, 'N'], pencil: ['Pencil', IconPencil, 'K'], rect: ['Rectangle', IconRectangle, 'R'], ellipse: ['Ellipse', IconCircle, 'O'], polygon: ['Polygon', IconPolygon], star: ['Star', IconStar], line: ['Line', IconLine], arrow: ['Arrow', IconArrowUpRight],
  measure: ['Measure', IconRuler2, 'U', 'Drag to see a length and an angle'], text: ['Text', IconLetterT, 'T'], frame: ['Picture frame', IconPhotoSquareRounded, 'F', 'A box that waits for a picture'], table: ['Table', IconTable],
  sew: [...SEWING.sew], dart: [...SEWING.dart],
  highlight: ['Highlight', IconHighlight, undefined, 'Drag over the words'], whiteout: ['Cover up', IconSquareFilled, undefined, 'A white patch. What is under it stays in the file'], redact: ['Redact', IconEyeOff, undefined, 'What is under it is gone for good once saved as a PDF'], field: ['Form field', IconForms, undefined, 'Drag to make a field that can be filled in'], check: ['Tick box', IconCheckbox],
};
export type Slot = Tool | Tool[];
const AREA: Slot = ['marquee', 'oval', 'lasso'], SMART: Slot = ['quick', 'magic'], SHAPES: Slot = ['rect', 'ellipse', 'polygon', 'star', 'line', 'arrow'], MEND: Slot = ['heal', 'clone'], SOFT: Slot = ['melt', 'smudge', 'blur', 'sharpen'], PAINT: Slot = ['brush', 'mixer'], TONE: Slot = ['dodge', 'burn', 'sponge'], INK: Slot = ['bucket', 'gradient'];
export const GROUPS: [string, Tool[]][] = [['Arrange', ['select', 'hand', 'zoom', 'page', 'crop', 'measure']], ['Select an area', [...AREA as Tool[], ...SMART as Tool[]]], ['Paint', ['brush', 'mixer', 'eraser', 'bucket', 'gradient', 'pick']], ['Retouch', [...MEND as Tool[], ...SOFT as Tool[], ...TONE as Tool[]]], ['Draw', ['pen', 'nodes', 'pencil', ...SHAPES as Tool[]]], ['Layout', ['text', 'frame', 'table']], ['Documents', ['highlight', 'whiteout', 'redact', 'field', 'check']]];
export const SETS: Record<string, { name: string; tools: Slot[] }> = {
  auto: { name: 'What fits the selection', tools: [] },
  photo: { name: 'Photo', tools: ['select', AREA, SMART, 'crop', 'pick', MEND, PAINT, 'eraser', INK, SOFT, TONE, ['pen', 'nodes', 'pencil'], 'text', SHAPES, 'frame', 'page', 'hand', 'zoom'] },
  vector: { name: 'Drawing', tools: ['select', 'nodes', 'pen', 'pencil', SHAPES, 'text', 'gradient', 'bucket', 'pick', 'brush', 'eraser', 'frame', 'page', 'hand', 'zoom'] },
  layout: { name: 'Layout', tools: ['select', 'nodes', 'page', 'text', 'frame', SHAPES, 'pen', 'table', 'gradient', 'pick', 'hand', 'zoom'] },
  simple: { name: 'Simple', tools: ['select', 'text', SHAPES, 'frame', 'pencil', 'page', 'hand'] },
  pdf: { name: 'Documents', tools: ['select', 'text', 'highlight', 'pencil', SHAPES, 'whiteout', 'redact', ['field', 'check'], 'frame', 'table', 'pick', 'page', 'hand', 'zoom'] },
  write: { name: 'Writing', tools: ['select', 'text', 'highlight', 'pencil', SHAPES, 'frame', 'table', 'pick', 'hand', 'zoom'] },
  sheet: { name: 'Spreadsheet', tools: ['select', 'text', SHAPES, 'pencil', 'frame', 'pick', 'hand', 'zoom'] },
  slides: { name: 'Slides', tools: ['select', 'text', SHAPES, 'frame', 'table', ['pen', 'nodes', 'pencil'], PAINT, 'eraser', INK, 'pick', 'page', 'hand', 'zoom'] },
  mark: { name: 'Marking up', tools: ['select', 'highlight', 'pencil', 'text', ['arrow', 'line', 'rect', 'ellipse'], ['brush', 'eraser'], 'pick', 'hand', 'zoom'] },
  cover: { name: 'Covering', tools: ['select', 'redact', 'whiteout', 'text', 'hand', 'zoom'] }, forms: { name: 'Forms', tools: ['select', 'field', 'check', 'text', 'table', 'line', 'hand', 'zoom'] },
  signing: { name: 'Signing', tools: ['select', 'pencil', 'text', 'check', 'hand', 'zoom'] }, reading: { name: 'Reading', tools: ['hand', 'select', 'highlight', 'zoom'] },
  light: { name: 'Developing', tools: ['select', 'crop', MEND, ['quick', 'magic', 'lasso'], 'brush', 'pick', 'zoom'] },
};
/** The tools for what is selected, as on a phone. */
export function fitting(s: Node[], mask: boolean, base?: string): Slot[] {
  if (mask) return ['select', 'brush', 'eraser', AREA, SMART, 'hand']; if (boardOf(get().doc, get().page)?.kind === 'pattern') return PATTERN_TOOLS; const t = new Set(s.map((n) => n.type));
  if (base && (!s.length || t.has('field') || t.has('redact'))) return SETS[base].tools; if (!s.length) return ['select', 'page', AREA, SMART, PAINT, ['pen', 'pencil'], SHAPES, 'text', 'frame', 'table', INK, 'pick', 'hand', 'zoom'];
  if (s.length > 1) return ['select', SHAPES, 'text', 'bucket', 'pick', 'hand']; if (t.has('image')) return ['select', 'crop', AREA, SMART, MEND, PAINT, 'eraser', SOFT, TONE, INK, 'pick', 'hand'];
  if (t.has('text')) return ['select', 'text', 'gradient', 'bucket', 'pick', SHAPES, 'hand']; if (t.has('table')) return ['select', 'table', 'text', 'pick', 'hand']; if (t.has('adjust')) return ['select', 'brush', 'eraser', AREA, SMART, 'hand'];
  return ['select', 'nodes', 'pen', 'pencil', SHAPES, 'gradient', 'bucket', 'pick', 'text', 'hand'];
}
export const KEYED = Object.fromEntries((Object.entries(TOOLS) as [Tool, [string, Icon, string?]][]).filter(([, t]) => t[2]).map(([k, t]) => [t[2]!.toLowerCase(), k])) as Record<string, Tool>;
export const RINGS: Tool[] = [...KINDS, 'quick'];
export const AREAS: Tool[] = ['marquee', 'oval', 'lasso', 'quick', 'magic'];
const ovalOf = (r: Rect): Sub[] => { const k = 0.5523, a = r.w / 2, b = r.h / 2, x = r.x + a, y = r.y + b; return [{ closed: true, pts: [{ x, y: y - b, ix: x - a * k, iy: y - b, ox: x + a * k, oy: y - b }, { x: x + a, y, ix: x + a, iy: y - b * k, ox: x + a, oy: y + b * k }, { x, y: y + b, ix: x + a * k, iy: y + b, ox: x - a * k, oy: y + b }, { x: x - a, y, ix: x - a, iy: y + b * k, ox: x - a, oy: y - b * k }] }]; };
/** Reads the colour that is on the screen at a point. */
export function colourAt(x: number, y: number) { const c = document.querySelector<HTMLCanvasElement>('.stage > canvas'); if (!c) return; const b = c.getBoundingClientRect(), k = c.width / b.width, d = c.getContext('2d')!.getImageData((x - b.left) * k, (y - b.top) * k, 1, 1).data; if (d[3]) set({ color: `#${[d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}` }); }

let lastEnd: (XY & { page: string }) | null = null;
/** What the tools of this studio do when the pointer goes down. The others are left to the canvas itself. */
export function begin(e: React.PointerEvent, at: ToolAt): Gesture | boolean | void {
  const { tool, brush, view } = get(), { p, page } = at, key = `g:${tool}${performance.now()}`, how = e.shiftKey && e.altKey ? 'cross' : e.shiftKey ? 'add' : e.altKey ? 'cut' : get().how;
  if (tool === 'sew' || tool === 'dart') return sewing(e, at);
  if (isPaint(tool)) {
    if (e.altKey) { if (tool === 'clone') { source.at = p; source.by = null; set({}); toast('Now paint where the copy goes'); } else colourAt(e.clientX, e.clientY); return true; }
    if (tool === 'clone' && !source.at && !source.by) { if (e.pointerType === 'mouse') toast('Hold Alt and click what you want to copy first'); else { source.at = p; set({}); toast('Now paint where the copy goes'); } return true; }
    const ownSheet = tool === 'brush' || ((tool === 'mixer' || tool === 'smudge') && brush.every); if (!ownSheet && !get().mask && !get().sel.length) { const n = at.hit(p.x, p.y); if (n) set({ sel: [n.id] }); }
    const one = selected()[0]; if (ownSheet && page.loose && one?.type === 'image' && !get().mask && (p.x < one.x || p.y < one.y || p.x > one.x + one.w || p.y > one.y + one.h)) set({ sel: [] });
    // The other end of a pen is an eraser. Shift draws straight on from where the last stroke stopped.
    const kind = e.pointerType === 'pen' && e.buttons & 32 ? 'eraser' : tool, lines = !!get().asLines && kind === 'brush' && !get().mask && !get().quick && canLive(brush), was = get().sel; if (lines) set({ sel: [] }); const before = get().past, t = target(kind, key); if (typeof t === 'string') { toast(t); return true; } const made = get().past !== before, link = e.shiftKey && lastEnd?.page === page.id ? lastEnd : null, w = new Painter(t, kind, link ?? p, key), id = t.mask ? `${t.node.id}:mask` : t.node.id, b = get().brush, draws = kind === 'brush' || kind === 'eraser';
    const lead = steer(page.draw, p, view.z), show = () => { livePaint.now = t.mask ? w.work : null; at.live.set(id, w.work); set({}); }; let end: XY = { ...p, pressure: 1 }, clean = false, off = false, gone = 0, rest = 0, spray = 0, still = { x: e.clientX, y: e.clientY };
    const pt = (c: PointerEvent): XY => { const q = at.toPage(c.clientX, c.clientY), pen = c.pointerType === 'pen'; return { ...(lead ? lead(q) : q), pressure: pen ? (c.pressure || 0.5) ** stylus.feel : 1, lean: !pen ? 0.6 : c.twist ? (c.twist * Math.PI) / 180 : c.tiltX || c.tiltY ? Math.atan2(c.tiltY, c.tiltX) : 0.6, tilt: pen ? Math.min(1, Math.max(0, Math.hypot(c.tiltX, c.tiltY) - 25) / 40) : 0 }; };
    const stop = () => { clearTimeout(rest); clearInterval(spray); off = true; at.live.clear(); livePaint.now = null; }, drop = () => { stop(); if (made) undo(); set(lines ? { sel: was } : {}); };
    /** Held still: a finger that has not moved picks the colour up, a finished stroke becomes a clean shape. */
    const wait = () => { clearTimeout(rest); if (off || clean) return; rest = window.setTimeout(() => { if (off) return; if (gone < 6) { if (e.pointerType === 'touch' && !b.air) { drop(); picking = true; requestAnimationFrame(() => colourAt(still.x, still.y)); } return; } if (!draws || b.neat === false || lead || gone < 40) return; const s = neat(w.points); if (!s) return; clean = true; w.redo(s.points); show(); }, 620); };
    let picking = false; const go = (m: PointerEvent) => { if (picking) { colourAt(m.clientX, m.clientY); return; } if (off || clean) return; const far = Math.hypot(m.clientX - still.x, m.clientY - still.y); if (far > 3) { gone += far; still = { x: m.clientX, y: m.clientY }; wait(); } const l = m.getCoalescedEvents?.() ?? [], pts = (l.length ? l : [m]).map(pt); end = pts[pts.length - 1]; w.move(pts); show(); };
    if (link) w.move(between([link, p], 1).slice(0, -1)); go(e.nativeEvent); wait(); if (b.air && draws) spray = window.setInterval(() => { w.again(); show(); }, 45);
    return { move: go, up: () => { if (off) return; if (lines) { const way = w.way.map((q) => ({ ...q })), all = mirrors(page.mirror); stop(); forget(); set({ sel: was }); if (way.length) addStrokes(all.map((m) => strokeFrom(way.map((q) => { const o = m.transformPoint(new DOMPoint(q.x, q.y)); return { ...q, x: o.x, y: o.y }; }), b, get().color, get().color2, view.z))); lastEnd = { ...end, page: page.id }; endGesture(); return; } stop(); w.end(); lastEnd = { ...end, page: page.id }; endGesture(); }, cancel: drop };
  }
  if (AREAS.includes(tool)) {
    if (tool === 'magic') { wand(p.x, p.y, brush.tolerance, !brush.apart, how); return true; }
    if (tool === 'quick') { const marks = [p]; const see = () => at.ghost([{ closed: false, pts: [...marks] }]); return { move: (m) => { marks.push(at.toPage(m.clientX, m.clientY)); see(); }, up: () => { at.ghost(null); const step = Math.max(1, Math.floor(marks.length / 40)); things(marks.filter((_, i) => i % step === 0), how === 'new' && areaOf() ? 'add' : how); } }; }
    const a = areaOf(page), b = a && areaBox(a);
    // A plain drag inside the area moves it.
    if (a && b && how === 'new' && p.x > b.x && p.y > b.y && p.x < b.x + b.w && p.y < b.y + b.h) { const from = a.canvas, k = from.width / a.box.w; let far = false; return { move: (m) => { const q = at.toPage(m.clientX, m.clientY); far ||= Math.hypot(q.x - p.x, q.y - p.y) * view.z > 3; if (!far) return; const c = newCanvas(from.width, from.height); c.getContext('2d')!.drawImage(from, (q.x - p.x) * k, (q.y - p.y) * k); choose(c, 'new', page, a.box); }, up: () => { if (!far) none(); } }; }
    if (tool === 'lasso') { const pts = [p]; return { move: (m) => { for (const c of m.getCoalescedEvents?.().length ? m.getCoalescedEvents() : [m]) pts.push(at.toPage(c.clientX, c.clientY)); at.ghost([{ closed: true, pts: [...pts] }]); }, up: () => { at.ghost(null); if (pts.length < 4) { if (how === 'new') none(); return; } chooseShape((g) => { g.beginPath(); pts.forEach((q) => g.lineTo(q.x, q.y)); g.fill(); }, how); } }; }
    let r: Rect | null = null, held = { s: e.shiftKey, a: e.altKey }; return { mods: true, move: (m) => { held = { s: held.s && m.shiftKey, a: held.a && m.altKey }; const mid = m.altKey && !held.a, q = at.toPage(m.clientX, m.clientY); let w = q.x - p.x, h = q.y - p.y; if (m.shiftKey && !held.s) { const s = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w || 1) * s; h = Math.sign(h || 1) * s; } r = mid ? { x: p.x - Math.abs(w), y: p.y - Math.abs(h), w: Math.abs(w) * 2, h: Math.abs(h) * 2 } : { x: Math.min(p.x, p.x + w), y: Math.min(p.y, p.y + h), w: Math.abs(w), h: Math.abs(h) }; if (tool === 'oval') at.ghost(ovalOf(r)); else at.box(r); }, up: () => { at.ghost(null); at.box(null); const q = r; if (!q || Math.max(q.w, q.h) * view.z < 4) { if (how === 'new') none(); return; } chooseShape((g) => { if (tool === 'oval') { g.beginPath(); g.ellipse(q.x + q.w / 2, q.y + q.h / 2, q.w / 2, q.h / 2, 0, 0, 7); g.fill(); } else g.fillRect(q.x, q.y, q.w, q.h); }, how); } };
  }
  if (tool === 'measure') { const lead = steer(page.draw, p, view.z); measured.now = { page: page.id, a: p, b: p }; set({}); return { mods: true, move: (m) => { let q = at.toPage(m.clientX, m.clientY); if (lead) q = lead(q); if (m.shiftKey) { const a = Math.round(Math.atan2(q.y - p.y, q.x - p.x) / (Math.PI / 12)) * (Math.PI / 12), L = Math.hypot(q.x - p.x, q.y - p.y); q = { x: p.x + Math.cos(a) * L, y: p.y + Math.sin(a) * L }; } measured.now = { page: page.id, a: p, b: q }; set({}); }, up: () => undefined }; }
  if (tool === 'bucket' && areaOf(page)) { fillArea(); return true; }
  if (tool === 'zoom') { const b = e.currentTarget.getBoundingClientRect(); zoom(e.altKey ? 0.5 : 2, { x: e.clientX - b.left, y: e.clientY - b.top }); return true; }
  const drag = (done: (r: Rect | null) => void): Gesture => { let r: Rect | null = null; return { mods: true, move: (m) => { const q = at.toPage(m.clientX, m.clientY); let w = q.x - p.x, h = q.y - p.y; if (m.shiftKey) { const s = Math.max(Math.abs(w), Math.abs(h)); w = Math.sign(w || 1) * s; h = Math.sign(h || 1) * s; } r = m.altKey ? { x: p.x - Math.abs(w), y: p.y - Math.abs(h), w: Math.abs(w) * 2, h: Math.abs(h) * 2 } : { x: Math.min(p.x, p.x + w), y: Math.min(p.y, p.y + h), w: Math.abs(w), h: Math.abs(h) }; at.box(r); }, up: () => { at.box(null); done(r && Math.max(r.w, r.h) * view.z > 5 ? r : null); } }; };
  if (tool === 'frame') return drag((r) => { const s = Math.min(page.w, page.h) * 0.3; add([make.image(r ?? { x: p.x, y: p.y, w: s, h: s }, '', { name: 'Picture frame' })]); set({ tool: 'select' }); });
  if (tool === 'page') { if (!page.loose) { set({ sel: [] }); return true; } if (!boardOf(get().doc, page.id)) return true; return drag((r) => { if (!r) return; const o = spotOf(page.id) ?? { x: 0, y: 0 }; newPage(Math.round(r.w), Math.round(r.h), { x: Math.round(r.x + o.x), y: Math.round(r.y + o.y) }); }); }
}
export const wordFor = (t: Tool) => TOOLS[t]?.[0] ?? t;
export { curPage };
