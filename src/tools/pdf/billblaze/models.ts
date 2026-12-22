/* =========================================================
   BILLBLAZE LAYOUT DESIGNER - 1-TO-1 DATA MODELS & .BBC JSON
   ========================================================= */

export type SheetTextType = 'string' | 'integer' | 'number' | 'bool' | 'date' | 'time' | 'phone';
export const SHEET_TEXT_TYPES: SheetTextType[] = ['string', 'integer', 'number', 'bool', 'date', 'time', 'phone'];

export type SheetType =
  | 'none'
  | 'taxInvoice'
  | 'billOfSupply'
  | 'creditNote'
  | 'debitNote'
  | 'proformaInvoice';

export interface PanelIndex {
  id: string;
  parentId: string;
  indexPath: number[];
  parentIndexPath: number[] | null;
}

export interface SheetItemClipBoard {
  mode: 'cut' | 'copy';
  item: SheetNode;
}

export interface RequiredText {
  name: string;
  sheetTextType: SheetTextType;
  boundItemId: string | null;
  boundIndexPath: number[];
  isOptional: boolean;
}

export interface PageFormatPreset {
  label: string;
  width: number;
  height: number;
}

export const PAGE_FORMATS: PageFormatPreset[] = [
  { label: 'A4', width: 595.28, height: 841.89 },
  { label: 'Letter', width: 612, height: 792 },
  { label: 'Legal', width: 612, height: 1008 },
  { label: 'A5', width: 419.53, height: 595.28 },
  { label: 'A3', width: 841.89, height: 1190.55 },
  { label: 'B5', width: 498.9, height: 708.66 },
  { label: 'Receipt 80mm', width: 226.77, height: 600 },
];

export interface DocumentProperties {
  pageNumber: string;
  marginAll: number;
  marginLeft: number;
  marginRight: number;
  marginTop: number;
  marginBottom: number;
  useIndividualMargins: boolean;
  orientation: 'portrait' | 'landscape';
  formatLabel: string;
  width: number;
  height: number;
  pageColor: string;
}

export interface BorderSideSpec {
  width: number;
  color: string;
}

export interface BoxShadowSpec {
  color: string;
  offsetX: number;
  offsetY: number;
  blurRadius: number;
  spreadRadius: number;
}

export interface LinearGradientSpec {
  type: 'linear';
  colors: string[];
  beginX: number;
  beginY: number;
  endX: number;
  endY: number;
}

export interface DecorationImageSpec {
  dataUrl: string;
  fit: 'cover' | 'contain' | 'fill' | 'none' | 'scaleDown';
  repeat: 'noRepeat' | 'repeat' | 'repeatX' | 'repeatY';
  opacity: number;
  scale: number;
  invertColors: boolean;
}

export interface BoxDecorationSpec {
  color: string | null;
  border: {
    left: BorderSideSpec;
    right: BorderSideSpec;
    top: BorderSideSpec;
    bottom: BorderSideSpec;
  };
  borderRadius: {
    tl: number;
    tr: number;
    bl: number;
    br: number;
  };
  boxShadow: BoxShadowSpec[];
  gradient: LinearGradientSpec | null;
  image: DecorationImageSpec | null;
}

export interface TransformSpec {
  translateX: number;
  translateY: number;
  scaleX: number;
  scaleY: number;
  rotateDeg: number;
  skewX: number;
  skewY: number;
}

export interface ItemDecoration {
  id: string;
  name: string;
  padding: [number, number, number, number];
  margin: [number, number, number, number];
  decoration: BoxDecorationSpec;
  foregroundDecoration: BoxDecorationSpec;
  alignment: [number, number];
  transform: TransformSpec;
  fontFamily:
    | 'Lexend'
    | 'LeagueSpartan'
    | 'Abril Fatface'
    | 'PressStart2P'
    | 'Silkscreen'
    | 'RedactedScript'
    | 'Helvetica'
    | 'Times'
    | 'Courier';
  fontSize: number;
  fontWeight: 'normal' | 'bold';
  italic: boolean;
  textColor: string;
  textAlign: 'left' | 'center' | 'right';
}

