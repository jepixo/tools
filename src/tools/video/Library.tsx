import React from 'react';
import { IconArrowsLeftRight, IconBrush, IconDroplet, IconFlame, IconColorFilter, IconLetterT, IconMicrophone, IconMoodSmile, IconMovie, IconMusic, IconPhotoVideo, IconPlus, IconSparkles, IconX } from '@tabler/icons-react';
import { cx } from '../../ui';
import { openMenu, type Acts } from '../media/Ctx';
import { Fader, NameBox, Wave, brief } from '../media/kit';
import { FILTERS, PEAKS, STICKERS, TRANSITIONS, cssFilter, sameGrade, type Asset, type Clip, type Grade, type TextItem, type TransitionKind } from './model';
import { TextWords } from './TextWords';
import { DRAG_TYPE } from './Timeline';

export type LibraryTab = 'media' | 'audio' | 'text' | 'stickers' | 'effects' | 'transitions' | 'filters';
export const TABS: { id: LibraryTab; name: string; icon: React.ReactNode }[] = [
  { id: 'media', name: 'Media', icon: <IconPhotoVideo size={22} /> }, { id: 'audio', name: 'Audio', icon: <IconMusic size={22} /> }, { id: 'text', name: 'Text', icon: <IconLetterT size={22} /> },
  { id: 'stickers', name: 'Stickers', icon: <IconMoodSmile size={22} /> }, { id: 'effects', name: 'Effects', icon: <IconSparkles size={22} /> }, { id: 'transitions', name: 'Transitions', icon: <IconArrowsLeftRight size={22} /> }, { id: 'filters', name: 'Filters', icon: <IconColorFilter size={22} /> },
];

/** The dashed box that takes files, as on the landing page. */
export const Tray: React.FC<{ label: string; icon: React.ReactNode; onClick: () => void; slim?: boolean }> = ({ label, icon, onClick, slim }) => (
  <button type="button" className={cx('ms-tray', slim && 'is-slim')} onClick={onClick}><svg aria-hidden><rect x="1.5" y="1.5" rx="11" /></svg>{icon}<IconPlus size={18} stroke={2.4} /><span>{label}</span></button>
);

