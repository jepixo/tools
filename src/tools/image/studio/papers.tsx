import React, { useEffect, useRef, useState } from 'react';
import { IconAlignCenter, IconAlignLeft, IconAlignRight, IconBold, IconCheck, IconColumnInsertRight, IconColumnRemove, IconCopy, IconPlayerStop, IconPlus, IconRowInsertBottom, IconRowRemove, IconSearch, IconSignature, IconTextPlus, IconTrash, IconVolume } from '@tabler/icons-react';
import { cx, toast } from '../../../ui';
import { assets } from '../../../studio/assets';
import { make, walk, type Cell, type Field, type FieldNode, type Node, type Page, type TableNode } from '../../../studio/model';
import { addCol, addRow, dropCol, dropRow } from '../../../studio/grid';
import { NONE } from '../../../studio/sheet/make';
import { change, dress, makeRoom, over, shownWide } from '../../../studio/sheet/pick';
import { addLines, dropLines } from '../../../studio/sheet/press';
import { shownOf } from '../../../studio/cells';
import { write } from '../../../studio/sheet/format';
import { forTyping, typed } from '../../../studio/sheet/typed';
import { colName, show as shownAs } from '../../../studio/sheet/formula';
import { ALL_SHEET_FUNCTIONS_CATALOG } from '../../../studio/sheet/functions';
import { goPage, viewCentre } from '../../../studio/Stage';
import { renamedIn } from '../../../studio/states';
import { add, edit, endGesture, get, patch, selected, set, useStudio } from '../../../studio/store';
import { fit } from '../../../studio/text';
import { Select } from '../../media/Select';
import type { PaneProps } from '../../media/panes';
import { Ink, Nr, Sect, useDoc } from './bits';
import { useImage } from './context';
import { followField } from '../../media/names';

const Chip: React.FC<{ on?: boolean; tip?: string; onClick: () => void; children: React.ReactNode }> = ({ on, tip, onClick, children }) => <button type="button" className={cx('im-chip', on && 'is-on')} aria-label={tip} data-tip={tip} aria-pressed={!!on} onClick={onClick}>{children}</button>;

/* ---------- a field of a form ---------- */
export const FieldSect: React.FC<{ n: FieldNode }> = ({ n }) => {
  const put = (p: Partial<FieldNode>, key = '') => patch([n.id], p as Partial<Node>, key), tick = n.kind === 'check' || n.kind === 'radio';
  return <Sect name="Form field">
    <label className="im-lab">Name in the form<input className="ms-field" disabled={n.origin} value={n.key} onChange={(e) => put({ key: e.target.value.replace(/\./g, ' '), name: e.target.value }, 'fk')} onBlur={endGesture} /></label>
    {tick ? <div className="ms-line"><span>Ticked</span><div><Chip on={!!n.value} onClick={() => put({ value: n.value ? '' : 'on' })}>{n.value ? 'Yes' : 'No'}</Chip></div></div>
      : <label className="im-lab">Filled in with{n.kind === 'select' ? <Select className="ms-field" label="Filled in with" value={n.value} onChange={(value) => put({ value })} items={[['', 'Nothing'], ...(n.options ?? []).filter(Boolean).map((o) => [o, o] as const)]} /> : <textarea className="ms-field" rows={n.multiline ? 4 : 1} value={n.value} onChange={(e) => put({ value: e.target.value }, 'fv')} onBlur={endGesture} />}</label>}
    {!tick && <div className="im-two"><Nr label="Text size" value={n.size} min={4} max={72} onChange={(size) => put({ size }, 'fs')} /></div>}
    {!n.origin && !tick && <div className="ms-pick" role="radiogroup" aria-label="Kind of field">{([['One line', n.kind === 'text' && !n.multiline, { kind: 'text', multiline: false }], ['Many lines', n.kind === 'text' && !!n.multiline, { kind: 'text', multiline: true }], ['List', n.kind === 'select', { kind: 'select' }]] as [string, boolean, Partial<FieldNode>][]).map(([l, on, p]) => <button key={l} type="button" role="radio" aria-checked={on} onClick={() => put(p)}>{l}</button>)}</div>}
    {!n.origin && n.kind === 'select' && <label className="im-lab">Choices, one per line<textarea className="ms-field" rows={4} value={(n.options ?? []).join('\n')} onChange={(e) => put({ options: e.target.value.split('\n') }, 'fo')} onBlur={endGesture} /></label>}
    {n.origin && <p className="ms-note">This field came with the PDF, so its kind and place stay as they are.</p>}
  </Sect>;
};

