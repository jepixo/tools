import React, { useContext } from 'react';
import { find, spin, unionBox, type Page } from '../../../studio/model';
import { CrowdContext, hue, near, usePeers } from '../../media/Others';

/** A line around what the others have selected on this page. */
export const Others: React.FC<{ w: { X: (x: number) => number; Y: (y: number) => number; page: Page } }> = ({ w: { X, Y, page } }) => {
  const c = useContext(CrowdContext), l = near(usePeers(c?.crowd), page.id);
  if (!l.some((p) => p.sel?.length)) return null;
  return <svg className="im-others" aria-hidden="true">{l.flatMap((p) => (p.sel ?? []).map((id) => {
    const n = find(page.nodes, id); if (!n) return null; const r = n.type === 'group' ? unionBox(n.kids) : n, turn = n.type === 'group' ? 0 : n.rot;
    const at = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]].map(([x, y]) => spin(x, y, r.x + r.w / 2, r.y + r.h / 2, turn));
    return <polygon key={p.id + id} className="im-other" points={at.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ')} style={{ fill: 'none', stroke: hue(p), strokeWidth: 2, pointerEvents: 'none' }} />;
  }))}</svg>;
};
