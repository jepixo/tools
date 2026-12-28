import React, { useEffect, useRef, useState } from 'react';
import { IconCheck } from '@tabler/icons-react';
import { useI18n } from '../../i18n';
import { openPdfJsDocument, type pdfjsLib } from '../../utils/pdfCore';
import { useResult } from '../parts/files';
import { pdfTrouble } from '../parts/pdfPages';
import './pages.css';

export type Pdf = pdfjsLib.PDFDocumentProxy;
/** A PDF opened to look at, closed again when another one takes its place. */
export function usePdf(file: File | null): { doc: Pdf | null; err: string } {
  const { t } = useI18n(), [doc, setDoc] = useResult<Pdf | null>(file, null), [err, setErr] = useResult(file, '');
  useEffect(() => { if (!file) return; let off = false, open: Pdf | null = null; openPdfJsDocument(file).then((d) => { open = d; if (off) void d.loadingTask.destroy(); else setDoc(d); }).catch((e) => { if (!off) setErr(pdfTrouble(e, t, t('pdf.previewFailed'))); }); return () => { off = true; void open?.loadingTask.destroy(); }; }, [file]);
  return { doc, err };
}
let queue: Promise<unknown> = Promise.resolve();
/** One page after the other, so that a long PDF does not keep the whole machine busy. */
export function soon<T>(work: () => Promise<T>): Promise<T | void> { const p = queue.then(work, work); queue = p.catch(() => undefined); return p.catch((e) => { if (!/destroyed|cancel|terminated/i.test(String(e))) console.warn(e); }); }
/** Draws a page onto a canvas so that it is `wide` pixels wide. */
export async function paintPage(doc: Pdf, number: number, canvas: HTMLCanvasElement, wide: number, most = Infinity) {
  const page = await doc.getPage(number), one = page.getViewport({ scale: 1 }), scale = Math.min(wide / one.width, most / one.height), viewport = page.getViewport({ scale }), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(viewport.width)); c.height = Math.max(1, Math.round(viewport.height));
  await page.render({ canvas: c, canvasContext: c.getContext('2d')!, viewport, intent: document.hidden ? 'print' : 'display' }).promise; canvas.width = c.width; canvas.height = c.height; canvas.getContext('2d')!.drawImage(c, 0, 0); page.cleanup();
}
/** A small picture of a page. It is drawn when it comes into view. */
export const Thumb: React.FC<{ doc: Pdf; page: number; turn?: number }> = ({ doc, page, turn = 0 }) => {
  const own = useRef<HTMLCanvasElement>(null), [near, setNear] = useState(false), [ready, setReady] = useState(false);
  useEffect(() => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); o.disconnect(); } }, { rootMargin: '300px' }); o.observe(own.current!); return () => o.disconnect(); }, []);
  useEffect(() => { if (!near) return; let off = false; setReady(false); void soon(async () => { if (off || !own.current) return; const wide = 110 * Math.min(2, devicePixelRatio || 1); await paintPage(doc, page + 1, own.current, wide, wide * 1.3); if (!off) setReady(true); }); return () => { off = true; }; }, [near, doc, page]);
  return <canvas ref={own} className="pg-thumb" data-ready={ready || undefined} width={85} height={120} style={turn ? { rotate: `${turn}deg`, ...(turn % 180 && { scale: '0.72' }) } : undefined} />;
};

export interface Tile { /** The page of the PDF it shows. */ page: number; turn?: number; key?: string }
/** The pages of a PDF, to tap or to drag. */
export const Grid: React.FC<{ doc: Pdf; tiles: Tile[]; picked?: Set<number>; onPick?: (at: number, more: boolean) => void; /** What a picked page gets: a tick, a cross, or nothing. */ sign?: 'tick' | 'cross'; onMove?: (from: number, to: number) => void }> = ({ doc, tiles, picked, onPick, sign = 'tick', onMove }) => {
  const { t } = useI18n(), box = useRef<HTMLDivElement>(null), drag = useRef<{ at: number; x: number; y: number; on: boolean; timer: number } | null>(null), [held, setHeld] = useState(-1), done = useRef(false);
  // While a page is held, the list must not scroll away under the finger.
  useEffect(() => { const el = box.current!, stop = (e: TouchEvent) => { if (drag.current?.on) e.preventDefault(); }; el.addEventListener('touchmove', stop, { passive: false }); return () => { el.removeEventListener('touchmove', stop); clearTimeout(drag.current?.timer); }; }, []);
  const down = (e: React.PointerEvent, at: number) => { done.current = false; if (!onMove || e.button) return; const el = e.currentTarget as HTMLElement, d = { at, x: e.clientX, y: e.clientY, on: false, timer: 0 }; drag.current = d; const id = e.pointerId; if (e.pointerType === 'touch') d.timer = window.setTimeout(() => { if (drag.current === d) { d.on = true; setHeld(d.at); try { el.setPointerCapture(id); } catch { /* it was let go */ } } }, 260); else el.setPointerCapture(id); };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return; const far = Math.hypot(e.clientX - d.x, e.clientY - d.y); if (!d.on) { if (far < 7) return; if (e.pointerType === 'touch') { clearTimeout(d.timer); drag.current = null; return; } d.on = true; setHeld(d.at); }
    done.current = true; const b = box.current!, r = b.getBoundingClientRect(); if (e.clientY < r.top + 34) b.scrollTop -= 14; else if (e.clientY > r.bottom - 34) b.scrollTop += 14;
    const over = document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest<HTMLElement>('.pg-page')).find((x) => x && b.contains(x)), to = over ? Number(over.dataset.at) : -1; if (to >= 0 && to !== d.at) { onMove!(d.at, to); d.at = to; setHeld(to); }
  };
  const up = () => { if (drag.current) clearTimeout(drag.current.timer); drag.current = null; setHeld(-1); };
  return <div ref={box} className={`pg${onMove ? ' is-moving' : ''}`} role="group" aria-label={t('sm.the-pages')}>
    {tiles.map((x, at) => <button key={x.key ?? x.page} type="button" className="pg-page" data-at={at} data-held={held === at || undefined} aria-pressed={onPick ? !!picked?.has(at) : undefined} disabled={!onPick} data-sign={sign} aria-label={t('pdf.pageN', { number: x.page + 1 })} onContextMenu={onMove ? (e) => e.preventDefault() : undefined} onClick={(e) => { if (done.current) { done.current = false; return; } onPick?.(at, e.shiftKey); }} onPointerDown={(e) => down(e, at)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <span className="pg-sheet"><Thumb doc={doc} page={x.page} turn={x.turn} />{picked?.has(at) && (sign === 'cross' ? <i className="pg-cross" /> : <i className="pg-tick"><IconCheck size={15} stroke={3} /></i>)}</span><small>{x.page + 1}</small></button>)}
  </div>;
};
