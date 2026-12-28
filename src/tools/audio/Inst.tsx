import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { IconChevronDown, IconChevronLeft, IconChevronRight, IconDeviceFloppy, IconPlus, IconPower, IconSchema, IconSearch, IconX } from '@tabler/icons-react';
import { HUE } from '../../app/ToolIcon';
import { cx, toast } from '../../ui';
import { IconButton, uid } from '../media/kit';
import { DialActs } from '../media/dial';
import { Pop, type PaneProps } from '../media/panes';
import { Select } from '../media/Select';
import { Moves } from './Automation';
import { KINDS, paramsOf, type Device, type Param } from './devices';
import { Knob } from './Rack';
import { BarsFace, EnvFace, FilterFace, LfoFace, ModsFace, OpsFace, PadsFace, StepsFace, WaveFace, ZonesFace, type FaceProps } from './faces';
import { INSTRUMENTS, type Own, type Section } from './synth/instruments';
import { TABLES } from './synth/tables';
import { CATS, FAVOURITE, PRESETS, type Cat, type Preset } from './synth/presets';
import { cargo, carry, receive, useStudio, type Ready, type Studio } from './studio';
import { keepMine, useMine } from './mine';

/* The panel of an instrument: its presets, its four or eight knobs on the front, and every part of it as a card. */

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

/** Which instrument of a track is looked at. A track can hold several, and they all play the same notes. */
const lookedAt = (s: Studio, opt: PaneProps['opt']) => { const k = s.track?.inst && !s.track.bus ? s.track : undefined, l = k?.inst ?? []; return { k, l, d: l.find((x) => x.id === opt.dev) ?? l[0] }; };
export const InstHead: React.FC<PaneProps> = ({ opt, set, w }) => {
  const s = useStudio(), b = s.band, { k, l, d } = lookedAt(s, opt), all = usePresets(); if (!b) return null;
  const pick = (p: Ready) => { if (!k || !d) { b.cast(p); return; } if (l.length < 2) b.cast(p, k.id); else b.setInst(k.id, (x) => x.map((y) => (y.id === d.id ? { ...y, kind: p.kind, p: { ...paramsOf(p.kind, p.p) }, own: { ...p.own, from: p.name }, keys: undefined, fns: undefined } : y))); };
  const now = d?.own?.from, at = all.findIndex((p) => p.name === now), kin = all[at] ? all.filter((p) => p.cat === all[at].cat) : all, step = (by: number) => { const i = kin.findIndex((p) => p.name === now); pick(kin[(i + by + kin.length) % kin.length]); };
  return <><IconButton tip="The one before" disabled={!d} onClick={() => step(-1)}><IconChevronLeft size={17} /></IconButton>
    <Pop tip="Choose a sound" wide className="in-now" button={<><span>{now ?? (d ? INSTRUMENTS[d.kind].name : 'Choose a sound')}</span><IconChevronDown size={12} stroke={2.6} /></>}>{() => <PresetList now={now} onPick={pick} />}</Pop>
    <IconButton tip="The next one" disabled={!d} onClick={() => step(1)}><IconChevronRight size={17} /></IconButton>
    {l.length > 1 && w > 420 && <span className="in-layers">{l.map((x, i) => <button key={x.id} type="button" className="ms-tog" aria-pressed={x === d} onClick={() => set({ dev: x.id })}>{i + 1}</button>)}</span>}
    <span className="is-end">{d && <IconButton tip="Open it as nodes" onClick={() => b.show('graph', { dev: d.id, home: k!.id })}><IconSchema size={17} /></IconButton>}{d && <IconButton tip="Keep this sound" onClick={() => { const e = keepMine(d, all[at]?.cat); toast(e ?? 'Kept under My own', e ? 'bad' : 'ok', 5000); }}><IconDeviceFloppy size={17} /></IconButton>}
      <Pop tip="Instruments" button={<IconPlus size={17} />}>{(shut) => <>{Object.entries(INSTRUMENTS).map(([id, x]) => <button key={id} type="button" onClick={() => { shut(); b.cast(PRESETS.find((p) => p.name === FAVOURITE[id]) ?? { kind: id, name: x.name }); }}><i className="au-dot" style={{ '--hue': hueOf(id) } as React.CSSProperties} />{x.name}</button>)}{k && <><div className="au-send" />{Object.entries(INSTRUMENTS).map(([id, x]) => <button key={id} type="button" onClick={() => { shut(); const p = PRESETS.find((y) => y.name === FAVOURITE[id]) ?? { kind: id, name: x.name, p: {}, own: {} }, dev = uid(); b.setInst(k.id, (y) => [...y, { id: dev, kind: id, on: true, p: { ...paramsOf(id, p.p) }, own: { ...p.own, from: p.name } }]); set({ dev }); }}>{x.name} on top</button>)}</>}</>}</Pop></span></>;
};

