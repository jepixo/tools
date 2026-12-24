import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconAdjustments, IconArrowBackUp, IconArrowForwardUp, IconFilePlus, IconFolderOpen, IconHome, IconLayoutSidebar, IconPackageExport, IconX } from '@tabler/icons-react';
import type { ToolContextProps } from '../types/tool';
import { Elevated, Loader, Segmented, Typewriter, cx, toast, withToast } from '../ui';
import { CLIP, copy, duplicate, group, hasClip, order, paste, selectAll, ungroup } from './commands';
import { loadFonts } from './fonts';
import { autosave, openFiles, pristine, restore } from './io/files';
import { make, moveBy, type Mode, type Node } from './model';
import { ConfirmDialog, PasswordDialog, SignDialog } from './panels/Dialogs';
import { Inspector } from './panels/Inspector';
import { Fields, Layers, Pages } from './panels/Left';
import { KEYS, Rack } from './panels/Rack';
import { Stage, fitPage, goPage, zoom } from './Stage';
import { curPage, edit, get, newDoc, open, patch, redo, redraw, remove, selected, set, undo, useStudio, type Tool } from './store';
import { T } from './strings';
import { LanguageSwitcher, useI18n } from '../i18n';
import './studio.css';

const blank = (m: Mode) => newDoc(T.untitled, [m === 'pdf' ? make.page() : m === 'image' ? make.page(1600, 1000, T.canvasName, { margin: 0 }) : make.page(1000, 1000, T.artboard, { margin: 0 })]);
const typing = (e: Event) => !!(e.target as Element | null)?.closest?.('input,textarea,select,dialog,[contenteditable]');

