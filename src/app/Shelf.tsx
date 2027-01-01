import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { IconAdjustmentsHorizontal, IconArrowLeft, IconArrowUp, IconCheck, IconChevronDown, IconCloudCheck, IconCloudOff, IconCloudUp, IconFolderFilled, IconFolderPlus, IconFolderSymlink, IconSearch, IconSquareCheck, IconTrash, IconX } from '@tabler/icons-react';
import { useAccount } from '../account/account';
import { Face } from '../account/Face';
import { useDriveState } from '../account/drive';
import { useI18n } from '../i18n';
import { ContextMenu, toast, type MenuEntry } from '../ui';
import * as tree from './tree';
import { TOOLS } from '../registry/tools';
import { classifyFile } from '../utils/matcher';
import { studioFor } from '../utils/suggest';
import { extOf } from '../utils/suggest';
import { fileHue } from './fileHue';
import { addedAt } from './keep';
import { ToolIcon } from './ToolIcon';
import { S } from './strings';
import './shelf.css';

const ids = new WeakMap<File, number>(); let nextId = 0;
const idOf = (f: File) => { if (!ids.has(f)) ids.set(f, nextId++); return ids.get(f)!; };
/** A renamed file stays the same card. */
export const sameCard = (from: File, to: File) => { ids.set(to, idOf(from)); };
/** Cards that fit across the phone strip. With more, a notch opens it to show them all. */
const FIT = 3;
const GLYPH = { pdf: 'pdf-viewer', image: 'img-jpg', audio: 'audio-studio', video: 'video-studio', text: 'wc', other: 'vector-studio' };
/** Documents show the tool that reads them. */
const READER: Record<string, string> = Object.fromEntries(Object.entries({ 'word-viewer': 'docx docm dotx doc odt', 'rtf-converter': 'rtf', 'ppt-viewer': 'pptx pptm ppsx ppsm potx potm ppt', 'excel-viewer': 'xlsx xlsm xltx xltm xls xlsb ods', 'csv-viewer': 'csv tsv tab', 'markdown': 'md markdown mdown', 'html2doc': 'html htm' }).flatMap(([id, l]) => l.split(' ').map((e) => [e, id])));

/** A small picture of a file: the image itself, or the first page of a PDF. Undefined when there is nothing to show. */
function useThumb(file?: File) {
  const [src, setSrc] = useState<string>();
  useEffect(() => {
    if (!file) return;
    let url = '', off = false; const kind = classifyFile(file);
    const show = (b: Blob | null) => { if (b && !off) { url = URL.createObjectURL(b); setSrc(url); } };
    if (kind === 'image') show(/\.svg$/i.test(file.name) && !file.type ? new Blob([file], { type: 'image/svg+xml' }) : file);
    else if (kind === 'pdf') void (async () => {
      const { openPdfJsDocument, renderPdfPageToCanvas } = await import('../utils/pdfCore');
      const doc = await openPdfJsDocument(file);
      try { if (!off) (await renderPdfPageToCanvas(doc, 1, 0.6)).toBlob(show); } finally { void doc.loadingTask.destroy(); }
    })().catch(() => { /* locked or damaged: the icon stands in */ });
    return () => { off = true; if (url) URL.revokeObjectURL(url); setSrc(undefined); };
  }, [file]);
  return [src, () => setSrc(undefined)] as const;
}