export const Library: React.FC<{
  tab: LibraryTab; assets: Asset[]; used: Set<string>; busy: boolean; recording: boolean; theme: string; /** The clip that a filter goes on. */ clip?: Clip; still?: string; /** The clip whose way in a transition changes. */ cut?: Clip; canCut: boolean;
  onImport: (kind: 'media' | 'audio') => void; /** Starts a drawing over the film. */ onDraw?: () => void; /** Lays a fire over the film. */ onFire?: () => void; /** Lays water over the film. */ onWater?: () => void; /** Starts a timeline of its own. */ onLine?: () => void; onName?: (id: string, name: string) => void; onAdd: (a: Asset) => void; onHide: (a: Asset) => void; onRecord: () => void; onText: (style: Omit<TextItem, 'id' | 'start' | 'duration'>) => void;
  onGrade: (g: Grade) => void; onTransition: (kind: TransitionKind | null) => void; onLength: (s: number) => void; onAllCuts: () => void; /** What a right click on a file offers. */ actsOf: (a: Asset) => Acts; /** Other words, where there is no timeline. */ words?: { media: string; look: string; add: string };
}> = (p) => {
  if (p.tab === 'media' || p.tab === 'audio') {
    const sound = p.tab === 'audio', list = p.assets.filter((a) => !a.hidden && (a.kind === 'audio') === sound);
    return (
      <div className="ms-lib">
        {sound ? <div className="ms-lib-top is-pair">
          <Tray slim label={p.busy ? 'Reading…' : 'Import'} icon={<IconMusic size={20} />} onClick={() => p.onImport('audio')} />
          <button type="button" className={cx('ms-btn', p.recording && 'is-hot')} onClick={p.onRecord}><IconMicrophone size={18} />{p.recording ? 'Stop recording' : 'Record voice'}</button>
        </div> : !list.length && <Tray label={p.busy ? 'Reading…' : 'Import'} icon={<IconMovie size={20} />} onClick={() => p.onImport('media')} />}
        {!list.length && <p className="ms-note">{sound ? 'Add music or sound effects, or record your voice while the video plays.' : p.words?.media ?? 'Bring in videos and pictures. They stay on this device.'}</p>}
        <div className={sound ? 'ms-sounds' : 'ms-grid'}>
          {!sound && list.length > 0 && <button type="button" className="ms-tray is-tile" onClick={() => p.onImport('media')}><svg aria-hidden><rect x="1.5" y="1.5" rx="10" /></svg><IconPlus size={26} stroke={2.2} /><span>{p.busy ? 'Reading…' : 'Import'}</span></button>}
          {!sound && list.length > 0 && p.onDraw && <button type="button" className="ms-tray is-tile" onClick={p.onDraw}><svg aria-hidden><rect x="1.5" y="1.5" rx="10" /></svg><IconBrush size={26} stroke={2.2} /><span>New drawing</span></button>}
          {!sound && p.onFire && <button type="button" className="ms-tray is-tile" onClick={p.onFire}><svg aria-hidden><rect x="1.5" y="1.5" rx="10" /></svg><IconFlame size={26} stroke={2.2} /><span>New fire</span></button>}
          {!sound && p.onWater && <button type="button" className="ms-tray is-tile" onClick={p.onWater}><svg aria-hidden><rect x="1.5" y="1.5" rx="10" /></svg><IconDroplet size={26} stroke={2.2} /><span>New water</span></button>}
          {!sound && p.onLine && <button type="button" className="ms-tray is-tile" onClick={p.onLine}><svg aria-hidden><rect x="1.5" y="1.5" rx="10" /></svg><IconMovie size={26} stroke={2.2} /><span>New timeline</span></button>}
          {list.map((a) => (
            <div key={a.id} className={cx('ms-asset', p.used.has(a.id) && 'is-used', a.line && 'is-line')} onContextMenu={(e) => openMenu(e, p.actsOf(a), a.name)} draggable onDragStart={(e) => { e.dataTransfer.setData(DRAG_TYPE, a.id); e.dataTransfer.effectAllowed = 'copy'; }}>
              <button type="button" className="ms-asset-b" aria-label={`Add ${a.name} to the ${p.words?.add ?? 'timeline'}`} onClick={() => p.onAdd(a)}>
                {a.thumb ? <img src={a.thumb} alt="" draggable={false} /> : a.peaks && <Wave peaks={a.peaks} rate={PEAKS} from={0} to={a.duration} width={180} height={34} theme={p.theme} />}{a.line && <b className="ms-asset-line" aria-hidden><IconMovie size={14} stroke={2.2} /></b>}
                {a.kind !== 'image' && !a.live && <em>{brief(a.duration)}</em>}<i><IconPlus size={17} stroke={2.6} /></i>
              </button>
              {a.line && p.onName ? <NameBox className="ms-asset-name" label={`Name of ${a.name}`} value={a.name} onName={(v) => p.onName!(a.id, v)} /> : <span>{a.name}</span>}<button type="button" className="ms-asset-x" aria-label={`Remove ${a.name} from the library`} onClick={() => p.onHide(a)}><IconX size={14} /></button>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (p.tab === 'text') return <TextWords />;
  if (p.tab === 'stickers') return <div className="ms-lib"><div className="ms-stickers">{STICKERS.map((s) => <button key={s} type="button" aria-label={`Add ${s}`} onClick={() => p.onText({ text: s, sticker: true, font: 'Lexend', color: '#ffffff', box: '', outline: '', align: 'center', motion: 'pop', x: 0, y: 0, rotation: 0, size: 150 })}>{s}</button>)}</div></div>;
  if (p.tab === 'transitions') return (
    <div className="ms-lib">
      {!p.canCut && <p className="ms-note">Put two clips next to each other first. A transition sits on the cut between them.</p>}
      <div className="ms-grid is-three">{([[null, 'None'], ...TRANSITIONS] as [TransitionKind | null, string][]).map(([kind, name]) => <button key={name} type="button" className="ms-card" disabled={!p.canCut} aria-pressed={(p.cut?.enter?.kind ?? null) === kind} onClick={() => p.onTransition(kind)}><i className={`ms-tr is-${kind ?? 'none'}`}><b /><b /></i><span>{name}</span></button>)}</div>
      {p.cut?.enter && <><Fader label="Length" value={p.cut.enter.duration} min={0.1} max={2} step={0.1} digits={1} unit="s" reset={0.5} onChange={p.onLength} /><button type="button" className="ms-btn" onClick={p.onAllCuts}>Use on every cut</button></>}
    </div>
  );
  return (
    <div className="ms-lib">
      {!p.clip && <p className="ms-note">{p.words?.look ?? 'Pick a clip on the timeline, then choose its look.'}</p>}
      <div className="ms-grid is-three">{FILTERS.map((f) => <button key={f.name} type="button" className="ms-card" disabled={!p.clip} aria-pressed={!!p.clip && sameGrade(p.clip.grade, f.grade)} onClick={() => p.onGrade(f.grade)}>{p.still ? <img src={p.still} alt="" style={{ filter: cssFilter(f.grade, 0.3) }} /> : <i className="ms-look" style={{ filter: cssFilter(f.grade, 0.3) }} />}<span>{f.name}</span></button>)}</div>
    </div>
  );
};
