import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { IconHome } from '@tabler/icons-react';
import { ToolIcon } from '../../app/ToolIcon';
import { loadHistory, record, saveHistory } from '../../app/history';
import { useI18n } from '../../i18n';
import { TOOLS, findToolByIdOrSlug } from '../../registry/tools';
import type { ToolDefinition } from '../../types/tool';
import { cx } from '../../ui';
import { Pop } from './panes';

const STUDIOS = ['image-studio', 'video-studio', 'live-studio', '3d-studio', 'sculpt-studio', 'audio-studio', 'pdf-studio', 'document-studio', 'sheet-studio', 'slides-studio', 'vector-studio'];
/** The XO logo at the top left of every studio. Opens a list of where to go: home, all tools, what you used last and the other studios. */
export const HomeMenu: React.FC<{ className?: string }> = ({ className }) => {
  const nav = useNavigate(), here = findToolByIdOrSlug(useLocation().pathname.slice(1))?.id, { t, toolName } = useI18n();
  return <Pop tip="Go to" className={cx('ms-home', className)} button={<i className="xo-logo" />}>{(shut) => {
    const go = (path: string) => { shut(); nav(path); }, open = (x: ToolDefinition) => { if (x.id === here) return shut(); saveHistory(record(loadHistory(), x, '')); go(`/${x.slug}`); };
    const row = (x: ToolDefinition) => <button key={x.id} type="button" aria-current={x.id === here ? 'page' : undefined} onClick={() => open(x)}><ToolIcon id={x.id} /><span>{toolName(x).replace(/ \(.*\)$/, '')}</span></button>;
    const last = loadHistory().flatMap((h) => { const x = h.toolId === here ? undefined : TOOLS.find((y) => y.id === h.toolId); return x ? [x] : []; }).slice(0, 5), studios = STUDIOS.flatMap((id) => TOOLS.find((x) => x.id === id) ?? []);
    return <nav className="xo-menu" aria-label="Go to">
      <button type="button" onClick={() => go('/')}><IconHome size={20} /><span>{t('shell.navHome')}</span></button>
      <button type="button" onClick={() => go('/tools')}><ToolIcon id="ui-toolkit" /><span>{t('shell.navTools')}</span></button>
      {last.length > 0 && <><h4>{t('shell.recents')}</h4>{last.map(row)}</>}
      <h4>Studios</h4>{studios.map(row)}
    </nav>;
  }}</Pop>;
};
