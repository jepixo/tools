import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eraser,
  FilePlus2,
  Highlighter,
  Minus,
  MousePointer,
  PenTool,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Search,
  ShieldAlert,
  Square,
  Stamp,
  Trash2,
  Type,
  Undo2,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import { baseName, formatBytes, pdfToBlob, triggerDownload } from '../../utils/format';
import { openPdfJsDocument, renderPdfPageToCanvas } from '../../utils/pdfCore';
import type { ToolContextProps } from '../../types/tool';

type StudioMode =
  | 'pan'
  | 'draw'
  | 'highlight'
  | 'text'
  | 'rect'
  | 'circle'
  | 'arrow'
  | 'stamp'
  | 'sign'
  | 'whiteout'
  | 'redact';

interface PagePlan {
  id: string;
  srcPageIndex: number; // 0-based index in original PDF, or -1 for blank page
  rotate: number; // 0, 90, 180, 270
  thumbUrl?: string;
}

interface DrawStroke {
  id: string;
  pageId: string;
  mode: StudioMode;
  color: string;
  size: number;
  points?: { x: number; y: number }[];
  rect?: { x: number; y: number; w: number; h: number };
  text?: string;
  sigDataUrl?: string;
}

const SWATCHES = [
  '#293132',
  '#4caf50',
  '#e94f37',
  '#2196f3',
  '#f9dc5c',
  '#f6ae2d',
  '#9d75cb',
  '#083d77',
  '#d62828',
  '#ffffff',
];

const PRESET_STAMPS = ['APPROVED', 'CONFIDENTIAL', 'DRAFT', 'PAID', 'REVIEWED'];

function hexToRgbNorm(hex: string) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

