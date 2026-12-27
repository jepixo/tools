import type { ToolDefinition } from '../types/tool';

/* Finds tools by the words people use. Rare words count for more than common ones, words that mean the same are the same word here,
   one wrong letter is forgiven, and the last word may still be half typed. */

const SMALL = new Set('a an the to of in on for and or my me is as with from into by how do i it this that can one'.split(' '));
/** What people write, and the word it stands for. */
const SAME: Record<string, string> = Object.fromEntries(Object.entries({
  image: 'picture photo pic images pictures photos pics img', jpg: 'jpeg jpegs jpgs', color: 'colour colours colors', gray: 'grey', audio: 'song songs music sound sounds', merge: 'join combine joiner merger', compress: 'shrink reduce smaller reducer compressor', remove: 'erase delete remover eraser',
  video: 'movie clip film videos movies clips films', xlsx: 'excel xls', word: 'doc docx', pptx: 'powerpoint ppt slides', make: 'maker generator generate create creator', convert: 'converter conversion', cut: 'trim cutter trimmer', resize: 'resizer', blur: 'blurry blurred', view: 'viewer open opener reader read', reverb: 'reverberation', echo: 'delay',
}).flatMap(([to, from]) => from.split(' ').map((w) => [w, to])));
const stem = (w: string) => (w.length > 4 ? w.replace(/(ing|er|ed|s)$/, '') : w), norm = (w: string) => stem(SAME[w] ?? w);
const wordsOf = (s: string) => s.toLowerCase().split(/[^\p{L}\p{M}\p{N}%&]+/u).filter(Boolean), telling = (s: string) => wordsOf(s).filter((w) => !SMALL.has(w));

/** How many letters two words are apart, two swapped ones counting once. Anything from 2 up is only "too many". */
function apart(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return 9; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[a.length][b.length];
}

interface Card { tool: ToolDefinition; name: Set<string>; says: Set<string>; about: Set<string>; lines: string[][]; plain: string[]; exact: Set<string>; asked: Set<string>; ways: string[][] }
interface Index { cards: Card[]; weight: (w: string) => number; known: Map<string, number>; long: string[]; plain: Set<string> }
const made = new WeakMap<ToolDefinition[], Index>();
function indexOf(tools: ToolDefinition[]): Index {
  const had = made.get(tools); if (had) return had; const known = new Map<string, number>();
  const cards = tools.map((tool): Card => {
    const own = wordsOf(tool.name), lines = [...tool.keywords, ...tool.phrases], name = new Set(own.map(norm)), says = new Set([...name, ...lines.flatMap((l) => telling(l).map(norm))]); says.forEach((w) => known.set(w, (known.get(w) ?? 0) + 1));
    return { tool, name, says, about: new Set(wordsOf(tool.description).map(norm)), lines: [tool.name, ...lines].map((l) => telling(l).map(norm)).filter((l) => l.length), plain: [...new Set([...own, ...lines.flatMap(wordsOf)])], exact: new Set(tool.keywords), asked: new Set(tool.phrases), ways: [tool.name, ...tool.keywords].map(wordsOf).filter((w) => w.indexOf('to') > 0) };
  });
  const index: Index = { cards, known, long: [...known.keys()].filter((w) => w.length > 3), plain: new Set(cards.flatMap((c) => c.plain)), weight: (w) => Math.log((tools.length + 1) / ((known.get(w) ?? 0) + 1)) + 0.3 }; made.set(tools, index); return index;
}

/** The tools that fit, the best one first. */
export function rank(tools: ToolDefinition[], query: string): { tool: ToolDefinition; score: number }[] {
  const text = query.toLowerCase().trim(), raw = wordsOf(text); if (!raw.length || !tools.length) return [];
  const { cards, weight, known, long, plain } = indexOf(tools), last = raw[raw.length - 1];
  // While somebody is still typing, "rev" is every word that begins with it.
  const half = !/\s$/.test(query) && !plain.has(last) && !known.has(norm(last)) && [...plain].some((w) => w.startsWith(last)) ? last : null;
  const full = (half ? raw.slice(0, -1) : raw).filter((w) => !SMALL.has(w) || raw.length === 1).map(norm).map((w) => (known.has(w) || w.length < 4 ? w : long.find((v) => apart(w, v) <= 1) ?? w));
  const all = full.reduce((s, w) => s + weight(w), 0) + (half ? 2 : 0) || 1, to = raw.length <= 5 ? raw.indexOf('to') : -1, from = to > 0 && raw[to + 1] ? [norm(raw[to - 1]), norm(raw[to + 1])] : null;
  return cards.map((c) => {
    let score = c.tool.name.toLowerCase() === text || c.tool.id === text ? 8 : c.exact.has(text) ? 5 : c.asked.has(text) ? 1 : 0, near = 0, fit = 0;
    for (const line of c.lines) { let hit = 0, len = 0; for (const w of line) len += weight(w); for (const w of full) if (line.includes(w)) hit += weight(w); near = Math.max(near, (2 * hit) / (all + (len || 1))); }
    for (const w of full) fit += weight(w) * (c.name.has(w) ? 1 : c.says.has(w) ? 0.6 : c.about.has(w) ? 0.25 : 0);
    if (half) { const name = wordsOf(c.tool.name); fit += name[0]?.startsWith(half) ? 2.4 : name.some((w) => w.startsWith(half)) ? 2 : c.plain.some((w) => w.startsWith(half)) ? 1.2 : 0; }
    score += near * 4 + (fit / all) * 2 - c.name.size * 0.02; // Of two that fit as well, the one that does less besides.
    // "PDF to JPG" is not "JPG to PDF".
    if (from && c.ways.some((w) => { const j = w.indexOf('to'); return norm(w[j - 1]) === from[1] && norm(w[j + 1] ?? '') === from[0]; }) && !c.ways.some((w) => { const j = w.indexOf('to'); return norm(w[j - 1]) === from[0] && norm(w[j + 1] ?? '') === from[1]; })) score -= 2;
    return { tool: c.tool, score };
  }).filter((r) => r.score > 0.75).sort((a, b) => b.score - a.score || Number(!!b.tool.popular) - Number(!!a.tool.popular));
}