/* ---------- a cell of a table ---------- */
export const CellSect: React.FC<{ n: TableNode }> = ({ n }) => {
  const cell = useStudio((s) => s.cell), fields = useStudio((s) => s.doc.fields), box = useRef<HTMLTextAreaElement>(null), own = !!n.sheet, r = own ? cell?.r ?? 0 : Math.min(cell?.r ?? 0, n.rows.length - 1), c = own ? cell?.c ?? 0 : Math.min(cell?.c ?? 0, n.cols.length - 1), k = n.cells[r]?.[c] ?? NONE, ref = `${colName(c)}${r + 1}`, res = own ? (k.t.startsWith('=') ? shownWide(n, r, c) : k.t) : shownAs(k.t, fields, n.cells, ref);
  const [raw, setRaw] = useState(''), side = own && !k.align ? (typeof shownOf(n, r, c, fields).v === 'number' ? 'right' : 'left') : k.align ?? n.align;
  const put = (f: (t: TableNode) => TableNode, key = '') => patch([n.id], (q) => (q.type === 'table' ? f(q) : q), key), pc = (p: Partial<Cell>, key = '') => own ? ('t' in p ? change((m) => over(m, [[r, c, 1, 1]], (x) => ({ ...x, ...p, marks: undefined })), key) : dress(p, key)) : put((t) => ({ ...t, cells: t.cells.map((row, i) => (i === r ? row.map((x, j) => (j === c ? { ...x, ...p } : x)) : row)) }), key && `${key}${r}.${c}`), bold = k.bold ?? (n.head && r === 0);
  return <Sect name="Cell" end={<b className="im-ref">{ref}</b>}>
    <textarea ref={box} className="ms-field" rows={2} aria-label={`Cell ${ref}`} placeholder="Text, or a sum such as =A1+B1" value={own && raw !== ref ? forTyping(k, (v, f) => write(v, f).t) : k.t} onFocus={() => { if (!cell) set({ cell: { r, c } }); }} onChange={(e) => { if (own) setRaw(ref); pc({ t: e.target.value }, 'cell'); }} onBlur={() => { if (own && raw === ref) { pc(typed(k.t, k), 'cell'); makeRoom(r, c, 'cell'); setRaw(''); } endGesture(); }} />{k.t.startsWith('=') && <p className={cx('ms-note', res.startsWith('#') && 'is-bad')}>{res}</p>}
    <Select className="ms-field" label="Functions" value="" items={[['', 'Put in a function'], ...ALL_SHEET_FUNCTIONS_CATALOG.filter((f) => f !== 'UID').map((f) => [f, f] as const)]} onChange={(v) => { pc({ t: k.t.startsWith('=') ? `${k.t}${v}(` : `=${v}(` }); box.current?.focus(); }} />
    <div className="im-wrap"><Chip on={bold} tip="Bold" onClick={() => pc({ bold: !bold })}><IconBold size={17} /></Chip>{([['left', 'Left', IconAlignLeft], ['center', 'Middle', IconAlignCenter], ['right', 'Right', IconAlignRight]] as const).map(([a, l, I]) => <Chip key={a} on={side === a} tip={l} onClick={() => pc({ align: a })}><I size={17} /></Chip>)}<Ink label="Colour of the cell" none value={k.fill} onChange={(fill) => pc({ fill }, 'cfill')} /><Ink label="Colour of its text" none value={k.color} onChange={(v) => pc({ color: v ?? undefined }, 'ccol')} /></div>
    <div className="im-wrap"><Chip tip="Add a row below" onClick={() => (own ? addLines('rows', true) : addRow(n.id, r + 1))}><IconRowInsertBottom size={17} /></Chip><Chip tip="Add a column to the right" onClick={() => (own ? addLines('cols', true) : addCol(n.id, c + 1))}><IconColumnInsertRight size={17} /></Chip>
      <Chip tip="Take this row out" onClick={() => (own ? dropLines('rows') : dropRow(n.id, r))}><IconRowRemove size={17} /></Chip><Chip tip="Take this column out" onClick={() => (own ? dropLines('cols') : dropCol(n.id, c))}><IconColumnRemove size={17} /></Chip></div>
  </Sect>;
};