export const PdfStudioTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => /\.pdf$/i.test(f.name)) || null);
  const [pdfJsDoc, setPdfJsDoc] = useState<any>(null);
  const [pages, setPages] = useState<PagePlan[]>([]);
  const [pageIdx, setPageIdx] = useState(0); // index into pages[]
  const [scale, setScale] = useState(1.2);

  // Tool & Properties
  const [mode, setMode] = useState<StudioMode>((preset?.mode as StudioMode) || 'draw');
  const [color, setColor] = useState('#293132');
  const [strokeSize, setStrokeSize] = useState(3);
  const [textInput, setTextInput] = useState('Approved');
  const [stampText, setStampText] = useState('APPROVED');

  // Annotations & Undo/Redo
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const [redoStack, setRedoStack] = useState<DrawStroke[]>([]);
  const [sigUrl, setSigUrl] = useState('');
  const [showSigPad, setShowSigPad] = useState(preset?.mode === 'sign');

  // Left Sidebar Tabs
  const [leftTab, setLeftTab] = useState<'pages' | 'forms'>('pages');

  // Search & Read Aloud
  const [searchQ, setSearchQ] = useState('');
  const [searchHits, setSearchHits] = useState<number[]>([]);
  const [speaking, setSpeaking] = useState(false);

  // AcroForm Fields
  const [formFields, setFormFields] = useState<{ name: string; type: string; value: string | boolean }[]>([]);
  const [flattenForms, setFlattenForms] = useState(false);

  // Export state
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);
  const [status, setStatus] = useState('');

  const baseCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const drawingRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    pts: { x: number; y: number }[];
  }>({ active: false, startX: 0, startY: 0, pts: [] });

  const currentPlan = pages[pageIdx];

  const loadPdfFile = async (f: File) => {
    setFile(f);
    setOut(null);
    setStatus('Loading PDF…');
    try {
      const doc = await openPdfJsDocument(f);
      setPdfJsDoc(doc);
      const initialPages: PagePlan[] = [];
      for (let i = 0; i < doc.numPages; i++) {
        let thumbUrl: string | undefined;
        try {
          const tc = await renderPdfPageToCanvas(doc, i + 1, 0.22);
          thumbUrl = tc.toDataURL('image/jpeg', 0.75);
        } catch {
          // ignore thumb failure
        }
        initialPages.push({
          id: `p-${i}-${Math.random().toString(36).slice(2, 6)}`,
          srcPageIndex: i,
          rotate: 0,
          thumbUrl,
        });
      }
      setPages(initialPages);
      setPageIdx(0);
      setStrokes([]);
      setRedoStack([]);
      setSearchHits([]);

      // Inspect AcroForm fields
      try {
        const libDoc = await PDFDocument.load(await f.arrayBuffer());
        const form = libDoc.getForm();
        const fields = form.getFields().map((fld) => {
          const name = fld.getName();
          const ctor = fld.constructor.name;
          if (ctor.includes('CheckBox')) {
            return { name, type: 'checkbox', value: (fld as any).isChecked() };
          }
          if (ctor.includes('TextField')) {
            return { name, type: 'text', value: (fld as any).getText() || '' };
          }
          if (ctor.includes('Dropdown')) {
            return { name, type: 'dropdown', value: ((fld as any).getSelected() || [])[0] || '' };
          }
          return { name, type: 'other', value: '' };
        });
        setFormFields(fields);
      } catch {
        setFormFields([]);
      }
      setStatus('');
    } catch (e) {
      setStatus(`Failed to load PDF: ${(e as Error).message}`);
    }
  };

  const createBlankPdf = async () => {
    const doc = await PDFDocument.create();
    doc.addPage([595.28, 841.89]); // A4
    const bytes = await doc.save();
    const f = new File([new Uint8Array(bytes)], 'blank-document.pdf', { type: 'application/pdf' });
    await loadPdfFile(f);
  };

  useEffect(() => {
    if (file && !pdfJsDoc) {
      loadPdfFile(file);
    }
  }, [file]);

  const redrawOverlay = useCallback(
    (previewRect?: { x: number; y: number; w: number; h: number }) => {
      const ov = overlayRef.current;
      if (!ov || !currentPlan) return;
      const ctx = ov.getContext('2d')!;
      ctx.clearRect(0, 0, ov.width, ov.height);

      const pageStrokes = strokes.filter((s) => s.pageId === currentPlan.id);
      for (const s of pageStrokes) {
        ctx.save();
        if (s.mode === 'highlight') {
          ctx.globalAlpha = 0.35;
          ctx.strokeStyle = s.color;
          ctx.lineWidth = s.size * 5;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
        } else if (s.mode === 'draw') {
          ctx.strokeStyle = s.color;
          ctx.lineWidth = s.size;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
        }

        if (s.points && s.points.length > 1) {
          ctx.beginPath();
          ctx.moveTo(s.points[0].x * ov.width, s.points[0].y * ov.height);
          for (let i = 1; i < s.points.length; i++) {
            ctx.lineTo(s.points[i].x * ov.width, s.points[i].y * ov.height);
          }
          ctx.stroke();
        } else if (s.rect) {
          const rx = s.rect.x * ov.width;
          const ry = s.rect.y * ov.height;
          const rw = s.rect.w * ov.width;
          const rh = s.rect.h * ov.height;
          if (s.mode === 'whiteout') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(rx, ry, rw, rh);
          } else if (s.mode === 'redact') {
            ctx.fillStyle = '#000000';
            ctx.fillRect(rx, ry, rw, rh);
          } else if (s.mode === 'rect') {
            ctx.strokeStyle = s.color;
            ctx.lineWidth = s.size;
            ctx.strokeRect(rx, ry, rw, rh);
          } else if (s.mode === 'circle') {
            ctx.strokeStyle = s.color;
            ctx.lineWidth = s.size;
            ctx.beginPath();
            ctx.ellipse(rx + rw / 2, ry + rh / 2, Math.abs(rw) / 2, Math.abs(rh) / 2, 0, 0, Math.PI * 2);
            ctx.stroke();
          } else if (s.mode === 'arrow') {
            ctx.strokeStyle = s.color;
            ctx.fillStyle = s.color;
            ctx.lineWidth = s.size;
            const ex = rx + rw;
            const ey = ry + rh;
            const angle = Math.atan2(rh, rw);
            const hl = Math.max(10, s.size * 3.2);
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(ex, ey);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(ex, ey);
            ctx.lineTo(ex - hl * Math.cos(angle - Math.PI / 6), ey - hl * Math.sin(angle - Math.PI / 6));
            ctx.lineTo(ex - hl * Math.cos(angle + Math.PI / 6), ey - hl * Math.sin(angle + Math.PI / 6));
            ctx.closePath();
            ctx.fill();
          } else if (s.mode === 'sign' && s.sigDataUrl) {
            const img = new Image();
            img.onload = () => ctx.drawImage(img, rx, ry, rw, rh);
            img.src = s.sigDataUrl;
          }
        } else if (s.mode === 'text' && s.text && s.points?.[0]) {
          ctx.fillStyle = s.color;
          ctx.font = `700 ${Math.max(14, s.size * 5)}px Lexend, sans-serif`;
          ctx.fillText(s.text, s.points[0].x * ov.width, s.points[0].y * ov.height);
        } else if (s.mode === 'stamp' && s.text && s.points?.[0]) {
          const px = s.points[0].x * ov.width;
          const py = s.points[0].y * ov.height;
          ctx.font = `800 ${Math.max(16, s.size * 5)}px Lexend, sans-serif`;
          const tw = ctx.measureText(s.text).width;
          ctx.strokeStyle = s.color;
          ctx.fillStyle = s.color;
          ctx.lineWidth = 2.5;
          ctx.strokeRect(px - 8, py - 24, tw + 16, 32);
          ctx.fillText(s.text, px, py);
        }
        ctx.restore();
      }

      if (previewRect) {
        ctx.save();
        ctx.strokeStyle = mode === 'redact' ? '#e94f37' : mode === 'whiteout' ? '#293132' : color;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.strokeRect(
          previewRect.x * ov.width,
          previewRect.y * ov.height,
          previewRect.w * ov.width,
          previewRect.h * ov.height,
        );
        ctx.restore();
      }
    },
    [strokes, currentPlan, mode, color],
  );

  // Render active page
  useEffect(() => {
    if (!pdfJsDoc || !currentPlan || !baseCanvasRef.current || !overlayRef.current) return;
    let cancelled = false;
    (async () => {
      if (currentPlan.srcPageIndex === -1) {
        const w = Math.round(595 * scale);
        const h = Math.round(842 * scale);
        baseCanvasRef.current!.width = w;
        baseCanvasRef.current!.height = h;
        const ctx = baseCanvasRef.current!.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        overlayRef.current!.width = w;
        overlayRef.current!.height = h;
        redrawOverlay();
        return;
      }

      const rendered = await renderPdfPageToCanvas(pdfJsDoc, currentPlan.srcPageIndex + 1, scale);
      if (cancelled || !baseCanvasRef.current || !overlayRef.current) return;

      const rot = ((currentPlan.rotate % 360) + 360) % 360;
      const swap = rot === 90 || rot === 270;
      const w = swap ? rendered.height : rendered.width;
      const h = swap ? rendered.width : rendered.height;

      baseCanvasRef.current.width = w;
      baseCanvasRef.current.height = h;
      const ctx = baseCanvasRef.current.getContext('2d')!;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate((rot * Math.PI) / 180);
      ctx.drawImage(rendered, -rendered.width / 2, -rendered.height / 2);
      ctx.restore();

      overlayRef.current.width = w;
      overlayRef.current.height = h;
      redrawOverlay();
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfJsDoc, currentPlan, scale, redrawOverlay]);

  const getNormPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  };

  const addStroke = (s: DrawStroke) => {
    setStrokes((prev) => [...prev, s]);
    setRedoStack([]);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentPlan || mode === 'pan') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getNormPos(e);
    if (mode === 'text') {
      if (!textInput.trim()) return;
      addStroke({
        id: Math.random().toString(36).slice(2, 9),
        pageId: currentPlan.id,
        mode: 'text',
        color,
        size: strokeSize,
        points: [pt],
        text: textInput,
      });
      return;
    }
    if (mode === 'stamp') {
      addStroke({
        id: Math.random().toString(36).slice(2, 9),
        pageId: currentPlan.id,
        mode: 'stamp',
        color,
        size: strokeSize,
        points: [pt],
        text: stampText,
      });
      return;
    }
    if (mode === 'sign') {
      if (!sigUrl) {
        setShowSigPad(true);
        return;
      }
      addStroke({
        id: Math.random().toString(36).slice(2, 9),
        pageId: currentPlan.id,
        mode: 'sign',
        color,
        size: strokeSize,
        rect: { x: pt.x - 0.1, y: pt.y - 0.04, w: 0.22, h: 0.09 },
        sigDataUrl: sigUrl,
      });
      return;
    }
    drawingRef.current = { active: true, startX: pt.x, startY: pt.y, pts: [pt] };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current.active || !overlayRef.current) return;
    const pt = getNormPos(e);
    if (mode === 'draw' || mode === 'highlight') {
      drawingRef.current.pts.push(pt);
      const ov = overlayRef.current;
      const ctx = ov.getContext('2d')!;
      const pts = drawingRef.current.pts;
      if (pts.length >= 2) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.globalAlpha = mode === 'highlight' ? 0.35 : 1;
        ctx.lineWidth = mode === 'highlight' ? strokeSize * 5 : strokeSize;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[pts.length - 2].x * ov.width, pts[pts.length - 2].y * ov.height);
        ctx.lineTo(pt.x * ov.width, pt.y * ov.height);
        ctx.stroke();
        ctx.restore();
      }
    } else {
      const sx = drawingRef.current.startX;
      const sy = drawingRef.current.startY;
      redrawOverlay({
        x: mode === 'arrow' ? sx : Math.min(sx, pt.x),
        y: mode === 'arrow' ? sy : Math.min(sy, pt.y),
        w: mode === 'arrow' ? pt.x - sx : Math.abs(pt.x - sx),
        h: mode === 'arrow' ? pt.y - sy : Math.abs(pt.y - sy),
      });
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current.active || !currentPlan) return;
    drawingRef.current.active = false;
    const pt = getNormPos(e);
    if (mode === 'draw' || mode === 'highlight') {
      addStroke({
        id: Math.random().toString(36).slice(2, 9),
        pageId: currentPlan.id,
        mode,
        color,
        size: strokeSize,
        points: drawingRef.current.pts,
      });
    } else {
      const sx = drawingRef.current.startX;
      const sy = drawingRef.current.startY;
      const rect =
        mode === 'arrow'
          ? { x: sx, y: sy, w: pt.x - sx, h: pt.y - sy }
          : { x: Math.min(sx, pt.x), y: Math.min(sy, pt.y), w: Math.abs(pt.x - sx), h: Math.abs(pt.y - sy) };
      if (Math.abs(rect.w) > 0.005 || Math.abs(rect.h) > 0.005) {
        addStroke({
          id: Math.random().toString(36).slice(2, 9),
          pageId: currentPlan.id,
          mode,
          color,
          size: strokeSize,
          rect,
        });
      }
    }
  };

  const runSearch = async () => {
    if (!pdfJsDoc || !searchQ.trim()) {
      setSearchHits([]);
      return;
    }
    const q = searchQ.toLowerCase();
    const hits: number[] = [];
    for (let i = 0; i < pages.length; i++) {
      const pl = pages[i];
      if (pl.srcPageIndex === -1) continue;
      const p = await pdfJsDoc.getPage(pl.srcPageIndex + 1);
      const tc = await p.getTextContent();
      const txt = tc.items.map((it: any) => it.str || '').join(' ').toLowerCase();
      if (txt.includes(q)) hits.push(i);
    }
    setSearchHits(hits);
    if (hits.length) setPageIdx(hits[0]);
  };

  const toggleReadAloud = async () => {
    if (!('speechSynthesis' in window) || !pdfJsDoc || !currentPlan) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (currentPlan.srcPageIndex === -1) return;
    const p = await pdfJsDoc.getPage(currentPlan.srcPageIndex + 1);
    const tc = await p.getTextContent();
    const txt = tc.items.map((it: any) => it.str || '').join(' ').trim();
    if (!txt) return;
    const u = new SpeechSynthesisUtterance(txt);
    u.onend = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(u);
  };

  // Page organizer actions
  const rotatePage = (idx: number, delta: number) => {
    setPages((prev) => prev.map((p, i) => (i === idx ? { ...p, rotate: (p.rotate + delta + 360) % 360 } : p)));
  };

  const movePage = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= pages.length) return;
    const next = [...pages];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    setPages(next);
    if (pageIdx === idx) setPageIdx(target);
  };

  const duplicatePage = (idx: number) => {
    const src = pages[idx];
    const copy: PagePlan = { ...src, id: `p-dup-${Math.random().toString(36).slice(2, 7)}` };
    const next = [...pages];
    next.splice(idx + 1, 0, copy);
    setPages(next);
    setPageIdx(idx + 1);
  };

  const deletePage = (idx: number) => {
    if (pages.length <= 1) return;
    const next = pages.filter((_, i) => i !== idx);
    setPages(next);
    setPageIdx((p) => Math.min(p, next.length - 1));
  };

  const insertBlankAfter = (idx: number) => {
    const blank: PagePlan = { id: `p-blank-${Math.random().toString(36).slice(2, 7)}`, srcPageIndex: -1, rotate: 0 };
    const next = [...pages];
    next.splice(idx + 1, 0, blank);
    setPages(next);
    setPageIdx(idx + 1);
  };

  const savePdf = async () => {
    if (!file) return;
    setBusy(true);
    setOut(null);
    setStatus('Building edited PDF…');
    try {
      const srcDoc = await PDFDocument.load(await file.arrayBuffer());
      const outDoc = await PDFDocument.create();
      const font = await outDoc.embedFont(StandardFonts.HelveticaBold);

      for (const plan of pages) {
        let p;
        if (plan.srcPageIndex === -1) {
          p = outDoc.addPage([595.28, 841.89]);
        } else {
          const [copied] = await outDoc.copyPages(srcDoc, [plan.srcPageIndex]);
          p = outDoc.addPage(copied);
          if (plan.rotate !== 0) {
            const curRot = p.getRotation().angle;
            p.setRotation(degrees(curRot + plan.rotate));
          }
        }

        const { width, height } = p.getSize();
        const pageStrokes = strokes.filter((s) => s.pageId === plan.id);
        for (const s of pageStrokes) {
          const c = hexToRgbNorm(s.color);
          if ((s.mode === 'draw' || s.mode === 'highlight') && s.points && s.points.length > 1) {
            for (let i = 1; i < s.points.length; i++) {
              p.drawLine({
                start: { x: s.points[i - 1].x * width, y: height - s.points[i - 1].y * height },
                end: { x: s.points[i].x * width, y: height - s.points[i].y * height },
                thickness: s.mode === 'highlight' ? s.size * 3.5 : s.size,
                color: c,
                opacity: s.mode === 'highlight' ? 0.35 : 1,
              });
            }
          } else if (s.rect) {
            const rx = s.rect.x * width;
            const rw = s.rect.w * width;
            const rh = s.rect.h * height;
            const ry = height - s.rect.y * height - rh;
            if (s.mode === 'whiteout') {
              p.drawRectangle({ x: rx, y: ry, width: rw, height: rh, color: rgb(1, 1, 1) });
            } else if (s.mode === 'redact') {
              p.drawRectangle({ x: rx, y: ry, width: rw, height: rh, color: rgb(0, 0, 0) });
            } else if (s.mode === 'rect') {
              p.drawRectangle({ x: rx, y: ry, width: rw, height: rh, borderColor: c, borderWidth: s.size });
            } else if (s.mode === 'circle') {
              p.drawEllipse({ x: rx + rw / 2, y: ry + rh / 2, xScale: Math.abs(rw) / 2, yScale: Math.abs(rh) / 2, borderColor: c, borderWidth: s.size });
            } else if (s.mode === 'arrow') {
              p.drawLine({
                start: { x: s.rect.x * width, y: height - s.rect.y * height },
                end: { x: (s.rect.x + s.rect.w) * width, y: height - (s.rect.y + s.rect.h) * height },
                thickness: s.size,
                color: c,
              });
            } else if (s.mode === 'sign' && s.sigDataUrl) {
              const pngBytes = await fetch(s.sigDataUrl).then((r) => r.arrayBuffer());
              const img = await outDoc.embedPng(pngBytes);
              p.drawImage(img, { x: rx, y: ry, width: rw, height: rh });
            }
          } else if ((s.mode === 'text' || s.mode === 'stamp') && s.text && s.points?.[0]) {
            const tx = s.points[0].x * width;
            const ty = height - s.points[0].y * height;
            const fs = Math.max(12, s.size * 3.5);
            if (s.mode === 'stamp') {
              p.drawRectangle({ x: tx - 6, y: ty - 6, width: s.text.length * fs * 0.65 + 12, height: fs + 12, borderColor: c, borderWidth: 2 });
            }
            p.drawText(s.text, { x: tx, y: ty, size: fs, font, color: c });
          }
        }
      }

      if (flattenForms && formFields.length > 0) {
        try {
          const form = outDoc.getForm();
          form.flatten();
        } catch {
          // ignore if no form on copied pages
        }
      }

      const blob = await pdfToBlob(outDoc);
      const name = `${baseName(file.name)}-studio.pdf`;
      setOut({ blob, name });
      triggerDownload(blob, name);
      setStatus('');
    } catch (e) {
      setStatus(`Export failed: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  // Signature Pad drawing
  const sigDraw = useRef(false);
  const sigDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    sigDraw.current = true;
    const r = e.currentTarget.getBoundingClientRect();
    const ctx = e.currentTarget.getContext('2d')!;
    ctx.strokeStyle = '#1c110a';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(e.clientX - r.left, e.clientY - r.top);
  };
  const sigMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!sigDraw.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const ctx = e.currentTarget.getContext('2d')!;
    ctx.lineTo(e.clientX - r.left, e.clientY - r.top);
    ctx.stroke();
  };

  if (!file) {
    return (
      <div className="studio-shell">
        <div
          className="studio-viewport"
          style={{ flex: 1, flexDirection: 'column', gap: 16 }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.[0]) loadPdfFile(e.dataTransfer.files[0]);
          }}
        >
          <div style={{ width: 'min(540px, 100%)', background: '#fff', border: '1.5px solid var(--ink)', borderRadius: 16, padding: 20, boxShadow: '4px 4px 0 var(--ink)', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <DropZone
              accept="application/pdf,.pdf"
              label="Drop a PDF to launch PDF Studio"
              hint="Organize pages, annotate, sign, fill forms, search, read aloud & redact locally"
              onFiles={(fs) => loadPdfFile(fs[0])}
            />
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Or start with a blank A4 PDF</span>
              <button type="button" className="btn btn-sm" onClick={createBlankPdf}>
                <FilePlus2 size={14} /> New Blank PDF
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const toolsMeta: { id: StudioMode; label: string; icon: React.ReactNode }[] = [
    { id: 'pan', label: 'View / Pan', icon: <MousePointer size={14} /> },
    { id: 'draw', label: 'Freehand Pen', icon: <PenTool size={14} /> },
    { id: 'highlight', label: 'Highlighter', icon: <Highlighter size={14} /> },
    { id: 'text', label: 'Text Box', icon: <Type size={14} /> },
    { id: 'rect', label: 'Rectangle', icon: <Square size={14} /> },
    { id: 'circle', label: 'Ellipse', icon: <Square size={14} style={{ borderRadius: '50%' }} /> },
    { id: 'arrow', label: 'Arrow', icon: <ArrowRight size={14} /> },
    { id: 'stamp', label: 'Stamp', icon: <Stamp size={14} /> },
    { id: 'sign', label: 'Signature', icon: <PenTool size={14} /> },
    { id: 'whiteout', label: 'Whiteout', icon: <Eraser size={14} /> },
    { id: 'redact', label: 'True Redact', icon: <ShieldAlert size={14} /> },
  ];

  const pageStrokes = currentPlan ? strokes.filter((s) => s.pageId === currentPlan.id) : [];

  return (
    <div className="studio-shell">
      {/* Top Studio Bar */}
      <div className="studio-topbar">
        <div className="studio-group">
          <button type="button" className="btn-ghost btn-sm" onClick={() => fileInputRef.current?.click()}>
            <Upload size={14} /> Open PDF
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hide"
            onChange={(e) => {
              if (e.target.files?.[0]) loadPdfFile(e.target.files[0]);
              e.target.value = '';
            }}
          />
          <span className="studio-divider" />
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={strokes.length === 0}
            title="Undo"
            onClick={() => {
              const last = strokes[strokes.length - 1];
              setStrokes((p) => p.slice(0, -1));
              setRedoStack((r) => [...r, last]);
            }}
          >
            <Undo2 size={14} />
          </button>
          <button
            type="button"
            className="btn-ghost btn-sm"
            disabled={redoStack.length === 0}
            title="Redo"
            onClick={() => {
              const last = redoStack[redoStack.length - 1];
              setRedoStack((r) => r.slice(0, -1));
              setStrokes((p) => [...p, last]);
            }}
          >
            <Redo2 size={14} />
          </button>
          <span className="studio-divider" />
          <button type="button" className="btn-ghost btn-sm" disabled={pageIdx <= 0} onClick={() => setPageIdx((p) => p - 1)}>
            <ArrowLeft size={14} />
          </button>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700 }}>
            Page {pageIdx + 1} / {pages.length}
          </span>
          <button type="button" className="btn-ghost btn-sm" disabled={pageIdx >= pages.length - 1} onClick={() => setPageIdx((p) => p + 1)}>
            <ArrowRight size={14} />
          </button>
        </div>

        {/* Search & Read Aloud */}
        <div className="studio-group">
          <div className="row" style={{ gap: 4 }}>
            <input
              className="input"
              style={{ width: 150, padding: '4px 8px', fontSize: 12 }}
              placeholder="Search PDF text…"
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && runSearch()}
            />
            <button type="button" className="btn-ghost btn-sm" onClick={runSearch} title="Search">
              <Search size={13} />
            </button>
          </div>
          {searchHits.length > 0 && (
            <div className="row" style={{ gap: 4 }}>
              {searchHits.slice(0, 5).map((hi) => (
                <button
                  key={hi}
                  type="button"
                  className={`btn-ghost btn-sm ${hi === pageIdx ? 'btn-ye' : ''}`}
                  onClick={() => setPageIdx(hi)}
                >
                  p.{hi + 1}
                </button>
              ))}
            </div>
          )}
          <button type="button" className="btn-ghost btn-sm" onClick={toggleReadAloud} title="Read Page Aloud">
            {speaking ? <VolumeX size={14} /> : <Volume2 size={14} />}
          </button>
        </div>

        {/* Zoom + Save */}
        <div className="studio-group">
          <button type="button" className="btn-ghost btn-sm" onClick={() => setScale((s) => Math.max(0.5, +(s - 0.2).toFixed(2)))}>
            <Minus size={13} />
          </button>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 12, fontWeight: 700 }}>{Math.round(scale * 100)}%</span>
          <button type="button" className="btn-ghost btn-sm" onClick={() => setScale((s) => Math.min(2.6, +(s + 0.2).toFixed(2)))}>
            <Plus size={13} />
          </button>
          <button type="button" className="btn btn-sm" disabled={busy} onClick={savePdf}>
            <Download size={14} /> {busy ? 'Saving…' : 'Save PDF'}
          </button>
        </div>
      </div>

      {/* 3-Column PDF Studio Body */}
      <div className="studio-body pdf-layout">
        {/* Left Sidebar: Thumbnails & Forms */}
        <div className="studio-sidebar">
          <div className="inspector-tabs">
            <button
              type="button"
              className={`inspector-tab ${leftTab === 'pages' ? 'active' : ''}`}
              onClick={() => setLeftTab('pages')}
            >
              Pages ({pages.length})
            </button>
            <button
              type="button"
              className={`inspector-tab ${leftTab === 'forms' ? 'active' : ''}`}
              onClick={() => setLeftTab('forms')}
            >
              Forms ({formFields.length})
            </button>
          </div>

          {leftTab === 'pages' ? (
            <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {pages.map((pl, idx) => (
                <div
                  key={pl.id}
                  className={`layer-row ${idx === pageIdx ? 'active' : ''}`}
                  style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6, padding: 8 }}
                  onClick={() => setPageIdx(idx)}
                >
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 11.5, fontWeight: 700 }}>
                      Page {idx + 1} {pl.srcPageIndex === -1 ? '(Blank)' : ''}
                    </span>
                    <span style={{ fontSize: 10.5, fontFamily: 'var(--mono)', color: 'var(--mute)' }}>
                      {pl.rotate ? `${pl.rotate}°` : ''}
                    </span>
                  </div>
                  {pl.thumbUrl ? (
                    <img
                      src={pl.thumbUrl}
                      alt={`Page ${idx + 1}`}
                      style={{
                        width: '100%',
                        maxHeight: 130,
                        objectFit: 'contain',
                        background: '#fff',
                        border: '1px solid var(--line)',
                        borderRadius: 6,
                        transform: `rotate(${pl.rotate}deg)`,
                      }}
                    />
                  ) : (
                    <div style={{ height: 80, background: '#fff', border: '1px dashed var(--line)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: 'var(--mute)' }}>
                      Blank A4
                    </div>
                  )}
                  <div className="row" style={{ gap: 3, justifyContent: 'center' }} onClick={(e) => e.stopPropagation()}>
                    <button type="button" className="btn-ghost btn-sm" style={{ padding: '2px 5px' }} onClick={() => rotatePage(idx, -90)} title="Rotate CCW">
                      <RotateCcw size={11} />
                    </button>
                    <button type="button" className="btn-ghost btn-sm" style={{ padding: '2px 5px' }} onClick={() => rotatePage(idx, 90)} title="Rotate CW">
                      <RotateCw size={11} />
                    </button>
                    <button type="button" className="btn-ghost btn-sm" style={{ padding: '2px 5px' }} disabled={idx === 0} onClick={() => movePage(idx, -1)} title="Move Up">
                      <ChevronUp size={11} />
                    </button>
                    <button type="button" className="btn-ghost btn-sm" style={{ padding: '2px 5px' }} disabled={idx === pages.length - 1} onClick={() => movePage(idx, 1)} title="Move Down">
                      <ChevronDown size={11} />
                    </button>
                    <button type="button" className="btn-ghost btn-sm" style={{ padding: '2px 5px' }} onClick={() => duplicatePage(idx)} title="Duplicate">
                      <Copy size={11} />
                    </button>
                    <button type="button" className="btn-ghost btn-sm" style={{ padding: '2px 5px', color: 'var(--err)' }} disabled={pages.length <= 1} onClick={() => deletePage(idx)} title="Delete">
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
              ))}
              <button type="button" className="btn-ghost btn-sm" onClick={() => insertBlankAfter(pageIdx)}>
                <Plus size={13} /> Insert Blank Page
              </button>
            </div>
          ) : (
            <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {formFields.length === 0 ? (
                <div className="notice">No interactive AcroForm fields detected in this PDF.</div>
              ) : (
                <>
                  <label className="row" style={{ fontSize: 12, fontWeight: 600 }}>
                    <input type="checkbox" checked={flattenForms} onChange={(e) => setFlattenForms(e.target.checked)} />
                    Flatten form fields on save
                  </label>
                  {formFields.map((f, idx) => (
                    <div key={f.name} className="field">
                      <span className="field-label">{f.name}</span>
                      {f.type === 'checkbox' ? (
                        <input
                          type="checkbox"
                          checked={Boolean(f.value)}
                          onChange={(e) =>
                            setFormFields((prev) => prev.map((x, i) => (i === idx ? { ...x, value: e.target.checked } : x)))
                          }
                        />
                      ) : (
                        <input
                          className="input"
                          value={String(f.value)}
                          onChange={(e) =>
                            setFormFields((prev) => prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x)))
                          }
                        />
                      )}
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        {/* Center PDF Viewport */}
        <div className="studio-viewport" style={{ backgroundColor: '#cfd3cf', backgroundImage: 'none' }}>
          <div style={{ position: 'relative', display: 'inline-block', boxShadow: '0 10px 28px rgba(41,49,50,0.28)', border: '1.5px solid var(--ink)', background: '#fff' }}>
            <canvas ref={baseCanvasRef} style={{ display: 'block', maxWidth: '100%', height: 'auto' }} />
            <canvas
              ref={overlayRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                touchAction: 'none',
                cursor: mode === 'pan' ? 'default' : mode === 'text' ? 'text' : 'crosshair',
              }}
            />
          </div>
        </div>

        {/* Right Docked Inspector */}
        <div className="studio-inspector">
          <div className="inspector-section">
            <span className="field-label">Markup &amp; Edit Tools</span>
            <div className="grid-2" style={{ gap: 6 }}>
              {toolsMeta.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`btn-ghost btn-sm ${mode === t.id ? 'btn-ye' : ''}`}
                  style={{ justifyContent: 'flex-start' }}
                  onClick={() => {
                    setMode(t.id);
                    if (t.id === 'sign' && !sigUrl) setShowSigPad(true);
                  }}
                >
                  {t.icon} {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="inspector-section">
            <span className="field-label">Color &amp; Stroke</span>
            <div className="swatch-grid" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
              {SWATCHES.map((sw) => (
                <button
                  key={sw}
                  type="button"
                  className={`swatch-dot ${color.toLowerCase() === sw ? 'active' : ''}`}
                  style={{ background: sw }}
                  onClick={() => setColor(sw)}
                />
              ))}
            </div>
            <div className="row" style={{ justifyContent: 'space-between', marginTop: 4 }}>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
              <label className="row" style={{ gap: 6, fontSize: 12, fontWeight: 600 }}>
                Size
                <input
                  type="range"
                  min={1}
                  max={14}
                  value={strokeSize}
                  onChange={(e) => setStrokeSize(Number(e.target.value))}
                  style={{ width: 95 }}
                />
                <span style={{ fontFamily: 'var(--mono)' }}>{strokeSize}</span>
              </label>
            </div>
          </div>

          {mode === 'text' && (
            <div className="inspector-section">
              <span className="field-label">Text to Stamp (Click Page)</span>
              <input className="input" value={textInput} onChange={(e) => setTextInput(e.target.value)} placeholder="Type text…" />
            </div>
          )}

          {mode === 'stamp' && (
            <div className="inspector-section">
              <span className="field-label">Stamp Label</span>
              <div className="row" style={{ gap: 5 }}>
                {PRESET_STAMPS.map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`btn-ghost btn-sm ${stampText === st ? 'btn-ye' : ''}`}
                    onClick={() => setStampText(st)}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <input className="input" value={stampText} onChange={(e) => setStampText(e.target.value)} placeholder="Custom stamp…" />
            </div>
          )}

          {(mode === 'sign' || showSigPad) && (
            <div className="inspector-section">
              <span className="field-label">Draw Signature</span>
              <canvas
                ref={sigCanvasRef}
                width={240}
                height={90}
                onPointerDown={sigDown}
                onPointerMove={sigMove}
                onPointerUp={() => {
                  sigDraw.current = false;
                }}
                style={{ border: '1.5px solid var(--ink)', borderRadius: 8, background: '#fff', touchAction: 'none', width: '100%' }}
              />
              <div className="row">
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    if (!sigCanvasRef.current) return;
                    setSigUrl(sigCanvasRef.current.toDataURL('image/png'));
                    setShowSigPad(false);
                    setMode('sign');
                  }}
                >
                  Use Signature
                </button>
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  onClick={() => sigCanvasRef.current?.getContext('2d')?.clearRect(0, 0, 240, 90)}
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          <div className="inspector-section" style={{ flex: 1 }}>
            <span className="field-label">Page Annotations ({pageStrokes.length})</span>
            {pageStrokes.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--mute)' }}>Click or drag on the page to add annotations.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                {pageStrokes.map((s, idx) => (
                  <div key={s.id} className="list-item" style={{ padding: '5px 8px' }}>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>
                      {idx + 1}. {s.mode} {s.text ? `(“${s.text}”)` : ''}
                    </span>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      style={{ padding: '2px 5px', border: 0, color: 'var(--err)' }}
                      onClick={() => setStrokes((prev) => prev.filter((x) => x.id !== s.id))}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {out && (
              <div className="notice ok" style={{ marginTop: 8 }}>
                Saved <b>{out.name}</b> ({formatBytes(out.blob.size)})
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Status Bar */}
      <div className="studio-statusbar">
        <span>
          {file.name} ({formatBytes(file.size)}) {status ? `· ${status}` : ''}
        </span>
        <span>
          Mode: {toolsMeta.find((t) => t.id === mode)?.label} · Page {pageIdx + 1}/{pages.length} · Zoom {Math.round(scale * 100)}%
        </span>
      </div>
    </div>
  );
};

/* Watermark, Page Numbers / Bates / Header & Footer */
export const PdfStampTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => /\.pdf$/i.test(f.name)) || null);
  const [kind, setKind] = useState<'numbers' | 'watermark' | 'bates'>((preset?.kind as any) || 'numbers');
  const [text, setText] = useState(kind === 'watermark' ? 'CONFIDENTIAL' : kind === 'bates' ? 'EX-' : 'Page {n} of {total}');
  const [pos, setPos] = useState<'bottom-center' | 'bottom-right' | 'top-right'>('bottom-center');
  const [opacity, setOpacity] = useState(0.25);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);

  const runStamp = async () => {
    if (!file) return;
    setBusy(true);
    setOut(null);
    try {
      const doc = await PDFDocument.load(await file.arrayBuffer());
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();
      const total = pages.length;

      pages.forEach((p, idx) => {
        const { width, height } = p.getSize();
        if (kind === 'watermark') {
          const size = Math.max(24, Math.min(width, height) * 0.09);
          p.drawText(text || 'CONFIDENTIAL', {
            x: width * 0.18,
            y: height * 0.42,
            size,
            font,
            color: rgb(0.2, 0.2, 0.2),
            opacity,
            rotate: degrees(35),
          });
        } else {
          const label =
            kind === 'bates'
              ? `${text}${String(idx + 1).padStart(5, '0')}`
              : (text || 'Page {n} of {total}').replace('{n}', String(idx + 1)).replace('{total}', String(total));
          const x = pos === 'bottom-center' ? width / 2 - label.length * 3 : width - 120;
          const y = pos === 'top-right' ? height - 28 : 22;
          p.drawText(label, { x, y, size: 10, font, color: rgb(0.15, 0.15, 0.15) });
        }
      });

      const blob = await pdfToBlob(doc);
      setOut({ blob, name: `${baseName(file.name)}-${kind}.pdf` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={file ? `Selected: ${file.name}` : 'Drop a PDF here'} onFiles={(fs) => setFile(fs[0])} />
      <div className="grid-3">
        <div className="field">
          <span className="field-label">Stamp Type</span>
          <select className="select" value={kind} onChange={(e) => setKind(e.target.value as any)}>
            <option value="numbers">Page Numbers / Header & Footer</option>
            <option value="watermark">Diagonal Watermark</option>
            <option value="bates">Bates Numbering</option>
          </select>
        </div>
        <div className="field">
          <span className="field-label">Text / Format</span>
          <input className="input" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        {kind === 'watermark' ? (
          <div className="field">
            <span className="field-label">Opacity ({Math.round(opacity * 100)}%)</span>
            <input type="range" min={0.05} max={0.8} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
          </div>
        ) : (
          <div className="field">
            <span className="field-label">Position</span>
            <select className="select" value={pos} onChange={(e) => setPos(e.target.value as any)}>
              <option value="bottom-center">Bottom Center</option>
              <option value="bottom-right">Bottom Right</option>
              <option value="top-right">Top Right</option>
            </select>
          </div>
        )}
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!file || busy} onClick={runStamp}>{busy ? 'Applying…' : 'Apply Stamp'}</button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={16} /> Download {out.name} · {formatBytes(out.blob.size)}
          </button>
        )}
      </div>
    </div>
  );
};