export interface SuperDecoration {
  id: string;
  name: string;
  itemDecorationList: string[];
}

export interface QuillAttributes {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  font?: string;
  size?: number | string;
  color?: string;
  background?: string;
  align?: 'left' | 'center' | 'right' | 'justify';
  list?: 'bullet' | 'ordered' | null;
  blockquote?: boolean;
  codeBlock?: boolean;
  script?: 'sub' | 'super' | null;
  letterSpacing?: number;
  wordSpacing?: number;
  lineHeight?: number;
  stroke?: string;
}

export interface QuillDeltaOp {
  insert: string;
  attributes?: QuillAttributes;
}

export type SheetFunctionKind =
  | 'const'
  | 'uniStat'
  | 'biStat'
  | 'columnFn'
  | 'uidGen'
  | 'dateFn'
  | 'timeFn'
  | 'ifFn';

export interface InputBlock {
  id: string;
  indexPath: number[];
  blockIndex: number[];
  isExpanded: boolean;
  useConst: boolean;
  lockMode: 0 | 1 | 2 | 3;
  fnKind?: SheetFunctionKind;
  fnName?: string;
  args?: string[];
}

export type FlexAlign = 'start' | 'center' | 'end' | 'spaceBetween' | 'spaceAround' | 'spaceEvenly';
export type CrossAlign = 'start' | 'center' | 'end' | 'stretch';

export interface SheetTextNode {
  kind: 'text';
  id: string;
  parentId: string;
  name: string;
  textType: SheetTextType;
  deltaOps: QuillDeltaOp[];
  formula: string;
  inputBlocks: InputBlock[];
  hide: boolean;
  locked: boolean;
  decorationId: string;
  inlineDecoration: ItemDecoration;
}

export interface SheetSizedNode {
  kind: 'sized';
  id: string;
  parentId: string;
  name: string;
  width: number;
  height: number;
  hide: boolean;
  decorationId: string;
}

export interface SheetTableCell {
  id: string;
  row: number;
  col: number;
  locked: boolean;
  item: SheetTextNode;
}

export interface SheetTableNode {
  kind: 'table';
  id: string;
  parentId: string;
  name: string;
  pinnedRows: number;
  pinnedColumns: number;
  expand: boolean;
  colWidths: number[];
  rowHeights: number[];
  cellData: SheetTableCell[][];
  decorationId: string;
  bgDecorationId: string;
}

export interface SheetListNode {
  kind: 'list';
  id: string;
  parentId: string;
  name: string;
  direction: 'vertical' | 'horizontal';
  mainAxisAlignment: FlexAlign;
  crossAxisAlignment: CrossAlign;
  mainAxisSize: 'max' | 'min';
  width: number;
  height: number;
  children: SheetNode[];
  decorationId: string;
}

export type SheetNode = SheetTextNode | SheetListNode | SheetTableNode | SheetSizedNode;

export interface LayoutModel {
  id: string;
  name: string;
  type: SheetType;
  createdAt: number;
  modifiedAt: number;
  docPropsList: DocumentProperties[];
  spreadSheetList: SheetListNode[];
  labelList: RequiredText[];
  sheetDecorationMap: Record<string, ItemDecoration>;
  superDecorationMap: Record<string, SuperDecoration>;
}

export const uid = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;

export function emptyBoxDecoration(overrides?: Partial<BoxDecorationSpec>): BoxDecorationSpec {
  return {
    color: null,
    border: {
      left: { width: 0, color: '#FF293132' },
      right: { width: 0, color: '#FF293132' },
      top: { width: 0, color: '#FF293132' },
      bottom: { width: 0, color: '#FF293132' },
    },
    borderRadius: { tl: 0, tr: 0, bl: 0, br: 0 },
    boxShadow: [],
    gradient: null,
    image: null,
    ...overrides,
  };
}

export function uniformBorder(width: number, color = '#FF293132') {
  return {
    left: { width, color },
    right: { width, color },
    top: { width, color },
    bottom: { width, color },
  };
}

