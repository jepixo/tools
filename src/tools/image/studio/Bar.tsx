import React from 'react';
import { IconDots, IconDownload, IconFilePlus, IconFileImport, IconFolderOpen, IconMoon, IconPresentation, IconSun } from '@tabler/icons-react';
import { present } from '../../../studio/present';
import type { useTheme } from '../../../app/theme';
import { LOCALES, LOCALE_NAMES, useI18n } from '../../../i18n';
import { HomeMenu } from '../../media/HomeMenu';
import { Select } from '../../media/Select';
import { Pop } from '../../media/panes';

type Theme = ReturnType<typeof useTheme>[0];
/** The slim bar of the Image Studio: every tool on the left, saving and one menu on the right. All else is in the menu, and undo is with the tools. */
export const Bar: React.FC<{ name: string; onName: (v: string) => void; theme: Theme; onTheme: (t: Theme) => void; fresh: () => void; open: () => void; keep: () => void; /** The button of the projects. */ desk: React.ReactNode; projects: () => void; present?: () => void; exporting: boolean; onExport: () => void; /** Told of the free room in the middle, for the tools of a phone on its side. */ mid?: (el: HTMLElement | null) => void; children?: React.ReactNode }> = ({ name, onName, theme, onTheme, fresh, open, keep, desk, projects, present: onPresent, exporting, onExport, mid, children }) => {
  const { locale, setLocale, t } = useI18n(), dark = theme === 'dark';
  return <header className="ms-top im-top">
    <HomeMenu />{desk}
    <div className="im-topmid" ref={mid}>{children}</div>
    {onPresent && <button type="button" className="ms-btn im-present" aria-label="Present" data-tip="Present (F5)" onClick={onPresent}><IconPresentation size={18} /><span>Present</span></button>}
    <button type="button" className="ms-btn is-main im-out" aria-label="Export" aria-expanded={exporting} onClick={onExport}><IconDownload size={18} /><span>Export</span></button>
    <Pop tip="File and settings" className="ms-ico im-menu" button={<IconDots size={21} />}>{(shut) => { const go = (f: () => void) => () => { shut(); f(); }; return <div className="im-filemenu">
      <label className="im-lab">Name<input className="ms-field" value={name} placeholder="Untitled" spellCheck={false} onChange={(e) => onName(e.target.value)} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') shut(); }} /></label>
      <button type="button" onClick={go(fresh)}><IconFilePlus size={18} />New</button>
      <button type="button" onClick={go(projects)}><IconFolderOpen size={18} />Projects<kbd>Ctrl O</kbd></button>
      <button type="button" onClick={go(open)}><IconFileImport size={18} />Open a file</button>
      <button type="button" onClick={go(keep)}><IconDownload size={18} />Save the project as a file</button>
      <button type="button" onClick={go(() => present())}><IconPresentation size={18} />Present<kbd>F5</kbd></button><button type="button" onClick={go(() => present(true))}><IconPresentation size={18} />Present from this page<kbd>Shift F5</kbd></button>
      <button type="button" onClick={() => onTheme(dark ? 'light' : 'dark')}>{dark ? <IconSun size={18} /> : <IconMoon size={18} />}{dark ? 'Light colours' : 'Dark colours'}</button>
      <label className="im-lab">{t('shell.language')}<Select className="ms-field" label={t('shell.language')} value={locale} onChange={setLocale} items={LOCALES.map((l) => [l, LOCALE_NAMES[l]] as const)} /></label>
    </div>; }}</Pop>
  </header>;
};
