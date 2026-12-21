import React, { useState } from 'react';
import {
  ChevronRight,
  Copy,
  Home,
  Layers,
  Plus,
  Replace,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  defaultItemDecoration,
  uid,
  type BoxDecorationSpec,
  type ItemDecoration,
  type LayoutModel,
  type SuperDecoration,
} from './models';

function hex8ToCss(hex: string | null | undefined): string {
  if (!hex || hex === 'transparent') return 'transparent';
  const c = hex.replace('#', '').trim();
  if (c.length === 8) {
    const a = parseInt(c.slice(0, 2), 16) / 255;
    const r = parseInt(c.slice(2, 4), 16);
    const g = parseInt(c.slice(4, 6), 16);
    const b = parseInt(c.slice(6, 8), 16);
    return `rgba(${r},${g},${b},${a.toFixed(2)})`;
  }
  return `#${c}`;
}

function boxDecToCss(b: BoxDecorationSpec): React.CSSProperties {
  const shadows = (b.boxShadow || [])
    .map((s) => `${s.offsetX}px ${s.offsetY}px ${s.blurRadius}px ${s.spreadRadius}px ${hex8ToCss(s.color)}`)
    .join(', ');
  const bgGrad =
    b.gradient && b.gradient.colors.length >= 2
      ? `linear-gradient(90deg, ${b.gradient.colors.map(hex8ToCss).join(', ')})`
      : undefined;
  return {
    backgroundColor: b.color ? hex8ToCss(b.color) : undefined,
    backgroundImage: b.image?.dataUrl
      ? `url(${b.image.dataUrl})`
      : bgGrad,
    backgroundSize: b.image?.fit === 'contain' ? 'contain' : b.image?.fit === 'fill' ? '100% 100%' : 'cover',
    backgroundRepeat: b.image?.repeat === 'repeat' ? 'repeat' : 'no-repeat',
    borderTop: b.border.top.width > 0 ? `${b.border.top.width}px solid ${hex8ToCss(b.border.top.color)}` : undefined,
    borderBottom: b.border.bottom.width > 0 ? `${b.border.bottom.width}px solid ${hex8ToCss(b.border.bottom.color)}` : undefined,
    borderLeft: b.border.left.width > 0 ? `${b.border.left.width}px solid ${hex8ToCss(b.border.left.color)}` : undefined,
    borderRight: b.border.right.width > 0 ? `${b.border.right.width}px solid ${hex8ToCss(b.border.right.color)}` : undefined,
    borderTopLeftRadius: b.borderRadius.tl || undefined,
    borderTopRightRadius: b.borderRadius.tr || undefined,
    borderBottomLeftRadius: b.borderRadius.bl || undefined,
    borderBottomRightRadius: b.borderRadius.br || undefined,
    boxShadow: shadows || undefined,
  };
}

export const DecoratedContainer: React.FC<{
  superDecId: string;
  layout: LayoutModel;
  children: React.ReactNode;
  depth?: number;
}> = ({ superDecId, layout, children, depth = 0 }) => {
  if (!superDecId || superDecId === 'yo' || depth > 8) return <>{children}</>;

  const sup = layout.superDecorationMap[superDecId];
  if (!sup) {
    const single = layout.sheetDecorationMap[superDecId];
    if (!single) return <>{children}</>;
    const tr = single.transform;
    const transformStr = `translate(${tr.translateX}px, ${tr.translateY}px) scale(${tr.scaleX}, ${tr.scaleY}) rotate(${tr.rotateDeg}deg) skew(${tr.skewX}deg, ${tr.skewY}deg)`;
    return (
      <div
        style={{
          padding: `${single.padding[0]}px ${single.padding[3]}px ${single.padding[1]}px ${single.padding[2]}px`,
          margin: `${single.margin[0]}px ${single.margin[3]}px ${single.margin[1]}px ${single.margin[2]}px`,
          transform: transformStr,
          position: 'relative',
          minWidth: 0,
          maxWidth: '100%',
          boxSizing: 'border-box',
          ...boxDecToCss(single.decoration),
        }}
      >
        {children}
      </div>
    );
  }

  let current: React.ReactNode = children;
  for (let i = sup.itemDecorationList.length - 1; i >= 0; i--) {
    const childId = sup.itemDecorationList[i];
    if (layout.superDecorationMap[childId]) {
      current = (
        <DecoratedContainer superDecId={childId} layout={layout} depth={depth + 1}>
          {current}
        </DecoratedContainer>
      );
    } else {
      const deco = layout.sheetDecorationMap[childId];
      if (!deco) continue;
      const tr = deco.transform;
      const transformStr = `translate(${tr.translateX}px, ${tr.translateY}px) scale(${tr.scaleX}, ${tr.scaleY}) rotate(${tr.rotateDeg}deg) skew(${tr.skewX}deg, ${tr.skewY}deg)`;
      current = (
        <div
          style={{
            padding: `${deco.padding[0]}px ${deco.padding[3]}px ${deco.padding[1]}px ${deco.padding[2]}px`,
            margin: `${deco.margin[0]}px ${deco.margin[3]}px ${deco.margin[1]}px ${deco.margin[2]}px`,
            transform: transformStr,
            position: 'relative',
            minWidth: 0,
            maxWidth: '100%',
            boxSizing: 'border-box',
            ...boxDecToCss(deco.decoration),
          }}
        >
          {current}
        </div>
      );
    }
  }
  return <>{current}</>;
};

