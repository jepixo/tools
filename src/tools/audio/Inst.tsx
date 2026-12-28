import React, { useMemo, useState } from 'react';
import { IconTrash, IconChevronDown, IconChevronLeft, IconChevronRight, IconDeviceFloppy, IconDots, IconPower, IconSearch, IconX } from '@tabler/icons-react';
import { HUE } from '../../app/ToolIcon';
import { cx, toast } from '../../ui';
import { IconButton, uid } from '../media/kit';
import { Pop, type PaneProps } from '../media/panes';
import { paramsOf, type Device } from './devices';
import { GraphBody } from './Graph';
import { Wires } from './Wires';
import { INSTRUMENTS } from './synth/instruments';
import { CATS, FAVOURITE, PRESETS, type Cat, type Preset } from './synth/presets';
import type { Track } from './mixer';
import { useStudio, type Ready } from './studio';
import { keepMine, useMine } from './mine';

/* An instrument in the rack: its sound in the bar on top, and under it the graph it is made of. */

const hueOf = (kind: string) => HUE[INSTRUMENTS[kind]?.hue ?? 'green'];
/** All presets that can be played, one's own first. */
export function usePresets(): (Preset & { mine?: string })[] { const mine = useMine(); return useMemo(() => [...mine.map((m) => ({ ...m.ready, cat: (m.cat ?? 'Lead') as Cat, tags: 'my own', mine: m.id })), ...PRESETS], [mine]); }
export const hits = (p: Preset, find: string) => { const w = find.toLowerCase().split(/\s+/).filter(Boolean), t = `${p.name} ${p.cat} ${p.tags} ${INSTRUMENTS[p.kind]?.name}`.toLowerCase(); return w.every((x) => t.includes(x)); };

/** The list of presets, in kinds, with a search. Pointing at one long enough or pressing its dot lets it be heard. */
export const PresetList: React.FC<{ onPick: (p: Preset) => void; now?: string; kind?: string }> = ({ onPick, now, kind }) => {
  const s = useStudio(), b = s.band!, all = usePresets(), [find, setFind] = useState(''), [cat, setCat] = useState<string>(''), l = all.filter((p) => (!cat || (cat === 'mine' ? p.mine : p.cat === cat)) && (!kind || p.kind === kind) && hits(p, find)), cats = [...(all.some((p) => p.mine) ? [['mine', 'My own'] as const] : []), ...CATS.map((c) => [c, c] as const)];
  return <div className="in-list"><label className="au-find"><IconSearch size={16} /><input value={find} placeholder={`Search ${all.length} sounds`} aria-label="Search sounds" autoFocus={matchMedia('(pointer: fine)').matches} onChange={(e) => setFind(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && l[0]) onPick(l[0]); }} /></label>
    <div className="in-cats">{cats.map(([c, n]) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(cat === c ? '' : c)}>{n}</button>)}</div>
    <div className="nt-list">{l.map((p) => <button key={`${p.mine ?? ''}${p.name}`} type="button" aria-pressed={p.name === now} onPointerEnter={(e) => { if (e.pointerType !== 'mouse') return; const w = setTimeout(() => b.audition(p), 420), stop = () => { clearTimeout(w); b.hush(); }; e.currentTarget.addEventListener('pointerleave', stop, { once: true }); e.currentTarget.addEventListener('click', stop, { once: true }); }} onClick={() => onPick(p)}><i className="au-dot" style={{ '--hue': hueOf(p.kind) } as React.CSSProperties} />{p.name}<kbd>{p.cat}</kbd></button>)}{!l.length && <p className="ms-note">Nothing found</p>}</div></div>;
};