export function defaultItemDecoration(overrides?: Partial<ItemDecoration>): ItemDecoration {
  return {
    id: uid('ID'),
    name: 'Untitled',
    padding: [4, 4, 8, 8],
    margin: [2, 2, 2, 2],
    decoration: emptyBoxDecoration({
      color: '#FFFFFFFF',
      border: uniformBorder(1, '#FF293132'),
      borderRadius: { tl: 8, tr: 8, bl: 8, br: 8 },
    }),
    foregroundDecoration: emptyBoxDecoration(),
    alignment: [0, 0],
    transform: { translateX: 0, translateY: 0, scaleX: 1, scaleY: 1, rotateDeg: 0, skewX: 0, skewY: 0 },
    fontFamily: 'Lexend',
    fontSize: 11,
    fontWeight: 'normal',
    italic: false,
    textColor: '#FF293132',
    textAlign: 'left',
    ...overrides,
  };
}

export function defaultDocProps(pageNum = 1): DocumentProperties {
  return {
    pageNumber: String(pageNum),
    marginAll: 24,
    marginLeft: 24,
    marginRight: 24,
    marginTop: 24,
    marginBottom: 24,
    useIndividualMargins: false,
    orientation: 'portrait',
    formatLabel: 'A4',
    width: 595.28,
    height: 841.89,
    pageColor: '#FFFFFFFF',
  };
}

export function deltaToPlainText(ops: QuillDeltaOp[]): string {
  return ops.map((o) => o.insert).join('').replace(/\n$/, '');
}

export function plainTextToDelta(text: string, attrs?: QuillAttributes): QuillDeltaOp[] {
  return [{ insert: text, attributes: attrs }];
}

export function createTextNode(
  parentId: string,
  opts?: {
    id?: string;
    name?: string;
    textType?: SheetTextType;
    value?: string;
    formula?: string;
    hide?: boolean;
    locked?: boolean;
    decoration?: Partial<ItemDecoration>;
    attributes?: QuillAttributes;
  },
): SheetTextNode {
  const id = opts?.id || uid('TX');
  const dec = defaultItemDecoration(opts?.decoration);
  return {
    kind: 'text',
    id,
    parentId,
    name: opts?.name || 'textField',
    textType: opts?.textType || 'string',
    deltaOps: plainTextToDelta(opts?.value ?? '', opts?.attributes),
    formula: opts?.formula ?? '',
    inputBlocks: [{ id, indexPath: [], blockIndex: [-2], isExpanded: false, useConst: true, lockMode: 0 }],
    hide: opts?.hide ?? false,
    locked: opts?.locked ?? false,
    decorationId: dec.id,
    inlineDecoration: dec,
  };
}

export function createListNode(
  parentId: string,
  direction: 'vertical' | 'horizontal' = 'vertical',
  children: SheetNode[] = [],
  overrides?: Partial<Omit<SheetListNode, 'kind' | 'parentId' | 'direction' | 'children'>>,
): SheetListNode {
  const id = overrides?.id || uid('LI');
  return {
    kind: 'list',
    id,
    parentId,
    name: overrides?.name || (direction === 'vertical' ? 'Column' : 'Row'),
    direction,
    mainAxisAlignment: overrides?.mainAxisAlignment || 'start',
    crossAxisAlignment: overrides?.crossAxisAlignment || 'stretch',
    mainAxisSize: overrides?.mainAxisSize || 'max',
    width: overrides?.width ?? 0,
    height: overrides?.height ?? 0,
    children,
    decorationId: overrides?.decorationId || '',
  };
}

export function createSizedNode(parentId: string, width = 12, height = 12): SheetSizedNode {
  return {
    kind: 'sized',
    id: uid('SZ'),
    parentId,
    name: 'Spacer',
    width,
    height,
    hide: false,
    decorationId: '',
  };
}