export const InstBody: React.FC<PaneProps> = ({ opt, set, w }) => {
  const s = useStudio(), b = s.band, { k, l, d } = lookedAt(s, opt);
  if (!b) return <p className="au-none">Instruments are played in the Audio studio.</p>;
  if (!k || !d) return <div className="in-start"><p>Pick a sound to play.</p><PresetList onPick={(p) => b.cast(p)} /></div>;
  return <div className="in-all">{l.length > 1 && <div className="in-stack">{l.map((x, i) => <div key={x.id} className={cx(x === d && 'is-on')} style={{ '--hue': hueOf(x.kind) } as React.CSSProperties} onClick={() => set({ dev: x.id })}><button type="button" className="au-power" aria-pressed={x.on} aria-label={x.on ? 'Turn off' : 'Turn on'} onClick={(e) => { e.stopPropagation(); b.setInst(k.id, (y) => y.map((z) => (z.id === x.id ? { ...z, on: !z.on } : z))); }}><IconPower size={14} stroke={2.8} /></button><b>{i + 1}. {x.own?.from ?? INSTRUMENTS[x.kind].name}</b><IconButton tip="Remove" onClick={(e) => { e.stopPropagation(); b.setInst(k.id, (y) => y.filter((z) => z.id !== x.id)); }}><IconX size={14} /></IconButton></div>)}</div>}
    <Panel key={d.id} d={d} track={k.id} w={w} opt={opt} set={set} /></div>;
};