/** An instrument as the first plugin of its track. Its bar has its sound, its nodes and what else can be done with it. */
export const InstCard: React.FC<{ d: Device; k: Track; w: number; h: number; opt: PaneProps['opt']; set: PaneProps['set']; shut?: boolean; onShut?: () => void; /** The plugins after it, where they stand in the same row. */ rest?: React.ReactNode }> = ({ d, k, w, h, opt, set, shut, onShut, rest }) => {
  const s = useStudio(), b = s.band!, all = usePresets(), l = k.inst ?? [], now = d.own?.from, at = all.findIndex((p) => p.name === now), kin = all[at] ? all.filter((p) => p.cat === all[at].cat) : all;
  const pick = (p: Ready) => { if (l.length < 2) b.cast(p, k.id); else b.setInst(k.id, (x) => x.map((y) => (y.id === d.id ? { ...y, kind: p.kind, p: { ...paramsOf(p.kind, p.p) }, own: { ...p.own, from: p.name }, keys: undefined, fns: undefined } : y))); if (!s.playing) b.audition(p); }, step = (by: number) => { const i = kin.findIndex((p) => p.name === now); pick(kin[(i + by + kin.length) % kin.length]); };
  const takeOff = () => b.setInst(k.id, (y) => y.filter((z) => z.id !== d.id));
  const more = (shutIt: () => void) => <><button type="button" onClick={() => { shutIt(); const e = keepMine(d, all[at]?.cat); toast(e ?? 'Kept under My own', e ? 'bad' : 'ok', 5000); }}><IconDeviceFloppy size={17} />Keep this sound</button><div className="au-send" /><h4>Play another one along with it</h4>{Object.entries(INSTRUMENTS).map(([id, x]) => <button key={id} type="button" onClick={() => { shutIt(); const p: Ready = PRESETS.find((y) => y.name === FAVOURITE[id]) ?? { kind: id, name: x.name }, dev = uid(); b.setInst(k.id, (y) => [...y, { id: dev, kind: id, on: true, p: { ...paramsOf(id, p.p) }, own: { ...p.own, from: p.name } }]); set({ dev }); }}><i className="au-dot" style={{ '--hue': hueOf(id) } as React.CSSProperties} />{x.name}</button>)}<div className="au-send" /><button type="button" onClick={() => { shutIt(); takeOff(); }}><IconTrash size={17} />Take it off the track</button></>;
  return <article data-dev={d.id} className={cx('au-dev in-dev', !d.on && 'is-off', shut && 'is-shut')} style={{ '--hue': hueOf(d.kind), width: onShut || rest ? undefined : w } as React.CSSProperties} aria-label={`Instrument: ${now ?? INSTRUMENTS[d.kind].name}`}>
    <header><button type="button" className="au-power" aria-pressed={d.on} aria-label={d.on ? 'Turn off' : 'Turn on'} onClick={() => b.setInst(k.id, (y) => y.map((z) => (z.id === d.id ? { ...z, on: !z.on } : z)))}><IconPower size={15} stroke={2.8} /></button>
      <span className="in-pick"><IconButton tip="The sound before" onClick={() => step(-1)}><IconChevronLeft size={17} /></IconButton><Pop tip="Choose a sound" wide className="in-now" button={<><span>{now ?? INSTRUMENTS[d.kind].name}</span><IconChevronDown size={12} stroke={2.6} /></>}>{() => <PresetList now={now} onPick={pick} />}</Pop><IconButton tip="The next sound" onClick={() => step(1)}><IconChevronRight size={17} /></IconButton></span>
      {rest}<span className="is-end"><Pop tip="More" className="au-more" button={<IconDots size={16} />}>{more}</Pop>
        {(l.length > 1 || !s.compact) && <button type="button" className="au-fold" aria-label="Remove this instrument" onClick={takeOff}><IconX size={15} stroke={2.6} /></button>}{onShut && <button type="button" className="au-fold" aria-label={shut ? 'Open' : 'Fold'} aria-expanded={!shut} onClick={onShut}><IconChevronDown size={16} stroke={2.4} /></button>}</span></header>
    {!shut && (d.kind === 'nodes' ? <GraphBody d={d} home={k.id} inst w={w} h={h} opt={opt} set={set} /> : <div style={{ height: h }} className="wr-host"><Wires key={d.id} d={d} track={k.id} w={w} h={h} opt={opt} set={set} /></div>)}
  </article>;
};
