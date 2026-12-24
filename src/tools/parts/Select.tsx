import React, { useEffect, useId, useRef, useState } from 'react';
import { useI18n } from '../../i18n';
import './select.css';

type Value = string | number;
export interface Choice<T extends Value = Value> { value: T; label: string; note?: string }
interface Look { label?: string; style?: React.CSSProperties }
/** Longer lists can be searched by typing in the field. */
const SEARCH_FROM = 6;

const find = (all: Choice[], q: string) => {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return all;
  const starts = (c: Choice) => (c.label.toLowerCase().startsWith(words[0]) ? 0 : 1);
  return all.filter((c) => { const text = `${c.label} ${c.note ?? ''} ${c.value}`.toLowerCase(); return words.every((w) => text.includes(w)); }).sort((a, b) => starts(a) - starts(b));
};

/** The field and its list are one box: opening it makes the field itself grow downwards. */
const Box: React.FC<Look & { choices: Choice[]; on: Value[]; many?: boolean; onPick: (v: Value) => void }> = ({ choices, on, many, onPick, label, style }) => {
  const { t } = useI18n(), id = useId();
  const box = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null), switching = useRef(false);
  const [open, setOpen] = useState(false), [typing, setTyping] = useState(false), [query, setQuery] = useState(''), [at, setAt] = useState(0);
  const search = choices.length >= SEARCH_FROM, shown = open ? find(choices, query) : choices;
  const now = choices.filter((c) => on.includes(c.value)).map((c) => c.label).join(', ');

  const show = (q = '') => { const view = box.current!.closest('.tool-scroll'); if (view) box.current!.style.setProperty('--room', `${Math.max(150, view.clientHeight - field.current!.offsetHeight - 60)}px`); setQuery(q); setAt(q ? 0 : Math.max(0, choices.findIndex((c) => on.includes(c.value)))); setTyping(!!q || !matchMedia('(pointer: coarse)').matches); setOpen(true); };
  const close = () => { setOpen(false); setQuery(''); setTyping(false); };
  const pick = (c?: Choice) => { if (!c) return; onPick(c.value); if (!many) close(); else setAt(Math.max(0, shown.indexOf(c))); };
  // On a touch screen the list opens first; another tap on the field brings up the keyboard.
  const tap = () => { if (!open) return show(); if (!search) return close(); if (!typing) { switching.current = true; field.current!.blur(); field.current!.readOnly = false; field.current!.focus(); switching.current = false; setTyping(true); } };
  const key = (e: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!open) {
      if (step || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); }
      else if (search && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); show(e.key); }
      return;
    }
    if (step) { e.preventDefault(); if (shown.length) setAt((at + step + shown.length) % shown.length); }
    else if (e.key === 'Enter' || (e.key === ' ' && !query)) { e.preventDefault(); pick(shown[at]); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
  };
  useEffect(() => { if (open) box.current!.querySelector(`[data-at="${at}"]`)?.scrollIntoView({ block: 'nearest' }); }, [at, open]);
  // Once grown, all of it should be in view.
  const reveal = () => box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  useEffect(() => { if (!open) return; const timer = setTimeout(reveal, 300); return () => clearTimeout(timer); }, [open]);

  return (
    <div className="pick" data-open={open ? '' : undefined} style={style} onBlur={(e) => { if (!switching.current && !e.currentTarget.contains(e.relatedTarget)) close(); }}>
      <div ref={box} className="pick-box">
        <div className="pick-field">
          <input ref={field} role="combobox" aria-label={label} aria-expanded={open} aria-controls={id} aria-autocomplete={search ? 'list' : 'none'} aria-activedescendant={open && shown[at] ? `${id}-${at}` : undefined} autoComplete="off" spellCheck={false}
            readOnly={!open || !search || !typing} value={open && search ? query : now} placeholder={open ? t('common.typeToSearch') : undefined} onChange={(e) => { setQuery(e.target.value); setAt(0); }} onClick={tap} onKeyDown={key} />
          <i aria-hidden onMouseDown={(e) => e.preventDefault()} onClick={(e) => { e.preventDefault(); if (open) close(); else { field.current!.focus(); show(); } }} />
        </div>
        <div className="pick-fold" onTransitionEnd={(e) => { if (open && e.target === e.currentTarget) reveal(); }}><div>
          <div id={id} className="pick-list" role="listbox" aria-label={label} aria-multiselectable={many || undefined} onMouseDown={(e) => e.preventDefault()}>
            {shown.map((c, i) => (
              <div key={c.value} id={`${id}-${i}`} data-at={i} role="option" aria-selected={on.includes(c.value)} className={`pick-row${i === at ? ' is-at' : ''}`} onPointerMove={() => { if (at !== i) setAt(i); }} onClick={(e) => { e.preventDefault(); pick(c); }}>
                {many && <span className="pick-tick" aria-hidden><svg viewBox="0 0 16 16"><path d="M3.5 8.5 6.7 11.6 12.6 4.8" /></svg></span>}
                <span><b>{c.label}</b>{c.note && <small>{c.note}</small>}</span>
              </div>
            ))}
            {!shown.length && <p>{t('common.noMatch')}</p>}
          </div>
        </div></div>
      </div>
    </div>
  );
};

const textOf = (n: React.ReactNode): string => React.Children.toArray(n).join('');
/** A pick list. Takes plain `<option>`s and hands back the picked one's value as it was given. */
export const Select: React.FC<Look & { value: Value; onChange: (v: any) => void; children: React.ReactNode }> = ({ value, onChange, children, ...look }) => {
  const choices = React.Children.toArray(children).filter((c) => React.isValidElement<{ value?: Value; children?: React.ReactNode }>(c)).map(({ props }) => ({ value: props.value ?? textOf(props.children), label: textOf(props.children) }));
  return <Box {...look} choices={choices} on={[value]} onPick={onChange} />;
};
/** A pick list for one or more. The last one stays ticked. */
export function MultiSelect<T extends Value>({ value, onChange, choices, ...look }: Look & { value: T[]; onChange: (v: T[]) => void; choices: Choice<T>[] }) {
  const flip = (v: Value) => { const next = value.includes(v as T) ? value.filter((x) => x !== v) : [...value, v as T]; if (next.length) onChange(next); };
  return <Box {...look} many choices={choices} on={value} onPick={flip} />;
}
