import React from 'react';
import { IconPiano, IconPlus, IconWaveSquare } from '@tabler/icons-react';
import { INSTRUMENTS } from './synth/instruments';
import { cx } from '../../ui';
import { Pop } from '../media/panes';
import { PresetList } from './Inst';
import { forNotes, unplayed, type Track } from './mixer';
import { useStudio } from './studio';

/** What a track is played with, in words. */
export const playedWith = (k: Track) => (k.inst?.length ? k.inst.map((d) => d.own?.from ?? INSTRUMENTS[d.kind]?.name).join(', ') : undefined);
/** Stands in a panel that shows a track while none is picked: every track with its instrument, to be picked here. */
export const PickTrack: React.FC<{ say: string; only?: 'notes' }> = ({ say, only }) => {
  const s = useStudio(), l = s.project.tracks.filter((k) => !k.bus && (only !== 'notes' || forNotes(k)));
  return <div className="pk"><p>{say}</p>{l.map((k) => <button key={k.id} type="button" onClick={() => s.pick(k.id, '')}><i className="au-dot" style={{ '--hue': k.hue } as React.CSSProperties} /><b>{k.name}</b><small>{forNotes(k) ? <IconPiano size={14} /> : <IconWaveSquare size={14} />}{playedWith(k) ?? (forNotes(k) ? 'No instrument' : 'Recordings')}</small></button>)}</div>;
};
/** Gives a track without an instrument one. */
export const PickSound: React.FC<{ k: Track; className?: string; children?: React.ReactNode }> = ({ k, className, children }) => { const s = useStudio(), b = s.band!; return <Pop tip={`Pick a sound for ${k.name}`} wide className={className ?? 'ms-btn is-main'} button={children ?? 'Pick a sound'}>{(shut) => <PresetList onPick={(p) => { shut(); b.hush(); b.cast(p, k.id); if (!s.playing) b.audition(p); }} />}</Pop>; };
/** The name of a track's instrument. Pressing it opens the instrument, wherever the track is shown. A track that waits for one offers to add it, and one with recordings has none. */
export const InstTag: React.FC<{ k: Track; keep?: string; className?: string }> = ({ k, keep = '', className }) => {
  const s = useStudio(); if (unplayed(k)) return <PickSound k={k} className={cx('tk-inst is-new', k.inst && 'is-missing', className)}><IconPlus size={13} /><span>{k.inst ? 'Pick a sound' : 'Instrument'}</span></PickSound>;
  if (!k.inst?.length || k.bus) return <i className="tk-none" aria-hidden />;
  return <button type="button" className={cx('tk-inst', className)} data-tip="Open its instrument" aria-label={`Open the instrument of ${k.name}: ${playedWith(k)}`} onClick={(e) => { e.stopPropagation(); s.pick(k.id, keep); s.band!.show('rack', { aim: 'track', dev: k.inst![0].id, node: undefined }); }}><IconPiano size={13} /><span>{playedWith(k)}</span></button>;
};