/** `on` is whether the file is ticked for the tool in use. Without `onTick` that tool can't use it. */
const Card: React.FC<{ file?: File; name: string; text?: string; order: number; hidden: boolean; on?: boolean; onTick?: () => void; onRemove: () => void; onMenu?: (e: React.MouseEvent) => void; onDrag?: (e: React.DragEvent) => void }> = ({ file, name, text, order, hidden, on, onTick, onRemove, onMenu, onDrag }) => {
  const [src, fail] = useThumb(file);
  const [i] = useState(Math.min(Math.max(order, 0), 9));
  const cut = Math.max(0, name.length - 6);
  const view = src ? <img src={src} alt="" decoding="async" onError={fail} /> : text ? <p>{text.slice(0, 400)}</p> : <ToolIcon id={file ? studioFor(TOOLS, file)?.id ?? READER[extOf(file)] ?? GLYPH[classifyFile(file)] : GLYPH.text} />;
  return (
    <li hidden={hidden} onContextMenu={onMenu} draggable={!!onDrag} onDragStart={onDrag} className={`file-card${on === false ? ' is-off' : ''}`} style={{ '--i': i, '--file': fileHue(name, file) } as React.CSSProperties}>
      <div className="file-name" title={name}><span>{name.slice(0, cut)}</span><b>{name.slice(cut)}</b>
        <button type="button" aria-label={`${S.remove} ${name}`} onClick={onRemove}><IconX size="1.15em" stroke={2.6} /></button>
      </div>
      {onTick ? <button type="button" role="checkbox" aria-checked={on} aria-label={name} className="file-view" onClick={onTick}>{view}<span className="file-tick"><IconCheck stroke={3.6} /></span></button> : <div className="file-view">{view}</div>}
    </li>
  );
};

export interface ShelfProps {
  /** Which files the tool in use works on, and which it could. */
  ticks?: { on: File[]; can: (f: File) => boolean; toggle: (f: File) => void };
  /** No room for searching: every file is listed as it was added. */
  plain?: boolean;
  files: File[]; text: string; textName: string; open: boolean; dark: boolean;
  onRemove: (f: File) => void; onRemoveText: () => void; onClear: () => void; onRecents: () => void; onAccount: () => void;
}

type Sort = 'added' | 'changed' | 'name' | 'size' | 'type';
type When = '' | 'day' | 'week' | 'month';
interface Tune { find: string; sort: Sort; down: boolean; types: string[]; added: When; changed: When }
const PLAIN: Tune = { find: '', sort: 'added', down: false, types: [], added: '', changed: '' };
/** The way each order is first shown; picking it again turns it round. */
const DOWN: Record<Sort, boolean> = { added: true, changed: true, name: false, size: true, type: false };
const SORTS = Object.keys(DOWN) as Sort[], WHENS: When[] = ['', 'day', 'week', 'month'];
const since = (w: When) => { const d = new Date(); d.setHours(0, 0, 0, 0); return w ? +d - { day: 0, week: 6, month: 29 }[w] * 864e5 : 0; };

interface Entry { key: number | string; file?: File; name: string; type: string; size: number; at: number }
/** The entries in order, and which of them to show. */
function tuned(list: Entry[], { find, sort, down, types, added, changed }: Tune) {
  const words = find.toLowerCase().split(/\s+/).filter(Boolean), a = since(added), c = since(changed);
  const shown = new Set(list.filter((e) => words.every((w) => e.name.toLowerCase().includes(w)) && (!types.length || types.includes(e.type)) && (!a || (!!e.file && addedAt(e.file) >= a)) && (!c || (!!e.file && e.file.lastModified >= c))));
  const byName = (x: Entry, y: Entry) => x.name.localeCompare(y.name, undefined, { numeric: true });
  const by: Record<Sort, (x: Entry, y: Entry) => number> = { added: (x, y) => x.at - y.at, changed: (x, y) => (x.file?.lastModified ?? 0) - (y.file?.lastModified ?? 0), name: byName, size: (x, y) => x.size - y.size, type: (x, y) => x.type.localeCompare(y.type) || byName(x, y) };
  return { order: [...list].sort((x, y) => by[sort](x, y) * (down ? -1 : 1)), shown };
}

