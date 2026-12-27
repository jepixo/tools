import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize, Play, X } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import { useI18n } from '../../../i18n';
import type { ToolContextProps } from '../../../types/tool';
import { printable } from '../../../studio/boards';
import { rasterPage } from '../../../studio/render';
import { Select } from '../../parts/Select';
import { useResult } from '../../parts/files';
import type { Doc, Page } from './from';
import { readDoc } from './paper';
import './paper.css';

/** One slide, drawn as large as its place. The one after it is made ready. */
const Slide: React.FC<{ doc: Doc; pages: Page[]; at: number; label: string }> = ({ doc, pages, at, label }) => {
  const own = useRef<HTMLDivElement>(null), had = useRef(new Map<string, Promise<HTMLCanvasElement>>()), [room, setRoom] = useState({ w: 0, h: 0 });
  useEffect(() => { const o = new ResizeObserver(([e]) => setRoom({ w: Math.round(e.contentRect.width), h: Math.round(e.contentRect.height) })); o.observe(own.current!); return () => o.disconnect(); }, []);
  useEffect(() => { had.current.clear(); }, [doc]);
  useEffect(() => {
    if (!room.w || !room.h) return; let off = false; const draw = (p?: Page) => { if (!p) return; const k = Math.min(room.w / p.w, room.h / p.h), key = `${p.id} ${k}`, l = had.current; if (!l.has(key)) { l.set(key, rasterPage(p, doc.fields, Math.min(k * Math.min(2, devicePixelRatio || 1), 5000 / Math.max(p.w, p.h)))); if (l.size > 5) l.delete(l.keys().next().value!); } return l.get(key)!.then((c) => { c.style.width = `${p.w * k}px`; c.style.height = `${p.h * k}px`; return c; }); };
    void draw(pages[at])!.then((c) => { if (off) return; c.setAttribute('role', 'img'); c.setAttribute('aria-label', label); own.current?.replaceChildren(c); void draw(pages[at + 1]); }).catch((e) => console.warn(e)); return () => { off = true; };
  }, [room, at, pages, doc]);
  return <div ref={own} className="pap-slide" />;
};

