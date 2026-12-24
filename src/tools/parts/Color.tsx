import React, { useEffect, useId, useRef, useState } from 'react';
import { IconColorPicker } from '@tabler/icons-react';
import { useI18n } from '../../i18n';
import { fromHsva, toHsva } from '../../ui/ColorPicker';
import './color.css';

/** The app's own greys and hues. */
const SWATCHES = ['#ffffff', '#bfbfbf', '#777777', '#3c3c3c', '#1f1f1f', '#ff4a4a', '#ff8a3d', '#f2aa00', '#3fc557', '#2ccdb4', '#3fc8ff', '#7c9cff', '#b08cff', '#ff7db4'];
const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i, plain = (hex: string) => fromHsva({ ...toHsva(hex), a: 1 });
const Eye = (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper;

interface ColorProps {
  value: string; label: string; onChange: (hex: string) => void;
  /** Offers "none"; `value` is then 'none' while it is picked. */
  none?: boolean;
  /** Colours already in use, offered first. */
  used?: string[];
  /** Shown on the button when the colour is something else, such as a gradient. */
  paint?: string; className?: string;
}
const Panel: React.FC<ColorProps> = ({ value, label, onChange, none, used = [] }) => {
  const { t } = useI18n(), off = value === 'none', hex = off ? '#777777' : plain(value);
  const [c, setC] = useState(() => toHsva(hex)), [text, setText] = useState<string>(), sent = useRef(hex), drag = useRef(false);
  // The hue stays put while the colour itself is a grey, which has none.
  useEffect(() => { if (!off && hex !== sent.current) { sent.current = hex; setC(toHsva(hex)); } }, [hex, off]);
  const put = (n: Partial<typeof c>) => { const next = { ...c, ...n, a: 1 }; setC(next); sent.current = fromHsva(next); onChange(sent.current); };
  const take = (h: string) => { const next = plain(h); setC(toHsva(next)); sent.current = next; onChange(next); };
  const clamp = (n: number) => Math.min(1, Math.max(0, n));
  const at = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); put({ s: clamp((e.clientX - r.left) / r.width), v: 1 - clamp((e.clientY - r.top) / r.height) }); };
  const key = (e: React.KeyboardEvent) => { const by = e.shiftKey ? .1 : .02, d = { ArrowRight: [by, 0], ArrowLeft: [-by, 0], ArrowUp: [0, by], ArrowDown: [0, -by] }[e.key]; if (d) { e.preventDefault(); put({ s: clamp(c.s + d[0]), v: clamp(c.v + d[1]) }); } };
  const chip = (s: string) => <button key={s} type="button" className="tint-chip" aria-label={s} aria-pressed={!off && s === hex} style={{ '--c': s } as React.CSSProperties} onClick={() => take(s)} />;
  const mine = [...new Set(used.map(plain))].slice(0, 7);
  return <>
    <div className="tint-field" role="slider" tabIndex={0} aria-label={t('color.shade')} aria-valuenow={Math.round(c.v * 100)} aria-valuetext={hex} style={{ '--h': `hsl(${c.h} 100% 50%)` } as React.CSSProperties} onKeyDown={key}
      onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); at(e); }} onPointerMove={(e) => drag.current && at(e)} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
      <i style={{ left: `${c.s * 100}%`, top: `${(1 - c.v) * 100}%`, background: fromHsva({ ...c, a: 1 }) }} />
    </div>
    <input type="range" className="tint-hue" min="0" max="359" value={Math.round(c.h)} aria-label={t('color.hue')} style={{ '--h': `hsl(${c.h} 100% 50%)` } as React.CSSProperties} onChange={(e) => put({ h: +e.target.value, ...(c.s < .05 && { s: .8 }), ...(c.v < .15 && { v: .9 }) })} />
    {mine.length > 0 && <div className="tint-row" role="group" aria-label={t('color.used')}>{mine.map(chip)}</div>}
    <div className="tint-row" role="group" aria-label={label}>{SWATCHES.map(chip)}</div>
    <div className="tint-foot">
      <input className="input" aria-label={`${label}, hex`} spellCheck={false} autoComplete="off" value={text ?? (off ? '' : hex.toUpperCase())} placeholder={off ? t('common.none') : undefined} onFocus={(e) => e.target.select()} onChange={(e) => { setText(e.target.value); const v = e.target.value.trim(); if (HEX.test(v)) take(v.startsWith('#') ? v : `#${v}`); }} onBlur={() => setText(undefined)} />
      {Eye && <button type="button" aria-label={t('color.pick')} data-tip={t('color.pick')} onClick={() => new Eye().open().then((r) => take(r.sRGBHex), () => { /* cancelled */ })}><IconColorPicker size={20} /></button>}
      {none && <button type="button" className="tint-none" aria-pressed={off} onClick={() => onChange('none')}><i />{t('common.none')}</button>}
    </div>
  </>;
};

/** A colour button that opens the app's own picker. */
export const Color: React.FC<ColorProps> = (props) => {
  const { value, label, paint, className = '' } = props, id = useId(), button = useRef<HTMLButtonElement>(null), pop = useRef<HTMLDivElement>(null), [open, setOpen] = useState(false);
  // Under the button, or above it, and always whole on the screen.
  useEffect(() => {
    if (!open) return;
    const place = () => {
      const b = button.current!.getBoundingClientRect(), el = pop.current!, w = el.offsetWidth, h = el.offsetHeight, below = b.bottom + 8;
      el.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, b.left - 6))}px`; el.style.top = `${Math.max(8, below + h <= innerHeight - 8 ? below : b.top - h - 8 >= 8 ? b.top - h - 8 : innerHeight - h - 8)}px`; el.dataset.placed = '';
    };
    place(); addEventListener('resize', place); addEventListener('scroll', place, true); return () => { removeEventListener('resize', place); removeEventListener('scroll', place, true); };
  }, [open]);
  return <>
    <button ref={button} type="button" className={`tint ${className}${value === 'none' ? ' is-none' : ''}`} aria-label={label} aria-haspopup="dialog" aria-expanded={open} data-tip={label} popoverTarget={id} style={{ '--c': paint ?? value } as React.CSSProperties}><i /></button>
    <div ref={pop} id={id} popover="auto" className="tint-pop" role="dialog" aria-label={label} onToggle={(e) => { const now = e.newState === 'open'; if (!now) delete e.currentTarget.dataset.placed; setOpen(now); }} onKeyDown={(e) => e.stopPropagation()}>{open && <Panel {...props} />}</div>
  </>;
};
