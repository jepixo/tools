import { uid, type Cell, type Doc, type Field, type Mark, type Node, type Page, type Rule, type RuleKind, type Span, type TableNode } from '../model';
import { docBook } from '../book';
import { onPage, setHome } from '../../tools/media/links';
import { carried, colName, value } from '../sheet/formula';
import { isDate } from '../sheet/format';
import { NONE, ruleId, sheetNode, sheetPage } from '../sheet/make';
import { shortDate, typed } from '../sheet/typed';
import { all, at, EMU, kid, kids, natural, num, stand, themeOf, tinted, unpack, yes, type Pack, type Part } from './ooxml';
import { docOf, nearest, notes } from './kit';
import { pictureOf } from './writing';

/** Spreadsheets of Excel. Each sheet becomes a page that is one endless table. */
const DATE = shortDate();
/** Number formats that a file only names by number. */
const BUILT: Record<number, string> = { 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 5: '"$"#,##0;\\-"$"#,##0', 6: '"$"#,##0;[Red]\\-"$"#,##0', 7: '"$"#,##0.00;\\-"$"#,##0.00', 8: '"$"#,##0.00;[Red]\\-"$"#,##0.00', 9: '0%', 10: '0.00%', 11: '0.00E+00', 12: '# ?/?', 13: '# ??/??', 14: DATE, 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 18: 'h:mm AM/PM', 19: 'h:mm:ss AM/PM', 20: 'h:mm', 21: 'h:mm:ss', 22: `${DATE} h:mm`, 37: '#,##0;(#,##0)', 38: '#,##0;[Red](#,##0)', 39: '#,##0.00;(#,##0.00)', 40: '#,##0.00;[Red](#,##0.00)', 41: '#,##0;-#,##0;"-"', 42: '"$"#,##0;-"$"#,##0;"-"', 43: '#,##0.00;-#,##0.00;"-"', 44: '"$"#,##0.00;-"$"#,##0.00;"-"', 45: 'mm:ss', 46: '[h]:mm:ss', 47: 'mm:ss.0', 48: '##0.0E+0', 49: '@' };
const INKS = '000000 ffffff ff0000 00ff00 0000ff ffff00 ff00ff 00ffff'.split(' '), INDEXED = [...INKS, ...INKS, ...'800000 008000 000080 808000 800080 008080 c0c0c0 808080 9999ff 993366 ffffcc ccffff 660066 ff8080 0066cc ccccff 000080 ff00ff ffff00 00ffff 800080 800000 008080 0000ff 00ccff ccffff ccffcc ffff99 99ccff ff99cc cc99ff ffcc99 3366ff 33cccc 99cc00 ffcc00 ff9900 ff6600 666699 969696 003366 339966 003300 333300 993300 993366 333399 333333'.split(' ')];
const ORDER = ['lt1', 'dk1', 'lt2', 'dk2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink'];
const WIDTH: Record<string, string> = { hair: '0.5 dot', thin: '0.75', medium: '1.5', thick: '2.25', double: '2.25', dotted: '0.75 dot', dashed: '0.75 dash', dashDot: '0.75 dash', dashDotDot: '0.75 dash', mediumDashed: '1.5 dash', mediumDashDot: '1.5 dash', mediumDashDotDot: '1.5 dash', slantDashDot: '1.5 dash' };
type Look = Omit<Cell, 't' | 'marks'>;
/** "B2:D9" as a stretch of cells. Whole rows and columns reach to `far`. */
export function spanOf(a: string, far: [number, number] = [1048576, 16384]): Span | null {
  const one = (s: string) => /^\$?([A-Z]{1,3})?\$?(\d+)?$/i.exec(s.trim()), [x, y] = a.replace(/^.*!/, '').split(':'), p = one(x), q = y === undefined ? p : one(y); if (!p || !q || (!p[1] && !p[2])) return null;
  const col = (s: string) => [...s.toUpperCase()].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1, r0 = p[2] ? +p[2] - 1 : 0, r1 = q[2] ? +q[2] - 1 : far[0] - 1, c0 = p[1] ? col(p[1]) : 0, c1 = q[1] ? col(q[1]) : far[1] - 1;
  return [Math.min(r0, r1), Math.min(c0, c1), Math.abs(r1 - r0) + 1, Math.abs(c1 - c0) + 1];
}
const spans = (s: string) => s.trim().split(/\s+/).map((x) => spanOf(x)).filter((x) => x !== null);
const plain = (t: string) => t.replace(/_x([0-9A-F]{4})_/gi, (_, h: string) => { const c = String.fromCharCode(parseInt(h, 16)); return c === '\r' ? '' : c; }).replace(/\r\n?/g, '\n');

