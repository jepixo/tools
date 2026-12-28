import React, { useEffect, useRef, useState } from 'react';
import { IconCheck, IconChevronDown, IconCopy, IconFolderOpen } from '@tabler/icons-react';
import { useI18n } from '../../i18n';
import { copyToClipboard } from '../../utils/format';
import './quick.css';

/** The settings few people need, behind one quiet button. */
export const More: React.FC<{ children: React.ReactNode; label?: string; open?: boolean }> = ({ children, label, open: first = false }) => {
  const { t } = useI18n(), [open, setOpen] = useState(first);
  return <div className="field quick-more"><button type="button" className="btn-ghost btn-sm" aria-expanded={open} onClick={() => setOpen(!open)}><IconChevronDown size={16} stroke={2.4} /> {label ?? t('snd.more')}</button>{open && children}</div>;
};

/** Copies a text and says so for a moment. `small` leaves only the icon, with `name` saying what it copies. */
export const Copy: React.FC<{ text: string | (() => string); name?: string; /** What the button says, if not just "Copy". */ label?: string; small?: boolean; className?: string; disabled?: boolean }> = ({ text, name, label, small, className = 'btn-ghost', disabled }) => {
  const { t } = useI18n(), [done, setDone] = useState(false), timer = useRef(0); useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async () => { if (!(await copyToClipboard(typeof text === 'function' ? text() : text))) return; setDone(true); clearTimeout(timer.current); timer.current = window.setTimeout(() => setDone(false), 1500); };
  const icon = done ? <IconCheck size={17} stroke={2.6} /> : <IconCopy size={17} />;
  return <button type="button" className={`${className}${small ? ' btn-sm quick-copy' : ''}`} disabled={disabled} data-done={done || undefined} aria-label={small ? (done ? t('q.copied') : name ? t('q.copyThis', { name }) : t('common.copy')) : undefined} onClick={() => void copy()}>{icon}{!small && (done ? t('q.copied') : label ?? t('common.copy'))}</button>;
};

/** A text file as text, whichever of the usual ways it was written down. */
export async function textOf(file: Blob): Promise<string> {
  const b = new Uint8Array(await file.arrayBuffer()), read = (as: string, fatal = false) => new TextDecoder(as, { fatal }).decode(b);
  if (b[0] === 0xff && b[1] === 0xfe) return read('utf-16le');
  if (b[0] === 0xfe && b[1] === 0xff) return read('utf-16be');
  try { return read('utf-8', true); } catch { return read('windows-1252'); }
}
/** Opens a text file straight into a field. */
export const OpenText: React.FC<{ accept: string; onText: (text: string, name: string) => void; name?: string }> = ({ accept, onText, name }) => {
  const { t } = useI18n(), input = useRef<HTMLInputElement>(null);
  return <><button type="button" className="btn-ghost" aria-label={name ? `${t('q.openFile')}: ${name}` : undefined} onClick={() => input.current?.click()}><IconFolderOpen size={17} /> {t('q.openFile')}</button><input ref={input} type="file" accept={accept} className="hide" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void textOf(f).then((s) => onText(s, f.name)); }} /></>;
};

/** What someone typed as a number: spaces, commas between digits and a sign for money do not matter. NaN when it is none. */
export const numberIn = (s: string) => { const m = /^[^\d+\-.]*([+-]?(?:\d[\d,\s]*)?(?:\.\d*)?)\s*(?:\/-)?$/.exec(s.trim())?.[1].replace(/[,\s]/g, ''); return m && /\d/.test(m) ? Number(m) : NaN; };

/** A box for a number. It keeps what was typed as it was typed; read it with `numberIn`. */
export const Num: React.FC<{ label: React.ReactNode; value: string; onChange: (typed: string) => void; decimal?: boolean }> = ({ label, value, onChange, decimal = true }) => (
  <label className="field"><span className="field-label">{label}</span><input className="input" inputMode={decimal ? 'decimal' : 'numeric'} value={value} onChange={(e) => onChange(e.target.value)} /></label>
);
/** What was typed, kept between two ends. Nothing typed counts as the lower one. */
export const within = (typed: string, from: number, to: number) => Math.min(to, Math.max(from, numberIn(typed) || 0));
