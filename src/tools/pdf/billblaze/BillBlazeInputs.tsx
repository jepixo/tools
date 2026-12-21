import React from 'react';

/**
 * Shared BillBlaze-faithful input primitives.
 * Matches BillBlaze's borderless, right-aligned numeric fields (with optional drag-to-scrub label)
 * and rounded outlined pill text inputs.
 */

export function startBbScrub(
  e: React.MouseEvent,
  startVal: number,
  minVal: number,
  apply: (v: number) => void,
  maxVal?: number,
) {
  e.preventDefault();
  const startX = e.clientX;
  const onMove = (ev: MouseEvent) => {
    const mult = ev.ctrlKey || ev.metaKey ? 5 : ev.shiftKey ? 0.2 : 1;
    let next = +(startVal + (ev.clientX - startX) * mult).toFixed(2);
    if (next < minVal) next = minVal;
    if (maxVal !== undefined && next > maxVal) next = maxVal;
    apply(next);
  };
  const onUp = () => {
    window.removeEventListener('mousemove', onMove);
    window.removeEventListener('mouseup', onUp);
  };
  window.addEventListener('mousemove', onMove);
  window.addEventListener('mouseup', onUp);
}

export interface BbNumberInputProps {
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  width?: number | string;
  align?: 'left' | 'center' | 'right';
  fontSize?: number;
  unit?: string;
  onClickUnit?: () => void;
  unitTitle?: string;
  scrubStartVal?: number;
  onScrub?: (val: number) => void;
  ariaLabel?: string;
}

export const BbNumberInput: React.FC<BbNumberInputProps> = ({
  value,
  onChange,
  min,
  max,
  step,
  width = 62,
  align = 'right',
  fontSize = 12,
  unit,
  onClickUnit,
  unitTitle,
  ariaLabel,
}) => {
  return (
    <span className="bb-num-wrap" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
      <input
        type="number"
        className="bb-num-input"
        aria-label={ariaLabel}
        min={min}
        max={max}
        step={step}
        value={Number.isFinite(value) ? value : 0}
        style={{ width, textAlign: align, fontSize }}
        onChange={(e) => {
          let v = Number(e.target.value);
          if (Number.isNaN(v)) v = min ?? 0;
          if (min !== undefined && v < min) v = min;
          if (max !== undefined && v > max) v = max;
          onChange(v);
        }}
      />
      {unit && (
        onClickUnit ? (
          <button
            type="button"
            className="bb-unit-btn"
            onClick={onClickUnit}
            title={unitTitle}
          >
            {unit}
          </button>
        ) : (
          <span style={{ fontSize: 11, fontWeight: 700, color: '#293132' }}>{unit}</span>
        )
      )}
    </span>
  );
};

export interface BbLabeledNumberRowProps {
  label: React.ReactNode;
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  onClickUnit?: () => void;
  unitTitle?: string;
  scrubRawValue?: number;
  onScrubRaw?: (val: number) => void;
  inputWidth?: number;
}

export const BbLabeledNumberRow: React.FC<BbLabeledNumberRowProps> = ({
  label,
  value,
  onChange,
  min = 0,
  max,
  step,
  unit,
  onClickUnit,
  unitTitle,
  scrubRawValue,
  onScrubRaw,
  inputWidth = 68,
}) => {
  const canScrub = true;
  return (
    <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', minHeight: 24 }}>
      <span
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: '#293132',
          cursor: canScrub ? 'ew-resize' : 'default',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
        }}
        title="Drag horizontally to scrub (Ctrl: 5x, Shift: 0.2x)"
        onMouseDown={(e) =>
          startBbScrub(
            e,
            scrubRawValue !== undefined ? scrubRawValue : value,
            min,
            onScrubRaw || onChange,
            max,
          )
        }
      >
        {label}
      </span>
      <BbNumberInput
        value={value}
        onChange={onChange}
        min={min}
        max={max}
        step={step}
        width={inputWidth}
        unit={unit}
        onClickUnit={onClickUnit}
        unitTitle={unitTitle}
      />
    </div>
  );
};

export interface BbTextInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string;
  onChange: (val: string) => void;
  variant?: 'outlined' | 'inline';
}

export const BbTextInput: React.FC<BbTextInputProps> = ({
  value,
  onChange,
  variant = 'outlined',
  className = '',
  ...rest
}) => (
  <input
    {...rest}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className={`${variant === 'inline' ? 'bb-inline-text-input' : 'bb-outlined-text-input'} ${className}`.trim()}
  />
);

export interface BbTextAreaProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  value: string;
  onChange: (val: string) => void;
}

export const BbTextArea: React.FC<BbTextAreaProps> = ({ value, onChange, className = '', ...rest }) => (
  <textarea
    {...rest}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className={`bb-outlined-textarea ${className}`.trim()}
  />
);