interface List { name: string; sheet: string; span: Span; cols: string[]; foot: number; head: number }
interface Name { name: string; is: string; only?: number; field?: boolean }
/** Every bit of a formula that is not inside words or the name of a sheet. */
const BITS = /"(?:[^"]|"")*"|'(?:[^']|'')*'!?|\[[^\]]*\][^\s!+\-*/^&=<>(),;]*!|[A-Za-z_\\\u0080-\uffff][\w.\\?\u0080-\uffff]*!?|[^]/g;
/** Names and the columns of tables are written out as plain cells, so that a formula says itself what it points to. */
function plainly(f: string, sheet: number, lists: List[], names: Name[], here: string, row: number, deep = 0): string {
  if (/_xlfn\.SINGLE|\[/.test(f)) f = f.replace(/_xlfn\.SINGLE\(/g, '(');
  let out = '', i = 0; const quoted = (s: string) => (s === here ? '' : /^[A-Za-z_]\w*$/.test(s) ? `${s}!` : `'${s.replace(/'/g, "''")}'!`);
  while (i < f.length) {
    BITS.lastIndex = i; const m = BITS.exec(f)!, w = m[0]; i += w.length; if (!/^[A-Za-z_\\\u0080-\uffff]/.test(w) && !(w === '[' || /^\[/.test(w))) { out += w; continue; } if (w.endsWith('!')) { const n = /^[A-Za-z_]\w*/.exec(f.slice(i)), own = n && names.find((x) => x.only !== undefined && x.name.toLowerCase() === n[0].toLowerCase()); if (own && f[i + n[0].length] !== '(') { out += /^\$?[A-Z]+\$?\d/i.test(own.is) ? w + own.is : `(${own.is})`; i += n[0].length; } else out += w; continue; }
    const l = f[i] === '[' ? lists.find((x) => x.name.toLowerCase() === w.toLowerCase()) : w[0] === '[' ? lists.find((x) => x.sheet === here && row >= x.span[0] && row < x.span[0] + x.span[2]) : undefined;
    if (l) {
      if (w[0] === '[') i -= w.length; let k = i, d = 0; do { if (f[k] === "'") k++; else if (f[k] === '[') d++; else if (f[k] === ']') d--; k++; } while (d && k < f.length); const body = f.slice(i + 1, k - 1).trim(); i = k;
      const say = (s: string) => s.replace(/'(.)/g, '$1').trim().toLowerCase(), bits = /^(@\s*)?\[/.test(body) ? [...body.matchAll(/\[((?:'.|[^\]'])*)\]/g)].map((x) => x[1]) : body.replace(/^@/, '') ? [body.replace(/^@/, '')] : [], area = bits.filter((x) => x.startsWith('#')).map((x) => x.toLowerCase()), cs = bits.filter((x) => !x.startsWith('#')).map((x) => l.cols.findIndex((c) => c.toLowerCase() === say(x))), [r, c, h, wide] = l.span;
      const a = cs.length ? c + Math.min(...cs) : c, b = cs.length ? c + Math.max(...cs) : c + wide - 1, own = body.startsWith('@') || area.includes('#this row'), top = own ? row : area.includes('#all') || area.includes('#headers') ? r : area.includes('#totals') && !area.includes('#data') ? r + h - 1 : r + l.head, end = own ? row : area.includes('#all') || area.includes('#totals') ? r + h - 1 : area.includes('#headers') && !area.includes('#data') ? r : r + h - 1 - l.foot;
      if (cs.includes(-1)) out += '#REF!'; else { const p = `$${colName(a)}${own ? '' : '$'}${top + 1}`, q = `$${colName(b)}${own ? '' : '$'}${end + 1}`; out += quoted(l.sheet) + (p === q ? p : `${p}:${q}`); } continue;
    }
    const n = f[i] === '(' ? undefined : names.find((x) => x.only === sheet && x.name.toLowerCase() === w.toLowerCase()) ?? names.find((x) => x.only === undefined && x.name.toLowerCase() === w.toLowerCase());
    if (!n || n.field || deep > 5) { out += w; continue; } const is = plainly(n.is, sheet, lists, names, here, row, deep + 1); out += /^(?:(?:'[^']+'|\w+)!)?\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?$/i.test(is) ? is : `(${is})`;
  }
  return out;
}

/** What the styles of a file say, each looked up once. */
class Styles {
  readonly fonts: Element[]; readonly xfs: Look[]; readonly dxfs: Element[]; readonly font: string; readonly size: number; readonly own: string; readonly digit: number; private fmts = new Map<number, string>(); private inks: string[];
  constructor(private p: Part | null, readonly theme: ReturnType<typeof themeOf>) {
    const x = p?.xml.documentElement; this.inks = kids(kid(x, 'colors', 'indexedColors')).map((e) => (at(e, 'rgb') ?? '').slice(-6)); if (!this.inks.length) this.inks = INDEXED;
    kids(kid(x, 'numFmts')).forEach((e) => this.fmts.set(num(e, 'numFmtId') ?? 0, at(e, 'formatCode') ?? 'General')); this.fonts = kids(kid(x, 'fonts')); this.dxfs = kids(kid(x, 'dxfs')); const f = this.fonts[num(kids(kid(x, 'cellStyleXfs'))[0], 'fontId') ?? 0];
    this.font = this.family(f) ?? 'Carlito'; this.size = num(kid(f, 'sz'), 'val') ?? 11; this.own = this.ink(kid(f, 'color')) ?? '#000000'; this.digit = Math.round((7 * this.size) / 11);
    const fills = kids(kid(x, 'fills')), lines = kids(kid(x, 'borders')); this.xfs = kids(kid(x, 'cellXfs')).map((e) => ({ ...this.words(this.fonts[num(e, 'fontId') ?? 0]), ...this.body(fills[num(e, 'fillId') ?? 0]), ...this.edges(lines[num(e, 'borderId') ?? 0]), ...this.stands(kid(e, 'alignment')), ...this.number(num(e, 'numFmtId') ?? 0) }));
  }
  family(f?: Element) { const s = at(kid(f, 'scheme'), 'val'), n = at(kid(f, 'name'), 'val') ?? (s === 'major' ? this.theme.major : s ? this.theme.minor : undefined); return n ? stand(n) ?? nearest(n) : undefined; }
  ink(e?: Element): string | undefined {
    if (!e || at(e, 'auto') === '1') return undefined; const t = num(e, 'theme'), i = num(e, 'indexed'), rgb = at(e, 'rgb'); const h = rgb ? `#${rgb.slice(-6)}` : t !== undefined ? this.theme.colours[ORDER[t]] : i !== undefined && i < 64 && this.inks[i] ? `#${this.inks[i]}` : undefined;
    return h && tinted(h.toLowerCase(), num(e, 'tint') ?? 0).toLowerCase();
  }
  words(f?: Element, base = true): Look {
    if (!f) return {}; const o: Look = {}, n = this.family(f), s = num(kid(f, 'sz'), 'val'), c = this.ink(kid(f, 'color')), b = yes(kid(f, 'b')), i = yes(kid(f, 'i')), u = kid(f, 'u'), k = yes(kid(f, 'strike'));
    if (n && n !== this.font) o.font = n; if (s && s !== this.size) o.size = s; if (c && (!base || c !== '#000000')) o.color = c; if (b !== undefined && (b || !base)) o.bold = b; if (i) o.italic = true; if (u && at(u, 'val') !== 'none') o.underline = true; if (k) o.strike = true; return o;
  }
  body(f?: Element, dxf = false): Look {
    const p = kid(f, 'patternFill'), g = kid(f, 'gradientFill'); if (g) { const c = this.ink(kid(kids(g, 'stop')[0], 'color')); return c ? { fill: c } : {}; } const t = at(p, 'patternType'); if (!p || t === 'none' || (!t && !dxf)) return {};
    const a = this.ink(kid(p, 'fgColor')), b = this.ink(kid(p, 'bgColor')); if (dxf) { const c = b ?? a; return c ? { fill: c } : {}; } if (t === 'solid') return a ? { fill: a } : {}; notes.add('Patterns behind cells are shown as plain colours.'); return { fill: b ?? (t === 'gray125' || t === 'gray0625' ? '#eeeeee' : a ?? '#cccccc') };
  }
  edges(b?: Element): Look { const l = ['top', 'right', 'bottom', 'left'].map((k) => { const e = kid(b, k) ?? kid(b, k === 'left' ? 'start' : k === 'right' ? 'end' : '-'), w = WIDTH[at(e, 'style') ?? '']; return w ? `${w} ${this.ink(kid(e, 'color')) ?? '#000000'}` : null; }); return l.some(Boolean) ? { edge: l } : {}; }
  stands(a?: Element): Look {
    if (!a) return {}; const o: Look = {}, h = at(a, 'horizontal'), v = at(a, 'vertical'), i = num(a, 'indent'); if (h === 'left' || h === 'right' || h === 'justify') o.align = h; else if (h === 'center' || h === 'centerContinuous') o.align = 'center'; else if (h === 'distributed') o.align = 'justify';
    if (v === 'top') o.valign = 'top'; else if (v === 'center' || v === 'distributed' || v === 'justify') o.valign = 'middle'; if (at(a, 'wrapText') === '1' || at(a, 'wrapText') === 'true') o.wrap = true; if (i) o.indent = i; if (num(a, 'textRotation')) notes.add('Turned words in cells stand level.'); return o;
  }
  number(id: number): Look { const f = this.fmts.get(id) ?? BUILT[id]; return f && f !== 'General' ? { num: f } : {}; }
  /** The look that a rule gives to cells. */
  given(i?: number): NonNullable<Rule['look']> { const d = i === undefined ? undefined : this.dxfs[i], { bold, italic, underline, strike, color } = this.words(kid(d, 'font'), false), f = this.body(kid(d, 'fill'), true); return JSON.parse(JSON.stringify({ bold, italic, underline, strike, color, ...f })) as NonNullable<Rule['look']>; }
}

type Words = { t: string; marks?: Mark[] };
/** Words of a cell, with those stretches that look different. */
function wordsOf(e: Element, st: Styles): Words {
  const runs = kids(e, 'r'); if (!runs.length) return { t: plain(kid(e, 't')?.textContent ?? '') }; let t = ''; const marks: Mark[] = [];
  for (const r of runs) { const s = plain(kid(r, 't')?.textContent ?? ''), pr = kid(r, 'rPr'), a = t.length; t += s; if (!pr || !s) continue; const f = at(kid(pr, 'rFont'), 'val'), z = num(kid(pr, 'sz'), 'val'), up = at(kid(pr, 'vertAlign'), 'val'), u = kid(pr, 'u'), m: Mark = { a, b: t.length }, n = f && (stand(f) ?? nearest(f)); if (n && n !== st.font) m.font = n; m.weight = yes(kid(pr, 'b')) ? 700 : 400; if (yes(kid(pr, 'i'))) m.italic = true; if (u && at(u, 'val') !== 'none') m.underline = true; if (yes(kid(pr, 'strike'))) m.strike = true; const c = st.ink(kid(pr, 'color')); if (c) m.fill = c; if (up === 'superscript') { m.up = 0.35; m.k = 0.65; } else if (up === 'subscript') { m.up = -0.15; m.k = 0.65; } else if (z && z !== st.size) m.k = z / st.size; marks.push(m); }
  return { t, marks: marks.length ? marks : undefined };
}
/** Words that would be taken for a number or a formula are told to stay words. */
const mute = (t: string) => t !== '' && (/^[='#]|\{\{/.test(t) || /^(true|false)$/i.test(t.trim()) || (t.trim() !== '' && /^[-+]?[\d.,]+(?:e[-+]?\d+)?%?$/i.test(t.trim())));

const TINT = (h: string, t: number) => tinted(h, t);
/** How the styles that tables come with look. */
function styled(name: string | undefined, th: Styles, e: Element | undefined): ((r: number, c: number, rows: number, cols: number, head: number, foot: number) => Look) | null {
  const m = /^TableStyle(Light|Medium|Dark)(\d+)$/.exec(name ?? ''); if (!m) return null; const k = +m[2], a = (k - 1) % 7, ink = a ? th.theme.colours[`accent${a}`] ?? '#4472c4' : '#000000', pale = a ? TINT(ink, 0.8) : '#d9d9d9', mid = a ? TINT(ink, 0.4) : '#a6a6a6', set = Math.floor((k - 1) / 7), rowsOn = at(e, 'showRowStripes') !== '0', colsOn = at(e, 'showColumnStripes') === '1', first = at(e, 'showFirstColumn') === '1', last = at(e, 'showLastColumn') === '1';
  const line = (c: string, w = '0.75') => `${w} ${c}`;
  return (r, c, rows, cols, head, foot) => {
    const isHead = r < head, isFoot = r >= rows - foot, odd = (r - head) % 2 === 0, o: Look = {}, band = !isHead && !isFoot && ((rowsOn && odd) || (colsOn && c % 2 === 0)), side = (first && !c) || (last && c === cols - 1), end = r === rows - 1;
    if (isHead || isFoot || side) o.bold = true;
    if (m[1] === 'Light') { if (!set) { if (isHead) o.edge = [line(ink), null, line(ink), null]; else if (end) o.edge = [null, null, line(ink), null]; if (band) o.fill = pale; if (a) o.color = TINT(ink, -0.25); } else if (set === 1) { if (isHead) { o.fill = ink; o.color = '#ffffff'; } o.edge = [line(ink), c === cols - 1 ? line(ink) : null, end ? line(ink) : null, c ? null : line(ink)]; } else { o.edge = [line(ink), line(ink), line(ink, isHead ? '1.5' : '0.75'), line(ink)]; if (band) o.fill = pale; } }
    else if (m[1] === 'Medium') { if (!set) { if (isHead) { o.fill = ink; o.color = '#ffffff'; } else if (band) o.fill = pale; o.edge = [line(mid), c === cols - 1 ? line(mid) : null, line(mid), c ? null : line(mid)]; } else if (set === 1) { if (isHead || isFoot || side) { o.fill = ink; o.color = '#ffffff'; } else o.fill = band ? TINT(a ? ink : '#808080', 0.6) : pale; o.edge = Array(4).fill(line('#ffffff')); } else if (set === 2) { if (isHead || side) { o.fill = ink; o.color = '#ffffff'; } else if (band) o.fill = '#d9d9d9'; if (isHead) o.edge = [line('#000000', '1.5'), null, line('#000000', '1.5'), null]; else if (end) o.edge = [null, null, line('#000000', '1.5'), null]; } else { o.fill = band ? TINT(a ? ink : '#808080', 0.6) : pale; o.edge = Array(4).fill(line(mid)); } }
    else { o.color = '#ffffff'; o.fill = isHead ? '#000000' : TINT(a ? ink : '#737373', band ? -0.25 : 0); }
    return o;
  };
}

const NEVER = /_xlfn\.ANCHORARRAY|\[\d+\]|(?:\w|')+:(?:\w|')+!/;
const seconds = 1462;
const RULES: Record<string, RuleKind> = { greaterThan: '>', lessThan: '<', greaterThanOrEqual: '>=', lessThanOrEqual: '<=', equal: '=', notEqual: '<>', between: 'between', notBetween: 'outside', containsText: 'has', notContains: 'lacks', notContainsText: 'lacks', beginsWith: 'starts', endsWith: 'ends', containsBlanks: 'empty', notContainsBlanks: 'full', duplicateValues: 'twice', uniqueValues: 'once' };

interface Ground { pack: Pack; st: Styles; words: Words[]; lists: List[]; names: Name[]; old: boolean; /** What the file says each formula came to. */ came: { page: string; cells: Cell[][]; r: number; c: number; v: string; id: string }[] }
async function sheetOf(g: Ground, p: Part, name: string, no: number, state: string | undefined): Promise<Page> {
  const { st } = g, x = p.xml.documentElement, data = kids(kid(x, 'sheetData'), 'row'), view = kid(x, 'sheetViews', 'sheetView'), fp = kid(x, 'sheetFormatPr'), own = [] as Cell[][], shared = new Map<string, { f: string; r: number; c: number }>(), told: { r: number; c: number; v: string }[] = [], id = uid('t');
  const joins = kids(kid(x, 'mergeCells')).map((e) => spanOf(at(e, 'ref') ?? '')).filter((s) => s !== null), lists = g.lists.filter((l) => l.sheet === name), looks = new Map<number, Look>(); let wide = 0, last = -1;
  const colLook: (Look | undefined)[] = [], colWide: number[] = [], heights: (number | undefined)[] = [], tall: number[] = []; const tables = await Promise.all(p.rels.filter((r) => r.type === 'table').map((r) => g.pack.part(r.path)));
  const px = (w: number) => Math.trunc(((256 * w + Math.trunc(128 / st.digit)) / 256) * st.digit) * 0.75, dw = num(fp, 'defaultColWidth'), base = dw ? px(dw) : (Math.ceil(((num(fp, 'baseColWidth') ?? 8) * st.digit + 5) / 8) * 8) * 0.75, dh = num(fp, 'defaultRowHeight') ?? 15;
  for (const e of kids(kid(x, 'cols'))) { const a = (num(e, 'min') ?? 1) - 1, b = Math.min((num(e, 'max') ?? a + 1) - 1, 16383), w = at(e, 'hidden') === '1' ? 0 : num(e, 'width') !== undefined ? px(num(e, 'width')!) : base, k = num(e, 'style'), l = k ? st.xfs[k] : undefined; for (let i = a; i <= Math.min(b, a + 1023); i++) { colWide[i] = w; if (l && Object.keys(l).length) colLook[i] = l; } }
  let r = -1; const full = (k: Look | undefined) => !!k && (!!k.fill || !!k.edge);
  for (const e of data) {
    r = (num(e, 'r') ?? r + 2) - 1; const h = num(e, 'ht'); if (at(e, 'hidden') === '1') { heights[r] = 0; tall[r] = h || dh; } else if (h !== undefined && Math.abs(h - dh) > 0.01) heights[r] = h; const s = at(e, 'customFormat') === '1' ? num(e, 's') : undefined; if (s && Object.keys(st.xfs[s] ?? {}).length) looks.set(r, st.xfs[s]);
    let c = -1; const row: Cell[] = [];
    for (const k of kids(e, 'c')) {
      const ref = at(k, 'r'), q = ref ? spanOf(ref) : null; c = q ? q[1] : c + 1; const look = st.xfs[num(k, 's') ?? 0] ?? {}, type = at(k, 't') ?? 'n', v = kid(k, 'v')?.textContent ?? '', f = kid(k, 'f'); let cell: Cell | null = null;
      if (f && at(f, 't') !== 'dataTable') {
        const si = at(f, 'si'), txt = f.textContent ?? ''; let t = ''; if (at(f, 't') === 'shared' && si !== undefined) { if (txt) { const w = plainly(txt, no, g.lists, g.names, name, r); shared.set(si, { f: `=${w}`, r, c }); t = `=${w}`; } else { const m = shared.get(si); if (m) t = carried(m.f, r - m.r, c - m.c); } } else if (txt) t = `=${plainly(txt, no, g.lists, g.names, name, r)}`;
        if (t && NEVER.test(t)) { notes.add('Some formulas point into other workbooks or reach across sheets in ways that are not known here, so what they last came to stands in their place.'); t = ''; } if (t) { cell = { t, ...look }; if (cell.num === '@') delete cell.num; told.push({ r, c, v: type === 'b' ? (v === '1' ? 'TRUE' : 'FALSE') : v }); }
      }
      if (!cell) {
        if (type === 's' || type === 'inlineStr' || type === 'str') { const w: Words = type === 's' ? g.words[+v] ?? { t: '' } : type === 'str' ? { t: plain(v) } : wordsOf(kid(k, 'is')!, st); cell = { t: w.t, ...look, ...(w.marks && { marks: w.marks }) }; if (mute(w.t)) cell.num = '@'; else if (cell.num === '@' && !/\d/.test(w.t)) cell.num = '@'; }
        else if (type === 'b') cell = { t: v === '1' ? 'TRUE' : 'FALSE', ...look }; else if (type === 'e') cell = { t: v, ...look }; else if (type === 'd') cell = { ...look, ...typed(v.replace('T', ' ').replace(/Z$/, ''), look) };
        else if (v !== '') { let n = Number(v); if (g.old && isDate(look.num)) n += seconds; cell = { ...look, t: Number.isFinite(n) ? String(n) : v }; } else cell = Object.keys(look).length ? { t: '', ...look } : null;
      }
      if (cell) { row[c] = cell; if (cell.t || full(cell)) wide = Math.max(wide, c + 1); }
    }
    if (row.length) own[r] = row; if (row.some((k) => k && (k.t || full(k))) || full(looks.get(r)) || heights[r] === 0) last = r;
  }
  if (last > 200000) { notes.add('Only the first 200,000 rows of a very long sheet were read.'); last = 199999; }
  for (const j of joins) { last = Math.max(last, Math.min(j[0] + j[2] - 1, 200000)); wide = Math.max(wide, Math.min(j[1] + j[3], 1024)); } for (const l of lists) { last = Math.max(last, l.span[0] + l.span[2] - 1); wide = Math.max(wide, l.span[1] + l.span[3]); }
  /* What lies on the sheet may reach further than its words. */
  const art: { a: number[]; b?: number[]; w: number; h: number; x: number; y: number; pic: Element; part: Part }[] = [], dr = await g.pack.of(p, 'drawing');
  if (dr) for (const e of kids(dr.xml.documentElement)) {
    const pic = kid(e, 'pic'), m = (n: string) => { const k = kid(e, n); return k ? ['col', 'colOff', 'row', 'rowOff'].map((q) => Number(kid(k, q)?.textContent ?? 0)) : undefined; }, ext = kid(e, 'ext'), pos = kid(e, 'pos'); if (!pic) { if (all(e, 'chart').length || all(e, 'graphicFrame').length) notes.add('Charts are not brought in yet.'); else if (kid(e, 'sp') || kid(e, 'grpSp') || kid(e, 'cxnSp')) notes.add('Shapes drawn on a sheet are not brought in yet.'); continue; }
    const a = m('from') ?? [0, 0, 0, 0], b = m('to'); art.push({ a, b, w: (num(ext, 'cx') ?? 0) / EMU, h: (num(ext, 'cy') ?? 0) / EMU, x: (num(pos, 'x') ?? 0) / EMU, y: (num(pos, 'y') ?? 0) / EMU, pic, part: dr }); last = Math.max(last, (b ?? a)[2]); wide = Math.max(wide, Math.min(1024, (b ?? a)[0] + 1));
  }
  const nr = Math.max(100, last + 51), nc = Math.max(26, wide + 5), cols = Array.from({ length: nc }, (_, i) => colWide[i] ?? base), rows = Array.from({ length: nr }, (_, i) => heights[i] ?? (at(fp, 'zeroHeight') === '1' ? 0 : dh)), under = Array.from({ length: nc }, (_, c) => (colLook[c] ? { t: '', ...colLook[c] } : NONE)), blank = under;
  const cells: Cell[][] = rows.map((_, i) => { const o = own[i], l = looks.get(i), e = l && ({ t: '', ...l } as Cell); return !o && !e ? blank : Array.from({ length: nc }, (_x, c) => o?.[c] ?? e ?? under[c]); });
  for (const l of lists) { const q = tables.find((t) => (at(t?.xml.documentElement, 'displayName') ?? '').toLowerCase() === l.name.toLowerCase()), info = kid(q?.xml.documentElement, 'tableStyleInfo'), f = styled(at(info, 'name'), st, info); if (!f) continue; const [r0, c0, h, w] = l.span; for (let a = 0; a < h && r0 + a < nr; a++) { const row = (cells[r0 + a] = [...cells[r0 + a]]); for (let b = 0; b < w && c0 + b < nc; b++) { const was = row[c0 + b], k = f(a, b, h, w, l.head, l.foot); row[c0 + b] = { ...k, ...was, ...(was.edge && k.edge && { edge: was.edge.map((z, n) => z ?? k.edge![n]) }) }; } } }
  for (const h of kids(kid(x, 'hyperlinks'))) { const s = spanOf(at(h, 'ref') ?? ''), to = p.rel(at(h, 'id'))?.path ?? (at(h, 'location') ? `#${at(h, 'location')}` : ''), k = s && cells[s[0]]?.[s[1]]; if (k && k.t && !k.t.startsWith('=') && /^(https?|mailto|tel):/i.test(to)) cells[s[0]] = cells[s[0]].map((v, c) => (c === s[1] ? { ...v, marks: v.marks?.length ? v.marks.map((m) => ({ ...m, link: to })) : [{ a: 0, b: v.t.length, link: to }] } : v)); }
  const pane = kid(view, 'pane'), hold = pane && /^frozen/.test(at(pane, 'state') ?? '') ? { r: num(pane, 'ySplit') ?? 0, c: num(pane, 'xSplit') ?? 0 } : undefined, bare = at(view, 'showGridLines') === '0', f = kid(x, 'autoFilter') ?? tables.map((t) => kid(t?.xml.documentElement, 'autoFilter')).find((e) => kids(e, 'filterColumn').length);
  const band = f && spanOf(at(f, 'ref') ?? ''), sift: NonNullable<TableNode['sift']> = [];
  for (const e of kids(f, 'filterColumn')) { const c = (band?.[1] ?? 0) + (num(e, 'colId') ?? 0), l = kid(e, 'filters'), u = kid(e, 'customFilters'); if (l && !kids(l, 'dateGroupItem').length) sift.push({ c, has: [...kids(l, 'filter').map((y) => at(y, 'val') ?? ''), ...(at(l, 'blank') === '1' ? [''] : [])] }); else if (u) { for (const y of kids(u, 'customFilter')) { const v = at(y, 'val') ?? '', o = at(y, 'operator') ?? 'equal', w = /^(\*)?([^*?]*)(\*)?$/.exec(v); sift.push({ c, is: w && (w[1] || w[3]) ? (o === 'notEqual' ? 'lacks' : w[1] && w[3] ? 'has' : w[1] ? 'ends' : 'starts') : RULES[o] ?? '=', a: w ? w[2] : v }); } if (at(u, 'and') !== '1' && kids(u, 'customFilter').length > 1) notes.add('A filter that lets either of two things through now asks for both.'); } else notes.add('Some filters work in ways that are not known here. The rows they hid are still hidden.'); }
  const rules: (Rule & { n: number })[] = [];
  for (const cf of kids(x, 'conditionalFormatting')) { const on = spans(at(cf, 'sqref') ?? '').map(([a, b, h, w]): Span => [a, b, Math.min(h, nr - a), Math.min(w, nc - b)]).filter((s) => s[2] > 0 && s[3] > 0); if (on.length) for (const e of kids(cf, 'cfRule')) {
    const t = at(e, 'type') ?? '', q = kids(e, 'formula').map((y) => plainly(y.textContent ?? '', no, g.lists, g.names, name, on[0][0])), o: Rule & { n: number } = { id: ruleId(), at: on, is: 'formula', n: num(e, 'priority') ?? 0, look: st.given(num(e, 'dxfId')), ...(at(e, 'stopIfTrue') === '1' && { stop: true }) }, asks = (s?: string) => (s === undefined ? undefined : /^-?[\d.]+$/.test(s) ? s : /^"(?:[^"]|"")*"$/.test(s) ? s.slice(1, -1).replace(/""/g, '"') : `=${s}`);
    if (t === 'cellIs') { o.is = RULES[at(e, 'operator') ?? 'equal'] ?? '='; o.a = asks(q[0]); if (q[1] !== undefined) o.b = asks(q[1]); } else if (RULES[t]) { o.is = RULES[t]; const w = at(e, 'text'); if (w !== undefined) o.a = w; }
    else if (t === 'top10') { o.is = at(e, 'bottom') === '1' ? 'least' : 'most'; o.a = `${num(e, 'rank') ?? 10}${at(e, 'percent') === '1' ? '%' : ''}`; } else if (t === 'aboveAverage') o.is = at(e, 'aboveAverage') === '0' ? 'below' : 'above';
    else if (t === 'colorScale' || t === 'dataBar') { const w = kid(e, t), stops = kids(w, 'cfvo').map((y) => { const k = at(y, 'type'), v = at(y, 'val') ?? '0'; return k === 'min' || k === 'autoMin' ? 'min' : k === 'max' || k === 'autoMax' ? 'max' : k === 'percentile' || k === 'percent' ? `${v}%` : k === 'formula' ? `=${v}` : v; }); o.is = t === 'colorScale' ? 'scale' : 'bar'; o.inks = kids(w, 'color').map((y) => st.ink(y) ?? '#638ec6'); if (o.is === 'scale' || stops[0] !== 'min' || stops[1] !== 'max') o.stops = stops; delete o.look; }
    else if (q[0]) o.a = `=${q[0]}`; else { notes.add('Small icons in cells are not brought in.'); continue; } rules.push(o);
  } }
  rules.sort((a, b) => a.n - b.n); if (kid(x, 'dataValidations')) notes.add('Lists to choose from in cells are not brought in yet.'); if (p.rels.some((r) => r.type === 'comments' || r.type === 'threadedComment')) notes.add('Comments are not brought in.');
  const node = sheetNode(name, cells, { id, cols, rows, font: st.font, size: st.size, line: natural(st.font), joins: joins.length ? joins.filter((j) => j[0] < nr && j[1] < nc).map(([a, b, h, w]) => [a, b, Math.min(h, nr - a), Math.min(w, nc - b)] as Span) : undefined, hold: hold && (hold.r || hold.c) ? hold : undefined, band: band ?? undefined, sift: sift.length ? sift : undefined, tall: tall.length && sift.length && band ? rows.map((h, i) => (i > band[0] && i < band[0] + band[2] ? tall[i] ?? h : h)) : undefined, rules: rules.length ? rules.map(({ n: _n, ...o }) => o) : undefined, ...(bare && { stroke: null }) });
  const X = [0], Y = [0]; cols.forEach((w) => X.push(X[X.length - 1] + w)); rows.forEach((h) => Y.push(Y[Y.length - 1] + h)); const spot = (m: number[]) => [X[Math.min(nc, m[0])] + Math.min(m[1] / EMU, cols[m[0]] ?? 0), Y[Math.min(nr, m[2])] + Math.min(m[3] / EMU, rows[m[2]] ?? 0)], over: Node[] = [];
  for (const k of art) { const [a, b] = k.pic && kid(k.pic.parentElement, 'pos') ? [k.x, k.y] : spot(k.a), q = k.b && spot(k.b), w = q ? q[0] - a : k.w, h = q ? q[1] - b : k.h, blip = all(k.pic, 'blip')[0], path = k.part.rel(at(blip, 'embed'))?.path, bytes = path && (await g.pack.bytes(path)); if (!bytes || w <= 0 || h <= 0) { notes.add('Some pictures could not be read.'); continue; } const n = await pictureOf(bytes as BlobPart, path, w, h); if (!n || n.type !== 'image') continue; const cut = kid(k.pic, 'blipFill', 'srcRect'), xf = kid(k.pic, 'spPr', 'xfrm'), u = (s: string) => (num(cut, s) ?? 0) / 100000; over.push({ ...n, x: a, y: b, name: at(kid(k.pic, 'nvPicPr', 'cNvPr'), 'name') ?? 'Picture', rot: (num(xf, 'rot') ?? 0) / 60000, ...(at(xf, 'flipH') === '1' && { flipX: true }), ...(at(xf, 'flipV') === '1' && { flipY: true }), ...(cut && cut.attributes.length && { crop: { x: u('l'), y: u('t'), w: 1 - u('l') - u('r'), h: 1 - u('t') - u('b') } }) }); }
  const tint = st.ink(kid(x, 'sheetPr', 'tabColor')), page = sheetPage(node, { ...(tint && { tint }), ...(state && state !== 'visible' && { skip: true }) }); page.nodes.push(...over); for (const t of told) g.came.push({ page: page.id, cells: node.cells, ...t, id }); return page;
}

/** Asks one formula of every kind what it comes to. Where a function is not known, the value from the file stays. */
function settle(d: Doc, came: Ground['came']) {
  const known = new Map<string, boolean>(), off = setHome(() => docBook(d, 0)); let left = 0;
  try { for (const q of came) { const t = q.cells[q.r][q.c].t, said = [...new Set([...t.replace(/"(?:[^"]|"")*"/g, '').matchAll(/([A-Za-z][\w.]*)\(/g)].map((m) => m[1].toUpperCase()))].sort().join(); let fns = said; /* Without its tables a name like Stock[Qty] says nothing, so those are asked one by one. */ if (/\w\[/.test(t)) fns = t; if (!known.has(fns)) known.set(fns, !fns || onPage(q.page, () => value(t, d.fields as Field[], q.cells, undefined, true)) !== '#NAME?'); if (!known.get(fns)) { q.cells[q.r][q.c] = { ...q.cells[q.r][q.c], t: q.v }; left++; } } } finally { off(); }
  if (left) notes.add(`${left === 1 ? 'One formula uses' : `${left} formulas use`} functions or names that are not known here, so what ${left === 1 ? 'it' : 'they'} last came to stands in ${left === 1 ? 'its' : 'their'} place.`);
}

export async function readXlsx(name: string, f: Blob): Promise<Doc> {
  const pack = await unpack(f), main = await pack.main(); if (!main) throw new Error('This workbook is damaged and could not be read.'); if (/\.bin$/.test(main.path)) throw new Error('binary');
  const st = new Styles(await pack.of(main, 'styles'), themeOf(await pack.of(main, 'theme'))), sst = await pack.of(main, 'sharedStrings'), x = main.xml.documentElement, tabs = kids(kid(x, 'sheets'), 'sheet').map((e) => ({ name: at(e, 'name') ?? 'Sheet', state: at(e, 'state'), rel: main.rel(at(e, 'id')) })), parts = await Promise.all(tabs.map((t) => (t.rel?.type === 'worksheet' ? pack.part(t.rel.path) : null)));
  if (tabs.some((t) => t.rel?.type === 'chartsheet')) notes.add('Charts are not brought in yet.');
  const lists: List[] = []; for (const [i, p] of parts.entries()) for (const r of p?.rels.filter((q) => q.type === 'table') ?? []) { const t = (await pack.part(r.path))?.xml.documentElement, span = spanOf(at(t, 'ref') ?? ''); if (t && span) lists.push({ name: at(t, 'displayName') ?? '', sheet: tabs[i].name, span, cols: kids(kid(t, 'tableColumns')).map((c) => plain(at(c, 'name') ?? '')), foot: num(t, 'totalsRowCount') ?? 0, head: num(t, 'headerRowCount') ?? 1 }); }
  const names: Name[] = kids(kid(x, 'definedNames')).flatMap((e) => { const n = at(e, 'name') ?? '', is = e.textContent ?? ''; return /^_xlnm/i.test(n) || at(e, 'function') === '1' ? [] : [{ name: n, is, only: num(e, 'localSheetId') }]; });
  for (const n of names) n.field = n.only === undefined && /^[A-Za-z_]\w*$/.test(n.name) && !/#REF!/.test(n.is) && (/^(?:'(?:[^']|'')+'|\w+)!\$?[A-Z]{1,3}\$?\d+$/i.test(n.is) || /^(?:-?[\d.]+|"(?:[^"]|"")*")$/.test(n.is));
  const g: Ground = { pack, st, words: kids(sst?.xml.documentElement, 'si').map((e) => wordsOf(e, st)), lists, names, old: /^(1|true)$/.test(at(kid(x, 'workbookPr'), 'date1904') ?? ''), came: [] }, pages: Page[] = []; for (const [i, p] of parts.entries()) if (p) pages.push(await sheetOf(g, p, tabs[i].name, i, tabs[i].state)); if (!pages.length) throw new Error('This workbook has no sheets that can be read.');
  if (Object.keys(pack.zip.files).some((k) => /vbaProject\.bin$/i.test(k))) notes.add('Macros are left out.');
  const fields: Field[] = names.filter((n) => n.field).map((n) => { const v = /^"/.test(n.is) ? n.is.slice(1, -1).replace(/""/g, '"') : /!/.test(n.is) ? `=${n.is}` : n.is; return { name: n.name, type: /^"/.test(n.is) ? 'text' : 'number', value: v } as Field; }), d = docOf(name, [{ name: name.replace(/\.[^.]+$/, ''), flow: 'free', kind: 'sheet', pages }], { fields });
  settle(d, g.came); return d;
}

/** Plain lists of values, one line for each row. */
export function readCsv(name: string, t: string, tab = false, exact = false): Doc {
  let s = t.replace(/^\uFEFF/, ''), sep = tab ? '\t' : ''; const said = /^sep=(.)\r?\n/i.exec(s); if (said) { sep = said[1]; s = s.slice(said[0].length); }
  if (!sep) { const top = s.slice(0, 20000).replace(/"(?:[^"]|"")*"/g, '').split(/\r?\n/).slice(0, 30).filter(Boolean); let best = 0; sep = ','; for (const c of [',', ';', '\t', '|']) { const l = top.map((x) => x.split(c).length - 1), n = l.length ? Math.min(...l) * 100 + l.reduce((a, b) => a + b, 0) / l.length : 0; if (n > best) { best = n; sep = c; } } }
  const out: string[][] = [[]]; let i = 0; while (i < s.length) { let v = ''; if (s[i] === '"') { i++; for (;;) { const k = s.indexOf('"', i); if (k < 0) { v += s.slice(i); i = s.length; break; } v += s.slice(i, k); i = k + 1; if (s[i] !== '"') break; v += '"'; i++; } } let k = i; while (k < s.length && s[k] !== sep && s[k] !== '\n' && s[k] !== '\r') k++; v += s.slice(i, k); out[out.length - 1].push(v); i = k; if (s[i] === sep) { i++; if (i >= s.length || s[i] === '\n' || s[i] === '\r') out[out.length - 1].push(''); } if (s[i] === '\r') i++; if (s[i] === '\n') { i++; } else if (s[i - 1] !== '\r') continue; if (i < s.length) out.push([]); }
  const comma = sep === ';' && out.some((r) => r.some((v) => /^-?[\d.]*,\d+$/.test(v))), w = Math.max(1, ...out.map((r) => r.length)), cells = out.map((r) => Array.from({ length: w }, (_, c): Cell => { const v = (r[c] ?? '').replace(/\r\n?/g, '\n'); if (!v) return NONE; if (/^[-+]?0\d|^[=']/.test(v) || (/^\d{16,}$/.test(v)) || v.includes('{{')) return { t: v, num: '@' }; const k = typed(v, undefined, comma); if (exact) return { t: v, num: '@', ...(k.num && { align: 'right' }) }; return k.num ? k as Cell : { t: k.t }; }));
  const cols = Array.from({ length: Math.max(26, w + 5) }, (_, c) => (c < w ? Math.min(260, Math.max(48, 8 + 5.4 * cells.slice(0, 500).reduce((m, r) => Math.max(m, ...(r[c]?.num ? [r[c].num === '@' ? r[c].t.length : 11] : r[c].t.split('\n').map((l) => l.length))), 0))) : 48)), n = name.replace(/\.[^.]+$/, '');
  return docOf(name, [{ name: n, kind: 'sheet', pages: [sheetPage(sheetNode(n.replace(/[[\]:*?/\\]/g, ' ').slice(0, 31) || 'Sheet1', cells, { cols }))] }]);
}

/** The library stops at a cell that holds an error in an OpenDocument sheet, so such cells are passed on as words. */
async function sound(f: Blob): Promise<Uint8Array> {
  const b = new Uint8Array(await f.arrayBuffer()); if (b[0] !== 0x50 || b[1] !== 0x4b) return b;
  try { const zip = await (await import('jszip')).default.loadAsync(b), part = zip.file('content.xml'); if (!part) return b; const t = await part.async('string'), to = t.replace(/((?:office|calcext):value-type=")error"/g, '$1string"'); if (to === t) return b; zip.file('content.xml', to); return await zip.generateAsync({ type: 'uint8array' }); } catch { return b; }
}

/** Older and other workbooks go through a library that knows them, which writes them as a new one. */
export async function readBook(name: string, f: Blob): Promise<Doc> {
  const X = await import('xlsx'), w = X.read(await sound(f), { cellNF: true, cellStyles: true, cellFormula: true, cellDates: false }); if (!w.SheetNames.length) throw new Error('This workbook has no sheets that can be read.');
  const d = await readXlsx(name, new Blob([X.write(w, { bookType: 'xlsx', type: 'array', cellStyles: true, compression: false }) as ArrayBuffer])); notes.add(`From this kind of file come values${/\.ods$/i.test(name) ? ' and formulas, but no number formats,' : ', formulas and number formats, but no'} colours, fonts or lines. Save it as .xlsx to bring those too.`); return d;
}
