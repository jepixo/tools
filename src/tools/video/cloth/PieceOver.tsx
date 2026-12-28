import React, { useMemo, useState } from 'react';
import { cx } from '../../../ui';
import type { Grade } from '../colour';
import { seen } from '../fire/handles';
import type { spaceOf, View } from '../fire/look';
import { HUES, type ColourNode } from '../nodes';
import { inside } from '../model';
import { patternIn, standing, stampOf, type Own, type Place } from './own';
import type { V3 } from './things';
import './table.css';

/* The pieces of a pattern as they stand around the body before they are sewn. One is dragged around it and up or down, or put at a spot by name. */

const SPOTS: [string, Partial<Place>][] = [['Front', { on: 'body', turn: 0 }], ['Back', { on: 'body', turn: 180 }], ['Neck', { on: 'neck', turn: 180, high: 1.5 }], ['Left side', { on: 'body', turn: 90 }], ['Right side', { on: 'body', turn: 270 }], ['Left arm', { on: 'left arm', turn: 0 }], ['Right arm', { on: 'right arm', turn: 0 }], ['Left leg', { on: 'left leg', turn: 0 }], ['Right leg', { on: 'right leg', turn: 0 }]];
const tall = (own: Own, name: string) => { const ys = own.parts.find((p) => p.name === name)!.lines[0].pts.map((q) => q.y); return (Math.max(...ys) - Math.min(...ys)) / 100; };
export const placeable = (n?: ColourNode) => n?.op === 'clothcut' && !!n.asset;

export const PieceOver: React.FC<{ g: Grade; n: ColourNode; view: View; space: ReturnType<typeof spaceOf>; wide: number; pull: (e: React.PointerEvent, on: (p: [number, number], from: [number, number]) => void) => void }> = ({ g, n, view, space, wide, pull }) => {
  const [on, setOn] = useState(''), got = patternIn(n), own = got === 'empty' ? undefined : got, stamp = stampOf(n), all = useMemo(() => (own ? standing(own) : []), [own, stamp]), { s, sel } = g;
  if (!own) return null; const at = (p: V3) => seen(view, space.out(p), wide), chosen = all.find((q) => q.name === on);
  const write = (name: string, p?: Place, tag?: string) => s.onNodes(sel.id, (l) => l.map((x) => { if (x.id !== n.id) return x; let had: Record<string, Place> = {}; try { had = JSON.parse(x.say?.put || '{}'); } catch { /* none yet */ } const { [name]: _, ...rest } = had, put = p ? { ...rest, [name]: { ...p, turn: Math.round(((p.turn % 360) + 360) % 360), high: Math.round(p.high * 1000) / 1000 } } : rest; return { ...x, say: { ...x.say, put: Object.keys(put).length ? JSON.stringify(put) : '' } }; }), tag);
  /** Back to where they are not sewn yet. */
  const early = () => { const x = inside(s.project, sel); if (x) { s.engine.pause(); if (s.engine.clock.t > x.from + 0.02) s.engine.seek(x.from); } };
  const drag = (e: React.PointerEvent, name: string) => {
    const q = all.find((x) => x.name === name)!, was = q.place, tag = `piece${Math.round(e.timeStamp)}`, mid = at(q.mid), metre = 2 * view.tall * Math.max(0.1, mid.far), arm = was.on.endsWith('arm'); setOn(name); early();
    // A piece on the side that is turned away goes the other way, as anything does that is pushed around a column.
    const same = all.filter((x) => x.place.on === was.on), hub = same.reduce((a, x) => a + at(x.mid).far, 0) / same.length, away = same.length > 1 ? mid.far > hub + 0.01 : Math.cos((was.turn * Math.PI) / 180) * view.z[2] > 0, by = (d: Partial<Place>) => { const o = { ...own, parts: own.parts.map((p) => (p.name === name ? { ...p, place: { ...was, ...d } } : p)) }; return at(standing(o).find((x) => x.name === name)!.mid); }, up = by({ high: was.high + 0.05 }), ax = ((up.x - mid.x) * wide) / 0.05, ay = (up.y - mid.y) / 0.05, len = ax * ax + ay * ay || 1;
    pull(e, (p, from) => { const dx = (p[0] - from[0]) * wide, dy = p[1] - from[1]; if (arm) { const high = (dx * ax + dy * ay) / len, side = (dx * -ay + dy * ax) / Math.sqrt(len); write(name, { ...was, high: Math.min(0.6, Math.max(-0.1, was.high + high)), turn: was.turn + side * metre * 500 }, tag); } else write(name, { ...was, turn: was.turn + ((dx * metre) / 0.2) * (180 / Math.PI) * (away ? -1 : 1), high: Math.min(1.9, Math.max(0, was.high - dy * metre)) }, tag); });
  };
  const put = (name: string, p: Partial<Place>) => { const q = all.find((x) => x.name === name)!, h = tall(own, name), kind = (o: Place['on']) => (o === 'body' ? 0 : o.endsWith('arm') ? 1 : 2), high = kind(p.on!) === kind(q.place.on) ? q.place.high : p.on === 'body' ? Math.max(h / 2 + 0.03, 1.49 - h / 2) : p.on!.endsWith('arm') ? h / 2 - 0.02 : Math.max(h / 2 + 0.03, 1 - h / 2); early(); write(name, { ...q.place, ...p, high } as Place, `spot${name}`); };
  const order = [...all].sort((a, b) => at(b.mid).far - at(a.mid).far);
  return <>
    <svg className="pt-stand" viewBox="0 0 100 100" preserveAspectRatio="none">{order.map((q) => { const i = all.indexOf(q), d = q.line.map((p, k) => { const z = at(p); return `${k ? 'L' : 'M'}${(z.x * 100).toFixed(2)} ${(z.y * 100).toFixed(2)}`; }).join('') + 'Z'; return <path key={q.name} d={d} data-piece={q.title} className={cx(q.name === on && 'is-on')} style={{ '--piece': HUES[i % HUES.length] } as React.CSSProperties} vectorEffect="non-scaling-stroke" role="button" tabIndex={0} aria-label={`Piece ${q.title}`} aria-pressed={q.name === on} onPointerDown={(e) => drag(e, q.name)} onKeyDown={(e) => { const m = e.shiftKey ? 5 : 1, k = ({ ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, 0.01], ArrowDown: [0, -0.01] } as Record<string, [number, number]>)[e.key]; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOn(q.name); } if (!k) return; e.preventDefault(); e.stopPropagation(); setOn(q.name); early(); write(q.name, { ...q.place, turn: q.place.turn + k[0] * m, high: q.place.high + k[1] * m }, 'piecekeys'); }} />; })}</svg>
    <div className="pt-spots" onPointerDown={(e) => e.stopPropagation()}>{chosen ? <><b>{chosen.title}</b>{SPOTS.map(([name, p]) => <button key={name} type="button" className={cx(chosen.place.on === p.on && (p.on !== 'body' || Math.abs(((chosen.place.turn - p.turn! + 540) % 360) - 180) < 8) && 'is-on')} onClick={() => put(chosen.name, p)}>{name}</button>)}<button type="button" title="Where its seams want it to be" onClick={() => { early(); write(chosen.name, undefined, `spot${chosen.name}`); }}>By its seams</button></> : <span>Drag a piece around the body</span>}</div>
  </>;
};

