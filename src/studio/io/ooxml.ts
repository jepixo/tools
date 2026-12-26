import type JSZip from 'jszip';
import { hexOf } from './kit';

/** What Word, Excel and PowerPoint files have in common: parts that point at one another, a theme, and lengths in their own small units. */
export const kids = (e: Element | null | undefined, n?: string): Element[] => (e ? [...e.children].filter((c) => !n || c.localName === n) : []);
export const kid = (e: Element | null | undefined, ...path: string[]): Element | undefined => { let x = e ?? undefined; for (const n of path) { if (!x) return undefined; x = [...x.children].find((c) => c.localName === n); } return x; };
export const all = (e: Element | Document | null | undefined, n: string): Element[] => (e ? [...e.getElementsByTagNameNS('*', n)] : []);
/** An attribute, whatever its prefix. */
export const at = (e: Element | null | undefined, n: string): string | undefined => { if (!e) return undefined; const v = e.getAttribute(n); if (v !== null) return v; for (const a of e.attributes) if (a.localName === n) return a.value; return undefined; };
export const num = (e: Element | null | undefined, n: string): number | undefined => { const v = at(e, n); if (v === undefined || v === '') return undefined; const x = parseFloat(v); return Number.isFinite(x) ? (/pt$/.test(v) ? x * 20 : x) : undefined; };
/** On unless it says otherwise. */
export const yes = (e: Element | undefined): boolean | undefined => (e ? !/^(0|false|off|none)$/i.test(at(e, 'val') ?? '1') : undefined);
export const EMU = 12700;

export interface Part { path: string; xml: Document; rel: (id: string | undefined) => { path: string; out: boolean; type: string } | undefined; rels: { id: string; path: string; type: string }[] }
const join = (from: string, to: string) => { if (to.startsWith('/')) return to.slice(1); const l = from.split('/').slice(0, -1); for (const p of to.split('/')) if (p === '..') l.pop(); else if (p !== '.') l.push(p); return l.join('/'); };
export class Pack {
  private had = new Map<string, Promise<Part | null>>(); private names: Map<string, string>;
  constructor(readonly zip: JSZip) { this.names = new Map(Object.keys(zip.files).map((k) => [k.toLowerCase(), k])); }
  file(path: string) { return this.zip.file(path) ?? this.zip.file(this.names.get(path.toLowerCase()) ?? '') ?? this.zip.file(this.names.get(decodeURIComponent(path).toLowerCase()) ?? ''); }
  bytes(path: string) { return this.file(path)?.async('uint8array') ?? Promise.resolve(null); }
  part(path: string | undefined): Promise<Part | null> { if (!path) return Promise.resolve(null); let p = this.had.get(path); if (!p) { p = this.load(path); this.had.set(path, p); } return p; }
  private async load(path: string): Promise<Part | null> {
    const f = this.file(path); if (!f) return null; const xml = parse(await f.async('string')), k = path.lastIndexOf('/'), r = this.file(`${path.slice(0, k + 1)}_rels/${path.slice(k + 1)}.rels`), rels = r ? all(parse(await r.async('string')), 'Relationship').map((e) => ({ id: at(e, 'Id') ?? '', type: (at(e, 'Type') ?? '').split('/').pop()!, out: at(e, 'TargetMode') === 'External', path: at(e, 'TargetMode') === 'External' ? at(e, 'Target') ?? '' : join(path, at(e, 'Target') ?? '') })) : [], by = new Map(rels.map((x) => [x.id, x]));
    return { path, xml, rels, rel: (id) => (id === undefined ? undefined : by.get(id)) };
  }
  /** The part that all others hang on. */
  async main(): Promise<Part | null> { const r = this.file('_rels/.rels'); if (!r) return null; const e = all(parse(await r.async('string')), 'Relationship').find((x) => /\/officeDocument$/.test(at(x, 'Type') ?? '')); return this.part(join('', at(e, 'Target') ?? '')); }
  of(p: Part | null, type: string) { return this.part(p?.rels.find((r) => r.type === type)?.path); }
}
export const parse = (s: string) => new DOMParser().parseFromString(s.replace(/^\uFEFF/, ''), 'application/xml');
export async function unpack(f: Blob): Promise<Pack> { const { default: Z } = await import('jszip'); return new Pack(await Z.loadAsync(f)); }

