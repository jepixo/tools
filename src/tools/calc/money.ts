/** What a loan costs every month, so that it is paid off after `n` months. */
export const emiOf = (sum: number, rate: number, n: number) => { const r = rate / 1200; return r > 0 ? (sum * r) / (1 - (1 + r) ** -n) : sum / n; };

export interface Month { month: number; interest: number; paid: number; left: number }
/** A loan month by month. What is paid on top goes off the sum, and so ends the loan sooner. */
export function loan(sum: number, rate: number, n: number, more: { monthly?: number; once?: number; at?: number } = {}): Month[] {
  const r = rate / 1200, emi = emiOf(sum, rate, n), out: Month[] = []; let left = sum;
  for (let month = 1; month <= n && left > 0.004; month++) {
    const interest = left * r; let paid = Math.min(left, emi - interest + (more.monthly ?? 0) + (month === more.at ? (more.once ?? 0) : 0));
    // Rounding in the last month must not leave a few hundredths open.
    if (month === n) paid = left;
    left -= paid; out.push({ month, interest, paid, left: Math.max(0, left) });
  }
  return out;
}

export interface Year { year: number; put: number; gain: number; total: number }
const years = (months: number, at: (m: number) => { put: number; total: number }): Year[] => {
  const out: Year[] = []; for (let y = 1; (y - 1) * 12 < months; y++) { const v = at(Math.min(months, y * 12)); out.push({ year: y, put: v.put, gain: v.total - v.put, total: v.total }); } return out;
};
/** One sum left to grow. `times` is how often a year the interest is added. */
export const deposit = (sum: number, rate: number, months: number, times: number) => years(months, (m) => ({ put: sum, total: sum * (1 + rate / 100 / times) ** ((times * m) / 12) }));
/** The same sum put in every month, as banks reckon a recurring deposit: each one grows from the month it came in. */
export function recurring(sum: number, rate: number, months: number, times: number) {
  const by = (1 + rate / 100 / times) ** (times / 12); let total = 0; const all = [0]; for (let m = 1; m <= months; m++) { total = (total + sum) * by; all.push(total); }
  return years(months, (m) => ({ put: sum * m, total: all[m] }));
}
/** Money put in every month, with a yearly raise of `step` percent, on top of a first sum. The return is counted by the month, as fund houses do. */
export function sip(monthly: number, rate: number, months: number, step = 0, first = 0) {
  const r = rate / 1200; let total = first, put = first, now = monthly; const all = [{ put, total }];
  for (let m = 1; m <= months; m++) { if (m > 1 && (m - 1) % 12 === 0) now *= 1 + step / 100; put += now; total = (total + now) * (1 + r); all.push({ put, total }); }
  return years(months, (m) => all[m]);
}
/** What has to go in every month to reach a sum. Both ways are straight lines in the monthly amount, so one try is enough. */
export function sipFor(goal: number, rate: number, months: number, step = 0, first = 0) {
  const grown = sip(0, rate, months, step, first).at(-1)!.total, one = sip(1, rate, months, step, 0).at(-1)!.total; return Math.max(0, (goal - grown) / one);
}
