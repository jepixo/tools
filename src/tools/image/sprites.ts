/** Where each picture goes on a sprite sheet, and the code that finds it again. */
export interface Grid { w: number; h: number; at: { x: number; y: number }[] }
/** Rows of `columns` pictures. Without a number they stand in one row up to eight, and close to a square after that. */
export function gridOf(count: number, columns: number, w: number, h: number, gap: number): Grid {
  const across = Math.max(1, Math.min(count, columns || (count <= 8 ? count : Math.ceil(Math.sqrt((count * h) / w)) || 1))), down = Math.ceil(count / across);
  return { w: across * w + (across - 1) * gap, h: down * h + (down - 1) * gap, at: Array.from({ length: count }, (_, i) => ({ x: (i % across) * (w + gap), y: Math.floor(i / across) * (h + gap) })) };
}
/** Names that can stand in a style sheet, none of them twice. */
function classes(names: string[]): string[] { const had = new Set<string>(); return names.map((n) => { const base = n.trim().replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') || 'picture'; let name = base; for (let i = 2; had.has(name); i++) name = `${base}-${i}`; had.add(name); return name; }); }
export const sheetCss = (names: string[], g: Grid, w: number, h: number) => `.sprite { display: inline-block; width: ${w}px; height: ${h}px; background: url(spritesheet.png) no-repeat; }\n${classes(names).map((n, i) => `.sprite-${n} { background-position: ${-g.at[i].x || 0}px ${-g.at[i].y || 0}px; }`).join('\n')}\n`;
/** The layout that game engines read, such as Phaser and PixiJS. */
export const sheetJson = (names: string[], g: Grid, w: number, h: number) => JSON.stringify({ frames: Object.fromEntries(classes(names).map((n, i) => [n, { frame: { ...g.at[i], w, h }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w, h }, sourceSize: { w, h } }])), meta: { image: 'spritesheet.png', format: 'RGBA8888', size: { w: g.w, h: g.h }, scale: '1' } }, null, 2);
