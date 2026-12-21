import React, { useState } from 'react';
import { Copy, Plus, Save, Trash2 } from 'lucide-react';
import { uid, type BoxDecorationSpec, type ItemDecoration, type LayoutModel } from './models';
import { BillBlazeColorPicker } from './BillBlazeColorPicker';

type DecSubTab = 'library' | 'padding' | 'box' | 'shadow' | 'image' | 'transform';

export const DecorationSuiteEditor: React.FC<{
  dec: ItemDecoration;
  layout: LayoutModel;
  onUpdateDec: (patch: Partial<ItemDecoration>) => void;
  onSavePreset: (d: ItemDecoration) => void;
  onApplyPreset: (d: ItemDecoration) => void;
}> = ({ dec, layout, onUpdateDec, onSavePreset, onApplyPreset }) => {
  const [sub, setSub] = useState<DecSubTab>('box');
  const presets = Object.values(layout.sheetDecorationMap || {});

  const updateBox = (patch: Partial<BoxDecorationSpec>) => {
    onUpdateDec({ decoration: { ...dec.decoration, ...patch } });
  };

  return (
    <div style={{ borderTop: '1px solid var(--line)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
        {([
          ['library', 'Library'],
          ['padding', 'Pad/Mar'],
          ['box', 'Box/Border'],
          ['shadow', 'Shadow'],
          ['image', 'Image'],
          ['transform', 'Transform'],
        ] as const).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            className={`btn-ghost btn-sm ${sub === k ? 'btn-ye' : ''}`}
            style={{ padding: '2px 6px', fontSize: 10.5 }}
            onClick={() => setSub(k)}
          >
            {lbl}
          </button>
        ))}
      </div>

      {sub === 'library' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => onSavePreset({ ...dec, id: uid('PRESET'), name: `${dec.name || 'Style'} Preset` })}
          >
            <Save size={12} /> Save Style to Library
          </button>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 150, overflowY: 'auto' }}>
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                className="btn-ghost btn-sm"
                style={{ justifyContent: 'space-between' }}
                onClick={() => onApplyPreset(p)}
              >
                <span>{p.name}</span>
                <span style={{ width: 14, height: 14, borderRadius: 4, border: '1px solid #293132', background: p.decoration.color ? `#${p.decoration.color.slice(-6)}` : '#fff' }} />
              </button>
            ))}
          </div>
        </div>
      )}

      {sub === 'padding' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="field-label">Padding [Top, Bottom, Left, Right]</span>
          <div className="grid-2" style={{ gap: 4 }}>
            {(['Top', 'Bottom', 'Left', 'Right'] as const).map((lbl, i) => (
              <label key={lbl} className="row" style={{ justifyContent: 'space-between', fontSize: 11 }}>
                <span
                  style={{ cursor: 'ew-resize', fontWeight: 600 }}
                  title="Drag horizontally to scrub (Ctrl=10x, Shift=0.1x)"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    const startX = e.clientX;
                    const base = dec.padding[i];
                    const onMove = (ev: MouseEvent) => {
                      const mult = ev.ctrlKey || ev.metaKey ? 10 : ev.shiftKey ? 0.1 : 1;
                      const next: [number, number, number, number] = [...dec.padding] as [number, number, number, number];
                      next[i] = Math.max(0, +(base + (ev.clientX - startX) * mult).toFixed(1));
                      onUpdateDec({ padding: next });
                    };
                    const onUp = () => {
                      window.removeEventListener('mousemove', onMove);
                      window.removeEventListener('mouseup', onUp);
                    };
                    window.addEventListener('mousemove', onMove);
                    window.addEventListener('mouseup', onUp);
                  }}
                >
                  {lbl}
                </span>
                <input
                  type="number"
                  className="input mono"
                  style={{ width: 56, padding: '2px 5px', fontSize: 11 }}
                  value={dec.padding[i]}
                  onChange={(e) => {
                    const next: [number, number, number, number] = [...dec.padding] as [number, number, number, number];
                    next[i] = Math.max(0, Number(e.target.value));
                    onUpdateDec({ padding: next });
                  }}
                />
              </label>
            ))}
          </div>
          <span className="field-label">Margin [Top, Bottom, Left, Right]</span>
          <div className="grid-2" style={{ gap: 4 }}>
            {(['Top', 'Bottom', 'Left', 'Right'] as const).map((lbl, i) => (
              <label key={lbl} className="row" style={{ justifyContent: 'space-between', fontSize: 11 }}>
                <span
                  style={{ cursor: 'ew-resize', fontWeight: 600 }}
                  title="Drag horizontally to scrub (Ctrl=10x, Shift=0.1x)"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    const startX = e.clientX;
                    const base = dec.margin[i];
                    const onMove = (ev: MouseEvent) => {
                      const mult = ev.ctrlKey || ev.metaKey ? 10 : ev.shiftKey ? 0.1 : 1;
                      const next: [number, number, number, number] = [...dec.margin] as [number, number, number, number];
                      next[i] = Math.max(0, +(base + (ev.clientX - startX) * mult).toFixed(1));
                      onUpdateDec({ margin: next });
                    };
                    const onUp = () => {
                      window.removeEventListener('mousemove', onMove);
                      window.removeEventListener('mouseup', onUp);
                    };
                    window.addEventListener('mousemove', onMove);
                    window.addEventListener('mouseup', onUp);
                  }}
                >
                  {lbl}
                </span>
                <input
                  type="number"
                  className="input mono"
                  style={{ width: 56, padding: '2px 5px', fontSize: 11 }}
                  value={dec.margin[i]}
                  onChange={(e) => {
                    const next: [number, number, number, number] = [...dec.margin] as [number, number, number, number];
                    next[i] = Math.max(0, Number(e.target.value));
                    onUpdateDec({ margin: next });
                  }}
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {sub === 'box' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <BillBlazeColorPicker
            label="bg color"
            value={dec.decoration.color || '#FFFFFFFF'}
            onChange={(c) => updateBox({ color: c })}
          />
          <BillBlazeColorPicker
            label="border color"
            value={dec.decoration.border.top.color || '#FF293132'}
            onChange={(c) => {
              const b = dec.decoration.border;
              updateBox({
                border: {
                  left: { width: b.left.width, color: c },
                  right: { width: b.right.width, color: c },
                  top: { width: b.top.width, color: c },
                  bottom: { width: b.bottom.width, color: c },
                },
              });
            }}
          />
          <div className="grid-2" style={{ gap: 5 }}>
            <label className="field">
              <span
                className="field-label"
                style={{ cursor: 'ew-resize' }}
                title="Drag horizontally to scrub Border Width"
                onMouseDown={(e) => {
                  e.preventDefault();
                  const startX = e.clientX;
                  const base = dec.decoration.border.top.width;
                  const c = dec.decoration.border.top.color;
                  const onMove = (ev: MouseEvent) => {
                    const w = Math.max(0, Math.min(12, +(base + (ev.clientX - startX) * 0.25).toFixed(1)));
                    updateBox({ border: { left: { width: w, color: c }, right: { width: w, color: c }, top: { width: w, color: c }, bottom: { width: w, color: c } } });
                  };
                  const onUp = () => {
                    window.removeEventListener('mousemove', onMove);
                    window.removeEventListener('mouseup', onUp);
                  };
                  window.addEventListener('mousemove', onMove);
                  window.addEventListener('mouseup', onUp);
                }}
              >
                Border W
              </span>
              <input
                type="number"
                className="input mono"
                min={0}
                max={12}
                value={dec.decoration.border.top.width}
                onChange={(e) => {
                  const w = Math.max(0, Number(e.target.value));
                  const c = dec.decoration.border.top.color;
                  updateBox({ border: { left: { width: w, color: c }, right: { width: w, color: c }, top: { width: w, color: c }, bottom: { width: w, color: c } } });
                }}
              />
            </label>
            <label className="field">
              <span
                className="field-label"
                style={{ cursor: 'ew-resize' }}
                title="Drag horizontally to scrub all BorderRadius"
                onMouseDown={(e) => {
                  e.preventDefault();
                  const startX = e.clientX;
                  const base = dec.decoration.borderRadius.tl;
                  const onMove = (ev: MouseEvent) => {
                    const r = Math.max(0, Math.min(48, Math.round(base + (ev.clientX - startX) * 0.5)));
                    updateBox({ borderRadius: { tl: r, tr: r, bl: r, br: r } });
                  };
                  const onUp = () => {
                    window.removeEventListener('mousemove', onMove);
                    window.removeEventListener('mouseup', onUp);
                  };
                  window.addEventListener('mousemove', onMove);
                  window.addEventListener('mouseup', onUp);
                }}
              >
                Radius (all)
              </span>
              <input
                type="number"
                className="input mono"
                min={0}
                max={48}
                value={dec.decoration.borderRadius.tl}
                onChange={(e) => {
                  const r = Math.max(0, Number(e.target.value));
                  updateBox({ borderRadius: { tl: r, tr: r, bl: r, br: r } });
                }}
              />
            </label>
          </div>
          <div className="grid-2" style={{ gap: 4 }}>
            {(['top', 'bottom', 'left', 'right'] as const).map((side) => (
              <label key={side} className="row" style={{ justifyContent: 'space-between', fontSize: 11 }}>
                <span
                  style={{ cursor: 'ew-resize', fontWeight: 600 }}
                  title={`Drag horizontally to scrub ${side} border width`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    const startX = e.clientX;
                    const base = dec.decoration.border[side].width;
                    const onMove = (ev: MouseEvent) => {
                      const w = Math.max(0, Math.min(12, +(base + (ev.clientX - startX) * 0.25).toFixed(1)));
                      updateBox({
                        border: {
                          ...dec.decoration.border,
                          [side]: { ...dec.decoration.border[side], width: w },
                        },
                      });
                    };
                    const onUp = () => {
                      window.removeEventListener('mousemove', onMove);
                      window.removeEventListener('mouseup', onUp);
                    };
                    window.addEventListener('mousemove', onMove);
                    window.addEventListener('mouseup', onUp);
                  }}
                >
                  {side}
                </span>
                <input
                  type="number"
                  className="input mono"
                  style={{ width: 54, padding: '2px 5px', fontSize: 11 }}
                  min={0}
                  max={12}
                  step={0.5}
                  value={dec.decoration.border[side].width}
                  onChange={(e) =>
                    updateBox({
                      border: {
                        ...dec.decoration.border,
                        [side]: { ...dec.decoration.border[side], width: Math.max(0, Number(e.target.value)) },
                      },
                    })
                  }
                />
              </label>
            ))}
          </div>
          <div className="grid-2" style={{ gap: 4 }}>
            {([
              ['TL', 'tl'],
              ['TR', 'tr'],
              ['BL', 'bl'],
              ['BR', 'br'],
            ] as const).map(([lbl, key]) => (
              <label key={key} className="row" style={{ justifyContent: 'space-between', fontSize: 11 }}>
                <span>{lbl}</span>
                <input
                  type="number"
                  className="input mono"
                  style={{ width: 54, padding: '2px 5px', fontSize: 11 }}
                  min={0}
                  max={48}
                  value={dec.decoration.borderRadius[key]}
                  onChange={(e) =>
                    updateBox({
                      borderRadius: {
                        ...dec.decoration.borderRadius,
                        [key]: Math.max(0, Number(e.target.value)),
                      },
                    })
                  }
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {sub === 'shadow' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() =>
              updateBox({
                boxShadow: [...dec.decoration.boxShadow, { color: '#FF293132', offsetX: 3, offsetY: 3, blurRadius: 0, spreadRadius: 0 }],
              })
            }
          >
            <Plus size={12} /> Add BoxShadow
          </button>
          {dec.decoration.boxShadow.map((sh, idx) => (
            <div
              key={idx}
              style={{
                background: '#f5f6f5',
                padding: 6,
                borderRadius: 8,
                border: '1px solid #293132',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div className="row" style={{ justifyContent: 'space-between', fontSize: 11 }}>
                <b>Shadow #{idx + 1}</b>
                <div className="row" style={{ gap: 3 }}>
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    style={{ padding: '1px 5px' }}
                    title="Duplicate Shadow"
                    onClick={() => {
                      const next = [...dec.decoration.boxShadow];
                      next.splice(idx + 1, 0, { ...sh });
                      updateBox({ boxShadow: next });
                    }}
                  >
                    <Copy size={11} />
                  </button>
                  <button
                    type="button"
                    className="btn-ghost btn-sm"
                    style={{ padding: '1px 5px', color: 'var(--err)' }}
                    title="Delete Shadow"
                    onClick={() => updateBox({ boxShadow: dec.decoration.boxShadow.filter((_, i) => i !== idx) })}
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              </div>
              <div className="grid-2" style={{ gap: 4 }}>
                {(['offsetX', 'offsetY', 'blurRadius', 'spreadRadius'] as const).map((k) => (
                  <label key={k} className="row" style={{ justifyContent: 'space-between', fontSize: 10.5 }}>
                    <span
                      style={{ cursor: 'ew-resize', fontWeight: 600 }}
                      title={`Drag horizontally to scrub ${k}`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        const startX = e.clientX;
                        const base = sh[k];
                        const onMove = (ev: MouseEvent) => {
                          const minVal = k === 'blurRadius' || k === 'spreadRadius' ? 0 : -100;
                          const val = Math.max(minVal, +(base + (ev.clientX - startX) * 0.5).toFixed(1));
                          const next = dec.decoration.boxShadow.map((x, i) => (i === idx ? { ...x, [k]: val } : x));
                          updateBox({ boxShadow: next });
                        };
                        const onUp = () => {
                          window.removeEventListener('mousemove', onMove);
                          window.removeEventListener('mouseup', onUp);
                        };
                        window.addEventListener('mousemove', onMove);
                        window.addEventListener('mouseup', onUp);
                      }}
                    >
                      {k}
                    </span>
                    <input
                      type="number"
                      className="input mono"
                      style={{ width: 48, padding: '2px 4px', fontSize: 10.5 }}
                      value={sh[k]}
                      onChange={(e) => {
                        const next = dec.decoration.boxShadow.map((x, i) => (i === idx ? { ...x, [k]: Number(e.target.value) } : x));
                        updateBox({ boxShadow: next });
                      }}
                    />
                  </label>
                ))}
              </div>
              <BillBlazeColorPicker
                label="shadow color"
                value={sh.color}
                onChange={(c) => {
                  const next = dec.decoration.boxShadow.map((x, i) => (i === idx ? { ...x, color: c } : x));
                  updateBox({ boxShadow: next });
                }}
              />
            </div>
          ))}
        </div>
      )}

      {sub === 'image' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const rd = new FileReader();
              rd.onload = () =>
                updateBox({
                  image: { dataUrl: String(rd.result), fit: 'cover', repeat: 'noRepeat', opacity: 1, scale: 1, invertColors: false },
                });
              rd.readAsDataURL(f);
            }}
          />
          {dec.decoration.image && (
            <>
              <div className="grid-2" style={{ gap: 5 }}>
                <label className="field">
                  <span className="field-label">Fit</span>
                  <select
                    className="select"
                    value={dec.decoration.image.fit}
                    onChange={(e) =>
                      updateBox({
                        image: {
                          ...dec.decoration.image!,
                          fit: e.target.value as 'cover' | 'contain' | 'fill' | 'none' | 'scaleDown',
                        },
                      })
                    }
                  >
                    <option value="cover">cover</option>
                    <option value="contain">contain</option>
                    <option value="fill">fill</option>
                    <option value="none">none</option>
                    <option value="scaleDown">scaleDown</option>
                  </select>
                </label>
                <label className="field">
                  <span className="field-label">Repeat</span>
                  <select
                    className="select"
                    value={dec.decoration.image.repeat}
                    onChange={(e) =>
                      updateBox({
                        image: {
                          ...dec.decoration.image!,
                          repeat: e.target.value as 'noRepeat' | 'repeat' | 'repeatX' | 'repeatY',
                        },
                      })
                    }
                  >
                    <option value="noRepeat">noRepeat</option>
                    <option value="repeat">repeat</option>
                    <option value="repeatX">repeatX</option>
                    <option value="repeatY">repeatY</option>
                  </select>
                </label>
              </div>
              <label className="row" style={{ justifyContent: 'space-between', fontSize: 11 }}>
                <span>Scale ({dec.decoration.image.scale.toFixed(1)}x)</span>
                <input
                  type="range"
                  min={0.2}
                  max={3}
                  step={0.1}
                  value={dec.decoration.image.scale}
                  onChange={(e) => updateBox({ image: { ...dec.decoration.image!, scale: Number(e.target.value) } })}
                />
              </label>
              <label className="row" style={{ justifyContent: 'space-between', fontSize: 11 }}>
                <span>Opacity ({Math.round(dec.decoration.image.opacity * 100)}%)</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={dec.decoration.image.opacity}
                  onChange={(e) =>
                    updateBox({ image: { ...dec.decoration.image!, opacity: Number(e.target.value) } })
                  }
                />
              </label>
              <label className="row" style={{ gap: 6, fontSize: 11 }}>
                <input
                  type="checkbox"
                  checked={dec.decoration.image.invertColors}
                  onChange={(e) => updateBox({ image: { ...dec.decoration.image!, invertColors: e.target.checked } })}
                />
                <span>invertColors</span>
              </label>
              <button type="button" className="btn-ghost btn-sm" onClick={() => updateBox({ image: null })}>
                Remove Background Image
              </button>
            </>
          )}
        </div>
      )}

      {sub === 'transform' && (
        <div className="grid-2" style={{ gap: 5 }}>
          {([
            ['Translate X', 'translateX'],
            ['Translate Y', 'translateY'],
            ['Rotate °', 'rotateDeg'],
            ['Scale X', 'scaleX'],
            ['Scale Y', 'scaleY'],
            ['Skew X', 'skewX'],
            ['Skew Y', 'skewY'],
          ] as const).map(([lbl, key]) => (
            <label key={key} className="field">
              <span
                className="field-label"
                style={{ cursor: 'ew-resize' }}
                title={`Drag horizontally to scrub ${lbl}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  const startX = e.clientX;
                  const base = dec.transform[key];
                  const mult = key.startsWith('scale') ? 0.02 : 0.5;
                  const onMove = (ev: MouseEvent) => {
                    const next = +(base + (ev.clientX - startX) * mult).toFixed(2);
                    onUpdateDec({ transform: { ...dec.transform, [key]: next } });
                  };
                  const onUp = () => {
                    window.removeEventListener('mousemove', onMove);
                    window.removeEventListener('mouseup', onUp);
                  };
                  window.addEventListener('mousemove', onMove);
                  window.addEventListener('mouseup', onUp);
                }}
              >
                {lbl}
              </span>
              <input
                type="number"
                step={key.startsWith('scale') ? 0.1 : 1}
                className="input mono"
                value={dec.transform[key]}
                onChange={(e) => onUpdateDec({ transform: { ...dec.transform, [key]: Number(e.target.value) } })}
              />
            </label>
          ))}
        </div>
      )}
    </div>
  );
};
