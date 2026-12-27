import { clockIn, momentOf } from '../time/zones';

export type Grain = 's' | 'ms' | 'µs' | 'ns';
/** A number is read by how long it is: today is 10 figures in seconds, 13 in milliseconds, and so on. */
export const grainOf = (n: number): Grain => { const a = Math.abs(n); return a < 1e11 ? 's' : a < 1e14 ? 'ms' : a < 1e17 ? 'µs' : 'ns'; };
const PER: Record<Grain, number> = { s: 1000, ms: 1, µs: 1e-3, ns: 1e-6 };
const inRange = (ms: number) => Number.isFinite(ms) && Math.abs(ms) <= 8.64e15 && Math.abs(new Date(ms).getUTCFullYear()) < 10000;
/** A timestamp or a date as people write it, or null. A date that names no zone is meant in `zone`, and 05/12 is the 5th of December. */
export function readWhen(text: string, zone: string): { ms: number; grain?: Grain } | null {
  const s = text.trim(); if (!s) return null;
  if (/^[+-]?\d+(\.\d+)?$/.test(s) && !/^(19|20)\d{6}$/.test(s)) { const n = Number(s), grain = grainOf(n), ms = n * PER[grain]; return inRange(ms) ? { ms, grain } : null; }
  const time = String.raw`(?:[T,\s]+(\d{1,2}):(\d{2})(?::(\d{2})(?:[.,](\d+))?)?\s*([ap]\.?m\.?)?)?\s*(z|utc|gmt|[+-]\d{2}:?\d{2})?$`;
  const a = new RegExp(String.raw`^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})${time}`, 'i').exec(s) ?? new RegExp(String.raw`^(\d{4})(\d{2})(\d{2})${time}`, 'i').exec(s), b = a ? null : new RegExp(String.raw`^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})${time}`, 'i').exec(s);
  if (a || b) {
    let [y, m, d] = (a ? [a[1], a[2], a[3]] : [b![3], b![2], b![1]]).map(Number); if (b && m > 12 && d <= 12) [m, d] = [d, m]; const r = (a ?? b)!; let h = Number(r[4] ?? 0); const min = Number(r[5] ?? 0), sec = Number(r[6] ?? 0), ms = Number(`0.${r[7] ?? 0}`) * 1000;
    if (r[8]) { if (h > 12 || h < 1) return null; h = (h % 12) + (/p/i.test(r[8]) ? 12 : 0); } if (m < 1 || m > 12 || d < 1 || d > new Date(Date.UTC(y, m, 0)).getUTCDate() || h > 23 || min > 59 || sec > 59) return null;
    const off = r[9]; let at: number; if (!off) at = momentOf(zone, { y, m, d, h, min }); else { const o = /([+-])(\d{2}):?(\d{2})/.exec(off); at = Date.UTC(y, m - 1, d, h, min) - (o ? (o[1] === '-' ? -1 : 1) * (Number(o[2]) * 60 + Number(o[3])) * 60_000 : 0); }
    at += sec * 1000 + Math.trunc(ms); return inRange(at) ? { ms: at } : null;
  }
  // Anything else with a month's name in it, such as "Dec 27, 2026 3pm" or the date of a mail.
  if (/[a-z]{3}/i.test(s) && /\d{4}/.test(s)) { const at = Date.parse(s.replace(/(\d)\s*([ap]m)\b/i, (_, n, x) => (/:\d+$/.test(s.slice(0, s.toLowerCase().indexOf(x.toLowerCase())).trim()) ? `${n} ${x}` : `${n}:00 ${x}`))); if (inRange(at)) return { ms: at }; }
  return null;
}
/** How long ago, or how long until, in the largest unit that fits. */
export function apart(ms: number, now: number): [number, Intl.RelativeTimeFormatUnit] { const s = (ms - now) / 1000, a = Math.abs(s); for (const [unit, n] of [['year', 31556952], ['month', 2629746], ['day', 86400], ['hour', 3600], ['minute', 60]] as const) if (a >= n) return [Math.trunc(s / n), unit]; return [Math.trunc(s), 'second']; }
export const boxes = (zone: string, ms: number) => { const c = clockIn(zone, ms), p = (n: number, l = 2) => String(n).padStart(l, '0'); return { date: `${p(c.y, 4)}-${p(c.m)}-${p(c.d)}`, time: `${p(c.h)}:${p(c.min)}` }; };
