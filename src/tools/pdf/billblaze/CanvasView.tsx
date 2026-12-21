import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Clock, EyeOff, Lock, Minus, Plus, Unlock } from 'lucide-react';
import { openPdfJsDocument, renderPdfPageToCanvas } from '../../../utils/pdfCore';
import { resolveNodeDisplay } from './engine';
import { DecoratedContainer } from './SuperDecorationPanel';
import {
  deltaToPlainText,
  type LayoutModel,
  type SheetListNode,
  type SheetTableNode,
  type SheetTextNode,
  type SheetTextType,
} from './models';

export type ContextAction =
  | 'copy'
  | 'cut'
  | 'paste'
  | 'duplicate'
  | 'wrapRow'
  | 'wrapCol'
  | 'moveUp'
  | 'moveDown'
  | 'toggleLock'
  | 'toggleHide'
  | 'unwrap'
  | 'delete';

function typeGlyph(t: SheetTextType, hasFormula: boolean): string {
  if (hasFormula) return '∫';
  switch (t) {
    case 'integer':
    case 'number':
      return '123';
    case 'bool':
      return '☑';
    case 'date':
      return '📅';
    case 'time':
      return '🕒';
    case 'phone':
      return '📞';
    default:
      return 'I';
  }
}

const TextNodeView: React.FC<{
  node: SheetTextNode;
  layout: LayoutModel;
  selected: boolean;
  onSelect: (id: string, multi?: boolean) => void;
  onContext: (e: React.MouseEvent, id: string) => void;
  onChangeValue: (id: string, val: string) => void;
}> = ({ node, layout, selected, onSelect, onContext, onChangeValue }) => {
  const hasFormula = Boolean(node.formula && node.formula.startsWith('='));
  const display = resolveNodeDisplay(node, layout);
  const [editing, setEditing] = useState(false);

  if (node.hide && !selected) return null;

  const d = node.inlineDecoration;
  const attrs = node.deltaOps[0]?.attributes || {};
  const dateParts = node.textType === 'date' ? display.split(/[-/.\s]/).filter(Boolean) : [];
  const timeParts = node.textType === 'time' ? display.split(/[:\s]/).filter(Boolean) : [];

  return (
    <DecoratedContainer superDecId={node.decorationId} layout={layout}>
      <div
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node.id, e.ctrlKey || e.metaKey);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onContext(e, node.id);
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          if (!node.locked) setEditing(true);
        }}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
          background: '#ffffff',
          border: `${selected ? 2 : 1.2}px solid ${selected ? '#4caf50' : '#000000'}`,
          borderRadius: d.decoration.borderRadius.tl || 10,
          padding: `${Math.max(4, d.padding[0])}px ${Math.max(6, d.padding[3])}px ${Math.max(4, d.padding[1])}px ${Math.max(6, d.padding[2])}px`,
          minHeight: 32,
          minWidth: 0,
          width: '100%',
          boxSizing: 'border-box',
          opacity: node.hide ? 0.45 : 1,
          cursor: 'pointer',
          flex: 1,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span
            style={{
              fontFamily: 'var(--mono)',
              fontSize: 12,
              fontWeight: 700,
              color: hasFormula ? '#4caf50' : '#293132',
              minWidth: 16,
              textAlign: 'center',
            }}
            title={hasFormula ? `Formula: ${node.formula}` : `Type: ${node.textType}`}
          >
            {node.name === 'currency' ? '$' : typeGlyph(node.textType, hasFormula)}
          </span>

          {node.name && node.name !== 'unlabeled' && (
            <span
              style={{
                fontSize: 11.5,
                fontWeight: 500,
                color: '#000',
                letterSpacing: -0.4,
                maxWidth: 110,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {node.name}
            </span>
          )}

          <div style={{ flex: 1, minWidth: 0 }}>
            {node.textType === 'date' && !editing && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 3, marginBottom: 2 }}>
                <span style={{ flex: 1, textAlign: 'center', background: '#eaeaea', borderRadius: 5, fontSize: 13, fontWeight: 500, color: '#293132' }}>
                  {(dateParts[0] || '--').padStart(2, '0')}
                </span>
                <span>-</span>
                <span style={{ flex: 1, textAlign: 'center', background: '#eaeaea', borderRadius: 5, fontSize: 13, fontWeight: 500, color: '#293132' }}>
                  {(dateParts[1] || '--').padStart(2, '0')}
                </span>
                <span>-</span>
                <span style={{ flex: 1, textAlign: 'center', background: '#eaeaea', borderRadius: 5, fontSize: 13, fontWeight: 500, color: '#293132' }}>
                  {dateParts[2] || '----'}
                </span>
              </div>
            )}

            {node.textType === 'time' && !editing && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 3, marginBottom: 2 }}>
                <span style={{ flex: 1, textAlign: 'center', background: '#eaeaea', borderRadius: 5, fontSize: 13, fontWeight: 500, color: '#293132' }}>
                  {(timeParts[0] || '--').padStart(2, '0')}
                </span>
                <span>:</span>
                <span style={{ flex: 1, textAlign: 'center', background: '#eaeaea', borderRadius: 5, fontSize: 13, fontWeight: 500, color: '#293132' }}>
                  {(timeParts[1] || '--').padStart(2, '0')}
                </span>
              </div>
            )}

            {editing ? (
              <input
                autoFocus
                className="input"
                style={{ padding: '2px 6px', fontSize: 13, background: '#fff' }}
                value={deltaToPlainText(node.deltaOps)}
                onChange={(e) => onChangeValue(node.id, e.target.value)}
                onBlur={() => setEditing(false)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setEditing(false);
                }}
              />
            ) : (
              <div
                style={{
                  fontSize: Math.max(11, d.fontSize),
                  fontWeight: attrs.bold || d.fontWeight === 'bold' ? 700 : 500,
                  fontStyle: attrs.italic || d.italic ? 'italic' : 'normal',
                  textDecoration: [attrs.underline ? 'underline' : '', attrs.strike ? 'line-through' : ''].filter(Boolean).join(' ') || 'none',
                  color: '#293132',
                  whiteSpace: 'pre-wrap',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-word',
                  textAlign: d.textAlign,
                }}
              >
                {display || <span style={{ color: '#9aa0a2' }}>{node.name}</span>}
              </div>
            )}
          </div>

          {node.textType === 'date' && !node.locked && (
            <label
              title="Pick Date"
              onClick={(e) => e.stopPropagation()}
              style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', cursor: 'pointer', color: '#293132' }}
            >
              <Calendar size={13} />
              <input
                type="date"
                onChange={(e) => {
                  if (!e.target.value) return;
                  const [y, m, dPart] = e.target.value.split('-');
                  onChangeValue(node.id, `${dPart}/${m}/${y}`);
                }}
                style={{ position: 'absolute', inset: 0, opacity: 0, width: 16, cursor: 'pointer' }}
              />
            </label>
          )}
          {node.textType === 'time' && !node.locked && (
            <label
              title="Pick Time"
              onClick={(e) => e.stopPropagation()}
              style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', cursor: 'pointer', color: '#293132' }}
            >
              <Clock size={13} />
              <input
                type="time"
                onChange={(e) => {
                  if (e.target.value) onChangeValue(node.id, e.target.value);
                }}
                style={{ position: 'absolute', inset: 0, opacity: 0, width: 16, cursor: 'pointer' }}
              />
            </label>
          )}
          {node.textType === 'phone' && !node.locked && (
            <select
              title="Country Code"
              onClick={(e) => e.stopPropagation()}
              value=""
              onChange={(e) => {
                if (e.target.value) onChangeValue(node.id, `${e.target.value} ${display.replace(/^\+\d+\s*/, '')}`);
              }}
              style={{ background: '#eaeaea', border: 0, borderRadius: 4, fontSize: 10, fontWeight: 700, padding: '1px 2px', cursor: 'pointer' }}
            >
              <option value="">🌐</option>
              <option value="+91">+91</option>
              <option value="+1">+1</option>
              <option value="+44">+44</option>
              <option value="+971">+971</option>
            </select>
          )}
          {node.name === 'currency' && (
            <select
              title="Select Currency"
              onClick={(e) => e.stopPropagation()}
              value={display || 'INR'}
              onChange={(e) => onChangeValue(node.id, e.target.value)}
              style={{ background: '#eaeaea', border: 0, borderRadius: 4, fontSize: 10, fontWeight: 700, padding: '1px 3px', cursor: 'pointer' }}
            >
              <option value="INR">INR</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="AED">AED</option>
            </select>
          )}
          {node.hide && <EyeOff size={12} color="#5c6566" />}
          {node.locked && <Lock size={12} color="#5c6566" />}
        </div>

        {hasFormula && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#293132', fontFamily: 'var(--mono)' }}>∫</span>
            <div
              style={{
                flex: 1,
                background: '#eaeaea',
                borderRadius: 5,
                padding: '2px 6px',
                fontSize: 11.5,
                fontFamily: 'var(--mono)',
                color: '#293132',
              }}
            >
              {node.formula}
            </div>
          </div>
        )}
      </div>
    </DecoratedContainer>
  );
};

