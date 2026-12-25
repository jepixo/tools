import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { IconAdjustments, IconCheckbox, IconChevronRight, IconCopy, IconEye, IconEyeOff, IconForms, IconLock, IconLockOpen, IconPhoto, IconPlus, IconRotateClockwise, IconRectangle, IconCircle, IconPolygon, IconStar, IconVectorBezier, IconLetterT, IconTable, IconFolder, IconEyeClosed, IconTrash, IconTextPlus } from '@tabler/icons-react';
import { ContextMenu, Elevated, RollingNumber, cx } from '../../ui';
import { addPage, moveNodes, movePage, removePage, rotatePage } from '../commands';
import { find, make, walk, type Field, type Node, type Page } from '../model';
import { layerMenu } from '../menus';
import { drawPage } from '../render';
import { goPage, viewCentre } from '../Stage';
import { add, curPage, edit, patch, redraw, selected, set, useStudio } from '../store';
import { T } from '../strings';
import { fit } from '../text';
import { useReorder } from './useReorder';

const ICON: Record<Node['type'], React.ReactNode> = { adjust: <IconAdjustments size={17} />, rect: <IconRectangle size={17} />, ellipse: <IconCircle size={17} />, polygon: <IconPolygon size={17} />, star: <IconStar size={17} />, path: <IconVectorBezier size={17} />, text: <IconLetterT size={17} />, image: <IconPhoto size={17} />, table: <IconTable size={17} />, redact: <IconEyeClosed size={17} />, field: <IconForms size={17} />, group: <IconFolder size={17} /> };
const title = (n: Node) => (n.type === 'text' && n.name === 'Text' && n.text.trim() ? n.text.trim().split('\n')[0].slice(0, 40) : n.name);

/** Canvas layers as Billblaze item pills: white capsule, grey icon well, drag to restack or nest. */
export const Layers: React.FC = () => {
  const page = useStudio(curPage), sel = useStudio((s) => s.sel); const [menu, setMenu] = useState<{ x: number; y: number } | null>(null), [naming, setNaming] = useState<string | null>(null), anchor = useRef<string | null>(null);
  const rows: { n: Node; d: number; parent: string | null }[] = []; const list = (ns: Node[], d: number, parent: string | null) => { for (let i = ns.length - 1; i >= 0; i--) { const n = ns[i]; rows.push({ n, d, parent }); if (n.type === 'group' && n.open !== false) list(n.kids, d + 1, n.id); } }; list(page.nodes, 0, null);
  const r = useReorder((id, to) => { const ids = sel.includes(id) ? sel : [id]; const t = rows.find((q) => q.n.id === to.id)!; if (to.where === 'inside' && t.n.type === 'group') return moveNodes(ids, t.n.id, t.n.kids.length); const sib = t.parent ? (find(page.nodes, t.parent) as { kids: Node[] }).kids : page.nodes; const k = sib.findIndex((q) => q.id === to.id); moveNodes(ids, t.parent, to.where === 'before' ? k + 1 : k); });
  const pick = (e: React.MouseEvent, id: string) => { if (e.shiftKey && anchor.current) { const a = rows.findIndex((q) => q.n.id === anchor.current), b = rows.findIndex((q) => q.n.id === id); set({ sel: rows.slice(Math.min(a, b), Math.max(a, b) + 1).map((q) => q.n.id), cell: null }); return; } anchor.current = id; set({ sel: e.ctrlKey || e.metaKey ? (sel.includes(id) ? sel.filter((q) => q !== id) : [...sel, id]) : [id], cell: null, tool: 'select' }); };
  useEffect(() => { if (sel.length === 1) r.box.current?.querySelector(`[data-row="${sel[0]}"]`)?.scrollIntoView({ block: 'nearest' }); }, [sel]);
  if (!rows.length) return <p className="empty">{T.noLayers}</p>;
  return (
    <div className="rows" ref={r.box} role="tree" aria-label={T.layers}>
      {rows.map(({ n, d }) => { const p = r.row(n.id), on = sel.includes(n.id); return (
        <div key={n.id} {...p} {...(n.type === 'group' && { 'data-into': '' })} role="treeitem" aria-selected={on} aria-expanded={n.type === 'group' ? n.open !== false : undefined} tabIndex={0} className={cx('layer', p.className, on && 'on', n.hidden && 'off')} style={{ ...p.style, marginInlineStart: Math.min(d, 6) * 14 }}
          onClick={(e) => pick(e, n.id)} onDoubleClick={() => setNaming(n.id)} onKeyDown={(e) => { if (e.target !== e.currentTarget) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e as unknown as React.MouseEvent, n.id); } if (e.key === 'F2') setNaming(n.id); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); ((e.key === 'ArrowDown' ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling) as HTMLElement | null)?.focus(); } }}
          onContextMenu={(e) => { e.preventDefault(); if (!on) set({ sel: [n.id] }); setMenu({ x: e.clientX, y: e.clientY }); }}>
          {n.type === 'group' ? <button type="button" data-nodrag className={cx('twist', n.open !== false && 'open')} aria-label={n.name} onClick={(e) => { e.stopPropagation(); patch([n.id], { open: n.open === false } as Partial<Node>, 'open'); }}><IconChevronRight size={14} /></button> : null}
          <span className="layer-ico" style={n.type !== 'image' && n.type !== 'group' && n.type !== 'text' && n.type !== 'table' && n.fill ? { background: n.fill, color: 'transparent' } : undefined}>{ICON[n.type]}</span>
          {naming === n.id ? <input autoFocus className="layer-in" aria-label={T.rename} defaultValue={title(n)} onFocus={(e) => e.target.select()} onClick={(e) => e.stopPropagation()} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== title(n)) patch([n.id], { name: v }); setNaming(null); }} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setNaming(null); }} /> : <span className="layer-name">{title(n)}</span>}
          <span className="layer-acts" data-nodrag onClick={(e) => e.stopPropagation()}><button type="button" className={cx('mini', n.locked && 'keep')} aria-label={n.locked ? T.unlock : T.lock} data-tip={n.locked ? T.unlock : T.lock} onClick={() => patch([n.id], { locked: n.locked ? undefined : true })}>{n.locked ? <IconLock size={14} /> : <IconLockOpen size={14} />}</button><button type="button" className={cx('mini', n.hidden && 'keep')} aria-label={n.hidden ? T.show : T.hide} data-tip={n.hidden ? T.show : T.hide} onClick={() => patch([n.id], { hidden: n.hidden ? undefined : true })}>{n.hidden ? <IconEyeOff size={14} /> : <IconEye size={14} />}</button></span>
        </div>); })}
      {menu && <ContextMenu x={menu.x} y={menu.y} entries={layerMenu()} onClose={() => setMenu(null)} />}
    </div>
  );
};

