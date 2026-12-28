export type Fix = 'spaces' | 'hidden' | 'empty' | 'quotes' | 'tags' | 'breaks' | 'emoji' | 'links' | 'marks';
export const FIXES: Fix[] = ['spaces', 'hidden', 'empty', 'quotes', 'tags', 'breaks', 'emoji', 'links', 'marks'];
/** What nearly every pasted text can do with, and what changes no word. */
export const USUAL: Fix[] = ['spaces', 'hidden', 'empty'];

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', copy: '©', reg: '®', trade: '™', hellip: '…', mdash: '\u2014', ndash: '–', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bull: '•', middot: '·', euro: '€', pound: '£', yen: '¥', cent: '¢', deg: '°', times: '×', divide: '÷', laquo: '«', raquo: '»', sect: '§', para: '¶', plusmn: '±', frac12: '½', eacute: 'é', egrave: 'è', agrave: 'à', aacute: 'á', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', ccedil: 'ç', iexcl: '¡', iquest: '¿', shy: '', zwnj: '\u200c', zwj: '\u200d', ensp: ' ', emsp: ' ', thinsp: ' ', rarr: '→', larr: '←' };
const codes = (s: string) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z][a-z\d]*));/gi, (all, d, h, n) => { if (n) return NAMED[n] ?? NAMED[n.toLowerCase()] ?? all; const c = parseInt(d ?? h, d ? 10 : 16); return c > 0 && c <= 0x10ffff && !(c >= 0xd800 && c <= 0xdfff) ? String.fromCodePoint(c) : all; });
/** Takes a page's tags out, and leaves the lines where the page had them. */
export function untag(s: string) {
  const bare = s.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|head|title)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '').replace(/<br\s*\/?>/gi, '\n').replace(/<li\b[^>]*>/gi, '\n• ').replace(/<\/(p|div|h[1-6]|ul|ol|table|tr|blockquote|section|article|header|footer)\s*>/gi, '\n').replace(/<\/t[dh]\s*>/gi, '\t');
  // Only what looks like a tag: "a < b and c > d" stays.
  return codes(bare.replace(/<\/?[a-z][a-z\d-]*(?:\s+[^<>]*|\s*\/?)>/gi, '').replace(/<!doctype[^>]*>/gi, ''));
}
/** Signs nobody can see: they break searches, passwords and code. A joiner stays between letters that need it and inside an emoji. */
const HIDDEN = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u00ad\u034f\u061c\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u2064\u2066-\u206f\ufeff\ufff9-\ufffb]/g, JOINER = /(?<![\p{L}\p{M}\p{Extended_Pictographic}\p{EMod}\ufe0f])[\u200c\u200d]|[\u200c\u200d](?![\p{L}\p{M}\p{Extended_Pictographic}])/gu, WIDE = /[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]/g;
const EMOJI = /(?:\p{Regional_Indicator}{2}|[\d#*]\ufe0f?\u20e3|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\ufe0f?)\p{EMod}?(?:\u200d(?:\p{Emoji_Presentation}|\p{Extended_Pictographic})\ufe0f?\p{EMod}?)*)[\ufe0f\u{e0020}-\u{e007f}]*/gu;
const isText = (c: string) => /^[©®™↔-↩▪-◾☀-☄]$/u.test(c);

export function clean(text: string, fixes: Fix[]): string {
  const on = new Set(fixes); let s = text.replace(/\r\n?|\u2028|\u2029/g, '\n');
  if (on.has('tags')) s = untag(s);
  if (on.has('links')) s = s.replace(/\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/gi, '').replace(/\bwww\.[^\s<>"']+[^\s<>"'.,;:!?)\]]/gi, '');
  if (on.has('emoji')) s = s.replace(EMOJI, (m) => (isText(m) ? m : ''));
  if (on.has('hidden')) s = s.replace(HIDDEN, '').replace(JOINER, '').replace(WIDE, ' ');
  if (on.has('quotes')) s = s.replace(/[“”„‟«»]/g, '"').replace(/[‘’‚‛]/g, "'").replace(/[\u2013\u2014\u2015\u2212]/g, '-').replace(/…/g, '...');
  // Only over Latin letters: in Hindi or Tamil such signs are vowels.
  if (on.has('marks')) s = s.normalize('NFD').replace(/(?<=\p{Script=Latin})\p{M}+/gu, '').normalize('NFC').replace(/ß/g, 'ss').replace(/ø/g, 'o').replace(/Ø/g, 'O').replace(/æ/g, 'ae').replace(/Æ/g, 'AE').replace(/œ/g, 'oe').replace(/ł/g, 'l').replace(/Ł/g, 'L');
  if (on.has('breaks')) s = s.replace(/-\n(?=\p{Ll})/gu, '').split(/\n[ \t]*\n+/).map((p) => p.replace(/[ \t]*\n[ \t]*/g, ' ')).join('\n\n');
  if (on.has('spaces')) s = s.replace(/[ \t\u00a0]+/g, ' ').replace(/^ | $/gm, '');
  if (on.has('empty')) s = s.replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, '\n\n').replace(/^(?:[ \t]*\n)+|(?:\n[ \t]*)+$/g, '');
  return s;
}
export const hiddenIn = (s: string) => (s.match(HIDDEN)?.length ?? 0) + (s.match(JOINER)?.length ?? 0);
