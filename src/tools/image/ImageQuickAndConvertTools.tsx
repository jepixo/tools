import React, { useEffect, useRef, useState } from 'react';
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
  FORMAT_META,
  type OutputFormat,
} from '../../utils/imageCodecs';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';

/* 1. Universal Image Converter / Compressor / Resizer / Watermark / B&W / Strip EXIF */
export const ImageConvertTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n();
  const [files, setFiles] = useState<File[]>(() => attachedFiles.filter((f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|avif|gif|bmp|ico|svg|tiff?|psd|tga|qoi|pnm|heic|heif)$/i.test(f.name)));
  const [fmt, setFmt] = useState<OutputFormat>((preset?.fmt as OutputFormat) || 'webp');
  const [quality, setQuality] = useState<number>((preset?.q as number) || 82);
  const [useTargetKb, setUseTargetKb] = useState(Boolean(preset?.kb));
  const [targetKb, setTargetKb] = useState<number>((preset?.kb as number) || 200);
  const [widthPx, setWidthPx] = useState<string>(preset?.width ? String(preset.width) : '');
  const [rotateDeg, setRotateDeg] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [gray, setGray] = useState(Boolean(preset?.gray));
  const [watermarkText, setWatermarkText] = useState('');
  const [bgHex, setBgHex] = useState('#ffffff');

  const [previewUrl, setPreviewUrl] = useState('');
  const [previewInfo, setPreviewInfo] = useState('');
  const [outputs, setOutputs] = useState<{ blob: Blob; name: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const processOne = async (file: File): Promise<{ blob: Blob; name: string; canvas: HTMLCanvasElement }> => {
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
      ctx.font = `bold ${Math.max(16, Math.round(outC.width * 0.045))}px Archivo, sans-serif`;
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

    let blob: Blob;
    if (useTargetKb && FORMAT_META[fmt].lossy) {
      let lo = 10, hi = 95, best: Blob | null = null;
      for (let step = 0; step < 6; step++) {
        const mid = Math.round((lo + hi) / 2);
        const b = await encodeCanvas(outC, fmt, mid, bgHex);
        best = b;
        if (b.size / 1024 > targetKb) hi = mid - 1;
        else lo = mid + 1;
      }
      blob = best!;
    } else {
      blob = await encodeCanvas(outC, fmt, quality, bgHex);
    }

    return { blob, name: `${baseName(file.name)}.${FORMAT_META[fmt].ext}`, canvas: outC };
  };

  useEffect(() => {
    if (!files.length) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setBusy(true);
      setErr('');
      try {
        const res = await processOne(files[0]);
        if (cancelled) return;
        setPreviewInfo(`${res.canvas.width}×${res.canvas.height} · ${formatBytes(files[0].size)} → ${formatBytes(res.blob.size)}`);
        if (res.blob.type.startsWith('image/')) {
          setPreviewUrl(URL.createObjectURL(res.blob));
        } else {
          setPreviewUrl('');
        }
        const all = [res];
        for (let i = 1; i < files.length; i++) {
          all.push(await processOne(files[i]));
        }
        if (!cancelled) setOutputs(all.map((x) => ({ blob: x.blob, name: x.name })));
      } catch (e: any) {
        if (!cancelled) setErr(e?.message || t('img.conversionFailed'));
      } finally {
        if (!cancelled) setBusy(false);
      }
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [files, fmt, quality, useTargetKb, targetKb, widthPx, rotateDeg, flipH, gray, watermarkText, bgHex]);

  const downloadZip = async () => {
    const zip = new JSZip();
    outputs.forEach((o) => zip.file(o.name, o.blob));
    const blob = await zip.generateAsync({ type: 'blob' });
    triggerDownload(blob, `converted-images.zip`);
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone
        accept="image/*,.heic,.heif,.tiff,.tif,.psd,.tga,.qoi,.pnm,.ppm,.pgm,.pbm,.pdf"
        multiple
        label={files.length ? t('img.filesLoaded', { count: files.length }) : t('img.dropImages')}
        onFiles={(fs) => setFiles(fs)}
      />

      <div className="grid-3">
        <div className="field">
          <span className="field-label">{t('img.outputFormat')}</span>
          <select className="select" value={fmt} onChange={(e) => setFmt(e.target.value as OutputFormat)}>
            {(Object.keys(FORMAT_META) as OutputFormat[]).map((k) => (
              <option key={k} value={k}>{FORMAT_META[k].label} ({t(`img.fmt.${k}`)})</option>
            ))}
          </select>
        </div>

        <div className="field">
          <span className="field-label">{t('img.resizeWidth')}</span>
          <input className="input" type="number" placeholder={t('img.keepOriginal')} value={widthPx} onChange={(e) => setWidthPx(e.target.value)} />
        </div>

        {FORMAT_META[fmt].lossy && (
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
        {FORMAT_META[fmt].lossy && (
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
        <input className="input" style={{ maxWidth: 180 }} placeholder={t('img.watermarkPlaceholder')} value={watermarkText} onChange={(e) => setWatermarkText(e.target.value)} />
        {fmt === 'jpeg' && (
          <label className="row" style={{ gap: 6 }}>
            <span>{t('img.bg')}</span>
            <input type="color" value={bgHex} onChange={(e) => setBgHex(e.target.value)} />
          </label>
        )}
      </div>

      {err && <div className="notice warn">{err}</div>}
      {previewInfo && <div className="notice">{busy ? `${t('img.encoding')} ` : ''}{previewInfo}</div>}
      {previewUrl && <img src={previewUrl} alt={t('img.previewAlt')} style={{ maxWidth: '100%', maxHeight: 300, objectFit: 'contain', border: '2px solid var(--k)', background: 'var(--bg)' }} />}

      {outputs.length > 0 && (
        <div className="row">
          {outputs.length === 1 ? (
            <button type="button" className="dl-link" onClick={() => triggerDownload(outputs[0].blob, outputs[0].name)}>
              <Download size={16} /> {t('common.download', { name: outputs[0].name })} · {formatBytes(outputs[0].blob.size)}
            </button>
          ) : (
            <button type="button" className="dl-link" onClick={downloadZip}>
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
  const [files, setFiles] = useState<File[]>(() => attachedFiles.filter((f) => f.type.startsWith('image/')));
  const [mode, setMode] = useState<'gif' | 'apng' | 'sprite' | 'extract'>((preset?.mode as any) || 'gif');
  const [fps, setFps] = useState(6);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');

  const run = async () => {
    if (!files.length) return;
    setBusy(true);
    setOut(null);
    try {
      if (mode === 'extract') {
        const buf = await files[0].arrayBuffer();
        const gif = parseGIF(buf);
        const frames = decompressFrames(gif, true);
        const zip = new JSZip();
        const c = document.createElement('canvas');
        c.width = gif.lsd.width;
        c.height = gif.lsd.height;
        const ctx = c.getContext('2d')!;
        for (let i = 0; i < frames.length; i++) {
          const f = frames[i];
          const imgData = new ImageData(new Uint8ClampedArray(f.patch), f.dims.width, f.dims.height);
          const tmp = document.createElement('canvas');
          tmp.width = f.dims.width;
          tmp.height = f.dims.height;
          tmp.getContext('2d')!.putImageData(imgData, 0, 0);
          ctx.drawImage(tmp, f.dims.left, f.dims.top);
          zip.file(`frame-${String(i + 1).padStart(3, '0')}.png`, await canvasToBlob(c, 'image/png'));
        }
        const blob = await zip.generateAsync({ type: 'blob' });
        setOut({ blob, name: `${baseName(files[0].name)}-frames.zip` });
      } else {
        const canvases = await Promise.all(files.map(decodeImageToCanvas));
        const w = canvases[0].width;
        const h = canvases[0].height;
        const delay = Math.round(1000 / Math.max(1, fps));

        if (mode === 'gif') {
          const gif = GIFEncoder();
          for (const src of canvases) {
            const c = document.createElement('canvas');
            c.width = w;
            c.height = h;
            const ctx = c.getContext('2d')!;
            ctx.drawImage(src, 0, 0, w, h);
            const { data } = ctx.getImageData(0, 0, w, h);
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
          canvases.forEach((c, i) => ctx.drawImage(c, i * w, 0, w, h));
          const blob = await canvasToBlob(sheet, 'image/png');
          setOut({ blob, name: 'spritesheet.png' });
          setPreviewUrl(URL.createObjectURL(blob));
        }
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*" multiple label={files.length ? t('img.queued', { count: files.length }) : t('img.dropFrames')} onFiles={(fs) => setFiles(fs)} />
      <div className="grid-2">
        <select className="select" value={mode} onChange={(e) => setMode(e.target.value as any)}>
          <option value="gif">{t('img.mode.gif')}</option>
          <option value="apng">{t('img.mode.apng')}</option>
          <option value="sprite">{t('img.mode.sprite')}</option>
          <option value="extract">{t('img.mode.extract')}</option>
        </select>
        {mode !== 'extract' && mode !== 'sprite' && (
          <div className="field">
            <span className="field-label">{t('img.speedFps', { value: fps })}</span>
            <input type="range" min={1} max={30} value={fps} onChange={(e) => setFps(Number(e.target.value))} />
          </div>
        )}
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!files.length || busy} onClick={run}>{t(busy ? 'img.building' : 'img.generate')}</button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={16} /> {t('common.download', { name: out.name })} · {formatBytes(out.blob.size)}
          </button>
        )}
      </div>
      {previewUrl && <img src={previewUrl} alt={t('img.animationAlt')} style={{ maxWidth: '100%', maxHeight: 280, objectFit: 'contain', border: '2px solid var(--k)' }} />}
    </div>
  );
};

/* 3. Crop Image */
export const CropImageTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t, intlLocale } = useI18n();
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => f.type.startsWith('image/')) || null);
  const [srcCanvas, setSrcCanvas] = useState<HTMLCanvasElement | null>(null);
  const [crop, setCrop] = useState({ x: 10, y: 10, w: 80, h: 80 }); // percentages
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);

  useEffect(() => {
    if (!file) return;
    decodeImageToCanvas(file).then(setSrcCanvas);
  }, [file]);

  const runCrop = async () => {
    if (!srcCanvas || !file) return;
    const sx = Math.round((crop.x / 100) * srcCanvas.width);
    const sy = Math.round((crop.y / 100) * srcCanvas.height);
    const sw = Math.max(1, Math.round((crop.w / 100) * srcCanvas.width));
    const sh = Math.max(1, Math.round((crop.h / 100) * srcCanvas.height));
    const c = document.createElement('canvas');
    c.width = sw;
    c.height = sh;
    c.getContext('2d')!.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, sw, sh);
    const blob = await canvasToBlob(c, 'image/png');
    setOut({ blob, name: `${baseName(file.name)}-cropped.png` });
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*" label={file ? t('common.selected', { name: file.name }) : t('img.dropCrop')} onFiles={(fs) => setFile(fs[0])} />
      {srcCanvas && (
        <>
          <div className="grid-2">
            <label className="field"><span className="field-label">{t('img.left', { value: crop.x })}</span><input type="range" min={0} max={90} value={crop.x} onChange={(e) => setCrop((p) => ({ ...p, x: Number(e.target.value) }))} /></label>
            <label className="field"><span className="field-label">{t('img.top', { value: crop.y })}</span><input type="range" min={0} max={90} value={crop.y} onChange={(e) => setCrop((p) => ({ ...p, y: Number(e.target.value) }))} /></label>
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
  const [colors, setColors] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => f.type.startsWith('image/')) || null);

  useEffect(() => {
    if (!file) return;
    decodeImageToCanvas(file).then((c) => {
      const small = document.createElement('canvas');
      small.width = 64;
      small.height = 64;
      const ctx = small.getContext('2d')!;
      ctx.drawImage(c, 0, 0, 64, 64);
      const { data } = ctx.getImageData(0, 0, 64, 64);
      const pal = quantize(data, 8);
      setColors(pal.map(([r, g, b]: number[]) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`));
    });
  }, [file]);

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*" label={file ? t('common.selected', { name: file.name }) : t('img.dropPalette')} onFiles={(fs) => setFile(fs[0])} />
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
              <span style={{ width: 28, height: 28, background: hex, border: '2px solid var(--k)' }} />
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
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => f.type.startsWith('image/')) || null);
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);

  const build = async () => {
    if (!file) return;
    const src = await decodeImageToCanvas(file);
    const zip = new JSZip();
    for (const s of [16, 32, 48, 180, 192, 512]) {
      const c = document.createElement('canvas');
      c.width = s;
      c.height = s;
      c.getContext('2d')!.drawImage(src, 0, 0, s, s);
      zip.file(`icon-${s}x${s}.png`, await canvasToBlob(c, 'image/png'));
    }
    zip.file('favicon.ico', await encodeCanvas(src, 'ico'));
    zip.file('site.webmanifest', JSON.stringify({ name: 'App', icons: [{ src: '/icon-192x192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512x512.png', sizes: '512x512', type: 'image/png' }] }, null, 2));
    const blob = await zip.generateAsync({ type: 'blob' });
    setOut({ blob, name: 'favicon-pack.zip' });
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*" label={file ? t('common.selected', { name: file.name }) : t('img.dropLogo')} onFiles={(fs) => setFile(fs[0])} />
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
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => f.type.startsWith('image/')) || null);
  const [cols, setCols] = useState(4);
  const [rows, setRows] = useState(2);
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);
  const [preview, setPreview] = useState('');

  const build = async () => {
    if (!file) return;
    const src = await decodeImageToCanvas(file);
    const sheet = document.createElement('canvas');
    sheet.width = 1800; // 6x4 in at 300 DPI
    sheet.height = 1200;
    const ctx = sheet.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, sheet.width, sheet.height);
    const pad = 24;
    const cellW = (sheet.width - pad * (cols + 1)) / cols;
    const cellH = (sheet.height - pad * (rows + 1)) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.drawImage(src, pad + c * (cellW + pad), pad + r * (cellH + pad), cellW, cellH);
      }
    }
    const blob = await canvasToBlob(sheet, 'image/jpeg', 0.95);
    setOut({ blob, name: 'passport-sheet-4x6.jpg' });
    setPreview(URL.createObjectURL(blob));
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="image/*" label={file ? t('common.selected', { name: file.name }) : t('img.dropPassport')} onFiles={(fs) => setFile(fs[0])} />
      <div className="grid-2">
        <div className="field"><span className="field-label">{t('img.columns')}</span><input className="input" type="number" min={1} max={8} value={cols} onChange={(e) => setCols(Number(e.target.value))} /></div>
        <div className="field"><span className="field-label">{t('img.rows')}</span><input className="input" type="number" min={1} max={6} value={rows} onChange={(e) => setRows(Number(e.target.value))} /></div>
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!file} onClick={build}>{t('img.passportBuild')}</button>
        {out && <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}><Download size={16} /> {t('common.download', { name: out.name })}</button>}
      </div>
      {preview && <img src={preview} alt={t('img.passportAlt')} style={{ maxWidth: '100%', border: '2px solid var(--k)' }} />}
    </div>
  );
};
