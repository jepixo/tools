import { Color } from '../parts/Color';
import React, { useMemo, useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { parseGIF, decompressFrames } from 'gifuct-js';
import { Download } from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import { baseName, formatBytes, triggerDownload } from '../../utils/format';
import {
  canvasToBlob,
  decodeImageToCanvas,
  encodeApngFromCanvases,
  encodeCanvas,
  fitted,
  FORMAT_META,
  square,
  type OutputFormat,
} from '../../utils/imageCodecs';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { FileOrder } from '../parts/FileOrder';
import { useFiles, useResult } from '../parts/files';
import { MultiSelect, Select } from '../parts/Select';
import { Results, type Result } from '../parts/Results';
import { useIdentity } from '../parts/identity';

const loads = (blob: Blob) => { const url = URL.createObjectURL(blob), img = new Image(); img.src = url; return img.decode().then(() => true, () => false).finally(() => URL.revokeObjectURL(url)); };
/** The result as something the browser can show. PNM, PSD, TGA and the like are read back in and shown as PNG. */
async function viewable({ blob, name, canvas }: { blob: Blob; name: string; canvas: HTMLCanvasElement }): Promise<Blob> {
  if (blob.type.startsWith('image/') && await loads(blob)) return blob;
  const back = blob.type.startsWith('image/') ? await decodeImageToCanvas(new File([blob], name, { type: blob.type })).catch(() => canvas) : canvas;
  return canvasToBlob(back, 'image/png');
}

/** Which tool each format belongs to. */
const MAKES: Record<OutputFormat, string> = { jpeg: 'img-jpg', png: 'img-png', webp: 'img-webp', avif: 'img-avif', gif: 'img-gif', bmp: 'img-bmp', ico: 'img-ico', icns: 'img-icns', tiff: 'img-tiff', psd: 'img-psd', tga: 'img-tga', qoi: 'img-qoi', pnm: 'img-pnm', pdf: 'img-pdf', svg: 'img-svg', base64: 'img-b64' };
const HEIC = { ...MAKES, jpeg: 'heic2jpg' };
const ANIMATES = { gif: 'gif-maker', apng: 'apng-maker', sprite: 'sprite-sheet', extract: 'gif-frames' };

/* 1. Universal Image Converter / Compressor / Resizer / Watermark / B&W / Strip EXIF */
export const ImageConvertTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n();
  const [files] = useFiles(attachedFiles);
  const [fmts, setFmts] = useState<OutputFormat[]>((preset?.fmts as OutputFormat[]) || [(preset?.fmt as OutputFormat) || 'webp']);
  const [quality, setQuality] = useState<number>((preset?.q as number) || 82);
  const [useTargetKb, setUseTargetKb] = useState(Boolean(preset?.kb));
  const [targetKb, setTargetKb] = useState<number>((preset?.kb as number) || 200);
  const [widthPx, setWidthPx] = useState<string>(preset?.width ? String(preset.width) : '');
  const [rotateDeg, setRotateDeg] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [gray, setGray] = useState(Boolean(preset?.gray));
  const [watermarkText, setWatermarkText] = useState('');
  const [bgHex, setBgHex] = useState('#ffffff');

  useIdentity(preset?.heic && fmts.join() === 'jpeg' ? HEIC : MAKES, fmts, { fmts });

  // A new object whenever something changes that the results depend on; results of an earlier one are out of date.
  const job = useMemo(() => ({}), [files, fmts, quality, useTargetKb, targetKb, widthPx, rotateDeg, flipH, gray, watermarkText, bgHex]);
  const [outputs, setOutputs] = useResult<(Result & { folder: string; job: object })[]>(files, []);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useResult(files, '');
  const lossy = fmts.some((f) => FORMAT_META[f].lossy), total = files.length * fmts.length;

  const draw = async (file: File): Promise<HTMLCanvasElement> => {
    const src = await decodeImageToCanvas(file);
    let w = src.width;
    let h = src.height;
    const targetW = parseInt(widthPx, 10);
    if (Number.isFinite(targetW) && targetW > 0 && targetW !== w) {
      h = Math.max(1, Math.round((h * targetW) / w));
      w = targetW;
    }

    const swap = rotateDeg === 90 || rotateDeg === 270;
    const outC = document.createElement('canvas');
    outC.width = swap ? h : w;
    outC.height = swap ? w : h;
    const ctx = outC.getContext('2d')!;
    ctx.save();
    ctx.translate(outC.width / 2, outC.height / 2);
    if (rotateDeg) ctx.rotate((rotateDeg * Math.PI) / 180);
    if (flipH) ctx.scale(-1, 1);
    if (gray) ctx.filter = 'grayscale(100%)';
    ctx.drawImage(src, -w / 2, -h / 2, w, h);
    ctx.restore();

    if (watermarkText.trim()) {
      ctx.save();
      const font = (px: number) => { ctx.font = `bold ${px}px Archivo, sans-serif`; return ctx.measureText(watermarkText).width; };
      const px = Math.max(16, Math.round(outC.width * 0.045)), room = Math.max(1, outC.width - 40), wide = font(px);
      if (wide > room) font(Math.max(4, Math.floor((px * room) / wide)));
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 2;
      const metrics = ctx.measureText(watermarkText);
      const x = outC.width - metrics.width - 20;
      const y = outC.height - 20;
      ctx.strokeText(watermarkText, x, y);
      ctx.fillText(watermarkText, x, y);
      ctx.restore();
    }

    return outC;
  };

  const encode = async (canvas: HTMLCanvasElement, fmt: OutputFormat): Promise<Blob> => {
    if (!useTargetKb || !FORMAT_META[fmt].lossy) return encodeCanvas(canvas, fmt, quality, bgHex);
    // The best quality that fits. If none does, the smallest file.
    let lo = 5, hi = 95, best: Blob | null = null, least: Blob | null = null;
    while (lo <= hi) {
      const mid = Math.round((lo + hi) / 2), made = await encodeCanvas(canvas, fmt, mid, bgHex);
      if (!least || made.size < least.size) least = made;
      if (made.size / 1024 > targetKb) hi = mid - 1;
      else { best = made; lo = mid + 1; }
    }
    return best ?? least!;
  };

  useEffect(() => {
    if (!files.length) { setBusy(false); return; }
    let cancelled = false;
    setBusy(true);
    const timer = setTimeout(async () => {
      setErr('');
      const done: typeof outputs = [], failed: string[] = [], names = new Set<string>();
      const fail = (what: string, e: any) => failed.push(`${what}: ${e?.message || t('img.conversionFailed')}`);
      for (const file of files) {
        let canvas: HTMLCanvasElement;
        try { canvas = await draw(file); } catch (e) { console.warn(e); failed.push(t('daw.unreadable', { name: file.name })); continue; }
        for (const fmt of fmts) {
          if (cancelled) return;
          const { ext, label } = FORMAT_META[fmt], folder = fmt === 'base64' ? 'base64' : ext;
          try {
            const blob = await encode(canvas, fmt);
            if (useTargetKb && FORMAT_META[fmt].lossy && blob.size > targetKb * 1024) failed.push(t('img.tooBig', { name: file.name, kb: targetKb }));
            // photo.jpg and photo.png would both become photo.webp.
            let name = `${baseName(file.name)}.${ext}`; for (let n = 2; names.has(`${folder}/${name}`); n++) name = `${baseName(file.name)}-${n}.${ext}`;
            names.add(`${folder}/${name}`);
            const shown = await viewable({ blob, name, canvas });
            done.push({ blob, name, folder, shown, job, info: `${canvas.width}×${canvas.height} · ${formatBytes(file.size)} → ${formatBytes(blob.size)}` });
          } catch (e) { fail(`${file.name} → ${label}`, e); }
          if (cancelled) return;
          // Earlier results stay in place, dimmed, until the new ones take over.
          setOutputs((was) => [...done, ...was.slice(done.length, total)]);
        }
      }
      if (cancelled) return;
      setOutputs(done); setErr(failed.join('\n')); setBusy(false);
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [job]);

  const downloadZip = async () => {
    const zip = new JSZip();
    outputs.forEach((o) => zip.file(fmts.length > 1 ? `${o.folder}/${o.name}` : o.name, o.blob));
    const blob = await zip.generateAsync({ type: 'blob' });
    triggerDownload(blob, `converted-images.zip`);
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*,.heic,.heif,.tiff,.tif,.psd,.tga,.qoi,.pnm,.ppm,.pgm,.pbm" multiple label={t('img.dropImages')} />
      {err && <div className="notice warn" style={{ whiteSpace: 'pre-line' }}>{err}</div>}
      <Results items={outputs.map((o) => ({ ...o, old: o.job !== job }))} total={busy ? total : outputs.length} />

      <div className="grid-3">
        <div className="field">
          <span className="field-label">{t('img.outputFormat')}</span>
          <MultiSelect label={t('img.outputFormat')} value={fmts} onChange={setFmts} choices={(Object.keys(FORMAT_META) as OutputFormat[]).map((k) => ({ value: k, label: FORMAT_META[k].label, note: t(`img.fmt.${k}`) }))} />
        </div>

        <div className="field">
          <span className="field-label">{t('img.resizeWidth')}</span>
          <input className="input" type="number" placeholder={t('img.keepOriginal')} value={widthPx} onChange={(e) => setWidthPx(e.target.value)} />
        </div>

        {lossy && (
          <div className="field">
            <span className="field-label">
              {useTargetKb ? t('img.targetSize', { value: targetKb }) : t('img.quality', { value: quality })}
            </span>
            {useTargetKb ? (
              <input className="input" type="number" min={10} value={targetKb} onChange={(e) => setTargetKb(Number(e.target.value))} />
            ) : (
              <input type="range" min={10} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
            )}
          </div>
        )}
      </div>

      <div className="row" style={{ gap: 12 }}>
        {lossy && (
          <label className="row" style={{ gap: 6 }}>
            <input type="checkbox" checked={useTargetKb} onChange={(e) => setUseTargetKb(e.target.checked)} />
            <span>{t('img.targetMode')}</span>
          </label>
        )}
        <label className="row" style={{ gap: 6 }}>
          <input type="checkbox" checked={gray} onChange={(e) => setGray(e.target.checked)} />
          <span>{t('img.grayscale')}</span>
        </label>
        <label className="row" style={{ gap: 6 }}>
          <input type="checkbox" checked={flipH} onChange={(e) => setFlipH(e.target.checked)} />
          <span>{t('img.flipH')}</span>
        </label>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setRotateDeg((d) => (d + 90) % 360)}>{t('img.rotate90', { value: rotateDeg })}</button>
        <input className="input" style={{ flex: '1 1 220px', maxWidth: 320 }} placeholder={t('img.watermarkPlaceholder')} value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} />
        {fmts.some((f) => ['jpeg', 'bmp', 'gif', 'pnm'].includes(f)) && (
          <div className="row" style={{ gap: 6 }}>
            <span>{t('img.bg')}</span>
            <Color label={t('img.bg')} value={bgHex} onChange={setBgHex} />
          </div>
        )}
      </div>

      {outputs.length > 0 && (
        <div className="row">
          {outputs.length === 1 ? (
            <button type="button" className="dl-link" disabled={busy} onClick={() => triggerDownload(outputs[0].blob, outputs[0].name)}>
              <Download size={16} /> {t('common.download', { name: outputs[0].name })} · {formatBytes(outputs[0].blob.size)}
            </button>
          ) : (
            <button type="button" className="dl-link" disabled={busy} onClick={downloadZip}>
              <Download size={16} /> {t('img.downloadAll', { count: outputs.length })}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/* 2. Animation Studio (GIF / APNG / Sprite Sheet / Extract GIF Frames) */
export const AnimationStudioTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n();
  const [files, setFiles] = useFiles(attachedFiles);
  const [mode, setMode] = useState<'gif' | 'apng' | 'sprite' | 'extract'>((preset?.mode as any) || 'gif');
  useIdentity(ANIMATES, [mode], { mode });
  const [fps, setFps] = useState(6);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(files, null);
  const [previewUrl, setPreviewUrl] = useResult(files, '');
  const [err, setErr] = useResult(files, '');
  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const gifs = files.filter((f) => f.type === 'image/gif' || /\.gif$/i.test(f.name)), ready = (mode === 'extract' ? gifs : files).length > 0;

  const run = async () => {
    if (!ready) return;
    setBusy(true);
    setOut(null); setPreviewUrl(''); setErr('');
    let at: File | null = files[0];
    try {
      if (mode === 'extract') {
        const zip = new JSZip();
        for (const file of gifs) {
          at = file;
          const gif = parseGIF(await file.arrayBuffer());
          const c = document.createElement('canvas');
          c.width = gif.lsd.width;
          c.height = gif.lsd.height;
          const ctx = c.getContext('2d', { willReadFrequently: true })!, all = decompressFrames(gif, true);
          if (!all.length) throw new Error('no frames');
          for (const [i, f] of all.entries()) {
            const tmp = document.createElement('canvas');
            tmp.width = f.dims.width;
            tmp.height = f.dims.height;
            tmp.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(f.patch), f.dims.width, f.dims.height), 0, 0);
            const before = f.disposalType === 3 ? ctx.getImageData(0, 0, c.width, c.height) : null;
            ctx.drawImage(tmp, f.dims.left, f.dims.top);
            zip.file(`${gifs.length > 1 ? `${baseName(file.name)}-` : ''}frame-${String(i + 1).padStart(3, '0')}.png`, await canvasToBlob(c, 'image/png'));
            // A frame can ask to be wiped, or undone, before the next one is drawn.
            if (f.disposalType === 2) ctx.clearRect(f.dims.left, f.dims.top, f.dims.width, f.dims.height); else if (before) ctx.putImageData(before, 0, 0);
          }
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        setOut({ blob, name: `${baseName(gifs[0].name)}-frames.zip` });
      } else {
        const canvases: HTMLCanvasElement[] = [];
        for (const file of files) { at = file; canvases.push(await decodeImageToCanvas(file)); }
        at = null;
        const w = canvases[0].width;
        const h = canvases[0].height;
        const delay = Math.round(1000 / Math.max(1, fps));

        if (mode === 'gif') {
          const gif = GIFEncoder();
          for (const src of canvases) {
            const { data } = fitted(src, w, h, '#ffffff').getContext('2d')!.getImageData(0, 0, w, h);
            const pal = quantize(data, 256);
            const idx = applyPalette(data, pal);
            gif.writeFrame(idx, w, h, { palette: pal, delay });
          }
          gif.finish();
          const blob = new Blob([gif.bytes().buffer as ArrayBuffer], { type: 'image/gif' });
          setOut({ blob, name: 'animation.gif' });
          setPreviewUrl(URL.createObjectURL(blob));
        } else if (mode === 'apng') {
          const blob = await encodeApngFromCanvases(canvases, delay);
          setOut({ blob, name: 'animation.apng.png' });
          setPreviewUrl(URL.createObjectURL(blob));
        } else {
          const sheet = document.createElement('canvas');
          sheet.width = w * canvases.length;
          sheet.height = h;
          const ctx = sheet.getContext('2d')!;
          canvases.forEach((c, i) => ctx.drawImage(fitted(c, w, h), i * w, 0));
          const blob = await canvasToBlob(sheet, 'image/png');
          setOut({ blob, name: 'spritesheet.png' });
          setPreviewUrl(URL.createObjectURL(blob));
        }
      }
    } catch (e) {
      console.warn(e); setErr(at ? t('daw.unreadable', { name: at.name }) : t('img.conversionFailed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*" multiple label={t('img.dropFrames')} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {previewUrl && <h3 className="out-title">{t('img.result')}</h3>}
      {previewUrl && <img src={previewUrl} alt={t('img.animationAlt')} style={{ maxWidth: '100%', maxHeight: 280, objectFit: 'contain', borderRadius: 14 }} />}
      {mode !== 'extract' && <FileOrder files={files} onOrder={setFiles} />}
      <div className="grid-2">
        <Select value={mode} onChange={(v) => setMode(v)}>
          <option value="gif">{t('img.mode.gif')}</option>
          <option value="apng">{t('img.mode.apng')}</option>
          <option value="sprite">{t('img.mode.sprite')}</option>
          <option value="extract">{t('img.mode.extract')}</option>
        </Select>
        {mode !== 'extract' && mode !== 'sprite' && (
          <div className="field">
            <span className="field-label">{t('img.speedFps', { value: fps })}</span>
            <input type="range" min={1} max={30} value={fps} onChange={(e) => setFps(Number(e.target.value))} />
          </div>
        )}
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!ready || busy} onClick={run}>{t(busy ? 'img.building' : 'img.generate')}</button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={16} /> {t('common.download', { name: out.name })} · {formatBytes(out.blob.size)}
          </button>
        )}
      </div>
    </div>
  );
};

/* 3. Crop Image */
export const CropImageTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const file = attachedFiles[0] ?? null;
  const [srcCanvas, setSrcCanvas] = useResult<HTMLCanvasElement | null>(file, null);
  const [crop, setCrop] = useState({ x: 10, y: 10, w: 80, h: 80 }); // percentages
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(file, null);

  const [err, setErr] = useResult(file, '');
  const shown = useRef<{ el: HTMLCanvasElement; src: HTMLCanvasElement } | null>(null);

  useEffect(() => {
    if (!file) return;
    setErr('');
    decodeImageToCanvas(file).then(setSrcCanvas).catch((e) => { console.warn(e); setErr(t('daw.unreadable', { name: file.name })); });
  }, [file]);

  const runCrop = async () => {
    if (!srcCanvas || !file) return;
    const sx = Math.min(srcCanvas.width - 1, Math.round((crop.x / 100) * srcCanvas.width));
    const sy = Math.min(srcCanvas.height - 1, Math.round((crop.y / 100) * srcCanvas.height));
    const sw = Math.min(srcCanvas.width - sx, Math.max(1, Math.round((crop.w / 100) * srcCanvas.width)));
    const sh = Math.min(srcCanvas.height - sy, Math.max(1, Math.round((crop.h / 100) * srcCanvas.height)));
    const c = document.createElement('canvas');
    c.width = sw;
    c.height = sh;
    c.getContext('2d')!.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
    try { setOut({ blob: await canvasToBlob(c, 'image/png'), name: `${baseName(file.name)}-cropped.png` }); } catch (e) { console.warn(e); setErr(t('img.conversionFailed')); }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*" label={t('img.dropCrop')} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {srcCanvas && (
        <div className="crop-view">
          <canvas ref={(el) => { if (!el || shown.current?.el === el && shown.current.src === srcCanvas) return; shown.current = { el, src: srcCanvas }; const s = Math.min(1, 1200 / Math.max(srcCanvas.width, srcCanvas.height)); el.width = Math.max(1, Math.round(srcCanvas.width * s)); el.height = Math.max(1, Math.round(srcCanvas.height * s)); el.getContext('2d')!.drawImage(srcCanvas, 0, 0, el.width, el.height); }} />
          <i style={{ left: `${crop.x}%`, top: `${crop.y}%`, width: `${Math.min(crop.w, 100 - crop.x)}%`, height: `${Math.min(crop.h, 100 - crop.y)}%` }} />
        </div>
      )}
      {srcCanvas && (
        <>
          <div className="grid-2">
            <label className="field"><span className="field-label">{t('img.left', { value: crop.x })}</span><input type="range" min={0} max={90} value={crop.x} onChange={(e) => { const x = Number(e.target.value); setCrop((p) => ({ ...p, x, w: Math.min(p.w, 100 - x) })); }} /></label>
            <label className="field"><span className="field-label">{t('img.top', { value: crop.y })}</span><input type="range" min={0} max={90} value={crop.y} onChange={(e) => { const y = Number(e.target.value); setCrop((p) => ({ ...p, y, h: Math.min(p.h, 100 - y) })); }} /></label>
            <label className="field"><span className="field-label">{t('img.width', { value: crop.w })}</span><input type="range" min={5} max={100 - crop.x} value={crop.w} onChange={(e) => setCrop((p) => ({ ...p, w: Number(e.target.value) }))} /></label>
            <label className="field"><span className="field-label">{t('img.height', { value: crop.h })}</span><input type="range" min={5} max={100 - crop.y} value={crop.h} onChange={(e) => setCrop((p) => ({ ...p, h: Number(e.target.value) }))} /></label>
          </div>
          <div className="row">
            <button type="button" className="btn" onClick={runCrop}>{t('img.crop')}</button>
            {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={16} /> {t('common.download', { name: out.name })}</button>}
          </div>
        </>
      )}
    </div>
  );
};

/* 4. Color Palette from Image */
export const ColorPaletteTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const file = attachedFiles[0] ?? null;
  const [colors, setColors] = useResult<string[]>(file, []);
  const [err, setErr] = useResult(file, '');

  useEffect(() => {
    if (!file) return;
    setErr('');
    decodeImageToCanvas(file).then((c) => {
      const small = document.createElement('canvas');
      small.width = 64;
      small.height = 64;
      const ctx = small.getContext('2d')!;
      ctx.drawImage(c, 0, 0, 64, 64);
      const { data } = ctx.getImageData(0, 0, 64, 64);
      // What is see-through has no colour to show.
      const solid: number[] = []; for (let i = 0; i < data.length; i += 4) if (data[i + 3] >= 128) solid.push(data[i], data[i + 1], data[i + 2], 255);
      if (!solid.length) return;
      const pal = quantize(new Uint8ClampedArray(solid), 8);
      setColors([...new Set<string>(pal.map(([r, g, b]: number[]) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`))]);
    }).catch((e) => { console.warn(e); setErr(t('daw.unreadable', { name: file.name })); });
  }, [file]);

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*" label={t('img.dropPalette')} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {colors.length > 0 && (
        <div className="grid-3">
          {colors.map((hex) => (
            <button
              key={hex}
              type="button"
              className="stat-card"
              style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
              onClick={() => navigator.clipboard?.writeText(hex)}
            >
              <span style={{ width: 28, height: 28, background: hex, borderRadius: 14 }} />
              <b style={{ fontFamily: 'var(--mono)' }}>{hex.toUpperCase()}</b>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

/* 5. Favicon Pack */
export const FaviconPackTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const file = attachedFiles[0] ?? null;
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(file, null);

  const [err, setErr] = useResult(file, '');

  const build = async () => {
    if (!file) return;
    setErr('');
    try {
    const src = await decodeImageToCanvas(file);
    const zip = new JSZip();
    for (const s of [16, 32, 48, 180, 192, 512]) zip.file(`icon-${s}x${s}.png`, await canvasToBlob(square(src, s), 'image/png'));
    zip.file('favicon.ico', await encodeCanvas(src, 'ico'));
    zip.file('site.webmanifest', JSON.stringify({ name: 'App', icons: [{ src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png' }] }, null, 2));
    const blob = await zip.generateAsync({ type: 'blob' });
    setOut({ blob, name: 'favicon-pack.zip' });
    } catch (e) { console.warn(e); setErr(t('daw.unreadable', { name: file.name })); }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*" label={t('img.dropLogo')} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      <div className="row">
        <button type="button" className="btn" disabled={!file} onClick={build}>{t('img.faviconBuild')}</button>
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={16} /> {t('common.download', { name: out.name })}</button>}
      </div>
    </div>
  );
};

/* 6. Passport Photo Sheet */
export const PassportSheetTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const file = attachedFiles[0] ?? null;
  const [cols, setCols] = useState(4);
  const [rows, setRows] = useState(2);
  const [out, setOut] = useResult<{ blob: Blob; name: string } | null>(file, null);
  const [preview, setPreview] = useResult(file, '');
  const [err, setErr] = useResult(file, '');
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const build = async () => {
    if (!file) return;
    setErr('');
    const count = (n: number, most: number) => Math.min(most, Math.max(1, Math.round(n) || 1)), across = count(cols, 8), down = count(rows, 6);
    setCols(across); setRows(down);
    try {
    const src = await decodeImageToCanvas(file);
    const sheet = document.createElement('canvas');
    sheet.width = 1800; // 6x4 in at 300 DPI
    sheet.height = 1200;
    const ctx = sheet.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    const pad = 24;
    const cellW = Math.floor((sheet.width - pad * (across + 1)) / across);
    const cellH = Math.floor((sheet.height - pad * (down + 1)) / down);
    const photo = fitted(src, cellW, cellH, '#ffffff');
    for (let r = 0; r < down; r++) {
      for (let c = 0; c < across; c++) ctx.drawImage(photo, pad + c * (cellW + pad), pad + r * (cellH + pad));
    }
    const blob = await canvasToBlob(sheet, 'image/jpeg', 0.95);
    setOut({ blob, name: 'passport-sheet-4x6.jpg' });
    setPreview(URL.createObjectURL(blob));
    } catch (e) { console.warn(e); setErr(t('daw.unreadable', { name: file.name })); }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*" label={t('img.dropPassport')} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {preview && <img src={preview} alt={t('img.passportAlt')} style={{ maxWidth: '100%', borderRadius: 14 }} />}
      <div className="grid-2">
        <div className="field"><span className="field-label">{t('img.columns')}</span><input className="input" type="number" min={1} max={8} value={cols} onChange={(e) => setCols(Number(e.target.value))} /></div>
        <div className="field"><span className="field-label">{t('img.rows')}</span><input className="input" type="number" min={1} max={6} value={rows} onChange={(e) => setRows(Number(e.target.value))} /></div>
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!file} onClick={build}>{t('img.passportBuild')}</button>
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={16} /> {t('common.download', { name: out.name })}</button>}
      </div>
    </div>
  );
};
