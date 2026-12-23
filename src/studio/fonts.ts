/** Families offered in the studio. `ttf` maps a weight to the file embedded in exported PDFs. */
export interface Family { name: string; css: string; ttf?: Partial<Record<number, string>>; std?: 'Helvetica' | 'Times' | 'Courier' }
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
export const family = (n: string): Family => FAMILIES.find((x) => x.name === n) ?? more.get(n) ?? FAMILIES[0];
export const allFamilies = () => [...FAMILIES, ...more.values()];
/** Adds a font file the person picked, for this session. */
export async function addFont(file: File): Promise<string> {
  const name = file.name.replace(/\.[^.]+$/, ''); const url = URL.createObjectURL(file); const face = new FontFace(name, `url(${url})`); await face.load(); document.fonts.add(face);
  more.set(name, { name, css: `"${name}"`, ttf: { 400: url } }); return name;
}
export const cssFont = (s: { font: string; size: number; weight: number; italic: boolean }) => `${s.italic ? 'italic ' : ''}${s.weight} ${s.size}px ${/[",]/.test(family(s.font).css) ? family(s.font).css : `"${family(s.font).css}"`}, Lexend, sans-serif`;
export async function loadFonts() { await Promise.all(FAMILIES.filter((x) => x.ttf).flatMap((x) => Object.keys(x.ttf!).map((w) => document.fonts.load(`${w} 20px "${x.css}"`).catch(() => [])))); }
