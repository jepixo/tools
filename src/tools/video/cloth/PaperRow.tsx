import React from 'react';
import { IconNeedleThread, IconScissors } from '@tabler/icons-react';
import { Select } from '../../media/Select';
import type { ColourNode } from '../nodes';
import type { Asset } from '../model';
import './table.css';
import { patternIn, patternsOf, type Dot, type Own } from './own';

/* What a Pattern node shows of the canvas it points at: the pieces as they lie there. Nothing of it is in the player before a simulation makes use of it. */

const curve = (l: Dot[]) => l.map((p, i) => { const q = l[(i + l.length - 1) % l.length], bent = q.ox !== undefined || p.ix !== undefined, r = (v: number) => v.toFixed(1); return !i ? `M${r(p.x)} ${r(p.y)}` : bent ? `C${r(q.ox ?? q.x)} ${r(q.oy ?? q.y)} ${r(p.ix ?? p.x)} ${r(p.iy ?? p.y)} ${r(p.x)} ${r(p.y)}` : `L${r(p.x)} ${r(p.y)}`; }).join('') + (() => { const a = l[0], z = l[l.length - 1]; return z.ox !== undefined || a.ix !== undefined ? `C${z.ox ?? z.x} ${z.oy ?? z.y} ${a.ix ?? a.x} ${a.iy ?? a.y} ${a.x} ${a.y}Z` : 'Z'; })();
const Sheet: React.FC<{ own: Own }> = ({ own }) => { const all = own.parts.flatMap((p) => p.lines[0]?.pts ?? []), xs = all.map((p) => p.x), ys = all.map((p) => p.y), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x || 1, h = Math.max(...ys) - y || 1, m = Math.max(w, h) * 0.04; return <svg viewBox={`${x - m} ${y - m} ${w + 2 * m} ${h + 2 * m}`} aria-hidden="true">{own.parts.map((p) => <path key={p.name} d={p.lines.map((l) => curve(l.pts)).join('')} fillRule="evenodd" vectorEffect="non-scaling-stroke" />)}</svg>; };
const more = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

export const PaperRow: React.FC<{ n: ColourNode; assets: Asset[]; open: (how?: string, calm?: boolean) => void }> = ({ n, assets, open }) => {
  const l = patternsOf(assets), now = n.asset ? `${n.asset}|${n.say?.page ?? ''}` : '', got = patternIn(n), own = got === 'empty' ? undefined : got;
  return <><label className="nr-pick"><span>Canvas</span><Select<string> label="Canvas" value={l.some((p) => `${p.asset}|${p.page}` === now) ? now : ''} items={[...(now ? [] : [['', 'None yet'] as const]), ...l.map((p) => [`${p.asset}|${p.page}`, p.name] as const), ['new', 'New, empty'], ['tunic', 'New, from a tunic'], ['gown', 'New, from a dress'], ['jeans', 'New, from jeans'], ['jacket', 'New, from a jacket']]} onChange={(v) => { if (v) open(v, v.includes('|')); }} /></label>
    <button type="button" className="ct-sheet" title="Open the pattern" aria-label="Open the pattern" onClick={() => open()}>{own?.parts.length ? <Sheet own={own} /> : <span><IconScissors size={20} />{n.asset ? 'Nothing drawn yet' : 'Draw a pattern'}</span>}</button>
    <p className="ct-count">{own?.parts.length ? <><IconNeedleThread size={13} />{more(own.parts.length, 'piece')}, {more(own.seams.length, 'seam')}</> : 'Pieces and seams show here'}</p></>;
};
