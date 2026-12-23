import React, { useState } from 'react';
import { IconLayoutGrid, IconList } from '@tabler/icons-react';
import { Elevated, FadeIn, RollingNumber, Segmented } from '../ui';
import type { ToolCategory, ToolDefinition } from '../types/tool';
import { CATEGORY } from './icons';
import { LanguageSwitcher, useI18n } from '../i18n';
import { S } from './strings';

const inCat = (t: ToolDefinition, c: ToolCategory) => t.category === c || !!t.categories?.includes(c);
/** The Layout tab: pixel title on a drafting grid, one framed card holding a grey well. */
export const ToolsView: React.FC<{ tools: ToolDefinition[]; message?: string; ask: React.ReactNode; onOpen: (t: ToolDefinition) => void }> = ({ tools, message, ask, onOpen }) => {
  const { t: tr } = useI18n(); const catName = (c: ToolCategory) => tr(`shell.category.${c}`);
  const [cat, setCat] = useState<ToolCategory | 'all'>('all');
  const [view, setView] = useState<'grid' | 'list'>(() => (localStorage.getItem('tools-view') === 'list' ? 'list' : 'grid'));
  const cats = (Object.keys(CATEGORY) as ToolCategory[]).map((c) => ({ c, n: tools.filter((t) => inCat(t, c)).length })).filter((x) => x.n);
  const active = cat !== 'all' && cats.some((x) => x.c === cat) ? cat : 'all';
  const shown = active === 'all' ? tools : tools.filter((t) => inCat(t, active));
  return (
    <div className="table-top grid-bg">
      <div className="tools-head"><h1 className="pixel">{S.tools.toUpperCase()}</h1><LanguageSwitcher /><span className="pixel"><RollingNumber value={String(shown.length).padStart(3, '0')} /></span></div>
      <div className="card tools-card">
        <div className="tools-bar"><div style={{ flex: '1 1 280px' }}>{ask}</div>
          <Segmented label={S.view} value={view} onChange={(v) => { setView(v); localStorage.setItem('tools-view', v); }} items={[{ value: 'grid', label: <IconLayoutGrid size={17} />, tip: S.grid }, { value: 'list', label: <IconList size={17} />, tip: S.list }]} />
        </div>
        {message && <p style={{ marginBottom: 12, fontWeight: 500 }}>{message}</p>}
        <div className="cats">
          <button type="button" className="chip" aria-pressed={active === 'all'} onClick={() => setCat('all')}>{S.all}<span>{tools.length}</span></button>
          {cats.map(({ c, n }) => <button key={c} type="button" className="chip" aria-pressed={active === c} onClick={() => setCat(c)}>{catName(c)}<span>{n}</span></button>)}
        </div>
        <div className="tools-well">
          {shown.length === 0 && <p className="empty">{S.none}</p>}
          <div className={`tools-grid ${view}`}>
            {shown.map((t, i) => (
              <FadeIn key={t.id} delay={Math.min(i, 16) * 14} style={{ display: 'grid', minWidth: 0 }}>
                <Elevated className="tool" depth={4} radius={18} style={{ '--tint': CATEGORY[t.category].tint } as React.CSSProperties} onClick={() => onOpen(t)}>
                  <span className="tool-top"><span className="tool-ico">{CATEGORY[t.category].icon}</span><span className="tool-cat">{catName(t.category)}</span></span><b>{t.name}</b><p>{t.description}</p>
                </Elevated>
              </FadeIn>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
