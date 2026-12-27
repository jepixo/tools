import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { useI18n } from '../../../i18n';
import { rasterPage } from '../../../studio/render';
import type { Doc, Page } from './from';

/** One page. It is drawn when it comes near, as sharp as it is shown, and let go of when it is far away. */
const Sheet: React.FC<{ doc: Doc; page: Page; w: number; no: number; box: React.RefObject<HTMLDivElement | null> }> = ({ doc, page, w, no, box }) => {
  const own = useRef<HTMLDivElement>(null), [near, setNear] = useState(false), { t } = useI18n(), h = (w * page.h) / page.w;
  useEffect(() => { const o = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { root: box.current, rootMargin: '900px 0px' }); o.observe(own.current!); return () => o.disconnect(); }, []);
  useEffect(() => {
    const el = own.current!; if (!near) { el.replaceChildren(); return; } let off = false;
    const wait = setTimeout(() => void rasterPage(page, doc.fields, Math.min((w * Math.min(2, devicePixelRatio || 1)) / page.w, 6000 / Math.max(page.w, page.h))).then((c) => { if (off) return; c.setAttribute('role', 'img'); c.setAttribute('aria-label', t('sm.page', { n: no })); el.replaceChildren(c); }).catch((e) => console.warn(e)), el.firstChild ? 160 : 0);
    return () => { off = true; clearTimeout(wait); };
  }, [near, w, page, doc]);
  return <div ref={own} className="pap-page" data-page={page.id} style={{ width: w, height: h }} />;
};

/** Pages under one another, to scroll through and look closer at. */
export const Pages: React.FC<{ doc: Doc; pages: Page[]; onPage?: (id: string) => void }> = ({ doc, pages, onPage }) => {
  const { t } = useI18n(), box = useRef<HTMLDivElement>(null), [zoom, setZoom] = useState(1), [room, setRoom] = useState(0), [at, setAt] = useState(0);
  useEffect(() => { const o = new ResizeObserver(([e]) => setRoom(e.contentRect.width)); o.observe(box.current!); return () => o.disconnect(); }, []);
  useEffect(() => { setAt(0); box.current?.scrollTo(0, 0); }, [doc]);
  const wide = Math.max(...pages.map((p) => p.w)), k = room ? Math.min(room / wide, wide < 300 ? 3 : 1.6) * zoom : 0;
  const see = () => { const b = box.current!, mid = b.scrollTop + b.clientHeight * 0.4, l = [...b.children] as HTMLElement[]; let i = l.findIndex((x) => x.offsetTop + x.offsetHeight >= mid); if (i < 0) i = l.length - 1; if (i !== at) { setAt(i); onPage?.(pages[i].id); } };
  const go = (i: number) => { const x = box.current!.children[Math.max(0, Math.min(pages.length - 1, i))] as HTMLElement; box.current!.scrollTo({ top: x.offsetTop - 8, behavior: Math.abs(i - at) > 3 ? 'auto' : 'smooth' }); };
  return (
    <div className="pap-view">
      <div className="pap-bar">
        {pages.length > 1 && <><button type="button" aria-label={t('sm.before')} disabled={!at} onClick={() => go(at - 1)}><ChevronLeft size={17} /></button><span role="status">{t('sm.page-of', { n: at + 1, count: pages.length })}</span><button type="button" aria-label={t('sm.next')} disabled={at >= pages.length - 1} onClick={() => go(at + 1)}><ChevronRight size={17} /></button></>}
        <span className="pap-gap" /><button type="button" aria-label={t('sm.smaller')} disabled={zoom <= 0.25} onClick={() => setZoom((z) => Math.max(0.25, z / 1.25))}><ZoomOut size={17} /></button><button type="button" className="pap-zoom" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button><button type="button" aria-label={t('sm.larger')} disabled={zoom >= 5} onClick={() => setZoom((z) => Math.min(5, z * 1.25))}><ZoomIn size={17} /></button>
      </div>
      <div ref={box} className="pap-pages" tabIndex={0} role="region" aria-label={t('sm.the-pages')} onScroll={see}>{k > 0 && pages.map((p, i) => <Sheet key={p.id} doc={doc} page={p} w={Math.max(8, Math.floor(p.w * k))} no={i + 1} box={box} />)}</div>
    </div>
  );
};
