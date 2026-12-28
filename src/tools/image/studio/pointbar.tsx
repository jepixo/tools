import React from 'react';
import { bend, dropPicked, isBent, keepNow, lineUp, longNow, picks, setLong, severalNow, shapeThem, split, straighten } from '../../../studio/PointTools';
import { perUnit, unitOf } from '../../../studio/guide';
import { useStudio } from '../../../studio/store';
import { openMenu } from '../../media/Ctx';
import { Nr } from './bits';

const Chip: React.FC<{ tip?: string; on?: boolean; off?: boolean; onClick: () => void; children: React.ReactNode }> = ({ tip, on, off, onClick, children }) => <button type="button" className={`im-chip${on ? ' is-on' : ''}`} data-tip={tip} aria-pressed={on} disabled={off} onClick={onClick}>{children}</button>;
const STAYS = { from: 'One end stays', to: 'One end stays', mid: 'The middle stays' };
/** What can be done with the points and the edge that are picked. */
export const PointBar: React.FC = () => {
  useStudio((s) => s.rev); useStudio((s) => s.tool); const doc = useStudio((s) => s.doc), p = picks(), k = perUnit(doc), long = longNow(), several = <Chip on={!!p?.more} tip="Each tap adds a point. Shift does the same." onClick={severalNow}>Several</Chip>; if (!p || (!p.on.length && !p.edge)) return null;
  const size = long !== undefined && <><Nr label={p.edge ? 'Length' : 'Distance'} tip={p.edge ? 'How long the edge is' : 'How far the two points are apart'} value={long / k} unit={` ${unitOf(doc)}`} min={0.001} step={k > 1 ? 0.1 : 1} onChange={(v) => setLong(v * k)} /><Chip tip="What stays in place when you change the length" onClick={keepNow}>{STAYS[p.keep]}</Chip></>;
  if (p.edge) return <>{size}{isBent() ? <Chip onClick={straighten}>Straighten</Chip> : <Chip tip="Or pull the yellow knob on it" onClick={bend}>Bend</Chip>}<button type="button" className="im-chip" data-tip="New points at even distances" onClick={(e) => openMenu(e, [2, 3, 4, 5, 6, 8, 10].map((n) => ({ name: `In ${n} parts`, run: () => split(n) })), 'Split the edge')}>Split</button></>;
  return <>{p.on.length > 1 && <b className="im-flag">{`${p.on.length} points`}</b>}{size}{p.on.length > 1 && <><Chip tip="Brings them to the same height" onClick={() => lineUp('y')}>Line up across</Chip><Chip tip="Brings them straight below each other" onClick={() => lineUp('x')}>Line up down</Chip><Chip onClick={() => shapeThem(false)}>Corners</Chip><Chip onClick={() => shapeThem(true)}>Smooth</Chip><Chip onClick={dropPicked}>Delete points</Chip></>}{several}</>;
};
