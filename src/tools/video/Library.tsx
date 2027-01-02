import React, { useMemo, useState } from 'react';
import { IconArrowsLeftRight, IconBrush, IconChevronRight, IconColorFilter, IconColorSwatch, IconDroplet, IconFlame, IconFolder, IconFolderPlus, IconLayoutGrid, IconLetterT, IconList, IconMicrophone, IconMoodSmile, IconMovie, IconMusic, IconPhoto, IconPhotoVideo, IconPlus, IconSearch, IconSparkles, IconX } from '@tabler/icons-react';
import { cx } from '../../ui';
import { openMenu, type Acts } from '../media/Ctx';
import { Fader, IconButton, NameBox, Wave, brief, uid } from '../media/kit';
import { Pop } from '../media/panes';
import { FILTERS, PEAKS, STICKERS, TRANSITIONS, cssFilter, sameGrade, type Asset, type Clip, type Grade, type TextItem, type TransitionKind } from './model';
import { TextWords } from './TextWords';
import { DRAG_TYPE } from './Timeline';

export type LibraryTab = 'media' | 'audio' | 'text' | 'stickers' | 'effects' | 'transitions' | 'filters' | 'looks';
export const TABS: { id: LibraryTab; name: string; icon: React.ReactNode }[] = [
  { id: 'media', name: 'Media', icon: <IconPhotoVideo size={22} /> }, { id: 'audio', name: 'Audio', icon: <IconMusic size={22} /> }, { id: 'text', name: 'Text', icon: <IconLetterT size={22} /> },
  { id: 'stickers', name: 'Stickers', icon: <IconMoodSmile size={22} /> }, { id: 'effects', name: 'Effects', icon: <IconSparkles size={22} /> }, { id: 'transitions', name: 'Transitions', icon: <IconArrowsLeftRight size={22} /> }, { id: 'filters', name: 'Filters', icon: <IconColorFilter size={22} /> }, { id: 'looks', name: 'Looks', icon: <IconColorSwatch size={22} /> },
];

/** The dashed box that takes files, as on the landing page. */
export const Tray: React.FC<{ label: string; icon: React.ReactNode; onClick: () => void; slim?: boolean }> = ({ label, icon, onClick, slim }) => (
  <button type="button" className={cx('ms-tray', slim && 'is-slim')} onClick={onClick}><svg aria-hidden><rect x="1.5" y="1.5" rx="11" /></svg>{icon}<IconPlus size={18} stroke={2.4} /><span>{label}</span></button>
);

import { YourFiles } from '../media/YourFiles';

type Bin = { id: string; name: string; parent: string | null };
type BinView = 'grid' | 'large' | 'list';
type BinFilter = 'all' | 'video' | 'audio' | 'image' | 'timeline';
type BinSort = 'name' | 'type' | 'duration';
const BIN_FILTERS: [BinFilter, string][] = [['all', 'All'], ['video', 'Video'], ['audio', 'Audio'], ['image', 'Image'], ['timeline', 'Timeline']];
const kindOf = (a: Asset): Exclude<BinFilter, 'all'> => (a.line ? 'timeline' : /* Dense meshes are always hidden. */ a.kind as Exclude<Asset['kind'], 'mesh'>);
const BIN_DRAG = 'application/x-jpxo-asset';

/** The media of this project, or the files kept in the app, which every project can draw on. */
const Media: React.FC<LibProps> = (p) => {
  const [mine, setMine] = useState(false);
  return <>
    {p.onFiles && <div className="yf-where" role="tablist" aria-label="Where the media is"><button type="button" role="tab" aria-selected={!mine} onClick={() => setMine(false)}>This project</button><button type="button" role="tab" aria-selected={mine} onClick={() => setMine(true)}>Your files</button></div>}
    {mine && p.onFiles ? <YourFiles kinds={p.kinds ?? ['image', 'video', 'audio']} onUse={p.onFiles} /> : <MediaBin {...p} />}
  </>;
};

