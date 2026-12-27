import JSZip from 'jszip';
import { docBook } from '../book';
import { assets } from '../assets';
import { boardOf, pagesOf } from '../boards';
import { cellStyle, edgeOf, joinAt, shownOf, startsOf, usedOf } from '../cells';
import { walk, type Cell, type Doc, type Field, type Mark, type Node, type Page, type Rule, type Span, type TableNode } from '../model';
import { rasterNodes } from '../render';
import { colName } from '../sheet/formula';
import { NONE } from '../sheet/make';
import { onPage, setHome } from '../../tools/media/links';
import { triggerDownload } from '../../utils/format';
import { EMU } from './ooxml';

/** Writes tables as spreadsheets: a workbook of Excel with its formulas, or plain values with commas. */
const esc = (s: string) => s.replace(/_x[0-9a-f]{4}_/gi, (m) => `_x005F${m}`).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const words = (s: string) => `<t${/^\s|\s$|\n|\s\s/.test(s) ? ' xml:space="preserve"' : ''}>${esc(s)}</t>`;
const ref = (r: number, c: number) => `${colName(c)}${r + 1}`;
const span = ([r, c, h, w]: Span) => (h === 1 && w === 1 ? ref(r, c) : `${ref(r, c)}:${ref(r + h - 1, c + w - 1)}`);
const fixed = ([r, c, h, w]: Span) => `$${colName(c)}$${r + 1}:$${colName(c + w - 1)}$${r + h}`;
const quoted = (s: string) => (/^[\p{L}_][\p{L}\p{N}_]*$/u.test(s) && !/^([a-z]{1,3}\d+|r\d*(c\d*)?|c\d*|true|false)$/i.test(s) ? s : `'${s.replace(/'/g, "''")}'`);
const argb = (c: string) => { const h = c.replace('#', ''); return `FF${(h.length === 3 ? [...h].map((x) => x + x).join('') : h.slice(0, 6)).toUpperCase()}`; };
const REAL: Record<string, string> = { Helvetica: 'Arial', Times: 'Times New Roman', Courier: 'Courier New', Carlito: 'Calibri', Caladea: 'Cambria', Arimo: 'Arial', Tinos: 'Times New Roman', Cousine: 'Courier New', Gelasio: 'Georgia' }, real = (f: string) => REAL[f] ?? f;
const ERRORS = /^#(DIV\/0!|N\/A|NAME\?|NULL!|NUM!|REF!|VALUE!)$/;

