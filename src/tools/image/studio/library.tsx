import React, { useState } from 'react';
import { IconLayout, IconPlayerPlay, IconShape } from '@tabler/icons-react';
import { cx, toast } from '../../../ui';
import { assets } from '../../../studio/assets';
import { newPage } from '../../../studio/boards';
import { intoFrame } from '../../../studio/ops';
import { find, make, moveBy, unionBox, walk, type Node } from '../../../studio/model';
import { fitPage, viewCentre } from '../../../studio/Stage';
import { add, curPage, edit, get, patch, redraw, selected, set, useStudio } from '../../../studio/store';
import { insertBlock, nearest, written } from '../../../studio/write';
import { asBlock, isBlock } from '../../../studio/written';
import { fit } from '../../../studio/text';
import { Moves, TextLooks } from '../../../studio/Shelves';
import { wearLook, isText, type TextLook } from '../../../studio/looks';
import { begin, glimpse, rekey, timeOf } from '../../../studio/play';
import { show as filled } from '../../../studio/sheet/formula';
import type { Play, Show } from '../../../studio/model';
import { menu, type Acts } from '../../media/Ctx';
import { EffectsShelf } from '../../video/colour';
import { after, outOf, remove } from '../../video/graph';
import { Library as Files, TABS as VIDEO, type LibraryTab } from '../../video/Library';
import type { Asset, Clip, Grade, TextItem } from '../../video/model';
import { DRAG_TYPE, useStudio as useClips } from '../../video/studio';
import type { PaneProps } from '../../media/panes';
import { useDoc } from './bits';
import { shelf, takesEffects, thumbOf } from './bridge';
import { useImage } from './context';
import { Starts, fresh } from './builds';
import { onSlides } from '../../../studio/deck';
import { peek } from '../../../studio/present';