export const Thumb: React.FC<{ page: Page; width: number }> = ({ page, width }) => {
  const ref = useRef<HTMLCanvasElement>(null), fields = useStudio((s) => s.doc.fields), [tick, setTick] = useState(0), [seen, setSeen] = useState(false); const h = Math.min(width * 1.6, (width * page.h) / page.w), w = (h * page.w) / page.h;
  useEffect(() => { const o = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: '200px' }); o.observe(ref.current!); return () => o.disconnect(); }, []);
  useLayoutEffect(() => { if (!seen) return; const id = window.setTimeout(() => { const c = ref.current; if (!c) return; const k = Math.min(2, devicePixelRatio || 1); c.width = Math.max(1, w * k); c.height = Math.max(1, h * k); const x = c.getContext('2d')!, z = c.width / page.w; x.scale(z, z); if (!page.bg) { x.fillStyle = '#fff'; x.fillRect(0, 0, page.w, page.h); } drawPage(x, page, { fields, scale: z, ready: () => { setTick((t) => t + 1); redraw(); } }); }, 120); return () => clearTimeout(id); }, [page, fields, w, h, tick, seen]);
  return <canvas ref={ref} style={{ width: w, height: h }} />;
};
export const Pages: React.FC = () => {
  const pages = useStudio((s) => s.doc.pages), at = useStudio((s) => s.page); const r = useReorder((id, to) => movePage(id, pages.findIndex((p) => p.id === to.id) + (to.where === 'after' ? 1 : 0)));
  useEffect(() => { r.box.current?.querySelector(`[data-row="${at}"]`)?.scrollIntoView({ block: 'nearest' }); }, [at]);
  return (
    <div className="rows pages" ref={r.box}>
      {pages.map((p, i) => { const q = r.row(p.id); return (
        <div key={p.id} {...q} className={cx('pg', q.className, p.id === at && 'on')}>
          <button type="button" className="pg-face" aria-label={`${T.page} ${i + 1}`} aria-current={p.id === at} onClick={() => goPage(p.id)}><Thumb page={p} width={132} /></button><span className="pg-n"><RollingNumber value={i + 1} /></span>
          <span className="pg-acts" data-nodrag><button type="button" className="ico" aria-label={T.dupPage} data-tip={T.dupPage} onClick={() => { set({ page: p.id }); addPage(p); }}><IconCopy size={15} /></button><button type="button" className="ico" aria-label={T.rotatePage} data-tip={T.rotatePage} onClick={() => rotatePage(p.id)}><IconRotateClockwise size={15} /></button><button type="button" className="ico" aria-label={T.delPage} data-tip={T.delPage} disabled={pages.length < 2} onClick={() => removePage(p.id)}><IconTrash size={15} /></button></span>
        </div>); })}
      <Elevated className="wide" onClick={() => addPage()}><IconPlus size={16} />{T.addPage}</Elevated>
    </div>
  );
};

