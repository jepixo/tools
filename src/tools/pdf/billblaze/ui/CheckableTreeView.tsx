import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Columns, Square, Table2, Type } from 'lucide-react';
import { DEFAULT_PALETTE } from './palette';

export interface TreeNodeData {
  id: string;
  label: string;
  kind?: 'list' | 'text' | 'table' | 'sized' | 'other';
  meta?: string;
  children?: TreeNodeData[];
}

export interface CheckableTreeViewProps {
  nodes: TreeNodeData[];
  checkedIds: Set<string>;
  selectedId?: string | null;
  onToggleCheck: (id: string, nextChecked: boolean, descendantIds: string[]) => void;
  onSelect?: (id: string) => void;
  showCheckboxes?: boolean;
  defaultExpanded?: boolean;
  style?: React.CSSProperties;
}

function collectIds(node: TreeNodeData): string[] {
  const out = [node.id];
  for (const ch of node.children || []) {
    out.push(...collectIds(ch));
  }
  return out;
}

const KindIcon: React.FC<{ kind?: TreeNodeData['kind'] }> = ({ kind }) => {
  switch (kind) {
    case 'list':
      return <Columns size={11} style={{ color: DEFAULT_PALETTE.extras[10], flexShrink: 0 }} />;
    case 'table':
      return <Table2 size={11} style={{ color: DEFAULT_PALETTE.extras[3], flexShrink: 0 }} />;
    case 'sized':
      return <Square size={10} style={{ color: DEFAULT_PALETTE.extras[8], flexShrink: 0 }} />;
    case 'text':
    default:
      return <Type size={11} style={{ color: DEFAULT_PALETTE.tertiary, flexShrink: 0 }} />;
  }
};

/**
 * 1-to-1 React recreation of BillBlaze's `components/checkable_treeview/*`
 * (840 lines in Dart). Supports recursive expand/collapse, tri-state parent
 * checkboxes (checked / indeterminate / unchecked), and direct node selection.
 */
export const CheckableTreeView: React.FC<CheckableTreeViewProps> = ({
  nodes,
  checkedIds,
  selectedId,
  onToggleCheck,
  onSelect,
  showCheckboxes = true,
  defaultExpanded = true,
  style,
}) => {
  const initialCollapsed = useMemo(() => {
    if (defaultExpanded) return new Set<string>();
    const all = new Set<string>();
    const walk = (list: TreeNodeData[]) => {
      for (const n of list) {
        if (n.children?.length) {
          all.add(n.id);
          walk(n.children);
        }
      }
    };
    walk(nodes);
    return all;
  }, [defaultExpanded, nodes]);

  const [collapsed, setCollapsed] = useState<Set<string>>(initialCollapsed);

  const toggleExpand = (id: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const getCheckState = (node: TreeNodeData): 'checked' | 'unchecked' | 'indeterminate' => {
    if (!node.children || node.children.length === 0) {
      return checkedIds.has(node.id) ? 'checked' : 'unchecked';
    }
    const allIds = collectIds(node);
    const checkedCount = allIds.filter((id) => checkedIds.has(id)).length;
    if (checkedCount === 0) return 'unchecked';
    if (checkedCount === allIds.length) return 'checked';
    return 'indeterminate';
  };

  const renderNode = (node: TreeNodeData, depth: number) => {
    const hasChildren = Boolean(node.children && node.children.length > 0);
    const isExpanded = !collapsed.has(node.id);
    const state = getCheckState(node);
    const isSelected = selectedId === node.id;

    return (
      <div key={node.id} style={{ display: 'flex', flexDirection: 'column' }}>
        <div
          onClick={() => onSelect?.(node.id)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            padding: '3px 6px',
            paddingLeft: 6 + depth * 14,
            borderRadius: 6,
            cursor: 'pointer',
            background: isSelected ? `${DEFAULT_PALETTE.extras[1]}66` : 'transparent',
            border: isSelected ? `1px solid ${DEFAULT_PALETTE.extras[0]}` : '1px solid transparent',
            fontSize: 11.5,
            color: DEFAULT_PALETTE.extras[0],
            userSelect: 'none',
          }}
        >
          {hasChildren ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleExpand(node.id);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 14,
                height: 14,
                border: 'none',
                background: 'transparent',
                padding: 0,
                cursor: 'pointer',
                color: DEFAULT_PALETTE.extras[0],
                flexShrink: 0,
              }}
            >
              {isExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
            </button>
          ) : (
            <span style={{ width: 14, flexShrink: 0 }} />
          )}

          {showCheckboxes && (
            <input
              type="checkbox"
              checked={state === 'checked'}
              ref={(el) => {
                if (el) el.indeterminate = state === 'indeterminate';
              }}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => {
                const desc = collectIds(node);
                onToggleCheck(node.id, e.target.checked, desc);
              }}
              style={{
                margin: 0,
                width: 12,
                height: 12,
                accentColor: DEFAULT_PALETTE.tertiary,
                cursor: 'pointer',
                flexShrink: 0,
              }}
            />
          )}

          <KindIcon kind={node.kind} />

          <span
            style={{
              flex: 1,
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontWeight: isSelected ? 700 : 500,
            }}
          >
            {node.label}
          </span>

          {node.meta && (
            <span style={{ fontSize: 9.5, color: '#6b7280', fontFamily: 'var(--mono)', flexShrink: 0 }}>
              {node.meta}
            </span>
          )}
        </div>

        {hasChildren && isExpanded && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            {node.children!.map((ch) => renderNode(ch, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="bb-checkable-treeview"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        padding: 4,
        border: `1.5px solid ${DEFAULT_PALETTE.extras[0]}`,
        borderRadius: 10,
        background: '#ffffff',
        ...style,
      }}
    >
      {nodes.length === 0 ? (
        <div style={{ padding: 10, fontSize: 11, color: '#6b7280', textAlign: 'center' }}>No items</div>
      ) : (
        nodes.map((n) => renderNode(n, 0))
      )}
    </div>
  );
};