const TableNodeView: React.FC<{
  node: SheetTableNode;
  layout: LayoutModel;
  selectedIds: Set<string>;
  onSelect: (id: string, multi?: boolean) => void;
  onSelectBatch: (ids: string[]) => void;
  onContext: (e: React.MouseEvent, id: string) => void;
  onUpdateCell: (tableId: string, r: number, c: number, patch: Partial<SheetTextNode>, toggleLock?: boolean) => void;
  onResizeTable: (tableId: string, colWidths: number[], rowHeights: number[]) => void;
}> = ({ node, layout, selectedIds, onSelect, onSelectBatch, onContext, onUpdateCell, onResizeTable }) => {
  const isSelected = selectedIds.has(node.id);
  const cols = node.cellData[0]?.length || 0;
  const resizeRef = useRef<{ type: 'col' | 'row'; idx: number; startPos: number; origSize: number } | null>(null);

  return (
    <DecoratedContainer superDecId={node.decorationId} layout={layout}>
      <div
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node.id, e.ctrlKey || e.metaKey);
        }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onContext(e, node.id);
      }}
      style={{
        background: '#ffffff',
        border: `2px solid ${isSelected ? '#4caf50' : '#293132'}`,
        borderRadius: 12,
        overflow: 'hidden',
        boxShadow: '0 2px 6px rgba(0,0,0,0.18)',
      }}
    >
      <div
        style={{
          textAlign: 'center',
          fontSize: 12,
          fontWeight: 700,
          padding: '4px 8px',
          background: '#fafafa',
          borderBottom: '1px solid #e0e2e0',
          color: '#293132',
        }}
      >
        {node.name}
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ background: '#f5f6f5', color: '#5c6566' }}>
              <th style={{ width: 28, padding: '4px 6px', borderRight: '1px solid #e0e2e0', borderBottom: '1px solid #e0e2e0' }} />
              {Array.from({ length: cols }).map((_, cIdx) => (
                <th
                  key={cIdx}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onSelectBatch(node.cellData.map((row) => row[cIdx]?.item.id).filter(Boolean));
                  }}
                  title="Double-click to select column | Drag right edge to resize"
                  style={{
                    position: 'relative',
                    width: node.colWidths[cIdx] || 110,
                    minWidth: 48,
                    padding: '4px 8px',
                    borderRight: '1px solid #e0e2e0',
                    borderBottom: '1px solid #e0e2e0',
                    fontWeight: 600,
                    textAlign: 'center',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  {String.fromCharCode(65 + cIdx)}
                  <span
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      resizeRef.current = { type: 'col', idx: cIdx, startPos: e.clientX, origSize: node.colWidths[cIdx] || 110 };
                    }}
                    onPointerMove={(e) => {
                      if (resizeRef.current?.type !== 'col' || resizeRef.current.idx !== cIdx) return;
                      const nextW = Math.max(48, Math.min(360, resizeRef.current.origSize + (e.clientX - resizeRef.current.startPos)));
                      const nextCols = node.colWidths.map((w, i) => (i === cIdx ? Math.round(nextW) : w));
                      onResizeTable(node.id, nextCols, node.rowHeights);
                    }}
                    onPointerUp={() => { resizeRef.current = null; }}
                    style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 6, cursor: 'col-resize' }}
                  />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {node.cellData.map((row, rIdx) => (
              <tr key={rIdx} style={{ height: node.rowHeights[rIdx] || 30 }}>
                <td
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    onSelectBatch(row.map((c) => c.item.id));
                  }}
                  title="Double-click to select row | Drag bottom edge to resize"
                  style={{
                    position: 'relative',
                    textAlign: 'center',
                    color: '#5c6566',
                    background: '#f9faf9',
                    borderRight: '1px solid #e0e2e0',
                    borderBottom: '1px solid #e0e2e0',
                    fontWeight: 600,
                    padding: '4px',
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  {rIdx + 1}
                  <span
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      resizeRef.current = { type: 'row', idx: rIdx, startPos: e.clientY, origSize: node.rowHeights[rIdx] || 30 };
                    }}
                    onPointerMove={(e) => {
                      if (resizeRef.current?.type !== 'row' || resizeRef.current.idx !== rIdx) return;
                      const nextH = Math.max(22, Math.min(180, resizeRef.current.origSize + (e.clientY - resizeRef.current.startPos)));
                      const nextRows = node.rowHeights.map((h, i) => (i === rIdx ? Math.round(nextH) : h));
                      onResizeTable(node.id, node.colWidths, nextRows);
                    }}
                    onPointerUp={() => { resizeRef.current = null; }}
                    style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 5, cursor: 'row-resize' }}
                  />
                </td>
                {row.map((cell, cIdx) => {
                  const cellSelected = selectedIds.has(cell.item.id);
                  const hasFormula = Boolean(cell.item.formula && cell.item.formula.startsWith('='));
                  const val = resolveNodeDisplay(cell.item, layout, node);
                  return (
                    <td
                      key={cell.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelect(cell.item.id, e.ctrlKey || e.metaKey);
                      }}
                      style={{
                        borderRight: '1px solid #e0e2e0',
                        borderBottom: '1px solid #e0e2e0',
                        padding: '4px 6px',
                        background: cellSelected ? '#e8f7ee' : cell.locked ? '#fafafa' : '#fff',
                        minWidth: 92,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onUpdateCell(node.id, rIdx, cIdx, {}, true);
                          }}
                          style={{ background: 'none', border: 0, padding: 0, color: '#7a8283', display: 'flex' }}
                          title={cell.locked ? 'Unlock cell' : 'Lock cell'}
                        >
                          {cell.locked ? <Lock size={11} /> : <Unlock size={11} style={{ opacity: 0.35 }} />}
                        </button>
                        <input
                          value={cellSelected && hasFormula ? cell.item.formula : val}
                          readOnly={cell.locked}
                          placeholder={hasFormula ? cell.item.formula : 'I'}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (v.startsWith('=')) onUpdateCell(node.id, rIdx, cIdx, { formula: v });
                            else onUpdateCell(node.id, rIdx, cIdx, { deltaOps: [{ insert: v }], formula: '' });
                          }}
                          style={{
                            width: '100%',
                            border: 0,
                            outline: 'none',
                            background: 'transparent',
                            fontSize: 12,
                            fontWeight: cell.locked ? 600 : 400,
                            color: '#293132',
                          }}
                        />
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
    </DecoratedContainer>
  );
};

