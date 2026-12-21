import React, { useState } from 'react';
import { X } from 'lucide-react';
import { getLabelList, type LayoutModel, type SheetType } from './models';

const ALL_SHEET_TYPES: SheetType[] = [
  'taxInvoice',
  'billOfSupply',
  'creditNote',
  'debitNote',
  'proformaInvoice',
  'none',
];

export const RequiredLabelsBar: React.FC<{
  layout: LayoutModel;
  selectedId: string | null;
  onChangeType: (t: SheetType) => void;
  onClickLabel: (labelName: string) => void;
}> = ({ layout, selectedId, onChangeType, onClickLabel }) => {
  const [browserOpen, setBrowserOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const anyUnbound = layout.labelList.some((l) => !l.boundItemId);

  const filteredTypes = ALL_SHEET_TYPES.filter((t) =>
    t.toLowerCase().includes(searchQ.toLowerCase()),
  );

  return (
    <div className="bb-labels-bar">
      <button
        type="button"
        className={`bb-star-badge ${anyUnbound ? '' : 'all-mapped'}`}
        title="Open SheetType Browser & Required Fields"
        onClick={() => setBrowserOpen((o) => !o)}
      >
        *
      </button>

      <div className="bb-labels-left">
        <select
          className="bb-type-select"
          value={layout.type}
          onChange={(e) => onChangeType(e.target.value as SheetType)}
        >
          {ALL_SHEET_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="bb-labels-chips">
        {layout.labelList.map((lbl) => {
          const bound = Boolean(lbl.boundItemId);
          const bg = bound ? '#eaeaea' : lbl.isOptional ? '#f9dc5c' : '#d62828';
          const color = bound || lbl.isOptional ? '#293132' : '#ffffff';
          return (
            <button
              key={lbl.name}
              type="button"
              className="bb-label-chip"
              style={{ background: bg, color }}
              title={
                bound
                  ? `Bound (${lbl.name}) - click to jump`
                  : selectedId
                    ? `Click to bind selected item to "${lbl.name}"`
                    : `${lbl.isOptional ? 'Optional' : 'Required'}: ${lbl.name} (${lbl.sheetTextType})`
              }
              onClick={() => onClickLabel(lbl.name)}
            >
              {lbl.name}
            </button>
          );
        })}
      </div>

      {browserOpen && (
        <div
          style={{
            position: 'fixed',
            right: 24,
            bottom: 90,
            width: 310,
            maxHeight: 420,
            background: '#ffffff',
            border: '2px solid #293132',
            borderRadius: 18,
            boxShadow: '0 14px 36px rgba(0,0,0,0.28)',
            zIndex: 999,
            display: 'flex',
            flexDirection: 'column',
            padding: 8,
            gap: 8,
          }}
        >
          <div className="row" style={{ gap: 6 }}>
            <input
              className="input"
              style={{ flex: 1, padding: '4px 8px', fontSize: 12 }}
              placeholder="searchTypes..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
            />
            <button type="button" className="btn-ghost btn-sm" onClick={() => setBrowserOpen(false)}>
              <X size={14} />
            </button>
          </div>
          <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {filteredTypes.map((st) => {
              const labels = getLabelList(st);
              const reqCount = labels.filter((l) => !l.isOptional).length;
              const optCount = labels.filter((l) => l.isOptional).length;
              const active = layout.type === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    onChangeType(st);
                    setBrowserOpen(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    background: active ? '#4caf50' : '#293132',
                    color: '#fff',
                    border: 0,
                    borderRadius: 12,
                    padding: 6,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      width: 56,
                      background: '#fff',
                      color: '#293132',
                      borderRadius: 8,
                      padding: '4px 6px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: 22, fontWeight: 800, lineHeight: 1 }}>{labels.length}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-around', fontSize: 12, fontWeight: 700 }}>
                      <span style={{ color: '#d62828' }}>{reqCount}</span>
                      <span style={{ color: '#eab308' }}>{optCount}</span>
                    </div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{st}</div>
                    <div style={{ fontSize: 10.5, opacity: 0.85 }}>
                      {reqCount} required, {optCount} optional
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
