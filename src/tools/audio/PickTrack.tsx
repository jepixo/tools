import React from 'react';
import { IconPiano, IconWaveSquare } from '@tabler/icons-react';
import { INSTRUMENTS } from './synth/instruments';
import { cx } from '../../ui';
import type { Track } from './mixer';
import { useStudio } from './studio';

/** What a track is played with, in words. */
export const playedWith = (k: Track) => (k.inst?.length ? k.inst.map((d) => d.own?.from ?? INSTRUMENTS[d.kind]?.name).join(', ') : undefined);
/** Stands in a panel that shows a track while none is picked: every track with its instrument, to be picked here. */
export const PickTrack: React.FC<{ say: string; only?: 'notes' }> = ({ say, only }) => {
  const s = useStudio(), l = s.project.tracks.filter((k) => !k.bus && (only !== 'notes' || k.inst));
  return <div className="pk"><p>{say}</p>{l.map((k) => <button key={k.id} type="button" onClick={() => s.pick(k.id, '')}><i className="au-dot" style={{ '--hue': k.hue } as React.CSSProperties} /><b>{k.name}</b><small>{k.inst?.length ? <IconPiano size={14} /> : <IconWaveSquare size={14} />}{playedWith(k) ?? 'Sound'}</small></button>)}</div>;
};
/** The name of a track's instrument. Pressing it opens the instrument, wherever the track is shown. */
export const InstTag: React.FC<{ k: Track; keep?: string; className?: string }> = ({ k, keep = '', className }) => {
  const s = useStudio(), has = !!k.inst?.length; return <button type="button" className={cx('tk-inst', className)} disabled={!has} data-tip={has ? 'Open its instrument' : undefined} aria-label={has ? `Open the instrument of ${k.name}: ${playedWith(k)}` : undefined} onClick={(e) => { e.stopPropagation(); s.pick(k.id, keep); s.band!.show('rack', { aim: 'track', dev: k.inst![0].id, node: undefined }); }}>{has ? <IconPiano size={13} /> : <IconWaveSquare size={13} />}<span>{playedWith(k) ?? 'Sound'}</span></button>;
};