/** The sheet with the orders and filters. It hangs from whichever button opened it. */
const Tuner: React.FC<{ id: string; from: () => HTMLElement | null | undefined; list: Entry[]; tune: Tune; onTune: (t: Partial<Tune>) => void }> = ({ id, from, list, tune, onTune }) => {
  const { t } = useI18n(), pop = useRef<HTMLDivElement>(null), [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => { const b = from()?.getBoundingClientRect(), el = pop.current!; if (!b) return; el.style.left = `${Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, b.left))}px`; el.style.top = `${b.bottom + 8}px`; el.style.maxHeight = `${innerHeight - b.bottom - 16}px`; el.dataset.placed = ''; };
    place(); addEventListener('resize', place); return () => removeEventListener('resize', place);
  }, [open]);
  const types = [...new Set(list.map((e) => e.type))].sort(), on = tune.types.length > 0 || !!tune.added || !!tune.changed || tune.sort !== PLAIN.sort || tune.down !== PLAIN.down;
  const when = (k: 'added' | 'changed') => <section role="group" aria-label={t(`shell.files.${k}`)}><h3>{t(`shell.files.${k}`)}</h3><div>{WHENS.map((w) => <button key={w} type="button" aria-pressed={tune[k] === w} onClick={() => onTune({ [k]: w })}>{t(`shell.files.${w || 'any'}`)}</button>)}</div></section>;
  return (
    <div ref={pop} id={id} popover="auto" className="shelf-tune" role="dialog" aria-label={t('shell.files.tune')} onToggle={(e) => { const now = e.newState === 'open'; if (!now) delete e.currentTarget.dataset.placed; setOpen(now); }}>{open && <>
      <section role="group" aria-label={t('shell.files.sort')}><h3>{t('shell.files.sort')}</h3><div>{SORTS.map((s) => <button key={s} type="button" aria-pressed={tune.sort === s} onClick={() => onTune({ sort: s, down: tune.sort === s ? !tune.down : DOWN[s] })}>{t(`shell.files.${s}`)}{tune.sort === s && <IconArrowUp className={tune.down ? 'is-down' : ''} size={15} stroke={2.8} />}</button>)}</div></section>
      {types.length > 1 && <section role="group" aria-label={t('shell.files.type')}><h3>{t('shell.files.type')}</h3><div>{types.map((k) => { const of = list.filter((e) => e.type === k); return <button key={k} type="button" className="is-type" style={{ '--file': fileHue(of[0].name, of[0].file) } as React.CSSProperties} aria-pressed={tune.types.includes(k)} onClick={() => onTune({ types: tune.types.includes(k) ? tune.types.filter((x) => x !== k) : [...tune.types, k] })}><i />{k ? k.toUpperCase() : t('shell.files.other')}<small>{of.length}</small></button>; })}</div></section>}
      {when('added')}{when('changed')}
      <button type="button" className="shelf-reset" disabled={!on} onClick={() => onTune({ ...PLAIN, find: tune.find })}>{t('shell.files.reset')}</button>
    </>}</div>
  );
};

/** Clearing deletes the browser's only copy, so it asks first. */
const Sure: React.FC<{ cloud: boolean; count: number; onNo: () => void; onYes: () => void }> = ({ cloud, count, onNo, onYes }) => {
  const { t } = useI18n(), ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className="sheet shelf-sure" aria-labelledby="shelf-sure" onClose={onNo} onClick={(e) => { if (e.target === e.currentTarget) onNo(); }}><div>
      <h3 id="shelf-sure">{t('shell.files.clearTitle', { count })}</h3><p>{t(cloud ? 'shell.files.clearCloud' : 'shell.files.clearText')}</p><p>{t('shell.files.clearMade')}</p>
      <footer><button type="button" onClick={onNo}>{t('shell.files.clearNo')}</button><button type="button" className="is-sure" onClick={onYes}>{t('shell.files.clearYes')}</button></footer>
    </div></dialog>
  );
};

