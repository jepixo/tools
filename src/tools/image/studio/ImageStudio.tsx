import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { IconAdjustmentsHorizontal, IconBook2, IconForms, IconSignature, IconPlayerPlay, IconTypography, IconBinaryTree2, IconBrush, IconChevronLeft, IconCopy, IconDownload, IconFilePlus, IconFiles, IconKeyframes, IconFolderOpen, IconLayersSubtract, IconLibraryPhoto, IconMathFunction, IconSitemap, IconMenu2, IconPalette, IconPhotoPlus, IconSettings, IconShadow, IconSparkles, IconTrash } from '@tabler/icons-react';
import type { ToolContextProps } from '../../../types/tool';
import { useTheme } from '../../../app/theme';
import { Loader, cx, toast, withToast } from '../../../ui';
import { decodeImageToCanvas } from '../../../utils/imageCodecs';
import { addCanvas } from '../../../studio/assets';
import { areaOf, invert, none, all } from '../../../studio/area';
import { goBoard, withBoards } from '../../../studio/boards';
import { isPaint } from '../../../studio/brush';
import { CLIP, copy, duplicate, group, hasClip, order, paste, selectAll, toggle, ungroup } from '../../../studio/commands';
import { loadFonts } from '../../../studio/fonts';
import { copyCells } from '../../../studio/sheet/pick';
import { atCells, sheetKey } from '../../../studio/sheet/press';
import { holdCopied, pasteHere } from './sheetbar';
import { autosave, exportDoc, openFiles, pristine, restore, OPENS } from '../../../studio/io/files';
import { told } from '../../../studio/io/kit';
import { find, make, moveBy, reId, type Mode, type Node } from '../../../studio/model';
import { clearArea, fillArea, intoFrame, liftArea, merge, mergeDown } from '../../../studio/ops';
import { ConfirmDialog, PasswordDialog, SignDialog } from '../../../studio/panels/Dialogs';
import { fitAll, fitPage, goPage, keepClear, layout, zoom } from '../../../studio/Stage';
import { shown } from '../../../studio/boards';
import { homeBook } from '../../../studio/book';
import { add, curPage, edit, get, open, patch, redo, redraw, remove, selected, set, undo, useStudio as useFile } from '../../../studio/store';
import { fit } from '../../../studio/text';
import { StudioContext, type Studio } from '../../video/studio';
import { PeekSync } from '../../video/colour';
import { FX_CARD, LayerTray, layEffect } from '../../video/NodeGraph';
import { MenuHost } from '../../media/Ctx';
import { IconButton, useMedia } from '../../media/kit';
import { PhoneStage } from '../../media/Phone';
import { Panes, SpaceTabs, leaf, leavesOf, reveal, split, useSpaces, type Node as Area } from '../../media/panes';
import { Bar } from './Bar';
import { shelf, useBridge } from './bridge';
import { deletePage } from './menus';
import { ImageContext, type ImageApi } from './context';
import { PART, PIC, drop, partOf, placePicture } from './library';
import { AREAS, KEYED } from './tools';
import { quick } from './masking';
import { ExportPane } from './settings';
import { KINDS_OF, type Scope } from './kinds';
import { EDITORS, mend, renew } from './spaces';
import { WorksContext } from '../../media/formulas';
import { WORKS } from '../../../studio/works';
import '../../../studio/studio.css';
import './image.css';

/** Opens a panel on the right of another one. */
const beside = (n: Area, id: string, add: Area): Area => ('a' in n ? { ...n, a: beside(n.a, id, add), b: beside(n.b, id, add) } : n.id === id ? split('x', 0.7, n, add) : n);
/** The layers that lie beside one, in the same group or on the same page. */
const siblings = (ns: Node[], id: string): Node[] | null => { if (ns.some((n) => n.id === id)) return ns; for (const n of ns) if (n.type === 'group') { const r = siblings(n.kids, id); if (r) return r; } return null; };
const typing = (e: Event) => !!(e.target as Element | null)?.closest?.('input:not([type=range]),textarea,select,dialog,[contenteditable]');
const ALL = OPENS, PICTURES = 'image/*,.svg,.psd,.tif,.tiff,.heic,.heif,.tga,.qoi';
const TALL = new Set(['nodes', 'chain']);

