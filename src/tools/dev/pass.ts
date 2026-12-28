import { below } from './random';
import { WORDS } from './wordlist';
export const SETS = { upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lower: 'abcdefghijklmnopqrstuvwxyz', digit: '0123456789', sign: '!@#$%^&*_-+=?' } as const;
export type Kind = keyof typeof SETS;
export const KINDS = Object.keys(SETS) as Kind[];
/** Letters and figures that are easily taken for one another. */
const ALIKE = /[Il1O0o]/g;
const mix = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = below(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const signs = (kinds: Kind[], clear: boolean) => kinds.map((k) => (clear ? SETS[k].replace(ALIKE, '') : SETS[k]));
/** One of every kind that was asked for, the rest from all of them, in no order. */
export function password(length: number, kinds: Kind[], clear: boolean): string { const sets = signs(kinds, clear), all = sets.join(''); return mix([...sets.slice(0, length).map((s) => s[below(s.length)]), ...Array.from({ length: Math.max(0, length - sets.length) }, () => all[below(all.length)])]).join(''); }
export const phrase = (count: number, between: string, capital: boolean, digit: boolean) => { const w = Array.from({ length: count }, () => WORDS[below(WORDS.length)]).map((x) => (capital ? x[0].toUpperCase() + x.slice(1) : x)); if (digit) { const i = below(count); w[i] += below(10); } return w.join(between); };
/** How many guesses it would take, as a power of two. */
export const bitsOf = (length: number, kinds: Kind[], clear: boolean) => length * Math.log2(signs(kinds, clear).join('').length || 1), bitsOfWords = (count: number, digit: boolean) => count * Math.log2(WORDS.length) + (digit ? Math.log2(10 * count) : 0);
export const strength = (bits: number) => (bits < 45 ? 'weak' : bits < 60 ? 'fair' : bits < 90 ? 'strong' : 'best');
