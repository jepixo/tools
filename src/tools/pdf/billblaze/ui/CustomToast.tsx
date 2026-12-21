import React from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { DEFAULT_PALETTE } from './palette';

export interface CustomToastProps {
  message: string;
  variant?: 'info' | 'success' | 'error';
  style?: React.CSSProperties;
}

/**
 * 1-to-1 React recreation of BillBlaze's `components/widgets/custom_toast.dart`
 * & `buildInvalidToast`. Crisp neo-brutalist badge with hard offset shadow.
 */
export const CustomToast: React.FC<CustomToastProps> = ({
  message,
  variant = 'info',
  style,
}) => {
  if (!message) return null;

  const bg =
    variant === 'error'
      ? DEFAULT_PALETTE.extras[2]
      : variant === 'success'
        ? DEFAULT_PALETTE.tertiary
        : DEFAULT_PALETTE.extras[0];

  const Icon =
    variant === 'error' ? AlertCircle : variant === 'success' ? CheckCircle2 : Info;

  return (
    <span
      role="status"
      className="bb-custom-toast"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        background: bg,
        color: '#ffffff',
        fontSize: 10.5,
        fontWeight: 700,
        padding: '3px 9px',
        borderRadius: 999,
        border: `1.5px solid ${DEFAULT_PALETTE.extras[0]}`,
        boxShadow: `2px 2px 0 ${DEFAULT_PALETTE.extras[0]}`,
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      <Icon size={11} />
      {message}
    </span>
  );
};