/** What Excel can reckon as well. The second list came later and has to be marked. */
const KNOWN = new Set('ABS ACOS AGGREGATE AND ASIN ATAN ATAN2 AVEDEV AVERAGE AVERAGEIF AVERAGEIFS BIN2DEC CEILING CHAR CHOOSE CLEAN CODE COLUMN COLUMNS COMBIN CONCATENATE CORREL COS COSH COUNT COUNTA COUNTBLANK COUNTIF COUNTIFS COVAR CUMIPMT CUMPRINC DATE DATEDIF DATEVALUE DAY DAYS360 DEC2BIN DEC2HEX DEGREES DOLLAR EDATE EFFECT EOMONTH EVEN EXACT EXP FACT FALSE FIND FIXED FLOOR FORECAST FV GCD GEOMEAN HARMEAN HEX2DEC HLOOKUP HOUR HYPERLINK IF IFERROR INDEX INDIRECT INT INTERCEPT IPMT IRR ISBLANK ISERR ISERROR ISEVEN ISLOGICAL ISNA ISNONTEXT ISNUMBER ISODD ISREF ISTEXT LARGE LCM LEFT LEN LN LOG LOG10 LOOKUP LOWER MATCH MAX MEDIAN MID MIN MINUTE MOD MODE MONTH MROUND N NA NETWORKDAYS NOMINAL NOT NOW NPER NPV ODD OFFSET OR PEARSON PERCENTILE PERMUT PI PMT POWER PPMT PRODUCT PROPER PV QUARTILE QUOTIENT RADIANS RAND RANDBETWEEN RANK RATE REPLACE REPT RIGHT ROMAN ROUND ROUNDDOWN ROUNDUP ROW ROWS RSQ SEARCH SECOND SIGN SIN SINH SLN SLOPE SMALL SQRT STDEV STDEVP SUBSTITUTE SUBTOTAL SUM SUMIF SUMIFS SUMPRODUCT SUMSQ T TAN TANH TEXT TIME TIMEVALUE TODAY TRANSPOSE TRIM TRUE TRUNC UPPER VALUE VAR VARP VLOOKUP WEEKDAY WEEKNUM WORKDAY XIRR XNPV YEAR YEARFRAC'.split(' '));
const LATER = new Set('BITAND BITOR BITXOR CEILING.MATH CONCAT COVARIANCE.P COVARIANCE.S DAYS FILTER FLOOR.MATH FORECAST.LINEAR FORMULATEXT IFNA IFS ISFORMULA ISOWEEKNUM MAXIFS MINIFS MODE.SNGL NUMBERVALUE PERCENTILE.INC QUARTILE.INC RANK.EQ SEQUENCE SORT SORTBY STDEV.P STDEV.S SWITCH TAKE TEXTAFTER TEXTBEFORE TEXTJOIN UNICHAR UNICODE UNIQUE VAR.P VAR.S XLOOKUP XMATCH XOR'.split(' '));
const SAME: Record<string, string> = { AVG: 'AVERAGE', MEAN: 'AVERAGE', POW: 'POWER' };
const BITS = /"(?:[^"]|"")*"|'(?:[^']|'')*'!?|#(?:DIV\/0!|N\/A|NAME\?|NULL!|NUM!|REF!|VALUE!)|\d+(?:\.\d*)?(?:e[-+]?\d+)?|[\p{L}_$][\p{L}\p{N}_.$]*!?|[^]/giu;
const PLACE = /^\$?[a-z]{1,3}\$?[1-9]\d*$/i, NAME = /^[\p{L}_][\p{L}\p{N}_.]*$/u;
interface Way { sheets: Map<string, string>; names: Set<string> }
/** The formula as Excel writes it, or nothing if it holds something that Excel does not have. */
function theirs(f: string, w: Way): string | null {
  const l = f.replace(/^=/, '').match(BITS) ?? []; let out = '';
  for (let i = 0; i < l.length; i++) {
    const t = l[i]; if (/[{}[\]]/.test(t)) { if (t === '{' && !f.includes('{{')) { out += t; continue; } if (t === '}') { out += t; continue; } return null; }
    if (t.endsWith('!') && t.length > 1 && t[0] !== '#' && t[0] !== '"') { const n = t[0] === "'" ? t.slice(1, -2).replace(/''/g, "'") : t.slice(0, -1), to = w.sheets.get(n.toLowerCase()); if (!to) return null; out += `${quoted(to)}!`; continue; }
    if (t[0] === "'" && t.length > 1) return null; if (!/^[\p{L}_$]/u.test(t)) { out += t; continue; }
    let k = i + 1; while (l[k] === ' ') k++; if (l[k] === '(') { const n = t.toUpperCase(), s = SAME[n] ?? n; if (KNOWN.has(s)) out += s; else if (LATER.has(s)) out += `_xlfn.${s === 'FILTER' || s === 'SORT' ? '_xlws.' : ''}${s}`; else return null; continue; }
    if (/^(true|false)$/i.test(t)) out += t.toUpperCase(); else if (PLACE.test(t) || (/^\$?[a-z]{1,3}$/i.test(t) && (l[i + 1] === ':' || l[i - 1] === ':')) || /^\$\d+$/.test(t)) out += t.toUpperCase(); else if (w.names.has(t.toLowerCase())) out += t; else return null;
  }
  return out;
}
/** If a formula works on many cells one by one, which Excel has to be told. */
const LOTS = /:\$?[A-Z]*\$?\d+\s*[-+*/^&=<>]|[-+*/^&=<>]\s*(?:'[^']+'!)?\$?[A-Z]+\$?\d+:|_xlfn\._xlws\.|\b(?:UNIQUE|SEQUENCE|SORTBY|TRANSPOSE|TAKE)\(/;