export function createTableNode(
  parentId: string,
  rows = 3,
  cols = 5,
  headers?: string[],
  name = 'itemSheet',
): SheetTableNode {
  const id = uid('TB');
  const cellData: SheetTableCell[][] = [];
  for (let r = 0; r < rows; r++) {
    const rowCells: SheetTableCell[] = [];
    for (let c = 0; c < cols; c++) {
      const isHeader = r === 0;
      const headerLabel = headers?.[c] ?? (isHeader ? `Col ${String.fromCharCode(65 + c)}` : '');
      rowCells.push({
        id: uid('TC'),
        row: r,
        col: c,
        locked: isHeader,
        item: createTextNode(id, {
          name: `${name}_${r}_${c}`,
          value: headerLabel,
          textType: !isHeader && c >= 2 ? 'number' : 'string',
          locked: isHeader,
          decoration: {
            padding: [4, 4, 6, 6],
            margin: [0, 0, 0, 0],
            fontSize: 10,
            fontWeight: isHeader ? 'bold' : 'normal',
            decoration: emptyBoxDecoration({
              color: isHeader ? '#FFF5F6F5' : '#FFFFFFFF',
            }),
          },
        }),
      });
    }
    cellData.push(rowCells);
  }
  return {
    kind: 'table',
    id,
    parentId,
    name,
    pinnedRows: 1,
    pinnedColumns: 0,
    expand: true,
    colWidths: Array.from({ length: cols }, () => 110),
    rowHeights: Array.from({ length: rows }, () => 30),
    cellData,
    decorationId: '',
    bgDecorationId: '',
  };
}

export function getLabelList(type: SheetType): RequiredText[] {
  const req = (name: string, sheetTextType: SheetTextType = 'string', isOptional = false): RequiredText => ({
    name,
    sheetTextType,
    boundItemId: null,
    boundIndexPath: [],
    isOptional,
  });

  switch (type) {
    case 'taxInvoice':
      return [
        req('title'),
        req('invoiceNumber'),
        req('invoiceDate', 'date'),
        req('sellerName'),
        req('sellerAddress'),
        req('sellerGSTIN'),
        req('sellerPAN', 'string', true),
        req('recipientName'),
        req('recipientAddress'),
        req('recipientGSTIN/UIN'),
        req('placeOfSupply'),
        req('state/PlaceCode', 'integer'),
        req('reverseChargeFlag', 'bool', true),
        req('e-WayBillNo', 'string', true),
        req('placeOfDelivery', 'string', true),
        req('totalPayable', 'number'),
        req('paymentTerms', 'string', true),
        req('itemSheet'),
        req('profits', 'number', true),
        req('isPaid', 'bool'),
        req('currency', 'string', true),
      ];
    case 'billOfSupply':
      return [
        req('title'),
        req('invoiceNumber'),
        req('invoiceDate', 'date'),
        req('sellerName'),
        req('sellerAddress'),
        req('sellerGSTIN'),
        req('sellerPAN', 'string', true),
        req('recipientName'),
        req('recipientAddress'),
        req('placeOfSupply'),
        req('totalPayable', 'number'),
        req('itemSheet'),
        req('isPaid', 'bool'),
      ];
    case 'creditNote':
    case 'debitNote':
      return [
        req('title'),
        req(type === 'creditNote' ? 'creditNoteNumber' : 'debitNoteNumber'),
        req(type === 'creditNote' ? 'creditNoteDate' : 'debitNoteDate', 'date'),
        req('originalInvoiceNumber'),
        req('originalInvoiceDate', 'date'),
        req('reasonForIssue'),
        req('sellerName'),
        req('sellerAddress'),
        req('sellerGSTIN'),
        req('recipientName'),
        req('recipientAddress'),
        req('placeOfSupply'),
        req('totalPayable', 'number'),
        req('itemSheet'),
        req('isPaid', 'bool'),
      ];
    case 'proformaInvoice':
      return [
        req('title'),
        req('invoiceNumber'),
        req('invoiceDate', 'date'),
        req('sellerName'),
        req('recipientName'),
        req('totalPayable', 'number'),
        req('itemSheet'),
      ];
    default:
      return [];
  }
}

