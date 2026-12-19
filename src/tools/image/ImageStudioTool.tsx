import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Brush,
  Combine,
  Copy,
  Crop,
  Download,
  Droplets,
  Eraser,
  Eye,
  EyeOff,
  Grid,
  Layers,
  Minus,
  MousePointer,
  PaintBucket,
  PenLine,
  Pipette,
  Plus,
  Redo2,
  Sliders,
  Square,
  SquareDashed,
  Trash2,
  Type,
  Undo2,
  Wand2,
  ZoomIn,
} from 'lucide-react';
import { readPsd } from 'ag-psd';
import { DropZone } from '../../components/DropZone';
import { formatBytes, triggerDownload } from '../../utils/format';
import { decodeImageToCanvas, encodeCanvas, FORMAT_META, type OutputFormat } from '../../utils/imageCodecs';
import type { ToolContextProps } from '../../types/tool';

interface Layer {
  id: string;
  name: string;
  visible: boolean;
  opacity: number;
  blend: GlobalCompositeOperation;
  x: number;
  y: number;
  canvas: HTMLCanvasElement;
}

type StudioTool =
  | 'move'
  | 'marquee'
  | 'crop'
  | 'brush'
  | 'pencil'
  | 'eraser'
  | 'gradient'
  | 'bucket'
  | 'wand'
  | 'eyedropper'
  | 'shape'
  | 'text'
  | 'blur'
  | 'zoom';

type ShapeKind = 'rect' | 'ellipse' | 'line' | 'arrow';
type MenuKey = 'file' | 'edit' | 'image' | 'layer' | 'filter' | 'view' | null;

interface HistorySnap {
  label: string;
  docSize: { w: number; h: number };
  layers: {
    id: string;
    name: string;
    visible: boolean;
    opacity: number;
    blend: GlobalCompositeOperation;
    x: number;
    y: number;
    data: ImageData;
  }[];
  activeId: string;
}

const SWATCHES = [
  '#000000',
  '#ffffff',
  '#293132',
  '#4caf50',
  '#f9dc5c',
  '#e94f37',
  '#2196f3',
  '#a594f9',
  '#f6ae2d',
  '#9d75cb',
  '#083d77',
  '#d62828',
  '#54442b',
  '#eaeaea',
];

const BLEND_MODES: { value: GlobalCompositeOperation; label: string }[] = [
  { value: 'source-over', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'color-dodge', label: 'Color Dodge' },
  { value: 'color-burn', label: 'Color Burn' },
  { value: 'hard-light', label: 'Hard Light' },
  { value: 'soft-light', label: 'Soft Light' },
  { value: 'difference', label: 'Difference' },
  { value: 'exclusion', label: 'Exclusion' },
  { value: 'hue', label: 'Hue' },
  { value: 'saturation', label: 'Saturation' },
  { value: 'color', label: 'Color' },
  { value: 'luminosity', label: 'Luminosity' },
];

function cloneCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  c.getContext('2d')!.drawImage(src, 0, 0);
  return c;
}

function hexToRgba(hex: string): [number, number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255];
}

function floodFillCanvas(
  canvas: HTMLCanvasElement,
  startX: number,
  startY: number,
  fillRgba: [number, number, number, number],
  tolerance: number,
) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const sx = Math.floor(startX);
  const sy = Math.floor(startY);
  if (sx < 0 || sy < 0 || sx >= w || sy >= h) return;

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const idx0 = (sy * w + sx) * 4;
  const sr = d[idx0];
  const sg = d[idx0 + 1];
  const sb = d[idx0 + 2];
  const sa = d[idx0 + 3];

  if (
    Math.abs(sr - fillRgba[0]) < 2 &&
    Math.abs(sg - fillRgba[1]) < 2 &&
    Math.abs(sb - fillRgba[2]) < 2 &&
    Math.abs(sa - fillRgba[3]) < 2
  ) {
    return;
  }

  const tolSq = tolerance * tolerance * 4;
  const visited = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  stack[sp++] = sy * w + sx;
  visited[sy * w + sx] = 1;

  while (sp > 0) {
    const p = stack[--sp];
    const pi = p * 4;
    const dr = d[pi] - sr;
    const dg = d[pi + 1] - sg;
    const db = d[pi + 2] - sb;
    const da = d[pi + 3] - sa;
    if (dr * dr + dg * dg + db * db + da * da <= tolSq) {
      d[pi] = fillRgba[0];
      d[pi + 1] = fillRgba[1];
      d[pi + 2] = fillRgba[2];
      d[pi + 3] = fillRgba[3];

      const px = p % w;
      const py = (p / w) | 0;
      if (px > 0 && !visited[p - 1]) {
        visited[p - 1] = 1;
        stack[sp++] = p - 1;
      }
      if (px + 1 < w && !visited[p + 1]) {
        visited[p + 1] = 1;
        stack[sp++] = p + 1;
      }
      if (py > 0 && !visited[p - w]) {
        visited[p - w] = 1;
        stack[sp++] = p - w;
      }
      if (py + 1 < h && !visited[p + w]) {
        visited[p + w] = 1;
        stack[sp++] = p + w;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

function applyConvolution(canvas: HTMLCanvasElement, kernel: number[], divisor = 1, bias = 0) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  const src = ctx.getImageData(0, 0, w, h);
  const dst = ctx.createImageData(w, h);
  const sd = src.data;
  const dd = dst.data;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let ky = -1; ky <= 1; ky++) {
        const py = Math.min(h - 1, Math.max(0, y + ky));
        for (let kx = -1; kx <= 1; kx++) {
          const px = Math.min(w - 1, Math.max(0, x + kx));
          const wt = kernel[(ky + 1) * 3 + (kx + 1)];
          const si = (py * w + px) * 4;
          r += sd[si] * wt;
          g += sd[si + 1] * wt;
          b += sd[si + 2] * wt;
        }
      }
      const di = (y * w + x) * 4;
      dd[di] = Math.min(255, Math.max(0, r / divisor + bias));
      dd[di + 1] = Math.min(255, Math.max(0, g / divisor + bias));
      dd[di + 2] = Math.min(255, Math.max(0, b / divisor + bias));
      dd[di + 3] = sd[di + 3];
    }
  }
  ctx.putImageData(dst, 0, 0);
}

const LayerThumb: React.FC<{ canvas: HTMLCanvasElement }> = ({ canvas }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const ctx = ref.current.getContext('2d')!;
    ctx.clearRect(0, 0, 32, 32);
    const scale = Math.min(32 / canvas.width, 32 / canvas.height);
    const dw = canvas.width * scale;
    const dh = canvas.height * scale;
    ctx.drawImage(canvas, (32 - dw) / 2, (32 - dh) / 2, dw, dh);
  });
  return (
    <canvas
      ref={ref}
      width={32}
      height={32}
      className="ps-checkerboard"
      style={{ width: 32, height: 32, borderRadius: 3, border: '1px solid #111', flexShrink: 0 }}
    />
  );
};

