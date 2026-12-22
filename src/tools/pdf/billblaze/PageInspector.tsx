import React, { useState } from 'react';
import { Building2, ChevronLeft, ChevronRight, CopyPlus, Plus, Sunrise, Trash2 } from 'lucide-react';
import { PAGE_FORMATS, type DocumentProperties } from './models';
import { BillBlazeColorPicker } from './BillBlazeColorPicker';
import { BbLabeledNumberRow, BbNumberInput, startBbScrub } from './BillBlazeInputs';
import { AnimatedToggleSwitch, BalloonSlider, CustomBorder, DEFAULT_PALETTE, ElevatedLayerButton, PieMenu } from './ui';

const formatShortCode = (label: string): string => {
  if (label === 'Letter') return 'Lt';
  if (label === 'Legal') return 'Lg';
  if (label === 'Custom') return 'cs';
  return label;
};

export const PageInspector: React.FC<{
  docProps: DocumentProperties;
  pageIdx: number;
  totalPages: number;
  onChangePage: (idx: number) => void;
  onAddPage: () => void;
  onDuplicatePage: () => void;
  onDeletePage: () => void;
  onUpdateProps: (patch: Partial<DocumentProperties>) => void;
}> = ({ docProps, pageIdx, totalPages, onChangePage, onAddPage, onDuplicatePage, onDeletePage, onUpdateProps }) => {
  const [unit, setUnit] = useState<'pt' | 'in' | 'cm'>('pt');
  const unitFactor = unit === 'pt' ? 1 : unit === 'in' ? 1 / 72 : 0.03528;
  const cycleUnit = () => setUnit((u) => (u === 'pt' ? 'in' : u === 'in' ? 'cm' : 'pt'));

  const pw = docProps.orientation === 'portrait' ? docProps.width : docProps.height;
  const ph = docProps.orientation === 'portrait' ? docProps.height : docProps.width;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '88px 1fr', gap: 10, alignItems: 'center' }}>
        <div
          style={{
            height: 112,
            border: '1.5px solid #293132',
            borderRadius: 18,
            background: '#eaeaea',
            backgroundImage:
              'linear-gradient(to right, rgba(41,49,50,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(41,49,50,0.08) 1px, transparent 1px)',
            backgroundSize: '12px 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 8,
          }}
        >
          <div
            style={{
              width: Math.min(68, (pw / Math.max(pw, ph)) * 84),
              height: Math.min(90, (ph / Math.max(pw, ph)) * 84),
              background: '#fff',
              border: '1px solid #d1d5db',
              padding: 4,
              boxSizing: 'border-box',
              boxShadow: '0 2px 6px rgba(41,49,50,0.1)',
            }}
          >
            <CustomBorder variant="dashed" color="#9aa0a2" strokeWidth={1.2} radius={2} style={{ width: '100%', height: '100%' }}>
              <span />
            </CustomBorder>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <div style={{ fontSize: 52, fontWeight: 800, lineHeight: 0.95, color: '#293132' }}>{pageIdx + 1}</div>
          <div className="row" style={{ gap: 2 }}>
            <button type="button" className="btn-ghost btn-sm" style={{ padding: '2px 4px', border: 'none' }} disabled={pageIdx === 0} onClick={() => onChangePage(pageIdx - 1)}>
              <ChevronLeft size={14} />
            </button>
            <button type="button" className="btn-ghost btn-sm" style={{ padding: '2px 4px', border: 'none' }} disabled={totalPages <= 1} onClick={onDeletePage} title="Delete Page">
              <Trash2 size={13} />
            </button>
            <button type="button" className="btn-ghost btn-sm" style={{ padding: '2px 4px', border: 'none' }} disabled={pageIdx >= totalPages - 1} onClick={() => onChangePage(pageIdx + 1)}>
              <ChevronRight size={14} />
            </button>
            <button type="button" className="btn-ghost btn-sm" style={{ padding: '2px 4px', border: 'none' }} onClick={onAddPage} title="Add Page">
              <Plus size={13} />
            </button>
            <button type="button" className="btn-ghost btn-sm" style={{ padding: '2px 4px', border: 'none' }} onClick={onDuplicatePage} title="Duplicate Page">
              <CopyPlus size={13} />
            </button>
          </div>
        </div>
      </div>

      <div style={{ paddingTop: 2, position: 'relative' }}>
        <div className="bb-section-pill" style={{ marginBottom: 8 }}>
          FORMATS
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '68px 1fr', gap: 8, alignItems: 'center' }}>
          <PieMenu
            radius={72}
            buttonSize={42}
            rightClickShowsMenu
            actions={PAGE_FORMATS.map((f) => ({
              id: f.label,
              label: `${f.label} (${f.width}×${f.height})`,
              shortLabel: formatShortCode(f.label),
              active: docProps.formatLabel === f.label,
              onSelect: () => onUpdateProps({ formatLabel: f.label, width: f.width, height: f.height }),
            }))}
          >
            <ElevatedLayerButton
              width="100%"
              height={49}
              borderRadius={8}
              borderWidth={1.5}
              depth={3}
              subfac={4}
              topColor={DEFAULT_PALETTE.extras[0]}
              baseColor={DEFAULT_PALETTE.tertiary}
              textColor="#ffffff"
              title="Click or right-click to open radial format PieMenu"
              topStyle={{ fontFamily: "'Bungee', sans-serif", fontWeight: 400, fontSize: 13 }}
            >
              {formatShortCode(docProps.formatLabel)}
            </ElevatedLayerButton>
          </PieMenu>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <BbLabeledNumberRow
              label="width"
              value={Number((docProps.width * unitFactor).toFixed(2))}
              min={10}
              inputWidth={66}
              unit={unit}
              onClickUnit={cycleUnit}
              unitTitle="Click to switch unit (pt / in / cm)"
              scrubRawValue={docProps.width}
              onScrubRaw={(v) => onUpdateProps({ width: Math.max(100, v), formatLabel: 'Custom' })}
              onChange={(v) =>
                onUpdateProps({ width: Math.max(100, v / unitFactor), formatLabel: 'Custom' })
              }
            />
            <BbLabeledNumberRow
              label="height"
              value={Number((docProps.height * unitFactor).toFixed(2))}
              min={10}
              inputWidth={66}
              unit={unit}
              onClickUnit={cycleUnit}
              unitTitle="Click to switch unit (pt / in / cm)"
              scrubRawValue={docProps.height}
              onScrubRaw={(v) => onUpdateProps({ height: Math.max(100, v), formatLabel: 'Custom' })}
              onChange={(v) =>
                onUpdateProps({ height: Math.max(100, v / unitFactor), formatLabel: 'Custom' })
              }
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 8 }}>
          <ElevatedLayerButton
            width="100%"
            height={38}
            borderRadius={8}
            depth={2}
            subfac={2}
            toggleOnTap
            isTapped={docProps.orientation === 'portrait'}
            topColor={docProps.orientation === 'portrait' ? DEFAULT_PALETTE.extras[1] : '#ffffff'}
            baseColor={DEFAULT_PALETTE.extras[0]}
            textColor={DEFAULT_PALETTE.extras[0]}
            topStyle={{ padding: '0 6px', gap: 5, justifyContent: 'center' }}
            onClick={() => onUpdateProps({ orientation: 'portrait' })}
          >
            <Building2 size={18} strokeWidth={1.9} />
            <span style={{ fontFamily: "'Lexend', sans-serif", fontSize: 12.5, fontWeight: 800, letterSpacing: '-0.06em', lineHeight: 0.82, textAlign: 'left' }}>
              port<br />rait
            </span>
          </ElevatedLayerButton>
          <ElevatedLayerButton
            width="100%"
            height={38}
            borderRadius={8}
            depth={2}
            subfac={2}
            toggleOnTap
            isTapped={docProps.orientation === 'landscape'}
            topColor={docProps.orientation === 'landscape' ? DEFAULT_PALETTE.extras[1] : '#ffffff'}
            baseColor={DEFAULT_PALETTE.extras[0]}
            textColor={DEFAULT_PALETTE.extras[0]}
            topStyle={{ padding: '0 6px', gap: 5, justifyContent: 'center' }}
            onClick={() => onUpdateProps({ orientation: 'landscape' })}
          >
            <Sunrise size={18} strokeWidth={1.9} />
            <span style={{ fontFamily: "'Lexend', sans-serif", fontSize: 12.5, fontWeight: 800, letterSpacing: '-0.06em', lineHeight: 0.82, textAlign: 'left' }}>
              land<br />scape
            </span>
          </ElevatedLayerButton>
        </div>
      </div>

      <div style={{ paddingTop: 2, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="bb-section-pill">
          STYLES
        </div>

        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span
            style={{ fontSize: 12, fontWeight: 600, cursor: 'ew-resize' }}
            title="Drag horizontally to scrub margin"
            onMouseDown={(e) => startBbScrub(e, docProps.marginAll, 0, (v) => onUpdateProps({ marginAll: v }))}
          >
            margin
          </span>
          <div className="row" style={{ gap: 6 }}>
            <BbNumberInput
              value={docProps.marginAll}
              min={0}
              width={56}
              onChange={(v) => onUpdateProps({ marginAll: v })}
            />
            <AnimatedToggleSwitch
              checked={docProps.useIndividualMargins}
              onChange={(next) => onUpdateProps({ useIndividualMargins: next })}
              leftLabel="4"
              rightLabel="1"
              width={44}
              height={22}
              title="Toggle individual L/R/T/B margins"
            />
          </div>
        </div>

        <BalloonSlider
          value={docProps.marginAll}
          min={0}
          max={120}
          step={1}
          color={DEFAULT_PALETTE.tertiary}
          formatLabel={(v) => `${v}pt`}
          onChange={(v) => onUpdateProps({ marginAll: v })}
        />

        {docProps.useIndividualMargins && (
          <div className="grid-2" style={{ gap: 4 }}>
            {([['L', 'marginLeft'], ['R', 'marginRight'], ['T', 'marginTop'], ['B', 'marginBottom']] as const).map(([lbl, key]) => (
              <BbLabeledNumberRow
                key={key}
                label={lbl}
                value={docProps[key]}
                min={0}
                inputWidth={54}
                onChange={(v) => onUpdateProps({ [key]: v })}
              />
            ))}
          </div>
        )}

        <BillBlazeColorPicker value={docProps.pageColor} onChange={(c) => onUpdateProps({ pageColor: c })} />
      </div>
    </div>
  );
};