export function flutterColorIntToHex8(val: unknown): string {
  if (typeof val === 'string') return val.startsWith('#') ? val : `#FF${val}`;
  if (typeof val === 'number') {
    const hex = (val >>> 0).toString(16).padStart(8, '0').toUpperCase();
    return `#${hex}`;
  }
  return '#FFFFFFFF';
}

function importBoxDecoration(raw: any): BoxDecorationSpec {
  if (!raw || typeof raw !== 'object') return emptyBoxDecoration();
  const brd = raw.border;
  const br = Array.isArray(raw.borderRadius) ? raw.borderRadius : null;
  const shadows: BoxShadowSpec[] = Array.isArray(raw.boxShadow)
    ? raw.boxShadow.map((s: any) => ({
        color: flutterColorIntToHex8(s?.color),
        offsetX: Number(s?.offset?.[0] ?? 0),
        offsetY: Number(s?.offset?.[1] ?? 0),
        blurRadius: Number(s?.blurRadius ?? 0),
        spreadRadius: Number(s?.spreadRadius ?? 0),
      }))
    : [];
  const grad = raw.gradient && raw.gradient.type === 'linear'
    ? {
        type: 'linear' as const,
        colors: (raw.gradient.colors || []).map((c: unknown) => flutterColorIntToHex8(c)),
        beginX: Number(raw.gradient.begin?.[0] ?? -1),
        beginY: Number(raw.gradient.begin?.[1] ?? 0),
        endX: Number(raw.gradient.end?.[0] ?? 1),
        endY: Number(raw.gradient.end?.[1] ?? 0),
      }
    : null;
  return {
    color: raw.color != null ? flutterColorIntToHex8(raw.color) : null,
    border: brd
      ? {
          left: { width: Number(brd.left?.width ?? 0), color: flutterColorIntToHex8(brd.left?.color ?? 0) },
          right: { width: Number(brd.right?.width ?? 0), color: flutterColorIntToHex8(brd.right?.color ?? 0) },
          top: { width: Number(brd.top?.width ?? 0), color: flutterColorIntToHex8(brd.top?.color ?? 0) },
          bottom: { width: Number(brd.bottom?.width ?? 0), color: flutterColorIntToHex8(brd.bottom?.color ?? 0) },
        }
      : emptyBoxDecoration().border,
    borderRadius: br
      ? { tl: Number(br[0] ?? 0), tr: Number(br[2] ?? 0), bl: Number(br[4] ?? 0), br: Number(br[6] ?? 0) }
      : { tl: 0, tr: 0, bl: 0, br: 0 },
    boxShadow: shadows,
    gradient: grad,
    image: null,
  };
}

