import React, { useRef, useState } from 'react';
import { DEFAULT_PALETTE } from './palette';

export interface BalloonSliderProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  color?: string;
  showRope?: boolean;
  formatLabel?: (value: number) => string;
  style?: React.CSSProperties;
}

/**
 * 1-to-1 custom React recreation of BillBlaze's `BalloonSlider`
 * (components/balloon_slider/widget.dart & render.dart).
 * Shows a floating balloon value indicator above the thumb that lifts
 * and subtly tilts while dragging.
 */
export const BalloonSlider: React.FC<BalloonSliderProps> = ({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  color = DEFAULT_PALETTE.tertiary,
  showRope = true,
  formatLabel = (v) => String(v),
  style,
}) => {
  const [dragging, setDragging] = useState(false);
  const [tilt, setTilt] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const lastXRef = useRef<number>(0);

  const clamped = Math.max(min, Math.min(max, value));
  const pct = max === min ? 0 : ((clamped - min) / (max - min)) * 100;

  const updateFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const raw = (clientX - rect.left) / rect.width;
    const ratio = Math.max(0, Math.min(1, raw));
    const stepped = Math.round((min + ratio * (max - min)) / step) * step;
    const rounded = Number(stepped.toFixed(4));
    onChange(Math.max(min, Math.min(max, rounded)));

    const dx = clientX - lastXRef.current;
    lastXRef.current = clientX;
    setTilt(Math.max(-22, Math.min(22, -dx * 1.4)));
  };

  return (
    <div
      ref={trackRef}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        lastXRef.current = e.clientX;
        setDragging(true);
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (!dragging) return;
        updateFromClientX(e.clientX);
      }}
      onPointerUp={(e) => {
        try {
          e.currentTarget.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        setDragging(false);
        setTilt(0);
      }}
      onPointerCancel={() => {
        setDragging(false);
        setTilt(0);
      }}
      style={{
        position: 'relative',
        height: 22,
        display: 'flex',
        alignItems: 'center',
        cursor: dragging ? 'grabbing' : 'pointer',
        userSelect: 'none',
        touchAction: 'none',
        ...style,
      }}
    >
      {/* Track background */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 4,
          borderRadius: 999,
          background: '#d6dadd',
          border: `1px solid ${DEFAULT_PALETTE.extras[0]}`,
        }}
      >
        {/* Active filled track */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            top: -1,
            bottom: -1,
            width: `${pct}%`,
            borderRadius: 999,
            background: color,
            border: `1px solid ${DEFAULT_PALETTE.extras[0]}`,
          }}
        />
      </div>

      {/* Thumb */}
      <div
        style={{
          position: 'absolute',
          left: `${pct}%`,
          top: '50%',
          width: dragging ? 14 : 12,
          height: dragging ? 14 : 12,
          borderRadius: 999,
          background: '#ffffff',
          border: `2px solid ${DEFAULT_PALETTE.extras[0]}`,
          transform: 'translate(-50%, -50%)',
          transition: 'width 120ms ease, height 120ms ease',
          pointerEvents: 'none',
        }}
      />

      {/* Floating Balloon */}
      {dragging && (
        <div
          style={{
            position: 'absolute',
            left: `${pct}%`,
            bottom: 22,
            transform: `translateX(-50%) rotate(${tilt}deg)`,
            transformOrigin: 'bottom center',
            transition: 'transform 90ms ease-out',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            pointerEvents: 'none',
            zIndex: 50,
          }}
        >
          <div
            style={{
              minWidth: 28,
              height: 26,
              padding: '0 7px',
              borderRadius: '50% 50% 50% 50% / 55% 55% 45% 45%',
              background: color,
              color: '#ffffff',
              border: `2px solid ${DEFAULT_PALETTE.extras[0]}`,
              fontSize: 10.5,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 3px 0 rgba(41,49,50,0.9)',
            }}
          >
            {formatLabel(clamped)}
          </div>
          {showRope && (
            <div
              style={{
                width: 2,
                height: 8,
                background: DEFAULT_PALETTE.extras[0],
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};
