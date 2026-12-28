/** The text of a page with an empty line where a new heading or paragraph begins, so that a voice stops there. */
export function blocks(items: { str: string; hasEOL?: boolean; transform: number[]; height?: number }[]): string {
  let out = '', y = NaN, h = 0; for (const it of items) { if (it.str.trim()) { const size = Math.hypot(it.transform[2], it.transform[3]) || it.height || 10, gap = Math.abs(y - it.transform[5]); if (out && gap > 1 && (gap > Math.max(size, h) * 1.75 || (gap > Math.max(size, h) * 0.9 && Math.abs(size - h) > h * 0.15))) out = `${out.trimEnd()}\n\n`; y = it.transform[5]; h = size; } out += it.str + (it.hasEOL ? '\n' : ''); }
  return out.trim();
}
/** What is read aloud, sentence by sentence, and in which language. */
export const sentences = (text: string): string[] => text.split(/\n\s*\n/).flatMap(inOne);
function inOne(text: string): string[] {
  const flat = text.replace(/(\p{Ll})-\n(?=\p{Ll})/gu, '$1').replace(/\s+/g, ' ').trim(); if (!flat) return [];
  const Cut = (Intl as unknown as { Segmenter?: new (l?: string, o?: object) => { segment(s: string): Iterable<{ segment: string }> } }).Segmenter, l = Cut ? [...new Cut(undefined, { granularity: 'sentence' }).segment(flat)].map((s) => s.segment) : flat.match(/[^.!?।॥]+[.!?।॥]*\s*/g) ?? [flat], out: string[] = [];
  // Voices stop in the middle of very long ones, so those are cut at a comma or a space.
  for (const s of l) { let rest = s.trim(); while (rest.length > 260) { const part = rest.slice(0, 260), at = Math.max(part.lastIndexOf(', '), part.lastIndexOf('; ')) > 80 ? Math.max(part.lastIndexOf(', '), part.lastIndexOf('; ')) + 1 : part.lastIndexOf(' ') > 80 ? part.lastIndexOf(' ') : 260; out.push(rest.slice(0, at).trim()); rest = rest.slice(at).trim(); } if (rest) out.push(rest); }
  return out;
}
const COMMON: [string, RegExp][] = [['de', /\b(der|die|und|das|ist|nicht|mit|für|ein|eine|von|zu|auf)\b/gi], ['es', /\b(el|los|las|que|una|por|para|con|del|se|es|su)\b/gi], ['fr', /\b(le|les|des|est|une|dans|pour|que|qui|sur|pas|et)\b/gi], ['en', /\b(the|and|of|to|is|that|for|with|was|are|this|it)\b/gi]];
/** The language a text is most likely written in. `mine` settles what looks the same, such as Hindi and Marathi. */
export function tongue(text: string, mine: string): string {
  const some = text.slice(0, 6000), many = (r: RegExp) => some.match(r)?.length ?? 0, scripts: [string, number][] = [['deva', many(/\p{Script=Devanagari}/gu)], ['ta', many(/\p{Script=Tamil}/gu)], ['ml', many(/\p{Script=Malayalam}/gu)], ['te', many(/\p{Script=Telugu}/gu)], ['kn', many(/\p{Script=Kannada}/gu)], ['gu', many(/\p{Script=Gujarati}/gu)], ['bn', many(/\p{Script=Bengali}/gu)], ['pa', many(/\p{Script=Gurmukhi}/gu)], ['ar', many(/\p{Script=Arabic}/gu)], ['ru', many(/\p{Script=Cyrillic}/gu)], ['ja', many(/[\p{Script=Hiragana}\p{Script=Katakana}]/gu)], ['zh', many(/\p{Script=Han}/gu)], ['latn', many(/\p{Script=Latin}/gu)]], [top, n] = scripts.sort((a, b) => b[1] - a[1])[0];
  if (!n) return mine; if (top === 'deva') return mine === 'mr' || /(आहे|आणि|नाही|होते|मध्ये)/.test(some) ? 'mr' : 'hi'; if (top !== 'latn') return top; const l = COMMON.map(([k, r]) => [k, many(r)] as const).sort((a, b) => b[1] - a[1]); return l[0][1] > 1 ? l[0][0] : /^(de|es)$/.test(mine) ? mine : 'en';
}