export const SuperDecorationPanel: React.FC<{
  title: string;
  superDecId: string;
  layout: LayoutModel;
  onAssignSuperDec: (newSuperId: string) => void;
  onUpdateMaps: (
    nextDecMap: Record<string, ItemDecoration>,
    nextSupMap: Record<string, SuperDecoration>,
  ) => void;
  onEditItemDec: (itemDec: ItemDecoration) => void;
}> = ({ title, superDecId, layout, onAssignSuperDec, onUpdateMaps, onEditItemDec }) => {
  const [path, setPath] = useState<string[]>(superDecId && superDecId !== 'yo' ? [superDecId] : []);
  const [layerIdx, setLayerIdx] = useState<number>(-1);
  const [dragLayerIdx, setDragLayerIdx] = useState<number | null>(null);
  const [searchQ, setSearchQ] = useState('');
  const [showLib, setShowLib] = useState(false);

  const curSupId = path[path.length - 1] || superDecId;
  const curSup = curSupId && curSupId !== 'yo' ? layout.superDecorationMap[curSupId] : undefined;

  const createNewSuper = () => {
    const newItem = defaultItemDecoration({ id: uid('dITM'), name: 'Layer 0' });
    const newSup: SuperDecoration = {
      id: uid('dSPR'),
      name: 'New SuperDecor',
      itemDecorationList: [newItem.id],
    };
    onUpdateMaps(
      { ...layout.sheetDecorationMap, [newItem.id]: newItem },
      { ...layout.superDecorationMap, [newSup.id]: newSup },
    );
    onAssignSuperDec(newSup.id);
    setPath([newSup.id]);
    setLayerIdx(0);
    setShowLib(false);
  };

  // Empty / Library state (matches layout_designer.dart lines 23600-23780)
  if (!curSup || showLib) {
    const entries = Object.values(layout.superDecorationMap).filter((s) =>
      s.name.toLowerCase().includes(searchQ.toLowerCase()),
    );
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16, lineHeight: 1.1 }}>Decoration Library</div>
            <div style={{ fontSize: 11, color: 'var(--mute)' }}>Add a new SuperDecoration or select from library.</div>
          </div>
          <button type="button" className="btn btn-sm" onClick={createNewSuper} title="New SuperDecoration">
            <Sparkles size={13} /> New
          </button>
        </div>

        <div className="row" style={{ background: '#293132', borderRadius: 8, padding: '4px 8px', gap: 6 }}>
          <Search size={13} color="#fff" />
          <input
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="searchDecors..."
            style={{ background: 'transparent', border: 0, color: '#fff', fontSize: 12, outline: 'none', width: '100%' }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 230, overflowY: 'auto' }}>
          {entries.length === 0 ? (
            <div className="notice">No SuperDecorations yet. Click <b>New</b> to create one.</div>
          ) : (
            entries.map((s) => (
              <div
                key={s.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  background: '#eaeaea',
                  border: '1px solid #293132',
                  borderRadius: 8,
                  padding: '4px 6px',
                }}
              >
                <div
                  style={{
                    width: 28,
                    height: 32,
                    borderRadius: 5,
                    border: '1px solid #293132',
                    background: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    flexShrink: 0,
                    cursor: 'pointer',
                  }}
                  onClick={() => {
                    onAssignSuperDec(s.id);
                    setPath([s.id]);
                    setLayerIdx(-1);
                    setShowLib(false);
                  }}
                >
                  <DecoratedContainer superDecId={s.id} layout={layout}>
                    <div style={{ width: 12, height: 12 }} />
                  </DecoratedContainer>
                </div>

                <div
                  style={{ flex: 1, minWidth: 0, cursor: 'pointer' }}
                  onClick={() => {
                    onAssignSuperDec(s.id);
                    setPath([s.id]);
                    setLayerIdx(-1);
                    setShowLib(false);
                  }}
                >
                  <div style={{ fontSize: 11.5, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {s.name}
                  </div>
                  <div style={{ fontSize: 9.5, fontFamily: 'var(--mono)', color: 'var(--mute)' }}>
                    {s.itemDecorationList.length} layers
                  </div>
                </div>

                {curSup && curSup.id !== s.id && (
                  <>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      style={{ padding: '2px 5px' }}
                      title="Add this SuperDecoration as a layer"
                      onClick={() => {
                        onUpdateMaps(layout.sheetDecorationMap, {
                          ...layout.superDecorationMap,
                          [curSup.id]: { ...curSup, itemDecorationList: [...curSup.itemDecorationList, s.id] },
                        });
                        setShowLib(false);
                      }}
                    >
                      <Plus size={11} />
                    </button>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      style={{ padding: '2px 5px' }}
                      title="Append child layers into current SuperDecoration"
                      onClick={() => {
                        onUpdateMaps(layout.sheetDecorationMap, {
                          ...layout.superDecorationMap,
                          [curSup.id]: {
                            ...curSup,
                            itemDecorationList: [...curSup.itemDecorationList, ...s.itemDecorationList],
                          },
                        });
                        setShowLib(false);
                      }}
                    >
                      <Copy size={11} />
                    </button>
                    <button
                      type="button"
                      className="btn-ghost btn-sm"
                      style={{ padding: '2px 5px' }}
                      title="Switch to this SuperDecoration"
                      onClick={() => {
                        onAssignSuperDec(s.id);
                        setPath([s.id]);
                        setLayerIdx(-1);
                        setShowLib(false);
                      }}
                    >
                      <Replace size={11} />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  style={{ padding: '2px 5px', color: 'var(--err)' }}
                  title="Delete from library"
                  onClick={() => {
                    const nextMap = { ...layout.superDecorationMap };
                    delete nextMap[s.id];
                    onUpdateMaps(layout.sheetDecorationMap, nextMap);
                  }}
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))
          )}
        </div>
        {curSup && (
          <button type="button" className="btn-ghost btn-sm" onClick={() => setShowLib(false)}>
            Back to {curSup.name}
          </button>
        )}
      </div>
    );
  }

  const addLayerToSuper = () => {
    const newItem = defaultItemDecoration({ id: uid('dITM'), name: `Layer ${curSup.itemDecorationList.length}` });
    const nextSup: SuperDecoration = {
      ...curSup,
      itemDecorationList: [...curSup.itemDecorationList, newItem.id],
    };
    onUpdateMaps(
      { ...layout.sheetDecorationMap, [newItem.id]: newItem },
      { ...layout.superDecorationMap, [curSup.id]: nextSup },
    );
    setLayerIdx(nextSup.itemDecorationList.length - 1);
  };

  const duplicateLayer = (idx: number) => {
    const targetId = curSup.itemDecorationList[idx];
    const src = layout.sheetDecorationMap[targetId];
    if (!src) return;
    const copy: ItemDecoration = { ...src, id: uid('dITM'), name: `${src.name}-copy` };
    const nextList = [...curSup.itemDecorationList];
    nextList.splice(idx + 1, 0, copy.id);
    onUpdateMaps(
      { ...layout.sheetDecorationMap, [copy.id]: copy },
      { ...layout.superDecorationMap, [curSup.id]: { ...curSup, itemDecorationList: nextList } },
    );
    setLayerIdx(idx + 1);
  };

  const deleteLayer = (idx: number) => {
    const nextList = curSup.itemDecorationList.filter((_, i) => i !== idx);
    onUpdateMaps(layout.sheetDecorationMap, {
      ...layout.superDecorationMap,
      [curSup.id]: { ...curSup, itemDecorationList: nextList },
    });
    setLayerIdx(-1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* Header + Live Preview Box */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 58px', gap: 8, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ background: '#293132', color: '#fff', borderRadius: 999, padding: '3px 10px', fontSize: 12, fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{title}</span>
            <button type="button" onClick={() => setShowLib(true)} style={{ background: 'none', border: 0, color: '#f9dc5c', fontSize: 10.5, fontWeight: 700 }}>
              Library
            </button>
          </div>
          <input
            className="input"
            style={{ padding: '2px 6px', fontSize: 12 }}
            value={curSup.name}
            onChange={(e) =>
              onUpdateMaps(layout.sheetDecorationMap, {
                ...layout.superDecorationMap,
                [curSup.id]: { ...curSup, name: e.target.value },
              })
            }
          />
          {/* Breadcrumb */}
          <div className="row" style={{ gap: 2, fontSize: 11 }}>
            <button type="button" className="btn-ghost btn-sm" style={{ padding: '1px 4px' }} onClick={() => { setPath([path[0] || curSup.id]); setLayerIdx(-1); }}>
              <Home size={11} />
            </button>
            {path.map((pid, idx) => (
              <React.Fragment key={pid}>
                <ChevronRight size={11} />
                <button
                  type="button"
                  className="btn-ghost btn-sm"
                  style={{ padding: '1px 5px', fontSize: 10.5 }}
                  onClick={() => { setPath(path.slice(0, idx + 1)); setLayerIdx(-1); }}
                >
                  {idx === 0 ? 'Root' : idx}
                </button>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* 58x72 Live Preview Box */}
        <div style={{ width: 58, height: 72, border: '1px solid #d4d7d4', borderRadius: 8, background: '#f5f6f5', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <DecoratedContainer superDecId={curSup.id} layout={layout}>
            <div style={{ width: 24, height: 24 }} />
          </DecoratedContainer>
        </div>
      </div>

      {/* SuperDecoration Layer Stack */}
      <div style={{ background: '#eaeaea', border: '1px solid #293132', borderRadius: 10, padding: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span style={{ fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Layers size={12} /> Layers ({curSup.itemDecorationList.length})
          </span>
          <button type="button" className="btn-ghost btn-sm" style={{ padding: '2px 7px' }} onClick={addLayerToSuper}>
            <Plus size={12} /> Layer
          </button>
        </div>

        {curSup.itemDecorationList.map((lid, idx) => {
          const itemDec = layout.sheetDecorationMap[lid];
          const nestedSup = layout.superDecorationMap[lid];
          const isAct = layerIdx === idx;
          return (
            <div
              key={`${lid}-${idx}`}
              draggable
              onDragStart={() => setDragLayerIdx(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragLayerIdx === null || dragLayerIdx === idx) return;
                const nextList = [...curSup.itemDecorationList];
                const [moved] = nextList.splice(dragLayerIdx, 1);
                nextList.splice(idx, 0, moved);
                onUpdateMaps(layout.sheetDecorationMap, {
                  ...layout.superDecorationMap,
                  [curSup.id]: { ...curSup, itemDecorationList: nextList },
                });
                setDragLayerIdx(null);
              }}
              className={`layer-row ${isAct ? 'active' : ''}`}
              style={{ padding: '4px 6px', cursor: 'grab' }}
              onClick={() => {
                if (nestedSup) {
                  setPath([...path, nestedSup.id]);
                  setLayerIdx(-1);
                } else if (itemDec) {
                  setLayerIdx(idx);
                  onEditItemDec(itemDec);
                }
              }}
            >
              <span style={{ fontSize: 11, fontFamily: 'var(--mono)', fontWeight: 700 }}>{idx}</span>
              <span style={{ flex: 1, fontSize: 11.5, fontWeight: 600 }}>
                {nestedSup ? `[Super] ${nestedSup.name}` : itemDec?.name || lid}
              </span>
              <button type="button" className="btn-ghost btn-sm" style={{ padding: '1px 4px', border: 0 }} onClick={(e) => { e.stopPropagation(); duplicateLayer(idx); }} title="Duplicate Layer">
                <Copy size={11} />
              </button>
              <button type="button" className="btn-ghost btn-sm" style={{ padding: '1px 4px', border: 0, color: 'var(--err)' }} onClick={(e) => { e.stopPropagation(); deleteLayer(idx); }} title="Delete Layer">
                <Trash2 size={11} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