/** Phones hide their own scroll bars. This one shows under the strip, only while there is more to see than fits. */
const Bar: React.FC<{ of: React.RefObject<HTMLUListElement | null>; watch: unknown }> = ({ of, watch }) => {
  const bar = useRef<HTMLDivElement>(null), held = useRef(0);
  useLayoutEffect(() => {
    const ul = of.current!, el = bar.current!;
    const draw = () => { const { clientWidth: w, scrollLeft: x } = ul, cards = ul.querySelectorAll<HTMLElement>('.file-card:not([hidden])'), first = cards[0], last = cards[cards.length - 1]; /* not scrollWidth, which counts cards still sliding into place */ const all = first ? last.offsetLeft + last.offsetWidth - first.offsetLeft + 2 * parseFloat(getComputedStyle(ul).paddingLeft) : 0, more = all > w + 2; el.hidden = !more; if (more) { el.style.setProperty('--w', `${(w / all) * 100}%`); el.style.setProperty('--x', `${(x / all) * 100}%`); } };
    draw(); ul.addEventListener('scroll', draw, { passive: true }); const ro = new ResizeObserver(draw); ro.observe(ul); return () => { ul.removeEventListener('scroll', draw); ro.disconnect(); };
  }, [watch]);
  return <div ref={bar} className="shelf-bar" aria-hidden onPointerDown={(e) => { held.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const ul = of.current!; ul.scrollLeft += (e.clientX - held.current) * ul.scrollWidth / e.currentTarget.clientWidth; held.current = e.clientX; }}><i /></div>;
};