function importDartNode(raw: any): SheetNode {
  if (!raw || typeof raw !== 'object') return createTextNode('root', { value: '' });
  const id = String(raw.id || uid('TX'));
  const parentId = String(raw.parentId || 'root');

  if (raw.kind === 'text' || raw.kind === 'list' || raw.kind === 'table' || raw.kind === 'sized') {
    return raw as SheetNode;
  }

  if (id.startsWith('LI-') || raw.type === 'SheetListBox' || Array.isArray(raw.sheetList)) {
    const aligns: FlexAlign[] = ['start', 'end', 'center', 'spaceBetween', 'spaceAround', 'spaceEvenly'];
    const cAligns: CrossAlign[] = ['start', 'end', 'center', 'stretch'];
    return {
      kind: 'list',
      id,
      parentId,
      name: raw.name || (raw.direction ? 'Column' : 'Row'),
      direction: raw.direction === false ? 'horizontal' : 'vertical',
      mainAxisAlignment: aligns[Number(raw.mainAxisAlignment ?? 0)] || 'start',
      crossAxisAlignment: cAligns[Number(raw.crossAxisAlignment ?? 3)] || 'stretch',
      mainAxisSize: raw.mainAxisSize === 1 ? 'min' : 'max',
      width: Number(raw.size?.[0] ?? 0),
      height: Number(raw.size?.[1] ?? 0),
      children: Array.isArray(raw.sheetList) ? raw.sheetList.map(importDartNode) : [],
      decorationId: String(raw.decorationId || ''),
    };
  }

  if (id.startsWith('TB-') || raw.type === 'SheetTableBox' || Array.isArray(raw.cellData)) {
    const cellData: SheetTableCell[][] = (raw.cellData || []).map((row: any[], rIdx: number) =>
      (row || []).map((cell: any, cIdx: number) => ({
        id: String(cell?.id || uid('TC')),
        row: rIdx,
        col: cIdx,
        locked: Boolean(cell?.locked),
        item: importDartNode(cell?.sheetItem || {}) as SheetTextNode,
      })),
    );
    const cols = cellData[0]?.length || 1;
    const rows = cellData.length || 1;
    return {
      kind: 'table',
      id,
      parentId,
      name: String(raw.name || 'itemSheet'),
      pinnedRows: Number(raw.pinnedRows ?? 1),
      pinnedColumns: Number(raw.pinnedColumns ?? 0),
      expand: raw.expand !== false,
      colWidths: Array.from({ length: cols }, (_, i) => Number(raw.columnData?.[i]?.width ?? 110)),
      rowHeights: Array.from({ length: rows }, (_, i) => Number(raw.rowData?.[i]?.height ?? 30)),
      cellData,
      decorationId: String(raw.sheetTableDecoration?.id || ''),
      bgDecorationId: String(raw.sheetTablebgDecoration?.id || ''),
    };
  }

  if (id.startsWith('SZ') || raw.type === 'SheetSizedItem') {
    return {
      kind: 'sized',
      id,
      parentId,
      name: 'Spacer',
      width: Number(raw.width ?? 12),
      height: Number(raw.height ?? 12),
      hide: Boolean(raw.hide),
      decorationId: String(raw.sizedItemDecoration || ''),
    };
  }

  const ops: QuillDeltaOp[] = Array.isArray(raw.textEditorController)
    ? raw.textEditorController.map((o: any) => ({ insert: String(o?.insert ?? ''), attributes: o?.attributes }))
    : plainTextToDelta(String(raw.value ?? ''));
  const typeIdx = Number(raw.typeIndex ?? raw.type ?? 0);
  return {
    kind: 'text',
    id,
    parentId,
    name: String(raw.name || 'textField'),
    textType: SHEET_TEXT_TYPES[typeIdx] || 'string',
    deltaOps: ops,
    formula: '',
    inputBlocks: Array.isArray(raw.inputBlocks) ? raw.inputBlocks : [],
    hide: Boolean(raw.hide),
    locked: Boolean(raw.locked),
    decorationId: String(raw.textDecoration?.id || ''),
    inlineDecoration: defaultItemDecoration(),
  };
}

