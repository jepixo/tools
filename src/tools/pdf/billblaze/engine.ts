import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import {
  type ItemDecoration,
  type LayoutModel,
  type SheetListNode,
  type SheetNode,
  type SheetTableNode,
  type SheetTextNode,
  createListNode,
  deltaToPlainText,
  uid,
} from './models';
import {
  AndFunction,
  BiStatFunction,
  IfFunction,
  MapFunction,
  NotFunction,
  OrFunction,
  SwitchFunction,
  TextAfterFunction,
  TextBeforeFunction,
  UidGeneratorFunction,
  UniStatFunction,
  UniqueFunction,
  XORFunction,
  formatExactNumber,
  numberToWords,
  splitFormulaArgs,
  stripQuotes,
} from './sheetFunctions';

/* =========================================================
   TREE HELPERS (IndexPath & Node Operations)
   ========================================================= */
export function findNodeById(root: SheetListNode, id: string): SheetNode | null {
  if (root.id === id) return root;
  for (const ch of root.children) {
    if (ch.id === id) return ch;
    if (ch.kind === 'list') {
      const found = findNodeById(ch, id);
      if (found) return found;
    } else if (ch.kind === 'table') {
      for (const row of ch.cellData) {
        for (const cell of row) {
          if (cell.item.id === id) return cell.item;
        }
      }
    }
  }
  return null;
}

export function findNodeAcrossPages(layout: LayoutModel, id: string): { node: SheetNode; pageIdx: number } | null {
  for (let i = 0; i < layout.spreadSheetList.length; i++) {
    const found = findNodeById(layout.spreadSheetList[i], id);
    if (found) return { node: found, pageIdx: i };
  }
  return null;
}

export function updateNodeInTree(
  root: SheetListNode,
  id: string,
  updater: (n: SheetNode) => SheetNode,
): SheetListNode {
  if (root.id === id) return updater(root) as SheetListNode;
  return {
    ...root,
    children: root.children.map((ch) => {
      if (ch.id === id) return updater(ch);
      if (ch.kind === 'list') return updateNodeInTree(ch, id, updater);
      if (ch.kind === 'table') {
        return {
          ...ch,
          cellData: ch.cellData.map((row) =>
            row.map((cell) =>
              cell.item.id === id ? { ...cell, item: updater(cell.item) as SheetTextNode } : cell,
            ),
          ),
        };
      }
      return ch;
    }),
  };
}

export function deleteNodeInTree(root: SheetListNode, id: string): SheetListNode {
  return {
    ...root,
    children: root.children
      .filter((ch) => ch.id !== id)
      .map((ch) => (ch.kind === 'list' ? deleteNodeInTree(ch, id) : ch)),
  };
}

export function moveNodeInTree(root: SheetListNode, id: string, delta: -1 | 1): SheetListNode {
  const idx = root.children.findIndex((c) => c.id === id);
  if (idx !== -1) {
    const target = idx + delta;
    if (target < 0 || target >= root.children.length) return root;
    const next = [...root.children];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    return { ...root, children: next };
  }
  return {
    ...root,
    children: root.children.map((c) => (c.kind === 'list' ? moveNodeInTree(c, id, delta) : c)),
  };
}

export function cloneNodeDeep(node: SheetNode, newParentId: string): SheetNode {
  if (node.kind === 'text') {
    return { ...node, id: uid('TX'), parentId: newParentId };
  }
  if (node.kind === 'sized') {
    return { ...node, id: uid('SZ'), parentId: newParentId };
  }
  if (node.kind === 'list') {
    const newId = uid('LI');
    return {
      ...node,
      id: newId,
      parentId: newParentId,
      children: node.children.map((c) => cloneNodeDeep(c, newId)),
    };
  }
  const tblId = uid('TB');
  return {
    ...node,
    id: tblId,
    parentId: newParentId,
    cellData: node.cellData.map((row) =>
      row.map((cell) => ({
        ...cell,
        id: uid('TC'),
        item: { ...cell.item, id: uid('TX'), parentId: tblId },
      })),
    ),
  };
}