const sets = (): { label: string; fields: Field[] }[] => [
  { label: T.invoice, fields: [[T.invNo, 'text'], [T.invDate, 'date'], [T.dueDate, 'date', 1], [T.seller, 'text'], [T.sellerTax, 'text', 1], [T.buyer, 'text'], [T.buyerAddr, 'text', 1], [T.taxRate, 'number']].map(([name, type, o]) => ({ name, type, value: '', ...(o && { optional: true }) }) as Field) },
  { label: T.letterP, fields: [T.recipient, T.sender, T.subject].map((name) => ({ name, type: 'text' as const, value: '' })) }, { label: T.certificate, fields: [{ name: T.awarded, type: 'text', value: '' }, { name: T.course, type: 'text', value: '' }, { name: T.date, type: 'date', value: '' }] },
];
/** The label pills that used to sit bottom right. Red means still empty. */
export const Fields: React.FC = () => {
  const fields = useStudio((s) => s.doc.fields), page = useStudio(curPage); const [open, setOpen] = useState<number | null>(null); const put = (i: number, p: Partial<Field>) => edit((d) => ({ ...d, fields: d.fields.map((f, k) => (k === i ? { ...f, ...p } : f)) }), `f:${i}`);
  const form: Extract<Node, { type: 'field' }>[] = []; walk(page.nodes, (n) => { if (n.type === 'field') form.push(n); });
  const drop = (f: Field) => { const s = selected(); if (s.length === 1 && s[0].type === 'text') return patch([s[0].id], (n) => (n.type === 'text' ? fit({ ...n, text: `${n.text}{{${f.name}}}` }, `${n.text}{{${f.name}}}`) : n)); const c = viewCentre(); const t = make.text({ x: c.x - 60, y: c.y - 10, w: 120, h: 20 }, `{{${f.name}}}`, { name: f.name }); add([fit(t, f.value || t.text)]); };
  const rename = (i: number, v: string) => { const o = fields[i].name; if (!v || v === o || fields.some((f) => f.name === v)) return; const sw = (t: string) => t.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (a, k) => (k === o ? `{{${v}}}` : a)); const go = (ns: Node[]): Node[] => ns.map((n) => (n.type === 'group' ? { ...n, kids: go(n.kids) } : n.type === 'text' ? { ...n, text: sw(n.text) } : n.type === 'table' ? { ...n, cells: n.cells.map((r) => r.map((c) => ({ ...c, t: sw(c.t) }))) } : n)); edit((d) => ({ ...d, fields: d.fields.map((f, k) => (k === i ? { ...f, name: v } : f)), pages: d.pages.map((p) => ({ ...p, nodes: go(p.nodes) })) })); };
  return (
    <div className="rows">
      <p className="hint">{T.fieldsHint}</p>
      {fields.map((f, i) => (
        <div key={i} className={cx('fld', !f.value && !f.optional && 'need', open === i && 'open')}>
          <button type="button" className="fld-top" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}><span className="fld-dot" aria-label={!f.value && !f.optional ? T.required : undefined} /><b>{f.name}</b><small>{f.value}</small></button>
          {open === i && <div className="fld-body"><input className="input" aria-label={T.value} type={f.type} step="any" value={f.value} onChange={(e) => put(i, { value: e.target.value })} /><div className="pair"><input className="input" aria-label={T.name} defaultValue={f.name} onBlur={(e) => rename(i, e.target.value.trim().replace(/[{}]/g, ''))} /><select className="select" aria-label={T.type} value={f.type} onChange={(e) => put(i, { type: e.target.value as Field['type'] })}>{['text', 'number', 'date', 'time', 'tel'].map((t) => <option key={t}>{t}</option>)}</select></div>
            <div className="pair"><button type="button" className="chip" aria-pressed={!f.optional} onClick={() => put(i, { optional: !f.optional || undefined })}>{f.optional ? T.optional : T.needed}</button><button type="button" className="ico" aria-label={T.delete} data-tip={T.delete} onClick={() => { edit((d) => ({ ...d, fields: d.fields.filter((_, k) => k !== i) })); setOpen(null); }}><IconTrash size={16} /></button><Elevated onClick={() => drop(f)}><IconTextPlus size={16} />{T.insert}</Elevated></div></div>}
        </div>))}
      <Elevated className="wide" onClick={() => { let k = fields.length + 1; while (fields.some((f) => f.name === `Field ${k}`)) k++; edit((d) => ({ ...d, fields: [...d.fields, { name: `Field ${k}`, type: 'text', value: '' }] })); setOpen(fields.length); }}><IconPlus size={16} />{T.addField}</Elevated>
      {!fields.length && <><h4>{T.presets}</h4><div className="cats">{sets().map((s) => <button key={s.label} type="button" className="chip" onClick={() => edit((d) => ({ ...d, fields: s.fields }))}>{s.label}</button>)}</div></>}
      {form.length > 0 && <><h4>{T.formFields}</h4>{form.map((n) => n.kind === 'check' || n.kind === 'radio' ? <button key={n.id} type="button" className="fld fld-top" onClick={() => set({ sel: [n.id] })}><IconCheckbox size={16} /><b>{n.key}</b><small>{n.value ? T.on : ''}</small></button> : <label key={n.id} className="fld form"><b>{n.key}</b><input className="input" value={n.value} onFocus={() => set({ sel: [n.id] })} onChange={(e) => patch([n.id], { value: e.target.value } as Partial<Node>, `field:${n.id}`)} /></label>)}</>}
    </div>
  );
};
