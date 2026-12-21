import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DEFAULT_PALETTE } from './palette';

export type SwipeDirection = 'left' | 'right' | 'top' | 'bottom';

export interface AppinioSwiperRef {
  swipe: (dir?: SwipeDirection) => void;
  unswipe: () => void;
  setCardIndex: (idx: number) => void;
}

export interface AppinioSwiperDeckProps {
  cards: Array<{
    key: string;
    label: string;
    accent?: string;
    content: React.ReactNode;
  }>;
  activeIndex: number;
  onIndexChange: (nextIndex: number, direction?: SwipeDirection) => void;
  backgroundCardCount?: number;
  backgroundCardOffset?: [number, number];
  maxAngle?: number;
  threshold?: number;
  durationMs?: number;
  loop?: boolean;
  allowUnSwipe?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * 1-to-1 custom React recreation of PubDev `appinio_swiper` as configured in
 * BillBlaze's `layout_designer.dart` (lines 12547, 18991, 19533, 21222, 21627).
 *
 * Drag the card from the header/handle (or any non-input area) left/right/up to
 * tilt and swipe it away; it flies off, cycles to the next card in the deck,
 * and supports unlimited unswipe back onto the stack.
 */
export const AppinioSwiperDeck = React.forwardRef<AppinioSwiperRef, AppinioSwiperDeckProps>(
  (
    {
      cards,
      activeIndex,
      onIndexChange,
      backgroundCardCount = 1,
      backgroundCardOffset = [4, 4],
      maxAngle = 32,
      threshold = 95,
      durationMs = 200,
      loop = true,
      allowUnSwipe = true,
      className = '',
      style,
    },
    ref,
  ) => {
    const count = cards.length;
    const safeIdx = count > 0 ? ((activeIndex % count) + count) % count : 0;

    const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
    const [isDragging, setIsDragging] = useState(false);
    const [flyingOut, setFlyingOut] = useState<{ x: number; y: number; rot: number } | null>(null);
    const [swipeHistory, setSwipeHistory] = useState<number[]>([]);
    const dragRef = useRef<{ startX: number; startY: number; pointerId: number } | null>(null);
    const timerRef = useRef<number | null>(null);

    useEffect(() => {
      return () => {
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      };
    }, []);

    const advanceWithDirection = useCallback(
      (dir: SwipeDirection) => {
        if (count <= 1 || flyingOut) return;
        const flyX = dir === 'left' ? -420 : dir === 'right' ? 420 : 0;
        const flyY = dir === 'top' ? -420 : dir === 'bottom' ? 420 : -40;
        const rot = dir === 'left' ? -maxAngle : dir === 'right' ? maxAngle : 0;

        setFlyingOut({ x: flyX, y: flyY, rot });
        setIsDragging(false);
        setDragOffset({ x: 0, y: 0 });

        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          setSwipeHistory((h) => [...h, safeIdx]);
          const next = loop ? (safeIdx + 1) % count : Math.min(count - 1, safeIdx + 1);
          setFlyingOut(null);
          onIndexChange(next, dir);
        }, durationMs);
      },
      [count, durationMs, flyingOut, loop, maxAngle, onIndexChange, safeIdx],
    );

    const handleUnswipe = useCallback(() => {
      if (!allowUnSwipe || count <= 1 || flyingOut) return;
      if (swipeHistory.length > 0) {
        const prev = swipeHistory[swipeHistory.length - 1];
        setSwipeHistory((h) => h.slice(0, -1));
        onIndexChange(prev, 'right');
      } else {
        const prev = (safeIdx - 1 + count) % count;
        onIndexChange(prev, 'right');
      }
    }, [allowUnSwipe, count, flyingOut, onIndexChange, safeIdx, swipeHistory]);

