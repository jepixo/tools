import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { IconChevronRight } from '@tabler/icons-react';
import { cx } from './primitives';
import { D, elasticOut, tween } from './motion';

/* ---------- Tooltips: one delegated listener, styled like cutom_toolbar_tooltip.dart ---------- */
export const TooltipHost: React.FC = () => {
  const [tip, setTip] = useState<{ text: string; x: number; y: number; side: 'nav' | 'right' | 'top' | 'bottom' } | null>(null);
  useEffect(() => {
    let cur: Element | null = null;
    const show = (e: Event) => {
      // Touch has no hover, and focus that came from a click should not bring the tip back.
      if (e.type === 'focusin' ? !(e.target as Element).matches?.(':focus-visible') : (e as PointerEvent).pointerType === 'touch') return;
      const el = (e.target as Element)?.closest?.('[data-tip]') ?? null;
      if (el === cur) return;
      cur = el;
      const text = el?.getAttribute('data-tip');
      if (!el || !text) return setTip(null);
      const r = el.getBoundingClientRect();
      const side = el.closest('[data-tip-side]')?.getAttribute('data-tip-side') ?? (r.top > 60 ? 'top' : 'bottom');
      if (side === 'nav') setTip({ text, x: r.right + 7, y: r.top + r.height / 2 + 54, side });
      else if (side === 'right') setTip({ text, x: r.right + 8, y: r.top + r.height / 2, side });
      else setTip({ text, x: Math.min(innerWidth - 90, Math.max(90, r.left + r.width / 2)), y: side === 'top' ? r.top - 8 : r.bottom + 8, side: side as 'top' });
    };
    const hide = () => { cur = null; setTip(null); };
    document.addEventListener('pointerover', show); document.addEventListener('focusin', show);
    document.addEventListener('focusout', hide); document.addEventListener('pointerdown', hide, true); window.addEventListener('blur', hide); window.addEventListener('hashchange', hide);
    return () => {
      document.removeEventListener('pointerover', show); document.removeEventListener('focusin', show);
      document.removeEventListener('focusout', hide); document.removeEventListener('pointerdown', hide, true); window.removeEventListener('blur', hide); window.removeEventListener('hashchange', hide);
    };
  }, []);
  return tip ? createPortal(<div className={`tip tip-${tip.side}`} role="tooltip" style={{ left: tip.x, top: tip.y }}>{tip.text}</div>, document.body) : null;
};

/* ---------- Context menu: flutter_context_menu, scale 0.8 to 1 in 60ms from its spawn corner ---------- */
export type MenuEntry =
  | { header: string } | { divider: true }
  | { label: string; icon?: React.ReactNode; keys?: string; disabled?: boolean; danger?: boolean; items?: MenuEntry[]; run?: () => void };

const MenuList: React.FC<{ x: number; y: number; altX?: number; entries: MenuEntry[]; close: () => void; autoFocus?: boolean }> = ({ x, y, altX, entries, close, autoFocus }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y, ox: 'left', oy: 'top' });
  const [sub, setSub] = useState<{ i: number; x: number; altX: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const r = ref.current!; const w = r.offsetWidth, h = r.offsetHeight;
    const fx = x + w > innerWidth - 8, fy = y + h > innerHeight - 8;
    setPos({ x: Math.max(8, fx ? (altX ?? x) - w : x), y: Math.max(8, fy ? Math.max(8, innerHeight - 8 - h) : y), ox: fx ? 'right' : 'left', oy: fy ? 'bottom' : 'top' });
    if (autoFocus) r.querySelector<HTMLElement>('button:not(:disabled)')?.focus({ preventScroll: true });
  }, []);
  const key = (e: React.KeyboardEvent) => {
    const items = [...ref.current!.querySelectorAll<HTMLElement>(':scope > button:not(:disabled)')];
    const at = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); items[(at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus(); }
  };
  return (
    <>
      <div ref={ref} className="ctx" role="menu" onKeyDown={key} style={{ left: pos.x, top: pos.y, transformOrigin: `${pos.oy} ${pos.ox}` }}>
        {entries.map((e, i) => 'divider' in e ? <hr key={i} /> : 'header' in e ? <div key={i} className="ctx-head">{e.header}</div> : (
          <button
            key={i} type="button" role="menuitem" disabled={e.disabled} aria-haspopup={e.items ? 'menu' : undefined}
            className={cx(e.danger && 'danger', sub?.i === i && 'open')}
            onPointerEnter={(ev) => { const r = ev.currentTarget.getBoundingClientRect(); setSub(e.items ? { i, x: r.right + 4, altX: r.left - 4, y: r.top - 4 } : null); }}
            onClick={(ev) => { if (e.items) { const r = ev.currentTarget.getBoundingClientRect(); setSub({ i, x: r.right + 4, altX: r.left - 4, y: r.top - 4 }); } else { close(); e.run?.(); } }}
          >
            <span className="ctx-ico">{e.icon}</span><span className="ctx-label">{e.label}</span>
            {e.items ? <IconChevronRight size={13} /> : e.keys ? <kbd>{e.keys}</kbd> : null}
          </button>
        ))}
      </div>
      {sub && <MenuList key={sub.i} x={sub.x} altX={sub.altX} y={sub.y} entries={(entries[sub.i] as { items: MenuEntry[] }).items} close={close} />}
    </>
  );
};
export const ContextMenu: React.FC<{ x: number; y: number; entries: MenuEntry[]; onClose: () => void }> = ({ x, y, entries, onClose }) => {
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', k, true);
    return () => { window.removeEventListener('keydown', k, true); back?.focus?.({ preventScroll: true }); };
  }, []);
  return createPortal(
    <div className="ctx-layer" onPointerDown={(e) => e.target === e.currentTarget && onClose()} onContextMenu={(e) => { e.preventDefault(); onClose(); }}>
      <MenuList x={x} y={y} entries={entries} close={onClose} autoFocus />
    </div>, document.body);
};

