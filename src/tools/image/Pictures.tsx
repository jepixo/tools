import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { IconFlipHorizontal, IconFlipVertical, IconRotate2, IconRotateClockwise2 } from '@tabler/icons-react';
import { DropZone } from '../../components/DropZone';
import type { ToolContextProps } from '../../types/tool';
import { useI18n, type MessageKey } from '../../i18n';
import { baseName, formatBytes, triggerDownload } from '../../utils/format';
import { canvasToBlob, decodeImageToCanvas, encodeCanvas, FORMAT_META, tiffPages, type OutputFormat } from '../../utils/imageCodecs';
import { Color } from '../parts/Color';
import { useFiles, useResult } from '../parts/files';
import { useIdentity } from '../parts/identity';
import { More, Num, numberIn } from '../parts/quick';
import { Results, type Result } from '../parts/Results';
import { MultiSelect, Select } from '../parts/Select';
import { mark, scaled, sized, turned, type Mark, type Spot } from './draw';
import { movesIn, remade } from './moving';
import { fitBytes, READY, type Goal, type Ready, type Shape, type Unit } from './size';
import './pictures.css';

const loads = (blob: Blob) => { const url = URL.createObjectURL(blob), img = new Image(); img.src = url; return img.decode().then(() => true, () => false).finally(() => URL.revokeObjectURL(url)); };
/** The result as something the browser can show. PNM, PSD, TGA and the like are read back in and shown as PNG. */
async function viewable(blob: Blob, name: string, canvas: HTMLCanvasElement): Promise<Blob> {
  if (blob.type.startsWith('image/') && await loads(blob)) return blob;
  const back = blob.type.startsWith('image/') ? await decodeImageToCanvas(new File([blob], name, { type: blob.type })).catch(() => canvas) : canvas;
  return canvasToBlob(back, 'image/png');
}

/** Which tool each format belongs to. */
const MAKES: Record<OutputFormat, string> = { jpeg: 'img-jpg', png: 'img-png', webp: 'img-webp', avif: 'img-avif', gif: 'img-gif', bmp: 'img-bmp', ico: 'img-ico', icns: 'img-icns', tiff: 'img-tiff', psd: 'img-psd', tga: 'img-tga', qoi: 'img-qoi', pnm: 'img-pnm', pdf: 'img-pdf', svg: 'img-svg', base64: 'img-b64' };
const HEIC = { ...MAKES, jpeg: 'heic2jpg' };
type Kind = OutputFormat | 'same';
/** What a tool of this family is for. Its own settings come first and the others wait behind "More settings". */
type Focus = 'convert' | 'compress' | 'resize' | 'turn' | 'gray' | 'mark' | 'strip';
/** The format that keeps a file what it was, or JPG for what other people cannot open. */
const own = (f: File): OutputFormat => { const e = /\.(\w+)$/.exec(f.name)?.[1].toLowerCase() ?? f.type.split('/')[1]; return e === 'png' || e === 'svg' ? 'png' : e === 'webp' || e === 'gif' || e === 'avif' || e === 'bmp' || e === 'tga' || e === 'qoi' ? e : e === 'tif' || e === 'tiff' ? 'tiff' : 'jpeg'; };
const SOLID = ['jpeg', 'bmp', 'gif', 'pnm'], SIZES = [20, 50, 100, 200, 500], SPOTS: Spot[] = ['br', 'b', 'bl', 'r', 'c', 'l', 'tr', 't', 'tl', 'all'];
/** Above this a PNG is written as it is, since picking its colours would take minutes. */
const HEAVY = 12_000_000;
interface Out extends Result { folder: string; job: object }

