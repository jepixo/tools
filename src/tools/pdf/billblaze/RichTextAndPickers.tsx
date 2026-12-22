import React from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Calendar,
  Clock,
  Code,
  DollarSign,
  Italic,
  List,
  ListOrdered,
  Phone,
  Quote,
  Strikethrough,
  Subscript,
  Superscript,
  Underline,
} from 'lucide-react';
import type { ItemDecoration, LayoutModel, QuillAttributes, SheetTextNode } from './models';
import { collectTables, collectTextNodes } from './engine';

export const QuillTextToolbar: React.FC<{
  attrs: QuillAttributes;
  dec: ItemDecoration;
  onUpdateAttrs: (patch: Partial<QuillAttributes>) => void;
  onUpdateDec: (patch: Partial<ItemDecoration>) => void;
}> = ({ attrs, dec, onUpdateAttrs, onUpdateDec }) => {
  const startScrub = (
    e: React.MouseEvent,
    startVal: number,
    minVal: number,
    apply: (next: number) => void,
  ) => {
    e.preventDefault();
    const startX = e.clientX;
    const onMove = (ev: MouseEvent) => {
      const mult = ev.ctrlKey || ev.metaKey ? 2 : ev.shiftKey ? 0.1 : 0.5;
      const next = Math.max(minVal, +(startVal + (ev.clientX - startX) * mult).toFixed(2));
      apply(next);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 6, background: '#f5f6f5', borderRadius: 10, border: '1px solid #293132' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        <select
          className="select"
          style={{ width: 'auto', padding: '2px 6px', fontSize: 11 }}
          value={dec.fontFamily}
          onChange={(e) => {
            const f = e.target.value as ItemDecoration['fontFamily'];
            onUpdateDec({ fontFamily: f });
            onUpdateAttrs({ font: f });
          }}
        >
          <option value="Lexend">Lexend</option>
          <option value="LeagueSpartan">LeagueSpartan</option>
          <option value="Abril Fatface">Abril Fatface</option>
          <option value="PressStart2P">PressStart2P</option>
          <option value="Silkscreen">Silkscreen</option>
          <option value="RedactedScript">RedactedScript</option>
          <option value="Helvetica">Helvetica</option>
          <option value="Times">Times</option>
          <option value="Courier">Courier</option>
        </select>

        <button
          type="button"
          className={`btn-ghost btn-sm ${attrs.bold || dec.fontWeight === 'bold' ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => {
            const next = !(attrs.bold || dec.fontWeight === 'bold');
            onUpdateAttrs({ bold: next });
            onUpdateDec({ fontWeight: next ? 'bold' : 'normal' });
          }}
          title="Bold"
        >
          <Bold size={12} />
        </button>

        <button
          type="button"
          className={`btn-ghost btn-sm ${attrs.italic || dec.italic ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => {
            const next = !(attrs.italic || dec.italic);
            onUpdateAttrs({ italic: next });
            onUpdateDec({ italic: next });
          }}
          title="Italic"
        >
          <Italic size={12} />
        </button>

        <button
          type="button"
          className={`btn-ghost btn-sm ${attrs.underline ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => onUpdateAttrs({ underline: !attrs.underline })}
          title="Underline"
        >
          <Underline size={12} />
        </button>

        <button
          type="button"
          className={`btn-ghost btn-sm ${attrs.strike ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => onUpdateAttrs({ strike: !attrs.strike })}
          title="Strikethrough"
        >
          <Strikethrough size={12} />
        </button>

        <button
          type="button"
          className={`btn-ghost btn-sm ${dec.textAlign === 'left' ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => {
            onUpdateDec({ textAlign: 'left' });
            onUpdateAttrs({ align: 'left' });
          }}
          title="Align Left"
        >
          <AlignLeft size={12} />
        </button>
        <button
          type="button"
          className={`btn-ghost btn-sm ${dec.textAlign === 'center' ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => {
            onUpdateDec({ textAlign: 'center' });
            onUpdateAttrs({ align: 'center' });
          }}
          title="Align Center"
        >
          <AlignCenter size={12} />
        </button>
        <button
          type="button"
          className={`btn-ghost btn-sm ${dec.textAlign === 'right' ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => {
            onUpdateDec({ textAlign: 'right' });
            onUpdateAttrs({ align: 'right' });
          }}
          title="Align Right"
        >
          <AlignRight size={12} />
        </button>
        <button
          type="button"
          className={`btn-ghost btn-sm ${attrs.align === 'justify' ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => onUpdateAttrs({ align: 'justify' })}
          title="Justify"
        >
          <AlignJustify size={12} />
        </button>

        <button
          type="button"
          className={`btn-ghost btn-sm ${attrs.blockquote ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => onUpdateAttrs({ blockquote: !attrs.blockquote })}
          title="Blockquote"
        >
          <Quote size={12} />
        </button>
        <button
          type="button"
          className={`btn-ghost btn-sm ${attrs.codeBlock ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => onUpdateAttrs({ codeBlock: !attrs.codeBlock })}
          title="Code Block"
        >
          <Code size={12} />
        </button>
        <button
          type="button"
          className={`btn-ghost btn-sm ${attrs.list === 'bullet' ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => onUpdateAttrs({ list: attrs.list === 'bullet' ? null : 'bullet' })}
          title="Bullet List"
        >
          <List size={12} />
        </button>
        <button
          type="button"
          className={`btn-ghost btn-sm ${attrs.list === 'ordered' ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => onUpdateAttrs({ list: attrs.list === 'ordered' ? null : 'ordered' })}
          title="Numbered List"
        >
          <ListOrdered size={12} />
        </button>
        <button
          type="button"
          className={`btn-ghost btn-sm ${attrs.script === 'sub' ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => onUpdateAttrs({ script: attrs.script === 'sub' ? null : 'sub' })}
          title="Subscript"
        >
          <Subscript size={12} />
        </button>
        <button
          type="button"
          className={`btn-ghost btn-sm ${attrs.script === 'super' ? 'btn-ye' : ''}`}
          style={{ padding: '3px 6px' }}
          onClick={() => onUpdateAttrs({ script: attrs.script === 'super' ? null : 'super' })}
          title="Superscript"
        >
          <Superscript size={12} />
        </button>
      </div>

      {/* Drag-to-scrub Font Metrics (size, letter, word, line) */}
      <div className="grid-2" style={{ gap: 4 }}>
        <label className="row" style={{ justifyContent: 'space-between', fontSize: 11 }}>
          <span
            style={{ cursor: 'ew-resize', fontWeight: 600 }}
            title="Drag horizontally to scrub font size"
            onMouseDown={(e) =>
              startScrub(e, dec.fontSize, 6, (v) => {
                onUpdateDec({ fontSize: v });
                onUpdateAttrs({ size: v });
              })
            }
          >
            size
          </span>
          <input
            type="number"
            className="input mono"
            style={{ width: 52, padding: '2px 4px', fontSize: 11 }}
            min={6}
            max={96}
            value={dec.fontSize}
            onChange={(e) => {
              const s = Math.max(6, Number(e.target.value));
              onUpdateDec({ fontSize: s });
              onUpdateAttrs({ size: s });
            }}
          />
        </label>

        <label className="row" style={{ justifyContent: 'space-between', fontSize: 11 }}>
          <span
            style={{ cursor: 'ew-resize', fontWeight: 600 }}
            title="Drag horizontally to scrub letter spacing"
            onMouseDown={(e) =>
              startScrub(e, Number(attrs.letterSpacing || 0), -5, (v) => onUpdateAttrs({ letterSpacing: v }))
            }
          >
            letter
          </span>
          <input
            type="number"
            step={0.5}
            className="input mono"
            style={{ width: 52, padding: '2px 4px', fontSize: 11 }}
            value={attrs.letterSpacing ?? 0}
            onChange={(e) => onUpdateAttrs({ letterSpacing: Number(e.target.value) })}
          />
        </label>

        <label className="row" style={{ justifyContent: 'space-between', fontSize: 11 }}>
          <span
            style={{ cursor: 'ew-resize', fontWeight: 600 }}
            title="Drag horizontally to scrub word spacing"
            onMouseDown={(e) =>
              startScrub(e, Number(attrs.wordSpacing || 0), -5, (v) => onUpdateAttrs({ wordSpacing: v }))
            }
          >
            word
          </span>
          <input
            type="number"
            step={0.5}
            className="input mono"
            style={{ width: 52, padding: '2px 4px', fontSize: 11 }}
            value={attrs.wordSpacing ?? 0}
            onChange={(e) => onUpdateAttrs({ wordSpacing: Number(e.target.value) })}
          />
        </label>

        <label className="row" style={{ justifyContent: 'space-between', fontSize: 11 }}>
          <span
            style={{ cursor: 'ew-resize', fontWeight: 600 }}
            title="Drag horizontally to scrub line height"
            onMouseDown={(e) =>
              startScrub(e, Number(attrs.lineHeight || 1.2), 0.6, (v) => onUpdateAttrs({ lineHeight: v }))
            }
          >
            line
          </span>
          <input
            type="number"
            step={0.1}
            className="input mono"
            style={{ width: 52, padding: '2px 4px', fontSize: 11 }}
            value={attrs.lineHeight ?? 1.2}
            onChange={(e) => onUpdateAttrs({ lineHeight: Number(e.target.value) })}
          />
        </label>
      </div>
    </div>
  );
};

export const TypeQuickPickers: React.FC<{
  node: SheetTextNode;
  onSetValue: (val: string) => void;
}> = ({ node, onSetValue }) => {
  if (node.textType === 'date') {
    return (
      <label className="row" style={{ gap: 6, fontSize: 11.5 }}>
        <Calendar size={13} />
        <span>Pick Date:</span>
        <input
          type="date"
          className="input"
          style={{ width: 'auto', padding: '2px 6px', fontSize: 11.5 }}
          onChange={(e) => onSetValue(e.target.value)}
        />
      </label>
    );
  }
  if (node.textType === 'time') {
    return (
      <label className="row" style={{ gap: 6, fontSize: 11.5 }}>
        <Clock size={13} />
        <span>Pick Time:</span>
        <input
          type="time"
          className="input"
          style={{ width: 'auto', padding: '2px 6px', fontSize: 11.5 }}
          onChange={(e) => onSetValue(e.target.value)}
        />
      </label>
    );
  }
  if (node.textType === 'phone') {
    return (
      <div className="row" style={{ gap: 4, fontSize: 11.5 }}>
        <Phone size={13} />
        {['+91 ', '+1 ', '+44 ', '+971 '].map((cc) => (
          <button key={cc} type="button" className="btn-ghost btn-sm" style={{ padding: '2px 6px' }} onClick={() => onSetValue(cc)}>
            {cc.trim()}
          </button>
        ))}
      </div>
    );
  }
  if (node.textType === 'number') {
    return (
      <div className="row" style={{ gap: 4, fontSize: 11.5 }}>
        <DollarSign size={13} />
        {['₹', '$', '€', '£', '¥'].map((sym) => (
          <button
            key={sym}
            type="button"
            className="btn-ghost btn-sm"
            style={{ padding: '2px 6px' }}
            onClick={() => onSetValue(`${sym}${node.deltaOps.map((o) => o.insert).join('')}`)}
          >
            {sym}
          </button>
        ))}
      </div>
    );
  }
  return null;
};

export const FormulaBuilderPanel: React.FC<{
  formula: string;
  layout: LayoutModel;
  onChangeFormula: (f: string) => void;
}> = ({ formula, layout, onChangeFormula }) => {
  const [fnSearch, setFnSearch] = React.useState('');
  const [fieldSearch, setFieldSearch] = React.useState('');
  const [showLib, setShowLib] = React.useState<'none' | 'functions' | 'fields'>('none');
  const tables = layout.spreadSheetList.flatMap(collectTables);
  const fields = layout.spreadSheetList.flatMap(collectTextNodes).filter((t) => t.name);
  const colLetter = (c: number) => String.fromCharCode(65 + (c % 26));

  const uniFns = [
    { key: 'SUM', snippet: 'SUM()', desc: 'UniStat: Sum range' },
    { key: 'AVG', snippet: 'AVG()', desc: 'UniStat: Average' },
    { key: 'MIN', snippet: 'MIN()', desc: 'UniStat: Minimum' },
    { key: 'MAX', snippet: 'MAX()', desc: 'UniStat: Maximum' },
    { key: 'COUNT', snippet: 'COUNT()', desc: 'UniStat: Count' },
  ];
  const biFns = [
    { key: 'ADD', snippet: 'ADD(a,b)', desc: 'BiStat: a + b' },
    { key: 'SUB', snippet: 'SUB(a,b)', desc: 'BiStat: a - b' },
    { key: 'MUL', snippet: 'MUL(a,b)', desc: 'BiStat: a * b' },
    { key: 'DIV', snippet: 'DIV(a,b)', desc: 'BiStat: a / b' },
    { key: 'ROUND', snippet: 'ROUND(a,2)', desc: 'BiStat: Round decimals' },
  ];
  const genFns = [
    { key: 'UID', snippet: 'UID()', desc: 'UidGenerator: Unique ID' },
    { key: 'DATE', snippet: 'DATE()', desc: 'System Date' },
    { key: 'TIME', snippet: 'TIME()', desc: 'System Time' },
  ];

  const allFns = [...uniFns, ...biFns, ...genFns].filter((f) =>
    f.key.toLowerCase().includes(fnSearch.toLowerCase()) || f.desc.toLowerCase().includes(fnSearch.toLowerCase()),
  );

  const insertSnippet = (snip: string) => {
    if (!formula) onChangeFormula(`=${snip}`);
    else onChangeFormula(`${formula}${snip}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, background: '#f5f6f5', padding: 8, borderRadius: 10, border: '1px solid #293132' }}>
      <div className="row" style={{ justifyContent: 'space-between', gap: 4 }}>
        <span className="field-label">∫ math &amp; uidGenerator</span>
        <div className="row" style={{ gap: 4 }}>
          <button
            type="button"
            className={`btn-ghost btn-sm ${showLib === 'fields' ? 'btn-ye' : ''}`}
            style={{ padding: '2px 7px', fontSize: 10.5 }}
            onClick={() => setShowLib((s) => (s === 'fields' ? 'none' : 'fields'))}
          >
            textFields
          </button>
          <button
            type="button"
            className={`btn-ghost btn-sm ${showLib === 'functions' ? 'btn-ye' : ''}`}
            style={{ padding: '2px 7px', fontSize: 10.5 }}
            onClick={() => setShowLib((s) => (s === 'functions' ? 'none' : 'functions'))}
          >
            Functions
          </button>
        </div>
      </div>

      <input
        className="input mono"
        placeholder="=SUM(itemSheet!E2:E3) or =@rate*@qty"
        value={formula}
        onChange={(e) => onChangeFormula(e.target.value)}
      />

      {showLib === 'fields' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, background: '#293132', color: '#fff', padding: 8, borderRadius: 12 }}>
          <input
            className="input"
            style={{ padding: '3px 8px', fontSize: 11.5, background: '#1c110a', color: '#fff', borderColor: 'rgba(255,255,255,0.25)' }}
            placeholder="searchFields..."
            value={fieldSearch}
            onChange={(e) => setFieldSearch(e.target.value)}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
            {layout.spreadSheetList.map((pageRoot, pIdx) => {
              const pFields = collectTextNodes(pageRoot).filter(
                (t) => t.name && t.name.toLowerCase().includes(fieldSearch.toLowerCase()),
              );
              const pTables = collectTables(pageRoot);
              if (!pFields.length && !pTables.length) return null;
              return (
                <div key={pageRoot.id} style={{ background: 'rgba(255,255,255,0.08)', borderRadius: 8, padding: 6, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#fff' }}>Page {pIdx + 1}</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                    {pFields.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        style={{ background: '#4caf50', color: '#fff', border: 0, borderRadius: 5, padding: '2px 7px', fontSize: 11, fontWeight: 600 }}
                        onClick={() => insertSnippet(`@${f.name}`)}
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                  {pTables.map((tbl) => (
                    <div key={tbl.id} style={{ marginTop: 4 }}>
                      <div style={{ background: '#2563eb', color: '#fff', borderRadius: 5, padding: '2px 6px', fontSize: 11, fontWeight: 700, marginBottom: 3 }}>
                        {tbl.name}
                      </div>
                      <div style={{ overflowX: 'auto' }}>
                        <table style={{ borderCollapse: 'collapse', fontSize: 10 }}>
                          <thead>
                            <tr>
                              <th />
                              {(tbl.cellData[0] || []).map((_, cIdx) => (
                                <th key={cIdx}>
                                  <button
                                    type="button"
                                    title={`Add ${colLetter(cIdx)} column`}
                                    style={{ width: 26, height: 18, background: 'rgba(255,255,255,0.2)', color: '#fff', border: 0, borderRadius: 4, fontSize: 10 }}
                                    onClick={() => insertSnippet(`${tbl.name}!${colLetter(cIdx)}1:${colLetter(cIdx)}${tbl.cellData.length}`)}
                                  >
                                    {colLetter(cIdx)}
                                  </button>
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {tbl.cellData.map((row, rIdx) => (
                              <tr key={rIdx}>
                                <td>
                                  <button
                                    type="button"
                                    title={`Add row ${rIdx + 1}`}
                                    style={{ width: 24, height: 18, background: 'rgba(255,255,255,0.2)', color: '#fff', border: 0, borderRadius: 4, fontSize: 10 }}
                                    onClick={() => insertSnippet(`${tbl.name}!A${rIdx + 1}:${colLetter(row.length - 1)}${rIdx + 1}`)}
                                  >
                                    {rIdx + 1}
                                  </button>
                                </td>
                                {row.map((cell, cIdx) => (
                                  <td key={cell.id}>
                                    <button
                                      type="button"
                                      style={{ minWidth: 26, maxWidth: 52, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', height: 18, background: 'rgba(255,255,255,0.12)', color: '#fff', border: 0, borderRadius: 4, fontSize: 9.5, padding: '0 3px' }}
                                      onClick={() => insertSnippet(`${tbl.name}!${colLetter(cIdx)}${rIdx + 1}`)}
                                    >
                                      {cell.item.name}
                                    </button>
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {showLib === 'functions' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, background: '#fff', padding: 6, borderRadius: 8, border: '1px solid var(--line)' }}>
          <input
            className="input"
            style={{ padding: '3px 7px', fontSize: 11.5 }}
            placeholder="search functions..."
            value={fnSearch}
            onChange={(e) => setFnSearch(e.target.value)}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, maxHeight: 130, overflowY: 'auto' }}>
            {allFns.map((fn) => (
              <button
                key={fn.key}
                type="button"
                className="btn-ghost btn-sm"
                style={{ justifyContent: 'space-between', background: '#293132', color: '#fff', padding: '4px 8px' }}
                onClick={() => onChangeFormula(`=${fn.snippet}`)}
              >
                <span style={{ fontFamily: 'var(--mono)', fontWeight: 700 }}>{fn.key}</span>
                <span style={{ fontSize: 10, color: '#eaeaea' }}>{fn.desc}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {tables.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {tables.map((t) => (
            <button
              key={t.id}
              type="button"
              className="btn-ghost btn-sm"
              style={{ padding: '2px 6px', fontSize: 10.5, background: '#e8f7ee' }}
              onClick={() => insertSnippet(`${t.name}!E2:E${t.cellData.length}`)}
            >
              {t.name}!E2:E{t.cellData.length}
            </button>
          ))}
        </div>
      )}
      {fields.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxHeight: 54, overflowY: 'auto' }}>
          {fields.slice(0, 10).map((f) => (
            <button
              key={f.id}
              type="button"
              className="btn-ghost btn-sm"
              style={{ padding: '1px 6px', fontSize: 10 }}
              onClick={() => insertSnippet(`@${f.name}`)}
            >
              @{f.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
