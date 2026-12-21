import React, { useEffect, useRef, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import {
  Calendar,
  Clock,
  Columns,
  Download,
  Eye,
  FilePlus2,
  FolderOpen,
  Hash,
  LayoutGrid,
  MoreHorizontal,
  MoreVertical,
  Phone,
  Printer,
  Redo2,
  Save,
  ScrollText,
  Sparkles,
  Square,
  Table2,
  ToggleLeft,
  Type,
  Undo2,
} from 'lucide-react';
import { DropZone } from '../../components/DropZone';
import { baseName, formatBytes, pdfToBlob, triggerDownload } from '../../utils/format';
import type { ToolContextProps } from '../../types/tool';
import {
  createDefaultLayout,
  createListNode,
  createSizedNode,
  createTableNode,
  createTextNode,
  defaultDocProps,
  getLabelList,
  importBbcJson,
  plainTextToDelta,
  type DocumentProperties,
  type ItemDecoration,
  type LayoutModel,
  type SheetItemClipBoard,
  type SheetNode,
  type SheetTextNode,
  type SheetTextType,
  type SheetType,
} from './billblaze/models';
import {
  cloneNodeDeep,
  compileLayoutToPdf,
  deleteNodeInTree,
  duplicateNodeInTree,
  findNodeAcrossPages,
  findNodeById,
  moveNodeInTree,
  unwrapListInTree,
  updateNodeInTree,
  wrapNodeInList,
} from './billblaze/engine';
import { ItemInspector, PageInspector, RequiredLabelsBar } from './billblaze/Inspectors';
import { CanvasView, type ContextAction } from './billblaze/CanvasView';
import { InstantPagePreview } from './billblaze/InstantPagePreview';
import {
  AppinioSwiperDeck,
  CheckableTreeView,
  CustomToast,
  DEFAULT_PALETTE,
  ElevatedLayerButton,
  type TreeNodeData,
} from './billblaze/ui';

const STORAGE_KEY = 'jpxo_billblaze_layout_v1';

function loadInitialLayout(): LayoutModel {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LayoutModel;
      if (parsed.docPropsList && parsed.spreadSheetList && parsed.sheetDecorationMap) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return createDefaultLayout();
}

export const PdfStudioTool: React.FC<ToolContextProps> = ({ attachedFiles }) => {
  const [layout, setLayout] = useState<LayoutModel>(loadInitialLayout);
  const [pageIdx, setPageIdx] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [clipboard, setClipboard] = useState<SheetItemClipBoard | null>(null);
  const [inspectorMode, setInspectorMode] = useState<'page' | 'item'>('page');
  const [pageSubTab, setPageSubTab] = useState<number>(0);
  const [itemSubTab, setItemSubTab] = useState<number>(0);
  const [previewMode, setPreviewMode] = useState(false);
  const [previewPdfBytes, setPreviewPdfBytes] = useState<Uint8Array | null>(null);
  const [leftPreviewZoom, setLeftPreviewZoom] = useState(1);
  const [leftPreviewPan, setLeftPreviewPan] = useState({ x: 0, y: 0 });
  const [isPanningPreview, setIsPanningPreview] = useState(false);
  const [previewWellWidth, setPreviewWellWidth] = useState(170);
  const previewWellRef = useRef<HTMLDivElement | null>(null);
  const previewPanRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);

  useEffect(() => {
    const el = previewWellRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setPreviewWellWidth(Math.max(100, el.clientWidth - 12));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [wH1, setWH1] = useState(0.14);
  const [wH2, setWH2] = useState(0.285);
  const [draggingDiv, setDraggingDiv] = useState<1 | 2 | null>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const [toastMsg, setToastMsg] = useState<string>('');

  const [history, setHistory] = useState<LayoutModel[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [busy, setBusy] = useState(false);
  const bbcInputRef = useRef<HTMLInputElement>(null);

  const primarySelectedId = selectedIds.size > 0 ? Array.from(selectedIds)[selectedIds.size - 1] : null;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  const commitLayout = (next: LayoutModel, pushHist = true) => {
    const updated = { ...next, modifiedAt: Date.now() };
    setLayout(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore quota
    }
    if (pushHist) {
      setHistory((prev) => {
        const sliced = prev.slice(0, histIdx + 1);
        const nxt = [...sliced, updated].slice(-25);
        setHistIdx(nxt.length - 1);
        return nxt;
      });
    }
  };

  // Load .bbc / .json if attached
  useEffect(() => {
    const bbc = attachedFiles.find((f) => /\.(bbc|json)$/i.test(f.name));
    if (bbc) {
      bbc.text().then((txt) => {
        try {
          const parsed = importBbcJson(txt);
          if (parsed.docPropsList && parsed.spreadSheetList) {
            commitLayout(parsed);
            setPageIdx(0);
            setSelectedIds(new Set());
          }
        } catch {
          // ignore
        }
      });
    }
  }, [attachedFiles]);

  // Recompile live PDF only when Full Preview mode is active (left preview is 0-lag WYSIWYG)
  useEffect(() => {
    if (!previewMode) return;
    let cancelled = false;
    compileLayoutToPdf(layout).then((bytes) => {
      if (!cancelled) setPreviewPdfBytes(bytes);
    });
    return () => {
      cancelled = true;
    };
  }, [previewMode, layout]);

  // Drag resize handlers for wH1DividerPosition and wH2DividerPosition
  useEffect(() => {
    if (!draggingDiv) return;
    const onMove = (e: MouseEvent) => {
      const rect = shellRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const relX = (e.clientX - rect.left) / rect.width;
      if (draggingDiv === 1) {
        setWH1(Math.max(0.08, Math.min(0.28, relX - 48 / rect.width)));
      } else {
        setWH2(Math.max(0.22, Math.min(0.45, 1 - relX)));
      }
    };
    const onUp = () => setDraggingDiv(null);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [draggingDiv]);

  // Global BillBlaze keyboard shortcuts (Ctrl+S, Ctrl+Alt+S, Ctrl+Z, Ctrl+Shift+Z, Ctrl+N)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const k = e.key.toLowerCase();
      if (k === 's' && e.altKey) {
        e.preventDefault();
        handleExportPdf();
      } else if (k === 's') {
        e.preventDefault();
        handleSaveBbc();
      } else if (k === 'n') {
        e.preventDefault();
        const fresh = createDefaultLayout();
        commitLayout(fresh);
        setPageIdx(0);
        setSelectedIds(new Set());
        showToast('New BillBlaze layout created');
      } else if (k === 'z' && e.shiftKey) {
        e.preventDefault();
        if (histIdx < history.length - 1) {
          setLayout(history[histIdx + 1]);
          setHistIdx(histIdx + 1);
        }
      } else if (k === 'z') {
        e.preventDefault();
        if (histIdx > 0) {
          setLayout(history[histIdx - 1]);
          setHistIdx(histIdx - 1);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const currentRoot = layout.spreadSheetList[pageIdx];
  const currentDocProps = layout.docPropsList[pageIdx] || defaultDocProps(pageIdx + 1);
  const selectedNode = primarySelectedId && currentRoot ? findNodeById(currentRoot, primarySelectedId) : null;

  const handleSelectNode = (id: string | null, multi = false) => {
    if (!id) {
      setSelectedIds(new Set());
      return;
    }
    if (multi) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    } else {
      setSelectedIds(new Set([id]));
    }
    setInspectorMode('item');
  };

  const insertNodeIntoPage = (newNode: SheetNode) => {
    if (!currentRoot) return;
    const targetParent =
      selectedNode && selectedNode.kind === 'list' ? selectedNode.id : currentRoot.id;
    const nextRoot = updateNodeInTree(currentRoot, targetParent, (n) => {
      if (n.kind !== 'list') return n;
      return { ...n, children: [...n.children, { ...newNode, parentId: n.id }] };
    });
    const nextList = layout.spreadSheetList.map((r, i) => (i === pageIdx ? nextRoot : r));
    commitLayout({ ...layout, spreadSheetList: nextList });
    setSelectedIds(new Set([newNode.id]));
    setInspectorMode('item');
  };

  const addTextOfType = (textType: SheetTextType) => {
    const node = createTextNode(currentRoot?.id || 'root', {
      name: `${textType}Field`,
      textType,
      value: textType === 'date' ? new Date().toLocaleDateString('en-GB') : textType === 'bool' ? 'true' : '',
    });
    insertNodeIntoPage(node);
  };

  const addListOfDir = (dir: 'vertical' | 'horizontal') => {
    const node = createListNode(currentRoot?.id || 'root', dir, [
      createTextNode('tmp', { name: 'item1', value: 'Item 1' }),
      createTextNode('tmp', { name: 'item2', value: 'Item 2' }),
    ]);
    insertNodeIntoPage(node);
  };

  const addTable = () => insertNodeIntoPage(createTableNode(currentRoot?.id || 'root', 3, 5));
  const addSpacer = () => insertNodeIntoPage(createSizedNode(currentRoot?.id || 'root', 16, 16));

  const handleContextAction = (targetId: string, action: ContextAction) => {
    if (!currentRoot) return;
    const target = findNodeById(currentRoot, targetId);
    if (!target) return;

    const updatePageRoot = (nextRoot: typeof currentRoot) => {
      commitLayout({
        ...layout,
        spreadSheetList: layout.spreadSheetList.map((r, i) => (i === pageIdx ? nextRoot : r)),
      });
    };

    switch (action) {
      case 'copy':
        setClipboard({ mode: 'copy', item: cloneNodeDeep(target, target.parentId) });
        showToast(`Copied "${target.name}"`);
        break;
      case 'cut':
        setClipboard({ mode: 'cut', item: cloneNodeDeep(target, target.parentId) });
        updatePageRoot(deleteNodeInTree(currentRoot, targetId));
        setSelectedIds(new Set());
        showToast(`Cut "${target.name}"`);
        break;
      case 'paste':
        if (!clipboard) return;
        const pasted = cloneNodeDeep(clipboard.item, target.kind === 'list' ? target.id : currentRoot.id);
        insertNodeIntoPage(pasted);
        break;
      case 'duplicate':
        updatePageRoot(duplicateNodeInTree(currentRoot, targetId));
        break;
      case 'wrapRow':
        updatePageRoot(wrapNodeInList(currentRoot, targetId, 'horizontal'));
        break;
      case 'wrapCol':
        updatePageRoot(wrapNodeInList(currentRoot, targetId, 'vertical'));
        break;
      case 'unwrap':
        if (target.kind === 'list' && targetId !== currentRoot.id) {
          updatePageRoot(unwrapListInTree(currentRoot, targetId));
          setSelectedIds(new Set());
          setInspectorMode('page');
        }
        break;
      case 'moveUp':
        updatePageRoot(moveNodeInTree(currentRoot, targetId, -1));
        break;
      case 'moveDown':
        updatePageRoot(moveNodeInTree(currentRoot, targetId, 1));
        break;
      case 'toggleLock':
        if (target.kind === 'text') {
          updatePageRoot(updateNodeInTree(currentRoot, targetId, (n) => ({ ...(n as SheetTextNode), locked: !(n as SheetTextNode).locked })));
        }
        break;
      case 'toggleHide':
        if (target.kind === 'text' || target.kind === 'sized') {
          updatePageRoot(updateNodeInTree(currentRoot, targetId, (n) => ({ ...n, hide: !(n as SheetTextNode).hide })));
        }
        break;
      case 'delete':
        if (targetId === currentRoot.id) return;
        updatePageRoot(deleteNodeInTree(currentRoot, targetId));
        setSelectedIds(new Set());
        setInspectorMode('page');
        break;
    }
  };

  const handleUpdateDocProps = (patch: Partial<DocumentProperties>) => {
    const nextProps = layout.docPropsList.map((dp, i) => (i === pageIdx ? { ...dp, ...patch } : dp));
    commitLayout({ ...layout, docPropsList: nextProps });
  };

  const handleAddPage = () => {
    const newIdx = layout.docPropsList.length + 1;
    const newRoot = createListNode('root', 'vertical', [
      createTextNode('root', { name: `page${newIdx}Title`, value: `Page ${newIdx}` }),
    ]);
    commitLayout({
      ...layout,
      docPropsList: [...layout.docPropsList, defaultDocProps(newIdx)],
      spreadSheetList: [...layout.spreadSheetList, newRoot],
    });
    setPageIdx(newIdx - 1);
    setSelectedIds(new Set());
  };

  const handleDuplicatePage = () => {
    const srcProps = layout.docPropsList[pageIdx];
    const srcRoot = layout.spreadSheetList[pageIdx];
    if (!srcProps || !srcRoot) return;
    const clonedProps = { ...srcProps, id: layout.docPropsList.length + 1 };
    const clonedRoot = JSON.parse(JSON.stringify(srcRoot));
    commitLayout({
      ...layout,
      docPropsList: [
        ...layout.docPropsList.slice(0, pageIdx + 1),
        clonedProps,
        ...layout.docPropsList.slice(pageIdx + 1),
      ],
      spreadSheetList: [
        ...layout.spreadSheetList.slice(0, pageIdx + 1),
        clonedRoot,
        ...layout.spreadSheetList.slice(pageIdx + 1),
      ],
    });
    setPageIdx(pageIdx + 1);
    setSelectedIds(new Set());
    showToast('Duplicated page');
  };

  const handleDeletePage = () => {
    if (layout.docPropsList.length <= 1) return;
    const nextProps = layout.docPropsList.filter((_, i) => i !== pageIdx);
    const nextSheets = layout.spreadSheetList.filter((_, i) => i !== pageIdx);
    commitLayout({ ...layout, docPropsList: nextProps, spreadSheetList: nextSheets });
    setPageIdx((p) => Math.max(0, Math.min(p, nextProps.length - 1)));
    setSelectedIds(new Set());
  };

  const handleSaveBbc = () => {
    const blob = new Blob([JSON.stringify(layout, null, 2)], { type: 'application/json' });
    triggerDownload(blob, layout.name.endsWith('.bbc') ? layout.name : `${layout.name}.bbc`);
    showToast(`Saved ${layout.name}`);
  };

  const handleExportPdf = async () => {
    const missing = layout.labelList.filter((l) => !l.isOptional && !l.boundItemId).map((l) => l.name);
    if (missing.length > 0 && layout.type !== 'none') {
      showToast(`Unbound required fields (${missing.length}): ${missing.slice(0, 3).join(', ')}`);
    }
    setBusy(true);
    try {
      const bytes = await compileLayoutToPdf(layout);
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      triggerDownload(blob, `${baseName(layout.name)}.pdf`);
    } finally {
      setBusy(false);
    }
  };

  const handleClickLabel = (labelName: string) => {
    const lbl = layout.labelList.find((l) => l.name === labelName);
    if (!lbl) return;
    if (lbl.boundItemId) {
      const found = findNodeAcrossPages(layout, lbl.boundItemId);
      if (found) {
        setPageIdx(found.pageIdx);
        setSelectedIds(new Set([found.node.id]));
        setInspectorMode('item');
        return;
      }
    }
    if (primarySelectedId) {
      const nextLabels = layout.labelList.map((l) =>
        l.name === labelName ? { ...l, boundItemId: primarySelectedId } : l,
      );
      commitLayout({ ...layout, labelList: nextLabels });
      showToast(`Bound "${labelName}"`);
    }
  };

  return (
    <div
      ref={shellRef}
      className="bb-shell"
    >
      <input
        ref={bbcInputRef}
        type="file"
        accept=".bbc,.json"
        className="hide"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            f.text().then((txt) => {
              try {
                const parsed = JSON.parse(txt) as LayoutModel;
                if (parsed.docPropsList && parsed.spreadSheetList) {
                  commitLayout({
                    ...parsed,
                    sheetDecorationMap: parsed.sheetDecorationMap || {},
                    superDecorationMap: parsed.superDecorationMap || {},
                  });
                  setPageIdx(0);
                  setSelectedIds(new Set());
                }
              } catch {
                showToast('Invalid .bbc or JSON file');
              }
            });
          }
          e.target.value = '';
        }}
      />

      {/* 1. Far-Left Vertical Tool Rail */}
      <div className="bb-rail">
        <button
          type="button"
          className="bb-rail-home-btn"
          title="New Default Invoice Layout (Ctrl+N)"
          onClick={() => {
            commitLayout(createDefaultLayout());
            setPageIdx(0);
            setSelectedIds(new Set());
            showToast('New BillBlaze layout created');
          }}
        >
          <LayoutGrid size={17} />
        </button>

        <span className="bb-rail-cat">text</span>
        <button type="button" className="bb-rail-btn" title="Text (string)" onClick={() => addTextOfType('string')}><Type size={14} /></button>
        <button type="button" className="bb-rail-btn" title="Integer" onClick={() => addTextOfType('integer')}><Hash size={14} /></button>
        <button type="button" className="bb-rail-btn" title="Decimal Number" onClick={() => addTextOfType('number')}>123</button>
        <button type="button" className="bb-rail-btn" title="Boolean Toggle" onClick={() => addTextOfType('bool')}><ToggleLeft size={14} /></button>
        <button type="button" className="bb-rail-btn" title="Date" onClick={() => addTextOfType('date')}><Calendar size={14} /></button>
        <button type="button" className="bb-rail-btn" title="Time" onClick={() => addTextOfType('time')}><Clock size={14} /></button>
        <button type="button" className="bb-rail-btn" title="Phone" onClick={() => addTextOfType('phone')}><Phone size={14} /></button>

        <span className="bb-rail-cat">list</span>
        <button type="button" className="bb-rail-btn" title="Horizontal Row" onClick={() => addListOfDir('horizontal')}><MoreHorizontal size={15} /></button>
        <button type="button" className="bb-rail-btn" title="Vertical Column" onClick={() => addListOfDir('vertical')}><MoreVertical size={15} /></button>

        <span className="bb-rail-cat">table</span>
        <button type="button" className="bb-rail-btn" title="Spreadsheet Table" onClick={addTable}><Table2 size={14} /></button>
        <button type="button" className="bb-rail-btn" title="Two-Column Row" onClick={() => addListOfDir('horizontal')}><Columns size={14} /></button>

        <span className="bb-rail-cat">misc</span>
        <button type="button" className="bb-rail-btn" title="Spacer (SizedBox)" onClick={addSpacer}><Square size={13} /></button>

        <div style={{ flex: 1 }} />

        <button type="button" className="bb-rail-btn" title="Save .bbc Layout" onClick={handleSaveBbc}><Save size={15} /></button>
        <button type="button" className="bb-rail-btn" title="Open .bbc Layout" onClick={() => bbcInputRef.current?.click()}><FolderOpen size={15} /></button>
        <button type="button" className="bb-rail-btn" title="Export PDF" onClick={handleExportPdf} disabled={busy}><Printer size={15} /></button>
      </div>

      {/* 2. Left-Center Live Zoomable & Pannable Free Canvas Preview */}
      <div
        className="bb-minimap"
        style={{ width: `${(wH1 * 100).toFixed(2)}%` }}
      >
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 4, padding: '0 8px' }}>
          <div className="bb-minimap-title">
            Bill<br />Blaze.
          </div>
          <div className="row" style={{ gap: 2, alignItems: 'center', background: 'rgba(255,255,255,0.85)', border: '1px solid #d1d5db', borderRadius: 6, padding: '1px 3px' }}>
            <button
              type="button"
              className="btn-ghost btn-sm"
              style={{ padding: '0 4px', fontSize: 11, lineHeight: '16px', minWidth: 16 }}
              title="Zoom out"
              onClick={() => setLeftPreviewZoom((z) => Math.max(0.25, +(z - 0.15).toFixed(2)))}
            >
              -
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              style={{ padding: '0 3px', fontSize: 10, fontFamily: 'var(--mono)', color: '#293132', lineHeight: '16px' }}
              title="Reset zoom & position"
              onClick={() => {
                setLeftPreviewZoom(1);
                setLeftPreviewPan({ x: 0, y: 0 });
              }}
            >
              {Math.round(leftPreviewZoom * 100)}%
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              style={{ padding: '0 4px', fontSize: 11, lineHeight: '16px', minWidth: 16 }}
              title="Zoom in"
              onClick={() => setLeftPreviewZoom((z) => Math.min(4, +(z + 0.15).toFixed(2)))}
            >
              +
            </button>
          </div>
        </div>

        <div
          ref={previewWellRef}
          className={`bb-live-preview-well ${isPanningPreview ? 'panning' : ''}`}
          onWheel={(e) => {
            const factor = e.deltaY < 0 ? 1.1 : 0.9;
            setLeftPreviewZoom((z) => Math.min(4, Math.max(0.25, +(z * factor).toFixed(2))));
          }}
          onMouseDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            previewPanRef.current = {
              startX: e.clientX,
              startY: e.clientY,
              origX: leftPreviewPan.x,
              origY: leftPreviewPan.y,
              moved: false,
            };
            setIsPanningPreview(true);
            const onMove = (ev: MouseEvent) => {
              const cur = previewPanRef.current;
              if (!cur) return;
              const dx = ev.clientX - cur.startX;
              const dy = ev.clientY - cur.startY;
              if (Math.abs(dx) > 3 || Math.abs(dy) > 3) cur.moved = true;
              setLeftPreviewPan({ x: cur.origX + dx, y: cur.origY + dy });
            };
            const onUp = () => {
              setIsPanningPreview(false);
              window.removeEventListener('mousemove', onMove);
              window.removeEventListener('mouseup', onUp);
            };
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
          }}
          onDoubleClick={() => {
            setLeftPreviewZoom(1);
            setLeftPreviewPan({ x: 0, y: 0 });
          }}
          title="Drag to pan freely, scroll to zoom, double-click to reset"
        >
          <div
            className="bb-live-preview-page"
            style={{
              transform: `translate(${leftPreviewPan.x}px, ${leftPreviewPan.y}px) scale(${leftPreviewZoom})`,
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (!previewPanRef.current?.moved) {
                setInspectorMode('page');
              }
            }}
          >
            <InstantPagePreview layout={layout} pageIdx={pageIdx} containerWidth={previewWellWidth} />
          </div>
        </div>

        {layout.docPropsList.length > 1 && (
          <div className="row" style={{ flexWrap: 'wrap', gap: 4, justifyContent: 'center', paddingTop: 2 }}>
            {layout.docPropsList.map((_, idx) => (
              <button
                key={idx}
                type="button"
                className={`btn-ghost btn-sm ${idx === pageIdx ? 'btn-ye' : ''}`}
                style={{ padding: '1px 6px', fontSize: 10 }}
                onClick={() => {
                  setPageIdx(idx);
                  setSelectedIds(new Set());
                }}
              >
                P{idx + 1}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Divider Handle 1 */}
      <div
        className={`bb-divider-handle ${draggingDiv === 1 ? 'dragging' : ''}`}
        onMouseDown={() => setDraggingDiv(1)}
        title="Resize preview panel"
      />

      {/* 3. Center Dark Editor Canvas */}
      <div className="bb-center-col">
        <div className="bb-top-titlebar">
          <div className="row" style={{ gap: 6 }}>
            <button
              type="button"
              className="btn-ghost btn-sm"
              style={{ padding: '2px 5px', background: '#fff' }}
              disabled={histIdx <= 0}
              onClick={() => {
                if (histIdx > 0) {
                  setLayout(history[histIdx - 1]);
                  setHistIdx(histIdx - 1);
                }
              }}
              title="Undo (Ctrl+Z)"
            >
              <Undo2 size={12} />
            </button>
            <button
              type="button"
              className="btn-ghost btn-sm"
              style={{ padding: '2px 5px', background: '#fff' }}
              disabled={histIdx >= history.length - 1}
              onClick={() => {
                if (histIdx < history.length - 1) {
                  setLayout(history[histIdx + 1]);
                  setHistIdx(histIdx + 1);
                }
              }}
              title="Redo (Ctrl+Shift+Z)"
            >
              <Redo2 size={12} />
            </button>
          </div>

          <input
            className="bb-layout-name-input"
            value={layout.name}
            onChange={(e) => commitLayout({ ...layout, name: e.target.value }, false)}
          />

          {toastMsg && (
            <CustomToast
              message={toastMsg}
              variant={
                toastMsg.toLowerCase().includes('invalid') || toastMsg.toLowerCase().includes('unbound')
                  ? 'error'
                  : 'success'
              }
            />
          )}
        </div>

        <CanvasView
          layout={layout}
          pageIdx={pageIdx}
          selectedIds={selectedIds}
          previewMode={previewMode}
          previewPdfBytes={previewPdfBytes}
          hasClipboard={Boolean(clipboard)}
          onSelect={handleSelectNode}
          onSelectBatch={(ids) => {
            setSelectedIds(new Set(ids));
            if (ids.length) setInspectorMode('item');
          }}
          onContextAction={handleContextAction}
          onResizeTable={(tableId, colWidths, rowHeights) => {
            if (!currentRoot) return;
            const nextRoot = updateNodeInTree(currentRoot, tableId, (n) =>
              n.kind === 'table' ? { ...n, colWidths, rowHeights } : n,
            );
            commitLayout({
              ...layout,
              spreadSheetList: layout.spreadSheetList.map((rt, i) => (i === pageIdx ? nextRoot : rt)),
            }, false);
          }}
          onReorderList={(listId, fromIdx, toIdx) => {
            if (!currentRoot) return;
            const nextRoot = updateNodeInTree(currentRoot, listId, (n) => {
              if (n.kind !== 'list') return n;
              const nextChildren = [...n.children];
              const [moved] = nextChildren.splice(fromIdx, 1);
              if (!moved) return n;
              nextChildren.splice(toIdx, 0, moved);
              return { ...n, children: nextChildren };
            });
            commitLayout({
              ...layout,
              spreadSheetList: layout.spreadSheetList.map((rt, i) => (i === pageIdx ? nextRoot : rt)),
            });
          }}
          onChangeTextValue={(id, val) => {
            if (!currentRoot) return;
            const nextRoot = updateNodeInTree(currentRoot, id, (n) =>
              n.kind === 'text'
                ? { ...n, deltaOps: plainTextToDelta(val, n.deltaOps[0]?.attributes) }
                : n,
            );
            commitLayout({
              ...layout,
              spreadSheetList: layout.spreadSheetList.map((r, i) => (i === pageIdx ? nextRoot : r)),
            });
          }}
          onUpdateCell={(tableId, r, c, patch, toggleLock) => {
            if (!currentRoot) return;
            const nextRoot = updateNodeInTree(currentRoot, tableId, (n) => {
              if (n.kind !== 'table') return n;
              return {
                ...n,
                cellData: n.cellData.map((row, rIdx) =>
                  rIdx !== r
                    ? row
                    : row.map((cell, cIdx) =>
                        cIdx !== c
                          ? cell
                          : {
                              ...cell,
                              locked: toggleLock ? !cell.locked : cell.locked,
                              item: { ...cell.item, ...patch } as SheetTextNode,
                            },
                      ),
                ),
              };
            });
            commitLayout({
              ...layout,
              spreadSheetList: layout.spreadSheetList.map((rt, i) => (i === pageIdx ? nextRoot : rt)),
            });
          }}
        />
      </div>

      {/* Divider Handle 2 */}
      <div
        className={`bb-divider-handle ${draggingDiv === 2 ? 'dragging' : ''}`}
        onMouseDown={() => setDraggingDiv(2)}
        title="Resize inspector panel"
      />

      {/* 4. Right Green-Framed Inspector Dock */}
      <div
        className="bb-right-dock"
        style={{ width: `${(wH2 * 100).toFixed(2)}%` }}
      >
        {/* Top-Right Full Preview & Export Controls (BillBlaze ElevatedLayerButton) */}
        <div className="row" style={{ justifyContent: 'flex-end', gap: 6 }}>
          <ElevatedLayerButton
            height={30}
            borderRadius={8}
            depth={2.5}
            subfac={3}
            toggleOnTap
            isTapped={previewMode}
            topColor={previewMode ? DEFAULT_PALETTE.extras[1] : '#ffffff'}
            baseColor={DEFAULT_PALETTE.extras[0]}
            textColor={DEFAULT_PALETTE.extras[0]}
            topStyle={{ padding: '0 9px', fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}
            onClick={() => setPreviewMode((p) => !p)}
          >
            <Eye size={12} /> {previewMode ? 'Editor' : 'Full Preview'}
          </ElevatedLayerButton>
          <ElevatedLayerButton
            height={30}
            borderRadius={8}
            depth={2.5}
            subfac={3}
            disabled={busy}
            topColor={DEFAULT_PALETTE.extras[1]}
            baseColor={DEFAULT_PALETTE.extras[0]}
            textColor={DEFAULT_PALETTE.extras[0]}
            topStyle={{ padding: '0 10px', fontSize: 11, fontWeight: 800, whiteSpace: 'nowrap' }}
            onClick={handleExportPdf}
          >
            <Download size={12} /> {busy ? 'Building...' : 'Export'}
          </ElevatedLayerButton>
        </div>

        {/* Layered Property Tabs Row (Page, Text/Sized/List/Table) */}
        <div className="bb-prop-tabs-row">
          <button
            type="button"
            className="bb-win-pill"
            style={{
              flex: 1,
              height: 44,
              borderRadius: 8,
              outline: inspectorMode === 'page' ? '3px dashed #ffffff' : 'none',
              outlineOffset: 2,
            }}
            title="Page Properties"
            onClick={() => setInspectorMode('page')}
          >
            <ScrollText size={18} />
          </button>

          {selectedNode && (
            <div
              className={`bb-prop-tab-group ${inspectorMode === 'item' ? 'active' : ''}`}
              style={{
                background:
                  selectedNode.kind === 'text'
                    ? '#4caf50'
                    : selectedNode.kind === 'sized'
                      ? '#a594f9'
                      : selectedNode.kind === 'table'
                        ? '#2563eb'
                        : '#f6ae2d',
              }}
            >
              <button
                type="button"
                className="bb-prop-tab-main"
                onClick={() => setInspectorMode('item')}
              >
                {selectedNode.kind === 'text' ? (
                  <>
                    <Type size={12} /> <span>text</span>
                  </>
                ) : selectedNode.kind === 'table' ? (
                  <>
                    <Table2 size={12} /> <span>Table</span>
                  </>
                ) : selectedNode.kind === 'sized' ? (
                  <>
                    <Square size={12} /> <span>space</span>
                  </>
                ) : (
                  <>
                    <Columns size={12} /> <span>List</span>
                  </>
                )}
              </button>

              {selectedNode.kind === 'text' && (
                <>
                  <button
                    type="button"
                    className={`bb-prop-sub-btn ${itemSubTab === 0 ? 'active' : ''}`}
                    title="Text Formatting"
                    onClick={() => {
                      setInspectorMode('item');
                      setItemSubTab(0);
                    }}
                  >
                    <Type size={11} />
                  </button>
                  <button
                    type="button"
                    className={`bb-prop-sub-btn ${itemSubTab === 1 ? 'active' : ''}`}
                    title="Functions & Formulas"
                    onClick={() => {
                      setInspectorMode('item');
                      setItemSubTab(1);
                    }}
                  >
                    <span style={{ fontSize: 10, fontWeight: 800 }}>ƒ</span>
                  </button>
                  <button
                    type="button"
                    className={`bb-prop-sub-btn ${itemSubTab === 2 ? 'active' : ''}`}
                    title="SuperDecoration"
                    onClick={() => {
                      setInspectorMode('item');
                      setItemSubTab(2);
                    }}
                  >
                    <Sparkles size={11} />
                  </button>
                </>
              )}

              {selectedNode.kind !== 'text' && (
                <>
                  <button
                    type="button"
                    className={`bb-prop-sub-btn ${itemSubTab === 0 ? 'active' : ''}`}
                    title="Properties"
                    onClick={() => {
                      setInspectorMode('item');
                      setItemSubTab(0);
                    }}
                  >
                    <Table2 size={11} />
                  </button>
                  <button
                    type="button"
                    className={`bb-prop-sub-btn ${itemSubTab === 1 ? 'active' : ''}`}
                    title="SuperDecoration"
                    onClick={() => {
                      setInspectorMode('item');
                      setItemSubTab(1);
                    }}
                  >
                    <Sparkles size={11} />
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Swipeable Stacked Inspector Card Deck (1-to-1 AppinioSwiper recreation) */}
        {inspectorMode === 'item' && selectedNode && currentRoot ? (
          <AppinioSwiperDeck
            key={`deck-${selectedNode.kind}-${selectedNode.id}`}
            activeIndex={selectedNode.kind === 'text' ? itemSubTab % 3 : itemSubTab % 2}
            onIndexChange={(nextIdx) => setItemSubTab(nextIdx)}
            backgroundCardCount={1}
            backgroundCardOffset={selectedNode.kind === 'text' ? [4, 4] : [3, 3]}
            maxAngle={selectedNode.kind === 'list' ? 50 : 32}
            threshold={90}
            durationMs={selectedNode.kind === 'list' ? 150 : 220}
            loop
            allowUnSwipe
            cards={
              selectedNode.kind === 'text'
                ? [
                    {
                      key: 'text-format',
                      label: 'Text Format',
                      accent: DEFAULT_PALETTE.tertiary,
                      content: (
                        <ItemInspector
                          node={selectedNode}
                          layout={layout}
                          subTab={0}
                          onUpdateNode={(updater) => {
                            const nextRoot = updateNodeInTree(currentRoot, selectedNode.id, updater);
                            commitLayout({
                              ...layout,
                              spreadSheetList: layout.spreadSheetList.map((r, i) => (i === pageIdx ? nextRoot : r)),
                            });
                          }}
                          onDeleteNode={() => {
                            const nextRoot = deleteNodeInTree(currentRoot, selectedNode.id);
                            commitLayout({
                              ...layout,
                              spreadSheetList: layout.spreadSheetList.map((r, i) => (i === pageIdx ? nextRoot : r)),
                            });
                            setSelectedIds(new Set());
                            setInspectorMode('page');
                          }}
                          onSavePreset={(d: ItemDecoration) => {
                            commitLayout({
                              ...layout,
                              sheetDecorationMap: { ...layout.sheetDecorationMap, [d.id]: d },
                            });
                            showToast(`Saved preset "${d.name}"`);
                          }}
                          onUpdateDecMaps={(nextDecMap, nextSupMap) => {
                            commitLayout({
                              ...layout,
                              sheetDecorationMap: nextDecMap,
                              superDecorationMap: nextSupMap,
                            });
                          }}
                        />
                      ),
                    },
                    {
                      key: 'text-functions',
                      label: 'Functions & Formulas',
                      accent: DEFAULT_PALETTE.extras[1],
                      content: (
                        <ItemInspector
                          node={selectedNode}
                          layout={layout}
                          subTab={1}
                          onUpdateNode={(updater) => {
                            const nextRoot = updateNodeInTree(currentRoot, selectedNode.id, updater);
                            commitLayout({
                              ...layout,
                              spreadSheetList: layout.spreadSheetList.map((r, i) => (i === pageIdx ? nextRoot : r)),
                            });
                          }}
                          onDeleteNode={() => {
                            const nextRoot = deleteNodeInTree(currentRoot, selectedNode.id);
                            commitLayout({
                              ...layout,
                              spreadSheetList: layout.spreadSheetList.map((r, i) => (i === pageIdx ? nextRoot : r)),
                            });
                            setSelectedIds(new Set());
                            setInspectorMode('page');
                          }}
                          onSavePreset={(d: ItemDecoration) => {
                            commitLayout({
                              ...layout,
                              sheetDecorationMap: { ...layout.sheetDecorationMap, [d.id]: d },
                            });
                            showToast(`Saved preset "${d.name}"`);
                          }}
                          onUpdateDecMaps={(nextDecMap, nextSupMap) => {
                            commitLayout({
                              ...layout,
                              sheetDecorationMap: nextDecMap,
                              superDecorationMap: nextSupMap,
                            });
                          }}
                        />
                      ),
                    },
                    {
                      key: 'text-decoration',
                      label: 'SuperDecoration',
                      accent: DEFAULT_PALETTE.extras[8],
                      content: (
                        <ItemInspector
                          node={selectedNode}
                          layout={layout}
                          subTab={2}
                          onUpdateNode={(updater) => {
                            const nextRoot = updateNodeInTree(currentRoot, selectedNode.id, updater);
                            commitLayout({
                              ...layout,
                              spreadSheetList: layout.spreadSheetList.map((r, i) => (i === pageIdx ? nextRoot : r)),
                            });
                          }}
                          onDeleteNode={() => {
                            const nextRoot = deleteNodeInTree(currentRoot, selectedNode.id);
                            commitLayout({
                              ...layout,
                              spreadSheetList: layout.spreadSheetList.map((r, i) => (i === pageIdx ? nextRoot : r)),
                            });
                            setSelectedIds(new Set());
                            setInspectorMode('page');
                          }}
                          onSavePreset={(d: ItemDecoration) => {
                            commitLayout({
                              ...layout,
                              sheetDecorationMap: { ...layout.sheetDecorationMap, [d.id]: d },
                            });
                            showToast(`Saved preset "${d.name}"`);
                          }}
                          onUpdateDecMaps={(nextDecMap, nextSupMap) => {
                            commitLayout({
                              ...layout,
                              sheetDecorationMap: nextDecMap,
                              superDecorationMap: nextSupMap,
                            });
                          }}
                        />
                      ),
                    },
                  ]
                : [
                    {
                      key: `${selectedNode.kind}-props`,
                      label: `${selectedNode.kind} Properties`,
                      accent:
                        selectedNode.kind === 'table'
                          ? DEFAULT_PALETTE.extras[3]
                          : selectedNode.kind === 'sized'
                            ? DEFAULT_PALETTE.extras[8]
                            : DEFAULT_PALETTE.extras[10],
                      content: (
                        <ItemInspector
                          node={selectedNode}
                          layout={layout}
                          subTab={0}
                          onUpdateNode={(updater) => {
                            const nextRoot = updateNodeInTree(currentRoot, selectedNode.id, updater);
                            commitLayout({
                              ...layout,
                              spreadSheetList: layout.spreadSheetList.map((r, i) => (i === pageIdx ? nextRoot : r)),
                            });
                          }}
                          onDeleteNode={() => {
                            const nextRoot = deleteNodeInTree(currentRoot, selectedNode.id);
                            commitLayout({
                              ...layout,
                              spreadSheetList: layout.spreadSheetList.map((r, i) => (i === pageIdx ? nextRoot : r)),
                            });
                            setSelectedIds(new Set());
                            setInspectorMode('page');
                          }}
                          onSavePreset={(d: ItemDecoration) => {
                            commitLayout({
                              ...layout,
                              sheetDecorationMap: { ...layout.sheetDecorationMap, [d.id]: d },
                            });
                            showToast(`Saved preset "${d.name}"`);
                          }}
                          onUpdateDecMaps={(nextDecMap, nextSupMap) => {
                            commitLayout({
                              ...layout,
                              sheetDecorationMap: nextDecMap,
                              superDecorationMap: nextSupMap,
                            });
                          }}
                        />
                      ),
                    },
                    {
                      key: `${selectedNode.kind}-decoration`,
                      label: 'SuperDecoration',
                      accent: DEFAULT_PALETTE.extras[8],
                      content: (
                        <ItemInspector
                          node={selectedNode}
                          layout={layout}
                          subTab={1}
                          onUpdateNode={(updater) => {
                            const nextRoot = updateNodeInTree(currentRoot, selectedNode.id, updater);
                            commitLayout({
                              ...layout,
                              spreadSheetList: layout.spreadSheetList.map((r, i) => (i === pageIdx ? nextRoot : r)),
                            });
                          }}
                          onDeleteNode={() => {
                            const nextRoot = deleteNodeInTree(currentRoot, selectedNode.id);
                            commitLayout({
                              ...layout,
                              spreadSheetList: layout.spreadSheetList.map((r, i) => (i === pageIdx ? nextRoot : r)),
                            });
                            setSelectedIds(new Set());
                            setInspectorMode('page');
                          }}
                          onSavePreset={(d: ItemDecoration) => {
                            commitLayout({
                              ...layout,
                              sheetDecorationMap: { ...layout.sheetDecorationMap, [d.id]: d },
                            });
                            showToast(`Saved preset "${d.name}"`);
                          }}
                          onUpdateDecMaps={(nextDecMap, nextSupMap) => {
                            commitLayout({
                              ...layout,
                              sheetDecorationMap: nextDecMap,
                              superDecorationMap: nextSupMap,
                            });
                          }}
                        />
                      ),
                    },
                  ]
            }
          />
        ) : (
          <AppinioSwiperDeck
            key={`page-deck-${pageIdx}`}
            activeIndex={pageSubTab % 2}
            onIndexChange={(nextIdx) => setPageSubTab(nextIdx)}
            backgroundCardCount={1}
            backgroundCardOffset={[4, 4]}
            maxAngle={32}
            threshold={90}
            durationMs={220}
            loop
            allowUnSwipe
            cards={[
              {
                key: 'page-props',
                label: 'Page Properties',
                accent: DEFAULT_PALETTE.tertiary,
                content: (
                  <PageInspector
                    docProps={currentDocProps}
                    pageIdx={pageIdx}
                    totalPages={layout.docPropsList.length}
                    onChangePage={(idx) => {
                      setPageIdx(idx);
                      setSelectedIds(new Set());
                    }}
                    onAddPage={handleAddPage}
                    onDuplicatePage={handleDuplicatePage}
                    onDeletePage={handleDeletePage}
                    onUpdateProps={handleUpdateDocProps}
                  />
                ),
              },
              {
                key: 'page-layers',
                label: 'Layers & Outline',
                accent: DEFAULT_PALETTE.extras[1],
                content: (() => {
                  const visibleIds = new Set<string>();
                  const buildTree = (node: SheetNode): TreeNodeData => {
                    const hidden = (node.kind === 'text' || node.kind === 'sized') && Boolean(node.hide);
                    if (!hidden) visibleIds.add(node.id);
                    return {
                      id: node.id,
                      label: node.name || node.kind,
                      kind: node.kind,
                      meta: node.kind === 'list' ? `${node.children.length}` : node.kind === 'table' ? `${node.cellData.length}×${node.cellData[0]?.length || 0}` : undefined,
                      children: node.kind === 'list' ? node.children.map(buildTree) : undefined,
                    };
                  };
                  const treeNodes = currentRoot ? [buildTree(currentRoot)] : [];
                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ fontSize: 10.5, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: DEFAULT_PALETTE.extras[0] }}>
                        Page {pageIdx + 1} Tree (Check = Visible)
                      </div>
                      <CheckableTreeView
                        nodes={treeNodes}
                        checkedIds={visibleIds}
                        selectedId={primarySelectedId}
                        onSelect={(id) => {
                          setSelectedIds(new Set([id]));
                          setInspectorMode('item');
                        }}
                        onToggleCheck={(_id, nextChecked, descIds) => {
                          if (!currentRoot) return;
                          const descSet = new Set(descIds);
                          const updateHide = (node: SheetNode): SheetNode => {
                            let next = node;
                            if (descSet.has(node.id) && (node.kind === 'text' || node.kind === 'sized')) {
                              next = { ...node, hide: !nextChecked } as SheetNode;
                            }
                            if (next.kind === 'list') {
                              return { ...next, children: next.children.map(updateHide) };
                            }
                            return next;
                          };
                          commitLayout({
                            ...layout,
                            spreadSheetList: layout.spreadSheetList.map((r, i) => (i === pageIdx ? (updateHide(r) as typeof r) : r)),
                          });
                        }}
                      />
                    </div>
                  );
                })(),
              },
            ]}
          />
        )}

        <RequiredLabelsBar
          layout={layout}
          selectedId={primarySelectedId}
          onChangeType={(t: SheetType) => commitLayout({ ...layout, type: t, labelList: getLabelList(t) })}
          onClickLabel={handleClickLabel}
        />
      </div>
    </div>
  );
};

/* Watermark, Page Numbers / Bates / Header & Footer */
export const PdfStampTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const [file, setFile] = useState<File | null>(() => attachedFiles.find((f) => /\.pdf$/i.test(f.name)) || null);
  const [kind, setKind] = useState<'numbers' | 'watermark' | 'bates'>((preset?.kind as any) || 'numbers');
  const [text, setText] = useState(kind === 'watermark' ? 'CONFIDENTIAL' : kind === 'bates' ? 'EX-' : 'Page {n} of {total}');
  const [pos, setPos] = useState<'bottom-center' | 'bottom-right' | 'top-right'>('bottom-center');
  const [opacity, setOpacity] = useState(0.25);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<{ blob: Blob; name: string } | null>(null);

  const runStamp = async () => {
    if (!file) return;
    setBusy(true);
    setOut(null);
    try {
      const doc = await PDFDocument.load(await file.arrayBuffer());
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();
      const total = pages.length;

      pages.forEach((p, idx) => {
        const { width, height } = p.getSize();
        if (kind === 'watermark') {
          const size = Math.max(24, Math.min(width, height) * 0.09);
          p.drawText(text || 'CONFIDENTIAL', {
            x: width * 0.18,
            y: height * 0.42,
            size,
            font,
            color: rgb(0.2, 0.2, 0.2),
            opacity,
            rotate: degrees(35),
          });
        } else {
          const label =
            kind === 'bates'
              ? `${text}${String(idx + 1).padStart(5, '0')}`
              : (text || 'Page {n} of {total}').replace('{n}', String(idx + 1)).replace('{total}', String(total));
          const x = pos === 'bottom-center' ? width / 2 - label.length * 3 : width - 120;
          const y = pos === 'top-right' ? height - 28 : 22;
          p.drawText(label, { x, y, size: 10, font, color: rgb(0.15, 0.15, 0.15) });
        }
      });

      const blob = await pdfToBlob(doc);
      setOut({ blob, name: `${baseName(file.name)}-${kind}.pdf` });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ gap: 12 }}>
      <DropZone accept="application/pdf,.pdf" label={file ? `Selected: ${file.name}` : 'Drop a PDF here'} onFiles={(fs) => setFile(fs[0])} />
      <div className="grid-3">
        <div className="field">
          <span className="field-label">Stamp Type</span>
          <select className="select" value={kind} onChange={(e) => setKind(e.target.value as any)}>
            <option value="numbers">Page Numbers / Header & Footer</option>
            <option value="watermark">Diagonal Watermark</option>
            <option value="bates">Bates Numbering</option>
          </select>
        </div>
        <div className="field">
          <span className="field-label">Text / Format</span>
          <input className="input" value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        {kind === 'watermark' ? (
          <div className="field">
            <span className="field-label">Opacity ({Math.round(opacity * 100)}%)</span>
            <input type="range" min={0.05} max={0.8} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} />
          </div>
        ) : (
          <div className="field">
            <span className="field-label">Position</span>
            <select className="select" value={pos} onChange={(e) => setPos(e.target.value as any)}>
              <option value="bottom-center">Bottom Center</option>
              <option value="bottom-right">Bottom Right</option>
              <option value="top-right">Top Right</option>
            </select>
          </div>
        )}
      </div>
      <div className="row">
        <button type="button" className="btn" disabled={!file || busy} onClick={runStamp}>{busy ? 'Applying…' : 'Apply Stamp'}</button>
        {out && (
          <button type="button" className="dl-link" onClick={() => triggerDownload(out.blob, out.name)}>
            <Download size={16} /> Download {out.name} · {formatBytes(out.blob.size)}
          </button>
        )}
      </div>
    </div>
  );
};