/** One picture or many: another format, another size, fewer kilobytes, a turn or a watermark. */
export const PicturesTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t } = useI18n(), [files] = useFiles(attachedFiles), focus = (preset?.focus as Focus) ?? 'convert', is = (...f: Focus[]) => f.includes(focus);
  const [fmts, setFmts] = useState<Kind[]>((preset?.fmts as Kind[]) || [(preset?.fmt as Kind) || (is('convert') ? 'webp' : 'same')]), [quality, setQuality] = useState<number>((preset?.q as number) || 82), [limit, setLimit] = useState(''), [ready, setReady] = useState<Ready | 'own'>('own');
  const [unit, setUnit] = useState<Unit>('px'), [w, setW] = useState(''), [h, setH] = useState(''), [dpi, setDpi] = useState('300'), [shape, setShape] = useState<Shape>('cut'), [deg, setDeg] = useState(0), [flipH, setFlipH] = useState(false), [flipV, setFlipV] = useState(false), [gray, setGray] = useState(focus === 'gray'), [ground, setGround] = useState('#ffffff');
  const [text, setText] = useState(''), [kind, setKind] = useState<'text' | 'logo'>('text'), [logo, setLogo] = useState<{ name: string; pic: HTMLCanvasElement } | null>(null), [look, setLook] = useState<Omit<Mark, 'text' | 'logo'>>({ spot: 'br', size: 7, colour: '#ffffff', strength: 70, turn: 0 }), [bad, setBad] = useState('');
  useIdentity(preset?.heic && fmts.join() === 'jpeg' ? HEIC : MAKES, fmts.filter((f) => f !== 'same'), { fmts });
  const most = numberIn(limit) > 0 ? numberIn(limit) : 0, goal: Goal = { unit, w: numberIn(w) || 0, h: numberIn(h) || 0, dpi: Math.min(2400, Math.max(1, numberIn(dpi) || 300)), shape }, stamp: Mark = { ...look, text: kind === 'text' ? text : '', logo: kind === 'logo' ? logo?.pic ?? null : null };
  const formats = useMemo(() => new Set(fmts.flatMap((f) => (f === 'same' ? files.map(own) : [f]))), [fmts, files]), lossy = [...formats].some((f) => FORMAT_META[f].lossy), both = goal.w > 0 && goal.h > 0;
  // A new object whenever something changes that the results depend on; results of an earlier one are out of date.
  const job = useMemo(() => ({}), [files, fmts, quality, most, unit, w, h, dpi, shape, deg, flipH, flipV, gray, ground, text, kind, logo, look]), [made, setMade] = useResult<Out[]>(files, []), [total, setTotal] = useState(0), [busy, setBusy] = useState(false), [err, setErr] = useResult(files, ''), [note, setNote] = useResult<{ moves: string[]; same: boolean }>(files, { moves: [], same: false });

  const drawn = (src: HTMLCanvasElement) => { const c = turned(sized(src, goal, ground), { deg, flipH, flipV, gray }); if (!stamp.logo && !stamp.text.trim()) return c; const own2 = document.createElement('canvas'); own2.width = c.width; own2.height = c.height; own2.getContext('2d')!.drawImage(c, 0, 0); mark(own2, stamp); return own2; };
  const plain = !deg && !flipH && !flipV && !gray && !goal.w && !goal.h && !text.trim() && !stamp.logo;
  const write = async (c: HTMLCanvasElement, f: OutputFormat, q: number): Promise<Blob> => {
    if (f !== 'png' || !(is('compress') || most) || (!most && q >= 95) || c.width * c.height > HEAVY) return encodeCanvas(c, f, q, ground);
    // A PNG gets smaller by using fewer colours. Whichever way is smaller wins.
    const whole = await encodeCanvas(c, 'png'); const { default: UPNG } = await import('upng-js'); const few = UPNG.encode([c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.slice().buffer], c.width, c.height, 256); return few.byteLength < whole.size ? new Blob([few], { type: 'image/png' }) : whole;
  };
  const encode = async (c: HTMLCanvasElement, f: OutputFormat): Promise<{ blob: Blob; c: HTMLCanvasElement; fits: boolean }> => {
    const can = ['jpeg', 'webp', 'avif', 'png', 'gif'].includes(f); if (!most || !can) return { blob: await write(c, f, quality), c, fits: !most };
    const r = await fitBytes(async (k, q) => { const x = scaled(c, k), b = await write(x, f, q); return { size: b.size, b, x }; }, most * 1024, { lossy: FORMAT_META[f].lossy, scale: true, from: 95 }); return { blob: r.made.b, c: r.made.x, fits: r.fits };
  };

  useEffect(() => {
    if (!files.length) { setBusy(false); setTotal(0); return; }
    let off = false; setBusy(true);
    const timer = setTimeout(async () => {
      setErr(''); setNote({ moves: [], same: false }); const done: Out[] = [], failed: string[] = [], names = new Set<string>(), still: string[] = []; let count = files.length * fmts.length, same = false; setTotal(count);
      const put = (o: Omit<Out, 'name' | 'job'> & { base: string; ext: string }) => { let name = `${o.base}.${o.ext}`; for (let n = 2; names.has(`${o.folder}/${name}`); n++) name = `${o.base}-${n}.${o.ext}`; names.add(`${o.folder}/${name}`); done.push({ ...o, name, job }); setMade((was) => [...done, ...was.slice(done.length, count)]); };
      for (const file of files) {
        let pages: HTMLCanvasElement[]; const kinds = fmts.map((f) => (f === 'same' ? own(file) : f)), moves = await movesIn(file).catch(() => 1), rest = [] as OutputFormat[];
        for (const f of kinds) {
          if (moves < 2 || f !== 'gif' || !/\.gif$/i.test(file.name)) { rest.push(f); continue; }
          // A moving GIF stays one: every frame is changed the same way.
          try {
            let k = 1, r = await remade(file, drawn, is('compress') && quality < 95 ? 96 : 255); for (let n = 0; most && r.blob.size > most * 1024 && n < 7; n++) { if (off) return; k *= Math.min(0.85, Math.max(0.3, Math.sqrt((most * 1024) / r.blob.size))); r = await remade(file, (c) => scaled(drawn(c), k), 96); } if (off) return;
            const kept = plain && !most && r.blob.size >= file.size; if (most && r.blob.size > most * 1024) failed.push(t('img.tooBig', { name: file.name, kb: most })); if (kept) same = true; const blob = kept ? file : r.blob;
            put({ blob, base: `${baseName(file.name)}${is('compress') ? '-compressed' : is('resize') ? `-${r.w}x${r.h}` : ''}`, ext: 'gif', folder: 'gif', shown: blob, info: `${r.w}×${r.h} · ${formatBytes(file.size)} → ${formatBytes(blob.size)}` });
          } catch (e) { console.warn(e); failed.push(t('daw.unreadable', { name: file.name })); }
        }
        if (moves > 1 && rest.length) still.push(file.name); if (!rest.length) continue;
        try { pages = await tiffPages(file) ?? [await decodeImageToCanvas(file)]; if (!pages[0]?.width) throw new Error('empty'); } catch (e) { console.warn(e); failed.push(t('daw.unreadable', { name: file.name })); continue; }
        count += (pages.length - 1) * rest.length; if (pages.length > 1) setTotal(count);
        for (const [i, page] of pages.entries()) {
          let c: HTMLCanvasElement; try { c = drawn(page); } catch (e) { console.warn(e); failed.push(`${file.name}: ${t('img.conversionFailed')}`); continue; }
          for (const f of rest) {
            if (off) return; const { ext, label } = FORMAT_META[f];
            try {
              const r = await encode(c, f); if (off) return; let blob = r.blob; if (!r.fits) failed.push(t('img.tooBig', { name: file.name, kb: most }));
              // Never a bigger file than the one that came in.
              if (is('compress') && plain && pages.length === 1 && f === own(file) && blob.size >= file.size && (!most || file.size <= most * 1024) && /\.(jpe?g|png|webp|avif|gif)$/i.test(file.name)) { blob = file; same = true; }
              put({ blob, base: `${baseName(file.name)}${pages.length > 1 ? `-${i + 1}` : ''}${f === own(file) && is('compress') ? '-compressed' : is('resize') ? `-${r.c.width}x${r.c.height}` : ''}`, ext, folder: f === 'base64' ? 'base64' : ext, shown: await viewable(blob, `x.${ext}`, r.c), info: `${r.c.width}×${r.c.height} · ${formatBytes(file.size)} → ${formatBytes(blob.size)}` });
            } catch (e) { console.warn(e); failed.push(`${file.name} → ${label}: ${t('img.conversionFailed')}`); }
          }
        }
      }
      if (off) return; setMade(done); setTotal(done.length); setErr(failed.join('\n')); setNote({ moves: still, same }); setBusy(false);
    }, 180);
    return () => { off = true; clearTimeout(timer); };
  }, [job]);

  const zip = async () => { const { default: Zip } = await import('jszip'), z = new Zip(); made.forEach((o) => z.file(fmts.length > 1 ? `${o.folder}/${o.name}` : o.name, o.blob)); triggerDownload(await z.generateAsync({ type: 'blob' }), is('compress') ? 'compressed-images.zip' : is('resize') ? 'resized-images.zip' : 'converted-images.zip'); };
  const openLogo = async (f?: File) => { if (!f) return; setBad(''); try { setLogo({ name: f.name, pic: await decodeImageToCanvas(f) }); } catch { setBad(t('daw.unreadable', { name: f.name })); } }, put = (p: Partial<typeof look>) => setLook({ ...look, ...p });

  const format = <div key="fmt" className="field"><span className="field-label">{t('img.outputFormat')}</span><MultiSelect label={t('img.outputFormat')} value={fmts} onChange={setFmts} choices={[...(is('convert') ? [] : [{ value: 'same' as Kind, label: t('q.pic.same'), note: t('q.pic.sameNote') }]), ...(Object.keys(FORMAT_META) as OutputFormat[]).map((k) => ({ value: k as Kind, label: FORMAT_META[k].label, note: t(`img.fmt.${k}` as MessageKey) }))]} /></div>;
  const strength = lossy && !most && <label key="q" className="field"><span className="field-label">{t('img.quality', { value: quality })}</span><input type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} /></label>;
  const under = <div key="kb" className="field pic-limit"><Num label={t('q.pic.limit')} value={limit} onChange={setLimit} decimal={false} /><div className="row">{SIZES.map((n) => <button key={n} type="button" className={`btn-ghost btn-sm${most === n ? ' btn-ye' : ''}`} aria-pressed={most === n} onClick={() => setLimit(most === n ? '' : String(n))}>{n} KB</button>)}</div></div>;
  const size = <React.Fragment key="size">
    {is('resize') && <div className="field"><span className="field-label">{t('q.pic.ready')}</span><Select label={t('q.pic.ready')} value={ready} onChange={(v: Ready | 'own') => { setReady(v); if (v !== 'own') { setUnit('px'); setW(String(READY[v][0])); setH(String(READY[v][1])); } }}><option value="own">{t('q.pic.own')}</option>{(Object.keys(READY) as Ready[]).map((r) => <option key={r} value={r}>{`${t(`q.pic.r.${r}` as MessageKey)} · ${READY[r].join(' × ')}`}</option>)}</Select></div>}
    <label className="field"><span className="field-label">{t('q.pic.width')}</span><input className="input" inputMode="decimal" placeholder={t('img.keepOriginal')} value={w} onChange={(e) => { setW(e.target.value); setReady('own'); }} /></label>
    <label className="field"><span className="field-label">{t('q.pic.height')}</span><input className="input" inputMode="decimal" placeholder={t('q.pic.auto')} value={h} onChange={(e) => { setH(e.target.value); setReady('own'); }} /></label>
    {is('resize') && <div className="field"><span className="field-label">{t('q.pic.unit')}</span><Select label={t('q.pic.unit')} value={unit} onChange={(u) => { setUnit(u); setReady('own'); }}>{(['px', 'percent', 'cm', 'inch'] as Unit[]).map((u) => <option key={u} value={u}>{t(`q.pic.u.${u}` as MessageKey)}</option>)}</Select></div>}
    {(unit === 'cm' || unit === 'inch') && <Num label={t('q.pic.dpi')} value={dpi} onChange={setDpi} />}
    {both && <div className="field"><span className="field-label">{t('q.pic.shape')}</span><Select label={t('q.pic.shape')} value={shape} onChange={setShape}>{(['cut', 'inside', 'fill', 'stretch'] as Shape[]).map((s) => <option key={s} value={s}>{t(`q.pic.s.${s}` as MessageKey)}</option>)}</Select></div>}
  </React.Fragment>;
  const turn = <div key="turn" className="row pic-turn">
    <button type="button" className="btn-ghost" onClick={() => setDeg((d) => (d + 270) % 360)}><IconRotate2 size={18} /> {t('q.pic.left')}</button><button type="button" className="btn-ghost" onClick={() => setDeg((d) => (d + 90) % 360)}><IconRotateClockwise2 size={18} /> {t('q.pic.right')}</button>
    <button type="button" className={`btn-ghost${flipH ? ' btn-ye' : ''}`} aria-pressed={flipH} onClick={() => setFlipH(!flipH)}><IconFlipVertical size={18} /> {t('q.pic.flipH')}</button><button type="button" className={`btn-ghost${flipV ? ' btn-ye' : ''}`} aria-pressed={flipV} onClick={() => setFlipV(!flipV)}><IconFlipHorizontal size={18} /> {t('q.pic.flipV')}</button>
  </div>;
  const shade = <label key="gray" className="row quick-tick"><input type="checkbox" checked={gray} onChange={(e) => setGray(e.target.checked)} /><span>{t('img.grayscale')}</span></label>;
  const back = ([...formats].some((f) => SOLID.includes(f)) || (both && shape === 'fill')) && <div key="bg" className="field"><span className="field-label">{t('q.pic.ground')}</span><Color label={t('q.pic.ground')} value={ground} onChange={setGround} /></div>;
  const words = <label key="text" className="field"><span className="field-label">{t('q.pic.mark')}</span><input className="input" placeholder={t('img.watermarkPlaceholder')} value={text} onChange={(e) => setText(e.target.value)} /></label>;
  const slide = (name: MessageKey, k: 'size' | 'strength' | 'turn', min: number, max: number, sign: string) => <label className="field"><span className="field-label">{t(name)} ({look[k]}{sign})</span><input type="range" min={min} max={max} value={look[k]} onChange={(e) => put({ [k]: Number(e.target.value) })} /></label>;

  return (
    <div className="field pics" style={{ gap: 12 }}>
      <DropZone accept="image/*,.heic,.heif,.tiff,.tif,.psd,.tga,.qoi,.pnm,.ppm,.pgm,.pbm" multiple label={t('img.dropImages')} />
      {(err || bad) && <div className="notice warn" style={{ whiteSpace: 'pre-line' }}>{err || bad}</div>}
      <Results items={made.map((o) => ({ ...o, old: o.job !== job }))} total={busy ? total : made.length} />
      {note.same && <p className="quick-note" role="status">{t('q.pic.already')}</p>}
      {note.moves.length > 0 && <div className="notice" role="status">{t('q.pic.moves', { name: note.moves.join(', ') })} <Link to="/extract-gif-frames">{t('q.pic.allFrames')}</Link></div>}
      {formats.has('svg') && <div className="notice" role="status">{t('q.pic.svg')} <Link to="/picture-to-vector">{t('q.pic.vector')}</Link></div>}
      {is('mark') && <div className="grid-3">
        <div className="field"><span className="field-label">{t('q.pic.markWith')}</span><Select label={t('q.pic.markWith')} value={kind} onChange={setKind}><option value="text">{t('q.pic.withText')}</option><option value="logo">{t('q.pic.withLogo')}</option></Select></div>
        {kind === 'text' ? words : <div className="field"><span className="field-label">{t('q.pic.withLogo')}</span><label className="btn-ghost pic-open">{logo?.name ?? t('q.pic.openLogo')}<input type="file" accept="image/*" className="hide" aria-label={t('q.pic.openLogo')} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; void openLogo(f); }} /></label></div>}
        <div className="field"><span className="field-label">{t('q.pic.where')}</span><Select label={t('q.pic.where')} value={look.spot} onChange={(spot: Spot) => put({ spot, turn: spot === 'all' ? -30 : look.spot === 'all' ? 0 : look.turn })}>{SPOTS.map((s) => <option key={s} value={s}>{t(`q.pic.p.${s}` as MessageKey)}</option>)}</Select></div>
        {slide('q.pic.size', 'size', 2, kind === 'logo' ? 100 : 40, '%')}{slide('q.pic.strength', 'strength', 5, 100, '%')}
        {kind === 'text' && <div className="field"><span className="field-label">{t('q.pic.colour')}</span><Color label={t('q.pic.colour')} value={look.colour} onChange={(colour) => put({ colour })} /></div>}
      </div>}
      {is('turn') && turn}
      {is('compress') && under}
      {!is('turn', 'mark') && <div className="grid-3">{is('resize') ? size : null}{format}{is('gray') ? null : strength}</div>}
      <More>
        {is('mark') && slide('q.pic.turn', 'turn', -90, 90, '°')}
        <div className="grid-3">{is('turn', 'mark') && format}{is('turn', 'mark', 'gray') && strength}{!is('resize') && size}{!is('mark') && words}{back}</div>
        {!is('compress') && under}{!is('turn') && turn}{shade}
      </More>
      {made.length > 0 && <div className="row">{made.length === 1
        ? <button type="button" className="dl-link" disabled={busy} onClick={() => triggerDownload(made[0].blob, made[0].name)}><Download size={16} /> {t('common.download', { name: made[0].name })} · {formatBytes(made[0].blob.size)}</button>
        : <button type="button" className="dl-link" disabled={busy} onClick={() => void zip()}><Download size={16} /> {t('img.downloadAll', { count: made.length })}</button>}</div>}
    </div>
  );
};
