/** How a CGPA out of 10 becomes a percentage. Universities print their own rule, so each one is shown with the answer. */
export interface Rule { id: string; of: (cgpa: number) => number; says: string }
const line = (id: string, times: number, plus = 0): Rule => ({ id, of: (c) => c * times + plus, says: `CGPA × ${times}${plus ? ` ${plus < 0 ? '−' : '+'} ${Math.abs(plus)}` : ''}` });
/** Pune University's circular 332 of 2020: another line for every grade. */
const SPPU: [from: number, times: number, plus: number][] = [[9.5, 20, -100], [8.25, 12, -25], [6.75, 10, -7.5], [5.75, 5, 26.25], [4.75, 10, -2.5], [0, 6.6, 13.6]];
const part = (c: number) => SPPU.find(([from]) => c >= from)!;
export const RULES: Rule[] = [line('cbse', 9.5), line('ten', 10), { id: 'aicte', of: (c) => (c - 0.75) * 10, says: '(CGPA − 0.75) × 10' }, { id: 'half', of: (c) => (c - 0.5) * 10, says: '(CGPA − 0.5) × 10' }, line('mumbai', 7.1, 11), { id: 'sppu', of: (c) => { const [, x, p] = part(c); return c * x + p; }, says: '' }];
export const says = (r: Rule, cgpa: number) => { if (r.id !== 'sppu') return r.says; const [, x, p] = part(cgpa); return `CGPA × ${x} ${p < 0 ? '−' : '+'} ${Math.abs(p)}`; };
export const own = (times: number): Rule => line('own', times);
export const percentOf = (r: Rule, cgpa: number) => Math.min(100, Math.max(0, r.of(cgpa)));
/** The lowest CGPA that reaches a percentage, or NaN when none does. Every rule only ever rises. */
export function cgpaFor(r: Rule, percent: number) { let a = 0, b = 10; if (r.of(b) < percent - 1e-9) return NaN; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (r.of(m) >= percent - 1e-9) b = m; else a = m; } return b; }
/** Grade points weighed by credits. Lines that miss either number are left out. */
export function average(rows: { credits: number; points: number }[]) { const ok = rows.filter((r) => r.credits > 0 && r.points >= 0), all = ok.reduce((s, r) => s + r.credits, 0); return all ? ok.reduce((s, r) => s + r.credits * r.points, 0) / all : NaN; }