/* ---------- labels and form ---------- */
const field = (name: string, type: Field['type'] = 'text', optional = false): Field => ({ name, type, value: '', ...(optional && { optional }) });
const SETS: [string, Field[]][] = [
  ['Invoice', [field('Invoice number'), field('Date', 'date'), field('Due date', 'date', true), field('Seller'), field('Seller tax number', 'text', true), field('Buyer'), field('Buyer address', 'text', true), field('Tax rate', 'number')]],
  ['Letter', [field('Recipient'), field('Sender'), field('Subject')]], ['Certificate', [field('Awarded to'), field('Course'), field('Date', 'date')]],
];
const TYPES: [Field['type'], string][] = [['text', 'Text'], ['number', 'Number'], ['date', 'Date'], ['time', 'Time'], ['tel', 'Phone']];
/** Swaps the name of a label in every text and table of the file. */
function rename(i: number, v: string) {
  const { fields } = get().doc, o = fields[i].name; if (!v || v === o || fields.some((f) => f.name === v)) return; const sw = (t: string) => t.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (a, k) => (k === o ? `{{${v}}}` : a));
  const go = (ns: Node[]): Node[] => ns.map((n) => (n.type === 'group' ? { ...n, kids: go(n.kids) } : n.type === 'text' ? { ...n, text: sw(n.text) } : n.type === 'table' ? { ...n, cells: n.cells.map((r) => r.map((c) => ({ ...c, t: sw(c.t) }))) } : n));
  edit((d) => followField(renamedIn({ ...d, fields: d.fields.map((f, k) => (k === i ? { ...f, name: v } : f)) }, o, v), o, v));
}
/** Into the text that is selected, or as a text of its own. */
function drop(f: Field) { const s = selected(), mark = `{{${f.name}}}`; if (s.length === 1 && s[0].type === 'text') return patch([s[0].id], (n) => (n.type === 'text' ? fit({ ...n, text: `${n.text}${mark}` }, `${n.text}${mark}`) : n)); const c = viewCentre(), t = make.text({ x: c.x - 60, y: c.y - 10, w: 120, h: 20 }, mark, { name: f.name }); add([fit(t, f.value || t.text)]); }
export const FieldsPane: React.FC<PaneProps> = () => {
  const { doc } = useDoc(), { fields } = doc, [open, setOpen] = useState(-1), put = (i: number, p: Partial<Field>) => edit((d) => ({ ...d, fields: d.fields.map((f, k) => (k === i ? { ...f, ...p } : f)) }), `f:${i}`);
  const form: { page: Page; n: FieldNode }[] = []; doc.pages.forEach((p) => walk(p.nodes, (n) => { if (n.type === 'field') form.push({ page: p, n }); })); const pick = (p: Page, id: string) => { if (get().page !== p.id) goPage(p.id); if (get().sel[0] !== id) set({ sel: [id] }); }, left = form.filter(({ n }) => !n.value && n.kind !== 'check' && n.kind !== 'radio').length;
  return <div className="ms-insp-body">
    <Sect name="Form fields" end={form.length ? <small className="im-ref">{left ? `${left} empty` : 'All filled in'}</small> : undefined}>
      {form.map(({ page, n }) => n.kind === 'check' || n.kind === 'radio'
        ? <button key={n.id} type="button" role="checkbox" aria-checked={!!n.value} className={cx('im-tickrow', n.value && 'is-on')} onClick={() => { pick(page, n.id); patch([n.id], { value: n.value ? '' : 'on' } as Partial<Node>); }}><i>{n.value && <IconCheck size={15} stroke={3} />}</i>{n.key}</button>
        : <label key={n.id} className="im-lab">{n.key}{n.kind === 'select' ? <Select className="ms-field" label={n.key} value={n.value} onChange={(value) => { pick(page, n.id); patch([n.id], { value } as Partial<Node>); }} items={[['', 'Nothing'], ...(n.options ?? []).filter(Boolean).map((o) => [o, o] as const)]} /> : <input className="ms-field" value={n.value} onFocus={() => pick(page, n.id)} onChange={(e) => { const value = e.target.value; pick(page, n.id); patch([n.id], { value } as Partial<Node>, `field:${n.id}`); }} onBlur={endGesture} />}</label>)}
      {!form.length && <p className="ms-note">This file has no form yet. Draw fields and tick boxes on the page, or open a PDF that has them.</p>}
      <div className="im-wrap"><Chip onClick={() => set({ tool: 'field' })}>Draw a field</Chip><Chip onClick={() => set({ tool: 'check' })}>Draw a tick box</Chip></div>
    </Sect>
    <Sect name="Labels"><p className="ms-note">A label is filled in once and shown wherever its name stands in curly brackets, such as {'{{Date}}'}.</p>
      {fields.map((f, i) => <div key={i} className={cx('im-label', open === i && 'is-open')}><button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}><i className={cx(!f.value && !f.optional && 'is-bad')} /><b>{f.name}</b><small>{f.value || (f.optional ? 'Optional' : 'Empty')}</small></button>
        {open === i && <div><input className="ms-field" aria-label={`Value of ${f.name}`} type={f.type} step="any" value={f.value} onChange={(e) => put(i, { value: e.target.value })} onBlur={endGesture} />
          <div className="im-two"><input key={f.name} className="ms-field" aria-label="Name of the label" defaultValue={f.name} onBlur={(e) => rename(i, e.target.value.trim().replace(/[{}]/g, ''))} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /><Select className="ms-field" label="Kind" value={f.type} onChange={(v) => put(i, { type: v as Field['type'] })} items={TYPES} /></div>
          <div className="im-wrap"><Chip on={!f.optional} onClick={() => put(i, { optional: !f.optional || undefined })}>{f.optional ? 'Optional' : 'Needed'}</Chip><Chip onClick={() => drop(f)}><IconTextPlus size={16} />Put on the page</Chip><Chip tip="Delete the label" onClick={() => { edit((d) => ({ ...d, fields: d.fields.filter((_, k) => k !== i) })); setOpen(-1); }}><IconTrash size={16} /></Chip></div></div>}</div>)}
      <button type="button" className="ms-btn" onClick={() => { let k = fields.length + 1; while (fields.some((f) => f.name === `Field ${k}`)) k++; edit((d) => ({ ...d, fields: [...d.fields, field(`Field ${k}`)] })); setOpen(fields.length); }}><IconPlus size={17} />Add a label</button>
      {!fields.length && <div className="im-wrap">{SETS.map(([l, f]) => <Chip key={l} onClick={() => edit((d) => ({ ...d, fields: f }))}>{l}</Chip>)}</div>}
    </Sect>
  </div>;
};

