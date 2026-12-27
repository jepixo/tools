import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { useI18n } from '../../../i18n';
import type { ToolContextProps } from '../../../types/tool';
import { formatBytes, triggerDownload } from '../../../utils/format';
import { shaped } from '../../../studio/flatten';
import { FAMILIES, addFont, ownFonts, useFont, wordsReady } from '../../../studio/fonts';
import { pageSvg } from '../../../studio/io/svg';
import { LOOKS, wantsDark, wearLook, type TextLook } from '../../../studio/looks';
import { make, moveBy, unionBox, type Node, type TextNode } from '../../../studio/model';
import { paintedBox, rasterNodes } from '../../../studio/render';
import { fit } from '../../../studio/text';
import { Color } from '../../parts/Color';
import { Select } from '../../parts/Select';
import { useResult } from '../../parts/files';
import './photo.css';

const SETS = [...new Set(LOOKS.map((l) => l.set))], HERE = FAMILIES.filter((f) => f.ttf), AT = 120;
/** Fonts that come with the site. The others are asked for at Google once a look is pressed, so opening the tool asks nobody. */
const LOCAL = new Set(HERE.map((f) => f.name)), near = (l: TextLook): TextLook => (LOCAL.has(l.font) ? l : { ...l, font: HERE[0].name, weight: Math.min(800, l.weight) }), START = LOOKS.find((l) => LOCAL.has(l.font) && l.styles) ?? near(LOOKS[0]);
const plainNode = (text: string, p: Partial<TextNode> = {}) => fit({ ...make.text({ x: 0, y: 0, w: 10, h: 10 }, text, { size: AT, weight: 700, line: 1.15, align: 'center', ...p }) }, text);
const dressed = (l: TextLook, text: string) => wearLook(plainNode(text), l);
const ready = (n: TextNode) => wordsReady([{ font: n.font, weight: n.weight, italic: n.italic, text: n.text }], 6000);
/** The words with room for whatever their look paints around them. */
function drawn(n: Node, scale: number): HTMLCanvasElement { const b = paintedBox([n], []), m = moveBy(n, -b.x, -b.y), r = rasterNodes([m], [], scale, Math.max(b.w, b.h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.w * scale)); c.height = Math.max(1, Math.round(b.h * scale)); c.getContext('2d')!.drawImage(r.canvas, r.x * scale, r.y * scale, r.w * scale, r.h * scale); return c; }

/** One look, worn by the person's own words, in its own font once it was pressed. */
const Sign: React.FC<{ look: TextLook; text: string; on: boolean; onPick: () => void }> = ({ look, text, on, onPick }) => {
  const own = useRef<HTMLButtonElement>(null), pic = useRef<HTMLCanvasElement>(null);
  const [worn, setWorn] = useState(on); if (on && !worn) setWorn(true); const wear = worn ? look : near(look);
  useEffect(() => { let off = false; const o = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; o.disconnect(); void (async () => { const n = dressed(wear, text); try { await ready(n); if (off || !pic.current) return; const k = dressed(wear, text), c = drawn(k, Math.min(1, 230 / Math.max(k.w, k.h * 2))); pic.current.width = c.width; pic.current.height = c.height; pic.current.getContext('2d')!.drawImage(c, 0, 0); } catch (e) { console.warn(e); } })(); }); o.observe(own.current!); return () => { off = true; o.disconnect(); }; }, [look, text, worn]);
  return <button ref={own} type="button" className={`pho-sign${wantsDark(look) ? ' is-dark' : ''}`} aria-pressed={on} aria-label={look.name} title={look.name} onClick={onPick}><canvas ref={pic} width={90} height={40} aria-hidden /></button>;
};