export function importBbcJson(jsonStr: string): LayoutModel {
  const raw = JSON.parse(jsonStr);
  if (raw.spreadSheetList?.[0]?.kind === 'list') {
    return {
      ...raw,
      sheetDecorationMap: raw.sheetDecorationMap || {},
      superDecorationMap: raw.superDecorationMap || {},
    } as LayoutModel;
  }

  const sheetTypes: SheetType[] = ['none', 'taxInvoice', 'billOfSupply', 'creditNote', 'debitNote', 'proformaInvoice'];
  const docPropsList: DocumentProperties[] = (raw.docPropsList || []).map((dp: any, i: number) => ({
    pageNumber: String(dp?.pageNumberController ?? i + 1),
    marginAll: Number(dp?.marginAllController ?? 24),
    marginLeft: Number(dp?.marginLeftController ?? 24),
    marginRight: Number(dp?.marginRightController ?? 24),
    marginTop: Number(dp?.marginTopController ?? 24),
    marginBottom: Number(dp?.marginBottomController ?? 24),
    useIndividualMargins: Boolean(dp?.useIndividualMargins),
    orientation: dp?.orientationController === false ? 'landscape' : 'portrait',
    formatLabel: 'A4',
    width: Number(dp?.pageFormatController?.width ?? 595.28),
    height: Number(dp?.pageFormatController?.height ?? 841.89),
    pageColor: flutterColorIntToHex8(dp?.pageColor || 'FFFFFF'),
  }));

  const decMap: Record<string, ItemDecoration> = {};
  const supMap: Record<string, SuperDecoration> = {};
  for (const [k, v] of Object.entries<any>(raw.sheetDecorationMap || {})) {
    if (v?.type === 'SuperDecorationBox' || Array.isArray(v?.itemDecorationList)) {
      supMap[k] = { id: String(v.id || k), name: String(v.name || 'Super'), itemDecorationList: (v.itemDecorationList || []).map(String) };
    } else if (v?.itemDecoration) {
      const id = v.itemDecoration;
      decMap[k] = defaultItemDecoration({
        id: String(v.id || k),
        name: String(v.name || 'Untitled'),
        padding: [Number(id.padding?.[0] ?? 4), Number(id.padding?.[1] ?? 4), Number(id.padding?.[2] ?? 8), Number(id.padding?.[3] ?? 8)],
        margin: [Number(id.margin?.[0] ?? 2), Number(id.margin?.[1] ?? 2), Number(id.margin?.[2] ?? 2), Number(id.margin?.[3] ?? 2)],
        decoration: importBoxDecoration(id.decoration),
        foregroundDecoration: importBoxDecoration(id.foregroundDecoration),
      });
    }
  }

  const sheetType = sheetTypes[Number(raw.type ?? 0)] || 'none';
  return {
    id: String(raw.id || uid('LY')),
    name: String(raw.name || 'Imported.bbc'),
    type: sheetType,
    createdAt: Number(raw.createdAt || Date.now()),
    modifiedAt: Number(raw.modifiedAt || Date.now()),
    docPropsList: docPropsList.length ? docPropsList : [defaultDocProps(1)],
    spreadSheetList: (raw.spreadSheetList || []).map((s: any) => importDartNode(s) as SheetListNode),
    labelList: Array.isArray(raw.labelList)
      ? raw.labelList.map((l: any) => ({
          name: String(l.name),
          sheetTextType: SHEET_TEXT_TYPES[Number(l.sheetTextType ?? 0)] || 'string',
          boundItemId: null,
          boundIndexPath: l.indexPath?.path || [],
          isOptional: Boolean(l.isOptional),
        }))
      : getLabelList(sheetType),
    sheetDecorationMap: decMap,
    superDecorationMap: supMap,
  };
}

