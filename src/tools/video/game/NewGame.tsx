import React from 'react';
import { IconX } from '@tabler/icons-react';
import { type Desk3 } from '../mesh/solid';
import { askFront } from '../mesh/ViewPanel';
import { mapOf } from '../mesh/nodes';
import { opt } from '../fire/nodes';
import { useStudio, type Studio } from '../studio';
import { ask } from './live';
import { KINDS, SIGHTS, kindOf, type Kind } from './kinds';
import { STARTS, type Start } from './starts';
import { lay } from './parts';
import { Over } from './deck';

const bare = (r: string) => r.split(':')[0];
/** The box in which a new game begins: what kind it is, or a finished one to take apart. And how a game that is there becomes another kind. */
const SKY = '#8ecbf5', GRASS = '#6fc15f', DARK = '#3f8f45', STONE = '#c3cad6', BLUE = '#4a90e2', WOOD = '#c98a4b', Me = ({ x, y, k = 1, face = 1 }: { x: number; y: number; k?: number; face?: number }) => <g transform={`translate(${x} ${y}) scale(${k})`}><rect x={-7} y={-22} width={14} height={22} rx={7} fill={BLUE} /><circle cx={2 * face - 2.6} cy={-14} r={2.1} fill="#fff" /><circle cx={2 * face + 2.6} cy={-14} r={2.1} fill="#fff" /><circle cx={2.6 * face - 2.6} cy={-13.7} r={1} fill="#12203a" /><circle cx={2.6 * face + 2.6} cy={-13.7} r={1} fill="#12203a" /></g>, Crate = ({ x, y, s = 14 }: { x: number; y: number; s?: number }) => <path d={`M${x} ${y}l${s} ${-s / 2.6}v${s}l${-s} ${s / 2.6}zM${x} ${y}l${-s} ${-s / 2.6}v${s}l${s} ${s / 2.6}zM${x} ${y}l${s} ${-s / 2.6}l${-s} ${-s / 2.6}l${-s} ${s / 2.6}z`} fill={WOOD} stroke="#7d5127" strokeWidth=".8" strokeLinejoin="round" />;
const PICTURES: Record<string, React.ReactNode> = {
  '3d': <><rect width="160" height="90" fill={SKY} /><path d="M0 44h160v46H0z" fill={GRASS} /><path d="M58 90l16-46h12l16 46z" fill="#d9b981" /><path d="M108 52l16-5 14 5v16l-14 6-16-6z" fill={STONE} /><path d="M108 52l16 6v16l-16-6z" fill="#98a4b5" /><ellipse cx="80" cy="76" rx="11" ry="3" fill={DARK} /><g transform="translate(80 76)"><rect x="-10" y="-31" width="20" height="31" rx="10" fill={BLUE} /><rect x="-7" y="-28" width="5" height="12" rx="2.5" fill="#86bbf7" /></g></>,
  first: <><rect width="160" height="90" fill={SKY} /><path d="M0 48h160v42H0z" fill={GRASS} /><path d="M0 18l44 14v32L0 82z" fill="#98a4b5" /><path d="M160 10l-38 20v36l38 20z" fill={STONE} /><Crate x={88} y={52} /><path d="M80 40v10M75 45h10" stroke="#fff" strokeWidth="1.6" /><path d="M104 90c2-14 10-22 20-22l10 22z" fill={BLUE} /></>,
  above: <><rect width="160" height="90" fill={GRASS} /><path d="M0 90l34-60h20L30 90z" fill="#d9b981" /><path d="M96 22h44v10H96zM96 32h44v12H96z" fill={STONE} /><path d="M96 32h44v12H96z" fill="#98a4b5" /><Crate x={52} y={30} s={11} /><Crate x={118} y={64} s={11} /><ellipse cx="84" cy="62" rx="9" ry="5" fill={DARK} /><Me x={84} y={62} k={0.8} /></>,
  iso: <><rect width="160" height="90" fill="#dfeefa" /><path d="M80 14l66 34-66 34-66-34z" fill={GRASS} /><path d="M14 48l66 34v8L14 56zM146 48L80 82v8l66-34z" fill="#8f6a4a" /><path d="M50 32l15-8 15 8v14l-15 8-15-8z" fill={STONE} /><path d="M50 32l15 8v14l-15-8z" fill="#98a4b5" /><Crate x={108} y={46} s={10} /><Me x={80} y={66} k={0.8} /></>,
  '25d': <><rect width="160" height="90" fill={SKY} /><path d="M0 62l12-8h56l-12 8zM84 62l12-8h64v8z" fill="#8ad67a" /><path d="M0 62h56v28H0zM84 62h76v28H84z" fill="#8f6a4a" /><path d="M56 62l12-8v28l-12 8z" fill="#6f4f36" /><path d="M104 34l9-6h34l-9 6z" fill="#dca468" /><path d="M104 34h34v7h-34z" fill={WOOD} /><Me x={34} y={58} k={0.95} /><Crate x={124} y={46} s={9} /></>,
  '2d': <><rect width="160" height="90" fill={SKY} /><path d="M0 52c20-14 36-14 56 0s40 12 60 0 30-10 44-2v40H0z" fill="#8fcf9f" /><path d="M0 64h64v26H0zM88 64h72v26H88z" fill="#8f5b3a" /><path d="M0 64h64v6H0zM88 64h72v6H88z" fill={GRASS} /><path d="M70 40h32v5H70z" fill={WOOD} />{[76, 86, 96].map((x) => <circle key={x} cx={x} cy={31} r={4} fill="#ffd23f" stroke="#8a4f12" />)}<Me x={34} y={64} k={0.95} /><path d="M138 64V36" stroke="#cfd8e3" strokeWidth="2.4" /><path d="M139 37l15 6-15 6z" fill="#f0503f" /></>,
  '2dtop': <><rect width="160" height="90" fill="#69b85a" /><path d="M0 50h100v-50h16v66H0z" fill="#d9b981" /><path d="M126 0h34v40h-34z" fill="#3f8fd6" />{[[16, 18], [40, 14], [64, 24], [30, 78], [60, 80], [140, 64], [126, 80]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r={9} fill="#2e7d43" /><circle cx={x - 2} cy={y - 2} r={5} fill="#45a85a" /></g>)}<path d="M84 22l5 5-5 7-5-7z" fill="#4fe3d0" /><Me x={74} y={66} k={0.8} /></>,
  empty: <><rect width="160" height="90" fill="#4a4d52" /><path d="M0 78L70 40h20l70 38M20 90l58-50M140 90L82 40M0 60h160M0 72h160" stroke="#6d7178" fill="none" /><path d="M80 34v20M70 44h20" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></>,
};
export const KindPicture: React.FC<{ id: string }> = ({ id }) => <svg viewBox="0 0 160 90" aria-hidden="true">{PICTURES[id] ?? PICTURES['3d']}</svg>;