export function duplicateNodeInTree(root: SheetListNode, id: string): SheetListNode {
  const idx = root.children.findIndex((c) => c.id === id);
  if (idx !== -1) {
    const cloned = cloneNodeDeep(root.children[idx], root.id);
    const next = [...root.children];
    next.splice(idx + 1, 0, cloned);
    return { ...root, children: next };
  }
  return {
    ...root,
    children: root.children.map((c) => (c.kind === 'list' ? duplicateNodeInTree(c, id) : c)),
  };
}

export function wrapNodeInList(root: SheetListNode, id: string, dir: 'vertical' | 'horizontal'): SheetListNode {
  const idx = root.children.findIndex((c) => c.id === id);
  if (idx !== -1) {
    const target = root.children[idx];
    const wrapped = createListNode(root.id, dir, [{ ...target, parentId: '' }]);
    wrapped.children[0].parentId = wrapped.id;
    const next = [...root.children];
    next[idx] = wrapped;
    return { ...root, children: next };
  }
  return {
    ...root,
    children: root.children.map((c) => (c.kind === 'list' ? wrapNodeInList(c, id, dir) : c)),
  };
}

export function unwrapListInTree(root: SheetListNode, id: string): SheetListNode {
  const idx = root.children.findIndex((c) => c.id === id && c.kind === 'list');
  if (idx !== -1) {
    const listNode = root.children[idx] as SheetListNode;
    const promoted = listNode.children.map((ch) => ({ ...ch, parentId: root.id }));
    const next = [...root.children.slice(0, idx), ...promoted, ...root.children.slice(idx + 1)];
    return { ...root, children: next };
  }
  return {
    ...root,
    children: root.children.map((c) => (c.kind === 'list' ? unwrapListInTree(c, id) : c)),
  };
}

export function collectTables(root: SheetListNode): SheetTableNode[] {
  const out: SheetTableNode[] = [];
  for (const ch of root.children) {
    if (ch.kind === 'table') out.push(ch);
    else if (ch.kind === 'list') out.push(...collectTables(ch));
  }
  return out;
}

export function collectTextNodes(root: SheetListNode): SheetTextNode[] {
  const out: SheetTextNode[] = [];
  for (const ch of root.children) {
    if (ch.kind === 'text') out.push(ch);
    else if (ch.kind === 'list') out.push(...collectTextNodes(ch));
  }
  return out;
}

export function resolveDecoration(node: SheetNode, layout: LayoutModel): ItemDecoration | null {
  if (node.kind === 'text') {
    return layout.sheetDecorationMap[node.decorationId] || node.inlineDecoration;
  }
  if (node.decorationId && layout.sheetDecorationMap[node.decorationId]) {
    return layout.sheetDecorationMap[node.decorationId];
  }
  return null;
}

/* =========================================================
   FORMULA ENGINE (SheetFunctions 1-to-1)
   ========================================================= */
