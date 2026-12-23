import React from 'react';
import { IconFileTypePdf, IconPhoto, IconVector, IconWaveSine } from '@tabler/icons-react';
import { DashBorder, Elevated, FadeIn, Typewriter } from '../ui';
import type { HistoryEntry } from '../types/tool';
import { IconBook2 } from '@tabler/icons-react';
import type { ToolDefinition } from '../types/tool';
import { LanguageSwitcher, useI18n } from '../i18n';
import { CATEGORY } from './icons';
import { S } from './strings';

const TITLE = [
  { text: 'JPXO\nTools.' }, { text: 'JPXO\nTools.', className: 'f-pixel' }, { text: 'JPXO\nTools.', className: 'f-bungee' }, { text: 'JPXO\nTools.', className: 'f-silk' },
];
const ago = (t: number) => {
  const m = Math.round((t - Date.now()) / 60000); const f = new Intl.RelativeTimeFormat(document.documentElement.lang || 'en', { numeric: 'auto', style: 'narrow' });
  return m > -60 ? f.format(m, 'minute') : m > -1440 ? f.format(Math.round(m / 60), 'hour') : f.format(Math.round(m / 1440), 'day');
};

export const Home: React.FC<{ tools: ToolDefinition[]; ask: React.ReactNode; dragging: boolean; history: HistoryEntry[]; onBrowse: () => void; onOpen: (id: string) => void; onClear: () => void }> = ({ tools, ask, dragging, history, onBrowse, onOpen, onClear }) => {
  const { t: tr, locale } = useI18n();
  const tiles = [
    { id: 'pdf-studio', label: S.pdf, icon: <IconFileTypePdf size={34} />, tint: '#f28473', hot: true }, { id: 'image-studio', label: S.image, icon: <IconPhoto size={34} />, tint: 'var(--lavender)' },
    { id: 'vector-studio', label: S.vector, icon: <IconVector size={34} />, tint: 'var(--yellow)' }, { id: 'audio-studio', label: S.audio, icon: <IconWaveSine size={34} />, tint: '#8fcbf8' },
  ];
  return (
    <div className="home">
      <div className="home-left">
        <h1 className="home-title"><Typewriter lines={TITLE} pause={20000} /></h1>
        {ask}
        <button type="button" className={`card drop-card${dragging ? ' is-drop' : ''}`} onClick={onBrowse}>
          <span className="drop-frame grid-bg">
            {dragging && <DashBorder color="var(--green)" />}
            <span className="sheets" aria-hidden><i>PSD</i><i>FIG</i><i>PDF</i></span>
            <strong>{S.dropTitle}</strong><small>{S.dropHint}</small>
          </span>
        </button>
        <div className="tiles">
          {tiles.map((t, i) => (
            <FadeIn key={t.id} dist={8} delay={i * 50} style={{ display: 'grid' }}>
              <Elevated className={`tile${t.hot ? ' hot' : ''}`} depth={5} radius={24} style={{ '--tint': t.tint } as React.CSSProperties} onClick={() => onOpen(t.id)}><span className="tile-well">{t.icon}</span>{t.label}</Elevated>
            </FadeIn>
          ))}
        </div>
      </div>
      <section className="card recent" aria-label={S.recent}>
        <div className="recent-head"><h2 className="pixel">{S.recent.toUpperCase()}</h2>{history.length > 0 && <button type="button" className="link" onClick={onClear}>{S.clear}</button>}</div>
        <div className="well">
          {history.length === 0 && <p className="empty">{S.recentEmpty}</p>}
          {history.map((h, i) => {
            const t = tools.find((x) => x.id === h.toolId); if (!t) return null;
            return <FadeIn key={h.id} from="right" delay={Math.min(i, 8) * 30}><Elevated className="recent-row" radius={16} onClick={() => onOpen(t.id)}>{CATEGORY[t.category].icon}<span>{t.name}</span><small>{ago(h.timestamp)}</small></Elevated></FadeIn>;
          })}
        </div>
        <div className="recent-foot"><LanguageSwitcher /><a className="chip" href={`/docs/${locale === 'en' ? '' : `${locale}/`}`}><IconBook2 size={17} />{tr('shell.nav.docs')}</a></div>
      </section>
    </div>
  );
};
