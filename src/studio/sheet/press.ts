import type React from 'react';
import { newPage } from '../boards';
import { joinAt, usedOf } from '../cells';
import { addCol, addRow, dropCol, dropRow } from '../grid';
import type { Span, TableNode } from '../model';
import { asOne, get, set } from '../store';
import type { Gesture } from '../Stage';
import { toSerial } from './format';
import { colAt, COLS, frame, goSheet, px, py, reveal, room, rowAt, ROWS, sheetNow, sheetPageNow, sheetsNow, spanRect } from './look';
import { named, inSpan } from './rules';
import { active, allCols, allRows, autoSum, between, copyCells, commit, dress, drop, fill, fillIn, filterOff, filterOn, go, hide, last, leap, letGo, linesOf, next, pass, pasteCells, pick, pickAll, pickCell, picks, rim, startDraft, stretch, toggle, unhide, whole, wipe, type Way } from './pick';
import { shortDate } from './typed';

/** Hands and keys on a spreadsheet. */
export type Spot = (e: { clientX: number; clientY: number }) => { x: number; y: number };
/** Where something is being pulled to: more of the same, or the cells themselves. */
export let trail: { at: Span; kind: 'fill' | 'move' } | null = null;
const trailTo = (t: typeof trail) => { trail = t; set({}); };
export const cellUnder = (p: { x: number; y: number }) => { const f = frame()!; return { r: rowAt(f.n, py(f, p.y)), c: colAt(f.n, px(f, p.x)) }; };
const first = (n: TableNode, a: { r: number; c: number }) => { const j = joinAt(n, a.r, a.c); return j ? { r: j[0], c: j[1] } : a; };