function colLettersToIndex(letters: string): number {
  let idx = 0;
  const up = letters.toUpperCase();
  for (let i = 0; i < up.length; i++) {
    idx = idx * 26 + (up.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function getTableCellNumber(
  table: SheetTableNode,
  colLetters: string,
  row1Based: number,
  layout: LayoutModel,
  depth: number,
): number {
  const r = row1Based - 1;
  const c = colLettersToIndex(colLetters);
  const cell = table.cellData[r]?.[c];
  if (!cell) return 0;
  const raw = cell.item.formula
    ? evaluateFormula(cell.item.formula, layout, table, depth + 1)
    : deltaToPlainText(cell.item.deltaOps);
  const n = parseFloat(String(raw).replace(/[^0-9.-]/g, ''));
  return isNaN(n) ? 0 : n;
}

function expandRangeValues(
  rangeStr: string,
  layout: LayoutModel,
  currentTable?: SheetTableNode,
  depth = 0,
): number[] {
  const parts = rangeStr.split('!');
  let tbl = currentTable;
  let ref = rangeStr;
  if (parts.length === 2) {
    const tName = parts[0].trim();
    ref = parts[1].trim();
    for (const page of layout.spreadSheetList) {
      const found = collectTables(page).find((t) => t.name === tName);
      if (found) {
        tbl = found;
        break;
      }
    }
  }
  if (!tbl) return [];
  const m = ref.match(/^([A-Za-z]+)(\d+):([A-Za-z]+)(\d+)$/);
  if (!m) {
    const single = ref.match(/^([A-Za-z]+)(\d+)$/);
    if (single) return [getTableCellNumber(tbl, single[1], Number(single[2]), layout, depth)];
    return [];
  }
  const c1 = colLettersToIndex(m[1]);
  const r1 = Number(m[2]) - 1;
  const c2 = colLettersToIndex(m[3]);
  const r2 = Number(m[4]) - 1;
  const vals: number[] = [];
  for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) {
    for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) {
      const cell = tbl.cellData[r]?.[c];
      if (!cell) continue;
      const raw = cell.item.formula
        ? evaluateFormula(cell.item.formula, layout, tbl, depth + 1)
        : deltaToPlainText(cell.item.deltaOps);
      const n = parseFloat(String(raw).replace(/[^0-9.-]/g, ''));
      if (!isNaN(n)) vals.push(n);
    }
  }
  return vals;
}

export function evaluateFormula(
  formula: string,
  layout: LayoutModel,
  currentTable?: SheetTableNode,
  depth = 0,
): string {
  if (!formula || !formula.startsWith('=') || depth > 8) return formula;
  let expr = formula.slice(1).trim();

  const evalArg = (arg: string) => {
    const clean = arg.trim();
    if ((clean.startsWith('"') && clean.endsWith('"')) || (clean.startsWith("'") && clean.endsWith("'"))) {
      return stripQuotes(clean);
    }
    return evaluateFormula(`=${clean}`, layout, currentTable, depth + 1);
  };

  if (/^DATE\(\)$/i.test(expr)) return new Date().toLocaleDateString('en-GB');
  if (/^TIME\(\)$/i.test(expr)) return new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

  // UID(prefix?, len?)
  const uidMatch = expr.match(/^UID\(([^)]*)\)$/i);
  if (uidMatch) {
    const args = uidMatch[1].trim() ? splitFormulaArgs(uidMatch[1]) : [];
    const prefix = args[0] ? evalArg(args[0]) : 'BB';
    const len = args[1] ? Number(evalArg(args[1])) || 6 : 6;
    return UidGeneratorFunction.generate(prefix, len);
  }

  // WORDS(n) / INWORDS(n)
  const wordsMatch = expr.match(/^(?:WORDS|INWORDS)\((.+)\)$/i);
  if (wordsMatch) {
    const n = parseFloat(evalArg(wordsMatch[1]).replace(/[^0-9.-]/g, '')) || 0;
    return numberToWords(n);
  }

  // IF(cond, then, else)
  const ifMatch = expr.match(/^IF\((.+)\)$/i);
  if (ifMatch) {
    const args = splitFormulaArgs(ifMatch[1]);
    if (args.length >= 2) {
      const cond = evalArg(args[0]);
      const thenVal = evalArg(args[1]);
      const elseVal = args[2] !== undefined ? evalArg(args[2]) : '';
      return IfFunction.eval(cond, thenVal, elseVal);
    }
  }

  // SWITCH(val, k1, v1, ..., fallback?)
  const swMatch = expr.match(/^SWITCH\((.+)\)$/i);
  if (swMatch) {
    const args = splitFormulaArgs(swMatch[1]).map(evalArg);
    if (args.length >= 3) return SwitchFunction.eval(args[0], args.slice(1));
  }

  // Logic functions: AND, OR, NOT, XOR
  const logicMatch = expr.match(/^(AND|OR|NOT|XOR)\((.+)\)$/i);
  if (logicMatch) {
    const fn = logicMatch[1].toUpperCase();
    const args = splitFormulaArgs(logicMatch[2]).map(evalArg);
    if (fn === 'AND') return String(AndFunction.eval(args));
    if (fn === 'OR') return String(OrFunction.eval(args));
    if (fn === 'NOT') return String(NotFunction.eval(args[0] || ''));
    if (fn === 'XOR') return String(XORFunction.eval(args));
  }

  // String & collection functions
  const strFnMatch = expr.match(/^(UNIQUE|TEXTBEFORE|TEXTAFTER|CONCAT|UPPER|LOWER|TRIM|LEN)\((.+)\)$/i);
  if (strFnMatch) {
    const fn = strFnMatch[1].toUpperCase();
    const args = splitFormulaArgs(strFnMatch[2]).map(evalArg);
    if (fn === 'UNIQUE') return UniqueFunction.eval(args).join(', ');
    if (fn === 'TEXTBEFORE') return TextBeforeFunction.eval(args[0] || '', args[1] || '');
    if (fn === 'TEXTAFTER') return TextAfterFunction.eval(args[0] || '', args[1] || '');
    if (fn === 'CONCAT') return args.join('');
    if (fn === 'UPPER') return (args[0] || '').toUpperCase();
    if (fn === 'LOWER') return (args[0] || '').toLowerCase();
    if (fn === 'TRIM') return (args[0] || '').trim();
    if (fn === 'LEN') return String((args[0] || '').length);
  }

  // MAP(val, inMin, inMax, outMin, outMax)
  const mapMatch = expr.match(/^MAP\((.+)\)$/i);
  if (mapMatch) {
    const args = splitFormulaArgs(mapMatch[1]).map((a) => parseFloat(evalArg(a)) || 0);
    if (args.length >= 5) return formatExactNumber(MapFunction.eval(args[0], args[1], args[2], args[3], args[4]));
  }

  // UniStat aggregate functions (exact decimal math)
  expr = expr.replace(
    /\b(SUM|AVG|AVERAGE|MEAN|MIN|MAX|COUNT|MEDIAN|MODE|STDEV|VAR|PRODUCT|RANGE)\(([^)]+)\)/gi,
    (_, fn: string, arg: string) => {
      const nums = arg.split(',').flatMap((part) => {
        const p = part.trim();
        if (/[A-Za-z]+\d+/.test(p)) return expandRangeValues(p, layout, currentTable, depth);
        const n = parseFloat(p);
        return isNaN(n) ? [] : [n];
      });
      const up = fn.toUpperCase() as keyof typeof UniStatFunction;
      const impl = UniStatFunction[up];
      return impl ? formatExactNumber(impl(nums)) : '0';
    },
  );

  // BiStat functions (exact decimal math)
  expr = expr.replace(
    /\b(ADD|SUB|MUL|DIV|MOD|POW|ROUND|PCT|DISCOUNT|TAX)\(([^,)]+),\s*([^)]+)\)/gi,
    (_, fn: string, aStr: string, bStr: string) => {
      const a = parseFloat(evaluateFormula(`=${aStr.trim()}`, layout, currentTable, depth + 1)) || 0;
      const b = parseFloat(evaluateFormula(`=${bStr.trim()}`, layout, currentTable, depth + 1)) || 0;
      const up = fn.toUpperCase() as keyof typeof BiStatFunction;
      const impl = BiStatFunction[up];
      return impl ? formatExactNumber(impl(a, b)) : '0';
    },
  );

  // @fieldName references
  const allTexts = layout.spreadSheetList.flatMap(collectTextNodes);
  expr = expr.replace(/@([A-Za-z0-9_]+)/g, (_, name: string) => {
    const node = allTexts.find((t) => t.name === name);
    if (!node) return '0';
    const raw = node.formula
      ? evaluateFormula(node.formula, layout, undefined, depth + 1)
      : deltaToPlainText(node.deltaOps);
    const n = parseFloat(String(raw).replace(/[^0-9.-]/g, ''));
    return isNaN(n) ? '0' : String(n);
  });

  // table!A1 or A1 references
  expr = expr.replace(/(?:([A-Za-z0-9_]+)!)?([A-Za-z]+)(\d+)/g, (_, tName: string | undefined, col: string, rowStr: string) => {
    let tbl = currentTable;
    if (tName) {
      for (const page of layout.spreadSheetList) {
        const found = collectTables(page).find((t) => t.name === tName);
        if (found) {
          tbl = found;
          break;
        }
      }
    }
    if (!tbl) return '0';
    return String(getTableCellNumber(tbl, col, Number(rowStr), layout, depth));
  });

  if (/^[0-9+\-*/().\s]+$/.test(expr)) {
    try {
      const res = Function(`"use strict"; return (${expr});`)();
      if (typeof res === 'number' && isFinite(res)) {
        return formatExactNumber(res);
      }
    } catch {
      return '#ERR';
    }
  }
  return expr;
}

