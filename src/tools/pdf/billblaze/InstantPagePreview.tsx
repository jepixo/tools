import React from 'react';
import { resolveNodeDisplay } from './engine';
import { DecoratedContainer } from './SuperDecorationPanel';
import {
  defaultDocProps,
  type LayoutModel,
  type SheetListNode,
  type SheetNode,
  type SheetTableNode,
  type SheetTextNode,
} from './models';

function hex8ToCss(hex: string | null | undefined, fallback = '#293132'): string {
  if (!hex || hex === 'transparent') return 'transparent';
  const c = hex.replace('#', '').trim();
  if (c.length === 8) {
    const a = parseInt(c.slice(0, 2), 16) / 255;
    const r = parseInt(c.slice(2, 4), 16);
    const g = parseInt(c.slice(4, 6), 16);
    const b = parseInt(c.slice(6, 8), 16);
    return `rgba(${r},${g},${b},${a.toFixed(2)})`;
  }
  return c.length === 6 ? `#${c}` : fallback;
}

const PreviewNode: React.FC<{ node: SheetNode; layout: LayoutModel }> = ({ node, layout }) => {
  if (node.kind === 'sized') {
    if (node.hide) return null;
    return <div style={{ width: node.width, height: node.height, flexShrink: 0 }} />;
  }

  if (node.kind === 'text') {
    if (node.hide) return null;
    const d = node.inlineDecoration;
    const attrs = node.deltaOps[0]?.attributes || {};
    const txt = resolveNodeDisplay(node, layout);
    const brd = d.decoration.border;
    return (
      <DecoratedContainer superDecId={node.decorationId} layout={layout}>
        <div
          style={{
            padding: `${d.padding[0]}px ${d.padding[3]}px ${d.padding[1]}px ${d.padding[2]}px`,
            margin: `${d.margin[0]}px ${d.margin[3]}px ${d.margin[1]}px ${d.margin[2]}px`,
            backgroundColor: d.decoration.color ? hex8ToCss(d.decoration.color, 'transparent') : undefined,
            borderTop: brd.top.width > 0 ? `${brd.top.width}px solid ${hex8ToCss(brd.top.color)}` : undefined,
            borderBottom: brd.bottom.width > 0 ? `${brd.bottom.width}px solid ${hex8ToCss(brd.bottom.color)}` : undefined,
            borderLeft: brd.left.width > 0 ? `${brd.left.width}px solid ${hex8ToCss(brd.left.color)}` : undefined,
            borderRight: brd.right.width > 0 ? `${brd.right.width}px solid ${hex8ToCss(brd.right.color)}` : undefined,
            borderRadius: d.decoration.borderRadius.tl || 0,
            fontFamily: d.fontFamily === 'Times' ? 'serif' : d.fontFamily === 'Courier' ? 'monospace' : 'Lexend, sans-serif',
            fontSize: d.fontSize,
            fontWeight: attrs.bold || d.fontWeight === 'bold' ? 700 : 400,
            fontStyle: attrs.italic || d.italic ? 'italic' : 'normal',
            textDecoration: [attrs.underline ? 'underline' : '', attrs.strike ? 'line-through' : ''].filter(Boolean).join(' ') || 'none',
            color: hex8ToCss(d.textColor, '#293132'),
            textAlign: (attrs.align || d.textAlign) as React.CSSProperties['textAlign'],
            whiteSpace: 'pre-wrap',
            lineHeight: 1.35,
            boxSizing: 'border-box',
          }}
        >
          {txt}
        </div>
      </DecoratedContainer>
    );
  }

  if (node.kind === 'table') {
    const t = node as SheetTableNode;
    const cols = t.cellData[0]?.length || 1;
    const totalW = t.colWidths.reduce((a, b) => a + b, 0) || cols * 100;
    return (
      <DecoratedContainer superDecId={t.decorationId} layout={layout}>
        <table
          style={{
            width: t.expand ? '100%' : totalW,
            borderCollapse: 'collapse',
            tableLayout: 'fixed',
          }}
        >
          <tbody>
            {t.cellData.map((row, rIdx) => (
              <tr key={rIdx} style={{ height: t.rowHeights[rIdx] || 28 }}>
                {row.map((cell, cIdx) => {
                  const cd = cell.item.inlineDecoration;
                  const val = resolveNodeDisplay(cell.item, layout, t);
                  return (
                    <td
                      key={cell.id}
                      style={{
                        width: t.expand ? `${((t.colWidths[cIdx] || 100) / totalW) * 100}%` : t.colWidths[cIdx] || 100,
                        border: '0.75px solid #293132',
                        background: cd.decoration.color ? hex8ToCss(cd.decoration.color, 'transparent') : undefined,
                        padding: '2px 5px',
                        fontSize: cd.fontSize,
                        fontWeight: cd.fontWeight === 'bold' ? 700 : 400,
                        color: hex8ToCss(cd.textColor, '#293132'),
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {val}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </DecoratedContainer>
    );
  }

  const l = node as SheetListNode;
  const justifyMap: Record<string, string> = {
    start: 'flex-start',
    center: 'center',
    end: 'flex-end',
    spaceBetween: 'space-between',
    spaceAround: 'space-around',
    spaceEvenly: 'space-evenly',
  };
  const alignMap: Record<string, string> = {
    start: 'flex-start',
    center: 'center',
    end: 'flex-end',
    stretch: 'stretch',
  };

  return (
    <DecoratedContainer superDecId={l.decorationId} layout={layout}>
      <div
        style={{
          display: 'flex',
          flexDirection: l.direction === 'vertical' ? 'column' : 'row',
          justifyContent: justifyMap[l.mainAxisAlignment] || 'flex-start',
          alignItems: l.direction === 'horizontal' ? (alignMap[l.crossAxisAlignment] || 'stretch') : 'stretch',
          width: l.direction === 'horizontal' || l.mainAxisSize === 'max' ? '100%' : 'auto',
          boxSizing: 'border-box',
        }}
      >
        {l.children.map((ch) => (
          <PreviewNode key={ch.id} node={ch} layout={layout} />
        ))}
      </div>
    </DecoratedContainer>
  );
};

export const InstantPagePreview: React.FC<{
  layout: LayoutModel;
  pageIdx: number;
  containerWidth?: number;
}> = ({ layout, pageIdx, containerWidth = 190 }) => {
  const docProps = layout.docPropsList[pageIdx] || defaultDocProps(pageIdx + 1);
  const root = layout.spreadSheetList[pageIdx];
  const pw = docProps.orientation === 'portrait' ? docProps.width : docProps.height;
  const ph = docProps.orientation === 'portrait' ? docProps.height : docProps.width;
  const scale = Math.max(0.15, Math.min(0.6, containerWidth / pw));

  const ml = docProps.useIndividualMargins ? docProps.marginLeft : docProps.marginAll;
  const mr = docProps.useIndividualMargins ? docProps.marginRight : docProps.marginAll;
  const mt = docProps.useIndividualMargins ? docProps.marginTop : docProps.marginAll;
  const mb = docProps.useIndividualMargins ? docProps.marginBottom : docProps.marginAll;

  return (
    <div style={{ width: pw * scale, height: ph * scale, overflow: 'hidden', position: 'relative' }}>
      <div
        style={{
          width: pw,
          height: ph,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          backgroundColor: hex8ToCss(docProps.pageColor, '#ffffff'),
          padding: `${mt}px ${mr}px ${mb}px ${ml}px`,
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        {root && <PreviewNode node={root} layout={layout} />}
      </div>
    </div>
  );
};
