import React, { useRef } from 'react';
import { IconChevronUp } from '@tabler/icons-react';
import { LOCALES, LOCALE_NAMES, useI18n } from '../i18n';
import { S } from './strings';

/** The language, as one button whose list opens above it. */
export const LangMenu: React.FC = () => {
  const { locale, setLocale } = useI18n();
  const button = useRef<HTMLButtonElement>(null), list = useRef<HTMLDivElement>(null);
  const place = () => {
    const b = button.current!.getBoundingClientRect(), el = list.current!;
    el.style.left = `${Math.max(8, Math.min(innerWidth - el.offsetWidth - 8, b.left))}px`; el.style.bottom = `${innerHeight - b.top + 8}px`; el.style.maxHeight = `${b.top - 16}px`;
  };
  return <>
    <button ref={button} type="button" className="lang-button" popoverTarget="lang-menu" aria-label={`${S.language}: ${LOCALE_NAMES[locale]}`}>{LOCALE_NAMES[locale]}<IconChevronUp size={16} /></button>
    <div ref={list} id="lang-menu" className="lang-menu" popover="auto" role="group" aria-label={S.language} onToggle={(e) => { if (e.newState === 'open') place(); }}>
      {LOCALES.map((l) => <button key={l} type="button" lang={l} aria-pressed={l === locale} onClick={() => { list.current!.hidePopover(); setLocale(l); }}>{LOCALE_NAMES[l]}</button>)}
    </div>
  </>;
};