export function resolveNodeDisplay(node: SheetTextNode, layout: LayoutModel, table?: SheetTableNode): string {
  if (node.formula && node.formula.startsWith('=')) {
    return evaluateFormula(node.formula, layout, table);
  }
  return deltaToPlainText(node.deltaOps);
}

/* =========================================================
   VECTOR PDF COMPILER (pdf-lib, 1-to-1 with Decorations)
   ========================================================= */
export function parseHexColor(hex: string | null | undefined): { r: number; g: number; b: number; a: number } {
  if (!hex || hex === 'transparent') return { r: 1, g: 1, b: 1, a: 0 };
  const clean = hex.replace('#', '').trim();
  if (clean.length === 8) {
    return {
      a: parseInt(clean.slice(0, 2), 16) / 255,
      r: parseInt(clean.slice(2, 4), 16) / 255,
      g: parseInt(clean.slice(4, 6), 16) / 255,
      b: parseInt(clean.slice(6, 8), 16) / 255,
    };
  }
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0').slice(0, 6);
  const n = parseInt(full, 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, a: 1 };
}

interface FontBag {
  helvetica: PDFFont;
  helveticaBold: PDFFont;
  times: PDFFont;
  timesBold: PDFFont;
  courier: PDFFont;
  courierBold: PDFFont;
}

