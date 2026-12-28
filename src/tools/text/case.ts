export type Case = 'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'pascal' | 'snake' | 'constant' | 'kebab';
/** Each named the way it writes. */
export const CASES: [Case, string][] = [['upper', 'UPPERCASE'], ['lower', 'lowercase'], ['title', 'Title Case'], ['sentence', 'Sentence case'], ['camel', 'camelCase'], ['pascal', 'PascalCase'], ['snake', 'snake_case'], ['constant', 'CONSTANT_CASE'], ['kebab', 'kebab-case']];

const first = (w: string) => { const c = String.fromCodePoint(w.codePointAt(0)!); return c.toUpperCase() + w.slice(c.length).toLowerCase(); };
/** The words of a line for a name in code: signs only part them, and hTMLPage has its own words inside. */
export const partsOf = (line: string) => line.replace(/(\p{L})['’](?=\p{L})/gu, '$1').replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1 $2').replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2').split(/[^\p{L}\p{N}\p{M}]+/u).filter(Boolean);
const CODE: Partial<Record<Case, (w: string[]) => string>> = {
  camel: (w) => w.map((x, i) => (i ? first(x) : x.toLowerCase())).join(''), pascal: (w) => w.map(first).join(''),
  snake: (w) => w.join('_').toLowerCase(), constant: (w) => w.join('_').toUpperCase(), kebab: (w) => w.join('-').toLowerCase(),
};
/** Names for code are made line by line, so a list stays a list. In English a lone i is written large. */
export function toCase(text: string, to: Case, english = true): string {
  const code = CODE[to]; if (code) return text.split('\n').map((l) => { const cr = l.endsWith('\r') ? '\r' : ''; return code(partsOf(l)) + cr; }).join('\n');
  if (to === 'upper') return text.toUpperCase();
  if (to === 'lower') return text.toLowerCase();
  if (to === 'title') return text.replace(/[\p{L}\p{N}_]\S*/gu, first);
  const said = text.toLowerCase().replace(/(^|[.!?…]["'”’)\]]*\s+|\n\s*)([^\p{L}\p{N}\s]*)([\p{L}\p{N}])/gu, (_, a: string, b: string, c: string) => a + b + c.toUpperCase());
  return english ? said.replace(/(^|[\s"'“‘(])i(?=$|['’][a-z]|[\s.,;:!?)"”])/gm, '$1I') : said;
}