const Panel: React.FC<{ d: Device; track: string; w: number; opt: PaneProps['opt']; set: PaneProps['set'] }> = ({ d, track, w, opt, set }) => {
  const s = useStudio(), b = s.band!, I = INSTRUMENTS[d.kind], params = useMemo(() => new Map(KINDS[d.kind].params.map((q) => [q.id, q])), [d.kind]), [armed, setArmed] = useState(''), box = useRef<HTMLDivElement>(null), shut = (opt.shut as string[]) ?? (s.compact ? I.sections.slice(1).map((x) => x.name) : ['Chorus and phaser', 'Echo', 'Arpeggio', 'Envelope 3', 'Swing 3', 'Filter 2', 'Step row']);
  const turn: FaceProps['turn'] = (p, tag) => s.turn({ home: track, dev: d.id }, p, tag), own: FaceProps['own'] = (fn, tag) => b.setInst(track, (l) => l.map((x) => (x.id === d.id ? { ...x, own: fn(x.own ?? {}) } : x)), tag && `${d.id}${tag}`);
  const mods = d.own?.mods ?? [], from = I.from ?? {}, reach = I.reach ?? {}, face: FaceProps = { d, track, of: '', turn, own }, names = useMemo(() => { const n: Record<string, string> = { pitch: 'Pitch', amp: 'Loudness', pan: 'Pan', bright: 'Bend' }; for (const x of I.sections) for (const id of x.ids) if (reach[id]) n[id] = `${x.name}: ${params.get(id)?.name ?? id}`; return n; }, [I, reach, params]);
  const link = (to: string, src: string, amt = 0.3) => own((o) => (o.mods?.some((m) => m.from === src && m.to === to) ? o : { ...o, mods: [...(o.mods ?? []), { id: uid(), from: src, to, amt }] }));
  useEffect(() => { if (!armed) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setArmed(''); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [armed]);
  const one = (id: string, small = false) => { const q = params.get(id); if (!q) return null; if (/_table$/.test(id)) return <label key={id} className="au-choice is-wide"><span>Table</span><Select label="Table" find value={Math.round(d.p[id])} items={TABLES.map((t, i) => [i, t.name] as const)} onChange={(v) => turn({ [id]: v }, id)} /></label>; return <Dial key={id} q={named(q, d.own)} d={d} track={track} small={small} armed={armed} mods={mods.filter((m) => m.to === id)} goal={!!reach[id]} from={from} link={(src) => { link(id, src); setArmed(''); }} drop={(src) => own((o) => ({ ...o, mods: o.mods?.filter((m) => !(m.to === id && m.from === src)) }))} turn={turn} />; };
  const macros = [...params.keys()].filter((id) => /^m\d$/.test(id)), cols = Math.max(1, Math.floor((w - 8) / 296));
  const card = (x: Section) => {
    const off = !!x.on && d.p[x.on] < 0.5, closed = shut.includes(x.name) && x !== I.sections[0], f = { ...face, of: x.of ?? '' }, on = x.on ? params.get(x.on) : undefined; if (x.face === 'graph') return null;
    return <section key={x.name} className={cx('in-card', off && 'is-off', closed && 'is-shut', ['pads', 'mods'].includes(x.face ?? '') && 'is-wide')} aria-label={x.name}><header onClick={(e) => { if (!(e.target as Element).closest('.au-power')) set({ shut: closed ? shut.filter((y) => y !== x.name) : [...shut, x.name] }); }}>{on && <button type="button" className="au-power" aria-pressed={!off} aria-label={off ? `Turn ${x.name} on` : `Turn ${x.name} off`} onClick={() => turn({ [x.on!]: off ? 1 : 0 })}><IconPower size={14} stroke={2.8} /></button>}<b>{x.name}</b><button type="button" className="au-fold" aria-expanded={!closed} aria-label={closed ? `Open ${x.name}` : `Fold ${x.name}`}><IconChevronDown size={15} stroke={2.4} /></button></header>
      {!closed && <div className="in-in">{x.face === 'wave' && <WaveFace {...f} />}{x.face === 'filter' && <FilterFace {...f} />}{x.face === 'env' && <EnvFace {...f} />}{x.face === 'lfo' && <LfoFace {...f} />}{x.face === 'steps' && <StepsFace {...f} />}{x.face === 'bars' && <BarsFace {...f} />}{x.face === 'ops' && <OpsFace {...f} />}{x.face === 'pads' && <PadsFace {...f} />}{x.face === 'zones' && <ZonesFace {...f} />}{x.face === 'mods' && <ModsFace {...f} from={from} reach={reach} names={names} />}
        {x.face !== 'bars' && x.face !== 'mods' && x.ids.length > 0 && <div className="au-knobs">{x.ids.map((id) => one(id, true))}</div>}</div>}</section>;
  };
  // Cards go into columns, each next one where most room is left.
  const list = I.sections.filter((x) => x.face !== 'graph' && !['pads', 'mods'].includes(x.face ?? '')), stacks: Section[][] = Array.from({ length: cols }, () => []), high = new Array<number>(cols).fill(0); for (const x of list) { const i = high.indexOf(Math.min(...high)); stacks[i].push(x); high[i] += shut.includes(x.name) ? 40 : 60 + (x.face ? 90 : 0) + Math.ceil(x.ids.length / 6) * 74; }
  return <div ref={box} className={cx('in-panel', armed && 'is-arming')} style={{ '--hue': hueOf(d.kind) } as React.CSSProperties} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { if (cargo.now?.type === 'new') { e.preventDefault(); e.stopPropagation(); receive(s, track); } }}>
    {macros.length > 0 && <div className="in-front"><div className="au-knobs">{macros.map((id) => one(id))}</div>{d.kind === 'nodes' && <button type="button" className="ms-btn is-main" onClick={() => b.show('graph', { dev: d.id, home: track })}><IconSchema size={17} />Open the nodes</button>}</div>}
    {Object.keys(from).length > 0 && <div className="in-from" role="group" aria-label="Movements. Press one, then the knob it should move">{Object.entries(from).filter(([id]) => !/^m\d$/.test(id)).map(([id, n]) => <button key={id} type="button" aria-pressed={armed === id} className={cx(mods.some((m) => m.from === id) && 'is-used')} onClick={() => setArmed(armed === id ? '' : id)} {...carry({ type: 'mod', from: id }, n)}>{n}</button>)}{armed && <small role="status">Now press the knob it should move</small>}</div>}
    {I.sections.filter((x) => x.face === 'pads').map(card)}
    <div className="in-cols" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>{stacks.map((l, i) => <div key={i}>{l.map(card)}</div>)}</div>
    {I.sections.filter((x) => x.face === 'mods').map(card)}
    {!s.compact && <p className="ms-note in-about">{I.about}</p>}
  </div>;
};
const named = (q: Param, own?: Own): Param => (own?.names?.[q.id] ? { ...q, name: own.names[q.id] } : q);