/* ---------- Pie menu: pie_menu 3.2.7. Buttons burst from the centre on a 1s elasticOut ---------- */
export interface PieAction { key: string; label: string; icon?: React.ReactNode; run: () => void }
export const PieButton: React.FC<{ actions: PieAction[]; radius?: number; size?: number; label: string; className?: string; children: React.ReactNode }> = ({ actions, radius = 78, size = 52, label, className, children }) => {
  const btn = useRef<HTMLButtonElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  const [hover, setHover] = useState('');
  const [tilt, setTilt] = useState('');
  const open = () => {
    const r = btn.current!.getBoundingClientRect(); const m = radius + size / 2 + 8;
    setAt({ x: Math.min(innerWidth - m, Math.max(m, r.left + r.width / 2)), y: Math.min(innerHeight - m, Math.max(m, r.top + r.height / 2)) }); setHover('');
  };
  useEffect(() => {
    if (!at) return;
    const els = [...layer.current!.querySelectorAll<HTMLElement>('.pie-btn')];
    const stop = tween(D.extralong4, elasticOut, (v) => els.forEach((el, i) => {
      const a = (i / els.length) * Math.PI * 2 - Math.PI / 2;
      el.style.transform = `translate(-50%,-50%) translate(${Math.cos(a) * radius * v}px, ${Math.sin(a) * radius * v}px)`;
    }));
    els[0]?.focus({ preventScroll: true });
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); setAt(null); btn.current?.focus(); }
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); e.stopPropagation(); els[(els.indexOf(document.activeElement as HTMLElement) + d + els.length) % els.length].focus(); }
    };
    window.addEventListener('keydown', k, true);
    return () => { stop(); window.removeEventListener('keydown', k, true); };
  }, [at]);
  return (
    <>
      <button
        ref={btn} type="button" aria-label={label} aria-haspopup="menu" className={cx('pie-child', className)} style={{ transform: tilt }}
        onPointerDown={(e) => {
          const r = e.currentTarget.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
          setTilt(`perspective(${Math.max(r.width, r.height) * 2}px) rotateX(${-py * 18}deg) rotateY(${px * 18}deg) scale(0.95)`);
        }}
        onPointerUp={() => setTilt('')} onPointerLeave={() => setTilt('')} onClick={open} onContextMenu={(e) => { e.preventDefault(); open(); }}
      >{children}</button>
      {at && createPortal(
        <div ref={layer} className="pie-layer" role="menu" aria-label={label} onPointerDown={(e) => e.target === e.currentTarget && setAt(null)}>
          <div className="pie-name" style={{ left: at.x, top: at.y }}>{hover}</div>
          {actions.map((a) => (
            <button key={a.key} type="button" role="menuitem" className="pie-btn" style={{ left: at.x, top: at.y, width: size, height: size }}
              onPointerEnter={() => setHover(a.label)} onFocus={() => setHover(a.label)} aria-label={a.label}
              onClick={() => { setAt(null); a.run(); btn.current?.focus(); }}><span>{a.icon ?? a.label}</span></button>
          ))}
        </div>, document.body)}
    </>
  );
};

/* ---------- Toasts: runWithToastOverlay(), plus the stacked bars from custom_toast.dart ---------- */
type Toast = { id: number; text: string; kind: 'busy' | 'ok' | 'bad' | 'info' };
let toasts: Toast[] = []; let seq = 0;
const subs = new Set<() => void>();
const push = () => subs.forEach((f) => f());
const drop = (id: number) => { toasts = toasts.filter((t) => t.id !== id); push(); };
export function toast(text: string, kind: Toast['kind'] = 'info', ms = 2600) {
  const id = ++seq; toasts = [...toasts.filter((t) => t.kind === 'busy' || t.text !== text), { id, text, kind }].slice(-4); push(); // the same note twice replaces itself
  if (kind !== 'busy') window.setTimeout(() => drop(id), ms);
  return { done: (t: string, k: 'ok' | 'bad' = 'ok') => { toasts = toasts.map((x) => (x.id === id ? { ...x, text: t, kind: k } : x)); push(); window.setTimeout(() => drop(id), k === 'bad' ? 5000 : 2000); } };
}
/** Shows progress, then success or the real failure reason. */
export async function withToast<T>(busy: string, ok: string, fail: string, fn: () => Promise<T>): Promise<T | undefined> {
  const t = toast(busy, 'busy');
  try { const r = await fn(); t.done(ok); return r; }
  catch (e) { console.error(e); t.done(`${fail} ${e instanceof Error ? e.message : ''}`.trim(), 'bad'); return undefined; }
}
export const ToastHost: React.FC = () => {
  const [, r] = useState(0);
  useEffect(() => { const f = () => r((v) => v + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return createPortal(<div className="toasts" aria-live="polite">{toasts.map((t, i) => (
    <div key={t.id} className={`toast ${t.kind}`} style={{ '--k': toasts.length - 1 - i } as React.CSSProperties}>{t.kind === 'busy' && <span className="spin" />}{t.text}</div>
  ))}</div>, document.body);
};