/** The attached files: a rail and a column of cards on wide screens, a strip under the logo on phones. */
export const Shelf: React.FC<ShelfProps> = ({ files, text, textName, ticks, plain, open, dark, onRemove, onRemoveText, onClear, onRecents, onAccount }) => {
  const { who } = useAccount();
  const { t } = useI18n();
  const [wide, setWide] = useState(false), [tune, setTune] = useState(PLAIN), [finding, setFinding] = useState(false), [sure, setSure] = useState(false);
  const total = files.length + (text ? 1 : 0), before = useRef(0), list = useRef<HTMLUListElement>(null), field = useRef<HTMLInputElement>(null), openers = useRef<(HTMLButtonElement | null)[]>([]);
  // The folder that is open, the files being picked out, and the menu that is up.
  const { folders } = tree.useTree(), drive = useDriveState();
  const [at, setAt] = useState(''), [chosen, setChosen] = useState<Set<File> | null>(null), [menu, setMenu] = useState<{ x: number; y: number; entries: MenuEntry[] }>(), [naming, setNaming] = useState('');
  const inside = folders.some((f) => f.id === at) ? at : '';
  const placeOf = (f?: File) => { const id = f && tree.info(f).folder; return id && folders.some((x) => x.id === id) ? id : ''; };
  const picked = chosen ? files.filter((f) => chosen.has(f)) : [];
  const any = total > 0, entries: Entry[] = files.map((f, i) => ({ key: idOf(f), file: f, name: f.name, type: extOf(f), size: f.size, at: i }));
  if (text) entries.push({ key: 'text', name: textName || S.pasted, type: /\.(\w+)$/.exec(textName)?.[1].toLowerCase() ?? 'txt', size: text.length, at: files.length });
  // A type that is gone from the files no longer filters them.
  const types = tune.types.filter((k) => entries.some((e) => e.type === k)), now = any && !plain ? { ...tune, types } : PLAIN;
  const { order, shown } = tuned(entries, now), active = now.types.length + +!!now.added + +!!now.changed, change = (to: Partial<Tune>) => setTune({ ...tune, types, ...to });
  // Searching looks through every folder; otherwise a folder shows what is in it.
  const here = (e: Entry) => shown.has(e) && (!!now.find || placeOf(e.file) === inside), count = order.filter(here).length, boxes = !inside && !now.find ? folders : [];
  const inFolder = (id: string) => files.filter((f) => placeOf(f) === id);
  const newFolder = (list: File[]) => { setChosen(null); setAt(''); setNaming(tree.addFolder(t('shell.files.folder'), list)); };
  const deleteFiles = (list: File[]) => { if (list.length > 1 && !confirm(t('shell.files.deleteAsk', { count: list.length }))) return false; list.forEach(onRemove); return true; };
  const moves = (list: File[]): MenuEntry[] => [{ label: t('shell.files.top'), disabled: list.every((f) => !placeOf(f)), run: () => { tree.move(list); setChosen(null); } }, ...folders.map((x) => ({ label: x.name, icon: <IconFolderFilled size={15} />, disabled: list.every((f) => placeOf(f) === x.id), run: () => { tree.move(list, x.id); setChosen(null); } }))];
  const up = (e: React.MouseEvent, items: MenuEntry[]) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY, entries: items }); };
  const fileMenu = (f: File) => (e: React.MouseEvent) => { const list = chosen?.has(f) ? picked : [f]; up(e, [{ label: t('shell.files.select'), icon: <IconSquareCheck size={15} />, run: () => setChosen(new Set([...(chosen ?? []), f])) }, { label: t('shell.files.moveTo'), icon: <IconFolderSymlink size={15} />, items: moves(list) }, { label: t('shell.files.group'), icon: <IconFolderPlus size={15} />, run: () => newFolder(list) }, { divider: true }, { label: S.remove, icon: <IconTrash size={15} />, danger: true, run: () => { deleteFiles(list); } }]); };
  const folderMenu = (x: tree.Folder) => (e: React.MouseEvent) => up(e, [{ label: t('shell.files.rename'), run: () => setNaming(x.id) }, { label: t('shell.files.ungroup'), run: () => tree.dropFolder(x.id) }, { label: t('shell.files.deleteFolder'), icon: <IconTrash size={15} />, danger: true, run: () => { if (!inFolder(x.id).length || deleteFiles(inFolder(x.id))) tree.dropFolder(x.id); } }]);
  const carry = (f: File) => (e: React.DragEvent) => { e.dataTransfer.setData('jpxo/file', String(idOf(f))); e.dataTransfer.effectAllowed = 'move'; };
  const drop = (folder: string) => ({ onDragOver: (e: React.DragEvent) => { if (e.dataTransfer.types.includes('jpxo/file')) { e.preventDefault(); e.stopPropagation(); } }, onDrop: (e: React.DragEvent) => { const id = e.dataTransfer.getData('jpxo/file'), f = files.find((x) => String(idOf(x)) === id); if (!f) return; e.preventDefault(); e.stopPropagation(); tree.move(chosen?.has(f) ? picked : [f], folder || undefined); setChosen(null); } });
  // A file added while a folder is open goes into it.
  const had = useRef<Set<File>>(new Set(files));
  useEffect(() => { const fresh = files.filter((f) => !had.current.has(f)); had.current = new Set(files); if (inside && fresh.length && fresh.every((f) => !tree.info(f).folder)) tree.move(fresh, inside); }, [files]);
  useEffect(() => { if (!total) { setChosen(null); setAt(''); } }, [total]);
  // Only cards that are new since last time take part in the staggered pop.
  useEffect(() => {
    if (before.current && total > before.current) {
      // Files that were just added always show, whatever was being looked for.
      if (shown.size < total) { setTune({ ...PLAIN, sort: tune.sort, down: tune.down }); }
      const last = order.findIndex((e) => e.at === total - 1); list.current?.querySelectorAll('li.file-card:not(.is-folder)')[last]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    }
    before.current = total; if (total <= FIT) setWide(false); if (!total) { setTune(PLAIN); setFinding(false); }
  }, [total]);
  // Cards slide to their new places.
  const spots = useRef(new Map<Element, [number, number]>()), layout = `${at}:${order.filter((e) => shown.has(e)).map((e) => e.key).join()}`;
  useLayoutEffect(() => {
    const was = spots.current, next = new Map<Element, [number, number]>(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const li of list.current!.querySelectorAll<HTMLElement>('.file-card:not([hidden])')) {
      const at: [number, number] = [li.offsetLeft, li.offsetTop], old = was.get(li); next.set(li, at);
      if (old && !still && (old[0] !== at[0] || old[1] !== at[1])) li.animate([{ transform: `translate(${old[0] - at[0]}px, ${old[1] - at[1]}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.3,.9,.3,1)' });
    }
    spots.current = next;
  }, [layout]);
  const search = () => { if (finding) { setFinding(false); change({ find: '' }); return; } flushSync(() => setFinding(true)); field.current?.focus({ preventScroll: true }); };
  const theme = dark ? S.light : S.dark, title = shown.size < total ? t('shell.files.some', { shown: shown.size, count: total }) : t('shell.yourFiles', { count: total });
  const opener = (n: number, className: string, inner: React.ReactNode) => <button ref={(el) => { openers.current[n] = el; }} type="button" className={className} aria-label={t('shell.files.tune')} aria-haspopup="dialog" popoverTarget="shelf-tune" data-on={active || undefined}>{inner}</button>;
  return (
    <aside className={`shelf${wide ? ' is-wide' : ''}${finding && any ? ' is-finding' : ''}`} inert={!open} aria-label={title}>
      <div className="shelf-rail">
        <button type="button" aria-label={S.recents} data-tip={S.recents} data-tip-side="right" onClick={onRecents}><ToolIcon id="ui-recents" /></button>
        <button type="button" className="shelf-face" aria-label={t(who ? 'shell.account.account' : 'shell.account.signIn')} data-tip={t(who ? 'shell.account.account' : 'shell.account.signIn')} data-tip-side="right" onClick={onAccount}><Face who={who} /></button>
      </div>
      <div className="shelf-files">
        <h2>{chosen ? <span>{t('shell.files.selected', { count: picked.length })}</span> : inside ? <button type="button" className="shelf-back" onClick={() => setAt('')} {...drop('')}><IconArrowLeft size={18} stroke={2.6} /><span>{folders.find((f) => f.id === inside)!.name}</span></button> : <span>{title}</span>}{chosen ? <span className="shelf-acts">
          <button type="button" className="shelf-do" aria-label={t('shell.files.group')} data-tip={t('shell.files.group')} disabled={!picked.length} onClick={() => newFolder(picked)}><IconFolderPlus size={19} /></button>
          <button type="button" className="shelf-do" aria-label={t('shell.files.moveTo')} data-tip={t('shell.files.moveTo')} disabled={!picked.length} onClick={(e) => up(e, moves(picked))}><IconFolderSymlink size={19} /></button>
          <button type="button" className="shelf-do" aria-label={S.remove} data-tip={S.remove} disabled={!picked.length} onClick={() => { if (deleteFiles(picked)) setChosen(null); }}><IconTrash size={19} /></button>
          <button type="button" className="shelf-do" aria-label={t('shell.files.done')} data-tip={t('shell.files.done')} onClick={() => setChosen(null)}><IconCheck size={19} stroke={2.6} /></button>
        </span> : any && <span className="shelf-acts">
          {drive.is !== 'off' && (() => { const say = t(`shell.files.sync.${drive.is}`, { done: (drive.done ?? 0) + 1, of: drive.of ?? 1 }); return <button type="button" role="status" className={`shelf-do is-${drive.is}`} aria-label={say} data-tip={say} onClick={() => toast(say)}>{drive.is === 'synced' ? <IconCloudCheck size={19} /> : drive.is === 'syncing' ? <IconCloudUp size={19} /> : <IconCloudOff size={19} />}</button>; })()}
          <button type="button" className="shelf-do" aria-label={t('shell.files.newFolder')} data-tip={t('shell.files.newFolder')} onClick={() => newFolder([])}><IconFolderPlus size={19} /></button>
          <button type="button" className="shelf-do" aria-label={t('shell.files.select')} data-tip={t('shell.files.select')} onClick={() => setChosen(new Set())}><IconSquareCheck size={19} /></button>
          <button type="button" className="shelf-icon" aria-label={t('shell.files.find')} aria-expanded={finding} data-on={now.find ? '' : undefined} onClick={search}><IconSearch size={19} stroke={2.4} /></button>
          {opener(0, 'shelf-icon', <IconAdjustmentsHorizontal size={20} stroke={2.2} />)}
          {total > 1 && <button type="button" className="shelf-clear" onClick={() => setSure(true)}>{S.clear}</button>}
        </span>}</h2>
        {any && !plain && <div className="shelf-seek">
          <label><IconSearch size={17} stroke={2.4} /><input ref={field} type="text" enterKeyHint="search" autoComplete="off" spellCheck={false} aria-label={t('shell.files.find')} placeholder={t('shell.files.find')} value={tune.find} onChange={(e) => change({ find: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); else if (e.key === 'Escape') { if (tune.find) change({ find: '' }); else setFinding(false); } }} />{tune.find && <button type="button" aria-label={S.clear} onClick={() => { change({ find: '' }); field.current?.focus(); }}><IconX size={16} stroke={2.6} /></button>}</label>
          {opener(1, 'shelf-by', <><IconAdjustmentsHorizontal size={17} stroke={2.2} /><span>{[t(`shell.files.${now.sort}`), ...now.types.map((k) => (k ? k.toUpperCase() : t('shell.files.other')))].join(', ')}</span><IconArrowUp className={now.down ? 'is-down' : ''} size={15} stroke={2.6} /></>)}
        </div>}
        <ul ref={list} data-tuned={now === PLAIN || JSON.stringify(now) === JSON.stringify(PLAIN) ? undefined : ''} {...drop(inside)}>
          {boxes.map((x) => <li key={x.id} className="file-card is-folder" onContextMenu={folderMenu(x)} {...drop(x.id)}>
            <div className="file-name" title={x.name}>{naming === x.id ? <input aria-label={t('shell.files.rename')} defaultValue={x.name} autoFocus onFocus={(e) => e.currentTarget.select()} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { e.currentTarget.value = x.name; e.currentTarget.blur(); } }} onBlur={(e) => { const name = e.currentTarget.value.trim(); if (name && name !== x.name) tree.renameFolder(x.id, name); setNaming(''); }} /> : <><b>{x.name}</b><button type="button" aria-label={`${t('shell.files.folderMenu')} ${x.name}`} onClick={folderMenu(x)}>⋯</button></>}</div>
            <button type="button" className="file-view" aria-label={x.name} onClick={() => setAt(x.id)}><IconFolderFilled size="2.6em" /><small>{inFolder(x.id).length}</small></button>
          </li>)}
          {order.map((e) => { const f = e.file; return f ? <Card key={e.key} file={f} name={f.name} hidden={!here(e)} order={e.at - before.current} on={chosen ? chosen.has(f) : ticks?.on.includes(f)} onTick={chosen ? () => { const next = new Set(chosen); if (!next.delete(f)) next.add(f); setChosen(next); } : ticks?.can(f) ? () => ticks.toggle(f) : undefined} onRemove={() => onRemove(f)} onMenu={fileMenu(f)} onDrag={carry(f)} />
            : <Card key="text" name={e.name} text={text} hidden={!here(e)} order={e.at - before.current} on={ticks && false} onRemove={onRemoveText} />; })}
          {any && !shown.size && <li className="shelf-none">{t('shell.files.none')}<button type="button" onClick={() => setTune({ ...PLAIN, sort: tune.sort, down: tune.down })}>{t('shell.files.reset')}</button></li>}
        </ul>
        <Bar of={list} watch={`${layout}${wide}`} />
      </div>
      {any && !plain && <Tuner id="shelf-tune" from={() => openers.current.find((b) => b?.offsetParent)} list={entries} tune={now} onTune={change} />}
      {menu && <ContextMenu {...menu} onClose={() => setMenu(undefined)} />}
      {sure && <Sure cloud={drive.is !== 'off'} count={total} onNo={() => setSure(false)} onYes={() => { setSure(false); onClear(); }} />}
      {(count + boxes.length > FIT || wide) && <button type="button" className="shelf-more" aria-label={wide ? S.filesLess : S.filesMore} aria-expanded={wide} onClick={() => setWide(!wide)}><IconChevronDown size={18} stroke={3} /></button>}
    </aside>
  );
};
