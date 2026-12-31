import React, { useEffect, useMemo, useRef } from 'react';
import { IconChevronDown, IconPlayerPlay, IconPlayerStop, IconPlus, IconRefresh, IconTrash } from '@tabler/icons-react';
import { cx, toast } from '../../../ui';
import { Pop, type PaneProps } from '../../media/panes';
import { useStudio, type Studio } from '../studio';
import type { Project } from '../model';
import { tell } from '../mesh/solid';
import { FRESH } from '../mesh/work';
import { Screen } from './Screen';
import { plays } from './play';
import { halt, hear, start, useLive } from './live';
import { STARTS, begun, type Start } from './starts';

/** Everything the panels of a game are made of. */
const playable = (p: Project) => [...p.clips, ...p.texts].some(plays);
/** Which timeline is on the table, as a scene. */
const sceneNow = (s: Studio) => s.trail.at(-1)?.id ?? '';
const go = (s: Studio, scene = sceneNow(s)) => { s.engine.pause(); start(scene); };
/** Puts a game that is ready on the table. It is one step, so an undo brings back what was there. */
export const lay = (s: Studio, x: Start) => {
  const first = s.project.clips.find((c) => c.nodes?.some((n) => n.op === 'scene3d')) ?? s.project.clips[0]; if (!first) { s.solid?.(); toast('Make a scene first, then choose a game'); return; }
  halt(); s.engine.pause(); const long = (first.to - first.from) / first.speed, made = begun(x, long); s.onAll((p) => { const c = p.clips.find((y) => y.id === first.id) ?? p.clips[0]; return { ...p, clips: [{ ...c, over: undefined, nodes: made.nodes, keys: undefined, fns: undefined, drives: made.drives, nums: made.nums }], texts: made.texts, audios: [] }; }); s.select(null); tell({ ui: { ...FRESH, sel: made.hero ? [made.hero] : [], active: made.hero ?? '' } }); s.engine.seek(0);
};
const Picks: React.FC<{ s: Studio; done?: () => void }> = ({ s, done }) => <div className="gs-picks">{STARTS.map((x) => <button key={x.id} type="button" onClick={() => { lay(s, x); done?.(); }}><b>{x.name}</b><small>{x.about}</small></button>)}</div>;

const PlayHead: React.FC<PaneProps> = ({ w }) => {
  const s = useStudio(), l = useLive(), scenes = [{ id: '', name: 'Main' }, ...(s.root.lines ?? []).map((x) => ({ id: x.id, name: x.name }))], here = l.on ? l.scene : sceneNow(s);
  return <>{l.on ? <button type="button" className="sc-run is-stop" onClick={halt}><IconPlayerStop size={16} />Stop</button> : <button type="button" className="sc-run" onClick={() => go(s)}><IconPlayerPlay size={16} />Play</button>}
    {l.on > 0 && l.session && <button type="button" className="ms-ico" aria-label="Begin again" data-tip="Begin again" onClick={() => l.session!.again()}><IconRefresh size={17} /></button>}
    {scenes.length > 1 && <Pop tip="Scene to play" button={<><span>{l.on ? l.show?.name ?? 'Main' : scenes.find((x) => x.id === here)?.name}</span><IconChevronDown size={13} /></>}>{(shut) => scenes.map((x) => <button key={x.id} type="button" aria-pressed={x.id === here} onClick={() => { shut(); go(s, x.id); }}>{x.name}</button>)}</Pop>}
    <span className="is-end" />{l.on > 0 && !!l.show?.fps && w > 260 && <small className="gs-fps">{l.show.fps} a second</small>}<Pop tip="Games to begin with" wide button={<><IconPlus size={16} />{w > 380 && 'New game'}</>}>{(shut) => <><h4 className="gs-h">Begin with</h4><Picks s={s} done={shut} /><p className="ms-note">It takes the place of this scene. Undo brings it back.</p></>}</Pop></>;
};
const PlayBody: React.FC<PaneProps> = () => {
  const s = useStudio(), l = useLive(), can = useMemo(() => playable(s.project), [s.project]), files = useMemo(() => new Map(s.assets.map((a) => [a.id, a])), [s.assets]), view = useRef<HTMLCanvasElement>(null);
  useEffect(() => (l.on || !view.current ? undefined : s.engine.show(view.current)), [l.on, s.engine, can]); useEffect(() => () => halt(), []);
  if (l.on) return <Screen key={l.on} root={s.root} files={files} reels={s.engine.reels} scene={l.scene} name={s.name} alone={s.compact} onClose={s.compact ? halt : undefined} onShow={hear} />;
  return <div className="gs-rest">{can ? <><canvas ref={view} aria-hidden="true" /><button type="button" className="gs-play" aria-label="Play the game" onClick={() => go(s)}><IconPlayerPlay size={38} /></button></> : <div className="gs-new"><h3>Nothing to play in this scene yet</h3><p>Begin with one of these, or add a player from the Add menu.</p><Picks s={s} /></div>}</div>;
};
const OutHead: React.FC<PaneProps> = () => { const l = useLive(); return <><span className="is-end" /><button type="button" className="ms-ico" aria-label="Clear" data-tip="Clear" disabled={!l.show?.log.length} onClick={() => { if (l.session) l.session.clear(); }}><IconTrash size={17} /></button></>; };
const OutBody: React.FC<PaneProps> = () => { const l = useLive(), log = l.show?.log ?? [], box = useRef<HTMLDivElement>(null); useEffect(() => { box.current?.scrollTo(0, 1e9); }, [log]); return <div ref={box} className="gs-log" role="log">{log.map((x, i) => <p key={i} className={cx(x.bad && 'is-bad')}>{x.said}{x.many > 1 && <small>{x.many}</small>}</p>)}{!log.length && <p className="is-hint">What scripts print stands here while the game runs, and what goes wrong in them.</p>}</div>; };
const PARTS: Record<string, { Head: React.FC<PaneProps>; Body: React.FC<PaneProps> }> = { play: { Head: PlayHead, Body: PlayBody }, output: { Head: OutHead, Body: OutBody } };
export const GamePart: React.FC<PaneProps & { kind: string; head?: boolean }> = ({ kind, head, ...p }) => { const X = head ? PARTS[kind].Head : PARTS[kind].Body; return <X {...p} />; };
