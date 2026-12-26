/** Numbers written the way a spreadsheet asks for it: #,##0.00, 0%, d mmm yyyy, "text" and the sections for less than nothing and for nothing. */
const DAY = 86400000, ZERO = Date.UTC(1899, 11, 30);
export const toSerial = (y: number, m: number, d: number, h = 0, min = 0, s = 0) => (Date.UTC(y, m - 1, d, h, min, s) - ZERO) / DAY;
export const fromSerial = (n: number) => new Date(ZERO + Math.round(n * DAY));
export const now = () => { const d = new Date(); return toSerial(d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()); };
const bare = (f: string) => f.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, '');
export const isDate = (f?: string) => !!f && f !== 'General' && /[ymdhs]/i.test(bare(f)) && !/[#0?]/.test(bare(f).replace(/s\.0+/i, ''));
/** The ones offered in the toolbar. */
export const FORMATS = [['General', 'General'], ['Number', '#,##0.00'], ['Whole number', '#,##0'], ['Percent', '0%'], ['Percent, exact', '0.00%'], ['Euro', '#,##0.00 "€"'], ['Dollar', '"$"#,##0.00'], ['Pound', '"£"#,##0.00'], ['Rupee', '"₹"#,##0.00'], ['Accounting', '#,##0.00;[Red]-#,##0.00'], ['Date', 'dd/mm/yyyy'], ['Date, written', 'd mmmm yyyy'], ['Date, ISO', 'yyyy-mm-dd'], ['Time', 'hh:mm'], ['Date and time', 'dd/mm/yyyy hh:mm'], ['Scientific', '0.00E+00'], ['Text', '@']] as const;
const MONTH = (i: number, long: boolean) => new Date(Date.UTC(2020, i, 1)).toLocaleDateString('en-GB', { month: long ? 'long' : 'short', timeZone: 'UTC' }).slice(0, long ? 20 : 3), WEEK = (d: Date, long: boolean) => d.toLocaleDateString('en-GB', { weekday: long ? 'long' : 'short', timeZone: 'UTC' });
const two = (n: number) => String(n).padStart(2, '0');
function date(v: number, f: string): string {
  const d = fromSerial(v), noon = /am\/pm|a\/p/i.test(f), h = d.getUTCHours(); let clock = false;
  return f.replace(/"([^"]*)"|\\(.)|\[(h+)\]|\[[^\]]*\]|am\/pm|a\/p|y+|m+|d+|h+|s+(?:\.0+)?/gi, (t, q?: string, e?: string, long?: string, at = 0) => {
    if (q !== undefined) return q; if (e) return e; if (long) { clock = true; return String(Math.floor(v * 24 + 1e-9)); } if (t[0] === '[') return ''; const k = t[0].toLowerCase(), n = t.length;
    if (k === 'a') return h < 12 ? 'AM' : 'PM'; if (k === 'y') return n > 2 ? String(d.getUTCFullYear()) : two(d.getUTCFullYear() % 100); if (k === 'd') return n > 2 ? WEEK(d, n > 3) : n === 2 ? two(d.getUTCDate()) : String(d.getUTCDate());
    if (k === 'h') { clock = true; const x = noon ? h % 12 || 12 : h; return n > 1 ? two(x) : String(x); } if (k === 's') { clock = false; return n > 1 ? two(d.getUTCSeconds()) : String(d.getUTCSeconds()); }
    // An m after hours, or before seconds, means minutes.
    if (clock || /^[^a-z]*s/i.test(f.slice(at + n))) { clock = false; return n > 1 ? two(d.getUTCMinutes()) : String(d.getUTCMinutes()); } const m = d.getUTCMonth(); return n > 4 ? MONTH(m, false)[0] : n > 2 ? MONTH(m, n > 3) : n === 2 ? two(m + 1) : String(m + 1);
  });
}
function number(v: number, f: string): string {
  const pct = (bare(f).match(/%/g) ?? []).length; v *= 100 ** pct; const m = /[#0?][#0?,]*(?:\.[#0?]*)?(?:E[+-]0+)?/i.exec(f.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, (x) => '\u0001'.repeat(x.length))); const lit = (s: string) => s.replace(/"([^"]*)"|\\(.)|\[\$([^\]-]*)[^\]]*\]|\[[^\]]*\]|_.|\*./g, (_, q, e, c) => q ?? e ?? c ?? ''); if (!m) return lit(f);
  const core = m[0], [whole, tail = ''] = core.split('.'), exp = /E([+-])(0+)/i.exec(core); let out: string;
  if (exp) { const places = tail.replace(/E.*/i, '').length, [a, b] = v.toExponential(places).split('e'); out = `${a}E${b[0] === '-' ? '-' : exp[1] === '+' ? '+' : ''}${b.slice(1).padStart(exp[2].length, '0')}`; }
  else { const thin = /,+$/.exec(whole)?.[0].length ?? 0; v /= 1000 ** thin; const least = (tail.match(/0/g) ?? []).length, [a, b = ''] = (Math.abs(v) < 1e21 ? (Math.round((v + Number.EPSILON * v) * 10 ** tail.length) / 10 ** tail.length).toFixed(tail.length) : String(v)).split('.'); let i = a.padStart((whole.match(/0/g) ?? []).length, '0'), d = b; while (d.length > least && d.endsWith('0')) d = d.slice(0, -1); if (!/0/.test(whole) && i === '0') i = ''; if (/,/.test(whole.replace(/,+$/, ''))) i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ','); out = d ? `${i}.${d}` : i; }
  return lit(f.slice(0, m.index)) + out + lit(f.slice(m.index + core.length));
}
/** A value as its format writes it, and the colour the format asks for. */
/** A number as it reads without a format: as many digits as say something. */
const general = (v: number): string => { const a = Math.abs(v); if (!Number.isFinite(v)) return '#NUM!'; if (a && (a >= 1e15 || a < 1e-9)) return v.toExponential(5).replace(/\.?0+e/, 'e').replace(/e([+-])(\d)$/, 'e$10$2').toUpperCase(); return String(Number.isInteger(v) ? v : +v.toFixed(Math.max(0, 9 - Math.max(0, Math.floor(Math.log10(a)))))); };
export function write(v: string | number, f?: string): { t: string; color?: string } {
  if (!f || f === 'General' || f === '@' && typeof v === 'string') return { t: typeof v === 'number' ? general(v) : v }; const parts = f.match(/(?:"[^"]*"|\\.|\[[^\]]*\]|[^;])+/g) ?? [f]; if (typeof v === 'string') return { t: parts[3] ? parts[3].replace(/@/g, v).replace(/"([^"]*)"|\\(.)|_.|\*./g, (_, q, e) => q ?? e ?? '') : v }; if (f === '@') return { t: String(v) };
  const p = v < 0 && parts[1] ? parts[1] : v === 0 && parts[2] ? parts[2] : parts[0], c = /\[(red|blue|green|yellow|magenta|cyan|white|black)\]/i.exec(p)?.[1].toLowerCase(), color = c && { red: '#ff0000', blue: '#0000ff', green: '#008000', yellow: '#ffff00', magenta: '#ff00ff', cyan: '#00ffff', white: '#ffffff', black: '#000000' }[c]; if (/^general$/i.test(p.replace(/\[[^\]]*\]/g, ''))) return { t: String(v), color };
  if (isDate(p)) return { t: v < 0 ? '#####' : date(v, p), color }; const n = v < 0 && parts[1] ? -v : v, t = number(Math.abs(n), p); return { t: n < 0 ? `-${t}` : t, color };
}