function pickFont(fonts: FontBag, family: string, bold: boolean): PDFFont {
  if (family === 'Times') return bold ? fonts.timesBold : fonts.times;
  if (family === 'Courier') return bold ? fonts.courierBold : fonts.courier;
  return bold ? fonts.helveticaBold : fonts.helvetica;
}

function measureNodeHeight(node: SheetNode, availW: number, layout: LayoutModel): number {
  if (node.kind === 'sized') return node.hide ? 0 : node.height;
  if (node.kind === 'text') {
    if (node.hide) return 0;
    const d = resolveDecoration(node, layout) || node.inlineDecoration;
    const text = resolveNodeDisplay(node, layout) || ' ';
    const lines = text.split(/\r?\n/);
    const lineH = d.fontSize * 1.35;
    return Math.max(22, lines.length * lineH + d.padding[0] + d.padding[1] + d.margin[0] + d.margin[1]);
  }
  if (node.kind === 'table') {
    return node.rowHeights.reduce((a, b) => a + b, 0) + 8;
  }
  if (node.direction === 'vertical') {
    return node.children.reduce((acc, ch) => acc + measureNodeHeight(ch, availW, layout), 0) + 8;
  }
  const childHeights = node.children.map((ch) => measureNodeHeight(ch, availW / Math.max(1, node.children.length), layout));
  return Math.max(24, ...childHeights) + 8;
}