/** Words that become a picture in a finished look, or outlines that need no font. */
export const WordTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t } = useI18n(), lines = preset!.words === 'outline', [text, setText] = useState(attachedText.trim().slice(0, 200) || t('ph.your-words')), [set, setSet] = useState(START.set), [look, setLook] = useState<TextLook>(START);
  const [font, setFont] = useState(HERE[0].name), [weight, setWeight] = useState(700), [fill, setFill] = useState('#1f1f1f'), [gap, setGap] = useState(0), [apart, setApart] = useState(false), [mine, setMine] = useState<string[]>(() => ownFonts()), [size, setSize] = useState(1600);
  const words = text.replace(/\s+$/, ''), key = useMemo(() => ({}), [words, look, font, weight, fill, gap, apart, size]), [out, setOut] = useResult<{ blob: Blob; name: string } | null>(key, null), [svg, setSvg] = useResult<string>(key, ''), [err, setErr] = useResult(key, ''), [busy, setBusy] = useState(false), view = useRef<HTMLCanvasElement>(null);
  const weights = (HERE.find((f) => f.name === font)?.ttf && Object.keys(HERE.find((f) => f.name === font)!.ttf!).map(Number)) || [400], url = useMemo(() => (svg ? URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })) : ''), [svg]); useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const node = () => (lines ? plainNode(words, { font, weight: weight as TextNode['weight'], fill, letter: (gap / 100) * AT, align: 'left' }) : dressed(look, words));
  useEffect(() => {
    if (!words.trim()) return; let off = false; const id = setTimeout(() => void (async () => {
      try {
        await ready(node()); if (off) return; const n = node();
        if (!lines) { const v = view.current, c = drawn(n, Math.min(2, 1200 / Math.max(n.w, n.h))); if (off || !v) return; v.width = c.width; v.height = c.height; v.getContext('2d')!.drawImage(c, 0, 0); v.dataset.ready = String(Number(v.dataset.ready ?? 0) + 1); return; }
        const l = await shaped(n, { letters: apart }), b = unionBox(l), page = make.page(b.w, b.h, 'Words', { margin: 0, bg: null, nodes: l.map((x) => moveBy(x, -b.x, -b.y)) }); if (!off) setSvg(pageSvg(page, []));
      } catch (e) { console.warn(e); if (!off) setErr(t('img.conversionFailed')); }
    })(), 180); return () => { off = true; clearTimeout(id); };
  }, [words, look, font, weight, fill, gap, apart]);
  const own = async (f?: File) => { if (!f) return; setErr(''); try { const name = await addFont(f); await useFont(name); setMine(ownFonts()); setFont(name); setWeight(400); } catch (e) { console.warn(e); setErr(t('daw.unreadable', { name: f.name })); } };
  const save = async () => { setBusy(true); try { if (lines) { setOut({ blob: new Blob([svg], { type: 'image/svg+xml' }), name: `${t('sm.text')}.svg` }); return; } const n = node(), c = drawn(n, Math.min(12, size / Math.max(n.w, 1))), blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png')); if (!blob) throw new Error(); setOut({ blob, name: `${t('sm.text')}.png` }); } catch (e) { console.warn(e); setErr(t('img.conversionFailed')); } finally { setBusy(false); } };
  return (
    <div className="field pho" style={{ gap: 12 }}>
      <textarea className="textarea" rows={2} maxLength={400} aria-label={t('ph.words')} placeholder={t('ph.your-words')} value={text} onChange={(e) => setText(e.target.value)} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {words.trim() && (lines ? svg && <div className="pho-svg"><img src={url} alt={words} /></div> : <div className={`pho-svg${wantsDark(look) ? ' is-dark' : ''}`}><canvas ref={view} role="img" aria-label={words} style={{ maxWidth: '100%', maxHeight: 'min(34vh, 460px)' }} /></div>)}
      {!lines ? <>
        <div className="pho-picks" role="group" aria-label={t('snd.style')}>{SETS.map((s) => <button key={s} type="button" className={`btn-ghost btn-sm${s === set ? ' btn-ye' : ''}`} aria-pressed={s === set} onClick={() => setSet(s)}>{t(`ph.set-${s.toLowerCase()}` as 'ph.set-3d')}</button>)}</div>
        <div className="pho-signs" role="group" aria-label={t('ph.looks')}>{LOOKS.filter((l) => l.set === set).map((l) => <Sign key={l.id} look={l} text={words.split('\n')[0].slice(0, 14) || 'Abc'} on={l.id === look.id} onPick={() => setLook(l)} />)}</div>
        <div className="grid-3"><div className="field"><span className="field-label">{t('ph.width')}</span><Select label={t('ph.width')} value={size} onChange={setSize}>{[800, 1600, 3200, 4800].map((w) => <option key={w} value={w}>{`${w} px`}</option>)}</Select></div></div>
      </> : <div className="grid-3">
        <div className="field"><span className="field-label">{t('ph.font')}</span><Select label={t('ph.font')} value={font} onChange={(f) => { setFont(f); const w = Object.keys(HERE.find((x) => x.name === f)?.ttf ?? { 400: '' }).map(Number); if (!w.includes(weight)) setWeight(w[0]); }}>{[...mine, ...HERE.map((f) => f.name)].map((f) => <option key={f} value={f}>{f}</option>)}</Select></div>
        <div className="field"><span className="field-label">{t('ph.own-font')}</span><label className="btn-ghost pho-file">{t('ph.choose-font')}<input type="file" accept=".ttf,.otf,.woff,.woff2" className="hide" aria-label={t('ph.choose-font')} onChange={(e) => { void own(e.target.files?.[0]); e.target.value = ''; }} /></label></div>
        {weights.length > 1 && <div className="field"><span className="field-label">{t('ph.thickness')}</span><Select label={t('ph.thickness')} value={weight} onChange={setWeight}>{weights.map((w) => <option key={w} value={w}>{String(w)}</option>)}</Select></div>}
        <label className="field"><span className="field-label">{t('ph.between-letters')} ({gap}%)</span><input type="range" min={-15} max={60} value={gap} aria-valuetext={`${gap}%`} onChange={(e) => setGap(Number(e.target.value))} /></label>
        <div className="field"><span className="field-label">{t('ph.colour')}</span><Color label={t('ph.colour')} value={fill} onChange={setFill} /></div>
        <label className="row" style={{ fontWeight: 600, alignSelf: 'end' }}><input type="checkbox" checked={apart} onChange={(e) => setApart(e.target.checked)} /> {t('ph.each-letter')}</label>
      </div>}
      <div className="row">
        <button type="button" className="btn" disabled={!words.trim() || busy || (lines && !svg)} onClick={() => void save()}>{busy ? t('common.working') : t('sm.export', { format: lines ? 'SVG' : 'PNG' })}</button>
        {lines && svg && <button type="button" className="btn-ghost" onClick={() => void navigator.clipboard.writeText(svg)}><Copy size={15} /> {t('ph.copy-code')}</button>}
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={15} /> {t('common.download', { name: out.name })} ({formatBytes(out.blob.size)})</button>}
      </div>
    </div>
  );
};
