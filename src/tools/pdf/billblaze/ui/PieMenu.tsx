import React, { useEffect, useRef, useState } from 'react';
import { DEFAULT_PALETTE } from './palette';

export interface PieMenuAction {
  id: string;
  label: string;
  shortLabel?: string;
  active?: boolean;
  color?: string;
  onSelect: () => void;
}

export interface PieMenuProps {
  actions: PieMenuAction[];
  children: React.ReactNode;
  radius?: number;
  buttonSize?: number;
  startAngleDeg?: number;
  rightClickShowsMenu?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * 1-to-1 custom React recreation of PubDev `pie_menu` as used in BillBlaze's
 * `layout_designer.dart` (line 22345, `opsFormatPieController`) for radial
 * page format selection (A3, A4, A5, A6, Letter, Legal).
 */
export const PieMenu: React.FC<PieMenuProps> = ({
  actions,
  children,
  radius = 74,
  buttonSize = 44,
  startAngleDeg = -90,
  rightClickShowsMenu = true,
  className = '',
  style,
}) => {
  const [open, setOpen] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const hoveredAction = actions.find((a) => a.id === hoveredId);

  return (
    <div
      ref={rootRef}
      className={`bb-pie-menu ${className}`}
      style={{ position: 'relative', display: 'inline-block', width: '100%', ...style }}
      onContextMenu={(e) => {
        if (!rightClickShowsMenu) return;
        e.preventDefault();
        setOpen((v) => !v);
      }}
    >
      <div
        onClick={() => setOpen((v) => !v)}
        style={{ width: '100%', cursor: 'pointer' }}
      >
        {children}
      </div>

      {open && (
        <>
          {/* Soft radial backdrop */}
          <div
            onClick={() => setOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 80,
              background: 'rgba(41, 49, 50, 0.14)',
              backdropFilter: 'blur(1px)',
            }}
          />

          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 0,
              height: 0,
              zIndex: 90,
            }}
          >
            {/* Tooltip matching BillBlaze's GoogleFonts.bungee pie tooltip */}
            {hoveredAction && (
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: -(radius + buttonSize / 2 + 28),
                  transform: 'translateX(-50%)',
                  background: DEFAULT_PALETTE.extras[0],
                  color: '#ffffff',
                  padding: '3px 10px',
                  borderRadius: 999,
                  border: `2px solid ${DEFAULT_PALETTE.primary}`,
                  fontFamily: "'Bungee', sans-serif",
                  fontSize: 13,
                  fontWeight: 400,
                  letterSpacing: '0.04em',
                  whiteSpace: 'nowrap',
                  pointerEvents: 'none',
                  boxShadow: '0 4px 10px rgba(0,0,0,0.22)',
                }}
              >
                {hoveredAction.label}
              </div>
            )}

            {actions.map((action, idx) => {
              const angleDeg = startAngleDeg + (360 / actions.length) * idx;
              const rad = (angleDeg * Math.PI) / 180;
              const x = Math.cos(rad) * radius;
              const y = Math.sin(rad) * radius;
              const isHovered = hoveredId === action.id;

              return (
                <button
                  key={action.id}
                  type="button"
                  title={action.label}
                  onMouseEnter={() => setHoveredId(action.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    action.onSelect();
                    setOpen(false);
                  }}
                  style={{
                    position: 'absolute',
                    left: x - buttonSize / 2,
                    top: y - buttonSize / 2,
                    width: buttonSize,
                    height: buttonSize,
                    borderRadius: 999,
                    border: `3px solid ${DEFAULT_PALETTE.extras[0]}`,
                    background: action.active
                      ? DEFAULT_PALETTE.tertiary
                      : isHovered
                        ? DEFAULT_PALETTE.extras[1]
                        : action.color || DEFAULT_PALETTE.primary,
                    color: action.active ? '#ffffff' : DEFAULT_PALETTE.extras[0],
                    fontSize: 10.5,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    padding: 0,
                    transform: isHovered ? 'scale(1.16)' : 'scale(1)',
                    transition: 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1), background-color 120ms ease',
                    boxShadow: '0 4px 0 rgba(41, 49, 50, 0.9)',
                  }}
                >
                  {action.shortLabel || action.label}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