/** Colours and fonts by name. */
export interface Theme { colours: Record<string, string>; major: string; minor: string }
const PRESET: Record<string, string> = { black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00', gray: '#808080', grey: '#808080', orange: '#ffa500', purple: '#800080', cyan: '#00ffff', magenta: '#ff00ff' };
export function themeOf(p: Part | null): Theme {
  const c: Record<string, string> = { dk1: '#000000', lt1: '#ffffff', dk2: '#44546a', lt2: '#e7e6e6', accent1: '#4472c4', accent2: '#ed7d31', accent3: '#a5a5a5', accent4: '#ffc000', accent5: '#5b9bd5', accent6: '#70ad47', hlink: '#0563c1', folHlink: '#954f72' }; const s = p && all(p.xml, 'clrScheme')[0]; for (const e of kids(s)) { const v = kid(e, 'srgbClr'), y = kid(e, 'sysClr'), h = at(v, 'val') ?? at(y, 'lastClr'); if (h) c[e.localName] = `#${h.toLowerCase()}`; }
  const f = p && all(p.xml, 'fontScheme')[0]; return { colours: c, major: at(kid(f, 'majorFont', 'latin'), 'typeface') || 'Calibri Light', minor: at(kid(f, 'minorFont', 'latin'), 'typeface') || 'Calibri' };
}
export const rgbOf = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255 || 0) as [number, number, number];
export function hslOf([r, g, b]: [number, number, number]): [number, number, number] { const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); return [((M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60) % 360, s, l]; }
export function rgbFrom([h, s, l]: [number, number, number]): [number, number, number] { const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2, k = Math.floor(h / 60) % 6, [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][k]; return [r + m, g + m, b + m]; }
/** Lighter above zero and darker below, as Excel says it. */
/** From the numbers of a colour to the amount of light, and back. Office mixes shades by light. */
const straight = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4), curved = (x: number) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);
export const tinted = (h: string, t: number) => { if (!t) return h; const [a, s, l] = hslOf(rgbOf(h)); return hexOf(...rgbFrom([a, s, t < 0 ? l * (1 + t) : l * (1 - t) + t])); };
/** A colour of a drawing, with everything that is done to it. `map` gives the names of a slide those of the theme. */
export function inkOf(e: Element | null | undefined, th: Theme, map: Record<string, string> = {}, own?: string): string | undefined {
  const c = e && (/Clr$/.test(e.localName) ? e : kids(e).find((x) => /Clr$/.test(x.localName))); if (!c) return undefined; const v = at(c, 'val') ?? ''; let h: string | undefined;
  switch (c.localName) { case 'srgbClr': h = `#${v}`; break; case 'sysClr': h = `#${at(c, 'lastClr') ?? (/window$/.test(v) ? 'ffffff' : '000000')}`; break; case 'schemeClr': { if (v === 'phClr') { h = own; break; } const n = map[v] ?? ({ tx1: 'dk1', bg1: 'lt1', tx2: 'dk2', bg2: 'lt2' } as Record<string, string>)[v] ?? v; h = th.colours[n]; break; } case 'prstClr': h = PRESET[v] ?? PRESET[v.replace(/^(dk|lt|med|dark|light|medium)/, '').toLowerCase()] ?? '#808080'; break; case 'scrgbClr': h = hexOf(...(['r', 'g', 'b'].map((k) => { const x = (num(c, k) ?? 0) / 100000; return x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055; }) as [number, number, number])); break; case 'hslClr': h = hexOf(...rgbFrom([(num(c, 'hue') ?? 0) / 60000, (num(c, 'sat') ?? 0) / 100000, (num(c, 'lum') ?? 0) / 100000])); break; }
  if (!h) return undefined; let rgb = rgbOf(h), a = h.length > 7 ? parseInt(h.slice(7, 9), 16) / 255 : 1;
  for (const m of kids(c)) { const q = (num(m, 'val') ?? 0) / 100000, l = hslOf(rgb); switch (m.localName) { case 'alpha': a = q; break; case 'lumMod': rgb = rgbFrom([l[0], l[1], Math.min(1, l[2] * q)]); break; case 'lumOff': rgb = rgbFrom([l[0], l[1], Math.min(1, Math.max(0, l[2] + q))]); break; case 'satMod': rgb = rgbFrom([l[0], Math.min(1, l[1] * q), l[2]]); break; case 'shade': rgb = rgb.map((x) => curved(straight(x) * q)) as typeof rgb; break; case 'tint': rgb = rgb.map((x) => curved(1 - (1 - straight(x)) * q)) as typeof rgb; break; case 'inv': rgb = rgb.map((x) => 1 - x) as typeof rgb; break; case 'gray': { const y = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11; rgb = [y, y, y]; break; } } }
  return hexOf(...rgb, a);
}

const ALIKE: Record<string, string> = { calibri: 'Carlito', calibrilight: 'Carlito', cambria: 'Caladea', cambriamath: 'Caladea', arial: 'Arimo', arialmt: 'Arimo', helvetica: 'Arimo', timesnewroman: 'Tinos', times: 'Tinos', timesnewromanpsmt: 'Tinos', couriernew: 'Cousine', consolas: 'Cousine', georgia: 'Gelasio', comicsansms: 'Comic Neue', aptos: 'Carlito', aptosdisplay: 'Carlito', aptosnarrow: 'Carlito', segoeui: 'Open Sans', verdana: 'Open Sans', tahoma: 'Open Sans', trebuchetms: 'Fira Sans', garamond: 'EB Garamond', centurygothic: 'Questrial', bookantiqua: 'Gelasio', palatinolinotype: 'Gelasio', franklingothicbook: 'Libre Franklin', gillsansmt: 'Lato', candara: 'Lato', corbel: 'Lato', constantia: 'Gelasio', impact: 'Anton', arialnarrow: 'Archivo Narrow', arialblack: 'Archivo Black' };
/** A free font with letters as wide as those of one that comes with Office. */
export const stand = (n: string) => ALIKE[n.toLowerCase().replace(/[^a-z]/g, '')];
/** How high a line is in a font, as a share of its size. */
export const natural = (n: string) => (/calibri|aptos|carlito/i.test(n) ? 1.22 : /cambria/i.test(n) ? 1.17 : /segoe|open ?sans|verdana|tahoma/i.test(n) ? 1.25 : /courier/i.test(n) ? 1.13 : 1.15);
/** Signs of the old picture fonts. */
const PICTS: Record<string, string> = { '\uf0b7': '•', '\uf0a7': '▪', '\uf0d8': '›', '\uf0fc': '✓', '\uf0fe': '☑', '\uf0a8': '☐', '\uf06f': '☐', '\uf076': '❖', '\uf0e0': '→', '\uf0df': '←', '\uf0e8': '➔', '\uf04a': '☺', '\uf02d': '–', '\uf0d0': '–', '§': '▪', 'Ø': '›', 'ü': '✓', o: '◦' };
export const signOf = (t: string, font = '') => (/wingdings|symbol|webdings|courier/i.test(font) || /[\uf000-\uf0ff]/.test(t) ? PICTS[t] ?? (/[\uf000-\uf0ff]/.test(t) ? '•' : t) : t);
