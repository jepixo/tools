import React from 'react';
import { DEFAULT_PALETTE } from './palette';

export interface TabContainerItem {
  id: string;
  label: React.ReactNode;
  accent?: string;
  badge?: string | number;
}

export interface TabContainerProps {
  tabs: TabContainerItem[];
  activeId: string;
  onChange: (id: string) => void;
  children?: React.ReactNode;
  borderRadius?: number;
  style?: React.CSSProperties;
}

/**
 * 1-to-1 React recreation of BillBlaze's `components/tab_container/tab_controller.dart`
 * (connected neo-brutalist tab strip where the active tab merges into the body card).
 */
export const TabContainer: React.FC<TabContainerProps> = ({
  tabs,
  activeId,
  onChange,
  children,
  borderRadius = 10,
  style,
}) => {
  const activeTab = tabs.find((t) => t.id === activeId) || tabs[0];
  const activeAccent = activeTab?.accent || DEFAULT_PALETTE.primary;

  return (
    <div
      className="bb-tab-container"
      style={{ display: 'flex', flexDirection: 'column', width: '100%', ...style }}
    >
      <div style={{ display: 'flex', gap: 4, alignItems: 'flex-end', paddingLeft: 6, paddingRight: 6 }}>
        {tabs.map((tab) => {
          const isActive = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                padding: isActive ? '5px 11px 6px' : '4px 9px',
                borderTopLeftRadius: borderRadius,
                borderTopRightRadius: borderRadius,
                border: `1.5px solid ${DEFAULT_PALETTE.extras[0]}`,
                borderBottom: isActive ? 'none' : `1.5px solid ${DEFAULT_PALETTE.extras[0]}`,
                marginBottom: isActive ? -1.5 : 0,
                zIndex: isActive ? 2 : 1,
                background: isActive ? tab.accent || DEFAULT_PALETTE.primary : DEFAULT_PALETTE.secondary,
                color: DEFAULT_PALETTE.extras[0],
                fontSize: 10.5,
                fontWeight: isActive ? 800 : 600,
                cursor: 'pointer',
                transition: 'all 140ms ease',
              }}
            >
              {tab.label}
              {tab.badge !== undefined && (
                <span
                  style={{
                    fontSize: 9,
                    fontWeight: 800,
                    padding: '0 4px',
                    borderRadius: 999,
                    background: DEFAULT_PALETTE.extras[0],
                    color: '#fff',
                  }}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {children !== undefined && (
        <div
          style={{
            border: `1.5px solid ${DEFAULT_PALETTE.extras[0]}`,
            borderRadius,
            background: activeAccent,
            padding: 8,
            position: 'relative',
            zIndex: 1,
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
};
