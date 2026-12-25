import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IconCheck, IconPlus, IconSearch } from '@tabler/icons-react';
import { Pop } from '../tools/media/panes';
import { toast } from '../ui/overlays';
import { cx } from '../ui';
import { FAMILIES, addFont, family, googleFonts, ownFonts, peek, recentFonts, useFont as fetchFont, usedFont, type Google } from './fonts';
import './fonts.css';
const KINDS = [['', 'All'], ['s', 'Sans'], ['r', 'Serif'], ['d', 'Display'], ['h', 'Handwriting'], ['m', 'Mono'], ['mine', 'Mine']] as const;
const SCRIPTS: [string, string][] = [['', 'Any script'], ['d', 'Devanagari'], ['t', 'Tamil'], ['m', 'Malayalam'], ['e', 'Telugu'], ['k', 'Kannada'], ['b', 'Bengali'], ['j', 'Gujarati'], ['u', 'Gurmukhi'], ['a', 'Arabic'], ['h', 'Hebrew'], ['c', 'Cyrillic'], ['g', 'Greek'], ['T', 'Thai'], ['J', 'Japanese'], ['K', 'Korean'], ['C', 'Chinese']];
const ROW = 38;
const List: React.FC<{ value: string; onPick: (f: string) => void }> = ({ value, onPick }) => {
  const [all, setAll] = useState<Google[]>([]), [q, setQ] = useState(''), [kind, setKind] = useState<string>(''), [script, setScript] = useState(''), [top, setTop] = useState(0), [at, setAt] = useState(-1), box = useRef<HTMLDivElement>(null);
  useEffect(() => { void googleFonts().then((m) => setAll([...m.values()])); }, []);
  const rows = useMemo(() => {
    const own = ownFonts(), here = [...own, ...FAMILIES.map((f) => f.name)], k = q.trim().toLowerCase(), hit = (n: string) => !k || n.toLowerCase().includes(k);
    if (kind === 'mine') return own.filter(hit); const g = all.filter((f) => (!kind || f.kind === kind) && (!script || f.scripts.includes(script)) && hit(f.name)).map((f) => f.name), l = kind || script ? g : [...(k ? [] : recentFonts()), ...here.filter(hit), ...g], out = [...new Set(l)];
    return k ? out.sort((a, b) => +b.toLowerCase().startsWith(k) - +a.toLowerCase().startsWith(k)) : out;
  }, [all, q, kind, script]);
  useEffect(() => { setAt(-1); box.current?.scrollTo(0, 0); setTop(0); }, [q, kind, script]);
  const from = Math.max(0, Math.floor(top / ROW) - 3), seen = rows.slice(from, from + 16);
  const go = (i: number) => { const n = Math.max(0, Math.min(rows.length - 1, i)); setAt(n); const b = box.current!; if (n * ROW < b.scrollTop) b.scrollTop = n * ROW; else if ((n + 1) * ROW > b.scrollTop + b.clientHeight) b.scrollTop = (n + 1) * ROW - b.clientHeight; };
  return <div className="fp" onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'ArrowDown') { e.preventDefault(); go(at + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); go(at - 1); } else if (e.key === 'Enter' && (e.target as Element).tagName === 'INPUT' && rows.length) { e.preventDefault(); onPick(rows[Math.max(0, at)]); } }}>
    <label className="fp-find"><IconSearch size={16} /><input autoFocus={matchMedia('(pointer: fine)').matches} type="search" aria-label="Find a font" placeholder={`Search ${all.length || ''} fonts`} value={q} onChange={(e) => setQ(e.target.value)} /></label>
    <div className="fp-kinds" role="radiogroup" aria-label="Kind">{KINDS.map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)}>{l}</button>)}</div>
    <div className="fp-row"><select className="ms-field" aria-label="Script" value={script} onChange={(e) => { setScript(e.target.value); if (kind === 'mine') setKind(''); }}>{SCRIPTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><label className="im-chip fp-add"><IconPlus size={15} />Add yours<input type="file" hidden accept=".ttf,.otf,.woff,.woff2" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void addFont(f).then(onPick).catch(() => toast('That font could not be read', 'bad')); }} /></label></div>
    <div ref={box} className="fp-list" role="listbox" aria-label="Fonts" onScroll={(e) => setTop(e.currentTarget.scrollTop)}><div style={{ height: rows.length * ROW }}>{seen.map((n, i) => <button key={n} type="button" role="option" aria-selected={n === value} className={cx(from + i === at && 'is-at')} style={{ top: (from + i) * ROW, fontFamily: peek(n) }} onClick={() => onPick(n)}><span>{n}</span>{n === value && <IconCheck size={16} />}</button>)}</div>{!rows.length && <p>{kind === 'mine' ? 'Fonts you add from a file show up here.' : all.length ? 'No font has that name.' : 'Loading the list'}</p>}</div>
  </div>;
};
/** Chooses a font from the whole Google Fonts library, the ones that come with the app and the person's own. The name in `value` can also be a family the browser knows by another name. */
export const FontPicker: React.FC<{ value: string; onChange: (font: string) => void; className?: string; name?: string }> = ({ value, onChange, className, name }) => <Pop tip="Font" wide className={cx('fp-button', className)} button={<span style={{ fontFamily: family(value).css }}>{name ?? value}</span>}>{(shut) => <List value={value} onPick={(f) => { shut(); usedFont(f); onChange(f); void fetchFont(f).then((ok) => { if (!ok) toast(`${f} could not be loaded. It needs the internet the first time.`, 'bad', 6000); }); }} />}</Pop>;