export const Studio: React.FC<ToolContextProps> = ({ attachedFiles, preset, onClearFiles }) => {
  const nav = useNavigate(); const mode = useStudio((s) => s.mode), left = useStudio((s) => s.left), name = useStudio((s) => s.doc.name), past = useStudio((s) => s.past), future = useStudio((s) => s.future), saved = useStudio((s) => s.saved), doc = useStudio((s) => s.doc), sel = useStudio((s) => s.sel), card = useStudio((s) => s.card);
  const [ready, setReady] = useState(false), [side, setSide] = useState<'none' | 'left' | 'right'>('none'), [sign, setSign] = useState(false), [ask, setAsk] = useState<{ retry: boolean; done: (v: string | null) => void } | null>(null), [confirm, setConfirm] = useState(false); const file = useRef<HTMLInputElement>(null), pic = useRef<HTMLInputElement>(null); const root = useRef<HTMLDivElement>(null);
  const password = (retry: boolean) => new Promise<string | null>((ok) => setAsk({ retry, done: (v) => { setAsk(null); ok(v); } }));
  const load = (fs: File[], at?: { x: number; y: number }) => withToast(T.opening, T.opened, T.openFail, async () => { const n = get().doc.pages.length; try { await openFiles(fs, password, at); } finally { set({ saved: false, ...(get().doc.pages.length > Math.max(1, n) && { left: 'pages' }) }); } });

  // Boot once: fonts, then the attached files, else the last document for this workspace.
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return; booted.current = true; const want = (preset?.studio as Mode) ?? 'pdf';
    void (async () => {
      await loadFonts(); const files = attachedFiles; if (files.length) { open(blank(want), want); setReady(true); await load(files); onClearFiles(); } else { if (!(await restore(want))) open(blank(want), want); setReady(true); }
      const m = preset?.mode as string | undefined; if (m === 'sign') setSign(true); else if (m === 'read') set({ card: 'read' }); else if (m === 'fill') set({ left: 'fields' }); else if (m) set({ tool: ({ draw: 'pencil' } as Record<string, Tool>)[m] ?? (m as Tool) }); if (get().doc.pages.length > 1) set({ left: 'pages' }); redraw();
    })();
  }, []);
  useEffect(() => { if (!ready || saved) return; const id = window.setTimeout(() => autosave().catch((e) => { console.error(e); toast(T.saveFail, 'bad', 6000); }), 1200); return () => clearTimeout(id); }, [doc, ready, saved]);
  useEffect(() => { const b = (e: BeforeUnloadEvent) => { if (!get().saved) e.preventDefault(); }; window.addEventListener('beforeunload', b); return () => { window.removeEventListener('beforeunload', b); if (!get().saved) void autosave().catch(() => {}); }; }, []);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (typing(e)) return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); const go = (f: () => void) => { e.preventDefault(); f(); };
      if (c) { if (k === 'z') go(e.shiftKey ? redo : undo); else if (k === 'y') go(redo); else if (k === 'd') go(duplicate); else if (k === 'a') go(selectAll); else if (k === 'g') go(e.shiftKey ? ungroup : group); else if (k === 's') go(() => set({ card: 'export' })); else if (k === 'o') go(() => file.current?.click()); else if (k === '0') go(() => fitPage()); else if (k === '=' || k === '+') go(() => zoom(1.25)); else if (k === '-') go(() => zoom(0.8)); return; }
      if (k === 'delete' || k === 'backspace') return go(() => remove()); if (k === 'escape') return go(() => { const s = get(); set(s.tool !== 'select' ? { tool: 'select' } : s.cell ? { cell: null } : { sel: [] }); }); if (e.key === ']') return go(() => order('forward')); if (e.key === '[') return go(() => order('backward')); if (e.key === '}') return go(() => order('front')); if (e.key === '{') return go(() => order('back'));
      if ((e.target as Element).closest('[role=slider],[role=radio],[role=menu],[role=treeitem]')) return;
      const s = get(), a = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
      if (a) { if (s.cell && selected()[0]?.type === 'table') { const t = selected()[0] as Extract<Node, { type: 'table' }>; return go(() => set({ cell: { r: Math.min(t.rows.length - 1, Math.max(0, s.cell!.r + a[1])), c: Math.min(t.cols.length - 1, Math.max(0, s.cell!.c + a[0])) } })); } if (s.sel.length) { const m = e.shiftKey ? 10 : 1; return go(() => patch(s.sel, (n) => (n.locked ? n : moveBy(n, a[0] * m, a[1] * m)), 'nudge')); } }
      if (k === 'pagedown' || k === 'pageup') { const i = s.doc.pages.findIndex((p) => p.id === s.page) + (k === 'pagedown' ? 1 : -1); if (s.doc.pages[i]) go(() => goPage(s.doc.pages[i].id)); return; }
      if (k === 'enter' && s.sel.length === 1) { const n = selected()[0]; if (n.type === 'text' || (n.type === 'table' && s.cell)) return go(() => set({ editing: n.id })); if (s.tool === 'crop') return go(() => set({ tool: 'select' })); }
      if (e.altKey) return; const t = (Object.keys(KEYS) as Tool[]).find((q) => KEYS[q]!.toLowerCase() === k); if (t) go(() => set({ tool: t }));
    };
    const oncopy = (e: ClipboardEvent) => { if (typing(e) || getSelection()?.toString()) return; const s = copy(); if (!s.length || !e.clipboardData) return; e.preventDefault(); e.clipboardData.setData(CLIP, '1'); e.clipboardData.setData('text/plain', s.map((n) => (n.type === 'text' ? n.text : n.name)).join('\n')); if (e.type === 'cut') remove(); };
    const onpaste = (e: ClipboardEvent) => { if (typing(e)) return; const d = e.clipboardData; if (!d) return; e.preventDefault(); if (d.files.length) return void load([...d.files]); if (d.types.includes(CLIP) && hasClip()) return paste(); const t = d.getData('text/plain'); if (!t.trim()) return; if (/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(t)) return void load([new File([t], 'pasted.svg', { type: 'image/svg+xml' })]); const p = curPage(); void import('./text').then(({ fit }) => import('./store').then(({ add }) => { const n = fit(make.text({ x: p.w * 0.15, y: p.h * 0.15, w: p.w * 0.7, h: 20 }, t.slice(0, 20000), { auto: false, size: Math.max(10, Math.round(p.w / 42)) }), t); add([n]); })); };
    window.addEventListener('keydown', key); document.addEventListener('copy', oncopy); document.addEventListener('cut', oncopy); document.addEventListener('paste', onpaste); return () => { window.removeEventListener('keydown', key); document.removeEventListener('copy', oncopy); document.removeEventListener('cut', oncopy); document.removeEventListener('paste', onpaste); };
  }, []);
  useEffect(() => { if (sel.length && card === 'export') set({ card: '' }); }, [sel]);
  const change = (m: Mode) => { if (pristine()) open(blank(m), m, { left }); else set({ mode: m, tool: 'select' }); };
  if (!ready) return <div className="loading"><Loader full label={T.loading} /></div>;
  return (
    <div ref={root} className={cx('studio', `m-${mode}`, side !== 'none' && `show-${side}`)}>
      <div className="bg-l grid-bg" /><div className="bg-r grid-bg on-green" /><Stage onDropFiles={(f, at) => void load(f, at)} />
      <header className="top">
        <Elevated className="round home-b" radius={99} depth={4} base="var(--green)" tip={T.home} onClick={() => nav('/files')}><IconHome size={22} /></Elevated>
        <span className="studio-t"><Typewriter lines={[{ text: T.studio }, { text: T.studio, className: 'f-pixel' }, { text: T.studio, className: 'f-bungee' }]} pause={24000} /></span>
        <Segmented label={T.mode} value={mode} onChange={change} items={[{ value: 'pdf', label: T.pdf }, { value: 'image', label: T.image }, { value: 'vector', label: T.vector }]} />
        <div className="doc-n"><input aria-label={T.docName} value={name} onChange={(e) => edit((d) => ({ ...d, name: e.target.value }), 'docname')} spellCheck={false} /><small aria-live="polite">{saved ? T.saved : T.saving}</small></div>
        <div className="top-acts"><button type="button" className="ico only-s" aria-label={T.panels} data-tip={T.panels} onClick={() => setSide(side === 'left' ? 'none' : 'left')}><IconLayoutSidebar size={20} /></button><button type="button" className="ico" aria-label={T.undo} data-tip={`${T.undo}  Ctrl Z`} disabled={!past} onClick={undo}><IconArrowBackUp size={20} /></button><button type="button" className="ico" aria-label={T.redo} data-tip={`${T.redo}  Ctrl Y`} disabled={!future} onClick={redo}><IconArrowForwardUp size={20} /></button><button type="button" className="ico" aria-label={T.newDoc} data-tip={T.newDoc} onClick={() => (pristine() ? open(blank(mode), mode) : setConfirm(true))}><IconFilePlus size={20} /></button><button type="button" className="ico" aria-label={T.open} data-tip={`${T.open}  Ctrl O`} onClick={() => file.current?.click()}><IconFolderOpen size={20} /></button><LanguageSwitcher compact /><button type="button" className="ico only-s" aria-label={T.inspector} data-tip={T.inspector} onClick={() => setSide(side === 'right' ? 'none' : 'right')}><IconAdjustments size={20} /></button><Elevated className="export" base="var(--green)" radius={12} depth={4} onClick={() => { set({ card: 'export' }); setSide('right'); }}><IconPackageExport size={18} /><span>{T.export}</span></Elevated></div>
      </header>
      <aside className="side card" aria-label={T.panels}><button type="button" className="ico side-x" aria-label={T.close} onClick={() => setSide('none')}><IconX size={18} /></button><div className="tabs3" role="tablist">{(['pages', 'layers', 'fields'] as const).map((k) => <button key={k} type="button" role="tab" aria-selected={left === k} className={cx(left === k && 'on')} onClick={() => set({ left: k })}>{T[k]}</button>)}</div><div className="side-well">{left === 'pages' ? <Pages /> : left === 'layers' ? <Layers /> : <Fields />}</div></aside>
      <main className="mid"><Rack onImage={() => pic.current?.click()} onSign={() => setSign(true)} /></main>
      <aside className="right" aria-label={T.inspector}><button type="button" className="ico side-x" aria-label={T.close} onClick={() => setSide('none')}><IconX size={18} /></button><Inspector /></aside>{side !== 'none' && <div className="scrim" onPointerDown={() => setSide('none')} />}
      <input ref={file} type="file" multiple hidden accept=".pdf,.psd,.svg,.fig,.pen,.sketch,.bbc,.jpxo,image/*,.tif,.tiff,.heic,.heif,.tga,.qoi,.avif" onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void load(f); }} /><input ref={pic} type="file" multiple hidden accept="image/*,.svg,.psd,.tif,.tiff,.heic,.heif,.tga,.qoi" onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) void load(f); }} />
      {sign && <SignDialog onClose={() => setSign(false)} />}{ask && <PasswordDialog key={String(ask.retry)} retry={ask.retry} onDone={ask.done} />}{confirm && <ConfirmDialog onDone={(y) => { setConfirm(false); if (y) open(blank(mode), mode); }} />}
    </div>
  );
};