let activeDragItem: { listId: string; idx: number } | null = null;

const ListNodeView: React.FC<{
  node: SheetListNode;
  layout: LayoutModel;
  selectedIds: Set<string>;
  onSelect: (id: string, multi?: boolean) => void;
  onSelectBatch: (ids: string[]) => void;
  onContext: (e: React.MouseEvent, id: string) => void;
  onChangeTextValue: (id: string, val: string) => void;
  onUpdateCell: (tableId: string, r: number, c: number, patch: Partial<SheetTextNode>, toggleLock?: boolean) => void;
  onResizeTable: (tableId: string, colWidths: number[], rowHeights: number[]) => void;
  onReorderList: (listId: string, fromIdx: number, toIdx: number) => void;
}> = ({ node, layout, selectedIds, onSelect, onSelectBatch, onContext, onChangeTextValue, onUpdateCell, onResizeTable, onReorderList }) => {
  const isSelected = selectedIds.has(node.id);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const justifyMap: Record<string, string> = {
    start: 'flex-start',
    center: 'center',
    end: 'flex-end',
    spaceBetween: 'space-between',
    spaceAround: 'space-around',
    spaceEvenly: 'space-evenly',
  };

  return (
    <DecoratedContainer superDecId={node.decorationId} layout={layout}>
      <div
        onClick={(e) => {
          e.stopPropagation();
          onSelect(node.id, e.ctrlKey || e.metaKey);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onContext(e, node.id);
        }}
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: node.direction === 'vertical' ? 'column' : 'row',
          justifyContent: justifyMap[node.mainAxisAlignment] || 'flex-start',
          gap: 6,
          padding: 4,
          paddingBottom: node.direction === 'horizontal' ? 8 : 4,
          boxSizing: 'border-box',
          borderRadius: 15,
          border: isSelected ? '1.5px dashed #f9dc5c' : '1.2px solid #ffffff',
          background: isSelected ? 'rgba(249, 220, 92, 0.08)' : 'transparent',
          width: '100%',
          maxWidth: '100%',
          minWidth: 0,
          overflowX: node.direction === 'horizontal' ? 'auto' : 'visible',
        }}
      >
        {isSelected && (
          <button
            type="button"
            title="List Context Menu"
            onClick={(e) => {
              e.stopPropagation();
              onContext(e, node.id);
            }}
            style={{
              position: 'absolute',
              top: -6,
              left: -6,
              width: 15,
              height: 15,
              borderRadius: '50%',
              background: '#1c110a',
              border: '2px solid #f9dc5c',
              padding: 0,
              zIndex: 5,
            }}
          />
        )}
      {node.children.map((ch, cIdx) => {
        const inner =
          ch.kind === 'text' ? (
            <TextNodeView
              node={ch}
              layout={layout}
              selected={selectedIds.has(ch.id)}
              onSelect={onSelect}
              onContext={onContext}
              onChangeValue={onChangeTextValue}
            />
          ) : ch.kind === 'table' ? (
            <TableNodeView
              node={ch}
              layout={layout}
              selectedIds={selectedIds}
              onSelect={onSelect}
              onSelectBatch={onSelectBatch}
              onContext={onContext}
              onUpdateCell={onUpdateCell}
              onResizeTable={onResizeTable}
            />
          ) : ch.kind === 'sized' ? (
            <div
              onClick={(e) => {
                e.stopPropagation();
                onSelect(ch.id, e.ctrlKey || e.metaKey);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onContext(e, ch.id);
              }}
              style={{
                width: node.direction === 'horizontal' ? Math.max(8, ch.width) : '100%',
                height: node.direction === 'vertical' ? Math.max(8, ch.height) : 24,
                border: selectedIds.has(ch.id) ? '1.5px dashed #4caf50' : '1px dashed rgba(255,255,255,0.2)',
                borderRadius: 4,
                cursor: 'pointer',
              }}
              title={`Spacer (${ch.width}×${ch.height}pt)`}
            />
          ) : (
            <ListNodeView
              node={ch}
              layout={layout}
              selectedIds={selectedIds}
              onSelect={onSelect}
              onSelectBatch={onSelectBatch}
              onContext={onContext}
              onChangeTextValue={onChangeTextValue}
              onUpdateCell={onUpdateCell}
              onResizeTable={onResizeTable}
              onReorderList={onReorderList}
            />
          );

        return (
          <div
            key={ch.id}
            draggable
            onDragStart={(e) => {
              e.stopPropagation();
              activeDragItem = { listId: node.id, idx: cIdx };
            }}
            onDragOver={(e) => {
              if (activeDragItem && activeDragItem.listId === node.id) {
                e.preventDefault();
                e.stopPropagation();
                if (dragOverIdx !== cIdx) setDragOverIdx(cIdx);
              }
            }}
            onDragLeave={() => {
              if (dragOverIdx === cIdx) setDragOverIdx(null);
            }}
            onDrop={(e) => {
              if (activeDragItem && activeDragItem.listId === node.id) {
                e.preventDefault();
                e.stopPropagation();
                const from = activeDragItem.idx;
                activeDragItem = null;
                setDragOverIdx(null);
                if (from !== cIdx) onReorderList(node.id, from, cIdx);
              }
            }}
            onDragEnd={() => {
              activeDragItem = null;
              setDragOverIdx(null);
            }}
            style={{
              display: 'flex',
              flex: '0 0 auto',
              minWidth: node.direction === 'horizontal' && ch.kind === 'text' ? 160 : 0,
              maxWidth: node.direction === 'vertical' ? '100%' : undefined,
              outline: dragOverIdx === cIdx ? '2px dashed #f9dc5c' : 'none',
              outlineOffset: 2,
              borderRadius: 10,
            }}
          >
            {inner}
          </div>
        );
      })}
    </div>
    </DecoratedContainer>
  );
};

