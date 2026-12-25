/** Families offered in the studio. `ttf` maps a weight to the file embedded in exported PDFs. */
export interface Family { name: string; css: string; ttf?: Partial<Record<number, string>>; /** Slanted files, where the family has real ones. */ lean?: Partial<Record<number, string>>; /** The weights it comes in. */ weights?: number[]; std?: 'Helvetica' | 'Times' | 'Courier' }
const f = (n: string) => `${import.meta.env.BASE_URL}fonts/${n}.ttf`;
export const FAMILIES: Family[] = [
  { name: 'Lexend', css: 'Lexend', ttf: { 400: f('Lexend-Regular'), 500: f('Lexend-Medium'), 600: f('Lexend-SemiBold'), 700: f('Lexend-Bold'), 800: f('Lexend-ExtraBold') } },
  { name: 'League Spartan', css: 'LeagueSpartan', ttf: { 400: f('LeagueSpartan-Regular'), 700: f('LeagueSpartan-Bold') } },
  { name: 'Abril Fatface', css: 'Abril Fatface', ttf: { 400: f('AbrilFatface-Regular') } },
  { name: 'Press Start 2P', css: 'PressStart2P', ttf: { 400: f('PressStart2P-Regular') } },
  { name: 'Silkscreen', css: 'Silkscreen', ttf: { 400: f('Silkscreen-Regular'), 700: f('Silkscreen-Bold') } },
  { name: 'Redacted Script', css: 'RedactedScript', ttf: { 400: f('RedactedScript-Regular') } },
  { name: 'Helvetica', css: 'Helvetica, Arial, "Liberation Sans"', std: 'Helvetica' }, { name: 'Times', css: '"Times New Roman", Times, "Liberation Serif"', std: 'Times' }, { name: 'Courier', css: '"Courier New", Courier, "Liberation Mono"', std: 'Courier' },
];
const more = new Map<string, Family>();
/** A family by its name. One that is not here yet is fetched, and drawn in Lexend until it comes. */
export const family = (n: string): Family => FAMILIES.find((x) => x.name === n) ?? more.get(n) ?? (() => { const f: Family = { name: n, css: `"${n.replace(/["\\]/g, '')}"`, ttf: {} }; more.set(n, f); void useFont(n); return f; })();
const mine = new Set<string>();
/** The families the person added from a file. */
export const ownFonts = () => [...mine];
export const allFamilies = () => [...FAMILIES, ...more.values()];
export interface Google { name: string; kind: 's' | 'r' | 'd' | 'h' | 'm'; weights: number[]; lean: boolean; range: boolean; scripts: string; latin: boolean }
let list: Promise<Map<string, Google>> | null = null;
/** The Google Fonts library, most used first. Only the list ships with the app. */
export const googleFonts = () => (list ??= import('./google').then(({ GOOGLE }) => new Map(GOOGLE.split('\n').map((l) => { const [name, kind, w, sc = ''] = l.split('|'), v = /^v(\d+)-(\d+)(i?)/.exec(w), [up, slant] = w.split('/');
  const weights = v ? [100, 200, 300, 400, 500, 600, 700, 800, 900].filter((x) => x >= +v[1] && x <= +v[2]) : [...(up || slant)].map((x) => +x * 100); return [name, { name, kind, weights, lean: v ? !!v[3] : !!slant, range: !!v, scripts: sc.replace('!', ''), latin: !sc.includes('!'), ...(v ? { lo: +v[1], hi: +v[2] } : { up, slant }) }] as [string, Google]; }))));
