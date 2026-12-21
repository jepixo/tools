import React from 'react';
import { DEFAULT_PALETTE } from './palette';

export interface CustomBorderProps {
  children: React.ReactNode;
  variant?: 'dashed' | 'dotted' | 'solid' | 'double';
  color?: string;
  strokeWidth?: number;
  radius?: number;
  dashArray?: string;
  padding?: number | string;
  background?: string;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * 1-to-1 React recreation of PubDev `custom_border` used throughout BillBlaze's
 * `layout_designer.dart` (lines 4014, 4950–5041, 6625) for crisp SVG-backed
 * dashed/dotted/double container borders.
 */
export const CustomBorder: React.FC<CustomBorderProps> = ({
  children,
  variant = 'dashed',
  color = DEFAULT_PALETTE.extras[0],
  strokeWidth = 1.5,
  radius = 10,
  dashArray,
  padding = 0,
  background = 'transparent',
  className = '',
  style,
}) => {
  const effectiveDash =
    dashArray ?? (variant === 'dashed' ? '6 4' : variant === 'dotted' ? '1.5 3.5' : undefined);

  return (
    <div
      className={`bb-custom-border ${className}`}
      style={{
        position: 'relative',
        borderRadius: radius,
        padding,
        background,
        boxSizing: 'border-box',
        border:
          variant === 'solid'
            ? `${strokeWidth}px solid ${color}`
            : variant === 'double'
              ? `${strokeWidth * 2}px double ${color}`
              : 'none',
        ...style,
      }}
    >
      {(variant === 'dashed' || variant === 'dotted') && (
        <svg
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            overflow: 'visible',
          }}
        >
          <rect
            x={strokeWidth / 2}
            y={strokeWidth / 2}
            width="calc(100% - 1px)"
            height="calc(100% - 1px)"
            rx={radius}
            ry={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={effectiveDash}
            strokeLinecap={variant === 'dotted' ? 'round' : 'butt'}
            style={{ width: `calc(100% - ${strokeWidth}px)`, height: `calc(100% - ${strokeWidth}px)` }}
          />
        </svg>
      )}
      {children}
    </div>
  );
};
