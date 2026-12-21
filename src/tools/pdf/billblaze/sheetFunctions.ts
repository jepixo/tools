/* =========================================================
   BILLBLAZE SHEET FUNCTIONS ENGINE
   Modular 1-to-1 port of `models/spread_sheet_lib/sheet_functions.dart`
   Includes exact decimal helpers (PubDev `decimal` parity) and
   `numberToWords` (PubDev `number_to_words` parity).
   ========================================================= */

export function decimalRound(n: number, decimals = 2): number {
  if (!isFinite(n)) return 0;
  const factor = Math.pow(10, Math.max(0, Math.min(8, Math.round(decimals))));
  return Math.round((n + Number.EPSILON) * factor) / factor;
}

export function decimalAdd(a: number, b: number): number {
  return decimalRound(a + b, 6);
}

export function decimalSub(a: number, b: number): number {
  return decimalRound(a - b, 6);
}

export function decimalMul(a: number, b: number): number {
  return decimalRound(a * b, 6);
}

export function decimalDiv(a: number, b: number): number {
  return b === 0 ? 0 : decimalRound(a / b, 6);
}

export function formatExactNumber(n: number): string {
  if (!isFinite(n)) return '0';
  const rounded = decimalRound(n, 6);
  if (Number.isInteger(rounded)) return String(rounded);
  return decimalRound(rounded, 2).toString();
}

/* =========================================================
   NUMBER TO WORDS (PubDev `number_to_words` counterpart)
   ========================================================= */
const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function chunkToWords(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  if (n < 100) return `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`;
  return `${ONES[Math.floor(n / 100)]} Hundred${n % 100 ? ` ${chunkToWords(n % 100)}` : ''}`;
}

export function numberToWords(value: number): string {
  if (!isFinite(value)) return 'Zero';
  const neg = value < 0;
  const abs = Math.abs(value);
  const intPart = Math.floor(abs);
  const decPart = Math.round((abs - intPart) * 100);

  if (intPart === 0 && decPart === 0) return 'Zero';

  const scales = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];
  let n = intPart;
  let scaleIdx = 0;
  const parts: string[] = [];
  while (n > 0 && scaleIdx < scales.length) {
    const chunk = n % 1000;
    if (chunk > 0) {
      const label = scales[scaleIdx];
      parts.unshift(`${chunkToWords(chunk)}${label ? ` ${label}` : ''}`.trim());
    }
    n = Math.floor(n / 1000);
    scaleIdx++;
  }

  let out = parts.join(' ').trim() || 'Zero';
  if (decPart > 0) out += ` and ${chunkToWords(decPart)} Cents`;
  return neg ? `Minus ${out}` : out;
}

/* =========================================================
   ALL 15 BILLBLAZE SHEET FUNCTION CLASSES
   ========================================================= */
export const UniStatFunction = {
  SUM: (nums: number[]) => nums.reduce((a, b) => decimalAdd(a, b), 0),
  AVG: (nums: number[]) => (nums.length ? decimalDiv(nums.reduce((a, b) => decimalAdd(a, b), 0), nums.length) : 0),
  AVERAGE: (nums: number[]) => UniStatFunction.AVG(nums),
  MEAN: (nums: number[]) => UniStatFunction.AVG(nums),
  MIN: (nums: number[]) => (nums.length ? Math.min(...nums) : 0),
  MAX: (nums: number[]) => (nums.length ? Math.max(...nums) : 0),
  COUNT: (nums: number[]) => nums.length,
  PRODUCT: (nums: number[]) => (nums.length ? nums.reduce((a, b) => decimalMul(a, b), 1) : 0),
  RANGE: (nums: number[]) => (nums.length ? decimalSub(Math.max(...nums), Math.min(...nums)) : 0),
  MEDIAN: (nums: number[]) => {
    if (!nums.length) return 0;
    const sorted = [...nums].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0 ? decimalDiv(decimalAdd(sorted[mid - 1], sorted[mid]), 2) : sorted[mid];
  },
  MODE: (nums: number[]) => {
    if (!nums.length) return 0;
    const counts = new Map<number, number>();
    let best = nums[0];
    let bestCount = 0;
    for (const n of nums) {
      const c = (counts.get(n) || 0) + 1;
      counts.set(n, c);
      if (c > bestCount) {
        bestCount = c;
        best = n;
      }
    }
    return best;
  },
  VAR: (nums: number[]) => {
    if (nums.length < 2) return 0;
    const mean = UniStatFunction.AVG(nums);
    const sumSq = nums.reduce((acc, n) => acc + Math.pow(n - mean, 2), 0);
    return decimalRound(sumSq / nums.length, 6);
  },
  STDEV: (nums: number[]) => decimalRound(Math.sqrt(UniStatFunction.VAR(nums)), 6),
};

export const BiStatFunction = {
  ADD: (a: number, b: number) => decimalAdd(a, b),
  SUB: (a: number, b: number) => decimalSub(a, b),
  MUL: (a: number, b: number) => decimalMul(a, b),
  DIV: (a: number, b: number) => decimalDiv(a, b),
  MOD: (a: number, b: number) => (b === 0 ? 0 : decimalRound(a % b, 6)),
  POW: (a: number, b: number) => decimalRound(Math.pow(a, b), 6),
  ROUND: (a: number, b: number) => decimalRound(a, b),
  PCT: (a: number, b: number) => decimalMul(decimalDiv(a, 100), b),
  DISCOUNT: (amount: number, pct: number) => decimalSub(amount, decimalMul(decimalDiv(amount, 100), pct)),
  TAX: (amount: number, pct: number) => decimalAdd(amount, decimalMul(decimalDiv(amount, 100), pct)),
};

