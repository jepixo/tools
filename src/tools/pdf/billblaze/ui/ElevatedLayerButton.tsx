import React, { useState } from 'react';
import { DEFAULT_PALETTE } from './palette';

export interface ElevatedLayerButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  title?: string;
  disabled?: boolean;
  height?: number | string;
  width?: number | string;
  borderRadius?: number;
  borderWidth?: number;
  borderColor?: string;
  topColor?: string;
  baseColor?: string;
  textColor?: string;
  depth?: number;
  subfac?: number;
  extrudeLeft?: boolean;
  toggleOnTap?: boolean;
  isTapped?: boolean;
  durationMs?: number;
  className?: string;
  style?: React.CSSProperties;
  topStyle?: React.CSSProperties;
  onContextMenu?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * 1-to-1 React port of BillBlaze's `ElevatedLayerButton` (components/elevated_button.dart)
 * and `buildElevatedLayerButton` (screens/layout_designer.dart).
 * Features a hard-edged offset base layer with a bordered top face that physically
 * presses down into the base on pointer down or when toggled active.
 */
export const ElevatedLayerButton: React.FC<ElevatedLayerButtonProps> = ({
  children,
  onClick,
  title,
  disabled = false,
  height = 30,
  width,
  borderRadius = 10,
  borderWidth = 1.5,
  borderColor = DEFAULT_PALETTE.extras[0],
  topColor = DEFAULT_PALETTE.primary,
  baseColor = DEFAULT_PALETTE.tertiary,
  textColor = DEFAULT_PALETTE.extras[0],
  depth = 3,
  subfac = 4,
  extrudeLeft = false,
  toggleOnTap = false,
  isTapped = false,
  durationMs = 120,
  className = '',
  style,
  topStyle,
  onContextMenu,
}) => {
  const [pressed, setPressed] = useState(false);
  const down = disabled ? true : toggleOnTap ? isTapped : pressed || isTapped;

  const baseBottom = 0;
  const baseRight = extrudeLeft ? undefined : 0;
  const baseLeft = extrudeLeft ? 0 : undefined;

  const topOffset = down ? 0 : depth;

  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onContextMenu={onContextMenu}
      onPointerDown={() => {
        if (!disabled && !toggleOnTap) setPressed(true);
      }}
      onPointerUp={() => {
        if (!disabled && !toggleOnTap) setPressed(false);
      }}
      onPointerLeave={() => {
        if (!toggleOnTap) setPressed(false);
      }}
      onPointerCancel={() => {
        if (!toggleOnTap) setPressed(false);
      }}
      onClick={() => {
        if (!disabled) onClick?.();
      }}
      className={`bb-elevated-btn ${className}`}
      style={{
        position: 'relative',
        display: 'inline-flex',
        height,
        width,
        minWidth: width === undefined ? 30 : undefined,
        padding: 0,
        margin: 0,
        border: 'none',
        background: 'transparent',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        userSelect: 'none',
        WebkitTapHighlightColor: 'transparent',
        paddingRight: subfac,
        paddingBottom: subfac,
        boxSizing: 'border-box',
        ...style,
      }}
    >
      {/* Offset Base Layer */}
      <span
        aria-hidden
        style={{
          position: 'absolute',
          top: subfac,
          bottom: baseBottom,
          left: baseLeft !== undefined ? baseLeft : subfac,
          right: baseRight !== undefined ? baseRight : subfac,
          background: baseColor,
          border: `${borderWidth}px solid ${borderColor}`,
          borderRadius,
          boxSizing: 'border-box',
          pointerEvents: 'none',
        }}
      />

      {/* Animated Top Face */}
      <span
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 4,
          width: '100%',
          height: '100%',
          background: topColor,
          color: textColor,
          border: `${borderWidth}px solid ${borderColor}`,
          borderRadius,
          boxSizing: 'border-box',
          transform: extrudeLeft
            ? `translate(${down ? -subfac : 0}px, ${down ? subfac : subfac - topOffset}px)`
            : `translate(${down ? subfac : subfac - topOffset}px, ${down ? subfac : subfac - topOffset}px)`,
          transition: `transform ${durationMs}ms cubic-bezier(0.2, 0.8, 0.2, 1), background-color ${durationMs}ms ease`,
          ...topStyle,
        }}
      >
        {children}
      </span>
    </button>
  );
};