function drawNodeToPdf(
  page: PDFPage,
  node: SheetNode,
  x: number,
  topY: number,
  availW: number,
  layout: LayoutModel,
  fonts: FontBag,
): number {
  if (node.kind === 'sized') return node.hide ? 0 : node.height;

  if (node.kind === 'text') {
    if (node.hide) return 0;
    const d = resolveDecoration(node, layout) || node.inlineDecoration;
    const [pt, pb, pl, pr] = d.padding;
    const [mt, mb, ml, mr] = d.margin;
    const text = resolveNodeDisplay(node, layout);
    const lines = (text || '').split(/\r?\n/);
    const lineH = d.fontSize * 1.35;
    const boxH = Math.max(22, lines.length * lineH + pt + pb);
    const bx = x + ml;
    const bw = Math.max(20, availW - ml - mr);
    const by = topY - mt - boxH;

    const bg = parseHexColor(d.decoration.color);
    const brd = d.decoration.border;
    const avgBw = Math.max(brd.top.width, brd.bottom.width, brd.left.width, brd.right.width);
    const brdC = parseHexColor(brd.top.color || brd.left.color);
    if (bg.a > 0 || avgBw > 0) {
      page.drawRectangle({
        x: bx,
        y: by,
        width: bw,
        height: boxH,
        color: bg.a > 0 ? rgb(bg.r, bg.g, bg.b) : undefined,
        opacity: bg.a > 0 ? bg.a : undefined,
        borderColor: avgBw > 0 ? rgb(brdC.r, brdC.g, brdC.b) : undefined,
        borderWidth: avgBw > 0 ? avgBw : undefined,
      });
    }

    const font = pickFont(fonts, d.fontFamily, d.fontWeight === 'bold');
    const tc = parseHexColor(d.textColor);
    lines.forEach((ln, idx) => {
      const safe = ln.replace(/[^\x20-\x7E]/g, ' ');
      const tw = font.widthOfTextAtSize(safe, d.fontSize);
      let tx = bx + pl;
      if (d.textAlign === 'center') tx = bx + (bw - tw) / 2;
      else if (d.textAlign === 'right') tx = bx + bw - pr - tw;
      const ty = topY - mt - pt - d.fontSize - idx * lineH;
      page.drawText(safe, { x: tx, y: ty, size: d.fontSize, font, color: rgb(tc.r, tc.g, tc.b) });
    });

    return boxH + mt + mb;
  }

  if (node.kind === 'table') {
    const cols = node.cellData[0]?.length || 1;
    const totalColW = node.colWidths.reduce((a, b) => a + b, 0) || cols * 100;
    const scaleX = node.expand ? availW / totalColW : 1;

    let curY = topY - 4;
    for (let r = 0; r < node.cellData.length; r++) {
      const rh = node.rowHeights[r] || 28;
      let curX = x;
      for (let c = 0; c < node.cellData[r].length; c++) {
        const cw = (node.colWidths[c] || 100) * scaleX;
        const cell = node.cellData[r][c];
        const cd = cell.item.inlineDecoration;
        const bg = parseHexColor(cd.decoration.color);
        page.drawRectangle({
          x: curX,
          y: curY - rh,
          width: cw,
          height: rh,
          color: bg.a > 0 ? rgb(bg.r, bg.g, bg.b) : undefined,
          borderColor: rgb(0.16, 0.19, 0.2),
          borderWidth: 0.75,
        });
        const val = resolveNodeDisplay(cell.item, layout, node).replace(/[^\x20-\x7E]/g, ' ');
        const font = pickFont(fonts, cd.fontFamily, cd.fontWeight === 'bold');
        const tc = parseHexColor(cd.textColor);
        page.drawText(val.slice(0, 42), {
          x: curX + 5,
          y: curY - rh / 2 - cd.fontSize * 0.35,
          size: cd.fontSize,
          font,
          color: rgb(tc.r, tc.g, tc.b),
        });
        curX += cw;
      }
      curY -= rh;
    }
    return node.rowHeights.reduce((a, b) => a + b, 0) + 8;
  }

  // SheetListNode
  const dec = resolveDecoration(node, layout);
  const [pt, pb, pl, pr] = dec ? dec.padding : [4, 4, 4, 4];
  const innerW = Math.max(20, availW - pl - pr);
  if (node.direction === 'vertical') {
    let usedH = pt;
    for (const ch of node.children) {
      usedH += drawNodeToPdf(page, ch, x + pl, topY - usedH, innerW, layout, fonts);
    }
    return usedH + pb;
  } else {
    const count = node.children.length;
    if (count === 0) return pt + pb;

    const measureChildW = (ch: SheetNode): number => {
      if (ch.kind === 'sized') return ch.width;
      if (ch.kind === 'text') {
        const d = ch.inlineDecoration;
        const font = pickFont(fonts, d.fontFamily, d.fontWeight === 'bold');
        const txt = resolveNodeDisplay(ch, layout) || '';
        const maxLineW = txt
          .split(/\r?\n/)
          .reduce((mx, ln) => Math.max(mx, font.widthOfTextAtSize(ln.replace(/[^\x20-\x7E]/g, ' '), d.fontSize)), 0);
        return Math.min(innerW, Math.max(24, maxLineW + d.padding[2] + d.padding[3] + d.margin[2] + d.margin[3] + 4));
      }
      return innerW / count;
    };

    const childWidths = node.children.map(measureChildW);
    const totalW = childWidths.reduce((a, b) => a + b, 0);

    // If total intrinsic widths exceed innerW, proportionally fit into innerW
    if (totalW > innerW) {
      const scale = innerW / totalW;
      let curX = x + pl;
      let maxH = 0;
      node.children.forEach((ch, i) => {
        const cw = childWidths[i] * scale;
        const h = drawNodeToPdf(page, ch, curX, topY - pt, cw, layout, fonts);
        if (h > maxH) maxH = h;
        curX += cw;
      });
      return maxH + pt + pb;
    }

    const free = innerW - totalW;
    let curX = x + pl;
    let gap = 0;
    if (node.mainAxisAlignment === 'center') {
      curX += free / 2;
    } else if (node.mainAxisAlignment === 'end') {
      curX += free;
    } else if (node.mainAxisAlignment === 'spaceBetween' && count > 1) {
      gap = free / (count - 1);
    } else if (node.mainAxisAlignment === 'spaceAround') {
      gap = free / count;
      curX += gap / 2;
    } else if (node.mainAxisAlignment === 'spaceEvenly') {
      gap = free / (count + 1);
      curX += gap;
    }

    let maxH = 0;
    node.children.forEach((ch, i) => {
      const cw = childWidths[i];
      const h = drawNodeToPdf(page, ch, curX, topY - pt, cw, layout, fonts);
      if (h > maxH) maxH = h;
      curX += cw + gap;
    });
    return maxH + pt + pb;
  }
}

