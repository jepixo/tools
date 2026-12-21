import React from 'react';
import { DEFAULT_PALETTE } from './palette';

export interface AnimatedToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  leftLabel?: React.ReactNode;
  rightLabel?: React.ReactNode;
  activeColor?: string;
  inactiveColor?: string;
  width?: number;
  height?: number;
  disabled?: boolean;
  title?: string;
  style?: React.CSSProperties;
}

/**
 * 1-to-1 React recreation of PubDev `animated_toggle_switch` used in BillBlaze.
 * Smooth spring-like sliding neo-brutalist pill switch with hard `#293132` border.
 */
export const AnimatedToggleSwitch: React.FC<AnimatedToggleSwitchProps> = ({
  checked,
  onChange,
  leftLabel,
  rightLabel,
  activeColor = DEFAULT_PALETTE.tertiary,
  inactiveColor = '#e5e7eb',
  width = 48,
  height = 24,
  disabled = false,
  title,
  style,
}) => {
  const thumbSize = height - 6;
  const maxX = width - thumbSize - 6;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      title={title}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className="bb-animated-toggle"
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width,
        height,
        padding: '0 6px',
        borderRadius: 999,
        border: `1.5px solid ${DEFAULT_PALETTE.extras[0]}`,
        background: checked ? activeColor : inactiveColor,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        transition: 'background-color 180ms ease',
        boxShadow: '0 2px 0 rgba(41,49,50,0.85)',
        boxSizing: 'border-box',
        flexShrink: 0,
        ...style,
      }}
    >
      <span style={{ fontSize: 9.5, fontWeight: 800, color: checked ? '#fff' : 'transparent', zIndex: 1 }}>
        {leftLabel}
      </span>
      <span style={{ fontSize: 9.5, fontWeight: 800, color: !checked ? DEFAULT_PALETTE.extras[0] : 'transparent', zIndex: 1 }}>
        {rightLabel}
      </span>
      <span
        aria-hidden
        style={{
          position: 'absolute',
          top: 2,
          left: 2,
          width: thumbSize,
          height: thumbSize,
          borderRadius: 999,
          background: '#ffffff',
          border: `1.5px solid ${DEFAULT_PALETTE.extras[0]}`,
          transform: `translateX(${checked ? maxX : 0}px)`,
          transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)',
          boxSizing: 'border-box',
        }}
      />
    </button>
  );
};
