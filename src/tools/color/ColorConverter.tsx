import React, { useEffect, useRef, useState } from 'react';
import { IconAlertTriangle, IconCheck, IconCopy } from '@tabler/icons-react';
import { useI18n, type MessageKey } from '../../i18n';
import type { ToolContextProps } from '../../types/tool';
import { copyToClipboard } from '../../utils/format';
import { Color } from '../parts/Color';
import { NARROW, formatOf, readColor, writeColor, type Format, type Paint } from './spaces';
import './converter.css';

const GROUPS: [MessageKey, [Format, string][]][] = [
  ['col.web', [['hex', 'HEX'], ['rgb', 'RGB'], ['hsl', 'HSL'], ['hwb', 'HWB'], ['name', '']]],
  ['col.design', [['hsv', 'HSV / HSB'], ['cmyk', 'CMYK']]],
  ['col.modern', [['oklch', 'OKLCH'], ['oklab', 'OKLAB'], ['lab', 'LAB (D50)'], ['lch', 'LCH (D50)'], ['xyz', 'XYZ (D65)']]],
];

/** Takes a colour in any format and says it in all the others. What was typed stays as it is, and everything is worked out from that alone, so nothing drifts. */
export const ColorConverterTool: React.FC<ToolContextProps> = ({ preset, attachedText, initialQuery }) => {
  const { t } = useI18n(), [text, setText] = useState(() => [preset?.text, attachedText, initialQuery].find((x): x is string => typeof x === 'string' && !!readColor(x))?.trim() ?? '#1f3dff');
  const [paint, setPaint] = useState<Paint | null>(() => readColor(text)), [copied, setCopied] = useState<Format>(), timer = useRef(0); useEffect(() => () => clearTimeout(timer.current), []);
  const take = (s: string) => { setText(s); setPaint(readColor(s)); }, now = paint && writeColor(paint), opacity = paint ? Math.round(paint.alpha * 100) : 100;
  /** The picker knows no transparency, so that is kept from before. The other way round the colour itself stays untouched. */
  const pick = (hex: string) => { const p = { ...readColor(hex)!, alpha: paint?.alpha ?? 1 }; setPaint(p); setText(writeColor(p).all.hex); };
  const fade = (alpha: number) => { if (!paint) return; const p = { ...paint, alpha }, w = writeColor(p), f = formatOf(text); setPaint(p); setText(w.all[w.clipped && NARROW.includes(f) ? 'oklch' : f]); };
  const copy = async (f: Format) => { if (!now || !(await copyToClipboard(now.all[f]))) return; setCopied(f); clearTimeout(timer.current); timer.current = window.setTimeout(() => setCopied(undefined), 1500); };
  const tag = (f: Format) => (!now ? undefined : f === 'cmyk' ? t('col.estimate') : f === 'name' ? (now.near ? t('col.nearest') : undefined) : undefined);
  return (
    <div className="field colr" style={{ gap: 14 }}>
      <div className="colr-in">
        <Color label={t('color.shade')} value={now?.solid ?? '#777777'} paint={now ? `linear-gradient(${now.all.hex}, ${now.all.hex}), repeating-conic-gradient(#bbb 0 25%, #fff 0 50%) 0 / 14px 14px` : undefined} onChange={pick} />
        <label className="field"><span className="field-label">{t('col.any')}</span><input className="input mono" value={text} placeholder="rgb(31 61 255)" spellCheck={false} autoComplete="off" autoCapitalize="off" onFocus={(e) => e.target.select()} onChange={(e) => take(e.target.value)} /></label>
        <label className="field"><span className="field-label">{t('col.opacity', { value: opacity })}</span><input type="range" min={0} max={100} value={opacity} disabled={!paint} onChange={(e) => fade(Number(e.target.value) / 100)} /></label>
      </div>
      {!now && text.trim() && <div className="notice warn" role="alert">{t('col.bad')}</div>}
      {now?.clipped && <div className="notice warn colr-clip" role="status"><IconAlertTriangle size={18} />{t('col.clipped')}</div>}
      {now && GROUPS.map(([title, list]) => <section key={title} aria-label={t(title)}>
        <h3 className="field-label">{t(title)}</h3>
        <div className="grid-2">{list.map(([f, label]) => { const name = label || t('col.name'), note = tag(f), cut = now.clipped && NARROW.includes(f); return (
          <div key={f} className="stat-card colr-card" data-format={f}>
            <div><div className="stat-label">{name}</div>{note && <small>{note}</small>}{cut && <small className="is-cut">{t('col.cut')}</small>}<div className="stat-val mono">{now.all[f]}</div></div>
            <button type="button" className="btn-ghost btn-sm" aria-label={t('col.copy', { name })} data-done={copied === f || undefined} onClick={() => void copy(f)}>{copied === f ? <IconCheck size={17} stroke={2.6} /> : <IconCopy size={17} />}</button>
          </div>); })}</div>
        {title === 'col.design' && <p className="colr-note">{t('col.print')}</p>}
      </section>)}
      <span className="colr-said" role="status">{copied && t('col.copied')}</span>
    </div>
  );
};
