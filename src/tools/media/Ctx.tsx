import React, { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { IconCheck, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { cx } from '../../ui';
import { guard } from './guard';
import { carryIn } from './carry';

/** One line of a right-click menu. `more` opens another list in its place. */
export interface Act { name: string; icon?: React.ReactNode; keys?: string; on?: boolean; off?: boolean; bad?: boolean; hue?: string; run?: () => void; more?: () => Acts }
/** Text alone is a heading, `null` a line between groups. */
export type Acts = (Act | string | null | false | undefined)[];
type Open = { x: number; y: number; title?: string; acts: Acts; from: Element | null };

let now: Open | null = null, touching = false, held = false, moving = false; const hear = new Set<() => void>();
const show = (o: Open | null) => { now = o; hear.forEach((f) => f()); };
export const closeMenu = () => { if (now) show(null); };
/** Something is being dragged. A slow finger must not get a menu in the middle of that. */
export const carried = () => { moving = true; };
let shutBy = -1;
/** Whether this press only closes a menu, or is about to. */
export const onlyShuts = (e: { timeStamp: number }) => e.timeStamp === shutBy || !!document.querySelector('[popover]:popover-open');
if (typeof window !== 'undefined') window.addEventListener('pointerdown', () => { moving = false; }, true);
/** Opens a menu where the pointer is. */
export function openMenu(e: { clientX: number; clientY: number; preventDefault: () => void; stopPropagation: () => void }, acts: Acts, title?: string) {
  e.preventDefault(); e.stopPropagation(); if (moving && touching) return; if (touching) held = true; if (acts.some((a) => a && typeof a === 'object')) show({ x: e.clientX, y: e.clientY, acts, title, from: document.activeElement });
}
const typing = (el: EventTarget | null) => el instanceof Element && !!el.closest('input:not([type=range]):not([type=checkbox]), textarea, select, [contenteditable]');
/** Gives a thing its own menu. Text being typed keeps the browser's. */
/** The name of a track fills most of its head, so it only counts as a text field while it is being changed. */
const named = (el: EventTarget | null) => el instanceof Element && el.matches('.ms-head input, .au-strip header input') && el !== document.activeElement;
export const menu = (acts: () => Acts, title?: string) => ({ onContextMenu: (e: React.MouseEvent) => { if (e.defaultPrevented || (typing(e.target) && !named(e.target))) return; openMenu(e, acts(), title); } });

/** Shows the menu, and makes a long press open it where the phone does not do so itself. One is enough for a studio. */
export const MenuHost: React.FC = () => {
  const open = useSyncExternalStore((f) => { hear.add(f); return () => hear.delete(f); }, () => now), ref = useRef<HTMLDivElement>(null), [path, setPath] = useState<{ name: string; acts: Acts }[]>([]);
  useEffect(() => { setPath([]); }, [open]);
  useLayoutEffect(() => {
    const el = ref.current!; if (!open) { if (el.matches(':popover-open')) el.hidePopover(); return; } if (!el.matches(':popover-open')) el.showPopover();
    el.style.left = el.style.top = '0px'; // where it was before may have squeezed it
    const w = el.offsetWidth, h = el.offsetHeight, x = open.x + w > innerWidth - 8 ? Math.max(8, Math.min(open.x, innerWidth - 8) - w) : Math.max(8, open.x), y = open.y + h > innerHeight - 8 ? Math.max(8, Math.min(open.y - h, innerHeight - h - 8) > 8 && open.y - h > 8 ? open.y - h : innerHeight - h - 8) : Math.max(8, open.y);
    el.style.left = `${x}px`; el.style.top = `${y}px`; el.dataset.placed = ''; el.focus({ preventScroll: true });
  }, [open, path]);
  useEffect(() => {
    if (!open) return; const out = (e: Event) => { if (!ref.current?.contains(e.target as Node)) { shutBy = e.timeStamp; closeMenu(); } }, shut = () => closeMenu();
    window.addEventListener('pointerdown', out, true); window.addEventListener('wheel', out, true); window.addEventListener('blur', shut); window.addEventListener('resize', shut);
    return () => { window.removeEventListener('pointerdown', out, true); window.removeEventListener('wheel', out, true); window.removeEventListener('blur', shut); window.removeEventListener('resize', shut); };
  }, [open]);
  useEffect(() => () => { now = null; }, []); useEffect(() => { const root = ref.current!.closest('.ms') as HTMLElement | null; return root ? carryIn(root) : undefined; }, []); useEffect(() => { const root = ref.current!.closest('.ms') as HTMLElement | null; return root ? guard(root) : undefined; }, []);
  useEffect(() => {
    const root = ref.current!.closest('.ms') as HTMLElement | null; if (!root) return; let timer = 0, at = { x: 0, y: 0 }, id = 0, el: Element | null = null;
    const stop = () => clearTimeout(timer), key = (e: PointerEvent) => { if (e.pointerType === 'touch') id = e.pointerId; };
    const down = (e: TouchEvent) => {
      stop(); touching = true; held = false; el = e.target as Element; if (e.touches.length > 1 || (typing(el) && !named(el))) return; const t = e.touches[0]; at = { x: t.clientX, y: t.clientY };
      timer = window.setTimeout(() => { if (!held && el?.isConnected) el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: at.x, clientY: at.y })); if (held) { navigator.vibrate?.(12); el?.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: id, pointerType: 'touch' })); } }, 520);
    };
    const move = (e: TouchEvent) => { const t = e.touches[0]; if (Math.hypot(t.clientX - at.x, t.clientY - at.y) > 9) stop(); };
    // Lifting the finger after a long press must not also press what is under it.
    const up = (e: TouchEvent) => { stop(); if (held) e.preventDefault(); if (!e.touches.length) { touching = false; held = false; } };
    const right = (e: MouseEvent) => { if (e.button === 2 && named(e.target)) e.preventDefault(); }; root.addEventListener('mousedown', right, true); root.addEventListener('pointerdown', key, true); root.addEventListener('touchstart', down, { passive: true }); root.addEventListener('touchmove', move, { passive: true }); root.addEventListener('touchend', up, { passive: false }); root.addEventListener('touchcancel', up);
    return () => { stop(); root.removeEventListener('mousedown', right, true); root.removeEventListener('pointerdown', key, true); root.removeEventListener('touchstart', down); root.removeEventListener('touchmove', move); root.removeEventListener('touchend', up); root.removeEventListener('touchcancel', up); };
  }, []);
  const last = path.at(-1), acts = last?.acts ?? open?.acts ?? [], some = acts.some((a) => a && typeof a === 'object' && a.on !== undefined), pics = acts.some((a) => a && typeof a === 'object' && (a.icon || a.hue));
  const step = (by: number) => { const l = [...ref.current!.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')], i = l.indexOf(document.activeElement as HTMLButtonElement); l[(i < 0 ? (by > 0 ? 0 : l.length - 1) : i + by + l.length) % l.length]?.focus(); };
  return (
    <div ref={ref} popover="manual" role="menu" tabIndex={-1} aria-label={open?.title ?? 'Menu'} className="pn-pop is-ctx" onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); }} onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => { e.stopPropagation(); const f = { Escape: closeMenu, Tab: closeMenu, ArrowDown: () => step(1), ArrowUp: () => step(-1), ArrowLeft: () => setPath((p) => p.slice(0, -1)), ArrowRight: () => { const b = document.activeElement as HTMLElement; if (b.dataset.more) b.click(); } }[e.key]; if (f) { e.preventDefault(); f(); if (e.key === 'Escape' && open?.from instanceof HTMLElement) open.from.focus({ preventScroll: true }); } }}>
      {last ? <button type="button" className="is-back" onClick={() => setPath((p) => p.slice(0, -1))}><IconChevronLeft size={17} />{last.name}</button> : open?.title && <h4 className="is-title">{open.title}</h4>}
      {acts.map((a, i) => (!a ? (a === null && <hr key={i} />) : typeof a === 'string' ? <h4 key={i}>{a}</h4> : (
        <button key={i} type="button" role={a.on === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={a.on} disabled={a.off} data-more={a.more ? 'yes' : undefined} className={cx(a.bad && 'is-bad')} onClick={() => { if (a.more) { setPath((p) => [...p, { name: a.name, acts: a.more!() }]); return; } closeMenu(); if (open?.from instanceof HTMLElement && open.from.isConnected) open.from.focus({ preventScroll: true }); a.run?.(); }}>
          {some && <span className="is-tick">{a.on && <IconCheck size={16} stroke={2.8} />}</span>}{a.hue ? <i className="is-dot" style={{ background: a.hue }} /> : a.icon ?? (pics && <span className="is-gap" />)}<span>{a.name}</span>{a.keys && <kbd>{a.keys}</kbd>}{a.more && <IconChevronRight size={15} className="is-more" />}
        </button>)))}
    </div>
  );
};