/* ---------- pointing at cells while a formula is typed ---------- */
/** Whether a cell pressed now goes into the formula. */
export function pointing(): boolean { const d = get().draft; if (!d || !/^[=+-]/.test(d.t)) return false; const at = d.at ?? d.t.length; if (d.slot && at >= d.slot.a && at <= d.slot.b) return true; const before = d.t.slice(0, at); if (before.split('"').length % 2 === 0) return false; return /(?:[=(,;:+\-*/^&<>{]\s*|[\p{L}\p{N}_.']!)$/u.test(before) && !/^[\p{L}\p{N}_$]/u.test(d.t.slice(at)); }
let aimed: { from: { r: number; c: number }; to: { r: number; c: number } } | null = null;
function point(a: { r: number; c: number }, b = a) {
  const s = get(), d = s.draft, n = sheetNow(); if (!d || !n) return; aimed = { from: a, to: b }; const at = d.at ?? d.t.length, slot = d.slot && at >= d.slot.a && at <= d.slot.b ? d.slot : { a: at - (/(?:'(?:[^']|'')+'|[\p{L}\p{N}_.]+)!$/u.exec(d.t.slice(0, at))?.[0].length ?? 0), b: at }, p = sheetPageNow(s)!, far = d.home && d.home !== p.id, w = whole(n, between(a, b)), j = joinAt(n, w[0], w[1]);
  const t = `${far ? `${/^[\p{L}_][\p{L}\p{N}_.]*$/u.test(p.name) ? p.name : `'${p.name.replace(/'/g, "''")}'`}!` : ''}${named(j && j[2] === w[2] && j[3] === w[3] ? [w[0], w[1], 1, 1] : w)}`; set({ draft: { ...d, t: d.t.slice(0, slot.a) + t + d.t.slice(slot.b), at: slot.a + t.length, slot: { a: slot.a, b: slot.a + t.length } } });
}
function pointBy(dr: number, dc: number, on: boolean, jump: boolean) { const d = get().draft!, n = sheetNow()!; const held = d.slot && aimed ? aimed : { from: { r: d.r, c: d.c }, to: { r: d.r, c: d.c } }, q = jump ? leap(n, held.to.r, held.to.c, dr, dc) : next(n, held.to.r, held.to.c, dr, dc); point(on ? held.from : q, q); reveal(q.r, q.c); }
/** F4: a reference stays put when the formula is carried elsewhere, wholly or in part. */
function pin() { const d = get().draft; if (!d) return; const at = d.at ?? d.t.length; for (const m of d.t.matchAll(/(\$?)([A-Z]{1,3})(\$?)(\d+)/gi)) { if (at < m.index || at > m.index + m[0].length) continue; const [, a, c, b, r] = m, t = a && b ? `${c}$${r}` : b ? `$${c}${r}` : a ? `${c}${r}` : `$${c}$${r}`; set({ draft: { ...d, slot: undefined, t: d.t.slice(0, m.index) + t + d.t.slice(m.index + m[0].length), at: m.index + t.length } }); return; } }

/* ---------- the pointer ---------- */
/** Keeps scrolling while the pointer is held past the edge. */
function pulling(spot: Spot, to: (a: { r: number; c: number }) => void, done: () => void, cancel = done): Gesture {
  let at: { x: number; y: number } | null = null, id = 0; const step = () => { id = 0; if (!at) return; const r = room(), v = get().view, k = (d: number) => Math.sign(d) * Math.min(40, 4 + Math.abs(d) * 0.4), dx = at.x > r.x + r.w ? k(at.x - r.x - r.w) : at.x < r.x ? k(at.x - r.x) : 0, dy = at.y > r.y + r.h ? k(at.y - r.y - r.h) : at.y < r.y ? k(at.y - r.y) : 0; if (dx || dy) { set({ view: { ...v, x: v.x - dx, y: v.y - dy } }); id = requestAnimationFrame(step); } const q = { x: Math.min(r.x + r.w - 1, Math.max(r.x + 1, at.x)), y: Math.min(r.y + r.h - 1, Math.max(r.y + 1, at.y)) }; to(cellUnder(q)); };
  const end = () => { at = null; if (id) cancelAnimationFrame(id); id = 0; }; return { move: (e) => { at = spot(e); if (!id) step(); }, up: () => { end(); done(); }, cancel: () => { end(); cancel(); } };
}
/** A press on the cells. */
export function press(e: React.PointerEvent, spot: Spot, dbl: boolean): Gesture | null {
  const n = sheetNow(); if (!n) return null; const p = spot(e), a = first(n, cellUnder(p)), from = { x: e.clientX, y: e.clientY }, more = e.ctrlKey || e.metaKey;
  if (e.pointerType === 'touch') { const v = get().view; let far = false; return { move: (m) => { far ||= Math.hypot(m.clientX - from.x, m.clientY - from.y) > 8; if (far) set({ view: { ...v, x: v.x + m.clientX - from.x, y: v.y + m.clientY - from.y } }); }, up: () => { if (far) return; if (pointing()) return point(a); if (get().draft) commit(); if (dbl) { pickCell(a.r, a.c); startDraft('edit'); } else pickCell(a.r, a.c); } }; }
  if (get().draft) { const d = get().draft!; if (pointing() && !(d.r === a.r && d.c === a.c && (!d.home || d.home === get().page))) { e.preventDefault(); const start = e.shiftKey && aimed && d.slot ? aimed.from : a; point(start, a); return pulling(spot, (b) => point(start, b), () => {}); } if (!commit()) return null; }
  const here = active(); dbl &&= here.r === a.r && here.c === a.c; if (dbl && !more && !e.shiftKey) { e.preventDefault(); pickCell(a.r, a.c); startDraft('edit'); return { move: () => {}, up: () => {} }; }
  // The edge of what is chosen carries it elsewhere.
  if (onRim(p) && !e.shiftKey) return carry(spot, p);
  if (e.shiftKey) { stretch(a, false); return pulling(spot, (b) => stretch(b, false), () => {}); }
  const had = picks(); if (more) { const s = whole(n, [a.r, a.c, 1, 1]), again = had.findIndex((x) => x[0] === s[0] && x[1] === s[1] && x[2] === s[2] && x[3] === s[3]); if (again >= 0 && had.length > 1) { const rest = had.filter((_, i) => i !== again), z = rest[rest.length - 1]; pick(rest, { r: z[0], c: z[1] }, false); return { move: () => {}, up: () => {} }; } pick([...had, s], a, false); } else pick([[a.r, a.c, 1, 1]], a, true);
  return pulling(spot, (b) => stretch(b, false), () => {}, () => pick(had, undefined, false));
}
/** Whether a point is on the line round what is chosen. */
export function onRim(p: { x: number; y: number }): boolean { const f = frame(), l = picks(); if (!f || l.length !== 1 || get().draft || allRows(l[0]) || allCols(l[0])) return false; const b = spanRect(f, l[0]), t = 3.5, inside = p.x > b.x - t && p.x < b.x + b.w + t && p.y > b.y - t && p.y < b.y + b.h + t; return inside && b.w > 0 && b.h > 0 && (Math.abs(p.x - b.x) < t || Math.abs(p.x - b.x - b.w) < t || Math.abs(p.y - b.y) < t || Math.abs(p.y - b.y - b.h) < t); }
function carry(spot: Spot, p: { x: number; y: number }): Gesture {
  const s = last(), g = cellUnder(p), dr = Math.max(0, Math.min(s[2] - 1, g.r - s[0])), dc = Math.max(0, Math.min(s[3] - 1, g.c - s[1])); let to: Span = s, ctrl = false; const w = pulling(spot, (b) => { to = [Math.max(0, Math.min(ROWS - s[2], b.r - dr)), Math.max(0, Math.min(COLS - s[3], b.c - dc)), s[2], s[3]]; trailTo({ at: to, kind: 'move' }); }, () => { trailTo(null); if (to[0] === s[0] && to[1] === s[1]) return; const c = copyCells(!ctrl); if (!c) return; pick([to], { r: to[0], c: to[1] }, false); pasteCells(c.text); letGo(); }, () => trailTo(null));
  return { ...w, move: (e) => { ctrl = e.ctrlKey || e.metaKey; w.move(e); }, up: (e) => { ctrl = e.ctrlKey || e.metaKey; w.up(e); }, mods: true };
}
/** Pulling the little square at the corner goes on with what is chosen. */
export function filling(spot: Spot): Gesture {
  const s = last(); let to: Span = s, ctrl = false; const w = pulling(spot, (b) => { const down = b.r >= s[0] + s[2] ? b.r - s[0] - s[2] + 1 : b.r < s[0] ? b.r - s[0] : 0, side = b.c >= s[1] + s[3] ? b.c - s[1] - s[3] + 1 : b.c < s[1] ? b.c - s[1] : 0; to = !down && !side ? s : Math.abs(down) >= Math.abs(side) ? (down > 0 ? [s[0], s[1], s[2] + down, s[3]] : [s[0] + down, s[1], s[2] - down, s[3]]) : side > 0 ? [s[0], s[1], s[2], s[3] + side] : [s[0], s[1] + side, s[2], s[3] - side]; trailTo({ at: to, kind: 'fill' }); }, () => { trailTo(null); if (to !== s) fill(s, to, ctrl); }, () => trailTo(null)); return { ...w, move: (e) => { ctrl = e.ctrlKey; w.move(e); }, mods: true };
}
/** A double press on it fills down as far as the column beside goes. */
export function fillDown() { const n = sheetNow(), s = last(); if (!n) return; const [r, c, h, w] = s; for (const k of [c - 1, c + w]) { let e = r + h; while (n.cells[e]?.[k]?.t) e++; if (e > r + h) { fill(s, [r, c, e - r, w]); return; } } }
/** A press on a heading takes the whole row or column. */
export function pickLine(way: Way, i: number, e: { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }, spot: Spot): Gesture {
  const line = (a: number, b: number): Span => (way === 'rows' ? [Math.min(a, b), 0, Math.abs(a - b) + 1, COLS] : [0, Math.min(a, b), ROWS, Math.abs(a - b) + 1]); if (get().draft) { if (pointing()) { const corner = (a: number, end: boolean) => (way === 'rows' ? { r: a, c: end ? COLS - 1 : 0 } : { r: end ? ROWS - 1 : 0, c: a }); point(corner(i, false), corner(i, true)); return pulling(spot, (b) => point(corner(i, false), corner(way === 'rows' ? b.r : b.c, true)), () => {}); } commit(); }
  const f = frame()!, a = active(), had = e.ctrlKey || e.metaKey ? picks() : [], from = e.shiftKey ? (way === 'rows' ? a.r : a.c) : i, seen = way === 'rows' ? { r: from, c: e.shiftKey ? a.c : colAt(f.n, px(f, f.room.x + 1)) } : { r: e.shiftKey ? a.r : rowAt(f.n, py(f, f.room.y + 1)), c: from }; const to = (b: number) => pick([...had, line(from, b)], seen, false); to(i); return pulling(spot, (b) => to(way === 'rows' ? b.r : b.c), () => {});
}

/* ---------- rows, columns and sheets ---------- */
export function addLines(way: Way, after = false) { const n = sheetNow(); if (!n) return; const [a, k] = linesOf(way)[0], at = after ? a + k : a, most = way === 'rows' ? n.rows.length : n.cols.length; if (at > most || k > 5000) return; (way === 'rows' ? addRow : addCol)(n.id, at, k); }
export function dropLines(way: Way) { const n = sheetNow(); if (!n) return; const most = way === 'rows' ? n.rows.length : n.cols.length; asOne(() => { for (const [a, k] of linesOf(way).reverse()) if (a < most) (way === 'rows' ? dropRow : dropCol)(n.id, a, Math.min(k, most - a)); }); const a = active(), l = last(); if (way === 'rows' ? !allCols(l) : !allRows(l)) pickCell(a.r, a.c, false); }
export const besideSheet = (d: number) => { const l = sheetsNow().filter((p) => !p.skip), i = l.findIndex((p) => p.id === get().page); if (l[i + d]) goSheet(l[i + d].id); };

/* ---------- keys ---------- */
const FORMS: Record<string, string> = { Digit1: '#,##0.00', Digit2: 'h:mm AM/PM', Digit4: '"$"#,##0.00', Digit5: '0%', Digit6: '0.00E+00' };
const ARROWS: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
const screens = () => { const f = frame()!; return { r: Math.max(1, rowAt(f.n, (f.room.y + f.room.h - f.vy) / f.z) - rowAt(f.n, (f.room.y + f.fy * f.z - f.vy) / f.z) - 1), c: Math.max(1, colAt(f.n, (f.room.x + f.room.w - f.vx) / f.z) - colAt(f.n, (f.room.x + f.fx * f.z - f.vx) / f.z) - 1) }; };
/** Whether keys belong to the cells: a sheet is in view and nothing that lies on it is chosen. */
export const atCells = () => { const s = get(), n = sheetNow(s); return !!n && s.tool === 'select' && (!s.sel.length || (s.sel.length === 1 && s.sel[0] === n.id)); };
export function sheetKey(e: KeyboardEvent): boolean {
  if (!atCells() || get().draft) return false; const n = sheetNow()!, c = e.ctrlKey || e.metaKey, a = active(), k = e.key, way = ARROWS[k], did = (f: () => void) => { e.preventDefault(); f(); return true; };
  if (way && !e.altKey) return did(() => go(way[0], way[1], { on: e.shiftKey, jump: c })); if (k === 'Tab' && !c) return did(() => pass(0, e.shiftKey ? -1 : 1)); if (k === 'Enter' && !c) return did(() => pass(e.shiftKey ? -1 : 1, 0));
  const to = (r: number, col: number) => did(() => { if (e.shiftKey) stretch({ r, c: col }); else pickCell(r, col); }); if (k === 'Home') return to(c ? 0 : a.r, 0); if (k === 'End' && c) { const u = usedOf(n); return to(Math.max(0, u.rows - 1), Math.max(0, u.cols - 1)); }
  if (k === 'PageUp' || k === 'PageDown') { const d = k === 'PageUp' ? -1 : 1; if (c) return did(() => besideSheet(d)); const m = screens(); return to(e.altKey ? a.r : Math.max(0, Math.min(ROWS - 1, a.r + d * m.r)), e.altKey ? Math.max(0, Math.min(COLS - 1, a.c + d * m.c)) : a.c); }
  if (k === 'Delete') return did(() => wipe()); if (k === 'Backspace') return did(() => startDraft('type', '')); if (k === 'F2') return did(() => startDraft('edit')); if (k === 'F11' && e.shiftKey) return did(() => { newPage(1, 1); goSheet(get().page); }); if (k === 'Escape') { if (letGo()) return did(() => {}); return false; }
  if (e.altKey && (k === '=' || e.code === 'Equal')) return did(() => autoSum());
  if (c && !e.altKey) { const q = k.toLowerCase(); if (!e.shiftKey) { if (q === 'a') return did(pickAll); if (q === 'd') return did(() => fillIn(true)); if (q === 'r') return did(() => fillIn(false)); if (q === 'b') return did(() => toggle('bold')); if (q === 'i') return did(() => toggle('italic')); if (q === 'u') return did(() => toggle('underline')); if (q === '5') return did(() => toggle('strike')); if (k === '9') return did(() => hide('rows')); if (k === '0') return did(() => hide('cols')); if (k === ';') { const d = new Date(); return did(() => { startDraft('type', new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10)); const l = toSerial(d.getFullYear(), d.getMonth() + 1, d.getDate()); drop(); dress((x, r, col) => (r === a.r && col === a.c ? { t: String(l), num: shortDate() } : x)); }); } }
    else { if (q === 'l') return did(() => (n.band ? filterOff() : filterOn())); if (FORMS[e.code]) return did(() => dress({ num: FORMS[e.code] })); if (e.code === 'Digit3') return did(() => dress({ num: 'd mmm yy' })); if (e.code === 'Digit7') return did(() => rim('out')); if (e.code === 'Digit9') return did(() => unhide('rows')); if (e.code === 'Digit0') return did(() => unhide('cols')); if (e.code === 'Backquote') return did(() => dress({ num: undefined })); }
    if (k === ' ') return did(() => { const l = last(); pick([[0, l[1], ROWS, l[3]]], a, false); }); const l = last(), rows = allCols(l), cols = allRows(l); if (k === '+' || (k === '=' && e.shiftKey)) return did(() => addLines(cols && !rows ? 'cols' : 'rows')); if (k === '-' || k === '_') return did(() => dropLines(cols && !rows ? 'cols' : 'rows')); return false; }
  if (k === ' ' && e.shiftKey) return did(() => { const l = last(); pick([[l[0], 0, l[2], COLS]], a, false); });
  // Any letter begins to fill the cell.
  // AltGr is told as Ctrl and Alt: it writes €, @ and { on many keyboards, and Option does so on a Mac.
  if ([...k].length === 1 && (!e.altKey ? !c : e.ctrlKey ? !/[a-z0-9]/i.test(k) : /[^\x20-\x7e]/.test(k))) return did(() => startDraft('type', k)); return false;
}
/** Keys while a cell is typed into, in the cell itself or in the bar above. */
export function draftKey(e: React.KeyboardEvent<HTMLTextAreaElement>, bar: boolean): boolean {
  const d = get().draft; if (!d || e.nativeEvent.isComposing) return false; const k = e.key, way = ARROWS[k], did = (f: () => void) => { e.preventDefault(); f(); return true; };
  if (k === 'Enter' && e.altKey) return did(() => { const el = e.currentTarget, a = el.selectionStart, b = el.selectionEnd; set({ draft: { ...d, how: 'edit', t: `${d.t.slice(0, a)}\n${d.t.slice(b)}`, at: a + 1, slot: undefined } }); }); if (k === 'Enter' && (e.ctrlKey || e.metaKey)) return did(() => commit(true));
  if (k === 'Enter') return did(() => { if (commit()) pass(e.shiftKey ? -1 : 1, 0); }); if (k === 'Tab') return did(() => { if (commit()) pass(0, e.shiftKey ? -1 : 1); }); if (k === 'Escape') return did(drop); if (k === 'F2') return did(() => set({ draft: { ...d, how: d.how === 'edit' ? 'type' : 'edit' } })); if (k === 'F4') return did(pin);
  if (way && (d.slot || d.how === 'type') && !bar && !e.altKey) { if (pointing()) return did(() => pointBy(way[0], way[1], e.shiftKey, e.ctrlKey || e.metaKey)); if (d.how === 'type' && !e.shiftKey) return did(() => { if (commit()) go(way[0], way[1], { jump: e.ctrlKey || e.metaKey }); }); } return false;
}
export const inPicks = (r: number, c: number) => picks().some((s) => inSpan(s, r, c));