/* ---------- read and find ---------- */
interface Hit { page: string; n: number; text: string }
async function textOf(g: Page) { const own: string[] = []; walk(g.nodes, (n) => { if (n.type === 'text') own.push(shownAs(n.text, get().doc.fields)); else if (n.type === 'table') n.cells.forEach((r) => own.push(r.map((c) => c.t).join(' '))); else if (n.type === 'field' && n.kind !== 'check' && n.value) own.push(n.value); }); const pdf = g.src && assets.get(g.src.asset)?.pdf; if (!pdf) return own.join('\n'); const t = await (await pdf.getPage(g.src!.index + 1)).getTextContent(); return [t.items.map((i) => ('str' in i ? i.str + (i.hasEOL ? '\n' : '') : '')).join(''), ...own].join('\n'); }
export const ReadPane: React.FC<PaneProps> = () => {
  const { doc, page } = useDoc(), pages = doc.pages.filter((p) => !p.loose || p.nodes.length), [q, setQ] = useState(''), [hits, setHits] = useState<Hit[] | null>(null), [talk, setTalk] = useState(false), kept = useRef(new Map<Page, Promise<string>>()), at = pages.indexOf(page);
  const words = (g: Page) => { let r = kept.current.get(g); if (!r) { r = textOf(g); kept.current.set(g, r); } return r; };
  useEffect(() => { kept.current.clear(); }, [doc.fields]);
  useEffect(() => { const s = q.trim().toLowerCase(); if (!s) { setHits(null); return; } let live = true; const id = window.setTimeout(async () => { const out: Hit[] = []; for (const [n, g] of pages.entries()) { const t = (await words(g).catch(() => '')).replace(/\s+/g, ' '), l = t.toLowerCase(); if (!live) return; for (let i = l.indexOf(s); i >= 0 && out.length < 200; i = l.indexOf(s, i + s.length)) out.push({ page: g.id, n: n + 1, text: `${i > 24 ? '…' : ''}${t.slice(Math.max(0, i - 24), i + s.length + 34)}${i + s.length + 34 < t.length ? '…' : ''}` }); } if (live) setHits(out); }, 200); return () => { live = false; clearTimeout(id); }; }, [q, doc.pages]); // eslint-disable-line react-hooks/exhaustive-deps
  const saying = useRef(0); useEffect(() => () => { saying.current++; window.speechSynthesis?.cancel(); }, []);
  /** Reads on from this page to the last one. */
  const speak = async () => { const run = ++saying.current; speechSynthesis.cancel(); if (talk) { setTalk(false); return; } setTalk(true); let any = false; for (const g of pages.slice(Math.max(0, at))) { const t = (await words(g).catch(() => '')).trim(); if (run !== saying.current) return; if (!t) continue; any = true; goPage(g.id); for (const x of t.match(/[^.!?\n]+[.!?\n]*/g) ?? [t]) { await new Promise<void>((ok) => { const u = new SpeechSynthesisUtterance(x); u.onend = u.onerror = () => ok(); speechSynthesis.speak(u); }); if (run !== saying.current) return; } } setTalk(false); if (!any) toast('There is no text to read here. It may be a scan.'); };
  const take = async () => { const t = (await words(page).catch(() => '')).trim(); if (!t) { toast('There is no text on this page. It may be a scan.'); return; } await navigator.clipboard.writeText(t).then(() => toast('The text of this page is copied', 'ok'), () => toast('The browser did not allow copying', 'bad')); };
  return <div className="ms-insp-body"><label className="im-seek"><IconSearch size={17} /><input className="ms-field" type="search" aria-label="Find in the file" placeholder="Find in the file" value={q} onChange={(e) => setQ(e.target.value)} /></label>
    {hits && (hits.length ? <div className="im-hits">{hits.map((h, i) => <button key={i} type="button" onClick={() => goPage(h.page)}><b>{h.n}</b><span>{h.text}</span></button>)}</div> : <p className="ms-note">Nothing found.</p>)}
    <p className="ms-note">Page {Math.max(0, at) + 1} of {pages.length}</p>
    {'speechSynthesis' in window && <button type="button" className={cx('ms-btn', !talk && 'is-main')} onClick={() => void speak()}>{talk ? <IconPlayerStop size={18} /> : <IconVolume size={18} />}{talk ? 'Stop reading' : 'Read aloud from here'}</button>}<button type="button" className="ms-btn" onClick={() => void take()}><IconCopy size={18} />Copy the text of this page</button></div>;
};

/* ---------- signing ---------- */
export const SignPane: React.FC<PaneProps> = () => { const { sign } = useImage();
  return <div className="ms-insp-body"><button type="button" className="ms-btn is-main" onClick={sign}><IconSignature size={18} />Write your signature</button><p className="ms-note">It lands in the middle of what you see. Pull it to its place and drag a corner to size it.</p><div className="im-wrap"><Chip onClick={() => set({ tool: 'text' })}>Add your name</Chip><Chip onClick={() => { const c = viewCentre(), t = make.text({ x: c.x - 60, y: c.y - 10, w: 120, h: 20 }, new Date().toLocaleDateString(), { name: 'Date' }); add([fit(t, t.text)]); }}>Add the date</Chip></div><p className="ms-note">This puts a drawn signature on the page. It is not a digital certificate.</p></div>; };
