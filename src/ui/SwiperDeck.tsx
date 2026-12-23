import React, { useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { D, easeOut, tween } from './motion';

export interface SwiperHandle { swipe: () => void; unswipe: () => void; setCard: (i: number) => void }
export interface DeckCard { key: string; label: string; node: React.ReactNode }

/**
 * appinio_swiper 2.1.1 with Billblaze's settings: one background card at scale 1 offset (4,4),
 * looping, 220ms, threshold 50. Rotation follows drag distance / window width and pivots on
 * the point that was grabbed; grabbing the lower half inverts it.
 */
export const SwiperDeck = React.forwardRef<SwiperHandle, {
  cards: DeckCard[]; index: number; onIndex: (i: number) => void; maxAngle?: number; threshold?: number; ms?: number; offset?: number;
}>(({ cards, index, onIndex, maxAngle = 50, threshold = 50, ms = 220, offset = 4 }, ref) => {
  const n = cards.length;
  const i = ((index % n) + n) % n;
  const front = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const st = useRef({ x: 0, y: 0, inv: 1, busy: false, drag: null as null | { id: number; x: number; y: number }, stop: () => {} });
  const history = useRef<{ i: number; dx: number; dy: number }[]>([]);
  const enter = useRef<{ dx: number; dy: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const paint = (x: number, y: number) => {
    const s = st.current; s.x = x; s.y = y;
    const W = window.innerWidth, H = window.innerHeight;
    const deg = Math.max(-maxAngle, Math.min(maxAngle, s.inv * maxAngle * (x / W)));
    if (front.current) front.current.style.transform = x || y ? `translate(${x}px,${y}px) rotate(${deg}deg)` : '';
    const lift = Math.min(1, Math.max(Math.abs(x) / W, Math.abs(y) / H));
    if (back.current) back.current.style.transform = `translate(${offset * (1 - lift)}px,${offset * (1 - lift)}px)`;
  };
  const run = (tx: number, ty: number, done?: () => void) => {
    const s = st.current; const { x, y } = s; s.stop(); s.busy = true;
    s.stop = tween(ms, (t) => t, (v) => paint(x + (tx - x) * v, y + (ty - y) * v), () => { s.busy = false; done?.(); });
  };
  const fly = (dx: number, dy: number) => {
    if (n < 2) return run(0, 0);
    history.current.push({ i, dx, dy });
    run(dx * window.innerWidth, dy * window.innerHeight, () => onIndex((i + 1) % n));
  };
  const unswipe = () => {
    if (n < 2 || st.current.busy) return;
    const last = history.current.pop();
    enter.current = last ?? { dx: 1, dy: 0 };
    onIndex(last?.i ?? (i - 1 + n) % n);
  };
  useImperativeHandle(ref, () => ({ swipe: () => !st.current.busy && fly(1, 0), unswipe, setCard: onIndex }));

  // A new front card starts at rest, or flies back in after an unswipe.
  useLayoutEffect(() => {
    st.current.stop(); st.current.busy = false; st.current.inv = 1;
    if (enter.current) {
      const e = enter.current; enter.current = null;
      paint(e.dx * window.innerWidth, e.dy * window.innerHeight);
      const s = st.current; const { x, y } = s;
      s.busy = true;
      s.stop = tween(ms, easeOut, (v) => paint(x * (1 - v), y * (1 - v)), () => { s.busy = false; paint(0, 0); });
    } else paint(0, 0);
    if (front.current) front.current.scrollTop = 0;
  }, [cards[i]?.key]);

  if (!n) return null;
  const end = (e: React.PointerEvent) => {
    const s = st.current;
    if (!s.drag || s.drag.id !== e.pointerId) return;
    s.drag = null; setDragging(false);
    if (Math.abs(s.x) < threshold && Math.abs(s.y) < threshold) run(0, 0, () => paint(0, 0));
    else if (Math.abs(s.x) >= Math.abs(s.y)) fly(Math.sign(s.x), 0);
    else fly(0, Math.sign(s.y));
  };
  return (
    <div className="deck" style={{ '--off': `${offset}px` } as React.CSSProperties}>
      {n > 1 && <div ref={back} className="deck-card deck-back" aria-hidden><div className="deck-ghost">{cards[(i + 1) % n].label}</div></div>}
      <div ref={front} className={`deck-card${dragging ? ' is-drag' : ''}`} role="group" aria-label={cards[i].label}>
        <div
          className="deck-grip"
          onPointerDown={(e) => {
            if (n < 2 || st.current.busy || (e.target as HTMLElement).closest('button')) return;
            const r = front.current!.getBoundingClientRect();
            const px = e.clientX - r.left, py = e.clientY - r.top;
            front.current!.style.transformOrigin = `${px}px ${py}px`;
            st.current.inv = py > r.height / 2 ? -1 : 1;
            st.current.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId); setDragging(true);
          }}
          onPointerMove={(e) => { const d = st.current.drag; if (d && d.id === e.pointerId) paint(e.clientX - d.x, e.clientY - d.y); }}
          onPointerUp={end} onPointerCancel={end}
        >
          {n > 1 && <><span className="deck-bar" /><span className="deck-dots">{cards.map((c, k) => (
            <button key={c.key} type="button" className={k === i ? 'on' : ''} aria-label={c.label} data-tip={c.label} onClick={() => onIndex(k)} />
          ))}</span></>}
        </div>
        <div className="deck-body">{cards[i].node}</div>
      </div>
    </div>
  );
});
SwiperDeck.displayName = 'SwiperDeck';
export const DECK_MS = D.short4;
