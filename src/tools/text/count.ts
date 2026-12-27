/** Writing that puts no spaces between its words. */
const JOINED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
/** Short forms whose dot does not end a sentence, and single letters such as the J. of J. Smith. */
const SHORT = /(?:^|[\s("'])(?:mr|mrs|ms|dr|prof|sr|jr|st|vs|no|nos|fig|eq|approx|e\.g|i\.e|cf|al|inc|ltd|co|rs|shri|smt|kum|adv|bzw|z\.b|ca|nr|sra|srta|ud|p\.\s?ej|\p{Lu})\.\s*$/iu;

/** The words of a text, as a word processor counts them: what stands between two spaces, if it has a letter or a digit in it. */
export function wordsOf(text: string): string[] {
  const out: string[] = []; let cut: Intl.Segmenter | undefined;
  for (const w of text.match(/\S+/g) ?? []) {
    if (!/[\p{L}\p{N}]/u.test(w)) continue;
    if (JOINED.test(w)) { cut ??= new Intl.Segmenter(undefined, { granularity: 'word' }); for (const s of cut.segment(w)) if (s.isWordLike) out.push(s.segment); } else out.push(w);
  }
  return out;
}
export function sentencesOf(text: string): number {
  if (!text.trim()) return 0;
  let n = 0, open = false;
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(text)) { if (/[\p{L}\p{N}]/u.test(segment) && !open) n++; open = SHORT.test(segment) && !/\n\s*$/.test(segment); }
  return n;
}

/** Everything there is to count. A reader takes in about 238 words a minute, and a speaker says about 150. */
export function counted(text: string) {
  const words = wordsOf(text), n = words.length, often = new Map<string, number>();
  for (const w of words) { const k = w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}\p{M}]+$/gu, ''); if ([...k].length > 3) often.set(k, (often.get(k) ?? 0) + 1); }
  let letters = 0, all = 0; for (const c of text) { if (c !== '\n' && c !== '\r') all++; if (!/\s/.test(c)) letters++; }
  return { words: n, letters, /** Without line breaks. */ all, chars: all + (text.match(/\r?\n/g)?.length ?? 0), sentences: sentencesOf(text), paragraphs: text.split(/\n+/).filter((l) => l.trim()).length, lines: text ? text.split(/\r?\n/).length : 0, minutes: n / 238, aloud: n / 150, often: [...often].sort((a, b) => b[1] - a[1]).slice(0, 8).filter(([, k]) => k > 1) };
}
