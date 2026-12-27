/** Calendar days, counted as whole days so that no clock change or time zone can move them. */
const DAY = 86_400_000;
export type Day = number;
export const pad = (n: number, wide = 2) => String(n).padStart(wide, '0');
/** The day it is here. The clock in UTC is still on yesterday in India until 5:30 in the morning. */
export const today = (now = new Date()): string => `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
export const dayOf = (text: string): Day | null => { const t = /^\d{4,6}-\d\d-\d\d$/.test(text) ? Date.parse(`${text.length > 10 ? `+${text.padStart(12, '0')}` : text}T00:00:00Z`) : NaN; return Number.isFinite(t) ? t / DAY : null; };
export const dateOf = (d: Day) => new Date(d * DAY);
const LAST = 8.64e15 / DAY;
const parts = (d: Day) => { const x = dateOf(d); return { y: x.getUTCFullYear(), m: x.getUTCMonth(), d: x.getUTCDate() }; };
/** The day of a year, month and day; a day past the end of its month runs into the next one. */
const on = (y: number, m: number, d: number): Day => { const x = new Date(0); x.setUTCFullYear(y, m, d); return x.getTime() / DAY; };
const monthEnd = (y: number, m: number) => new Date(Date.UTC(2000 + (((y % 400) + 400) % 400), m + 1, 0)).getUTCDate();
export const weekday = (d: Day) => (((d + 4) % 7) + 7) % 7;

/** Months later or earlier. The 31st stays the last day where a month is shorter. */
export function addMonths(d: Day, months: number): Day { const p = parts(d), at = p.y * 12 + p.m + months, y = Math.floor(at / 12), m = at - y * 12; return on(y, m, Math.min(p.d, monthEnd(y, m))); }
/** Full years, months and days from one day to a later one. A month is full once the same date has come round. */
export function between(a: Day, b: Day) {
  const x = parts(a), z = parts(b), months = (z.y - x.y) * 12 + z.m - x.m - (z.d < x.d ? 1 : 0);
  // 29 February comes round on 1 March where there is none, as in nextBirthday.
  const from = x.m === 1 && x.d === 29 && months % 12 === 0 ? on(x.y + months / 12, 1, 29) : addMonths(a, months);
  return { years: Math.floor(months / 12), months: months % 12, days: b - from };
}
/** The next time a birthday comes round, from a day on. Someone born on 29 February has it on 1 March in other years. */
export function nextBirthday(born: Day, from: Day): { day: Day; age: number } { const b = parts(born), f = parts(from); let y = f.y; if (on(y, b.m, b.d) < from) y++; return { day: on(y, b.m, b.d), age: y - b.y }; }

/** Working days, Monday to Friday, later or earlier. From a weekend, the first one later is Monday. */
export function addWorking(d: Day, n: number): Day {
  if (!n) return d;
  const step = n > 0 ? 1 : -1, off = (x: Day) => weekday(x) === 0 || weekday(x) === 6; let at = d; while (off(at)) at -= step;
  at += Math.trunc(n / 5) * 7; for (let left = Math.abs(n % 5); left; ) { at += step; if (!off(at)) left--; } return at;
}
export type Unit = 'day' | 'week' | 'month' | 'year' | 'work';
export function addTo(d: Day, n: number, unit: Unit): Day | null {
  if (!Number.isFinite(n) || Math.abs(n) > 1e8) return null; const k = Math.trunc(n);
  const at = unit === 'day' ? d + k : unit === 'week' ? d + k * 7 : unit === 'month' ? addMonths(d, k) : unit === 'year' ? addMonths(d, k * 12) : addWorking(d, k);
  return Number.isFinite(at) && Math.abs(at) <= LAST ? at : null;
}
