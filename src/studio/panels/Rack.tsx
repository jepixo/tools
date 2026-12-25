import React, { useState } from 'react';
import { IconArrowUpRight, IconArrowsExchange, IconBlur, IconBrush, IconBucketDroplet, IconCircle, IconColorPicker, IconCrop, IconCursorText, IconEraser, IconEyeClosed, IconForms, IconGradienter, IconHandStop, IconHighlight, IconLayersIntersect, IconLetterT, IconLine, IconPencil, IconPhotoPlus, IconPointer, IconPolygon, IconRectangle, IconShape, IconSignature, IconSquareCheck, IconSquareRounded, IconStar, IconTable, IconVectorBezier, IconVectorSpline, IconWand } from '@tabler/icons-react';
import { BalloonSlider, ColorPicker, ContextMenu, FadeIn, cx, type MenuEntry } from '../../ui';
import { combineItems } from '../menus';
import { get, patchDeep, set, useStudio, type Tool } from '../store';
import { T, type Key } from '../strings';

const Z = 21; type Item = { tool: Tool } | { act: 'image' | 'sign' } | { many: Tool[]; label: string; icon: React.ReactNode } | { combine: true } | 'gap';
const ICONS: Partial<Record<Tool, React.ReactNode>> = { select: <IconPointer size={Z} />, hand: <IconHandStop size={Z} />, text: <IconLetterT size={Z} />, rect: <IconRectangle size={Z} />, ellipse: <IconCircle size={Z} />, polygon: <IconPolygon size={Z} />, star: <IconStar size={Z} />, line: <IconLine size={Z} />, arrow: <IconArrowUpRight size={Z} />, pen: <IconVectorBezier size={Z} />, pencil: <IconPencil size={Z} />, highlight: <IconHighlight size={Z} />, whiteout: <IconSquareRounded size={Z} />, redact: <IconEyeClosed size={Z} />, table: <IconTable size={Z} />, field: <IconCursorText size={Z} />, check: <IconSquareCheck size={Z} />, brush: <IconBrush size={Z} />, eraser: <IconEraser size={Z} />, blur: <IconBlur size={Z} />, bucket: <IconBucketDroplet size={Z} />, wand: <IconWand size={Z} />, gradient: <IconGradienter size={Z} />, pick: <IconColorPicker size={Z} />, crop: <IconCrop size={Z} />, nodes: <IconVectorSpline size={Z} /> };
export const KEYS: Partial<Record<Tool, string>> = { select: 'V', hand: 'H', text: 'T', rect: 'R', ellipse: 'O', line: 'L', pen: 'P', pencil: 'D', brush: 'B', eraser: 'E', bucket: 'G', pick: 'I', crop: 'C', nodes: 'N' };
const shapes = (): Item => ({ many: ['rect', 'ellipse', 'polygon', 'star', 'line', 'arrow'], label: T.shapes, icon: <IconShape size={Z} /> });
const rack = (): Record<'pdf' | 'image' | 'vector', Item[]> => ({
  pdf: [{ tool: 'select' }, { tool: 'hand' }, 'gap', { tool: 'text' }, { act: 'sign' }, { tool: 'pencil' }, { tool: 'highlight' }, 'gap', { tool: 'whiteout' }, { tool: 'redact' }, 'gap', { act: 'image' }, { tool: 'table' }, shapes(), { many: ['field', 'check'], label: T.formFields, icon: <IconForms size={Z} /> }],
  image: [{ tool: 'select' }, { tool: 'crop' }, 'gap', { tool: 'brush' }, { tool: 'eraser' }, { tool: 'blur' }, 'gap', { tool: 'bucket' }, { tool: 'gradient' }, { tool: 'wand' }, { tool: 'pick' }, 'gap', { tool: 'text' }, shapes(), { act: 'image' }],
  vector: [{ tool: 'select' }, { tool: 'nodes' }, 'gap', { tool: 'pen' }, { tool: 'pencil' }, { tool: 'line' }, 'gap', { tool: 'rect' }, { tool: 'ellipse' }, { many: ['polygon', 'star', 'arrow'], label: T.shapes, icon: <IconShape size={Z} /> }, { combine: true }, 'gap', { tool: 'text' }, { tool: 'gradient' }, { tool: 'pick' }, { act: 'image' }],
});
/** Hover tints follow the rail groups in the original designer. */
const tint = (i: Item) => (i === 'gap' ? '' : 'act' in i ? 'var(--blue)' : 'combine' in i ? 'var(--violet)' : 'many' in i ? 'var(--yellow)' : /text|table|field|check/.test(i.tool) ? 'var(--green)' : /brush|eraser|blur|pencil|pen|highlight/.test(i.tool) ? 'var(--yellow)' : /bucket|wand|gradient|pick|crop/.test(i.tool) ? 'var(--lavender)' : i.tool === 'redact' ? 'var(--coral)' : 'var(--well-2)');
export const Rack: React.FC<{ onImage: () => void; onSign: () => void }> = ({ onImage, onSign }) => {
  const tool = useStudio((s) => s.tool), mode = useStudio((s) => s.mode), color = useStudio((s) => s.color), color2 = useStudio((s) => s.color2), brush = useStudio((s) => s.brush); const [menu, setMenu] = useState<{ x: number; y: number; items: MenuEntry[] } | null>(null), [pal, setPal] = useState<1 | 2 | null>(null); const label = (t: Tool) => T[`t_${t}` as Key];
  const paint = ['brush', 'eraser', 'blur'].includes(tool), fill = tool === 'bucket' || tool === 'wand'; const slide = (k: 'size' | 'hard' | 'flow' | 'tolerance', l: string, min: number, max: number, step: number, f?: (v: number) => string) => <label className="opt"><span>{l}</span><BalloonSlider label={l} value={brush[k]} min={min} max={max} step={step} format={f} onChange={(v) => set({ brush: { ...get().brush, [k]: v } })} /><output>{f ? f(brush[k]) : brush[k]}</output></label>; const pc = (v: number) => `${Math.round(v * 100)}`;
  const up = (e: React.MouseEvent, items: MenuEntry[]) => { const r = e.currentTarget.getBoundingClientRect(); setMenu({ x: r.left, y: Math.max(8, r.top - items.length * 36 - 18), items }); };
  return (
    <div className="rack-wrap stage-ui" data-tip-side="top">
      {(paint || fill || tool === 'pencil') && <FadeIn key={tool} className="opts">{!fill && slide('size', T.size, 1, 200, 1)}{paint && tool !== 'blur' && slide('hard', T.hardness, 0, 1, 0.01, pc)}{paint && slide('flow', T.flow, 0.05, 1, 0.01, pc)}{fill && slide('tolerance', T.tolerance, 0, 128, 1)}</FadeIn>}
      {pal && <><div className="pal-out" onPointerDown={() => setPal(null)} /><FadeIn key={pal} className="pal"><ColorPicker label={pal === 1 ? T.colour : T.colour2} value={pal === 1 ? color : color2} onChange={(c) => { set(pal === 1 ? { color: c } : { color2: c }); if (pal === 1 && get().sel.length) patchDeep((n) => (n.type === 'image' || n.type === 'table' || n.type === 'field' || n.type === 'redact' ? {} : n.type === 'path' && !n.fill ? { stroke: c } : { fill: c }), 'pal'); }} /></FadeIn></>}
      <div className="rack" role="toolbar" aria-label={T.tools}>
        {rack()[mode].map((it, i) => {
          if (it === 'gap') return <span key={i} className="rk-gap" />; const st = { '--tint': tint(it) } as React.CSSProperties;
          if ('act' in it) return <button key={i} type="button" className="rk" style={st} aria-label={it.act === 'image' ? T.addImage : T.sign} data-tip={it.act === 'image' ? T.addImage : T.sign} onClick={it.act === 'image' ? onImage : onSign}>{it.act === 'image' ? <IconPhotoPlus size={Z} /> : <IconSignature size={Z} />}</button>;
          if ('combine' in it) return <button key={i} type="button" className="rk" style={st} aria-label={T.combine} aria-haspopup="menu" data-tip={T.combine} onClick={(e) => up(e, combineItems())}><IconLayersIntersect size={Z} /></button>;
          if ('many' in it) { const on = it.many.includes(tool); return <button key={i} type="button" className={cx('rk more', on && 'on')} style={st} aria-label={it.label} aria-haspopup="menu" aria-pressed={on} data-tip={it.label} onClick={(e) => up(e, it.many.map((t) => ({ label: label(t), icon: ICONS[t], keys: KEYS[t], run: () => set({ tool: t }) })))}>{on ? ICONS[tool] : it.icon}</button>; }
          return <button key={i} type="button" className={cx('rk', tool === it.tool && 'on')} style={st} aria-label={label(it.tool)} aria-pressed={tool === it.tool} data-tip={`${label(it.tool)}${KEYS[it.tool] ? `  ${KEYS[it.tool]}` : ''}`} onClick={() => set({ tool: it.tool })}>{ICONS[it.tool]}</button>;
        })}
        <span className="rk-gap" />
        <span className="inks"><button type="button" className="ink b" aria-label={T.colour2} data-tip={T.colour2} style={{ background: color2 }} onClick={() => setPal(pal === 2 ? null : 2)} /><button type="button" className="ink a" aria-label={T.colour} data-tip={T.colour} style={{ background: color }} onClick={() => setPal(pal === 1 ? null : 1)} /></span><button type="button" className="ico" aria-label={T.swap} data-tip={T.swap} onClick={() => set({ color: color2, color2: color })}><IconArrowsExchange size={15} /></button>
      </div>
      {menu && <ContextMenu x={menu.x} y={menu.y} entries={menu.items} onClose={() => setMenu(null)} />}
    </div>
  );
};
