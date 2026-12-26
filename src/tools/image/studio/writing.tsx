import React from 'react';
import { IconCheckbox, IconIndentDecrease, IconIndentIncrease, IconList, IconListNumbers, IconPlus } from '@tabler/icons-react';
import { make, type Node } from '../../../studio/model';
import { endGesture, get, selected, set, setPage, edit, useStudio } from '../../../studio/store';
import { pagesOf, boardOf, layout, shown } from '../../../studio/boards';
import { breakPage, deepen, insertBlock, intoText, listOf, outOfText, outline, setBlock, setKind, setList, styleHere, wordsOf, written } from '../../../studio/write';
import { KINDS, asBlock, isBlock, para, ruled } from '../../../studio/written';
import { tableOf } from '../../../studio/io/writing';
import { cx } from '../../../ui';
import type { Acts } from '../../media/Ctx';
import { Pop } from '../../media/panes';
import { Ink, Nr, Sect, useDoc } from './bits';
import { hands } from './acts';

const Chip: React.FC<{ on?: boolean; tip?: string; off?: boolean; run: () => void; children: React.ReactNode }> = ({ on, tip, off, run, children }) => <button type="button" className={cx('im-chip', on && 'is-on')} aria-label={tip} aria-pressed={on} data-tip={tip} disabled={off} onClick={run}>{children}</button>;
const LISTS = [['bullet', 'Bulleted list', IconList], ['number', 'Numbered list', IconListNumbers], ['todo', 'List of things to do', IconCheckbox]] as const;
const isOf = (n?: Node) => (n?.block?.is === 'list' ? 'p' : n?.block?.is);
const blankTable = (rows: number, cols: number) => tableOf(Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ t: '' }))), { head: true });

/** What can be put into running text. */
export const insertActs = (): Acts => [
  { name: 'Table', keys: '3 × 3', run: () => insertBlock(blankTable(3, 3)) }, { name: 'Picture', run: () => { const n = asBlock(make.image({ x: 0, y: 0, w: 320, h: 200 }, ''), 'image'); insertBlock(n); hands.api?.replace(n.id); } }, { name: 'Line across', keys: '---', run: () => insertBlock(ruled()) },
  { name: 'Page break', keys: 'Ctrl Enter', run: breakPage }, { name: 'Contents', off: !outline().length, run: () => { const l = outline(), w = widthOf(), st = styleHere('p'); insertBlock(para('p', l.map((h) => `${h.text}\t${h.no}`).join('\n'), { ...st.t, name: 'Contents', tabs: [{ x: w, to: 'right', lead: '.' }] }, st.b)); } },
];
const widthOf = () => { const s = get(), p = s.doc.pages.find((q) => q.id === s.page)!; return p.w - 2 * (p.margin || 0); };
/** The menu of a paragraph, or of anything on a page of text. */
export function blockActs(n: Node): Acts {
  if (!written()) return []; if (!isBlock(n)) return n.every || n.type === 'adjust' ? [] : [{ name: 'Put it into the text', run: () => intoText() }];
  const is = isOf(n), list = listOf(n), s = selected(), cut = s.some((x) => x.block?.run || (x.type === 'text' && x.more)); return [n.type === 'text' && { name: 'Kind of paragraph', more: () => KINDS.map(([k, name], i) => ({ name, on: is === k, keys: i === 0 ? 'Ctrl Alt 0' : i > 1 && i < 6 ? `Ctrl Alt ${i - 1}` : undefined, run: () => setKind(k) })) }, n.type === 'text' && { name: 'List', more: () => [...LISTS.map(([k, name]) => ({ name, on: list === k, run: () => setList(k) })), null, { name: 'Deeper', keys: 'Tab', run: () => deepen(1) }, { name: 'Less deep', keys: 'Shift Tab', run: () => deepen(-1) }] }, { name: 'Insert below', more: insertActs }, { name: 'Take it out of the text', off: cut, run: () => outOfText() }];
}

/** Paragraph kinds, lists and what can be put in, above the page. */
export const WriteBar: React.FC = () => {
  useDoc(); const s = selected(), n = s.find((x) => isBlock(x)), is = isOf(n), list = listOf(n), text = s.some((x) => isBlock(x) && x.type === 'text'); if (!written()) return null;
  return <>{text && <><Pop tip="Kind of paragraph" className="im-chip" wide button={<>{KINDS.find(([k]) => k === is)?.[1] ?? 'Body text'}</>}>{(shut) => <div className="im-kinds">{KINDS.map(([k, name]) => <button key={k} type="button" aria-pressed={is === k} data-kind={k} onClick={() => { shut(); setKind(k); }}>{name}</button>)}</div>}</Pop>
    {LISTS.map(([k, tip, I]) => <Chip key={k} tip={tip} on={list === k} run={() => setList(k)}><I size={16} /></Chip>)}<Chip tip="Less deep" run={() => deepen(-1)}><IconIndentDecrease size={16} /></Chip><Chip tip="Deeper" run={() => deepen(1)}><IconIndentIncrease size={16} /></Chip></>}
    <Pop tip="Put something into the text" className="im-chip" wide button={<><IconPlus size={15} />Insert</>}>{(shut) => <>{insertActs().map((a) => a && typeof a === 'object' && <button key={a.name} type="button" disabled={a.off} onClick={() => { shut(); a.run?.(); }}>{a.name}{a.keys && <kbd>{a.keys}</kbd>}</button>)}</>}</Pop></>;
};

