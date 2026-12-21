import React from 'react';
import { Eye, EyeOff, Lock, Trash2, Unlock } from 'lucide-react';
import {
  deltaToPlainText,
  plainTextToDelta,
  uid,
  type ItemDecoration,
  type LayoutModel,
  type QuillAttributes,
  type SheetListNode,
  type SheetNode,
  type SheetSizedNode,
  type SheetTableNode,
  type SheetTextNode,
  type SheetTextType,
  type SuperDecoration,
} from './models';
import { FormulaBuilderPanel, QuillTextToolbar, TypeQuickPickers } from './RichTextAndPickers';
import { SuperDecorationPanel } from './SuperDecorationPanel';
import { DecorationSuiteEditor } from './DecorationSuiteEditor';
import { BbLabeledNumberRow, BbNumberInput, BbTextArea, BbTextInput } from './BillBlazeInputs';

export { BillBlazeColorPicker } from './BillBlazeColorPicker';
export { PageInspector } from './PageInspector';
export { DecorationSuiteEditor } from './DecorationSuiteEditor';
export { RequiredLabelsBar } from './RequiredLabelsBar';

/* =========================================================
   ITEM & DECORATION INSPECTOR
   ========================================================= */
export const ItemInspector: React.FC<{
  node: SheetNode;
  layout: LayoutModel;
  subTab?: number;
  onUpdateNode: (updater: (n: SheetNode) => SheetNode) => void;
  onDeleteNode: () => void;
  onSavePreset: (d: ItemDecoration) => void;
  onUpdateDecMaps: (nextDecMap: Record<string, ItemDecoration>, nextSupMap: Record<string, SuperDecoration>) => void;
}> = ({ node, layout, subTab, onUpdateNode, onDeleteNode, onSavePreset, onUpdateDecMaps }) => {
  const updateDec = (patch: Partial<ItemDecoration>) => {
    if (node.kind === 'text') {
      onUpdateNode((n) => {
        const t = n as SheetTextNode;
        return { ...t, inlineDecoration: { ...t.inlineDecoration, ...patch } };
      });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 11.5 }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <div className="bb-section-pill" style={{ width: 'auto', padding: '2px 10px' }}>
          {node.kind} inspector
        </div>
        <button type="button" className="btn-ghost btn-sm" style={{ color: '#d62828', padding: '2px 7px', fontSize: 11, borderRadius: 8 }} onClick={onDeleteNode}>
          <Trash2 size={12} /> Delete
        </button>
      </div>

      <label className="field" style={{ gap: 2 }}>
        <span className="field-label" style={{ fontSize: 9.5 }}>Name / Label</span>
        <BbTextInput value={node.name} onChange={(val) => onUpdateNode((n) => ({ ...n, name: val }))} />
      </label>

      {node.kind === 'text' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 6, alignItems: 'end' }}>
            <label className="field" style={{ gap: 2, minWidth: 0 }}>
              <span className="field-label" style={{ fontSize: 9.5 }}>Type</span>
              <select
                className="select"
                style={{ padding: '4px 8px', fontSize: 11.5, borderRadius: 8, width: '100%', boxSizing: 'border-box' }}
                value={node.textType}
                onChange={(e) => onUpdateNode((n) => ({ ...(n as SheetTextNode), textType: e.target.value as SheetTextType }))}
              >
                <option value="string">string</option>
                <option value="integer">integer</option>
                <option value="number">number</option>
                <option value="bool">bool</option>
                <option value="date">date</option>
                <option value="time">time</option>
                <option value="phone">phone</option>
              </select>
            </label>
            <div className="row" style={{ gap: 4 }}>
              <button
                type="button"
                className={`btn-ghost btn-sm ${node.locked ? 'btn-ye' : ''}`}
                style={{ padding: '4px 6px', borderRadius: 7 }}
                onClick={() => onUpdateNode((n) => ({ ...(n as SheetTextNode), locked: !(n as SheetTextNode).locked }))}
              >
                {node.locked ? <Lock size={12} /> : <Unlock size={12} />}
              </button>
              <button
                type="button"
                className={`btn-ghost btn-sm ${node.hide ? 'btn-coral' : ''}`}
                style={{ padding: '4px 6px', borderRadius: 7 }}
                onClick={() => onUpdateNode((n) => ({ ...(n as SheetTextNode), hide: !(n as SheetTextNode).hide }))}
              >
                {node.hide ? <EyeOff size={12} /> : <Eye size={12} />}
              </button>
            </div>
          </div>

          {(subTab === undefined || subTab === 0) && (
            <>
              <QuillTextToolbar
                attrs={node.deltaOps[0]?.attributes || {}}
                dec={node.inlineDecoration}
                onUpdateAttrs={(patch: Partial<QuillAttributes>) =>
                  onUpdateNode((n) => {
                    const t = n as SheetTextNode;
                    const txt = deltaToPlainText(t.deltaOps);
                    return { ...t, deltaOps: plainTextToDelta(txt, { ...(t.deltaOps[0]?.attributes || {}), ...patch }) };
                  })
                }
                onUpdateDec={updateDec}
              />

              <div className="field">
                <span className="field-label">Node Type</span>
                <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>
                  {(['text', 'integer', 'number', 'currency', 'bool', 'date', 'time', 'phone'] as SheetTextType[]).map((tp) => (
                    <button
                      key={tp}
                      type="button"
                      className={`btn-ghost btn-sm ${node.textType === tp ? 'btn-ye' : ''}`}
                      style={{ padding: '2px 7px', fontSize: 10.5 }}
                      onClick={() => onUpdateNode((n) => ({ ...(n as SheetTextNode), textType: tp }))}
                    >
                      {tp}
                    </button>
                  ))}
                </div>
              </div>

              <TypeQuickPickers
                node={node}
                onSetValue={(v) =>
                  onUpdateNode((n) => {
                    const t = n as SheetTextNode;
                    return { ...t, deltaOps: plainTextToDelta(v, t.deltaOps[0]?.attributes) };
                  })
                }
              />

              <label className="field">
                <span className="field-label">Value</span>
                <BbTextArea
                  rows={2}
                  value={deltaToPlainText(node.deltaOps)}
                  onChange={(val) =>
                    onUpdateNode((n) => {
                      const t = n as SheetTextNode;
                      return { ...t, deltaOps: plainTextToDelta(val, t.deltaOps[0]?.attributes) };
                    })
                  }
                />
              </label>
            </>
          )}

          {(subTab === undefined || subTab === 1) && (
            <FormulaBuilderPanel
              formula={node.formula}
              layout={layout}
              onChangeFormula={(f) => onUpdateNode((n) => ({ ...(n as SheetTextNode), formula: f }))}
            />
          )}

          {(subTab === undefined || subTab === 2) && (
            <>
              <SuperDecorationPanel
                title="textDecor"
                superDecId={node.decorationId}
                layout={layout}
                onAssignSuperDec={(newSuperId) =>
                  onUpdateNode((n) => ({ ...(n as SheetTextNode), decorationId: newSuperId }))
                }
                onUpdateMaps={onUpdateDecMaps}
                onEditItemDec={(d) => updateDec(d)}
              />

              <DecorationSuiteEditor
                dec={node.inlineDecoration}
                layout={layout}
                onUpdateDec={updateDec}
                onSavePreset={onSavePreset}
                onApplyPreset={(p) => updateDec({ ...p, id: node.inlineDecoration.id })}
              />
            </>
          )}
        </>
      )}

      {node.kind === 'list' && (
        <>
          {(subTab === undefined || subTab === 0) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="field">
                <span className="field-label">Direction</span>
                <div className="row" style={{ background: '#eaeaea', borderRadius: 20, padding: 2, gap: 2 }}>
                  {(['vertical', 'horizontal'] as const).map((dir) => (
                    <button
                      key={dir}
                      type="button"
                      className="btn-ghost btn-sm"
                      style={{
                        flex: 1,
                        borderRadius: 18,
                        background: node.direction === dir ? '#ffffff' : 'transparent',
                        border: node.direction === dir ? '1.5px solid #293132' : '1.5px solid transparent',
                        fontWeight: 700,
                        fontSize: 11,
                      }}
                      onClick={() => onUpdateNode((n) => ({ ...(n as SheetListNode), direction: dir }))}
                    >
                      {dir === 'vertical' ? 'Vertical' : 'Horizontal'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">mainAxisSize</span>
                <div className="row" style={{ background: '#eaeaea', borderRadius: 20, padding: 2, gap: 2 }}>
                  {(['min', 'max'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className="btn-ghost btn-sm"
                      style={{
                        flex: 1,
                        borderRadius: 18,
                        background: node.mainAxisSize === sz ? '#ffffff' : 'transparent',
                        border: node.mainAxisSize === sz ? '1.5px solid #293132' : '1.5px solid transparent',
                        fontWeight: 700,
                        fontSize: 11,
                      }}
                      onClick={() => onUpdateNode((n) => ({ ...(n as SheetListNode), mainAxisSize: sz }))}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="field-label">mainAxisAlignment</span>
                  <span style={{ fontSize: 11, fontWeight: 600 }}>{node.mainAxisAlignment}</span>
                </div>
                <div className="row" style={{ background: '#eaeaea', borderRadius: 16, padding: 2, gap: 2 }}>
                  {([
                    ['start', '┝'],
                    ['center', '╂'],
                    ['end', '┥'],
                    ['spaceAround', '╀'],
                    ['spaceEvenly', '┆'],
                    ['spaceBetween', '┃┃'],
                  ] as const).map(([val, glyph]) => (
                    <button
                      key={val}
                      type="button"
                      title={val}
                      className="btn-ghost btn-sm"
                      style={{
                        flex: 1,
                        padding: '3px 0',
                        borderRadius: 14,
                        background: node.mainAxisAlignment === val ? '#ffffff' : 'transparent',
                        border: node.mainAxisAlignment === val ? '1px solid #293132' : '1px solid transparent',
                        fontSize: 11,
                      }}
                      onClick={() => onUpdateNode((n) => ({ ...(n as SheetListNode), mainAxisAlignment: val }))}
                    >
                      {glyph}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <span className="field-label">crossAxisAlignment</span>
                  <span style={{ fontSize: 11, fontWeight: 600 }}>{node.crossAxisAlignment}</span>
                </div>
                <div className="row" style={{ background: '#eaeaea', borderRadius: 16, padding: 2, gap: 2 }}>
                  {(['start', 'center', 'end', 'stretch'] as const).map((val) => (
                    <button
                      key={val}
                      type="button"
                      className="btn-ghost btn-sm"
                      style={{
                        flex: 1,
                        padding: '3px 4px',
                        borderRadius: 14,
                        background: node.crossAxisAlignment === val ? '#ffffff' : 'transparent',
                        border: node.crossAxisAlignment === val ? '1px solid #293132' : '1px solid transparent',
                        fontSize: 10.5,
                      }}
                      onClick={() => onUpdateNode((n) => ({ ...(n as SheetListNode), crossAxisAlignment: val }))}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {(subTab === undefined || subTab === 1) && (
            <SuperDecorationPanel
              title="listDecor"
              superDecId={node.decorationId}
              layout={layout}
              onAssignSuperDec={(newSuperId) =>
                onUpdateNode((n) => ({ ...(n as SheetListNode), decorationId: newSuperId }))
              }
              onUpdateMaps={onUpdateDecMaps}
              onEditItemDec={(d) => onUpdateDecMaps({ ...layout.sheetDecorationMap, [d.id]: d }, layout.superDecorationMap)}
            />
          )}
        </>
      )}

      {node.kind === 'table' && (
        <>
          {(subTab === undefined || subTab === 0) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {/* Cells / Rows / Columns Summary Pill */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: '#eaeaea',
                  border: '1.5px solid #293132',
                  borderRadius: 14,
                  height: 26,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                <span style={{ flex: 1, textAlign: 'center' }} title="Total Cells">
                  ⊞ {node.cellData.length * (node.cellData[0]?.length || 0)}
                </span>
                <span style={{ width: 1.5, height: '100%', background: '#293132' }} />
                <span style={{ flex: 1, textAlign: 'center' }} title="Rows">
                  ≡ {node.cellData.length}
                </span>
                <span style={{ width: 1.5, height: '100%', background: '#293132' }} />
                <span style={{ flex: 1, textAlign: 'center' }} title="Columns">
                  ║ {node.colWidths.length}
                </span>
              </div>

              {/* Fit / Overflow Toggle */}
              <div className="row" style={{ background: '#eaeaea', borderRadius: 14, padding: 2, gap: 2 }}>
                {([
                  [true, 'fit'],
                  [false, 'overflow'],
                ] as const).map(([val, lbl]) => (
                  <button
                    key={lbl}
                    type="button"
                    className="btn-ghost btn-sm"
                    style={{
                      flex: 1,
                      borderRadius: 12,
                      background: node.expand === val ? '#ffffff' : 'transparent',
                      border: node.expand === val ? '1.5px solid #293132' : '1.5px solid transparent',
                      fontWeight: 700,
                      fontSize: 11,
                    }}
                    onClick={() => onUpdateNode((n) => ({ ...(n as SheetTableNode), expand: val }))}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

              <div className="row" style={{ gap: 6 }}>
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  onClick={() =>
                    onUpdateNode((n) => {
                      const t = n as SheetTableNode;
                      const rIdx = t.cellData.length;
                      const newRow = t.colWidths.map((_, cIdx) => ({
                        id: uid('TC'),
                        row: rIdx,
                        col: cIdx,
                        locked: false,
                        item: {
                          ...t.cellData[0][cIdx].item,
                          id: uid('TX'),
                          name: `${t.name}_${rIdx}_${cIdx}`,
                          deltaOps: plainTextToDelta(''),
                          formula: '',
                          locked: false,
                        },
                      }));
                      return { ...t, rowHeights: [...t.rowHeights, 30], cellData: [...t.cellData, newRow] };
                    })
                  }
                >
                  + Row
                </button>
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  onClick={() =>
                    onUpdateNode((n) => {
                      const t = n as SheetTableNode;
                      const cIdx = t.colWidths.length;
                      return {
                        ...t,
                        colWidths: [...t.colWidths, 100],
                        cellData: t.cellData.map((row, rIdx) => [
                          ...row,
                          {
                            id: uid('TC'),
                            row: rIdx,
                            col: cIdx,
                            locked: rIdx === 0,
                            item: {
                              ...row[0].item,
                              id: uid('TX'),
                              name: `${t.name}_${rIdx}_${cIdx}`,
                              deltaOps: plainTextToDelta(rIdx === 0 ? `Col ${String.fromCharCode(65 + cIdx)}` : ''),
                              formula: '',
                              locked: rIdx === 0,
                            },
                          },
                        ]),
                      };
                    })
                  }
                >
                  + Col
                </button>
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  disabled={node.cellData.length <= 1}
                  onClick={() =>
                    onUpdateNode((n) => {
                      const t = n as SheetTableNode;
                      if (t.cellData.length <= 1) return t;
                      return {
                        ...t,
                        rowHeights: t.rowHeights.slice(0, -1),
                        cellData: t.cellData.slice(0, -1),
                      };
                    })
                  }
                >
                  - Row
                </button>
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  disabled={node.colWidths.length <= 1}
                  onClick={() =>
                    onUpdateNode((n) => {
                      const t = n as SheetTableNode;
                      if (t.colWidths.length <= 1) return t;
                      return {
                        ...t,
                        colWidths: t.colWidths.slice(0, -1),
                        cellData: t.cellData.map((row) => row.slice(0, -1)),
                      };
                    })
                  }
                >
                  - Col
                </button>
              </div>

              <div className="grid-2" style={{ gap: 8 }}>
                <BbLabeledNumberRow
                  label="pinnedRows"
                  value={node.pinnedRows}
                  min={0}
                  max={node.cellData.length}
                  inputWidth={48}
                  onChange={(v) => onUpdateNode((n) => ({ ...(n as SheetTableNode), pinnedRows: v }))}
                />
                <BbLabeledNumberRow
                  label="pinnedCols"
                  value={node.pinnedColumns}
                  min={0}
                  max={node.colWidths.length}
                  inputWidth={48}
                  onChange={(v) => onUpdateNode((n) => ({ ...(n as SheetTableNode), pinnedColumns: v }))}
                />
              </div>

              <div className="field">
                <span className="field-label">Column Widths (pt)</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {node.colWidths.map((w, cIdx) => (
                    <div key={cIdx} className="row" style={{ gap: 2, fontSize: 10.5 }}>
                      <span style={{ fontWeight: 700, color: '#5c6566' }}>{String.fromCharCode(65 + cIdx)}</span>
                      <BbNumberInput
                        value={Math.round(w)}
                        min={30}
                        width={46}
                        fontSize={11}
                        onChange={(v) => {
                          const next = [...node.colWidths];
                          next[cIdx] = Math.max(30, v);
                          onUpdateNode((n) => ({ ...(n as SheetTableNode), colWidths: next }));
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="field-label">Row Heights (pt)</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {node.rowHeights.map((h, rIdx) => (
                    <div key={rIdx} className="row" style={{ gap: 2, fontSize: 10.5 }}>
                      <span style={{ fontWeight: 700, color: '#5c6566' }}>{rIdx + 1}</span>
                      <BbNumberInput
                        value={Math.round(h)}
                        min={16}
                        width={46}
                        fontSize={11}
                        onChange={(v) => {
                          const next = [...node.rowHeights];
                          next[rIdx] = Math.max(16, v);
                          onUpdateNode((n) => ({ ...(n as SheetTableNode), rowHeights: next }));
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {(subTab === undefined || subTab === 1) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <SuperDecorationPanel
                title="tableDecor"
                superDecId={node.decorationId}
                layout={layout}
                onAssignSuperDec={(newSuperId) =>
                  onUpdateNode((n) => ({ ...(n as SheetTableNode), decorationId: newSuperId }))
                }
                onUpdateMaps={onUpdateDecMaps}
                onEditItemDec={(d) => onUpdateDecMaps({ ...layout.sheetDecorationMap, [d.id]: d }, layout.superDecorationMap)}
              />
              <SuperDecorationPanel
                title="tableBgDecor"
                superDecId={node.bgDecorationId}
                layout={layout}
                onAssignSuperDec={(newSuperId) =>
                  onUpdateNode((n) => ({ ...(n as SheetTableNode), bgDecorationId: newSuperId }))
                }
                onUpdateMaps={onUpdateDecMaps}
                onEditItemDec={(d) => onUpdateDecMaps({ ...layout.sheetDecorationMap, [d.id]: d }, layout.superDecorationMap)}
              />
            </div>
          )}
        </>
      )}

      {node.kind === 'sized' && (
        <>
          {(subTab === undefined || subTab === 0) && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="grid-2" style={{ gap: 8 }}>
                <BbLabeledNumberRow
                  label="Width"
                  value={node.width}
                  min={0}
                  unit="pt"
                  inputWidth={56}
                  onChange={(v) => onUpdateNode((n) => ({ ...n, width: v }))}
                />
                <BbLabeledNumberRow
                  label="Height"
                  value={node.height}
                  min={0}
                  unit="pt"
                  inputWidth={56}
                  onChange={(v) => onUpdateNode((n) => ({ ...n, height: v }))}
                />
              </div>
              <div className="row" style={{ background: '#293132', borderRadius: 12, padding: 2, gap: 2 }}>
                {([
                  [false, 'visible'],
                  [true, 'hidden'],
                ] as const).map(([val, lbl]) => (
                  <button
                    key={lbl}
                    type="button"
                    className="btn-ghost btn-sm"
                    style={{
                      flex: 1,
                      borderRadius: 10,
                      background: node.hide === val ? '#ffffff' : 'transparent',
                      color: node.hide === val ? '#293132' : '#ffffff',
                      fontWeight: 700,
                      fontSize: 11,
                    }}
                    onClick={() => onUpdateNode((n) => ({ ...(n as SheetSizedNode), hide: val }))}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          )}
          {(subTab === undefined || subTab === 1) && (
            <SuperDecorationPanel
              title="sizedDecor"
              superDecId={node.decorationId}
              layout={layout}
              onAssignSuperDec={(newSuperId) =>
                onUpdateNode((n) => ({ ...(n as SheetSizedNode), decorationId: newSuperId }))
              }
              onUpdateMaps={onUpdateDecMaps}
              onEditItemDec={(d) => onUpdateDecMaps({ ...layout.sheetDecorationMap, [d.id]: d }, layout.superDecorationMap)}
            />
          )}
        </>
      )}
    </div>
  );
};