const ask = (g: Google & { lo?: number; hi?: number; up?: string; slant?: string }) => { const fam = g.name.replace(/ /g, '+'); if (g.range) return `${fam}:${g.lean ? `ital,wght@0,${g.lo}..${g.hi};1,${g.lo}..${g.hi}` : `wght@${g.lo}..${g.hi}`}`; const n = (s = '') => [...s].map((x) => +x * 100); return `${fam}:${g.slant ? `ital,wght@${[...n(g.up).map((x) => `0,${x}`), ...n(g.slant).map((x) => `1,${x}`)].join(';')}` : `wght@${n(g.up).join(';')}`}`; };
/** A stylesheet from Google, kept so that it is there without a connection next time. */
async function sheet(url: string): Promise<string> { const box = await caches?.open('jpxo-fonts').catch(() => null), had = await box?.match(url); if (had) return had.text(); const r = await fetch(url, { referrerPolicy: 'no-referrer' }); if (!r.ok) throw new Error(`Font ${r.status}`); await box?.put(url, r.clone()).catch(() => {}); return r.text(); }
const style = (css: string) => { const e = document.createElement('style'); e.dataset.fonts = ''; e.textContent = css; document.head.append(e); return e; };
const got = new Map<string, Promise<boolean>>();
/** Makes a family of the Google Fonts library ready to use. True once its letters can be drawn. */
export function useFont(name: string): Promise<boolean> {
  if (FAMILIES.some((x) => x.name === name || x.css === name) || mine.has(name)) return Promise.resolve(true);
  let p = got.get(name); if (!p) { p = (async () => {
    const g = (await googleFonts()).get(name); if (!g) return false; const css = await sheet(`https://fonts.googleapis.com/css2?family=${ask(g)}&display=swap`); style(css);
    const id = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''), at = (s: string) => Object.fromEntries(g.weights.map((w) => [w, `https://cdn.jsdelivr.net/fontsource/fonts/${id}@latest/latin-${w}-${s}.ttf`]));
    more.set(name, { name, css: `"${name}"`, weights: g.weights, ttf: g.latin ? at('normal') : {}, ...(g.lean && g.latin && { lean: at('italic') }) }); await document.fonts.load(`400 20px "${name}"`).catch(() => {}); tell([name]); return true;
  })().catch(() => { got.delete(name); return false; }); got.set(name, p); } return p;
}
const ears = new Set<(names: string[]) => void>(), tell = (names: string[]) => ears.forEach((f) => f(names));
/** Hears which families have new letters to draw with. */
export const onFonts = (f: (names: string[]) => void) => { ears.add(f); return () => { ears.delete(f); }; };
document.fonts.addEventListener('loadingdone', (e) => { const n = [...new Set((e as FontFaceSetLoadEvent).fontfaces.map((f) => f.family.replace(/^["']|["']$/g, '')))].filter((x) => got.has(x)); if (n.length) tell(n); });
/** Waits until these words can be drawn in their own letters, or a few seconds at most. */
export const wordsReady = (all: { font: string; weight: number; italic: boolean; text: string }[], ms = 8000) => Promise.race([Promise.all(all.map(async (t) => { if (await useFont(t.font)) await document.fonts.load(`${t.italic ? 'italic ' : ''}${t.weight} 20px ${family(t.font).css.split(',')[0].replace(/^"?(.*?)"?$/, '"$1"')}`, t.text || 'a').catch(() => {}); })), new Promise((r) => setTimeout(r, ms))]).then(() => {});
/** The same letters under another name, only those of the family's own name: small enough to show hundreds in a list. */
const seen = new Set<string>(); let due: string[] = [];
export function peek(name: string): string {
  if (FAMILIES.some((x) => x.name === name) || mine.has(name)) return family(name).css; const as = `peek ${name}`;
  if (!seen.has(name)) { seen.add(name); due.push(name); if (due.length === 1) setTimeout(() => { const go = due; due = []; for (let i = 0; i < go.length; i += 12) { const part = go.slice(i, i + 12); void googleFonts().then((l) => sheet(`https://fonts.googleapis.com/css2?${part.map((n) => { const g = l.get(n)!, w = g.weights.includes(400) ? 400 : g.weights[0]; return `family=${n.replace(/ /g, '+')}${w === 400 ? '' : `:wght@${w}`}`; }).join('&')}&text=${encodeURIComponent([...new Set(part.join(''))].sort().join(''))}&display=swap`)).then((css) => style(css.replace(/font-family:\s*'([^']+)'/g, "font-family: 'peek $1'"))).catch(() => part.forEach((n) => seen.delete(n))); } }, 90); }
  return `"${as}", Lexend`;
}
const RECENT = 'jpxo-fonts-recent';
export const recentFonts = (): string[] => { try { return JSON.parse(localStorage.getItem(RECENT) ?? '[]') as string[]; } catch { return []; } };
export const usedFont = (n: string) => { try { localStorage.setItem(RECENT, JSON.stringify([n, ...recentFonts().filter((x) => x !== n)].slice(0, 8))); } catch { /* no room */ } };
/** Adds a font file the person picked, for this session. */
export async function addFont(file: File): Promise<string> {
  const name = file.name.replace(/\.[^.]+$/, ''); const url = URL.createObjectURL(file); const face = new FontFace(name, `url(${url})`); await face.load(); document.fonts.add(face);
  mine.add(name); more.set(name, { name, css: `"${name}"`, ttf: { 400: url } }); return name;
}
export const cssFont = (s: { font: string; size: number; weight: number; italic: boolean }) => `${s.italic ? 'italic ' : ''}${s.weight} ${s.size}px ${/[",]/.test(family(s.font).css) ? family(s.font).css : `"${family(s.font).css}"`}, Lexend, sans-serif`;
export async function loadFonts() { await Promise.all(FAMILIES.filter((x) => x.ttf).flatMap((x) => Object.keys(x.ttf!).map((w) => document.fonts.load(`${w} 20px "${x.css}"`).catch(() => [])))); }
