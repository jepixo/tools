/** Numbers in English words, of any size, the Indian way and the Western way. */
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion', 'quadrillion', 'quintillion', 'sextillion', 'septillion', 'octillion', 'nonillion', 'decillion'];
/** The most digits before the point that the Western names reach. */
export const LONGEST = SCALES.length * 3;

const upTo999 = (n: number): string => (n < 20 ? ONES[n] : n < 100 ? TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '') : `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${upTo999(n % 100)}` : ''}`);
const western = (n: bigint): string => { const parts: string[] = []; for (let i = 0, rest = n; rest > 0n; i++, rest /= 1000n) { const three = Number(rest % 1000n); if (three) parts.unshift(upTo999(three) + (SCALES[i] ? ` ${SCALES[i]}` : '')); } return parts.join(' '); };
/** Crores are counted in lakh and thousand again: 1,00,00,00,00,000 is ten thousand crore. */
const indian = (n: bigint): string => [
  n >= 10_000_000n ? `${indian(n / 10_000_000n)} crore` : '',
  (n % 10_000_000n) / 100_000n ? `${upTo999(Number((n % 10_000_000n) / 100_000n))} lakh` : '',
  (n % 100_000n) / 1000n ? `${upTo999(Number((n % 100_000n) / 1000n))} thousand` : '',
  upTo999(Number(n % 1000n)),
].filter(Boolean).join(' ');

export type Way = 'indian' | 'western';
export interface Typed { minus: boolean; whole: bigint; /** The digits after the point, as typed. */ part: string }
/** Reads "2,50,000.75", "₹ 500/-" or "1 000 000"; nothing for anything else, or for more digits than there are names for. */
export function readNumber(text: string): Typed | null {
  const m = /^(?:rs\.?|inr|usd|eur|gbp|[₹$€£])?([+-]?)(?:rs\.?|[₹$€£])?(\d*)(?:\.(\d*))?(?:\/-|₹|€|£|\$)?$/i.exec(text.replace(/[\s,_']/g, ''));
  if (!m || !(m[2] || m[3])) return null;
  const whole = m[2].replace(/^0+(?=\d)/, ''); return whole.length > LONGEST ? null : { minus: m[1] === '-', whole: BigInt(whole || 0), part: m[3] ?? '' };
}
const whole = (n: bigint, way: Way) => (n ? (way === 'indian' ? indian : western)(n) : 'zero');
export function inWords({ minus, whole: n, part }: Typed, way: Way): string {
  const point = part.replace(/0+$/, ''); return `${minus && (n || point) ? 'minus ' : ''}${whole(n, way)}${point ? ` point ${[...point].map((d) => ONES[Number(d)] || 'zero').join(' ')}` : ''}`;
}

/** What money is called: one, several, and its hundredths. */
export const MONEY = { INR: ['Rupee', 'Rupees', 'Paisa', 'Paise'], USD: ['Dollar', 'Dollars', 'Cent', 'Cents'], EUR: ['Euro', 'Euros', 'Cent', 'Cents'], GBP: ['Pound', 'Pounds', 'Penny', 'Pence'], AED: ['Dirham', 'Dirhams', 'Fils', 'Fils'] } as const;
export type Currency = keyof typeof MONEY;
const title = (s: string) => s.replace(/(^|[ -])[a-z]/g, (c) => c.toUpperCase());
/** The way it is written on a cheque. Rupees come first, other money after the number. More than two digits after the point are rounded. */
export function onCheque({ minus, whole: n, part }: Typed, money: Currency, way: Way): string {
  const digits = `${part}000`.slice(0, 3); let small = BigInt(digits.slice(0, 2)) + (digits[2] >= '5' ? 1n : 0n), big = n; if (small === 100n) { small = 0n; big += 1n; }
  const [one, many, bit, bits] = MONEY[money], say = (x: bigint) => title(whole(x, way)), sign = minus && (big || small) ? 'Minus ' : '';
  const coins = small ? `${say(small)} ${small === 1n ? bit : bits}` : '';
  const notes = !big && small ? '' : money === 'INR' ? `Rupees ${say(big)}` : `${say(big)} ${big === 1n ? one : many}`;
  return `${sign}${[notes, coins].filter(Boolean).join(' and ')} Only`;
}