type Look = Omit<Cell, 't' | 'marks'>;
/** Gathers the looks of cells, each written once. */
class Styles {
  private fonts: string[] = []; private fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>']; private lines = ['<border><left/><right/><top/><bottom/><diagonal/></border>']; private nums: string[] = []; private xfs: string[] = []; private dxfs: string[] = []; private had = new Map<string, number>();
  constructor(readonly font: string, readonly size: number) { this.id({}); }
  private one(l: string[], x: string) { const i = l.indexOf(x); return i < 0 ? l.push(x) - 1 : i; }
  private type(k: Look & { up?: number }, whole: boolean) { return `${k.bold ? '<b/>' : whole ? '' : k.bold === false ? '<b val="0"/>' : ''}${k.italic ? '<i/>' : ''}${k.strike ? '<strike/>' : ''}${k.underline ? '<u/>' : ''}`; }
  id(k: Look): number {
    const key = JSON.stringify([k.font, k.size, k.bold, k.italic, k.underline, k.strike, k.color, k.fill, k.edge, k.num, k.align, k.valign, k.wrap, k.indent]), was = this.had.get(key); if (was !== undefined) return was;
    const font = this.one(this.fonts, `<font>${this.type(k, true)}<sz val="${k.size ?? this.size}"/><color rgb="${argb(k.color ?? '#000000')}"/><name val="${esc(real(k.font ?? this.font))}"/></font>`), fill = k.fill ? this.one(this.fills, `<fill><patternFill patternType="solid"><fgColor rgb="${argb(k.fill)}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
    const side = (n: string, e?: string | null) => { if (!e) return `<${n}/>`; const { w, color, dash } = edgeOf(e), s = dash ? (dash[0] === 3 ? (w >= 1.2 ? 'mediumDashed' : 'dashed') : w < 0.6 ? 'hair' : 'dotted') : w >= 2 ? 'thick' : w >= 1.2 ? 'medium' : 'thin'; return `<${n} style="${s}"><color rgb="${argb(color)}"/></${n}>`; }, e = k.edge ?? [];
    const line = k.edge ? this.one(this.lines, `<border>${side('left', e[3])}${side('right', e[1])}${side('top', e[0])}${side('bottom', e[2])}<diagonal/></border>`) : 0, num = !k.num || k.num === 'General' ? 0 : k.num === '@' ? 49 : 164 + this.one(this.nums, k.num);
    const h = k.align && (k.align === 'left' || k.align === 'right' || k.align === 'center' || k.align === 'justify') ? ` horizontal="${k.align}"` : k.indent ? ' horizontal="left"' : '', v = k.valign && k.valign !== 'bottom' ? ` vertical="${k.valign === 'middle' ? 'center' : k.valign}"` : '', a = `${h}${v}${k.wrap ? ' wrapText="1"' : ''}${k.indent ? ` indent="${Math.round(k.indent)}"` : ''}`;
    const i = this.one(this.xfs, `<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="${line}" xfId="0"${num ? ' applyNumberFormat="1"' : ''}${font ? ' applyFont="1"' : ''}${fill ? ' applyFill="1"' : ''}${line ? ' applyBorder="1"' : ''}${a ? ` applyAlignment="1"><alignment${a}/></xf>` : '/>'}`); this.had.set(key, i); return i;
  }
  rule(k: NonNullable<Rule['look']>) { const f = `${this.type(k, false)}${k.color ? `<color rgb="${argb(k.color)}"/>` : ''}`; return this.dxfs.push(`<dxf>${f ? `<font>${f}</font>` : ''}${k.fill ? `<fill><patternFill patternType="solid"><fgColor rgb="${argb(k.fill)}"/><bgColor rgb="${argb(k.fill)}"/></patternFill></fill>` : ''}</dxf>`) - 1; }
  run(m: Mark | null, k: Look, t: string) {
    if (!m) return `<r><rPr>${this.type(k, true)}<sz val="${k.size ?? this.size}"/><color rgb="${argb(k.color ?? '#000000')}"/><rFont val="${esc(real(k.font ?? this.font))}"/></rPr>${words(t)}</r>`;
    const b = m.weight === undefined ? k.bold : +m.weight >= 600, up = m.up ? `<vertAlign val="${m.up > 0 ? 'superscript' : 'subscript'}"/>` : ''; return `<r><rPr>${this.type({ bold: b, italic: m.italic ?? k.italic, strike: m.strike ?? k.strike, underline: m.underline ?? k.underline }, true)}<sz val="${+((k.size ?? this.size) * (m.up ? 1 : m.k ?? 1)).toFixed(2)}"/><color rgb="${argb(m.fill ?? k.color ?? '#000000')}"/><rFont val="${esc(real(m.font ?? k.font ?? this.font))}"/>${up}</rPr>${words(t)}</r>`;
  }
  xml() {
    const l = (n: string, x: string[]) => `<${n} count="${x.length}">${x.join('')}</${n}>`;
    return `${XML}<styleSheet xmlns="${MAIN}">${this.nums.length ? l('numFmts', this.nums.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${esc(f)}"/>`)) : ''}${l('fonts', this.fonts)}${l('fills', this.fills)}${l('borders', this.lines)}<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>${l('cellXfs', this.xfs)}<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>${l('dxfs', this.dxfs)}</styleSheet>`;
  }
}
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PACK = 'http://schemas.openxmlformats.org/package/2006';

interface Tab { name: string; n: TableNode; page: Page }
/** The tables that go into the file, each under a name that Excel takes. */
function tabsOf(d: Doc, page: string, all: boolean): Tab[] {
  const here = d.pages.find((p) => p.id === page), pages = all ? pagesOf(d, boardOf(d, page)?.id) : here ? [here] : [], out: Tab[] = [], had = new Set<string>();
  for (const p of pages) walk(p.nodes, (n) => {
    if (n.type !== 'table' || n.hidden) return; const base = (n.sheet ? p.name : n.name).replace(/[[\]:*?/\\]/g, ' ').replace(/^'+|'+$/g, '').trim().slice(0, 31) || 'Sheet'; let name = base, i = 2;
    while (had.has(name.toLowerCase())) { const e = ` ${i++}`; name = base.slice(0, 31 - e.length) + e; } had.add(name.toLowerCase()); out.push({ name, n, page: p });
  });
  return out;
}
/** The look of a cell. A table on a page has its look from the table; a spreadsheet from the cell alone. */
function lookAt(n: TableNode, r: number, c: number): Look {
  const k = n.cells[r][c]; if (n.sheet) return k; const s = cellStyle(n, r, c), e = n.stroke && n.strokeW ? `${n.strokeW} ${n.stroke}` : null;
  return { font: s.font, size: s.size, bold: +s.weight >= 600, italic: s.italic, underline: s.underline, strike: s.strike, color: s.color, fill: s.bg ?? (typeof n.fill === 'string' ? n.fill : null), align: s.align, valign: s.valign, wrap: true, num: k.num, edge: k.edge ?? (e ? [e, e, e, e] : undefined) };
}
const most = (l: number[]) => { const m = new Map<number, number>(); l.forEach((x) => x && m.set(x, (m.get(x) ?? 0) + 1)); return [...m].sort((a, b) => b[1] - a[1])[0]?.[0]; };
/** Each page asks its formulas from where it stands. */
const within = <T,>(d: Doc, run: () => T): T => { const off = setHome(() => docBook(d, 0)); try { return run(); } finally { off(); } };

const ASK: Partial<Record<Rule['is'], string>> = { '>': 'greaterThan', '<': 'lessThan', '>=': 'greaterThanOrEqual', '<=': 'lessThanOrEqual', '=': 'equal', '<>': 'notEqual', between: 'between', outside: 'notBetween' };
function ruleXml(q: Rule, i: number, st: Styles, w: Way): string {
  const [r, c] = q.at[0], a1 = ref(r, c), said = (v = '') => { if (v.startsWith('=')) return theirs(v, w); return v.trim() !== '' && Number.isFinite(Number(v)) ? v.trim() : `"${v.replace(/"/g, '""')}"`; }, x = said(q.a), y = said(q.b), end = (type: string, more: string, body: string, look = true) => `<cfRule type="${type}"${look && q.look ? ` dxfId="${st.rule(q.look)}"` : ''} priority="${i + 1}"${q.stop ? ' stopIfTrue="1"' : ''}${more}>${body}</cfRule>`, f = (s: string) => `<formula>${esc(s)}</formula>`;
  if (x === null || y === null) return ''; const text = ` text="${esc(q.a ?? '')}"`, find = `SEARCH(${x},${a1})`; let out: string;
  if (q.is === 'scale' || q.is === 'bar') { const inks = q.inks ?? [], stops = q.stops ?? (q.is === 'bar' || inks.length < 3 ? ['min', 'max'] : ['min', '50%', 'max']); const at = stops.map((s) => { const g = s.startsWith('=') ? theirs(s, w) : null; return `<cfvo type="${s === 'min' || s === 'max' ? s : g ? 'formula' : s.endsWith('%') ? 'percentile' : 'num'}"${s === 'min' || s === 'max' ? '' : ` val="${esc(g ?? s.replace('%', '').replace(/^=/, ''))}"`}/>`; }).join(''), k = q.is === 'scale' ? 'colorScale' : 'dataBar'; out = end(k, '', `<${k}>${at}${inks.slice(0, k === 'dataBar' ? 1 : stops.length).map((c0) => `<color rgb="${argb(c0)}"/>`).join('')}</${k}>`, false); }
  else if (ASK[q.is]) out = end('cellIs', ` operator="${ASK[q.is]}"`, f(x) + (q.is === 'between' || q.is === 'outside' ? f(y) : ''));
  else if (q.is === 'has') out = end('containsText', ` operator="containsText"${text}`, f(`NOT(ISERROR(${find}))`)); else if (q.is === 'lacks') out = end('notContainsText', ` operator="notContains"${text}`, f(`ISERROR(${find})`));
  else if (q.is === 'starts') out = end('beginsWith', ` operator="beginsWith"${text}`, f(`LEFT(${a1},LEN(${x}))=${x}`)); else if (q.is === 'ends') out = end('endsWith', ` operator="endsWith"${text}`, f(`RIGHT(${a1},LEN(${x}))=${x}`));
  else if (q.is === 'empty') out = end('containsBlanks', '', f(`LEN(TRIM(${a1}))=0`)); else if (q.is === 'full') out = end('notContainsBlanks', '', f(`LEN(TRIM(${a1}))>0`));
  else if (q.is === 'twice') out = end('duplicateValues', '', ''); else if (q.is === 'once') out = end('uniqueValues', '', ''); else if (q.is === 'most' || q.is === 'least') out = end('top10', `${q.a?.endsWith('%') ? ' percent="1"' : ''}${q.is === 'least' ? ' bottom="1"' : ''} rank="${Math.max(1, Math.round(parseFloat(q.a ?? '') || 10))}"`, '');
  else if (q.is === 'above' || q.is === 'below') out = end('aboveAverage', q.is === 'below' ? ' aboveAverage="0"' : '', ''); else { const g = q.a && theirs(q.a, w); if (!g) return ''; out = end('expression', '', f(g)); }
  return `<conditionalFormatting sqref="${q.at.map(span).join(' ')}">${out}</conditionalFormatting>`;
}
function filterXml(n: TableNode): string {
  if (!n.band) return ''; const cols = new Map<number, string[]>(), sift = n.sift ?? [];
  for (const q of sift) { const i = q.c - n.band[1], v = esc(q.a ?? ''), one = (o: string, t: string) => `<customFilter${o ? ` operator="${o}"` : ''} val="${t}"/>`; if (cols.has(i) && q.has) continue; const l = cols.get(i) ?? []; cols.set(i, l);
    if (q.has) l.push(`<filters${q.has.includes('') ? ' blank="1"' : ''}>${q.has.filter(Boolean).map((x) => `<filter val="${esc(x)}"/>`).join('')}</filters>`); else if (q.is === 'between') l.push(one('greaterThanOrEqual', v), one('lessThanOrEqual', esc(q.b ?? ''))); else if (q.is === 'empty') l.push(one('', '')); else if (q.is === 'full') l.push(one('notEqual', ' ')); else if (q.is === 'has') l.push(one('', `*${v}*`)); else if (q.is === 'lacks') l.push(one('notEqual', `*${v}*`)); else if (q.is === 'starts') l.push(one('', `${v}*`)); else if (q.is === 'ends') l.push(one('', `*${v}`)); else if (q.is && ASK[q.is]) l.push(one(ASK[q.is]!, v)); }
  return `<autoFilter ref="${span(n.band)}">${[...cols].filter(([, l]) => l.length).sort((a, b) => a[0] - b[0]).map(([i, l]) => `<filterColumn colId="${i}">${l[0].startsWith('<filters') ? l[0] : `<customFilters${l.length > 1 ? ' and="1"' : ''}>${l.slice(0, 2).join('')}</customFilters>`}</filterColumn>`).join('')}</autoFilter>`;
}

/** The workbook, and how many formulas had to be left as what they come to. */
export async function bookFile(d: Doc, page: string, all: boolean): Promise<{ blob: Blob; lost: number }> {
  const tabs = tabsOf(d, page, all); if (!tabs.length) throw new Error('There are no tables here to save.'); const first = tabs.find((t) => t.page.id === page) ?? tabs[0], st = new Styles(first.n.font, first.n.size), digit = Math.round((7 * st.size) / 11), zip = new JSZip(), texts = new Map<string, number>(); let lost = 0, used = 0, media = 0;
  const w: Way = { sheets: new Map(tabs.flatMap((t) => [[t.n.name.toLowerCase(), t.name], [t.name.toLowerCase(), t.name]] as [string, string][])), names: new Set(d.fields.filter((f) => NAME.test(f.name) && !PLACE.test(f.name) && !/^[rc]$/i.test(f.name)).map((f) => f.name.toLowerCase())) }; for (const t of tabs) if (t.n.sheet) w.sheets.set(t.page.name.toLowerCase(), t.name);
  const say = (x: string) => { used++; let i = texts.get(x); if (i === undefined) texts.set(x, i = texts.size); return i; }, kinds: string[] = [];
  for (const [no, { n, page: p }] of tabs.entries()) {
    const u = usedOf(n), rels: string[] = [], links: string[] = [], rows: string[] = [], dw = most(n.cols) ?? 48, dh = most(n.rows) ?? 15, wide = (x: number) => +(Math.trunc((Math.round(x / 0.75) / digit) * 256) / 256).toFixed(8), under = n.sheet ? n.cols.map((_, c) => { const k = n.cells[n.rows.length - 1]?.[c]; return k && k !== NONE && !k.t ? st.id(k) : 0; }) : n.cols.map(() => 0);
    within(d, () => onPage(p.id, () => {
      for (let r = 0; r < n.rows.length; r++) {
        const h = n.rows[r], full = n.tall?.[r], out: string[] = []; for (let c = 0; c < n.cols.length; c++) {
          const k = n.cells[r]?.[c] ?? NONE, s = k === NONE && n.sheet ? 0 : st.id(lookAt(n, r, c)), j = joinAt(n, r, c); if (!k.t || (j && (j[0] !== r || j[1] !== c))) { if (s !== under[c]) out.push(`<c r="${ref(r, c)}" s="${s}"/>`); continue; }
          let v = shownOf(n, r, c, d.fields as Field[]).v; /* A table in a document holds only words, and a plain number among them is one. */ if (!n.sheet && typeof v === 'string' && /^\s*-?(0|[1-9]\d{0,14})(\.\d+)?\s*$/.test(v)) v = +v; const at = `<c r="${ref(r, c)}"${s ? ` s="${s}"` : ''}`, f = k.t.startsWith('=') && k.num !== '@' ? theirs(k.t, w) : null; if (k.t.startsWith('=') && k.num !== '@' && f === null) lost++;
          if (f !== null) { const way = LOTS.test(f) && !j ? `<f t="array" ref="${ref(r, c)}">${esc(f)}</f>` : `<f>${esc(f)}</f>`; out.push(typeof v === 'number' ? (Number.isFinite(v) ? `${at}>${way}<v>${v}</v></c>` : `${at} t="e">${way}<v>#NUM!</v></c>`) : typeof v === 'boolean' ? `${at} t="b">${way}<v>${+v}</v></c>` : ERRORS.test(v) ? `${at} t="e">${way}<v>${v}</v></c>` : `${at} t="str">${way}<v>${esc(v)}</v></c>`); continue; }
          if (typeof v === 'number' && Number.isFinite(v)) out.push(`${at}><v>${v}</v></c>`); else if (typeof v === 'boolean') out.push(`${at} t="b"><v>${+v}</v></c>`); else if (ERRORS.test(String(v)) && k.num !== '@') out.push(`${at} t="e"><v>${v}</v></c>`);
          else {
            const t = String(v).slice(0, 32767), ms = t === k.t ? (k.marks ?? []).filter((m) => m.b > m.a && m.a < t.length) : [], link = (k.marks ?? []).find((m) => m.link)?.link; if (link && /^(https?|mailto|tel):/i.test(link)) { rels.push(`<Relationship Id="l${rels.length}" Type="${REL}/hyperlink" Target="${esc(link)}" TargetMode="External"/>`); links.push(`<hyperlink ref="${ref(r, c)}" r:id="l${rels.length - 1}"/>`); }
            const looks = ms.filter((m) => m.font || m.weight || m.italic !== undefined || m.underline !== undefined || m.strike !== undefined || m.fill || m.k || m.up); let x = words(t);
            if (looks.length) { const own = lookAt(n, r, c), cuts = [...new Set([0, t.length, ...looks.flatMap((m) => [m.a, Math.min(m.b, t.length)])])].sort((a, b) => a - b); x = cuts.slice(0, -1).map((a, i) => { const on = looks.filter((m) => m.a <= a && m.b > a); return st.run(on.length ? Object.assign({}, ...on) as Mark : null, own, t.slice(a, cuts[i + 1])); }).join(''); }
            out.push(`${at} t="s"><v>${say(x)}</v></c>`);
          }
        }
        const shut = !h, tall = shut ? full || dh : h; if (out.length || shut || Math.abs(h - dh) > 0.01) rows.push(`<row r="${r + 1}"${shut || Math.abs(tall - dh) > 0.01 ? ` ht="${+tall.toFixed(2)}" customHeight="1"` : ''}${shut ? ' hidden="1"' : ''}>${out.join('')}</row>`);
      }
    }));
    const cols: string[] = []; for (let c = 0; c < n.cols.length;) { let e = c + 1; while (e < n.cols.length && n.cols[e] === n.cols[c] && under[e] === under[c]) e++; if (n.cols[c] !== dw || under[c]) cols.push(`<col min="${c + 1}" max="${e}" width="${wide(n.cols[c] || dw)}"${under[c] ? ` style="${under[c]}"` : ''}${n.cols[c] ? '' : ' hidden="1"'} customWidth="1"/>`); c = e; }
    /* What lies on the sheet goes along as pictures. */
    const X = startsOf(n.cols), Y = startsOf(n.rows), art: string[] = [], near: string[] = []; if (n.sheet) for (const o of p.nodes) {
      if (o === n || o.hidden || o.type === 'table' || o.type === 'adjust') continue; const big = Math.max(o.w, o.h, 1), k = Math.min(4, 4000 / big, o.type === 'image' ? Math.max(1, (assets.get(o.asset)?.w ?? o.w) / Math.max(1, o.w)) : 3), q = rasterNodes([o] as Node[], d.fields, k, 0); if (!q.canvas.width || !q.canvas.height) continue; const b = await new Promise<Blob | null>((f) => q.canvas.toBlob(f, 'image/png')); if (!b) continue;
      const spot = (l: number[], x: number) => { let i = 0; while (i < l.length - 2 && l[i + 1] <= x) i++; return [i, Math.max(0, Math.round((x - l[i]) * EMU))]; }, x = Math.max(0, q.x), y = Math.max(0, q.y), [c, co] = spot(X, x), [r, ro] = spot(Y, y), id = near.length + 1; media++; zip.file(`xl/media/image${media}.png`, b); near.push(`<Relationship Id="p${id}" Type="${REL}/image" Target="../media/image${media}.png"/>`);
      art.push(`<xdr:oneCellAnchor><xdr:from><xdr:col>${c}</xdr:col><xdr:colOff>${co}</xdr:colOff><xdr:row>${r}</xdr:row><xdr:rowOff>${ro}</xdr:rowOff></xdr:from><xdr:ext cx="${Math.round(q.w * EMU)}" cy="${Math.round(q.h * EMU)}"/><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${id + 1}" name="${esc(o.name || 'Picture')}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="p${id}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${Math.round(q.w * EMU)}" cy="${Math.round(q.h * EMU)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:oneCellAnchor>`);
    }
    if (art.length) { rels.push(`<Relationship Id="d" Type="${REL}/drawing" Target="../drawings/drawing${no + 1}.xml"/>`); kinds.push(`<Override PartName="/xl/drawings/drawing${no + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`); zip.file(`xl/drawings/drawing${no + 1}.xml`, `${XML}<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${REL}">${art.join('')}</xdr:wsDr>`); zip.file(`xl/drawings/_rels/drawing${no + 1}.xml.rels`, `${XML}<Relationships xmlns="${PACK}/relationships">${near.join('')}</Relationships>`); }
    const { r: hr, c: hc } = n.hold ?? { r: 0, c: 0 }, pane = hr || hc ? `<pane${hc ? ` xSplit="${hc}"` : ''}${hr ? ` ySplit="${hr}"` : ''} topLeftCell="${ref(hr, hc)}" activePane="${hr && hc ? 'bottomRight' : hr ? 'bottomLeft' : 'topRight'}" state="frozen"/>` : '', joins = (n.joins ?? []).filter((j) => j[2] * j[3] > 1), rules = [...(n.rules ?? []).entries()].map(([i, q]) => (q.at.length ? ruleXml(q, i, st, w) : '')).join('');
    zip.file(`xl/worksheets/sheet${no + 1}.xml`, `${XML}<worksheet xmlns="${MAIN}" xmlns:r="${REL}">${p.tint && n.sheet ? `<sheetPr><tabColor rgb="${argb(p.tint)}"/></sheetPr>` : ''}<dimension ref="${span([0, 0, Math.max(1, u.rows), Math.max(1, u.cols)])}"/><sheetViews><sheetView${n.sheet && n.stroke ? '' : ' showGridLines="0"'}${tabs[no] === first ? ' tabSelected="1"' : ''} workbookViewId="0">${pane}</sheetView></sheetViews><sheetFormatPr defaultColWidth="${wide(dw)}" defaultRowHeight="${dh}"${Math.abs(dh - 15) > 0.01 ? ' customHeight="1"' : ''}/>${cols.length ? `<cols>${cols.join('')}</cols>` : ''}<sheetData>${rows.join('')}</sheetData>${filterXml(n)}${joins.length ? `<mergeCells count="${joins.length}">${joins.map((j) => `<mergeCell ref="${span([...j])}"/>`).join('')}</mergeCells>` : ''}${rules}${links.length ? `<hyperlinks>${links.join('')}</hyperlinks>` : ''}<pageMargins left="0.7" right="0.7" top="0.75" bottom="0.75" header="0.3" footer="0.3"/>${art.length ? '<drawing r:id="d"/>' : ''}</worksheet>`);
    if (rels.length) zip.file(`xl/worksheets/_rels/sheet${no + 1}.xml.rels`, `${XML}<Relationships xmlns="${PACK}/relationships">${rels.join('')}</Relationships>`);
  }
  const names = within(d, () => d.fields.filter((f) => w.names.has(f.name.toLowerCase())).map((f) => { const t = { t: f.value }, v = shownOf({ ...first.n, sheet: true, rows: [1], cols: [1], cells: [[t]], joins: undefined }, 0, 0, d.fields as Field[]).v; return `<definedName name="${esc(f.name)}">${typeof v === 'string' ? `"${esc(v.replace(/"/g, '""'))}"` : String(v).toUpperCase()}</definedName>`; })), bands = tabs.flatMap((t, i) => (t.n.band ? [`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${esc(`${quoted(t.name)}!${fixed(t.n.band)}`)}</definedName>`] : [])), shy = tabs.map((t) => !!t.n.sheet && !!t.page.skip), on = Math.max(0, shy[tabs.indexOf(first)] ? shy.indexOf(false) : tabs.indexOf(first));
  if (shy.every(Boolean)) shy[0] = false;
  zip.file('xl/workbook.xml', `${XML}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><bookViews><workbookView activeTab="${on}"/></bookViews><sheets>${tabs.map((t, i) => `<sheet name="${esc(t.name)}" sheetId="${i + 1}"${shy[i] ? ' state="hidden"' : ''} r:id="s${i + 1}"/>`).join('')}</sheets>${names.length || bands.length ? `<definedNames>${[...bands, ...names].join('')}</definedNames>` : ''}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`);
  zip.file('xl/_rels/workbook.xml.rels', `${XML}<Relationships xmlns="${PACK}/relationships">${tabs.map((_, i) => `<Relationship Id="s${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="st" Type="${REL}/styles" Target="styles.xml"/><Relationship Id="ss" Type="${REL}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`);
  zip.file('xl/styles.xml', st.xml()); zip.file('xl/sharedStrings.xml', `${XML}<sst xmlns="${MAIN}" count="${used}" uniqueCount="${texts.size}">${[...texts.keys()].map((x) => `<si>${x}</si>`).join('')}</sst>`); const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  zip.file('_rels/.rels', `${XML}<Relationships xmlns="${PACK}/relationships"><Relationship Id="w" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  zip.file('[Content_Types].xml', `${XML}<Types xmlns="${PACK}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/>${tabs.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${type}.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="${type}.sharedStrings+xml"/>${kinds.join('')}</Types>`);
  return { blob: await zip.generateAsync({ type: 'blob', mimeType: `${type}.sheet`, compression: 'DEFLATE' }), lost };
}
/** What the cells show, with commas between them. */
export function commas(d: Doc, page: string): Blob {
  const t = tabsOf(d, page, false)[0]; if (!t) throw new Error('There are no tables here to save.'); const { n } = t, u = usedOf(n), q = (s: string) => (/[",\r\n]|^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);
  const text = within(d, () => onPage(t.page.id, () => Array.from({ length: u.rows }, (_, r) => Array.from({ length: u.cols }, (_x, c) => q(shownOf(n, r, c, d.fields as Field[]).t)).join(',')).join('\r\n')));
  return new Blob([`\ufeff${text}\r\n`], { type: 'text/csv' });
}
/** Saves the tables of a canvas. Says how many formulas only this app knows. */
export async function saveSheets(d: Doc, format: 'xlsx' | 'csv', page: string, all: boolean): Promise<number> {
  let black = false; for (const p of pagesOf(d, boardOf(d, page)?.id)) walk(p.nodes, (n) => { if (n.type === 'redact' && !n.hidden) black = true; }); if (black) throw new Error('Something here is blacked out, and the words under it would stay in this kind of file. Save it as a PDF instead.');
  const name = (d.name.trim() || 'Untitled').replace(/\.(xlsx?|xlsm|csv|tsv|ods)$/i, ''); if (format === 'csv') { triggerDownload(commas(d, page), `${name}.csv`); return 0; } const { blob, lost } = await bookFile(d, page, all); triggerDownload(blob, `${name}.xlsx`); return lost;
}