export const ImageStudioTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const [docName, setDocName] = useState('Untitled.png');
  const [layers, setLayers] = useState<Layer[]>([]);
  const [activeId, setActiveId] = useState<string>('');
  const [docSize, setDocSize] = useState({ w: 1200, h: 800 });
  const [zoom, setZoom] = useState(0.8);
  const [showGrid, setShowGrid] = useState(false);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);

  // Active Tool & Foreground/Background Colors
  const [tool, setTool] = useState<StudioTool>('brush');
  const [fgColor, setFgColor] = useState('#4caf50');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [shapeKind, setShapeKind] = useState<ShapeKind>('rect');
  const [shapeFilled, setShapeFilled] = useState(false);
  const [brushSize, setBrushSize] = useState(14);
  const [brushOpacity, setBrushOpacity] = useState(100);
  const [tolerance, setTolerance] = useState(32);
  const [textStamp, setTextStamp] = useState('JPXO');
  const [textFont, setTextFont] = useState('Lexend');
  const [textSize, setTextSize] = useState(48);

  // Marquee Selection & Crop
  const [selectionRect, setSelectionRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [cropRect, setCropRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [cropAspect, setCropAspect] = useState<string>('free');

  // Adjustments
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturate, setSaturate] = useState(100);
  const [hueRotate, setHueRotate] = useState(0);
  const [blur, setBlur] = useState(0);
  const [grayscale, setGrayscale] = useState(0);
  const [sepia, setSepia] = useState(0);
  const [invert, setInvert] = useState(0);

  // Right Panel Accordion
  const [rightTab, setRightTab] = useState<'layers' | 'adjust' | 'export'>('layers');
  const [exportFmt, setExportFmt] = useState<OutputFormat>('png');
  const [exportQuality, setExportQuality] = useState(90);
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // History
  const [history, setHistory] = useState<HistorySnap[]>([]);
  const [histIdx, setHistIdx] = useState(-1);

  const viewCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const histCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileAddRef = useRef<HTMLInputElement>(null);

  const dragRef = useRef<{
    active: boolean;
    sx: number;
    sy: number;
    lx: number;
    ly: number;
    origLayerX: number;
    origLayerY: number;
  }>({ active: false, sx: 0, sy: 0, lx: 0, ly: 0, origLayerX: 0, origLayerY: 0 });

  const makeLayer = (name: string, w: number, h: number, src?: HTMLCanvasElement, fillBg?: string): Layer => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    if (fillBg) {
      ctx.fillStyle = fillBg;
      ctx.fillRect(0, 0, w, h);
    }
    if (src) ctx.drawImage(src, 0, 0, w, h);
    return {
      id: Math.random().toString(36).slice(2, 9),
      name,
      visible: true,
      opacity: 1,
      blend: 'source-over',
      x: 0,
      y: 0,
      canvas: c,
    };
  };

  const pushHistory = useCallback(
    (label: string, nextLayers: Layer[], nextDocSize: { w: number; h: number }, nextActiveId: string) => {
      const snap: HistorySnap = {
        label,
        docSize: { ...nextDocSize },
        activeId: nextActiveId,
        layers: nextLayers.map((l) => ({
          id: l.id,
          name: l.name,
          visible: l.visible,
          opacity: l.opacity,
          blend: l.blend,
          x: l.x,
          y: l.y,
          data: l.canvas.getContext('2d')!.getImageData(0, 0, l.canvas.width, l.canvas.height),
        })),
      };
      setHistory((prev) => {
        const sliced = prev.slice(0, histIdx + 1);
        const next = [...sliced, snap].slice(-25);
        setHistIdx(next.length - 1);
        return next;
      });
    },
    [histIdx],
  );

  const restoreHistory = (idx: number) => {
    const snap = history[idx];
    if (!snap) return;
    const restored: Layer[] = snap.layers.map((sl) => {
      const c = document.createElement('canvas');
      c.width = sl.data.width;
      c.height = sl.data.height;
      c.getContext('2d')!.putImageData(sl.data, 0, 0);
      return {
        id: sl.id,
        name: sl.name,
        visible: sl.visible,
        opacity: sl.opacity,
        blend: sl.blend,
        x: sl.x,
        y: sl.y,
        canvas: c,
      };
    });
    setDocSize(snap.docSize);
    setLayers(restored);
    setActiveId(snap.activeId);
    setHistIdx(idx);
  };

  const createBlankDoc = (w: number, h: number, bg?: string) => {
    const base = makeLayer('Background', w, h, undefined, bg);
    const next = [base];
    setDocName('Untitled.png');
    setDocSize({ w, h });
    setLayers(next);
    setActiveId(base.id);
    setCropRect(null);
    setSelectionRect(null);
    setZoom(Math.min(1, Math.max(0.25, Math.min(740 / w, 520 / h))));
    setHistory([]);
    setHistIdx(-1);
    setTimeout(() => pushHistory('New Document', next, { w, h }, base.id), 0);
  };

  const loadFiles = async (files: File[]) => {
    setBusy(true);
    try {
      let currentLayers = [...layers];
      let currentSize = { ...docSize };
      let lastId = activeId;

      for (const f of files) {
        if (f.name.toLowerCase().endsWith('.psd') || f.type.toLowerCase().includes('photoshop')) {
          const buf = await f.arrayBuffer();
          const psd = readPsd(buf);
          const w = psd.width || 1200;
          const h = psd.height || 800;
          if (currentLayers.length === 0) {
            setDocName(f.name);
            currentSize = { w, h };
            setDocSize(currentSize);
            setZoom(Math.min(1, Math.max(0.2, Math.min(740 / w, 520 / h))));
          }
          const flatChildren = (nodes: typeof psd.children): NonNullable<typeof psd.children> => {
            const acc: NonNullable<typeof psd.children> = [];
            for (const ch of nodes || []) {
              if (ch.children && ch.children.length) acc.push(...flatChildren(ch.children));
              else if (ch.canvas) acc.push(ch);
            }
            return acc;
          };
          const psdLayers = flatChildren(psd.children);
          if (psdLayers.length > 0) {
            for (const pl of psdLayers) {
              if (!pl.canvas) continue;
              const layer = makeLayer(pl.name || 'PSD Layer', pl.canvas.width, pl.canvas.height, pl.canvas as HTMLCanvasElement);
              layer.x = pl.left || 0;
              layer.y = pl.top || 0;
              layer.visible = !pl.hidden;
              layer.opacity = typeof pl.opacity === 'number' ? pl.opacity : 1;
              currentLayers = [...currentLayers, layer];
              lastId = layer.id;
            }
          } else if (psd.canvas) {
            const layer = makeLayer(f.name.replace(/\.[^.]+$/, ''), w, h, psd.canvas as HTMLCanvasElement);
            currentLayers = [...currentLayers, layer];
            lastId = layer.id;
          }
          continue;
        }

        const c = await decodeImageToCanvas(f);
        if (currentLayers.length === 0) {
          setDocName(f.name);
          currentSize = { w: c.width, h: c.height };
          setDocSize(currentSize);
          setZoom(Math.min(1, Math.max(0.2, Math.min(740 / c.width, 520 / c.height))));
        }
        const layer = makeLayer(f.name.replace(/\.[^.]+$/, ''), c.width, c.height, c);
        currentLayers = [...currentLayers, layer];
        lastId = layer.id;
      }
      setLayers(currentLayers);
      setActiveId(lastId);
      pushHistory(`Open ${files[0].name}`, currentLayers, currentSize, lastId);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const imgs = attachedFiles.filter(
      (f) => f.type.startsWith('image/') || /\.(png|jpe?g|webp|avif|bmp|gif|tiff?|psd|tga|qoi|heic)$/i.test(f.name),
    );
    if (imgs.length && layers.length === 0) {
      loadFiles(imgs);
    }
  }, [attachedFiles]);

  const drawHistogram = useCallback((comp: HTMLCanvasElement) => {
    const hc = histCanvasRef.current;
    if (!hc) return;
    const hctx = hc.getContext('2d')!;
    const bins = new Uint32Array(64);
    const small = document.createElement('canvas');
    small.width = 128;
    small.height = 128;
    small.getContext('2d')!.drawImage(comp, 0, 0, 128, 128);
    const data = small.getContext('2d')!.getImageData(0, 0, 128, 128).data;
    let maxBin = 1;
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 10) continue;
      const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
      const b = Math.min(63, lum >> 2);
      bins[b]++;
      if (bins[b] > maxBin) maxBin = bins[b];
    }
    hctx.clearRect(0, 0, hc.width, hc.height);
    hctx.fillStyle = '#181818';
    hctx.fillRect(0, 0, hc.width, hc.height);
    hctx.fillStyle = '#9aa0a6';
    const bw = hc.width / 64;
    for (let i = 0; i < 64; i++) {
      const bh = (bins[i] / maxBin) * (hc.height - 4);
      hctx.fillRect(i * bw, hc.height - bh, Math.max(1, bw - 0.5), bh);
    }
  }, []);

  const composite = useCallback(
    (target?: HTMLCanvasElement): HTMLCanvasElement => {
      const c = target || document.createElement('canvas');
      c.width = docSize.w;
      c.height = docSize.h;
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) hue-rotate(${hueRotate}deg) blur(${blur}px) grayscale(${grayscale}%) sepia(${sepia}%) invert(${invert}%)`;
      for (const l of layers) {
        if (!l.visible) continue;
        ctx.globalAlpha = l.opacity;
        ctx.globalCompositeOperation = l.blend;
        ctx.drawImage(l.canvas, l.x, l.y);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = 'none';
      return c;
    },
    [layers, docSize, brightness, contrast, saturate, hueRotate, blur, grayscale, sepia, invert],
  );

  useEffect(() => {
    if (viewCanvasRef.current && layers.length > 0) {
      const comp = composite(viewCanvasRef.current);
      drawHistogram(comp);
    }
  }, [composite, layers.length, drawHistogram]);

  const drawOverlay = useCallback(
    (previewShape?: { sx: number; sy: number; ex: number; ey: number }) => {
      const ov = overlayCanvasRef.current;
      if (!ov) return;
      ov.width = docSize.w;
      ov.height = docSize.h;
      const ctx = ov.getContext('2d')!;
      ctx.clearRect(0, 0, ov.width, ov.height);

      if (showGrid) {
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        for (let x = 50; x < ov.width; x += 50) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, ov.height);
          ctx.stroke();
        }
        for (let y = 50; y < ov.height; y += 50) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(ov.width, y);
          ctx.stroke();
        }
      }

      if (selectionRect && selectionRect.w > 2 && selectionRect.h > 2) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(selectionRect.x, selectionRect.y, selectionRect.w, selectionRect.h);
        ctx.setLineDash([]);
      }

      if (cropRect && cropRect.w > 2 && cropRect.h > 2) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(0, 0, ov.width, ov.height);
        ctx.clearRect(cropRect.x, cropRect.y, cropRect.w, cropRect.h);
        ctx.strokeStyle = '#f9dc5c';
        ctx.lineWidth = 2;
        ctx.strokeRect(cropRect.x, cropRect.y, cropRect.w, cropRect.h);
      }

      if (previewShape && (tool === 'shape' || tool === 'gradient')) {
        const { sx, sy, ex, ey } = previewShape;
        ctx.strokeStyle = fgColor;
        ctx.fillStyle = fgColor;
        ctx.lineWidth = Math.max(1, brushSize);
        if (tool === 'gradient') {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        } else if (shapeKind === 'rect') {
          if (shapeFilled) ctx.fillRect(sx, sy, ex - sx, ey - sy);
          else ctx.strokeRect(sx, sy, ex - sx, ey - sy);
        } else if (shapeKind === 'ellipse') {
          ctx.beginPath();
          ctx.ellipse((sx + ex) / 2, (sy + ey) / 2, Math.abs(ex - sx) / 2, Math.abs(ey - sy) / 2, 0, 0, Math.PI * 2);
          if (shapeFilled) ctx.fill();
          else ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      }
    },
    [docSize, showGrid, selectionRect, cropRect, tool, fgColor, brushSize, shapeKind, shapeFilled],
  );

  useEffect(() => {
    drawOverlay();
  }, [drawOverlay]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement as HTMLElement)?.tagName || '')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          if (histIdx < history.length - 1) restoreHistory(histIdx + 1);
        } else if (histIdx > 0) restoreHistory(histIdx - 1);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        if (histIdx < history.length - 1) restoreHistory(histIdx + 1);
        return;
      }
      const k = e.key.toLowerCase();
      if (k === 'x') {
        setFgColor(bgColor);
        setBgColor(fgColor);
        return;
      }
      if (k === 'd') {
        setFgColor('#000000');
        setBgColor('#ffffff');
        return;
      }
      const map: Record<string, StudioTool> = {
        v: 'move',
        m: 'marquee',
        c: 'crop',
        b: 'brush',
        n: 'pencil',
        e: 'eraser',
        g: 'gradient',
        k: 'bucket',
        w: 'wand',
        i: 'eyedropper',
        u: 'shape',
        t: 'text',
        r: 'blur',
        z: 'zoom',
      };
      if (map[k]) setTool(map[k]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [histIdx, history, fgColor, bgColor]);

  const activeLayer = useMemo(
    () => layers.find((l) => l.id === activeId) || layers[layers.length - 1],
    [layers, activeId],
  );

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * docSize.w,
      y: ((e.clientY - r.top) / r.height) * docSize.h,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setOpenMenu(null);
    if (!activeLayer) return;
    if (tool === 'zoom') {
      setZoom((z) => (e.altKey ? Math.max(0.15, +(z - 0.2).toFixed(2)) : Math.min(4, +(z + 0.2).toFixed(2))));
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getPos(e);
    const lx = x - activeLayer.x;
    const ly = y - activeLayer.y;
    const ctx = activeLayer.canvas.getContext('2d')!;

    if (tool === 'eyedropper') {
      const comp = composite();
      const px = comp.getContext('2d')!.getImageData(Math.floor(x), Math.floor(y), 1, 1).data;
      const hex = `#${[px[0], px[1], px[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
      setFgColor(hex);
      setTool('brush');
      return;
    }

    if (tool === 'bucket') {
      floodFillCanvas(activeLayer.canvas, lx, ly, hexToRgba(fgColor), tolerance);
      const comp = composite(viewCanvasRef.current!);
      drawHistogram(comp);
      pushHistory('Paint Bucket', layers, docSize, activeLayer.id);
      return;
    }

    if (tool === 'wand') {
      floodFillCanvas(activeLayer.canvas, lx, ly, [0, 0, 0, 0], tolerance);
      const comp = composite(viewCanvasRef.current!);
      drawHistogram(comp);
      pushHistory('Magic Wand', layers, docSize, activeLayer.id);
      return;
    }

    if (tool === 'text') {
      ctx.save();
      ctx.fillStyle = fgColor;
      ctx.globalAlpha = brushOpacity / 100;
      ctx.font = `700 ${textSize}px "${textFont}", sans-serif`;
      ctx.fillText(textStamp, lx, ly);
      ctx.restore();
      const comp = composite(viewCanvasRef.current!);
      drawHistogram(comp);
      pushHistory('Type Tool', layers, docSize, activeLayer.id);
      return;
    }

    dragRef.current = {
      active: true,
      sx: x,
      sy: y,
      lx: x,
      ly: y,
      origLayerX: activeLayer.x,
      origLayerY: activeLayer.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = getPos(e);
    setCursorPos({ x: Math.round(x), y: Math.round(y) });
    if (!dragRef.current.active || !activeLayer) return;

    const dx = x - dragRef.current.sx;
    const dy = y - dragRef.current.sy;

    if (tool === 'move') {
      const nx = Math.round(dragRef.current.origLayerX + dx);
      const ny = Math.round(dragRef.current.origLayerY + dy);
      setLayers((prev) => prev.map((l) => (l.id === activeLayer.id ? { ...l, x: nx, y: ny } : l)));
      return;
    }

    if (tool === 'marquee') {
      setSelectionRect({ x: Math.min(dragRef.current.sx, x), y: Math.min(dragRef.current.sy, y), w: Math.abs(dx), h: Math.abs(dy) });
      return;
    }

    if (tool === 'crop') {
      let rw = Math.abs(dx);
      let rh = Math.abs(dy);
      if (cropAspect !== 'free') {
        const [aw, ah] = cropAspect.split(':').map(Number);
        rh = rw * (ah / aw);
      }
      const rx = Math.max(0, Math.min(dragRef.current.sx, x));
      const ry = Math.max(0, Math.min(dragRef.current.sy, y));
      setCropRect({ x: rx, y: ry, w: Math.min(docSize.w - rx, rw), h: Math.min(docSize.h - ry, rh) });
      return;
    }

    if (tool === 'shape' || tool === 'gradient') {
      drawOverlay({ sx: dragRef.current.sx, sy: dragRef.current.sy, ex: x, ey: y });
      return;
    }

    if (tool === 'brush' || tool === 'pencil' || tool === 'eraser' || tool === 'blur') {
      const ctx = activeLayer.canvas.getContext('2d')!;
      ctx.save();
      if (selectionRect && selectionRect.w > 2 && selectionRect.h > 2) {
        ctx.beginPath();
        ctx.rect(selectionRect.x - activeLayer.x, selectionRect.y - activeLayer.y, selectionRect.w, selectionRect.h);
        ctx.clip();
      }
      if (tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else if (tool === 'blur') {
        ctx.filter = 'blur(4px)';
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      } else {
        ctx.globalAlpha = brushOpacity / 100;
        ctx.strokeStyle = fgColor;
      }
      ctx.lineWidth = tool === 'pencil' ? Math.max(1, Math.min(8, brushSize)) : brushSize;
      ctx.lineCap = tool === 'pencil' ? 'butt' : 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(dragRef.current.lx - activeLayer.x, dragRef.current.ly - activeLayer.y);
      ctx.lineTo(x - activeLayer.x, y - activeLayer.y);
      ctx.stroke();
      ctx.restore();
      dragRef.current.lx = x;
      dragRef.current.ly = y;
      composite(viewCanvasRef.current!);
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active || !activeLayer) return;
    const { x, y } = getPos(e);
    dragRef.current.active = false;

    if (tool === 'move') {
      pushHistory('Move Layer', layers, docSize, activeLayer.id);
      return;
    }
    if (tool === 'marquee' || tool === 'crop') return;

    if (tool === 'gradient') {
      const ctx = activeLayer.canvas.getContext('2d')!;
      const grad = ctx.createLinearGradient(
        dragRef.current.sx - activeLayer.x,
        dragRef.current.sy - activeLayer.y,
        x - activeLayer.x,
        y - activeLayer.y,
      );
      grad.addColorStop(0, fgColor);
      grad.addColorStop(1, bgColor);
      ctx.save();
      ctx.globalAlpha = brushOpacity / 100;
      ctx.fillStyle = grad;
      if (selectionRect && selectionRect.w > 2 && selectionRect.h > 2) {
        ctx.fillRect(selectionRect.x - activeLayer.x, selectionRect.y - activeLayer.y, selectionRect.w, selectionRect.h);
      } else {
        ctx.fillRect(0, 0, activeLayer.canvas.width, activeLayer.canvas.height);
      }
      ctx.restore();
      drawOverlay();
      const comp = composite(viewCanvasRef.current!);
      drawHistogram(comp);
      pushHistory('Gradient Fill', layers, docSize, activeLayer.id);
      return;
    }

    if (tool === 'shape') {
      const ctx = activeLayer.canvas.getContext('2d')!;
      const sx = dragRef.current.sx - activeLayer.x;
      const sy = dragRef.current.sy - activeLayer.y;
      const ex = x - activeLayer.x;
      const ey = y - activeLayer.y;
      ctx.save();
      ctx.strokeStyle = fgColor;
      ctx.fillStyle = fgColor;
      ctx.lineWidth = Math.max(1, brushSize);
      ctx.globalAlpha = brushOpacity / 100;
      if (shapeKind === 'rect') {
        if (shapeFilled) ctx.fillRect(sx, sy, ex - sx, ey - sy);
        else ctx.strokeRect(sx, sy, ex - sx, ey - sy);
      } else if (shapeKind === 'ellipse') {
        ctx.beginPath();
        ctx.ellipse((sx + ex) / 2, (sy + ey) / 2, Math.abs(ex - sx) / 2, Math.abs(ey - sy) / 2, 0, 0, Math.PI * 2);
        if (shapeFilled) ctx.fill();
        else ctx.stroke();
      } else if (shapeKind === 'line') {
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      } else if (shapeKind === 'arrow') {
        const angle = Math.atan2(ey - sy, ex - sx);
        const hl = Math.max(12, brushSize * 3);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - hl * Math.cos(angle - Math.PI / 6), ey - hl * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(ex - hl * Math.cos(angle + Math.PI / 6), ey - hl * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      drawOverlay();
      const comp = composite(viewCanvasRef.current!);
      drawHistogram(comp);
      pushHistory(`Shape (${shapeKind})`, layers, docSize, activeLayer.id);
      return;
    }

    const comp = composite(viewCanvasRef.current!);
    drawHistogram(comp);
    pushHistory(tool === 'eraser' ? 'Eraser' : 'Brush', layers, docSize, activeLayer.id);
  };

  const applyCrop = () => {
    if (!cropRect || cropRect.w < 4 || cropRect.h < 4) return;
    const nw = Math.round(cropRect.w);
    const nh = Math.round(cropRect.h);
    const ox = Math.round(cropRect.x);
    const oy = Math.round(cropRect.y);
    const nextLayers = layers.map((l) => {
      const c = document.createElement('canvas');
      c.width = nw;
      c.height = nh;
      c.getContext('2d')!.drawImage(l.canvas, l.x - ox, l.y - oy);
      return { ...l, x: 0, y: 0, canvas: c };
    });
    setDocSize({ w: nw, h: nh });
    setLayers(nextLayers);
    setCropRect(null);
    pushHistory(`Crop ${nw}×${nh}`, nextLayers, { w: nw, h: nh }, activeId);
  };

  const rotateAll = (dir: 1 | -1) => {
    const nw = docSize.h;
    const nh = docSize.w;
    const nextLayers = layers.map((l) => {
      const c = document.createElement('canvas');
      c.width = nw;
      c.height = nh;
      const ctx = c.getContext('2d')!;
      ctx.translate(nw / 2, nh / 2);
      ctx.rotate((dir * Math.PI) / 2);
      ctx.drawImage(l.canvas, -docSize.w / 2 + l.x, -docSize.h / 2 + l.y);
      return { ...l, x: 0, y: 0, canvas: c };
    });
    setDocSize({ w: nw, h: nh });
    setLayers(nextLayers);
    pushHistory(dir === 1 ? 'Rotate 90° CW' : 'Rotate 90° CCW', nextLayers, { w: nw, h: nh }, activeId);
  };

  const flipAll = (axis: 'h' | 'v') => {
    const nextLayers = layers.map((l) => {
      const c = document.createElement('canvas');
      c.width = docSize.w;
      c.height = docSize.h;
      const ctx = c.getContext('2d')!;
      ctx.translate(axis === 'h' ? docSize.w : 0, axis === 'v' ? docSize.h : 0);
      ctx.scale(axis === 'h' ? -1 : 1, axis === 'v' ? -1 : 1);
      ctx.drawImage(l.canvas, l.x, l.y);
      return { ...l, x: 0, y: 0, canvas: c };
    });
    setLayers(nextLayers);
    pushHistory(axis === 'h' ? 'Flip H' : 'Flip V', nextLayers, docSize, activeId);
  };

  const applyFilter = (kind: 'sharpen' | 'emboss' | 'edge' | 'vignette') => {
    if (!activeLayer) return;
    if (kind === 'sharpen') applyConvolution(activeLayer.canvas, [0, -1, 0, -1, 5, -1, 0, -1, 0], 1, 0);
    else if (kind === 'emboss') applyConvolution(activeLayer.canvas, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 1, 0);
    else if (kind === 'edge') applyConvolution(activeLayer.canvas, [-1, -1, -1, -1, 8, -1, -1, -1, -1], 1, 0);
    else if (kind === 'vignette') {
      const ctx = activeLayer.canvas.getContext('2d')!;
      const w = activeLayer.canvas.width;
      const h = activeLayer.canvas.height;
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.25, w / 2, h / 2, Math.max(w, h) * 0.72);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.65)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
    const comp = composite(viewCanvasRef.current!);
    drawHistogram(comp);
    pushHistory(`Filter: ${kind}`, layers, docSize, activeLayer.id);
  };

  const flattenAll = () => {
    const comp = composite();
    const flat = makeLayer('Background', docSize.w, docSize.h, comp);
    setBrightness(100);
    setContrast(100);
    setSaturate(100);
    setHueRotate(0);
    setBlur(0);
    setGrayscale(0);
    setSepia(0);
    setInvert(0);
    setLayers([flat]);
    setActiveId(flat.id);
    pushHistory('Flatten Image', [flat], docSize, flat.id);
  };

  const mergeDown = () => {
    const idx = layers.findIndex((l) => l.id === activeId);
    if (idx <= 0) return;
    const top = layers[idx];
    const bot = layers[idx - 1];
    const c = cloneCanvas(bot.canvas);
    const ctx = c.getContext('2d')!;
    ctx.globalAlpha = top.opacity;
    ctx.globalCompositeOperation = top.blend;
    ctx.drawImage(top.canvas, top.x - bot.x, top.y - bot.y);
    const next = layers.filter((l) => l.id !== top.id).map((l) => (l.id === bot.id ? { ...l, canvas: c } : l));
    setLayers(next);
    setActiveId(bot.id);
    pushHistory('Merge Down', next, docSize, bot.id);
  };

  const moveLayerOrder = (id: string, delta: 1 | -1) => {
    const idx = layers.findIndex((l) => l.id === id);
    const target = idx + delta;
    if (idx < 0 || target < 0 || target >= layers.length) return;
    const next = [...layers];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setLayers(next);
    pushHistory('Reorder Layer', next, docSize, activeId);
  };

  const handleExport = async () => {
    if (!layers.length) return;
    setBusy(true);
    try {
      const comp = composite();
      const blob = await encodeCanvas(comp, exportFmt, exportQuality, bgColor);
      const name = `${docName.replace(/\.[^.]+$/, '')}.${FORMAT_META[exportFmt].ext}`;
      setOut({ blob, name });
      triggerDownload(blob, name);
    } finally {
      setBusy(false);
    }
  };

  if (layers.length === 0) {
    return (
      <div className="ps-shell">
        <div
          className="ps-canvas-well"
          style={{ flex: 1, flexDirection: 'column', gap: 16 }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.length) loadFiles(Array.from(e.dataTransfer.files));
          }}
        >
          <div style={{ width: 'min(540px, 100%)', background: '#252526', border: '1px solid #444', borderRadius: 12, padding: 20, display: 'flex', flexDirection: 'column', gap: 14, color: '#e4e4e4' }}>
            <DropZone
              accept="image/*,.psd,.tiff,.tif,.tga,.qoi,.heic,.heif"
              multiple
              onFiles={loadFiles}
              label="Drop an image or PSD file to open in Image Studio"
              hint="Supports PNG, JPEG, WebP, AVIF, PSD, TIFF, HEIC, GIF, BMP, TGA, and QOI."
            />
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Or create a blank canvas</span>
              <div className="row" style={{ gap: 6 }}>
                <button type="button" className="ps-btn primary" onClick={() => createBlankDoc(1080, 1080, '#ffffff')}>
                  1080×1080
                </button>
                <button type="button" className="ps-btn" onClick={() => createBlankDoc(1920, 1080, '#ffffff')}>
                  1920×1080
                </button>
                <button type="button" className="ps-btn" onClick={() => createBlankDoc(1200, 800)}>
                  1200×800
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const toolsMeta: { id: StudioTool; label: string; key: string; icon: React.ReactNode }[] = [
    { id: 'move', label: 'Move', key: 'V', icon: <MousePointer size={15} /> },
    { id: 'marquee', label: 'Marquee Select', key: 'M', icon: <SquareDashed size={15} /> },
    { id: 'crop', label: 'Crop', key: 'C', icon: <Crop size={15} /> },
    { id: 'brush', label: 'Brush', key: 'B', icon: <Brush size={15} /> },
    { id: 'pencil', label: 'Pencil', key: 'N', icon: <PenLine size={15} /> },
    { id: 'eraser', label: 'Eraser', key: 'E', icon: <Eraser size={15} /> },
    { id: 'gradient', label: 'Gradient', key: 'G', icon: <Sliders size={15} /> },
    { id: 'bucket', label: 'Paint Bucket', key: 'K', icon: <PaintBucket size={15} /> },
    { id: 'wand', label: 'Magic Wand', key: 'W', icon: <Wand2 size={15} /> },
    { id: 'eyedropper', label: 'Eyedropper', key: 'I', icon: <Pipette size={15} /> },
    { id: 'shape', label: 'Shapes', key: 'U', icon: <Square size={15} /> },
    { id: 'text', label: 'Text', key: 'T', icon: <Type size={15} /> },
    { id: 'blur', label: 'Blur Brush', key: 'R', icon: <Droplets size={15} /> },
    { id: 'zoom', label: 'Zoom', key: 'Z', icon: <ZoomIn size={15} /> },
  ];

  return (
    <div className="ps-shell" onClick={() => openMenu && setOpenMenu(null)}>
      <input
        ref={fileAddRef}
        type="file"
        accept="image/*,.psd,.tiff,.tif,.tga,.qoi,.heic"
        multiple
        className="hide"
        onChange={(e) => {
          if (e.target.files?.length) loadFiles(Array.from(e.target.files));
          e.target.value = '';
        }}
      />

      {/* Photoshop Menu Bar */}
      <div className="ps-menubar" onClick={(e) => e.stopPropagation()}>
        <div className="ps-menu-group">
          <button type="button" className={`ps-menu-btn ${openMenu === 'file' ? 'open' : ''}`} onClick={() => setOpenMenu(openMenu === 'file' ? null : 'file')}>
            File
          </button>
          {openMenu === 'file' && (
            <div className="ps-dropdown">
              <button type="button" className="ps-drop-item" onClick={() => { createBlankDoc(1200, 800, '#ffffff'); setOpenMenu(null); }}>New 1200×800</button>
              <button type="button" className="ps-drop-item" onClick={() => { fileAddRef.current?.click(); setOpenMenu(null); }}>Open / Import Layer...</button>
              <button type="button" className="ps-drop-item" onClick={() => { handleExport(); setOpenMenu(null); }}>Quick Export .{FORMAT_META[exportFmt].ext}</button>
            </div>
          )}

          <button type="button" className={`ps-menu-btn ${openMenu === 'edit' ? 'open' : ''}`} onClick={() => setOpenMenu(openMenu === 'edit' ? null : 'edit')}>
            Edit
          </button>
          {openMenu === 'edit' && (
            <div className="ps-dropdown">
              <button type="button" className="ps-drop-item" disabled={histIdx <= 0} onClick={() => { restoreHistory(histIdx - 1); setOpenMenu(null); }}>Undo <span>Ctrl+Z</span></button>
              <button type="button" className="ps-drop-item" disabled={histIdx >= history.length - 1} onClick={() => { restoreHistory(histIdx + 1); setOpenMenu(null); }}>Redo <span>Ctrl+Y</span></button>
              <button type="button" className="ps-drop-item" onClick={() => { setSelectionRect(null); setOpenMenu(null); }}>Deselect Marquee</button>
            </div>
          )}

          <button type="button" className={`ps-menu-btn ${openMenu === 'image' ? 'open' : ''}`} onClick={() => setOpenMenu(openMenu === 'image' ? null : 'image')}>
            Image
          </button>
          {openMenu === 'image' && (
            <div className="ps-dropdown">
              <button type="button" className="ps-drop-item" onClick={() => { rotateAll(1); setOpenMenu(null); }}>Rotate 90° CW</button>
              <button type="button" className="ps-drop-item" onClick={() => { rotateAll(-1); setOpenMenu(null); }}>Rotate 90° CCW</button>
              <button type="button" className="ps-drop-item" onClick={() => { flipAll('h'); setOpenMenu(null); }}>Flip Horizontal</button>
              <button type="button" className="ps-drop-item" onClick={() => { flipAll('v'); setOpenMenu(null); }}>Flip Vertical</button>
            </div>
          )}

          <button type="button" className={`ps-menu-btn ${openMenu === 'layer' ? 'open' : ''}`} onClick={() => setOpenMenu(openMenu === 'layer' ? null : 'layer')}>
            Layer
          </button>
          {openMenu === 'layer' && (
            <div className="ps-dropdown">
              <button type="button" className="ps-drop-item" onClick={() => {
                const nl = makeLayer(`Layer ${layers.length + 1}`, docSize.w, docSize.h);
                const next = [...layers, nl];
                setLayers(next);
                setActiveId(nl.id);
                pushHistory('New Layer', next, docSize, nl.id);
                setOpenMenu(null);
              }}>New Layer</button>
              <button type="button" className="ps-drop-item" disabled={layers.findIndex((l) => l.id === activeId) <= 0} onClick={() => { mergeDown(); setOpenMenu(null); }}>Merge Down</button>
              <button type="button" className="ps-drop-item" onClick={() => { flattenAll(); setOpenMenu(null); }}>Flatten Image</button>
            </div>
          )}

          <button type="button" className={`ps-menu-btn ${openMenu === 'filter' ? 'open' : ''}`} onClick={() => setOpenMenu(openMenu === 'filter' ? null : 'filter')}>
            Filter
          </button>
          {openMenu === 'filter' && (
            <div className="ps-dropdown">
              <button type="button" className="ps-drop-item" onClick={() => { applyFilter('sharpen'); setOpenMenu(null); }}>Sharpen</button>
              <button type="button" className="ps-drop-item" onClick={() => { applyFilter('emboss'); setOpenMenu(null); }}>Emboss</button>
              <button type="button" className="ps-drop-item" onClick={() => { applyFilter('edge'); setOpenMenu(null); }}>Find Edges</button>
              <button type="button" className="ps-drop-item" onClick={() => { applyFilter('vignette'); setOpenMenu(null); }}>Vignette</button>
            </div>
          )}

          <button type="button" className={`ps-menu-btn ${openMenu === 'view' ? 'open' : ''}`} onClick={() => setOpenMenu(openMenu === 'view' ? null : 'view')}>
            View
          </button>
          {openMenu === 'view' && (
            <div className="ps-dropdown">
              <button type="button" className="ps-drop-item" onClick={() => { setZoom(1); setOpenMenu(null); }}>100% Actual Pixels</button>
              <button type="button" className="ps-drop-item" onClick={() => { setShowGrid((g) => !g); setOpenMenu(null); }}>{showGrid ? 'Hide Grid' : 'Show Pixel Grid'}</button>
            </div>
          )}
        </div>

        <div className="ps-menu-group" style={{ gap: 6 }}>
          <button type="button" className="ps-btn" disabled={histIdx <= 0} onClick={() => restoreHistory(histIdx - 1)} title="Undo">
            <Undo2 size={12} />
          </button>
          <button type="button" className="ps-btn" disabled={histIdx >= history.length - 1} onClick={() => restoreHistory(histIdx + 1)} title="Redo">
            <Redo2 size={12} />
          </button>
          <button type="button" className="ps-btn primary" onClick={handleExport} disabled={busy}>
            <Download size={12} /> {busy ? 'Exporting...' : `Export ${FORMAT_META[exportFmt].label}`}
          </button>
        </div>
      </div>

      {/* Contextual Options Bar */}
      <div className="ps-optionsbar">
        <span style={{ fontWeight: 700, color: '#fff' }}>{toolsMeta.find((t) => t.id === tool)?.label}:</span>

        {(tool === 'brush' || tool === 'pencil' || tool === 'eraser' || tool === 'shape' || tool === 'blur') && (
          <>
            <label className="row" style={{ gap: 5 }}>
              Size
              <input type="range" min={1} max={120} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} style={{ width: 85 }} />
              <span style={{ fontFamily: 'var(--mono)' }}>{brushSize}px</span>
            </label>
            <label className="row" style={{ gap: 5 }}>
              Opacity
              <input type="range" min={5} max={100} value={brushOpacity} onChange={(e) => setBrushOpacity(Number(e.target.value))} style={{ width: 75 }} />
              <span style={{ fontFamily: 'var(--mono)' }}>{brushOpacity}%</span>
            </label>
          </>
        )}

        {(tool === 'bucket' || tool === 'wand') && (
          <label className="row" style={{ gap: 5 }}>
            Tolerance
            <input type="range" min={2} max={120} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} style={{ width: 90 }} />
            <span style={{ fontFamily: 'var(--mono)' }}>{tolerance}</span>
          </label>
        )}

        {tool === 'shape' && (
          <>
            <select className="ps-select" value={shapeKind} onChange={(e) => setShapeKind(e.target.value as ShapeKind)}>
              <option value="rect">Rectangle</option>
              <option value="ellipse">Ellipse</option>
              <option value="line">Line</option>
              <option value="arrow">Arrow</option>
            </select>
            <label className="row" style={{ gap: 4 }}>
              <input type="checkbox" checked={shapeFilled} onChange={(e) => setShapeFilled(e.target.checked)} /> Fill
            </label>
          </>
        )}

        {tool === 'text' && (
          <>
            <input className="ps-input" style={{ width: 130 }} value={textStamp} onChange={(e) => setTextStamp(e.target.value)} />
            <select className="ps-select" value={textFont} onChange={(e) => setTextFont(e.target.value)}>
              <option value="Lexend">Lexend</option>
              <option value="JetBrains Mono">JetBrains Mono</option>
              <option value="Georgia">Georgia</option>
              <option value="Impact">Impact</option>
            </select>
            <input type="number" className="ps-input" style={{ width: 58 }} value={textSize} min={8} max={240} onChange={(e) => setTextSize(Number(e.target.value))} />
          </>
        )}

        {tool === 'crop' && (
          <>
            <select className="ps-select" value={cropAspect} onChange={(e) => setCropAspect(e.target.value)}>
              <option value="free">Unconstrained</option>
              <option value="1:1">1:1 Square</option>
              <option value="4:3">4:3</option>
              <option value="16:9">16:9</option>
            </select>
            {cropRect && cropRect.w > 4 && (
              <>
                <button type="button" className="ps-btn primary" onClick={applyCrop}>
                  Apply Crop ({Math.round(cropRect.w)}×{Math.round(cropRect.h)})
                </button>
                <button type="button" className="ps-btn" onClick={() => setCropRect(null)}>Cancel</button>
              </>
            )}
          </>
        )}

        {selectionRect && selectionRect.w > 2 && (
          <button type="button" className="ps-btn" onClick={() => setSelectionRect(null)}>
            Clear Selection ({Math.round(selectionRect.w)}×{Math.round(selectionRect.h)})
          </button>
        )}

        <div style={{ marginLeft: 'auto' }} className="row">
          <button type="button" className="ps-btn" onClick={() => setShowGrid((g) => !g)} title="Toggle Grid">
            <Grid size={12} />
          </button>
          <button type="button" className="ps-btn" onClick={() => setZoom((z) => Math.max(0.15, +(z - 0.15).toFixed(2)))}>
            <Minus size={12} />
          </button>
          <span style={{ fontFamily: 'var(--mono)', minWidth: 42, textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
          <button type="button" className="ps-btn" onClick={() => setZoom((z) => Math.min(4, +(z + 0.15).toFixed(2)))}>
            <Plus size={12} />
          </button>
        </div>
      </div>

      {/* Main Photoshop 3-Column Area */}
      <div className="ps-main">
        {/* 2-Column Tool Dock + FG/BG Color Squares */}
        <div className="ps-tooldock">
          <div className="ps-toolgrid">
            {toolsMeta.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`ps-toolbtn ${tool === t.id ? 'active' : ''}`}
                title={`${t.label} (${t.key})`}
                onClick={() => setTool(t.id)}
              >
                {t.icon}
              </button>
            ))}
          </div>

          {/* FG / BG Color Picker Squares */}
          <div style={{ position: 'relative', width: 42, height: 42, marginTop: 8 }}>
            <input
              type="color"
              value={bgColor}
              onChange={(e) => setBgColor(e.target.value)}
              title="Background Color"
              style={{ position: 'absolute', right: 0, bottom: 0, width: 24, height: 24, border: '1.5px solid #fff', borderRadius: 3, padding: 0, cursor: 'pointer' }}
            />
            <input
              type="color"
              value={fgColor}
              onChange={(e) => setFgColor(e.target.value)}
              title="Foreground Color"
              style={{ position: 'absolute', left: 0, top: 0, width: 26, height: 26, border: '1.5px solid #fff', borderRadius: 3, padding: 0, cursor: 'pointer', zIndex: 2 }}
            />
          </div>
          <button
            type="button"
            className="ps-btn"
            style={{ fontSize: 10, padding: '2px 5px' }}
            title="Swap FG/BG (X)"
            onClick={() => {
              setFgColor(bgColor);
              setBgColor(fgColor);
            }}
          >
            Swap
          </button>
        </div>

        {/* Center Document Tab + Canvas Well */}
        <div className="ps-center">
          <div className="ps-doctab-bar">
            <div className="ps-doctab">
              <span>{docName} @ {Math.round(zoom * 100)}% (RGB/8)</span>
            </div>
            <span style={{ color: '#8c8c8c', fontFamily: 'var(--mono)' }}>
              {docSize.w} × {docSize.h} px
            </span>
          </div>

          <div
            className="ps-canvas-well"
            onWheel={(e) => {
              if (e.ctrlKey || e.metaKey || e.altKey) {
                e.preventDefault();
                setZoom((z) => Math.min(4, Math.max(0.15, +(z + (e.deltaY < 0 ? 0.1 : -0.1)).toFixed(2))));
              }
            }}
          >
            <div
              className="ps-checkerboard"
              style={{
                position: 'relative',
                width: docSize.w * zoom,
                height: docSize.h * zoom,
                boxShadow: '0 12px 36px rgba(0, 0, 0, 0.65)',
                flexShrink: 0,
              }}
            >
              <canvas ref={viewCanvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
              <canvas
                ref={overlayCanvasRef}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={() => setCursorPos(null)}
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  touchAction: 'none',
                  cursor: tool === 'move' ? 'grab' : tool === 'zoom' ? 'zoom-in' : tool === 'text' ? 'text' : 'crosshair',
                }}
              />
            </div>
          </div>
        </div>

        {/* Right Docked Photoshop Panels */}
        <div className="ps-panels">
          {/* Histogram & Swatches */}
          <div className="ps-panel-block">
            <div className="ps-panel-head">
              <span>Histogram &amp; Swatches</span>
            </div>
            <div className="ps-panel-body">
              <canvas ref={histCanvasRef} width={256} height={56} style={{ width: '100%', height: 56, borderRadius: 4, border: '1px solid #111' }} />
              <div className="swatch-grid">
                {SWATCHES.map((sw) => (
                  <button
                    key={sw}
                    type="button"
                    className={`swatch-dot ${fgColor.toLowerCase() === sw ? 'active' : ''}`}
                    style={{ background: sw, borderColor: '#111' }}
                    onClick={() => setFgColor(sw)}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Panel Switcher: Layers / Adjustments / Export */}
          <div style={{ display: 'flex', background: '#2d2d30', borderBottom: '1px solid #111' }}>
            <button
              type="button"
              className="ps-menu-btn"
              style={{ flex: 1, borderRadius: 0, borderBottom: rightTab === 'layers' ? '2px solid var(--bl)' : '2px solid transparent', color: rightTab === 'layers' ? '#fff' : '#999' }}
              onClick={() => setRightTab('layers')}
            >
              <Layers size={12} style={{ verticalAlign: -2, marginRight: 4 }} /> Layers
            </button>
            <button
              type="button"
              className="ps-menu-btn"
              style={{ flex: 1, borderRadius: 0, borderBottom: rightTab === 'adjust' ? '2px solid var(--bl)' : '2px solid transparent', color: rightTab === 'adjust' ? '#fff' : '#999' }}
              onClick={() => setRightTab('adjust')}
            >
              <Sliders size={12} style={{ verticalAlign: -2, marginRight: 4 }} /> Adjust
            </button>
            <button
              type="button"
              className="ps-menu-btn"
              style={{ flex: 1, borderRadius: 0, borderBottom: rightTab === 'export' ? '2px solid var(--bl)' : '2px solid transparent', color: rightTab === 'export' ? '#fff' : '#999' }}
              onClick={() => setRightTab('export')}
            >
              <Download size={12} style={{ verticalAlign: -2, marginRight: 4 }} /> Export
            </button>
          </div>

          {rightTab === 'layers' && (
            <div className="ps-panel-body" style={{ flex: 1 }}>
              {activeLayer && (
                <div className="row" style={{ justifyContent: 'space-between', gap: 6 }}>
                  <select
                    className="ps-select"
                    style={{ flex: 1 }}
                    value={activeLayer.blend}
                    onChange={(e) => {
                      const val = e.target.value as GlobalCompositeOperation;
                      setLayers((prev) => prev.map((l) => (l.id === activeLayer.id ? { ...l, blend: val } : l)));
                    }}
                  >
                    {BLEND_MODES.map((m) => (
                      <option key={m.value} value={m.value}>{m.label}</option>
                    ))}
                  </select>
                  <div className="row" style={{ gap: 4 }}>
                    <span style={{ fontSize: 11, color: '#aaa' }}>Op</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(activeLayer.opacity * 100)}
                      onChange={(e) => {
                        const op = Number(e.target.value) / 100;
                        setLayers((prev) => prev.map((l) => (l.id === activeLayer.id ? { ...l, opacity: op } : l)));
                      }}
                      style={{ width: 68 }}
                    />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, overflowY: 'auto' }}>
                {[...layers].reverse().map((l) => (
                  <div key={l.id} className={`ps-layer-row ${l.id === activeId ? 'active' : ''}`} onClick={() => setActiveId(l.id)}>
                    <button
                      type="button"
                      className="ps-toolbtn"
                      style={{ width: 22, height: 22 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setLayers((prev) => prev.map((x) => (x.id === l.id ? { ...x, visible: !x.visible } : x)));
                      }}
                    >
                      {l.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                    </button>
                    <LayerThumb canvas={l.canvas} />
                    <span style={{ flex: 1, fontSize: 12, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {l.name}
                    </span>
                    <button type="button" className="ps-toolbtn" style={{ width: 20, height: 20 }} onClick={(e) => { e.stopPropagation(); moveLayerOrder(l.id, 1); }}>
                      <ArrowUp size={11} />
                    </button>
                    <button type="button" className="ps-toolbtn" style={{ width: 20, height: 20 }} onClick={(e) => { e.stopPropagation(); moveLayerOrder(l.id, -1); }}>
                      <ArrowDown size={11} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="row" style={{ justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid #333' }}>
                <div className="row" style={{ gap: 4 }}>
                  <button
                    type="button"
                    className="ps-btn"
                    title="New Layer"
                    onClick={() => {
                      const nl = makeLayer(`Layer ${layers.length + 1}`, docSize.w, docSize.h);
                      const next = [...layers, nl];
                      setLayers(next);
                      setActiveId(nl.id);
                      pushHistory('New Layer', next, docSize, nl.id);
                    }}
                  >
                    <Plus size={12} />
                  </button>
                  <button
                    type="button"
                    className="ps-btn"
                    title="Duplicate Layer"
                    disabled={!activeLayer}
                    onClick={() => {
                      if (!activeLayer) return;
                      const dup = makeLayer(`${activeLayer.name} copy`, activeLayer.canvas.width, activeLayer.canvas.height, activeLayer.canvas);
                      dup.opacity = activeLayer.opacity;
                      dup.blend = activeLayer.blend;
                      dup.x = activeLayer.x;
                      dup.y = activeLayer.y;
                      const next = [...layers, dup];
                      setLayers(next);
                      setActiveId(dup.id);
                      pushHistory('Duplicate Layer', next, docSize, dup.id);
                    }}
                  >
                    <Copy size={12} />
                  </button>
                  <button type="button" className="ps-btn" title="Merge Down" disabled={layers.findIndex((l) => l.id === activeId) <= 0} onClick={mergeDown}>
                    <Combine size={12} />
                  </button>
                </div>
                <button
                  type="button"
                  className="ps-btn"
                  title="Delete Active Layer"
                  disabled={layers.length <= 1}
                  onClick={() => {
                    if (layers.length <= 1) return;
                    const next = layers.filter((x) => x.id !== activeId);
                    setLayers(next);
                    setActiveId(next[next.length - 1].id);
                    pushHistory('Delete Layer', next, docSize, next[next.length - 1].id);
                  }}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          )}

          {rightTab === 'adjust' && (
            <div className="ps-panel-body" style={{ flex: 1 }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <span style={{ fontWeight: 700 }}>Adjustments</span>
                <button
                  type="button"
                  className="ps-btn"
                  onClick={() => {
                    setBrightness(100);
                    setContrast(100);
                    setSaturate(100);
                    setHueRotate(0);
                    setBlur(0);
                    setGrayscale(0);
                    setSepia(0);
                    setInvert(0);
                  }}
                >
                  Reset
                </button>
              </div>
              {[
                { label: 'Brightness', val: brightness, min: 10, max: 220, set: setBrightness, unit: '%' },
                { label: 'Contrast', val: contrast, min: 10, max: 220, set: setContrast, unit: '%' },
                { label: 'Saturation', val: saturate, min: 0, max: 250, set: setSaturate, unit: '%' },
                { label: 'Hue', val: hueRotate, min: -180, max: 180, set: setHueRotate, unit: '°' },
                { label: 'Blur', val: blur, min: 0, max: 25, set: setBlur, unit: 'px' },
                { label: 'Grayscale', val: grayscale, min: 0, max: 100, set: setGrayscale, unit: '%' },
                { label: 'Sepia', val: sepia, min: 0, max: 100, set: setSepia, unit: '%' },
                { label: 'Invert', val: invert, min: 0, max: 100, set: setInvert, unit: '%' },
              ].map((s) => (
                <label key={s.label} className="field" style={{ gap: 2 }}>
                  <div className="row" style={{ justifyContent: 'space-between', fontSize: 11.5 }}>
                    <span>{s.label}</span>
                    <span style={{ fontFamily: 'var(--mono)', color: '#aaa' }}>{s.val}{s.unit}</span>
                  </div>
                  <input type="range" min={s.min} max={s.max} value={s.val} onChange={(e) => s.set(Number(e.target.value))} />
                </label>
              ))}
            </div>
          )}

          {rightTab === 'export' && (
            <div className="ps-panel-body" style={{ flex: 1 }}>
              <div className="field">
                <span style={{ fontSize: 11, color: '#aaa' }}>Format</span>
                <select className="ps-select" value={exportFmt} onChange={(e) => setExportFmt(e.target.value as OutputFormat)}>
                  {(Object.keys(FORMAT_META) as OutputFormat[]).map((fmt) => (
                    <option key={fmt} value={fmt}>
                      {FORMAT_META[fmt].label} ({FORMAT_META[fmt].note})
                    </option>
                  ))}
                </select>
              </div>
              {FORMAT_META[exportFmt].lossy && (
                <label className="field">
                  <div className="row" style={{ justifyContent: 'space-between', fontSize: 11.5 }}>
                    <span>Quality</span>
                    <span style={{ fontFamily: 'var(--mono)' }}>{exportQuality}%</span>
                  </div>
                  <input type="range" min={10} max={100} value={exportQuality} onChange={(e) => setExportQuality(Number(e.target.value))} />
                </label>
              )}
              <button type="button" className="ps-btn primary" onClick={handleExport} disabled={busy}>
                <Download size={13} /> {busy ? 'Encoding...' : `Save .${FORMAT_META[exportFmt].ext}`}
              </button>
              {out && (
                <div style={{ background: '#1e3522', border: '1px solid var(--bl)', borderRadius: 4, padding: '6px 8px', fontSize: 11.5 }}>
                  Saved <b>{out.name}</b> ({formatBytes(out.blob.size)})
                </div>
              )}
              <div className="field" style={{ marginTop: 6 }}>
                <span style={{ fontSize: 11, color: '#aaa' }}>History ({history.length})</span>
                <div style={{ maxHeight: 150, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {history.map((h, i) => (
                    <button
                      key={`${h.label}-${i}`}
                      type="button"
                      className={`ps-btn ${i === histIdx ? 'primary' : ''}`}
                      style={{ justifyContent: 'flex-start', textAlign: 'left', fontSize: 11 }}
                      onClick={() => restoreHistory(i)}
                    >
                      {i + 1}. {h.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Status Bar */}
      <div className="ps-statusbar">
        <span>{Math.round(zoom * 100)}% | {docSize.w} × {docSize.h} px</span>
        <span>
          {cursorPos ? `X: ${cursorPos.x} Y: ${cursorPos.y} | ` : ''}
          Tool: {toolsMeta.find((t) => t.id === tool)?.label} | Layer: {activeLayer?.name || 'None'}
        </span>
      </div>
    </div>
  );
};