const T = (x: number, y: number, w: number, size: number, text: string, p: object = {}): Node => fit(make.text({ x, y, w, h: size }, text, { size, auto: false, ...p }), text);
const B = (x: number, y: number, w: number, h: number, fill: string, p: object = {}) => make.rect({ x, y, w, h }, { fill, ...p }), F = (x: number, y: number, w: number, h: number, p: object = {}) => make.image({ x, y, w, h }, '', { name: 'Picture frame', ...p }), O = (x: number, y: number, w: number, h: number, fill: string) => make.ellipse({ x, y, w, h }, { fill });
/** Pages that are half done: size, colour and what lies on them. */
const PAGES: [string, number, number, string, () => Node[]][] = [
  ['Post', 1080, 1080, '#f4efe6', () => [F(80, 80, 920, 620, { radius: 28 }), T(80, 750, 920, 92, 'Your headline', { weight: 800, line: 1, letter: -3 }), T(80, 870, 760, 34, 'One sentence that says what it is about.', { fill: '#6b6459' }), O(900, 900, 100, 100, '#e03131')]],
  ['Story', 1080, 1920, '#141414', () => [F(0, 0, 1080, 1180), T(80, 1260, 920, 130, 'Out now', { weight: 800, fill: '#ffffff', line: 1, letter: -4 }), T(80, 1430, 820, 42, 'Tell them when, where and why.', { fill: '#bfbfbf' }), B(80, 1660, 420, 110, '#f2aa00', { radius: 55 }), T(80, 1688, 420, 40, 'Find out more', { align: 'center', weight: 700, fill: '#141414' })]],
  ['Magazine page', 595, 842, '#ffffff', () => [T(40, 36, 515, 10, 'JOURNAL  /  04', { letter: 2, weight: 600, fill: '#8c8c8c' }), T(40, 64, 515, 58, 'A quiet place\nby the water', { weight: 800, line: 1, letter: -2 }), F(40, 200, 515, 300), T(40, 524, 248, 11, 'Start the story here. A column of this width holds about eight words on a line, which reads well.\n\nKeep going until the page is full, then add another one.', { line: 1.55 }), T(307, 524, 248, 11, 'The second column begins here. Turn on columns in the page settings to line things up.', { line: 1.55 })]],
  ['Poster', 1191, 1684, '#e03131', () => [O(145, 330, 900, 900, '#f9dc5c'), T(80, 80, 1030, 220, 'SUMMER', { weight: 800, fill: '#ffffff', line: 0.9, letter: -10 }), T(80, 1300, 1030, 130, 'Festival', { weight: 800, fill: '#ffffff', line: 1, letter: -5 }), T(80, 1490, 700, 40, '12 to 14 July\nFree entry', { fill: '#ffffff' })]],
  ['Slide', 1920, 1080, '#ffffff', () => [B(0, 0, 720, 1080, '#2450d6'), T(90, 380, 560, 110, 'One idea for each slide', { weight: 800, fill: '#ffffff', line: 1.02, letter: -3 }), T(820, 300, 980, 46, 'First point\nSecond point\nThird point', { list: 'bullet', line: 1.9 })]],
  ['Business card', 1004, 650, '#141414', () => [O(70, 70, 110, 110, '#f2aa00'), T(70, 400, 600, 64, 'Your Name', { weight: 700, fill: '#ffffff' }), T(70, 490, 700, 32, 'What you do\nyou@example.com', { fill: '#bfbfbf', line: 1.4 })]],
  ['Mood board', 1600, 1000, '#ece7df', () => [F(40, 40, 600, 580), F(660, 40, 420, 280), F(660, 340, 420, 280), F(1100, 40, 460, 580), F(40, 640, 380, 320), B(440, 640, 180, 320, '#b98b73'), B(640, 640, 180, 320, '#5b6b5a'), B(840, 640, 180, 320, '#d9b44a'), F(1040, 640, 520, 320)]],
  ['Thumbnail', 1280, 720, '#f2aa00', () => [F(640, 0, 640, 720), T(50, 170, 640, 150, 'WATCH\nTHIS', { weight: 800, line: 0.95, letter: -6 }), B(50, 510, 300, 80, '#141414', { radius: 16 }), T(50, 527, 300, 36, 'Part one', { align: 'center', fill: '#ffffff', weight: 700 })]],
];
const PARTS: [string, () => Node[]][] = [
  ['Headline', () => [T(0, 0, 700, 96, 'Headline', { weight: 800, letter: -3, auto: true })]], ['Text', () => [T(0, 0, 420, 20, 'Write something here. This box wraps its lines.', { line: 1.5 })]], ['Button', () => [make.group([B(0, 0, 260, 76, '#e03131', { radius: 38 }), T(0, 21, 260, 28, 'Press me', { align: 'center', fill: '#ffffff', weight: 700 })], 'Button')]], ['Badge', () => [make.group([make.poly('star', { x: 0, y: 0, w: 220, h: 220 }, { sides: 16, inner: 0.84, fill: '#f2aa00' }), T(0, 82, 220, 44, 'NEW', { align: 'center', weight: 800 })], 'Badge')]],
  ['Quote', () => [make.group([T(0, 0, 90, 150, '“', { weight: 800, fill: '#e03131', line: 1 }), T(80, 40, 460, 34, 'A sentence worth reading twice.', { italic: true })], 'Quote')]], ['Card', () => [make.group([B(0, 0, 340, 420, '#ffffff', { radius: 24, shadow: { x: 0, y: 10, blur: 30, color: '#00000033' } }), F(16, 16, 308, 220, { radius: 14 }), T(24, 260, 292, 28, 'Card title', { weight: 700 }), T(24, 304, 292, 17, 'A line or two that explains it.', { fill: '#777777' })], 'Card')]], ['Photo frame', () => [F(0, 0, 420, 300)]], ['Round frame', () => [F(0, 0, 320, 320, { radius: 160 })]],
  ['Sticky note', () => [make.group([B(0, 0, 220, 220, '#f9dc5c', { shadow: { x: 0, y: 6, blur: 14, color: '#00000033' } }), T(18, 18, 184, 22, 'Note', {})], 'Note')]], ['Divider', () => [B(0, 0, 420, 4, '#293132', { radius: 2 })]], ['Table', () => [make.table(0, 0, 420)]], ['Phone', () => [make.group([B(0, 0, 290, 600, '#141414', { radius: 48 }), F(12, 12, 266, 576, { radius: 38 })], 'Phone')]],
];
const Sketch: React.FC<{ make: () => Node[]; w?: number; h?: number; bg?: string }> = ({ make: m, w, h, bg }) => { const [d] = useState(() => { const l = m(), b = w && h ? { x: 0, y: 0, w, h } : unionBox(l); return { l, b }; }), flat: Node[] = []; walk(d.l, (n) => { if (n.type !== 'group') flat.push(n); }); return <svg viewBox={`${d.b.x} ${d.b.y} ${d.b.w} ${d.b.h}`} style={{ background: bg }} aria-hidden>{flat.map((n) => n.type === 'ellipse' ? <ellipse key={n.id} cx={n.x + n.w / 2} cy={n.y + n.h / 2} rx={n.w / 2} ry={n.h / 2} fill={n.fill ?? 'none'} /> : n.type === 'star' || n.type === 'polygon' ? <polygon key={n.id} points={starOf(n)} fill={n.fill ?? 'none'} /> : n.type === 'text' ? <text key={n.id} x={n.align === 'center' ? n.x + n.w / 2 : n.x} y={n.y} fontSize={n.size} fontWeight={n.weight} letterSpacing={n.letter} fill={n.fill ?? '#000'} textAnchor={n.align === 'center' ? 'middle' : 'start'} style={{ fontFamily: 'Lexend' }}>{n.text.split('\n').map((t, i) => <tspan key={i} x={n.align === 'center' ? n.x + n.w / 2 : n.x} dy={i ? n.size * n.line : n.size * 0.95}>{t.length * n.size * 0.5 > n.w + n.size && !n.auto ? `${t.slice(0, Math.max(3, Math.floor(n.w / n.size / 0.5)))}…` : t}</tspan>)}</text> : <rect key={n.id} x={n.x} y={n.y} width={n.w} height={n.h} rx={'radius' in n ? n.radius : 0} fill={n.type === 'image' ? '#9aa3a3' : n.type === 'table' ? '#fff' : n.fill ?? 'none'} stroke={n.type === 'table' ? '#293132' : undefined} />)}</svg>; };
const starOf = (n: Node) => { if (n.type !== 'star' && n.type !== 'polygon') return ''; const k = n.type === 'star' ? n.sides * 2 : n.sides; return Array.from({ length: k }, (_, i) => { const a = (i / k) * Math.PI * 2 - Math.PI / 2, r = n.type === 'star' && i % 2 ? n.inner : 1; return `${n.x + n.w / 2 + (Math.cos(a) * r * n.w) / 2},${n.y + n.h / 2 + (Math.sin(a) * r * n.h) / 2}`; }).join(' '); };
/** Puts layers in the middle of what is in view, or where they are dropped. */
export function drop(nodes: Node[], at = viewCentre()) { const p = curPage(), b = unionBox(nodes), k = p.loose ? 1 : Math.min(3, Math.max(0.2, Math.min(p.w, p.h) / 1000)); void k; add(nodes.map((n) => moveBy(n, at.x - b.x - b.w / 2, at.y - b.y - b.h / 2))); set({ tool: 'select' }); }
export function placePicture(id: string, at = viewCentre()) { const a = assets.get(id); if (!a) return; const s = selected()[0]; if (s?.type === 'image' && !s.asset) { intoFrame(s.id, id); return; } const p = curPage(); if (!p.loose && written()) { const w = Math.min(a.w * 0.75, p.w - 2 * (p.margin || 0)), near = selected()[0], node = asBlock(make.image({ x: 0, y: 0, w, h: (w * a.h) / a.w }, id, { name: a.name }), 'image'); if (!near || !isBlock(near)) { const q = nearest(p, at.y); if (q) set({ sel: [q.id], editing: null }); } insertBlock(node); return; } const k = p.loose ? Math.min(1, 900 / Math.max(a.w, a.h)) : Math.min(1, (p.w * 0.8) / a.w, (p.h * 0.8) / a.h); add([make.image({ x: at.x - (a.w * k) / 2, y: at.y - (a.h * k) / 2, w: a.w * k, h: a.h * k }, id, { name: a.name })]); }
/** The library is the one of the video studio, with templates and elements next to its shelves. */
type Shelf = LibraryTab | 'pages' | 'parts' | 'moves';
const own = (id: LibraryTab) => VIDEO.find((x) => x.id === id)!;
const TABS: { id: Shelf; name: string; icon: React.ReactNode }[] = [own('media'), { id: 'pages', name: 'Templates', icon: <IconLayout size={22} /> }, { id: 'parts', name: 'Elements', icon: <IconShape size={22} /> }, own('text'), { id: 'moves', name: 'Animate', icon: <IconPlayerPlay size={22} /> }, own('stickers'), own('effects'), own('filters')];
const actsOf = (id: string): Acts => { const a = assets.get(id)!, used: string[] = []; walk(curPage().nodes, (n) => { if (n.type === 'image' && n.asset === id) used.push(n.id); }); const all = get().doc.pages.some((p) => { let hit = false; walk(p.nodes, (n) => { if (n.type === 'image' && n.asset === id) hit = true; }); return hit; }); return [{ name: 'Place it', run: () => placePicture(id) }, { name: 'As a page of its own', run: () => { newPage(a.w, a.h, undefined, { name: a.name, margin: 0, nodes: [make.image({ x: 0, y: 0, w: a.w, h: a.h }, id, { name: a.name })] }); requestAnimationFrame(() => fitPage()); } }, { name: 'Into the selected picture', off: selected()[0]?.type !== 'image', run: () => intoFrame(selected()[0].id, id) }, { name: 'Select where it is used', off: !used.length, run: () => set({ sel: used, mask: null }) }, null, { name: all ? 'In use, so it stays in the list' : 'Take it out of the list', bad: !all, off: all, run: () => { shelf.ids = shelf.ids.filter((x) => x !== id); redraw(); } }]; };
const FONT: Record<string, string> = { Bungee: 'League Spartan', PressStart2P: 'Press Start 2P', 'JetBrains Mono': 'Courier' };
/** Words in one of the styles, or a sticker, at a size that suits the page. */
function words(s: Omit<TextItem, 'id' | 'start' | 'duration'>) {
  const p = curPage(), k = p.loose ? 1 : Math.min(p.w, p.h) / 1080, size = Math.max(6, Math.round(s.size * k)), font = FONT[s.font] ?? s.font;
  const t = T(0, 0, 100, size, s.text, { auto: true, align: s.align, font, weight: s.font === 'Lexend' || s.font === 'Bungee' ? 700 : 400, fill: s.box || s.outline || s.sticker || p.loose ? s.color : '#141414', name: s.sticker ? 'Sticker' : undefined, ...(s.outline ? { styles: { outline: { color: s.outline, size: Math.max(1, size * 0.06) } } } : {}) });
  const m = size * 0.35; drop(s.box ? [make.group([B(t.x - m * 1.4, t.y - m, t.w + m * 2.8, t.h + m * 2, s.box, { radius: size * 0.25 }), t], 'Text')] : [t]);
}
/** A new text in one of the looks, or that look on the texts that are selected. */
function dressed(l: TextLook) {
  const on = selected().filter(isText), fields = get().doc.fields; if (on.length) { patch(on.map((n) => n.id), (n) => (isText(n) ? wearLook(n, l, filled(n.text, fields)) : n)); return; }
  const p = curPage(), size = Math.max(6, Math.round((p.loose ? 1 : Math.min(p.w, p.h) / 1080) * 110)); drop([wearLook(T(0, 0, 100, size, 'Your text', { auto: true }) as never, l)]);
}
const newText = () => { const p = curPage(); drop([T(0, 0, 100, Math.max(6, Math.round((p.loose ? 1 : Math.min(p.w, p.h) / 1080) * 80)), 'Your text', { auto: true, fill: '#141414' })]); };
/** Gives the selected layers a movement, or changes the one they have, and shows it once. */
function move(ids: string[], kind: keyof Show, p: Play | undefined, picked: boolean) {
  const waits = !!p && (!!p.on || (picked && onSlides() && !curPage().time) || (!curPage().time && !!get().sel.length && ids.every((id) => find(curPage().nodes, id)?.show?.[kind]?.on)));
  if (p && curPage().loose) { toast('Movements need a page. Put the layer on one first.', 'info'); return; } if (p && !waits && !begin(true)) { toast('Movements need a page. Put the layer on one first.', 'info'); return; }
  rekey(ids, (n) => { const s = { ...n.show, [kind]: p && picked ? fresh(p, n.show?.[kind]) : p }; if (!p) delete s[kind]; return { ...n, show: Object.keys(s).length ? s : undefined }; }, picked ? '' : `show${kind}`);
  const n = selected()[0], len = timeOf()?.len ?? 0; if (p && picked && n?.show?.[kind]?.on) { peek(ids, kind); return; } if (p && picked && n) { const a = n.span?.[0] ?? 0, b = n.span?.[1] ?? len; if (kind === 'out') glimpse(Math.max(a, b - p.long - 0.3), b, Math.max(a, b - p.long - 0.02)); else glimpse(a, Math.min(b, a + (kind === 'in' ? p.long + 0.3 : (n.show?.in?.long ?? 0) + Math.max(2, p.long * 2)))); }
}
const WARM = 'filter-warm', EDGE = 'filter-edge';
/** What filter a layer wears, read back from its dials. */
const gradeOf = (n: Node): Grade => { const a = n.adjust ?? {}, v = (id: string, k: string) => n.nodes?.find((x) => x.id === id)?.v[k] ?? 0; return { brightness: (a.brightness ?? 100) / 100, contrast: (a.contrast ?? 100) / 100, saturation: (a.saturate ?? 100) / 100, grayscale: (a.grayscale ?? 0) / 100, sepia: (a.sepia ?? 0) / 100, blur: a.blur ?? 0, warmth: v(WARM, 'temp'), vignette: v(EDGE, 'size') }; };
function wear(n: Node, g: Grade): Node {
  let l = n.nodes ?? []; for (const id of [WARM, EDGE]) if (l.some((x) => x.id === id)) l = remove(l, id);
  if (g.warmth) l = after(l, outOf(l), { id: WARM, name: 'Warmth', v: { temp: g.warmth } }); if (g.vignette) l = after(l, outOf(l), { id: EDGE, name: 'Vignette', fx: 'edge', v: { size: g.vignette } });
  const r = (x: number) => Math.round(x * 100); return { ...n, nodes: l.length ? l : undefined, adjust: { ...n.adjust, brightness: r(g.brightness), contrast: r(g.contrast), saturate: r(g.saturation), grayscale: r(g.grayscale), sepia: r(g.sepia), blur: g.blur } } as Node;
}
const nope = () => undefined;
/** Finished text styles, on their own as well as in the Library. */
export const WordsPane: React.FC<PaneProps> = () => { useStudio((x) => x.rev); return <TextLooks chosen={selected().find(isText)?.id} onPick={dressed} onNew={newText} />; };
/** How the selected layers come in, leave and keep moving. */
export const MovesPane: React.FC<PaneProps> = () => { useStudio((x) => x.rev); return selected().length ? <Moves show={selected()[0].show} text={isText(selected()[0])} onShow={(k, p, picked) => move(selected().map((x) => x.id), k, p, picked)} more={(k, p) => <Starts n={selected()[0]} kind={k} play={p} up={(f, tag) => { const l = selected().map((x) => x.id); if (l.some((id) => { const s = find(curPage().nodes, id)?.show?.[k]; return s && !f(s, id).on; }) && !onSlides()) begin(); rekey(l, (n) => (n.show?.[k] ? { ...n, show: { ...n.show, [k]: f(n.show[k]!, n.id) } } : n), tag ? `show${k}${tag}` : ''); }} />} /> : <p className="ms-note im-none">Select a layer, then choose how it comes in, how it leaves or how it keeps moving.</p>; };
export const Library: React.FC<PaneProps> = (props) => {
  const { opt, set: put, w, h } = props, { doc } = useDoc(), { pictures, give } = useImage(), s = useClips(), was = opt.tab === 'pictures' ? 'media' : opt.tab, tab = (TABS.some((x) => x.id === was) ? was : 'media') as Shelf, tight = w < 340 || h < 230;
  useStudio((x) => x.rev); const chosen = selected().filter((n) => takesEffects(n)), n = chosen.at(-1), used = new Set<string>(); doc.pages.forEach((p) => walk(p.nodes, (x) => { if (x.type === 'image' && x.asset) used.add(x.asset); }));
  const hide = (a: Asset) => { if (used.has(a.id)) { toast(`${a.name} is on a page, so it stays in the library.`); return; } shelf.ids = shelf.ids.filter((x) => x !== a.id); redraw(); };
  return <div className={cx('ms-library', tight && 'is-tight')}><div className="ms-libtabs im-libtabs" role="tablist">{TABS.map((x) => <button key={x.id} type="button" role="tab" aria-selected={tab === x.id} aria-label={x.name} data-tip={tight ? x.name : undefined} onClick={(e) => { put({ tab: x.id }); e.currentTarget.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }}>{x.icon}<span>{x.name}</span></button>)}</div>
    {tab === 'text' ? <WordsPane {...props} /> : tab === 'moves' ? <MovesPane {...props} /> : tab === 'effects' ? (n ? <EffectsShelf {...props} /> : <p className="ms-note im-none">Select a layer, then choose an effect for it.</p>) : tab === 'pages' || tab === 'parts' ? <div className="im-cards">
    {tab === 'pages' && PAGES.map(([name, w, h, bg, m]) => <button key={name} type="button" onClick={() => { const p = curPage(), empty = !p.loose && !p.nodes.length && get().past === 0; void empty; newPage(w, h, undefined, { name, bg, nodes: m(), margin: 0 }); requestAnimationFrame(() => fitPage()); }} {...menu(() => [{ name: 'Add as a page', run: () => { newPage(w, h, undefined, { name, bg, nodes: m(), margin: 0 }); requestAnimationFrame(() => fitPage()); } }, { name: 'Put its layers where I am', run: () => drop(m()) }, { name: 'Only a page of this size', run: () => { newPage(w, h, undefined, { bg, margin: 0 }); requestAnimationFrame(() => fitPage()); } }], name)}><Sketch make={m} w={w} h={h} bg={bg} /><span>{name}</span></button>)}
    {tab === 'parts' && PARTS.map(([name, m]) => <button key={name} type="button" className="is-part" draggable onDragStart={(e) => e.dataTransfer.setData(PART, name)} onClick={() => drop(m())} {...menu(() => [{ name: 'Add it', run: () => drop(m()) }, { name: 'Add it to every page here', run: () => { const here = curPage().board; edit((d) => ({ ...d, pages: d.pages.map((p) => { if (p.loose || p.board !== here) return p; const l = m(), b = unionBox(l); return { ...p, nodes: [...p.nodes, ...l.map((n) => moveBy(n, p.w / 2 - b.x - b.w / 2, p.h / 2 - b.y - b.h / 2))] }; }) })); } }], name)}><Sketch make={m} /><span>{name}</span></button>)}
    </div> : <Files tab={tab} assets={s.assets} used={used} busy={false} recording={false} theme={s.theme} canCut={false} clip={n && ({ grade: gradeOf(n) } as Clip)} still={n?.type === 'image' && n.asset ? thumbOf(n.asset) : undefined} words={{ media: 'Bring in pictures. They stay on this device.', look: 'Select a layer, then choose its look.', add: 'page' }}
      actsOf={(a) => actsOf(a.id)} onImport={pictures} onFiles={give} kinds={['image', 'pdf']} onAdd={(a) => placePicture(a.id)} onHide={hide} onRecord={nope} onText={words} onGrade={(g) => patch(chosen.map((x) => x.id), (x) => wear(x, g))} onTransition={nope} onLength={nope} onAllCuts={nope} />}
  </div>;
};
export const PART = 'text/x-jpxo-part', PIC = DRAG_TYPE;
export const partOf = (name: string) => PARTS.find((p) => p[0] === name)?.[1]();