export async function compileLayoutToPdf(layout: LayoutModel): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const fonts: FontBag = {
    helvetica: await doc.embedFont(StandardFonts.Helvetica),
    helveticaBold: await doc.embedFont(StandardFonts.HelveticaBold),
    times: await doc.embedFont(StandardFonts.TimesRoman),
    timesBold: await doc.embedFont(StandardFonts.TimesRomanBold),
    courier: await doc.embedFont(StandardFonts.Courier),
    courierBold: await doc.embedFont(StandardFonts.CourierBold),
  };

  for (let i = 0; i < layout.docPropsList.length; i++) {
    const dp = layout.docPropsList[i];
    const root = layout.spreadSheetList[i];
    const pw = dp.orientation === 'portrait' ? dp.width : dp.height;
    const ph = dp.orientation === 'portrait' ? dp.height : dp.width;
    const page = doc.addPage([pw, ph]);

    const bg = parseHexColor(dp.pageColor);
    if (bg.a > 0) {
      page.drawRectangle({ x: 0, y: 0, width: pw, height: ph, color: rgb(bg.r, bg.g, bg.b) });
    }

    const ml = dp.useIndividualMargins ? dp.marginLeft : dp.marginAll;
    const mr = dp.useIndividualMargins ? dp.marginRight : dp.marginAll;
    const mt = dp.useIndividualMargins ? dp.marginTop : dp.marginAll;

    if (root) {
      drawNodeToPdf(page, root, ml, ph - mt, Math.max(40, pw - ml - mr), layout, fonts);
    }
  }

  return doc.save();
}
