import { useLayoutEffect, useRef, useState } from 'react';
import { reducedMotion } from '../../ui';
export interface Drop { id: string; where: 'before' | 'after' | 'inside' }
/** Pointer drag for list rows. Rows carry `data-row`; `data-into` rows accept drops inside. Rows glide to their new place (FLIP). */
export function useReorder(onDrop: (id: string, to: Drop) => void) {
  const box = useRef<HTMLDivElement>(null), was = useRef(new Map<string, number>()), [drag, setDrag] = useState<{ id: string; dy: number } | null>(null), [over, setOver] = useState<Drop | null>(null); const st = useRef<{ id: string; y: number; go: boolean; over: Drop | null } | null>(null);
  useLayoutEffect(() => {
    if (!box.current || drag) return; const now = new Map<string, number>();
    box.current.querySelectorAll<HTMLElement>('[data-row]').forEach((el) => { const id = el.dataset.row!, y = el.offsetTop; now.set(id, y); const o = was.current.get(id); if (o !== undefined && Math.abs(o - y) > 1 && !reducedMotion()) el.animate([{ transform: `translateY(${o - y}px)` }, { transform: 'none' }], { duration: 250, easing: 'cubic-bezier(.25,.1,.25,1)' }); }); was.current = now;
  });
  const row = (id: string) => ({
    'data-row': id, className: `${drag?.id === id ? 'is-drag' : ''}${over?.id === id ? ` drop-${over.where}` : ''}`, style: drag?.id === id ? { transform: `translateY(${drag.dy}px)` } : undefined,
    onPointerDown: (e: React.PointerEvent) => { if (e.button || (e.target as Element).closest('input,[data-nodrag]')) return; st.current = { id, y: e.clientY, go: false, over: null }; if (e.pointerType === 'mouse') e.currentTarget.setPointerCapture(e.pointerId); },
    onPointerMove: (e: React.PointerEvent) => {
      const s = st.current; if (!s || s.id !== id) return; const dy = e.clientY - s.y; if (!s.go) { if (Math.abs(dy) < 5) return; s.go = true; } setDrag({ id, dy }); const list = box.current!, lr = list.getBoundingClientRect(); if (e.clientY < lr.top + 30) list.scrollTop -= 8; else if (e.clientY > lr.bottom - 30) list.scrollTop += 8;
      let hit: Drop | null = null; for (const el of list.querySelectorAll<HTMLElement>('[data-row]')) { if (el.dataset.row === id) continue; const r = el.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom + 6) continue; const k = (e.clientY - r.top) / r.height; hit = { id: el.dataset.row!, where: 'into' in el.dataset && k > 0.28 && k < 0.72 ? 'inside' : k < 0.5 ? 'before' : 'after' }; } s.over = hit; setOver(hit);
    },
    onPointerUp: () => { const s = st.current; st.current = null; if (s?.go) { if (s.over) onDrop(s.id, s.over); setDrag(null); setOver(null); } }, onPointerCancel: () => { st.current = null; setDrag(null); setOver(null); },
  });
  return { box, row, dragging: !!drag };
}