/** Shows slides or a PDF on the whole screen, with keys, clicks and swipes. */
export const PlayTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const { t } = useI18n(), file = attachedFiles[0] ?? null, [deck, setDeck] = useResult<{ doc: Doc; pages: Page[] } | null>(file, null), [err, setErr] = useResult(file, ''), [at, setAt] = useResult(file, 0), [reading, setReading] = useState(false), [big, setBig] = useState(false), [dark, setDark] = useState(false), [every, setEvery] = useState(0), [round, setRound] = useState(false), [began, setBegan] = useState(0), [, tick] = useState(0);
  const [lock, setLock] = useResult<{ again: boolean; ok: (word: string | null) => void } | null>(file, null), [word, setWord] = useState(''), stage = useRef<HTMLDivElement>(null), down = useRef<{ x: number; y: number } | null>(null), typed = useRef(''), last = (deck?.pages.length ?? 1) - 1;
  useEffect(() => {
    if (!file) return; let off = false; setErr(''); setReading(true); void (async () => { try { if (!file.size) throw new Error(t('sm.empty')); const { doc } = await readDoc(file, (again) => new Promise((ok) => { if (!off) setLock({ again, ok }); })), pages = printable(doc).filter((p) => !p.skip); if (off) return; if (!pages.length) throw new Error(t('sm.empty')); setDeck({ doc, pages }); } catch (e) { if (!off) setErr(`${file.name}: ${(e as Error).message || t('img.conversionFailed')}`); } finally { if (!off) setReading(false); } })(); return () => { off = true; };
  }, [file]);
  const go = (i: number) => { setDark(false); setAt(Math.max(0, Math.min(last, i))); }, step = (d: number) => { if (dark) return setDark(false); if (d > 0 && at >= last) { if (big && round) go(0); return; } go(at + d); };
  const start = (from: number) => { go(from); setBig(true); setBegan(Date.now()); void stage.current?.requestFullscreen?.().catch(() => { /* It fills the window instead. */ }); }, stop = () => { setBig(false); setDark(false); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); };
  useEffect(() => { const f = () => { if (!document.fullscreenElement) { setBig(false); setDark(false); } }; document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  useEffect(() => { if (big) stage.current?.focus(); }, [big]);
  useEffect(() => { if (!big) return; const id = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(id); }, [big]);
  useEffect(() => { if (!big || !every || dark || (at >= last && !round)) return; const id = setTimeout(() => step(1), every * 1000); return () => clearTimeout(id); }, [big, every, at, dark, round]);
  const keys = (e: React.KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key; if ((k === 'Enter' || k === ' ') && (e.target as Element).closest('button')) return; if (/^\d$/.test(k)) { typed.current += k; return; } const n = Number(typed.current); typed.current = ''; if (!big && [' ', 'Enter'].includes(k)) return;
    if (k === 'Enter' && n) go(n - 1); else if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter', 'n'].includes(k)) step(1); else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace', 'p'].includes(k)) step(-1); else if (k === 'Home') go(0); else if (k === 'End') go(last); else if (big && (k === 'b' || k === '.')) setDark((d) => !d); else if (big && k === 'Escape') stop(); else if (k === 'f' && !big) start(at); else return; e.preventDefault(); e.stopPropagation();
  };
  const up = (e: React.PointerEvent) => { const d = down.current; down.current = null; if (!d || (e.target as Element).closest('button')) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) return step(dx < 0 ? 1 : -1); if (!big || Math.hypot(dx, dy) > 10) return; const b = stage.current!.getBoundingClientRect(); step(e.clientX - b.left < b.width * 0.25 ? -1 : 1); };
  const past = Math.max(0, Math.floor((Date.now() - began) / 1000)), page = deck?.pages[at];
  return (
    <div className="field pap" style={{ gap: 12 }}>
      <DropZone accept=".pptx,.pptm,.ppsx,.ppsm,.potx,.potm,.ppt,.odp,.pdf" label={t('sm.drop-deck')} detail={deck ? t('sm.pages', { count: deck.pages.length }) : undefined} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {lock && <form className="field" onSubmit={(e) => { e.preventDefault(); lock.ok(word); setLock(null); setWord(''); }}><span className="field-label">{t(lock.again ? 'sm.wrong-password' : 'sm.needs-password')}</span><div className="row"><input type="password" autoComplete="off" aria-label={t('sm.password')} value={word} onChange={(e) => setWord(e.target.value)} /><button type="submit" className="btn" disabled={!word}>{t('sm.open')}</button></div></form>}
      {reading && !lock && <p className="pap-wait" role="status">{t('common.working')}</p>}
      {deck && page && <>
        <div ref={stage} className={`pap-stage${big ? ' is-big' : ''}${dark ? ' is-dark' : ''}`} tabIndex={0} role="region" aria-label={t('sm.the-slides')} onKeyDown={keys} onPointerDown={(e) => { if (!e.button) down.current = { x: e.clientX, y: e.clientY }; }} onPointerUp={up}>
          <Slide doc={deck.doc} pages={deck.pages} at={at} label={t('sm.slide', { n: at + 1 })} />
          <div className="pap-bar"><button type="button" aria-label={t('sm.before')} disabled={!at} onClick={() => step(-1)}><ChevronLeft size={17} /></button><span role="status">{t('sm.page-of', { n: at + 1, count: deck.pages.length })}</span><button type="button" aria-label={t('sm.next')} disabled={at >= last && !(big && round)} onClick={() => step(1)}><ChevronRight size={17} /></button><span className="pap-gap" />{big ? <><time>{Math.floor(past / 60)}:{String(past % 60).padStart(2, '0')}</time><button type="button" aria-label={t('sm.stop-playing')} onClick={stop}><X size={17} /></button></> : <button type="button" aria-label={t('sm.play-here')} onClick={() => start(at)}><Maximize size={16} /></button>}</div>
        </div>
        {page.notes?.trim() && <div className="pap-often"><b>{t('sm.speaker-notes')}</b><p style={{ whiteSpace: 'pre-wrap', margin: '4px 0 0' }}>{page.notes.trim()}</p></div>}
        <div className="grid-3">
          <div className="field"><span className="field-label">{t('sm.next-by-itself')}</span><Select label={t('sm.next-by-itself')} value={every} onChange={setEvery}><option value={0}>{t('sm.when-i-press')}</option>{[3, 5, 10, 20, 30, 60].map((s) => <option key={s} value={s}>{t('sm.after-seconds', { count: s })}</option>)}</Select></div>
          <label className="row" style={{ fontWeight: 600, alignSelf: 'end' }}><input type="checkbox" checked={round} onChange={(e) => setRound(e.target.checked)} /> {t('sm.over-and-over')}</label>
        </div>
      </>}
      <div className="row"><button type="button" className="btn" disabled={!deck} onClick={() => start(at)}><Play size={15} /> {t(at ? 'sm.play-from-here' : 'sm.play')}</button>{at > 0 && <button type="button" className="btn-ghost" onClick={() => start(0)}>{t('sm.from-the-start')}</button>}</div>
      <p className="pho-hint" style={{ margin: 0, fontSize: 13, opacity: .65 }}>{t('sm.play-keys')}</p>
    </div>
  );
};
