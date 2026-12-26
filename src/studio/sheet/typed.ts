import type { Cell } from '../model';
import { isDate, toSerial } from './format';

/** What someone types into a cell, or a plain file holds, turned into what the cell keeps. */
const here = () => { try { return navigator.language; } catch { return 'en-GB'; } };
const parts = () => { try { return new Intl.DateTimeFormat(here(), { day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(new Date(2024, 10, 22)); } catch { return []; } };
/** How a short date is written here, as spreadsheets say it. */
export const shortDate = () => parts().map((p) => (p.type === 'day' ? 'dd' : p.type === 'month' ? 'mm' : p.type === 'year' ? 'yyyy' : p.value.replace(/\u200f/g, ''))).join('') || 'dd/mm/yyyy';
const monthFirst = () => { const l = parts().map((p) => p.type); return l.indexOf('month') < l.indexOf('day'); };
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const full = (y: number) => (y < 30 ? 2000 + y : y < 100 ? 1900 + y : y), right = (y: number, m: number, d: number) => { const x = new Date(Date.UTC(y, m - 1, d)); return y >= 1900 && y < 10000 && x.getUTCMonth() === m - 1 && x.getUTCDate() === d; };
function dayOf(t: string): [number, string] | null {
  let m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(t); if (m) return right(+m[1], +m[2], +m[3]) ? [toSerial(+m[1], +m[2], +m[3]), t.includes('-') ? 'yyyy-mm-dd' : shortDate()] : null;
  if ((m = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{2}|\d{4})$/.exec(t))) { let a = +m[1], b = +m[3]; const y = full(+m[4]); if (m[2] !== '.' && monthFirst()) [a, b] = [b, a]; if (!right(y, b, a) && right(y, a, b)) [a, b] = [b, a]; return right(y, b, a) ? [toSerial(y, b, a), m[2] === '.' ? 'dd.mm.yyyy' : shortDate()] : null; }
  if ((m = /^(\d{1,2})[-\s.]+([a-z]{3,9})\.?(?:[-\s,]+(\d{2}|\d{4}))?$/i.exec(t)) || (m = /^([a-z]{3,9})\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?$/i.exec(t))) { const swap = /\d/.test(m[1]), k = MONTHS.indexOf((swap ? m[2] : m[1]).slice(0, 3).toLowerCase()) + 1, d = +(swap ? m[1] : m[2]), y = m[3] ? full(+m[3]) : new Date().getFullYear(); return k && right(y, k, d) ? [toSerial(y, k, d), m[3] ? 'd mmm yyyy' : 'd mmm'] : null; }
  return null;
}
const hourOf = (t: string): [number, string] | null => { const m = /^(\d{1,3}):(\d{2})(?::(\d{2}))?\s*(am|pm)?$/i.exec(t); if (!m || +m[2] > 59 || +(m[3] ?? 0) > 59 || (m[4] && (+m[1] > 12 || !+m[1]))) return null; const h = m[4] ? (+m[1] % 12) + (/p/i.test(m[4]) ? 12 : 0) : +m[1]; return [(h + +m[2] / 60 + +(m[3] ?? 0) / 3600) / 24, `${h > 23 ? '[h]' : 'h'}:mm${m[3] ? ':ss' : ''}${m[4] ? ' AM/PM' : ''}`]; };
const SIGNS = '€$£¥₹';
/** `comma` is for places that write 1.234,5. */
export function typed(t: string, was?: Pick<Cell, 'num'>, comma = false): Pick<Cell, 't' | 'num'> {
  const num = was?.num, keep = (v: number, f?: string) => ({ t: String(+v.toPrecision(15)), num: !num || num === 'General' || (f && isDate(f) && !isDate(num)) ? f ?? num : num });
  if (num === '@' || t.startsWith('=')) return { t, num }; if (t.startsWith("'")) return { t: t.slice(1), num: '@' }; let s = t.trim(); if (!s) return { t, num }; if (/^(true|false)$/i.test(s)) return { t: s.toUpperCase(), num };
  const neg = /^\(.*\)$/.test(s) && /\d/.test(s); let x = neg ? s.slice(1, -1) : s; const sign = [...x].find((c) => SIGNS.includes(c)), last = !!sign && x.trimEnd().endsWith(sign); if (sign) x = x.replace(sign, '').trim(); const share = x.endsWith('%'); if (share) x = x.slice(0, -1).trim();
  if (comma && /^[-+]?(\d{1,3}(\.\d{3})+|\d+)?(,\d+)?$/.test(x) && /\d/.test(x)) x = x.replace(/\./g, '').replace(',', '.');
  if (/^[-+]?(?:\d+|\d{1,3}(?:,\d{3})+)?(?:\.\d*)?(?:e[-+]?\d+)?$/i.test(x) && /^[-+.]*\d/.test(x)) { const v = Number(x.replace(/,/g, '')) * (neg ? -1 : 1), d = /\.\d/.test(x); if (Number.isFinite(v)) return keep(share ? v / 100 : v, share ? (d ? '0.00%' : '0%') : sign ? (last ? `#,##0${d ? '.00' : ''} "${sign}"` : `"${sign}"#,##0${d ? '.00' : ''}`) : /,/.test(x) ? `#,##0${d ? '.00' : ''}` : /e/i.test(x) ? '0.00E+00' : undefined); }
  s = s.replace(/\s+/g, ' '); const d = dayOf(s), h = d ? null : hourOf(s); if (d) return keep(d[0], d[1]); if (h) return keep(h[0], h[1]);
  const both = /^(.+?)[ T](\d{1,2}:\d{2}(?::\d{2})?(?:\s*[ap]m)?)$/i.exec(s), p = both && dayOf(both[1]), q = both && hourOf(both[2]); return p && q ? keep(p[0] + q[0], `${p[1]} ${q[1]}`) : { t, num };
}
/** What stands in a cell while someone types in it: a date as a date and not as the number behind it. */
export function forTyping(c: Pick<Cell, 't' | 'num'>, write: (v: number, f: string) => string): string {
  const v = Number(c.t); if (!c.num || c.num === '@' || c.t.trim() === '' || !Number.isFinite(v)) return c.t; if (/%/.test(c.num)) return `${+(v * 100).toPrecision(15)}%`;
  if (isDate(c.num)) { const days = /[yd]/i.test(c.num), hours = /[hs]/i.test(c.num) || v % 1 !== 0; return write(v, `${days ? shortDate() : ''}${days && hours ? ' ' : ''}${hours ? 'hh:mm:ss' : ''}`); } return c.t;
}
