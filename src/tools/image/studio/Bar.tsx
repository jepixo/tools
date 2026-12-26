import React from 'react';
import { useNavigate } from 'react-router-dom';
import { IconDots, IconDownload, IconFilePlus, IconFolderOpen, IconHistory, IconMoon, IconSun } from '@tabler/icons-react';
import { ToolIcon } from '../../../app/ToolIcon';
import type { useTheme } from '../../../app/theme';
import { LOCALES, LOCALE_NAMES, useI18n } from '../../../i18n';
import { Pop } from '../../media/panes';

type Theme = ReturnType<typeof useTheme>[0];
/** The slim bar of the Image Studio: every tool on the left, saving and one menu on the right. All else is in the menu, and undo is with the tools. */
export const Bar: React.FC<{ name: string; onName: (v: string) => void; theme: Theme; onTheme: (t: Theme) => void; fresh: () => void; open: () => void; keep: () => void; before?: () => void; exporting: boolean; onExport: () => void; children?: React.ReactNode }> = ({ name, onName, theme, onTheme, fresh, open, keep, before, exporting, onExport, children }) => {
  const nav = useNavigate(), { locale, setLocale, t } = useI18n(), dark = theme === 'dark';
  return <header className="ms-top im-top">
    <button type="button" className="ms-home" aria-label="All tools" data-tip="All tools" onClick={() => nav('/tools')}><ToolIcon id="ui-toolkit" /></button>
    <div className="im-topmid">{children}</div>
    <button type="button" className="ms-btn is-main im-out" aria-label="Export" aria-expanded={exporting} onClick={onExport}><IconDownload size={18} /><span>Export</span></button>
    <Pop tip="File and settings" className="ms-ico im-menu" button={<IconDots size={21} />}>{(shut) => { const go = (f: () => void) => () => { shut(); f(); }; return <div className="im-filemenu">
      <label className="im-lab">Name<input className="ms-field" value={name} placeholder="Untitled" spellCheck={false} onChange={(e) => onName(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') shut(); }} /></label>
      <button type="button" onClick={go(fresh)}><IconFilePlus size={18} />New</button>
      <button type="button" onClick={go(open)}><IconFolderOpen size={18} />Open<kbd>Ctrl O</kbd></button>
      <button type="button" onClick={go(keep)}><IconDownload size={18} />Save the project<kbd>Ctrl S</kbd></button>
      {before && <button type="button" onClick={go(before)}><IconHistory size={18} />Back to what was open before</button>}
      <button type="button" onClick={() => onTheme(dark ? 'light' : 'dark')}>{dark ? <IconSun size={18} /> : <IconMoon size={18} />}{dark ? 'Light colours' : 'Dark colours'}</button>
      <label className="im-lab">{t('shell.language')}<select className="ms-field" value={locale} onChange={(e) => setLocale(e.target.value as typeof locale)}>{LOCALES.map((l) => <option key={l} value={l}>{LOCALE_NAMES[l]}</option>)}</select></label>
    </div>; }}</Pop>
  </header>;
};