type LibProps = {
  tab: LibraryTab; assets: Asset[]; used: Set<string>; busy: boolean; recording: boolean; theme: string; /** The clip that a filter goes on. */ clip?: Clip; still?: string; /** The clip whose way in a transition changes. */ cut?: Clip; canCut: boolean;
  onImport: (kind: 'media' | 'audio') => void; /** Puts files that are at hand already into the project. */ onFiles?: (files: File[]) => void; /** The kinds of them it can take. */ kinds?: string[]; /** Starts a drawing over the film. */ onDraw?: () => void; /** Lays a fire over the film. */ onFire?: () => void; /** Lays water over the film. */ onWater?: () => void; /** Starts a timeline of its own. */ onLine?: () => void; onName?: (id: string, name: string) => void; onAdd: (a: Asset) => void; onHide: (a: Asset) => void; onRecord: () => void; onText: (style: Omit<TextItem, 'id' | 'start' | 'duration'>) => void;
  onGrade: (g: Grade) => void; onTransition: (kind: TransitionKind | null) => void; onLength: (s: number) => void; onAllCuts: () => void; /** What a right click on a file offers. */ actsOf: (a: Asset) => Acts; /** Other words, where there is no timeline. */ words?: { media: string; look: string; add: string };
};

const ConfirmModal: React.FC<{ title: string; body: string; act: string; onCancel: () => void; onConfirm: () => void }> = ({ title, body, act, onCancel, onConfirm }) => (
  <div className="mb-veil" role="dialog" aria-modal="true" aria-label={title} onClick={onCancel} onKeyDown={(e) => { if (e.key === 'Escape') onCancel(); }}>
    <div className="mb-confirm" onClick={(e) => e.stopPropagation()}>
      <h3>{title}</h3>
      <p>{body}</p>
      <footer>
        <button type="button" className="ms-btn" onClick={onCancel}>Cancel</button>
        <button type="button" className="ms-btn is-danger" autoFocus onClick={onConfirm}>{act}</button>
      </footer>
    </div>
  </div>
);

