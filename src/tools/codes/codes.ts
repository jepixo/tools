/** What goes into a QR code, how it is drawn, and plain barcodes. */
import QRCode from 'qrcode';

export type Kind = 'text' | 'wifi' | 'contact' | 'upi' | 'whatsapp' | 'code128' | 'ean13';
export const KINDS: Kind[] = ['text', 'wifi', 'contact', 'upi', 'whatsapp', 'code128', 'ean13'];
/** The boxes of each kind, the needed ones first. */
export const FIELDS: Record<Kind, string[]> = { text: ['text'], wifi: ['ssid', 'pass', 'lock'], contact: ['name', 'phone', 'email', 'org', 'site'], upi: ['vpa', 'payee', 'amount', 'note'], whatsapp: ['phone', 'message'], code128: ['code'], ean13: ['digits'] };
const wifi = (s: string) => s.replace(/[\\;,":]/g, '\\$&'), card = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

/** The text inside the code, or '' while something needed is missing. */
export function contentOf(kind: Kind, f: Record<string, string>): string {
  const g = (k: string) => (f[k] ?? '').trim();
  if (kind === 'text') return f.text?.trim() ? f.text : '';
  if (kind === 'wifi') { const lock = g('lock') || 'WPA'; return g('ssid') && (lock === 'nopass' || f.pass) ? `WIFI:T:${lock};S:${wifi(f.ssid)};${lock === 'nopass' ? '' : `P:${wifi(f.pass ?? '')};`};` : ''; }
  if (kind === 'contact') { if (!g('name')) return ''; const parts = g('name').split(/\s+/), last = parts.length > 1 ? parts.pop()! : ''; return ['BEGIN:VCARD', 'VERSION:3.0', `N:${card(last)};${card(parts.join(' '))};;;`, `FN:${card(g('name'))}`, g('org') && `ORG:${card(g('org'))}`, g('phone') && `TEL;TYPE=CELL:${g('phone').replace(/[^\d+]/g, '')}`, g('email') && `EMAIL:${card(g('email'))}`, g('site') && `URL:${g('site')}`, 'END:VCARD'].filter(Boolean).join('\n'); }
  if (kind === 'upi') { if (!/^[\w.-]+@[\w.-]+$/.test(g('vpa'))) return ''; const amount = Number(g('amount').replace(/,/g, '')), q = [['pa', g('vpa')], ['pn', g('payee')], ['am', amount > 0 ? amount.toFixed(2) : ''], ['cu', 'INR'], ['tn', g('note')]].filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v).replace('%40', '@')}`); return `upi://pay?${q.join('&')}`; }
  if (kind === 'whatsapp') { let n = g('phone').replace(/\D/g, '').replace(/^00/, ''); if (n.length === 10 && /^[6-9]/.test(n) && !/^\s*(\+|00)/.test(f.phone)) n = `91${n}`; return n.length >= 8 && n.length <= 15 ? `https://wa.me/${n}${f.message?.trim() ? `?text=${encodeURIComponent(f.message.trim())}` : ''}` : ''; }
  if (kind === 'code128') return /^[\x20-\x7e]{1,80}$/.test(f.code ?? '') && f.code.trim() ? f.code : '';
  const d = g('digits').replace(/[\s-]/g, ''); return /^\d{12,13}$/.test(d) && (d.length === 12 || d === withCheck(d.slice(0, 12))) ? withCheck(d.slice(0, 12)) : '';
}
/** An EAN with its last digit, which checks the others. */
export const withCheck = (d12: string) => d12 + ((10 - ([...d12].reduce((n, c, i) => n + Number(c) * (i % 2 ? 3 : 1), 0) % 10)) % 10);

/** Black and white squares, or bars that are one high. */
export interface Cells { w: number; h: number; on: (x: number, y: number) => boolean; bars: boolean }
/** Throws when the text is too long for any QR code. A logo needs the kind that still reads with a part covered. */
export function qr(text: string, logo: boolean): Cells {
  const level = logo ? 'H' : text.length < 300 ? 'M' : 'L', m = QRCode.create(text, { errorCorrectionLevel: level }).modules; return { w: m.size, h: m.size, bars: false, on: (x, y) => !!m.get(y, x) };
}
const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
const bars = (bits: string): Cells => ({ w: bits.length, h: 1, bars: true, on: (x) => bits[x] === '1' });
/** Letters, digits and signs. Long runs of digits are packed in pairs. */
export function code128(text: string): Cells {
  const v: number[] = []; let c = /^\d{4,}/.test(text) || /^\d\d$/.test(text); v.push(c ? 105 : 104);
  for (let i = 0; i < text.length;) {
    const run = /^\d*/.exec(text.slice(i))![0].length;
    if (c) { if (run >= 2) { v.push(Number(text.slice(i, i + 2))); i += 2; continue; } v.push(100); c = false; } else if (run >= 6 || (run >= 4 && i + run === text.length)) { if (run % 2) { v.push(text.charCodeAt(i) - 32); i++; } v.push(99); c = true; continue; }
    v.push(text.charCodeAt(i) - 32); i++;
  }
  v.push(v.reduce((n, x, i) => n + x * Math.max(1, i), 0) % 103, 106); return bars(v.map((x) => [...C128[x]].map((w, i) => (i % 2 ? '0' : '1').repeat(Number(w))).join('')).join(''));
}
const EAN = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], FIRST = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
export function ean13(digits: string): Cells {
  const flip = (s: string) => [...s].map((b) => (b === '1' ? '0' : '1')).join(''), back = (s: string) => [...s].reverse().join(''), side = FIRST[Number(digits[0])], left = [...digits.slice(1, 7)].map((d, i) => (side[i] === 'L' ? EAN[Number(d)] : back(flip(EAN[Number(d)])))).join(''), right = [...digits.slice(7)].map((d) => flip(EAN[Number(d)])).join('');
  return bars(`101${left}01010${right}101`);
}

export interface Look { front: string; back: string; logo: string | null; /** Written under a barcode. */ words?: string }
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
/** The code with the empty edge that scanners need, as an SVG with one path. */
export function svgOf(c: Cells, o: Look): string {
  const edge = c.bars ? 11 : 4, tall = c.bars ? Math.round(c.w * 0.42) : c.h, below = c.bars && o.words ? 14 : 0, w = c.w + edge * 2, h = tall + edge * 2 + below; let d = '';
  for (let y = 0; y < c.h; y++) for (let x = 0; x < c.w; x++) { if (!c.on(x, y)) continue; let n = 1; while (x + n < c.w && c.on(x + n, y)) n++; d += `M${x + edge} ${y + edge}h${n}v${c.bars ? tall : 1}h-${n}z`; x += n - 1; }
  const s = c.w * 0.22, at = edge + (c.w - s) / 2, logo = o.logo && !c.bars ? `<rect x="${at - 1}" y="${at - 1}" width="${s + 2}" height="${s + 2}" rx="1.5" fill="${o.back}"/><image href="${o.logo}" x="${at}" y="${at}" width="${s}" height="${s}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 10}" height="${h * 10}" shape-rendering="crispEdges"><rect width="${w}" height="${h}" fill="${o.back}"/><path fill="${o.front}" d="${d}"/>${logo}${below ? `<text x="${w / 2}" y="${tall + edge + 12}" text-anchor="middle" font-family="monospace" font-size="${Math.min(12, (c.w / o.words!.length) * 1.5)}" fill="${o.front}">${esc(o.words!)}</text>` : ''}</svg>`;
}