/** How a paragraph stands in the text. */
export const BlockSect: React.FC<{ n: Node }> = ({ n }) => {
  const { page } = useDoc(), b = n.block; if (!b) return null; const head = !b.run, put = (p: Parameters<typeof setBlock>[0], k: string) => setBlock(p, `block:${k}`);
  return <Sect name="Paragraph"><WriteBarRow n={n} /><div className="im-four"><Nr label="Above" unit="pt" value={b.before} min={0} max={400} onChange={(before) => put({ before }, 'before')} /><Nr label="Below" unit="pt" value={b.after} min={0} max={400} onChange={(after) => put({ after }, 'after')} /><Nr label="In, left" unit="pt" value={b.in ?? 0} min={0} max={page.w / 2} onChange={(v) => put({ in: v || undefined }, 'in')} /><Nr label="In, right" unit="pt" value={b.right ?? 0} min={0} max={page.w / 2} onChange={(v) => put({ right: v || undefined }, 'right')} />{n.type === 'text' && n.list === 'number' && <Nr label="Starts at" value={b.start ?? 1} min={0} max={9999} onChange={(start) => put({ start: Math.round(start) }, 'start')} />}</div>
    <div className="im-wrap"><Chip on={!!b.fresh} off={!head} run={() => put({ fresh: !b.fresh || undefined }, 'fresh')}>On a new page</Chip>{n.type !== 'text' && b.is !== 'rule' && ([[undefined, 'Left'], ['center', 'Centre'], ['right', 'Right']] as const).map(([k, l]) => <Chip key={l} on={b.align === k} run={() => put({ align: k }, 'align')}>{l}</Chip>)}</div>
    {n.type === 'text' && <><div className="ms-line"><span>Behind</span><div><Ink label="Behind the paragraph" none value={b.bg ?? null} onChange={(c) => put({ bg: c ?? undefined }, 'bg')} /></div></div><div className="ms-line"><span>Line beside</span><div><Ink label="Line beside the paragraph" none value={b.bar ?? null} onChange={(c) => put({ bar: c ?? undefined }, 'bar')} /></div></div></>}</Sect>;
};
const WriteBarRow: React.FC<{ n: Node }> = ({ n }) => n.type !== 'text' ? null : <select className="ms-field" aria-label="Kind of paragraph" value={isOf(n)} onChange={(e) => setKind(e.target.value as 'p')}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}{!KINDS.some(([k]) => k === isOf(n)) && <option value={isOf(n)}>{isOf(n)?.toUpperCase()}</option>}</select>;

/** The headings, to get around by, and how much is written. */
export const ContentsPane: React.FC = () => {
  const { doc, page } = useDoc(), sel = useStudio((s) => s.sel); if (!written(doc, page.id)) return <p className="ms-note im-none">Open or start a written document, and its headings are listed here.</p>;
  const l = outline(doc, page.id), t = wordsOf(doc, page.id), words = (t.match(/[\p{L}\p{N}][\p{L}\p{N}\p{M}'’-]*/gu) ?? []).length, letters = t.replace(/[\n\t]/g, '').length, low = Math.min(...l.map((h) => h.deep)), pages = pagesOf(doc, boardOf(doc, page.id)?.id).filter((p) => !p.loose), m = page.margin;
  const go = (h: (typeof l)[number]) => { set({ page: h.page, sel: [h.id], editing: null, mask: null }); const s = get(), all = shown(), r = layout(all)[all.findIndex((p) => p.id === h.page)], n = s.doc.pages.find((p) => p.id === h.page)?.nodes.find((x) => x.id === h.id); if (r && n) set({ view: { ...s.view, y: 60 - (r.y + n.y) * s.view.z } }); };
  return <div className="ms-insp-body">{l.length ? <nav className="im-toc" aria-label="Contents">{l.map((h) => <button key={h.id} type="button" aria-current={sel.includes(h.id) || undefined} style={{ paddingLeft: 10 + (h.deep - low) * 14 }} onClick={() => go(h)}><span>{h.text}</span><small>{h.no}</small></button>)}</nav> : <p className="ms-note">No headings yet. Give a paragraph a heading, or begin a line with “# ”.</p>}
    <Sect name="Pages"><div className="im-four"><Nr label="Margin" unit="pt" value={m} min={0} max={page.w / 3} onChange={(margin) => { edit((d) => pages.reduce((o, p) => setPage(o, p.id, (q) => ({ ...q, margin })), d), 'margin'); endGesture(); }} /></div></Sect>
    <Sect name="Count"><p className="ms-note">{words.toLocaleString()} words, {letters.toLocaleString()} characters, {pages.length} {pages.length === 1 ? 'page' : 'pages'}, about {Math.max(1, Math.round(words / 230))} min to read</p></Sect></div>;
};