    useImperativeHandle(
      ref,
      () => ({
        swipe: (dir = 'right') => advanceWithDirection(dir),
        unswipe: () => handleUnswipe(),
        setCardIndex: (idx: number) => {
          setDragOffset({ x: 0, y: 0 });
          setFlyingOut(null);
          onIndexChange(((idx % count) + count) % count);
        },
      }),
      [advanceWithDirection, count, handleUnswipe, onIndexChange],
    );

    const shouldIgnoreDragStart = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const interactive = target.closest('input, textarea, select, button, [data-no-swipe="true"]');
      return Boolean(interactive);
    };

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      if (count <= 1 || flyingOut || e.button !== 0) return;
      if (shouldIgnoreDragStart(e.target)) return;
      // Prefer dragging from header handle, or allow dragging anywhere on non-interactive card chrome
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = { startX: e.clientX, startY: e.clientY, pointerId: e.pointerId };
      setIsDragging(true);
    };

    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const cur = dragRef.current;
      if (!cur || cur.pointerId !== e.pointerId) return;
      const dx = e.clientX - cur.startX;
      const dy = e.clientY - cur.startY;
      setDragOffset({ x: dx, y: dy });
    };

    const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
      const cur = dragRef.current;
      if (!cur || cur.pointerId !== e.pointerId) return;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      const dx = dragOffset.x;
      const dy = dragOffset.y;
      dragRef.current = null;
      setIsDragging(false);

      const dist = Math.hypot(dx, dy);
      if (dist >= threshold) {
        let dir: SwipeDirection = 'right';
        if (Math.abs(dx) >= Math.abs(dy)) {
          dir = dx < 0 ? 'left' : 'right';
        } else {
          dir = dy < 0 ? 'top' : 'bottom';
        }
        advanceWithDirection(dir);
      } else {
        setDragOffset({ x: 0, y: 0 });
      }
    };

    if (count === 0) return null;

    const currentCard = cards[safeIdx];
    const [offX, offY] = backgroundCardOffset;
    const dragDist = Math.abs(dragOffset.x) + Math.abs(dragOffset.y);
    const dragRatio = Math.min(1, dragDist / Math.max(1, threshold));
    const currentRotation = flyingOut
      ? flyingOut.rot
      : Math.max(-maxAngle, Math.min(maxAngle, (dragOffset.x / 220) * maxAngle));

    const bgCount = count > 1 ? Math.min(backgroundCardCount, count - 1) : 0;

    return (
      <div
        className={`bb-swiper-deck ${className}`}
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          minHeight: 0,
          paddingRight: bgCount * offX,
          paddingBottom: bgCount * offY,
          ...style,
        }}
      >
        {/* Stacked Background Cards (AppinioSwiper offset deck effect) */}
        {Array.from({ length: bgCount })
          .map((_, i) => bgCount - i)
          .map((depth) => {
            const bgCard = cards[(safeIdx + depth) % count];
            const liftFactor = depth === 1 ? dragRatio : 0;
            const tx = depth * offX * (1 - liftFactor);
            const ty = depth * offY * (1 - liftFactor);
            return (
              <div
                key={`bg-${bgCard.key}-${depth}`}
                aria-hidden
                style={{
                  position: 'absolute',
                  inset: 0,
                  right: bgCount * offX,
                  bottom: bgCount * offY,
                  transform: `translate(${tx}px, ${ty}px)`,
                  transition: isDragging ? 'none' : `transform ${durationMs}ms ease`,
                  background: DEFAULT_PALETTE.primary,
                  border: `1.5px solid ${DEFAULT_PALETTE.extras[0]}`,
                  borderRadius: 12,
                  zIndex: bgCount - depth,
                  pointerEvents: 'none',
                  opacity: depth === 1 ? 0.96 : 0.85,
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: 22,
                    borderBottom: `1px solid ${DEFAULT_PALETTE.secondary}`,
                    background: bgCard.accent ? `${bgCard.accent}22` : '#f8f9fa',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 10px',
                    fontSize: 9.5,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#6b7280',
                  }}
                >
                  Next: {bgCard.label}
                </div>
              </div>
            );
          })}

        {/* Active Top Draggable Card */}
        <div
          style={{
            position: 'relative',
            zIndex: bgCount + 2,
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            background: DEFAULT_PALETTE.primary,
            border: `1.5px solid ${DEFAULT_PALETTE.extras[0]}`,
            borderRadius: 12,
            overflow: 'hidden',
            transform: flyingOut
              ? `translate(${flyingOut.x}px, ${flyingOut.y}px) rotate(${flyingOut.rot}deg)`
              : `translate(${dragOffset.x}px, ${dragOffset.y}px) rotate(${currentRotation}deg)`,
            opacity: flyingOut ? 0 : 1,
            transition: isDragging
              ? 'none'
              : `transform ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${durationMs}ms ease`,
            boxShadow: isDragging
              ? '0 18px 34px rgba(41,49,50,0.22)'
              : '0 2px 0 rgba(41,49,50,0.08)',
            willChange: 'transform',
          }}
        >
          {/* Card Drag Handle Bar (grab & swipe away!) */}
          {count > 1 && (
            <div
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={finishDrag}
              onPointerCancel={finishDrag}
              title="Drag card left/right/up to swipe to next inspector card"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                padding: '5px 9px',
                borderBottom: `1.5px solid ${DEFAULT_PALETTE.extras[0]}`,
                background: currentCard.accent ? `${currentCard.accent}1f` : '#f3f4f6',
                cursor: isDragging ? 'grabbing' : 'grab',
                userSelect: 'none',
                touchAction: 'none',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                <span
                  style={{
                    width: 24,
                    height: 4,
                    borderRadius: 999,
                    background: DEFAULT_PALETTE.extras[0],
                    opacity: 0.35,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.07em',
                    color: DEFAULT_PALETTE.extras[0],
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {currentCard.label}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                {cards.map((c, idx) => (
                  <button
                    key={c.key}
                    type="button"
                    title={`Switch to ${c.label}`}
                    onClick={() => onIndexChange(idx)}
                    style={{
                      width: idx === safeIdx ? 14 : 6,
                      height: 6,
                      borderRadius: 999,
                      border: `1px solid ${DEFAULT_PALETTE.extras[0]}`,
                      background:
                        idx === safeIdx
                          ? currentCard.accent || DEFAULT_PALETTE.tertiary
                          : '#ffffff',
                      padding: 0,
                      cursor: 'pointer',
                      transition: 'width 150ms ease',
                    }}
                  />
                ))}
                {allowUnSwipe && (
                  <button
                    type="button"
                    title="Unswipe previous card"
                    onClick={handleUnswipe}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 18,
                      height: 18,
                      borderRadius: 5,
                      border: `1px solid ${DEFAULT_PALETTE.extras[0]}`,
                      background: '#ffffff',
                      color: DEFAULT_PALETTE.extras[0],
                      padding: 0,
                      marginLeft: 2,
                      cursor: 'pointer',
                    }}
                  >
                    <RotateCcw size={10} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Swipe hint badge when dragging */}
          {isDragging && dragDist > 18 && (
            <div
              style={{
                position: 'absolute',
                top: 34,
                right: 10,
                zIndex: 10,
                background:
                  dragRatio >= 1 ? DEFAULT_PALETTE.tertiary : DEFAULT_PALETTE.extras[0],
                color: '#ffffff',
                fontSize: 9.5,
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                padding: '2px 7px',
                borderRadius: 999,
                pointerEvents: 'none',
              }}
            >
              {dragRatio >= 1 ? 'Release to swap' : 'Drag further'}
            </div>
          )}

          {/* Scrollable Card Body */}
          <div
            className="bb-swiper-card-body"
            style={{
              flex: 1,
              minHeight: 0,
              overflowY: 'auto',
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {currentCard.content}
          </div>
        </div>
      </div>
    );
  },
);

AppinioSwiperDeck.displayName = 'AppinioSwiperDeck';
