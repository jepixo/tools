export type Act = 'sort' | 'back' | 'dedupe' | 'empty' | 'trim' | 'turn' | 'mix' | 'number' | 'count';
export const ACTS: Act[] = ['sort', 'back', 'dedupe', 'empty', 'trim', 'turn', 'mix', 'number', 'count'];
/** 2 comes before 10, and capitals make no difference. */
const order = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' }), exact = new Intl.Collator(undefined, { numeric: true });
/** `-5` comes before `3`, which words with a dash in front must not feel. */
const number = (s: string) => { const m = /^\s*[^\d\s.+-]?\s*([+-]?(?:\d[\d,]*)?(?:\.\d+)?)\s*(?:%|[a-z]{0,3})\s*$/i.exec(s); return m && /\d/.test(m[1]) ? Number(m[1].replace(/,/g, '')) : NaN; };
export function sorted(lines: string[]): string[] { const n = lines.map(number), all = lines.every((l, i) => !l.trim() || Number.isFinite(n[i])); return lines.map((l, i) => i).sort((a, b) => (all ? (Number.isFinite(n[a]) ? n[a] : Infinity) - (Number.isFinite(n[b]) ? n[b] : Infinity) || 0 : order.compare(lines[a].trim(), lines[b].trim()) || exact.compare(lines[a], lines[b])) || a - b).map((i) => lines[i]); }
export const linesOf = (text: string) => text.split(/\r\n|\r|\n/);
export function act(text: string, a: Act, pick: (n: number) => number = (n) => Math.floor(Math.random() * n)): string {
  const lines = linesOf(text); let out = lines;
  if (a === 'sort') out = sorted(lines); else if (a === 'back') out = sorted(lines).reverse(); else if (a === 'dedupe') out = [...new Set(lines)]; else if (a === 'empty') out = lines.filter((l) => l.trim()); else if (a === 'trim') out = lines.map((l) => l.trim()); else if (a === 'turn') out = [...lines].reverse();
  else if (a === 'mix') { out = [...lines]; for (let i = out.length - 1; i > 0; i--) { const j = pick(i + 1); [out[i], out[j]] = [out[j], out[i]]; } }
  else if (a === 'number') { let n = 0; out = lines.map((l) => (l.trim() ? `${++n}. ${l}` : l)); }
  else { const all = new Map<string, number>(); for (const l of lines) if (l.trim()) all.set(l, (all.get(l) ?? 0) + 1); out = [...all].sort((x, y) => y[1] - x[1] || order.compare(x[0], y[0])).map(([l, n]) => `${n}\t${l}`); }
  return out.join('\n');
}
export const signIn = (s: string) => s.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
export const around = (text: string, before: string, after: string) => linesOf(text).map((l) => (l.trim() ? before + l + after : l)).join('\n');
export const join = (text: string, sign: string) => linesOf(text).filter((l) => l.trim()).map((l) => l.trim()).join(signIn(sign));
export const split = (text: string, sign: string) => { const s = signIn(sign); return s ? text.split(s).map((l) => l.trim()).join('\n') : text; };