export const UidGeneratorFunction = {
  generate: (prefix = 'BB', len = 6): string => {
    const cleanLen = Math.max(2, Math.min(20, Math.round(len)));
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < cleanLen; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return prefix ? `${prefix}-${code}` : code;
  },
};

export function toTruthy(val: string): boolean {
  const s = val.trim().toLowerCase();
  if (!s || s === 'false' || s === '0' || s === 'no' || s === 'null' || s === 'undefined') return false;
  return true;
}

export function evalCondition(raw: string): boolean {
  const s = raw.trim();
  const m = s.match(/^(.+?)\s*(==|=|!=|<>|>=|<=|>|<)\s*(.+)$/);
  if (m) {
    const left = m[1].trim().replace(/^['"]|['"]$/g, '');
    const op = m[2];
    const right = m[3].trim().replace(/^['"]|['"]$/g, '');
    const ln = parseFloat(left);
    const rn = parseFloat(right);
    const bothNum = !isNaN(ln) && !isNaN(rn) && left !== '' && right !== '';
    switch (op) {
      case '==':
      case '=':
        return bothNum ? ln === rn : left === right;
      case '!=':
      case '<>':
        return bothNum ? ln !== rn : left !== right;
      case '>':
        return bothNum ? ln > rn : left > right;
      case '<':
        return bothNum ? ln < rn : left < right;
      case '>=':
        return bothNum ? ln >= rn : left >= right;
      case '<=':
        return bothNum ? ln <= rn : left <= right;
    }
  }
  return toTruthy(s);
}

export const IfFunction = {
  eval: (cond: string, thenVal: string, elseVal: string) => (evalCondition(cond) ? thenVal : elseVal),
};

export const UniqueFunction = {
  eval: (items: string[]) => Array.from(new Set(items.map((x) => x.trim()).filter(Boolean))),
};

export const TextBeforeFunction = {
  eval: (text: string, delim: string) => {
    const idx = text.indexOf(delim);
    return idx === -1 ? text : text.slice(0, idx);
  },
};

export const TextAfterFunction = {
  eval: (text: string, delim: string) => {
    const idx = text.indexOf(delim);
    return idx === -1 ? '' : text.slice(idx + delim.length);
  },
};

export const AndFunction = {
  eval: (args: string[]) => args.every(evalCondition),
};

export const OrFunction = {
  eval: (args: string[]) => args.some(evalCondition),
};

export const NotFunction = {
  eval: (arg: string) => !evalCondition(arg),
};

export const XORFunction = {
  eval: (args: string[]) => args.filter(evalCondition).length % 2 === 1,
};

export const MapFunction = {
  eval: (val: number, inMin: number, inMax: number, outMin: number, outMax: number) => {
    if (inMax === inMin) return outMin;
    return decimalRound(outMin + ((val - inMin) * (outMax - outMin)) / (inMax - inMin), 4);
  },
};

export const SwitchFunction = {
  eval: (target: string, pairsAndFallback: string[]) => {
    const t = target.trim();
    for (let i = 0; i + 1 < pairsAndFallback.length; i += 2) {
      if (pairsAndFallback[i].trim() === t) {
        return pairsAndFallback[i + 1].trim();
      }
    }
    return pairsAndFallback.length % 2 === 1 ? pairsAndFallback[pairsAndFallback.length - 1].trim() : '';
  },
};

/** Safe comma splitter respecting nested parentheses and quotes. */
export function splitFormulaArgs(raw: string): string[] {
  const out: string[] = [];
  let buf = '';
  let depth = 0;
  let quote: string | null = null;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (quote) {
      buf += ch;
      if (ch === quote && raw[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      buf += ch;
    } else if (ch === '(') {
      depth++;
      buf += ch;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
      buf += ch;
    } else if (ch === ',' && depth === 0) {
      out.push(buf.trim());
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim() || out.length > 0) out.push(buf.trim());
  return out;
}

export function stripQuotes(s: string): string {
  const t = s.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

export const ALL_SHEET_FUNCTIONS_CATALOG = [
  'SUM', 'AVG', 'AVERAGE', 'MEAN', 'MIN', 'MAX', 'COUNT', 'MEDIAN', 'MODE', 'STDEV', 'VAR', 'PRODUCT', 'RANGE',
  'ADD', 'SUB', 'MUL', 'DIV', 'MOD', 'POW', 'ROUND', 'PCT', 'DISCOUNT', 'TAX',
  'UID', 'DATE', 'TIME', 'WORDS', 'INWORDS',
  'IF', 'AND', 'OR', 'NOT', 'XOR', 'SWITCH', 'MAP',
  'UNIQUE', 'TEXTBEFORE', 'TEXTAFTER', 'CONCAT', 'UPPER', 'LOWER', 'TRIM', 'LEN',
] as const;