export const ImageStudio: React.FC<ToolContextProps> = ({ attachedFiles, onClearFiles, preset }) => {
  /** Each tool that opens a studio has its own set of panels, kept apart from the studio's. */
  const [{ kind, scope, mine }] = useState(() => { const kind = KINDS_OF[(preset?.studio as Mode) ?? 'image'] ?? KINDS_OF.image, mode = String(preset?.mode ?? ''); return { kind, scope: kind.scopes[mode] as Scope | undefined, mine: mode }; });
  const [theme, setTheme] = useTheme(), compact = useMedia('(max-width: 900px), (max-height: 520px)'), lying = useMedia('(max-height: 520px) and (orientation: landscape)');
  const name = useFile((s) => s.doc.name), doc = useFile((s) => s.doc), past = useFile((s) => s.past), future = useFile((s) => s.future), saved = useFile((s) => s.saved), sel = useFile((s) => s.sel), tool = useFile((s) => s.tool), mask = useFile((s) => s.mask), page = useFile((s) => s.page);
  const [full, setFull] = useState(false), [ready, setReady] = useState(false), [ask, setAsk] = useState<{ retry: boolean; done: (v: string | null) => void } | null>(null), [confirm, setConfirm] = useState(false), [sign, setSign] = useState(false), [saving, setSaving] = useState(false), [sheet, setSheet] = useState(''), [phone, setPhone] = useState<Record<string, Record<string, unknown>>>({});
  const file = useRef<HTMLInputElement>(null), pic = useRef<HTMLInputElement>(null), one = useRef<HTMLInputElement>(null), into = useRef(''), booted = useRef(false), spaces = useSpaces(scope ? `${kind.spaces}:${mine}` : kind.spaces, kind.ship, (k) => k in EDITORS, mend, renew);
  const setOn = (id: string, p: Record<string, unknown>) => setPhone((o) => ({ ...o, [id]: { ...o[id], ...p } }));
  const show: Studio['show'] = (kind, opt = {}, calm) => { if (kind === 'layers') kind = 'outliner'; if (!EDITORS[kind]) return; if (compact) { if (calm) return; setOn(kind, opt); setSheet(kind); return; } const root = spaces.now.root, all = leavesOf(root); const here = all.some((l) => l.kind === kind); if (calm && !here) return; const c = here || kind === 'time' ? undefined : all.find((l) => l.kind === 'canvas'); spaces.setRoot(c ? beside(root, c.id, leaf(kind, opt)) : reveal(root, kind, opt)); };
  const password = (retry: boolean) => new Promise<string | null>((ok) => setAsk({ retry, done: (v) => { setAsk(null); ok(v); } }));
  const load = (fs: File[], at?: { x: number; y: number }) => withToast('Opening…', 'Opened', 'That file could not be opened', async () => { const n = get().doc.pages.length; try { await openFiles(fs, password, at); } finally { set({ saved: false, ...(scope?.stay && { tool: scope.tool }) }); if (get().doc.pages.length !== n) requestAnimationFrame(() => fitAll()); } });
  const [before, setBefore] = useState(false);
  /** Changes places with the file that was open when this one came in. */
  const swap = async () => { const here = get().doc; if (!(await restore(kind.id, kind.aside))) { toast('That file could not be brought back', 'bad'); return; } const there = get().doc; open(here, kind.id); await autosave(kind.aside); open(there, kind.id); set({ saved: false }); requestAnimationFrame(() => fitAll()); };
  const start = () => { open(kind.blank(), kind.id); requestAnimationFrame(() => fitPage()); }, fresh = () => (pristine() ? start() : setConfirm(true));

  useEffect(() => { keepClear(0); return () => keepClear(76); }, []);
  // Formulas look around in the open document while this studio is in front.
  useLayoutEffect(() => homeBook(() => get().doc), []);
  // Boot once: fonts, then the files that came along, else what was open last.
  useEffect(() => {
    if (booted.current) return; booted.current = true;
    void (async () => { await loadFonts(); const files = attachedFiles; if (files.length) { /* What was being worked on is put aside, not lost. */ if ((await restore(kind.id, kind.slot)) && !pristine()) { await autosave(kind.aside); setBefore(true); } open(kind.blank(), kind.id); setReady(true); await load(files); onClearFiles(); } else { let ok = false; try { ok = (await restore(kind.id, kind.slot)) || (await restore(kind.id, kind.old)); } catch (e) { console.error(e); toast('Your last file could not be brought back', 'bad', 6000); } if (!ok) open(kind.blank(), kind.id); setReady(true); } redraw(); if (scope) { spaces.go(scope.space); if (scope.tool) set({ tool: scope.tool }); if (scope.sheet && !pristine()) setSheet(scope.sheet); if (scope.sign && files.length) setSign(true); scope.begin?.(); } })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Files from elsewhere know nothing of canvases yet.
  useEffect(() => { if (doc.boards) return; set({ doc: withBoards(doc) }); requestAnimationFrame(() => fitPage()); }, [doc]);
  // A mask that was undone or deleted is no longer painted on.
  useEffect(() => { if (mask && !find(curPage().nodes, mask)?.mask) set({ mask: null }); }, [doc, mask, page]);
  useEffect(() => { if (!ready || saved) return; const id = window.setTimeout(() => autosave(kind.slot).catch((e) => { console.error(e); toast('This could not be kept on your device', 'bad', 6000); }), 1200); return () => clearTimeout(id); }, [doc, ready, saved]);
  useEffect(() => { const b = (e: BeforeUnloadEvent) => { if (!get().saved) e.preventDefault(); }; window.addEventListener('beforeunload', b); return () => { window.removeEventListener('beforeunload', b); if (!get().saved) void autosave(kind.slot).catch(() => {}); }; }, []);

  const api = useMemo<ImageApi>(() => ({ kind, base: scope?.tools ?? kind.tools, sign: () => setSign(true), compact, lying, full, setFull, show, pictures: () => pic.current?.click(), replace: (id) => { into.current = id; one.current?.click(); }, files: (f, at) => void load(f, at), open: () => file.current?.click(), fresh, extra: { carry: (b) => { if (goBoard(b, true)) { const s = get().sel; fitAll(); set({ sel: s }); } } } }), [compact, lying, full, spaces.now]); // eslint-disable-line react-hooks/exhaustive-deps
  const studio = useBridge({ theme, compact, show, browse: () => pic.current?.click() });

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e) || e.defaultPrevented || (e.key === 'Escape' && document.querySelector('[popover]:popover-open'))) return; if (!(e.target as Element).closest?.('[role=slider],[role=radio],[role=menu],[role=treeitem],[role=separator],[role=tab],.pn-pop') && sheetKey(e)) return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), s = get(), go = (f: () => unknown) => { e.preventDefault(); f(); };
      if (c && e.code === 'Space') return go(() => setFull((v) => !v)); if (c) { if (k === 'z') go(e.shiftKey ? redo : undo); else if (k === 'y') go(redo); else if (k === 'd') go(areaOf() ? none : duplicate); else if (k === 'a') go(() => (AREAS.includes(s.tool) ? all() : selectAll())); else if (k === 'i' && e.shiftKey) go(invert); else if (k === 'j') go(() => (areaOf() ? liftArea(e.shiftKey) : duplicate())); else if (k === 'e') go(() => (s.sel.length > 1 ? merge() : mergeDown())); else if (k === 'g') go(e.shiftKey ? ungroup : group); else if (k === 's') go(() => (e.shiftKey ? setSaving(true) : exportDoc({ format: 'jpxo', scale: 1, quality: 1, scope: 'all', flatten: false, transparent: false }))); else if (k === 'o') go(() => file.current?.click()); else if (k === '0') go(() => fitPage()); else if (k === '1') go(() => fitAll()); else if (k === '=' || k === '+') go(() => zoom(1.25)); else if (k === '-') go(() => zoom(0.8)); else if (e.code === 'BracketRight') go(() => order(e.shiftKey ? 'front' : 'forward')); else if (e.code === 'BracketLeft') go(() => order(e.shiftKey ? 'back' : 'backward')); else if (k === 'l' && e.shiftKey) go(() => toggle('locked')); else if (k === 'h' && e.shiftKey) go(() => toggle('hidden')); return; }
      if (k === 'delete' || k === 'backspace') return go(() => { if (e.altKey && areaOf()) return fillArea(); if (areaOf() && clearArea()) return; if (s.mask) { patch([s.mask], { mask: undefined }); set({ mask: null }); } else if (!s.sel.length && s.tool === 'page') deletePage(s.page); else remove(); });
      if (k === 'escape') return go(() => { if (s.quick) quick(false); else if (s.mask) set({ mask: null, tool: 'select' }); else if (areaOf()) none(); else if (s.tool !== 'select') set({ tool: 'select' }); else if (s.cell) set({ cell: null }); else set({ sel: [] }); });
      const paint = isPaint(s.tool); if (e.key === ']' || e.key === '[') return go(() => (paint ? set({ brush: { ...s.brush, size: Math.max(1, Math.min(2000, Math.round(s.brush.size * (e.key === ']' ? 1.18 : 0.85) + (e.key === ']' ? 0.6 : -0.4)))) } }) : order(e.key === ']' ? 'forward' : 'backward'))); if (e.key === '}') return go(() => (paint ? set({ brush: { ...s.brush, hard: Math.min(1, s.brush.hard + 0.25) } }) : order('front'))); if (e.key === '{') return go(() => (paint ? set({ brush: { ...s.brush, hard: Math.max(0, s.brush.hard - 0.25) } }) : order('back')));
      if ((e.target as Element).closest?.('[role=slider],[role=radio],[role=menu],[role=treeitem],[role=separator],[role=tab],.pn-pop')) return;
      const a = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
      if (a) { if (s.cell && selected()[0]?.type === 'table') { const t = selected()[0] as Extract<Node, { type: 'table' }>; return go(() => set({ cell: { r: Math.min(t.rows.length - 1, Math.max(0, s.cell!.r + a[1])), c: Math.min(t.cols.length - 1, Math.max(0, s.cell!.c + a[0])) } })); } if (s.sel.length) { const m = e.shiftKey ? 10 : 1; if (e.altKey && !e.repeat) return go(() => add(selected().map((n) => ({ ...moveBy(reId(n), a[0] * m, a[1] * m), locked: undefined }) as Node))); return go(() => patch(s.sel, (n) => (n.locked ? n : moveBy(n, a[0] * m, a[1] * m)), 'nudge')); } }
      if (k === 'pagedown' || k === 'pageup') { const l = shown().filter((p) => !p.loose), i = l.findIndex((p) => p.id === s.page) + (k === 'pagedown' ? 1 : -1); if (l[i]) go(() => goPage(l[i].id)); return; }
      if (k === 'enter' && s.sel.length === 1) { const n = selected()[0]; if (s.tool === 'crop') return go(() => set({ tool: 'select' })); if (n?.type === 'text' || (n?.type === 'table' && s.cell)) return go(() => set({ editing: n.id })); }
      // Tab goes from layer to layer. With nothing selected it still walks through the buttons.
      if (k === 'tab' && s.sel.length && (!document.activeElement || document.activeElement === document.body)) { const l = (siblings(curPage().nodes, s.sel[0]) ?? []).filter((n) => !n.locked && !n.hidden), i = l.findIndex((n) => n.id === s.sel[0]); if (l.length) return go(() => set({ sel: [l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length].id], cell: null })); }
      if (/^[0-9]$/.test(k) && !e.altKey && !e.shiftKey && (paint || s.sel.length)) { const v = k === '0' ? 1 : +k / 10; return go(() => (paint ? set({ brush: { ...s.brush, flow: v } }) : patch(s.sel, { opacity: v }, 'opacity'))); }
      if (e.altKey || e.repeat) return; if (k === 'q') return go(() => quick()); if (k === '\\') return go(() => set({ seen: s.seen === 'red' ? 'grey' : s.seen === 'grey' ? 'off' : 'red' })); if (k === 'x') return go(() => set({ color: s.color2, color2: s.color })); if (k === 'd') return go(() => set({ color: '#000000', color2: '#ffffff' })); const t = KEYED[k]; if (t) go(() => set({ tool: t }));
    };
    const oncopy = (e: ClipboardEvent) => { if (typing(e) || getSelection()?.toString()) return; if (atCells() && e.clipboardData) { const c = copyCells(e.type === 'cut'); e.preventDefault(); if (c) { e.clipboardData.setData('text/plain', c.text); e.clipboardData.setData('text/html', c.html); holdCopied(c.text); } return; } const s = copy(); if (!s.length || !e.clipboardData) return; e.preventDefault(); e.clipboardData.setData(CLIP, '1'); e.clipboardData.setData('text/plain', s.map((n) => (n.type === 'text' ? n.text : n.name)).join('\n')); if (e.type === 'cut') remove(); };
    const onpaste = (e: ClipboardEvent) => { if (typing(e)) return; const d = e.clipboardData; if (!d) return; e.preventDefault(); if (d.files.length) return void load([...d.files]); if (d.types.includes(CLIP) && hasClip()) return paste(); const h = d.getData('text/html'); if (atCells()) return void pasteHere(d.getData('text/plain'), h); if (/figmeta|\(figma\)/.test(h)) return void withToast('Pasting from Figma…', 'Pasted', 'That could not be pasted', async () => { const l = await (await import('../../../studio/io/design')).readFigmaClip(h); if (!l?.length) throw new Error('Nothing in it could be read.'); drop(l); const m = told(); if (m) toast(m, 'info', 9000); }); const t = d.getData('text/plain'); if (!t.trim()) return; if (/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(t)) return void load([new File([t], 'pasted.svg', { type: 'image/svg+xml' })]); const p = curPage(), w = p.loose ? 600 : p.w * 0.7; drop([fit(make.text({ x: 0, y: 0, w, h: 20 }, t.slice(0, 20000), { auto: false, size: Math.max(10, Math.round(w / 30)) }), t)]); };
    window.addEventListener('keydown', key); document.addEventListener('copy', oncopy); document.addEventListener('cut', oncopy); document.addEventListener('paste', onpaste); return () => { window.removeEventListener('keydown', key); document.removeEventListener('copy', oncopy); document.removeEventListener('cut', oncopy); document.removeEventListener('paste', onpaste); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) return <div className="ms is-video is-image" data-theme={theme} style={{ '--hue': kind.hue } as React.CSSProperties}><div className="im-load"><Loader full label="Opening the studio" /></div></div>;
  const chosen = sel.length ? find(curPage().nodes, sel[sel.length - 1]) : undefined, view = (id: string, w: number, h: number) => ({ id, opt: phone[id] ?? {}, set: (p: Record<string, unknown>) => setOn(id, p), w, h });
  /** What is dragged from the library or the effects onto the page lands under the pointer. */
  const spot = (e: React.DragEvent) => { const st = (e.target as Element).closest('.im-room')?.querySelector('.stage')?.getBoundingClientRect(); if (!st) return undefined; const v = get().view, x = (e.clientX - st.left - v.x) / v.z, y = (e.clientY - st.top - v.y) / v.z, L = layout(shown()), l = shown(), p = l.filter((q, j) => !q.loose && x >= L[j].x && y >= L[j].y && x <= L[j].x + L[j].w && y <= L[j].y + L[j].h).at(-1) ?? l.find((q) => q.loose) ?? curPage(), r = L[l.indexOf(p)] ?? { x: 0, y: 0 }; set({ page: p.id }); return { x: x - r.x, y: y - r.y }; };
  const own = (e: React.DragEvent) => [PART, PIC, FX_CARD].find((t) => e.dataTransfer.types.includes(t));
  const alone = full && !compact ? leavesOf(spaces.now.root).find((l) => l.kind === 'canvas') : undefined;
  const key = (label: string, icon: React.ReactNode, on: () => void, now = false) => <button key={label} type="button" aria-pressed={now} onClick={on}>{icon}<span>{label}</span></button>, pane = (id: string, icon: React.ReactNode, label = EDITORS[id].name) => key(label, icon, () => setSheet(sheet === id ? '' : id), sheet === id);
  const keys = isPaint(tool) ? <>{pane('brush', <IconBrush size={22} />)}{pane('colour', <IconPalette size={22} />)}{pane('outliner', <IconLayersSubtract size={22} />)}</> : chosen ? <>{pane('props', <IconSettings size={22} />, chosen.type === 'text' ? 'Text' : 'Properties')}{chosen.type === 'text' && pane('words', <IconTypography size={22} />, 'Text styles')}{pane('moves', <IconPlayerPlay size={22} />)}{pane('light', <IconAdjustmentsHorizontal size={22} />, 'Light')}{pane('effects', <IconSparkles size={22} />)}{pane('looks', <IconPalette size={22} />)}{pane('styles', <IconShadow size={22} />)}{pane('outliner', <IconLayersSubtract size={22} />)}{pane('nodes', <IconBinaryTree2 size={22} />)}{pane('time', <IconKeyframes size={22} />)}{key('Copy', <IconCopy size={22} />, duplicate)}{key('Delete', <IconTrash size={22} />, () => remove())}</> : kind.id === 'pdf' ? <>{pane('pages', <IconFiles size={22} />)}{pane('fields', <IconForms size={22} />, 'Form')}{key('Sign', <IconSignature size={22} />, () => setSign(true))}{pane('read', <IconBook2 size={22} />, 'Read')}{pane('library', <IconLibraryPhoto size={22} />)}{pane('outliner', <IconLayersSubtract size={22} />)}{pane('props', <IconSettings size={22} />, 'Page')}{pane('formulas', <IconMathFunction size={22} />)}</> : <>{pane('library', <IconLibraryPhoto size={22} />)}{pane('outliner', <IconLayersSubtract size={22} />)}{pane('chain', <IconSitemap size={22} />)}{pane('pages', <IconFiles size={22} />)}{pane('time', <IconKeyframes size={22} />)}{pane('props', <IconSettings size={22} />, 'Page')}{pane('colour', <IconPalette size={22} />)}{pane('formulas', <IconMathFunction size={22} />)}</>;
  return (
    <StudioContext.Provider value={studio}><ImageContext.Provider value={api}><WorksContext.Provider value={WORKS}>
      <div className={cx('ms', 'is-video', 'is-image', compact && 'is-compact', lying && 'is-lying', full && 'is-full')} data-theme={theme} style={{ '--hue': kind.hue } as React.CSSProperties} onWheel={(e) => { const row = (e.target as Element).closest('.pn-tools, .ms-keys, .pn-spaces, .im-opts'); if (row && !e.deltaX) row.scrollLeft += e.deltaY; }}
        onDragOverCapture={(e) => { if (own(e) && (e.target as Element).closest('.im-room')) { e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'copy'; } }} onDragOver={(e) => e.preventDefault()}
        onDropCapture={(e) => { const t = own(e); if (!t || !(e.target as Element).closest('.im-room')) return; e.preventDefault(); e.stopPropagation(); const v = e.dataTransfer.getData(t); if (t === FX_CARD) { const id = studio.sel && 'id' in studio.sel ? studio.sel.id : ''; if (id) layEffect(studio, id, v); else toast('Select the layer that gets the effect.'); return; } const at = spot(e); if (t === PIC) placePicture(v, at); else { const l = partOf(v); if (l) drop(l, at); } }} onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) void load([...e.dataTransfer.files]); }}>
        <input ref={file} type="file" multiple hidden accept={ALL} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void load(f); }} /><input ref={pic} type="file" multiple hidden accept={PICTURES} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void load(f); }} />
        <input ref={one} type="file" hidden accept={PICTURES} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void decodeImageToCanvas(f).then((c) => { const a = addCanvas(c, f.name.replace(/\.[^.]+$/, '')); shelf.ids.unshift(a.id); intoFrame(into.current, a.id); }).catch(() => toast(`${f.name} could not be opened`, 'bad')); }} />
        <Bar name={name} onName={(v) => edit((d) => ({ ...d, name: v }), 'docname')} theme={theme} onTheme={setTheme} fresh={fresh} open={() => file.current?.click()} keep={() => void exportDoc({ format: 'jpxo', scale: 1, quality: 1, scope: 'all', flatten: false, transparent: false })} before={before ? () => void swap() : undefined} exporting={saving} onExport={() => setSaving(!saving)}>{!compact && <SpaceTabs spaces={spaces} />}</Bar>
        {compact ? <><PhoneStage editors={EDITORS} open={sheet} onClose={() => setSheet('')} view={view} wide={lying} main="canvas" bare first={{ x: 0.45, y: TALL.has(sheet) ? 0.62 : 0.46 }} /><nav className="ms-keys" aria-label="Panels">{(chosen || isPaint(tool)) && <button type="button" className="ms-back" aria-label="Back" onClick={() => { setSheet(''); if (isPaint(tool)) set({ tool: 'select', mask: null }); else set({ sel: [] }); }}><IconChevronLeft size={24} /></button>}{keys}</nav></>
          : <div className="pn-stage"><Panes key={spaces.now.id + (alone ? ':alone' : '')} root={alone ?? spaces.now.root} onRoot={alone ? () => undefined : spaces.setRoot} editors={EDITORS} hue={kind.hue} /></div>}
        <MenuHost /><PeekSync />{compact && <LayerTray />}
        {saving && <><div className="im-shade" onPointerDown={() => setSaving(false)} /><section className="im-export" role="dialog" aria-label="Export" onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setSaving(false); } }}><h2>Export</h2><ExportPane id="export" opt={{}} set={() => undefined} w={320} h={400} /></section></>}
        {ask && <PasswordDialog key={String(ask.retry)} retry={ask.retry} onDone={ask.done} />}{confirm && <ConfirmDialog onDone={(y) => { setConfirm(false); if (y) start(); }} />}{sign && <SignDialog onClose={() => setSign(false)} />}
      </div>
    </WorksContext.Provider></ImageContext.Provider></StudioContext.Provider>
  );
};
void IconButton; void add;
Object.assign(ImageStudio, { studio: true });