/** DaVinci-style Media Bin with folders (Master root), single '+' add menu, filters, search, sort, and view modes. */
const MediaBin: React.FC<LibProps> = (p) => {
  const [bins, setBins] = useState<Bin[]>([]);
  const [cwd, setCwd] = useState<string | null>(null);
  const [places, setPlaces] = useState<Record<string, string | null>>({});
  const [view, setView] = useState<BinView>('grid');
  const [filter, setFilter] = useState<BinFilter>('all');
  const [sort, setSort] = useState<BinSort>('name');
  const [query, setQuery] = useState('');
  const [dropBin, setDropBin] = useState<string | undefined>(undefined);
  const [pending, setPending] = useState<{ kind: 'asset'; a: Asset } | { kind: 'bin'; b: Bin } | null>(null);

  const visible = useMemo(() => p.assets.filter((a) => !a.hidden), [p.assets]);
  const binOf = (id: string) => {
    const b = places[id] ?? null;
    return b && bins.some((x) => x.id === b) ? b : null;
  };
  const trail = useMemo(() => {
    const out: Bin[] = [];
    let cur = cwd;
    while (cur) {
      const b = bins.find((x) => x.id === cur);
      if (!b) break;
      out.unshift(b);
      cur = b.parent;
    }
    return out;
  }, [cwd, bins]);

  const q = query.trim().toLowerCase();
  const folders = useMemo(() => bins.filter((b) => (q ? b.name.toLowerCase().includes(q) : b.parent === cwd)).sort((a, b) => a.name.localeCompare(b.name)), [bins, cwd, q]);
  const items = useMemo(() => {
    const base = visible.filter((a) => (q || filter !== 'all' ? true : binOf(a.id) === cwd));
    const filtered = base.filter((a) => (filter === 'all' || kindOf(a) === filter) && (!q || a.name.toLowerCase().includes(q)));
    return [...filtered].sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : sort === 'type' ? kindOf(a).localeCompare(kindOf(b)) || a.name.localeCompare(b.name) : b.duration - a.duration));
  }, [visible, filter, q, sort, cwd, places, bins]);

  const addBin = () => setBins((l) => [...l, { id: uid(), name: `Folder ${l.length + 1}`, parent: cwd }]);
  const renameBin = (id: string, name: string) => setBins((l) => l.map((b) => (b.id === id ? { ...b, name } : b)));
  const removeBin = (id: string) => {
    const target = bins.find((b) => b.id === id);
    if (!target) return;
    setBins((l) => l.filter((b) => b.id !== id).map((b) => (b.parent === id ? { ...b, parent: target.parent } : b)));
    setPlaces((m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v === id ? target.parent : v])));
    if (cwd === id) setCwd(target.parent);
  };
  const moveAsset = (assetId: string, toBin: string | null) => setPlaces((m) => ({ ...m, [assetId]: toBin }));

  const menuFor = (a: Asset): Acts => {
    const moveAct: Acts[number] = bins.length
      ? { name: 'Move to folder', icon: <IconFolder size={16} />, more: () => [{ name: 'Master', on: binOf(a.id) === null, run: () => moveAsset(a.id, null) }, ...bins.map((b) => ({ name: b.name, on: binOf(a.id) === b.id, run: () => moveAsset(a.id, b.id) }))] }
      : false;
    const base = p.actsOf(a).map((act) => (act && typeof act === 'object' && act.bad ? { ...act, run: () => setPending({ kind: 'asset', a }) } : act));
    return [...base, ...(moveAct ? [null, moveAct] : [])];
  };

  const onBinDrop = (e: React.DragEvent, target: string | null) => {
    e.preventDefault(); e.stopPropagation(); setDropBin(undefined);
    const id = e.dataTransfer.getData(BIN_DRAG) || e.dataTransfer.getData(DRAG_TYPE);
    if (id && visible.some((a) => a.id === id)) moveAsset(id, target);
  };

  const renderPreview = (a: Asset) => (
    <>
      {a.thumb ? <img src={a.thumb} alt="" draggable={false} />
        : a.peaks ? <Wave peaks={a.peaks} rate={PEAKS} from={0} to={a.duration} width={180} height={42} theme={p.theme} />
          : <span className="mb-ph">{a.line ? <IconMovie size={20} /> : a.kind === 'audio' ? <IconMusic size={20} /> : <IconPhoto size={20} />}</span>}
      {a.line && <b className="ms-asset-line" aria-hidden><IconMovie size={13} stroke={2.2} /></b>}
      {a.kind !== 'image' && !a.live && <em>{brief(a.duration)}</em>}
      <i><IconPlus size={15} stroke={2.6} /></i>
    </>
  );

  const empty = !folders.length && !items.length;

  return (
    <div className="mb">
      <div className="mb-bar">
        <div className="mb-views" role="group" aria-label="View mode">
          <IconButton tip="Grid view" on={view === 'grid'} onClick={() => setView('grid')}><IconLayoutGrid size={15} /></IconButton>
          <IconButton tip="Large icons" on={view === 'large'} onClick={() => setView('large')}><IconPhoto size={15} /></IconButton>
          <IconButton tip="List view" on={view === 'list'} onClick={() => setView('list')}><IconList size={15} /></IconButton>
        </div>

        <label className="mb-search">
          <IconSearch size={13} />
          <input type="text" aria-label="Search media" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />
          {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}><IconX size={12} /></button>}
        </label>

        <Pop tip="Filter & sort" className={cx('ms-ico mb-filter-b', filter !== 'all' && 'is-on')} button={
          <svg width={16} height={16} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
            <path d="M2 4h12M4 8h8M6.2 12h3.6" />
          </svg>
        }>{(shut) => (
          <div className="tl-list mb-pop">
            <span className="mb-pop-h">Filter</span>
            {BIN_FILTERS.map(([k, label]) => (
              <button key={k} type="button" aria-pressed={filter === k} onClick={() => { setFilter(k); shut(); }}>{label}</button>
            ))}
            <span className="mb-pop-h">Sort</span>
            {([['name', 'Name (A–Z)'], ['type', 'Type'], ['duration', 'Duration']] as [BinSort, string][]).map(([k, label]) => (
              <button key={k} type="button" aria-pressed={sort === k} onClick={() => { setSort(k); shut(); }}>{label}</button>
            ))}
          </div>
        )}</Pop>

        <Pop tip="Add to media bin" className="ms-ico mb-add" button={<IconPlus size={17} stroke={2.4} />}>{(shut) => (
          <div className="tl-list">
            <button type="button" onClick={() => { p.onImport('media'); shut(); }}><IconPhotoVideo size={16} /> Import media</button>
            <button type="button" onClick={() => { p.onImport('audio'); shut(); }}><IconMusic size={16} /> Import audio</button>
            <button type="button" onClick={() => { addBin(); shut(); }}><IconFolderPlus size={16} /> New folder</button>
            {p.onDraw && <button type="button" onClick={() => { p.onDraw!(); shut(); }}><IconBrush size={16} /> New drawing</button>}
            {p.onFire && <button type="button" onClick={() => { p.onFire!(); shut(); }}><IconFlame size={16} /> New fire</button>}
            {p.onWater && <button type="button" onClick={() => { p.onWater!(); shut(); }}><IconDroplet size={16} /> New water</button>}
            {p.onLine && <button type="button" onClick={() => { p.onLine!(); shut(); }}><IconMovie size={16} /> New timeline</button>}
          </div>
        )}</Pop>
      </div>

      <div className="mb-meta">
        <nav className="mb-crumb" aria-label="Media bin path">
          <button type="button" className={cx(cwd === null && 'is-now', dropBin === '__root' && 'is-drop')}
            onDragOver={(e) => { e.preventDefault(); setDropBin('__root'); }} onDragLeave={() => setDropBin(undefined)} onDrop={(e) => onBinDrop(e, null)}
            onClick={() => setCwd(null)}>Master</button>
          {trail.map((b) => (
            <React.Fragment key={b.id}>
              <IconChevronRight size={12} aria-hidden />
              <button type="button" className={cx(cwd === b.id && 'is-now', dropBin === b.id && 'is-drop')}
                onDragOver={(e) => { e.preventDefault(); setDropBin(b.id); }} onDragLeave={() => setDropBin(undefined)} onDrop={(e) => onBinDrop(e, b.id)}
                onClick={() => setCwd(b.id)}>{b.name}</button>
            </React.Fragment>
          ))}
        </nav>
      </div>

      <div className="mb-scroll">
        {empty ? (
          q || filter !== 'all' ? (
            <p className="ms-note">No matching items in this folder.</p>
          ) : (
            <>
              <Tray label={p.busy ? 'Reading…' : 'Import media'} icon={<IconMovie size={20} />} onClick={() => p.onImport('media')} />
              <p className="ms-note">{p.words?.media ?? 'Bring in videos, pictures, or audio. They stay on this device.'}</p>
            </>
          )
        ) : (
          <div className="mb-groups">
            {folders.length > 0 && (
              <section className="mb-group">
                <div className="mb-group-h">Folders <span>{folders.length}</span></div>
                <div className={cx('mb-items', `is-${view}`)}>
                  {folders.map((b) => (
                    <div key={b.id} className={cx('mb-folder', dropBin === b.id && 'is-drop')}
                      onDragOver={(e) => { e.preventDefault(); setDropBin(b.id); }} onDragLeave={() => setDropBin(undefined)} onDrop={(e) => onBinDrop(e, b.id)}
                      onContextMenu={(e) => openMenu(e, [{ name: 'Open folder', icon: <IconFolder size={16} />, run: () => setCwd(b.id) }, null, { name: 'Delete folder', bad: true, run: () => setPending({ kind: 'bin', b }) }], b.name)}>
                      <button type="button" className="mb-folder-b" aria-label={`Open ${b.name}`} onClick={() => setCwd(b.id)}>
                        <IconFolder size={view === 'list' ? 18 : view === 'large' ? 38 : 30} />
                      </button>
                      <NameBox className="ms-asset-name" label={`Name of ${b.name}`} value={b.name} onName={(v) => renameBin(b.id, v)} />
                      <button type="button" className="ms-asset-x" aria-label={`Delete ${b.name}`} onClick={() => setPending({ kind: 'bin', b })}><IconX size={13} /></button>
                    </div>
                  ))}
                </div>
              </section>
            )}
            {items.length > 0 && (
              <section className="mb-group">
                {folders.length > 0 && <div className="mb-group-h">Media <span>{items.length}</span></div>}
                <div className={cx('mb-items', `is-${view}`)}>
                  {items.map((a) => (
                    <div key={a.id} className={cx('ms-asset', a.kind === 'audio' && 'is-audio', p.used.has(a.id) && 'is-used', a.line && 'is-line')}
                      onContextMenu={(e) => openMenu(e, menuFor(a), a.name)}
                      draggable onDragStart={(e) => { e.dataTransfer.setData(DRAG_TYPE, a.id); e.dataTransfer.setData(BIN_DRAG, a.id); e.dataTransfer.effectAllowed = 'copy'; }}>
                      <button type="button" className="ms-asset-b" aria-label={`Add ${a.name} to the ${p.words?.add ?? 'timeline'}`} onClick={() => p.onAdd(a)}>
                        {renderPreview(a)}
                      </button>
                      {view === 'list' ? (
                        <div className="mb-row-meta">
                          {a.line && p.onName ? <NameBox className="ms-asset-name" label={`Name of ${a.name}`} value={a.name} onName={(v) => p.onName!(a.id, v)} /> : <span className="mb-row-name">{a.name}</span>}
                          <small>{kindOf(a)}{a.kind !== 'image' && !a.live ? ` · ${brief(a.duration)}` : ''}</small>
                        </div>
                      ) : (
                        a.line && p.onName ? <NameBox className="ms-asset-name" label={`Name of ${a.name}`} value={a.name} onName={(v) => p.onName!(a.id, v)} /> : <span>{a.name}</span>
                      )}
                      <button type="button" className="ms-asset-x" aria-label={`Remove ${a.name} from the library`} onClick={() => setPending({ kind: 'asset', a })}><IconX size={14} /></button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
      {pending && (pending.kind === 'asset' ? (
        <ConfirmModal
          title={pending.a.line ? `Delete "${pending.a.name}"?` : `Remove "${pending.a.name}"?`}
          body={p.used.has(pending.a.id)
            ? 'This item is used in your project. Removing it will take it out of the media bin. Are you sure?'
            : 'This will remove it from your project. Are you sure?'}
          act={pending.a.line ? 'Delete' : 'Remove'}
          onCancel={() => setPending(null)}
          onConfirm={() => { p.onHide(pending.a); setPending(null); }}
        />
      ) : (
        <ConfirmModal
          title={`Delete folder "${pending.b.name}"?`}
          body="Items inside this folder will be moved up to the parent folder. Are you sure?"
          act="Delete folder"
          onCancel={() => setPending(null)}
          onConfirm={() => { removeBin(pending.b.id); setPending(null); }}
        />
      ))}
    </div>
  );
};

const AudioTab: React.FC<LibProps> = (p) => {
  const [pending, setPending] = useState<Asset | null>(null);
  const list = p.assets.filter((a) => !a.hidden && a.kind === 'audio');
  return (
    <div className="ms-lib">
      <div className="ms-lib-top is-pair">
        <Tray slim label={p.busy ? 'Reading…' : 'Import'} icon={<IconMusic size={20} />} onClick={() => p.onImport('audio')} />
        <button type="button" className={cx('ms-btn', p.recording && 'is-hot')} onClick={p.onRecord}><IconMicrophone size={18} />{p.recording ? 'Stop recording' : 'Record voice'}</button>
      </div>
      {!list.length && <p className="ms-note">Add music or sound effects, or record your voice while the video plays.</p>}
      <div className="ms-sounds">
        {list.map((a) => (
          <div key={a.id} className={cx('ms-asset', p.used.has(a.id) && 'is-used')} onContextMenu={(e) => openMenu(e, p.actsOf(a).map((act) => (act && typeof act === 'object' && act.bad ? { ...act, run: () => setPending(a) } : act)), a.name)} draggable onDragStart={(e) => { e.dataTransfer.setData(DRAG_TYPE, a.id); e.dataTransfer.effectAllowed = 'copy'; }}>
            <button type="button" className="ms-asset-b" aria-label={`Add ${a.name} to the ${p.words?.add ?? 'timeline'}`} onClick={() => p.onAdd(a)}>
              {a.peaks && <Wave peaks={a.peaks} rate={PEAKS} from={0} to={a.duration} width={180} height={34} theme={p.theme} />}
              <em>{brief(a.duration)}</em><i><IconPlus size={17} stroke={2.6} /></i>
            </button>
            <span>{a.name}</span><button type="button" className="ms-asset-x" aria-label={`Remove ${a.name} from the library`} onClick={() => setPending(a)}><IconX size={14} /></button>
          </div>
        ))}
      </div>
      {pending && (
        <ConfirmModal
          title={`Remove "${pending.name}"?`}
          body={p.used.has(pending.id)
            ? 'This item is used in your project. Removing it will take it out of the project. Are you sure?'
            : 'This will remove it from your project. Are you sure?'}
          act="Remove"
          onCancel={() => setPending(null)}
          onConfirm={() => { p.onHide(pending); setPending(null); }}
        />
      )}
    </div>
  );
};

export const Library: React.FC<LibProps> = (p) => {
  if (p.tab === 'media') return <Media {...p} />;
  if (p.tab === 'audio') return <AudioTab {...p} />;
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
