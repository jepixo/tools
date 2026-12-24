import React, { useEffect, useRef, useState } from 'react';
import { IconCheck, IconChevronDown, IconX } from '@tabler/icons-react';
import { useI18n } from '../i18n';
import { classifyFile } from '../utils/matcher';
import { fileHue } from './fileHue';
import { ToolIcon } from './ToolIcon';
import { S } from './strings';

const ids = new WeakMap<File, number>(); let nextId = 0;
const idOf = (f: File) => { if (!ids.has(f)) ids.set(f, nextId++); return ids.get(f)!; };
/** A renamed file stays the same card. */
export const sameCard = (from: File, to: File) => { ids.set(to, idOf(from)); };
/** Cards that fit across the phone strip. With more, a notch opens it to show them all. */
const FIT = 3;
const GLYPH = { pdf: 'pdf-viewer', image: 'img-jpg', audio: 'audio-studio', text: 'wc', other: 'vector-studio' };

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
const Card: React.FC<{ file?: File; name: string; text?: string; order: number; on?: boolean; onTick?: () => void; onRemove: () => void }> = ({ file, name, text, order, on, onTick, onRemove }) => {
  const [src, fail] = useThumb(file);
  const [i] = useState(Math.min(Math.max(order, 0), 9));
  const cut = Math.max(0, name.length - 6);
  const view = src ? <img src={src} alt="" decoding="async" onError={fail} /> : text ? <p>{text.slice(0, 400)}</p> : <ToolIcon id={GLYPH[file ? classifyFile(file) : 'text']} />;
  return (
    <li className={`file-card${on === false ? ' is-off' : ''}`} style={{ '--i': i, '--file': fileHue(name, file) } as React.CSSProperties}>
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
  files: File[]; text: string; textName: string; open: boolean; dark: boolean;
  onRemove: (f: File) => void; onRemoveText: () => void; onClear: () => void; onRecents: () => void; onTheme: () => void;
}

/** The attached files: a rail and a column of cards on wide screens, a strip under the logo on phones. */
export const Shelf: React.FC<ShelfProps> = ({ files, text, textName, ticks, open, dark, onRemove, onRemoveText, onClear, onRecents, onTheme }) => {
  const { t } = useI18n();
  const [wide, setWide] = useState(false);
  const total = files.length + (text ? 1 : 0), before = useRef(0), list = useRef<HTMLUListElement>(null);
  // Only cards that are new since last time take part in the staggered pop.
  useEffect(() => {
    if (before.current && total > before.current) list.current?.lastElementChild?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    before.current = total; if (total <= FIT) setWide(false);
  }, [total]);
  const theme = dark ? S.light : S.dark;
  return (
    <aside className={`shelf${wide ? ' is-wide' : ''}`} inert={!open} aria-label={t('shell.yourFiles', { count: total })}>
      <div className="shelf-rail">
        <button type="button" aria-label={S.recents} data-tip={S.recents} data-tip-side="right" onClick={onRecents}><ToolIcon id="ui-recents" /></button>
        <button type="button" className="shelf-theme" aria-label={theme} data-tip={theme} data-tip-side="right" onClick={onTheme} />
      </div>
      <div className="shelf-files">
        <h2><span>{t('shell.yourFiles', { count: total })}</span>{total > 1 && <button type="button" className="shelf-clear" onClick={onClear}>{S.clear}</button>}</h2>
        <ul ref={list}>
          {files.map((f, i) => <Card key={idOf(f)} file={f} name={f.name} order={i - before.current} on={ticks?.on.includes(f)} onTick={ticks?.can(f) ? () => ticks.toggle(f) : undefined} onRemove={() => onRemove(f)} />)}
          {text && <Card key="text" name={textName || S.pasted} text={text} order={files.length - before.current} on={ticks && false} onRemove={onRemoveText} />}
        </ul>
      </div>
      {total > FIT && <button type="button" className="shelf-more" aria-label={wide ? S.filesLess : S.filesMore} aria-expanded={wide} onClick={() => setWide(!wide)}><IconChevronDown size={18} stroke={3} /></button>}
    </aside>
  );
};