export const LivePdfPreviewCanvas: React.FC<{ pdfBytes: Uint8Array; pageIdx: number }> = ({ pdfBytes, pageIdx }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const doc = await openPdfJsDocument(pdfBytes);
      const rendered = await renderPdfPageToCanvas(doc, Math.min(doc.numPages, pageIdx + 1), 1.35);
      if (cancelled || !ref.current) return;
      ref.current.width = rendered.width;
      ref.current.height = rendered.height;
      ref.current.getContext('2d')!.drawImage(rendered, 0, 0);
    })();
    return () => {
      cancelled = true;
    };
  }, [pdfBytes, pageIdx]);

  return (
    <canvas
      ref={ref}
      style={{
        maxWidth: '100%',
        height: 'auto',
        background: '#fff',
        borderRadius: 6,
        boxShadow: '0 10px 30px rgba(0,0,0,0.45)',
      }}
    />
  );
};

export const CanvasView: React.FC<{
  layout: LayoutModel;
  pageIdx: number;
  selectedIds: Set<string>;
  previewMode: boolean;
  previewPdfBytes: Uint8Array | null;
  hasClipboard: boolean;
  onSelect: (id: string | null, multi?: boolean) => void;
  onSelectBatch: (ids: string[]) => void;
  onContextAction: (targetId: string, action: ContextAction) => void;
  onChangeTextValue: (id: string, val: string) => void;
  onUpdateCell: (tableId: string, r: number, c: number, patch: Partial<SheetTextNode>, toggleLock?: boolean) => void;
  onResizeTable: (tableId: string, colWidths: number[], rowHeights: number[]) => void;
  onReorderList: (listId: string, fromIdx: number, toIdx: number) => void;
}> = ({
  layout,
  pageIdx,
  selectedIds,
  previewMode,
  previewPdfBytes,
  hasClipboard,
  onSelect,
  onSelectBatch,
  onContextAction,
  onChangeTextValue,
  onUpdateCell,
  onResizeTable,
  onReorderList,
}) => {
  const [zoom, setZoom] = useState(1);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; targetId: string } | null>(null);
  const [scrollRatio, setScrollRatio] = useState({ top: 0, height: 1 });
  const scrollWellRef = useRef<HTMLDivElement>(null);
  const minimapRef = useRef<HTMLDivElement>(null);
  const root = layout.spreadSheetList[pageIdx];

  const syncScroll = () => {
    const el = scrollWellRef.current;
    if (!el || el.scrollHeight <= 0) return;
    setScrollRatio({
      top: el.scrollTop / el.scrollHeight,
      height: Math.min(1, el.clientHeight / el.scrollHeight),
    });
  };

  useEffect(() => {
    syncScroll();
  }, [layout, pageIdx, zoom, previewMode]);

  const handleContext = (e: React.MouseEvent, id: string) => {
    onSelect(id, false);
    setCtxMenu({ x: e.clientX, y: e.clientY, targetId: id });
  };

  const scrollToRatio = (clientY: number, rect: DOMRect) => {
    const el = scrollWellRef.current;
    if (!el || rect.height <= 0) return;
    const rel = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    el.scrollTo({ top: rel * el.scrollHeight - el.clientHeight / 2, behavior: 'auto' });
  };

  return (
    <div className="bb-canvas-well" style={{ position: 'relative' }}>
      <svg className="bb-canvas-animated-border" aria-hidden="true">
        <rect x="0.5" y="0.5" width="calc(100% - 1px)" height="calc(100% - 1px)" rx="20" ry="20" />
      </svg>
      <div style={{ flex: 1, minHeight: 0, minWidth: 0, display: 'flex', borderRadius: 20, overflow: 'hidden' }}>
      <div
        ref={scrollWellRef}
        className="bb-hide-scrollbar"
        style={{ position: 'relative', flex: 1, minWidth: 0, overflow: 'auto', padding: 14 }}
        onScroll={syncScroll}
        onClick={() => {
          setCtxMenu(null);
          onSelect(null);
        }}
        onWheel={(e) => {
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            setZoom((z) => Math.min(2, Math.max(0.5, +(z + (e.deltaY < 0 ? 0.1 : -0.1)).toFixed(2))));
          }
        }}
      >
        {/* Floating Zoom Controls (Zoomable equivalent) */}
        <div
          style={{ position: 'sticky', top: 0, float: 'right', zIndex: 20, display: 'flex', gap: 4, background: 'rgba(28,17,10,0.8)', padding: '3px 6px', borderRadius: 8 }}
          onClick={(e) => e.stopPropagation()}
        >
          <button type="button" className="ps-btn" onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.1).toFixed(2)))}><Minus size={11} /></button>
          <span style={{ color: '#fff', fontSize: 11, fontFamily: 'var(--mono)', alignSelf: 'center' }}>{Math.round(zoom * 100)}%</span>
          <button type="button" className="ps-btn" onClick={() => setZoom((z) => Math.min(2, +(z + 0.1).toFixed(2)))}><Plus size={11} /></button>
        </div>

        {previewMode && previewPdfBytes ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 16, transform: `scale(${zoom})`, transformOrigin: 'top center' }}>
            <LivePdfPreviewCanvas pdfBytes={previewPdfBytes} pageIdx={pageIdx} />
          </div>
        ) : root ? (
          <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top left', width: `${100 / zoom}%` }}>
            <ListNodeView
              node={root}
              layout={layout}
              selectedIds={selectedIds}
              onSelect={onSelect}
              onSelectBatch={onSelectBatch}
              onContext={handleContext}
              onChangeTextValue={onChangeTextValue}
              onUpdateCell={onUpdateCell}
              onResizeTable={onResizeTable}
              onReorderList={onReorderList}
            />
          </div>
        ) : null}
      </div>

      {/* BillBlaze Middle-Section MinimapScrollbar Strip (inside dark editor) */}
      {!previewMode && root && (
        <div
          ref={minimapRef}
          title="Layout Minimap (click or drag to scroll)"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(null);
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const rect = minimapRef.current?.getBoundingClientRect();
            if (rect) scrollToRatio(e.clientY, rect);
            const onMove = (ev: MouseEvent) => {
              const r = minimapRef.current?.getBoundingClientRect();
              if (r) scrollToRatio(ev.clientY, r);
            };
            const onUp = () => {
              window.removeEventListener('mousemove', onMove);
              window.removeEventListener('mouseup', onUp);
            };
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
          }}
          style={{
            position: 'relative',
            width: 34,
            flexShrink: 0,
            background: 'rgba(28, 17, 10, 0.45)',
            borderLeft: '1px solid rgba(255, 255, 255, 0.14)',
            overflow: 'hidden',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              pointerEvents: 'none',
              transform: 'scale(0.08)',
              transformOrigin: 'top left',
              width: 360,
              opacity: 0.75,
              padding: 12,
            }}
          >
            <ListNodeView
              node={root}
              layout={layout}
              selectedIds={selectedIds}
              onSelect={() => {}}
              onSelectBatch={() => {}}
              onContext={() => {}}
              onChangeTextValue={() => {}}
              onUpdateCell={() => {}}
              onResizeTable={() => {}}
              onReorderList={() => {}}
            />
          </div>
          <div
            style={{
              position: 'absolute',
              left: 2,
              right: 2,
              top: `${scrollRatio.top * 100}%`,
              height: `${Math.max(12, scrollRatio.height * 100)}%`,
              background: 'rgba(255, 255, 255, 0.16)',
              border: '1px solid rgba(76, 175, 80, 0.9)',
              borderRadius: 4,
              pointerEvents: 'none',
            }}
          />
        </div>
      )}
      </div>

      {/* Right-Click Context Menu (flutter_context_menu equivalent) */}
      {ctxMenu && (
        <div
          style={{
            position: 'fixed',
            top: ctxMenu.y,
            left: ctxMenu.x,
            zIndex: 80,
            background: '#fff',
            border: '1.5px solid #293132',
            borderRadius: 10,
            boxShadow: '4px 4px 0 #293132',
            padding: 4,
            minWidth: 165,
            display: 'flex',
            flexDirection: 'column',
            gap: 2,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {(
            [
              ['copy', 'Copy'],
              ['cut', 'Cut'],
              ...(hasClipboard ? [['paste', 'Paste Into'] as const] : []),
              ['duplicate', 'Duplicate'],
              ['wrapRow', 'Wrap in Row'],
              ['wrapCol', 'Wrap in Column'],
              ['unwrap', 'Unwrap List'],
              ['moveUp', 'Move Up'],
              ['moveDown', 'Move Down'],
              ['toggleLock', 'Lock / Unlock'],
              ['toggleHide', 'Hide / Show'],
              ['delete', 'Delete'],
            ] as [ContextAction, string][]
          ).map(([act, lbl]) => (
            <button
              key={act}
              type="button"
              className="btn-ghost btn-sm"
              style={{
                justifyContent: 'flex-start',
                border: 0,
                color: act === 'delete' ? 'var(--err)' : 'var(--ink)',
              }}
              onClick={() => {
                onContextAction(ctxMenu.targetId, act);
                setCtxMenu(null);
              }}
            >
              {lbl}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