/** Begins with one of them, and looks at it the way that fits. */
export const beginWith = (s: Studio, x: Start, k?: Kind) => { lay(s, x); ask(''); const face = k?.sight ? SIGHTS[k.sight].face : ''; setTimeout(() => { askFront(face ? `view:${face}` : 'view:free'); askFront('view:around'); }, 60); };
/** Which kind the scene on the table is, from its camera and its player. */
export const kindIn = (desk: Desk3): string | undefined => { const l = desk.nodes(), m = mapOf(l), eye = m.get(bare(m.get(desk.home?.scene ?? '')?.ins?.eye ?? '')), arm = m.get(bare(eye?.ins?.arm ?? '')), go = l.find((n) => n.op === 'walker3d' && !opt(n, 'by')); return arm?.op === 'chase3d' ? kindOf({ how: opt(arm, 'how'), sees: eye ? opt(eye, 'sees') : 0, up: arm.v['s.chase3d.up'] ?? 18, flat: go ? opt(go, 'flat') : 0 }) : undefined; };
export const KindRow: React.FC<{ desk: Desk3 }> = ({ desk }) => { const now = kindIn(desk); return now === undefined ? null : <label className="p3-line"><span>Kind of game</span><select value={now} onChange={(e) => desk.run('game.kind_set', { kind: KINDS.find((k) => k.id === e.target.value)!.name })}>{KINDS.filter((k) => k.sight).map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}</select></label>; };
export const NewBox: React.FC = () => {
  const s = useStudio(); return <Over name="New game" className="is-new"><header><h2>What kind of game?</h2><button type="button" className="ms-ico" aria-label="Close" onClick={() => ask('')}><IconX size={18} /></button></header>
    <div className="gd-page"><div className="gd-kinds">{KINDS.map((k) => <button key={k.id} type="button" onClick={() => beginWith(s, k.start, k)}><KindPicture id={k.id} /><b>{k.name}</b><small>{k.about}</small><em>{k.can}</em></button>)}</div>
      <h3>Or a finished one to play and take apart</h3><div className="gs-picks">{STARTS.map((x) => <button key={x.id} type="button" onClick={() => beginWith(s, x)}><b>{x.name}</b><small>{x.about}</small></button>)}</div><p className="ms-note">It takes the place of this scene. Undo brings it back. You can change the kind later in the settings of the game.</p></div></Over>;
};