/** One knob of an instrument. Movements can be put on it by pressing, dropping or from its menu, and small dots show the ones it has. */
const Dial: React.FC<{ q: Param; d: Device; track: string; small: boolean; armed: string; goal: boolean; mods: { from: string; amt: number }[]; from: Record<string, string>; link: (src: string) => void; drop: (src: string) => void; turn: FaceProps['turn'] }> = ({ q, d, track, small, armed, goal, mods, from, link, drop, turn }) => {
  if (q.options) return <label className="au-choice"><span>{q.name}</span><Select label={q.name} value={Math.round(d.p[q.id])} items={q.options.map((o, i) => [i, o] as const)} onChange={(v) => turn({ [q.id]: v }, q.id)} /></label>;
  const inner = (v: number, on: (v: number) => void, extra?: React.ReactNode) => <span className={cx('in-dial', armed && (goal ? 'is-goal' : 'is-no'))} onPointerDownCapture={(e) => { if (armed) { e.preventDefault(); e.stopPropagation(); if (goal) link(armed); } }} onDragOver={(e) => { if (goal && cargo.now?.type === 'mod') { e.preventDefault(); e.stopPropagation(); } }} onDrop={(e) => { const c = cargo.now; if (goal && c?.type === 'mod') { e.preventDefault(); e.stopPropagation(); cargo.now = null; link(c.from); } }}><MoreActs goal={goal} from={from} mods={mods} link={link} drop={drop}><Knob param={q} value={v} small={small} onChange={on} extra={extra} /></MoreActs>{mods.length > 0 && <u aria-label={`Moved by ${mods.map((m) => from[m.from]).join(', ')}`}>{mods.slice(0, 4).map((m) => <i key={m.from} />)}</u>}</span>;
  if (q.still) return inner(d.p[q.id], (v) => turn({ [q.id]: v }, q.id));
  return <Moves at={{ home: track, dev: d.id }} q={q}>{(v, on, extra) => inner(v, on, extra)}</Moves>;
};
const MoreActs: React.FC<{ goal: boolean; from: Record<string, string>; mods: { from: string }[]; link: (s: string) => void; drop: (s: string) => void; children: React.ReactNode }> = ({ goal, from, mods, link, drop, children }) => {
  const outer = useContext(DialActs); if (!goal) return <>{children}</>;
  return <DialActs.Provider value={() => [{ name: 'Move it with', more: () => Object.entries(from).map(([id, n]) => ({ name: n, on: mods.some((m) => m.from === id), run: () => (mods.some((m) => m.from === id) ? drop(id) : link(id)) })) }, ...(outer ? [null, ...outer()] : [])]}>{children}</DialActs.Provider>;
};