export function createDefaultLayout(): LayoutModel {
  const decMap: Record<string, ItemDecoration> = {};
  const supMap: Record<string, SuperDecoration> = {};

  const registerDec = (d: ItemDecoration) => {
    decMap[d.id] = d;
    return d.id;
  };

  const rootId = uid('LI');
  const headerRowId = uid('LI');

  const titleDec = defaultItemDecoration({
    name: 'Title Style',
    fontSize: 18,
    fontWeight: 'bold',
    decoration: emptyBoxDecoration({ color: null, border: uniformBorder(0) }),
  });
  registerDec(titleDec);

  const titleNode = createTextNode(headerRowId, {
    name: 'title',
    value: 'TAX INVOICE',
    decoration: titleDec,
    attributes: { bold: true, size: 18 },
  });

  const invNumNode = createTextNode(headerRowId, {
    name: 'invoiceNumber',
    value: 'INV-2026-001',
    decoration: {
      fontSize: 11,
      fontWeight: 'bold',
      textAlign: 'right',
      decoration: emptyBoxDecoration({ color: null, border: uniformBorder(0) }),
    },
    attributes: { bold: true, align: 'right' },
  });
  registerDec(invNumNode.inlineDecoration);

  const headerRow = createListNode(rootId, 'horizontal', [titleNode, invNumNode], {
    id: headerRowId,
    name: 'Header Row',
    mainAxisAlignment: 'spaceBetween',
    crossAxisAlignment: 'center',
  });

  const partyRowId = uid('LI');
  const sellerNode = createTextNode(partyRowId, {
    name: 'sellerName',
    value: 'Jepixo Studio Pvt Ltd\nBengaluru, India',
  });
  registerDec(sellerNode.inlineDecoration);

  const buyerNode = createTextNode(partyRowId, {
    name: 'recipientName',
    value: 'Client Name\nDelivery Address',
  });
  registerDec(buyerNode.inlineDecoration);

  const partyRow = createListNode(rootId, 'horizontal', [sellerNode, buyerNode], {
    id: partyRowId,
    name: 'Party Details',
    mainAxisAlignment: 'spaceBetween',
  });

  const table = createTableNode(
    rootId,
    3,
    5,
    ['Item Description', 'HSN Code', 'Quantity', 'Unit', 'Rate'],
    'itemSheet',
  );
  table.cellData[1][0].item.deltaOps = plainTextToDelta('Design & Dev');
  table.cellData[1][1].item.deltaOps = plainTextToDelta('998314');
  table.cellData[1][2].item.deltaOps = plainTextToDelta('2');
  table.cellData[1][3].item.deltaOps = plainTextToDelta('hrs');
  table.cellData[1][4].item.deltaOps = plainTextToDelta('1500');

  const totalNode = createTextNode(rootId, {
    name: 'totalPayable',
    textType: 'number',
    value: '3000',
    formula: '=SUM(itemSheet!E2:E3)',
    decoration: {
      fontSize: 13,
      fontWeight: 'bold',
      textAlign: 'right',
      decoration: emptyBoxDecoration({
        color: '#FFE8F7EE',
        border: uniformBorder(1.5, '#FF4CAF50'),
        borderRadius: { tl: 8, tr: 8, bl: 8, br: 8 },
      }),
    },
    attributes: { bold: true, align: 'right' },
  });
  registerDec(totalNode.inlineDecoration);

  const rootList = createListNode(
    'root',
    'vertical',
    [headerRow, createSizedNode(rootId, 0, 8), partyRow, createSizedNode(rootId, 0, 8), table, createSizedNode(rootId, 0, 8), totalNode],
    { id: rootId, name: 'Page 1 Root' },
  );

  const labels = getLabelList('taxInvoice').map((l) => {
    if (l.name === 'title') return { ...l, boundItemId: titleNode.id };
    if (l.name === 'invoiceNumber') return { ...l, boundItemId: invNumNode.id };
    if (l.name === 'sellerName') return { ...l, boundItemId: sellerNode.id };
    if (l.name === 'recipientName') return { ...l, boundItemId: buyerNode.id };
    if (l.name === 'itemSheet') return { ...l, boundItemId: table.id };
    if (l.name === 'totalPayable') return { ...l, boundItemId: totalNode.id };
    return l;
  });

  const cardPreset = defaultItemDecoration({
    id: 'PRESET-CARD',
    name: 'BillBlaze Card',
    padding: [8, 8, 12, 12],
    decoration: emptyBoxDecoration({
      color: '#FFFFFFFF',
      border: uniformBorder(1.5, '#FF293132'),
      borderRadius: { tl: 12, tr: 12, bl: 12, br: 12 },
      boxShadow: [{ color: '#FF293132', offsetX: 3, offsetY: 3, blurRadius: 0, spreadRadius: 0 }],
    }),
  });
  const greenBadgePreset = defaultItemDecoration({
    id: 'PRESET-GREEN',
    name: 'HoneyDew Highlight',
    padding: [6, 6, 10, 10],
    decoration: emptyBoxDecoration({
      color: '#FFE8F7EE',
      border: uniformBorder(1.5, '#FF4CAF50'),
      borderRadius: { tl: 10, tr: 10, bl: 10, br: 10 },
    }),
  });
  decMap[cardPreset.id] = cardPreset;
  decMap[greenBadgePreset.id] = greenBadgePreset;

  return {
    id: uid('LY'),
    name: 'Untitled-0.bbc',
    type: 'taxInvoice',
    createdAt: Date.now(),
    modifiedAt: Date.now(),
    docPropsList: [defaultDocProps(1)],
    spreadSheetList: [rootList],
    labelList: labels,
    sheetDecorationMap: decMap,
    superDecorationMap: supMap,
  };
}
