import React from 'react';
import { bend, dropPicked, isBent, keepNow, lineUp, longNow, picks, setLong, severalNow, shapeThem, split, straighten } from '../../../studio/PointTools';
import { perUnit, unitOf } from '../../../studio/guide';
import { selected, useStudio } from '../../../studio/store';
import { canPath } from '../../../studio/commands';
import { mirrorTwin, untwin } from '../../../studio/ops';
import { twinOf } from '../../../studio/twins';
import { elasticOn, foldOn } from '../../../studio/pattern/pieces';
import { layElastic, layFold, openFold, patternNow } from '../../../studio/pattern/seams';
import { openMenu } from '../../media/Ctx';
import type { PathNode } from '../../../studio/model';
import { Nr } from './bits';

const Chip: React.FC<{ tip?: string; on?: boolean; off?: boolean; onClick: () => void; children: React.ReactNode }> = ({ tip, on, off, onClick, children }) => <button type="button" className={`im-chip${on ? ' is-on' : ''}`} data-tip={tip} aria-pressed={on} disabled={off} onClick={onClick}>{children}</button>;
const STAYS = { from: 'One end stays', to: 'One end stays', mid: 'The middle stays' };
/** A band in an edge, like a waist or a cuff. */
const Elastic: React.FC<{ n: PathNode; edge: { s: number; from: number; to: number } }> = ({ n, edge: e }) => { const had = elasticOn(n).find((q) => q.sub === e.s && q.from === e.from && q.to === e.to), put = (share: number) => layElastic(patternNow()!.id, n, e.s, e.from, e.to, share); return <><Chip on={!!had} tip="A band pulls this edge together, like a waist or a cuff" onClick={() => put(had ? 1 : 0.7)}>Elastic</Chip>{had && <Nr label="Pulled to" tip="How short the band pulls the edge" value={had.share * 100} unit="%" min={20} max={99} onChange={(v) => put(v / 100)} />}</>; };
/** What can be done with the points and the edge that are picked. */
export const PointBar: React.FC = () => {
  useStudio((s) => s.rev); useStudio((s) => s.tool); const doc = useStudio((s) => s.doc), p = picks(), k = perUnit(doc), long = longNow(), several = <Chip on={!!p?.more} tip="Each tap adds a point. Shift does the same." onClick={severalNow}>Several</Chip>; if (!p || (!p.on.length && !p.edge)) return null;
  const size = long !== undefined && <><Nr label={p.edge ? 'Length' : 'Distance'} tip={p.edge ? 'How long the edge is' : 'How far the two points are apart'} value={long / k} unit={` ${unitOf(doc)}`} min={0.001} step={k > 1 ? 0.1 : 1} onChange={(v) => setLong(v * k)} /><Chip tip="What stays in place when you change the length" onClick={keepNow}>{STAYS[p.keep]}</Chip></>;
  if (p.edge) return <>{size}{isBent() ? <Chip onClick={straighten}>Straighten</Chip> : <Chip tip="Or pull the yellow knob on it" onClick={bend}>Bend</Chip>}<button type="button" className="im-chip" data-tip="New points at even distances" onClick={(e) => openMenu(e, [2, 3, 4, 5, 6, 8, 10].map((n) => ({ name: `In ${n} parts`, run: () => split(n) })), 'Split the edge')}>Split</button>{patternNow() && <Elastic n={p.n} edge={p.edge} />}{patternNow() && !foldOn(p.n) && <Chip tip="The cloth goes on behind this edge, mirrored. You draw only one half." onClick={() => { const { edge, n } = p; layFold(patternNow()!.id, n, edge!.s, edge!.from, edge!.to); }}>On the fold</Chip>}</>;
  return <>{p.on.length > 1 && <b className="im-flag">{`${p.on.length} points`}</b>}{size}{p.on.length > 1 && <><Chip tip="Brings them to the same height" onClick={() => lineUp('y')}>Line up across</Chip><Chip tip="Brings them straight below each other" onClick={() => lineUp('x')}>Line up down</Chip><Chip onClick={() => shapeThem(false)}>Corners</Chip><Chip onClick={() => shapeThem(true)}>Smooth</Chip><Chip onClick={dropPicked}>Delete points</Chip></>}{several}</>;
};
/** Two shapes that mirror each other, and a piece that is cut on the fold. */
export const PairBar: React.FC = () => {
  useStudio((s) => s.rev); const doc = useStudio((s) => s.doc), page = useStudio((s) => s.page), l = selected(), n = l[0], pattern = patternNow(); if (l.length !== 1 || !canPath(n)) return null; const two = twinOf(doc.pages.find((p) => p.id === page)?.nodes ?? [], n), fold = !!pattern && !!foldOn(n);
  return <>{two ? <Chip on tip="A change to one is made to both. Press to let each go its own way." onClick={untwin}>Mirrored pair</Chip> : pattern && !fold && <Chip tip="A second one in the mirror, like the other sleeve. A change to one is made to both." onClick={mirrorTwin}>Mirrored pair</Chip>}{fold && <Chip on tip="Only half of it is drawn. Press to open it and draw both halves." onClick={() => openFold(pattern!.id, n.id)}>On the fold</Chip>}</>;
};
