import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../../i18n';
import { cellsOf, indexAt, joinAt, startsOf, usedOf } from '../../../studio/cells';
import { family } from '../../../studio/fonts';
import { boxOf, type TableNode } from '../../../studio/model';
import { rasterNodes } from '../../../studio/render';
import { colName } from '../../../studio/sheet/formula';
import { sheetIn } from '../../../studio/sheet/make';
import { onPage } from '../../media/links';
import type { Sort } from './arranged';
import type { Doc, Field, Node, Page } from './from';

const K = 4 / 3, SIDE = 46, HEAD = 24;
/** A chart or picture that lies on the sheet. */
const Thing: React.FC<{ node: Node; doc: Doc }> = ({ node, doc }) => { const own = useRef<HTMLDivElement>(null), b = boxOf(node); useEffect(() => { try { own.current!.replaceChildren(rasterNodes([node], doc.fields, 2).canvas); } catch (e) { console.warn(e); } }, [node]); return <div ref={own} className="pap-thing" style={{ left: b.x * K + SIDE, top: b.y * K + HEAD, width: b.w * K, height: b.h * K }} />; };

/** A spreadsheet to look at: only the cells in view exist, so a very large one is as quick as a small one. */
export const Grid: React.FC<{ doc: Doc; page: Page; tabs: Page[]; onTab: (id: string) => void; /** The cells that hold what is looked for, and the one it stands at. */ lit?: Set<string>; spot?: { r: number; c: number }; sort?: Sort | null; onSort?: (c: number) => void; /** The number each row had before it was moved. */ names?: number[] }> = ({ doc, page, tabs, onTab, lit, spot: found, sort, onSort, names }) => {
  const { t } = useI18n(), box = useRef<HTMLDivElement>(null), full = sheetIn(page) ?? (page.nodes.find((n) => n.type === 'table') as TableNode | undefined), [view, setView] = useState({ x: 0, y: 0, w: 900, h: 460 }), [on, setOn] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const n = useMemo(() => { if (!full) return null; const u = usedOf(full), rows = Math.min(full.rows.length, u.rows + 12), cols = Math.min(full.cols.length, u.cols + 6); return { ...full, rows: full.rows.slice(0, rows), cols: full.cols.slice(0, cols) }; }, [full]);
  const look = () => { const b = box.current; if (b) setView({ x: b.scrollLeft / K, y: b.scrollTop / K, w: b.clientWidth / K, h: b.clientHeight / K }); };
  useEffect(() => { const o = new ResizeObserver(look); o.observe(box.current!); return () => o.disconnect(); }, []);
  const cells = useMemo(() => (n ? onPage(page.id, () => [...cellsOf(n, doc.fields as Field[], view)]) : []), [n, view, doc]);
  const goTo = useRef<(r: number, c: number) => void>(() => undefined); useEffect(() => { if (found) goTo.current(found.r, found.c); }, [found]);
  if (!n) return null; const X = startsOf(n.cols), Y = startsOf(n.rows), c0 = indexAt(n.cols, view.x), c1 = indexAt(n.cols, view.x + view.w), r0 = indexAt(n.rows, view.y), r1 = indexAt(n.rows, view.y + view.h), W = X[n.cols.length] * K, H = Y[n.rows.length] * K, own = n.cells[on.r]?.[on.c]?.t ?? '', shows = cells.find((p) => p.r === on.r && p.c === on.c)?.t ?? '';
  const pick = (r: number, c: number) => { const j = joinAt(n, r, c); const [R, C] = j ?? [r, c]; setOn({ r: R, c: C }); };
  const move = (dr: number, dc: number) => { const r = Math.max(0, Math.min(n.rows.length - 1, on.r + dr)), c = Math.max(0, Math.min(n.cols.length - 1, on.c + dc)), b = box.current!; pick(r, c); const x = X[c] * K, y = Y[r] * K; if (x < b.scrollLeft) b.scrollLeft = x; else if (x + n.cols[c] * K + SIDE > b.scrollLeft + b.clientWidth) b.scrollLeft = x + n.cols[c] * K + SIDE - b.clientWidth; if (y < b.scrollTop) b.scrollTop = y; else if (y + n.rows[r] * K + HEAD > b.scrollTop + b.clientHeight) b.scrollTop = y + n.rows[r] * K + HEAD - b.clientHeight; };
  goTo.current = (r, c) => { const b = box.current; if (!b) return; pick(r, c); const x = X[c] * K, y = Y[r] * K, w = n.cols[c] * K, h = n.rows[r] * K; if (x < b.scrollLeft || x + w + SIDE > b.scrollLeft + b.clientWidth) b.scrollLeft = Math.max(0, x - 40); if (y < b.scrollTop || y + h + HEAD > b.scrollTop + b.clientHeight) b.scrollTop = Math.max(0, y - b.clientHeight / 2 + HEAD); };
  const spot = joinAt(n, on.r, on.c) ?? [on.r, on.c, 1, 1];
  return (
    <div className="pap-view">
      <div className="pap-bar pap-formula"><b>{colName(on.c)}{(names?.[on.r] ?? on.r) + 1}</b><output aria-label={t('sm.in-the-cell')}>{own.startsWith('=') ? `${own}  →  ${shows}` : own}</output></div>
      <div ref={box} className="pap-grid" tabIndex={0} role="grid" aria-label={page.name} aria-rowcount={n.rows.length} aria-colcount={n.cols.length} onScroll={look}
        onKeyDown={(e) => { const by = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], PageDown: [20, 0], PageUp: [-20, 0], Tab: [0, 0] } as Record<string, [number, number]>)[e.key]; if (by && e.key !== 'Tab') { e.preventDefault(); move(...by); } }}
        onClick={(e) => { if (getSelection()?.toString()) return; const b = box.current!.getBoundingClientRect(), x = (e.clientX - b.left - SIDE + box.current!.scrollLeft) / K, y = (e.clientY - b.top - HEAD + box.current!.scrollTop) / K; if (x >= 0 && y >= 0) pick(indexAt(n.rows, y), indexAt(n.cols, x)); }}>
        <div className="pap-all" style={{ width: W + SIDE, height: H + HEAD }}>
          <div className="pap-cols" style={{ width: W + SIDE }}><i className="pap-corner" />{Array.from({ length: c1 - c0 + 1 }, (_, i) => c0 + i).map((c) => n.cols[c] > 0 && <span key={c} style={{ left: X[c] * K + SIDE, width: n.cols[c] * K }}>{onSort ? <button type="button" aria-label={t('q.sh.sort', { name: colName(c) })} aria-pressed={sort?.c === c} onClick={(e) => { e.stopPropagation(); onSort(c); }}>{colName(c)}{sort?.c === c && (sort.down ? ' ↓' : ' ↑')}</button> : colName(c)}</span>)}</div>
          <div className="pap-rows" style={{ height: H }}>{Array.from({ length: r1 - r0 + 1 }, (_, i) => r0 + i).map((r) => n.rows[r] > 0 && <span key={r} style={{ top: Y[r] * K, height: n.rows[r] * K }}>{(names?.[r] ?? (names ? null : r)) === null ? '' : (names?.[r] ?? r) + 1}</span>)}</div>
          <div className="pap-lines" aria-hidden style={{ left: SIDE, top: HEAD }}>{Array.from({ length: c1 - c0 + 1 }, (_, i) => c0 + i).map((c) => <u key={`c${c}`} style={{ left: X[c + 1] * K - 1, top: view.y * K, width: 1, height: Math.min(H - view.y * K, view.h * K) }} />)}{Array.from({ length: r1 - r0 + 1 }, (_, i) => r0 + i).map((r) => <u key={`r${r}`} style={{ top: Y[r + 1] * K - 1, left: view.x * K, height: 1, width: Math.min(W - view.x * K, view.w * K) }} />)}</div>
          {cells.map((p) => { const s = p.s, side = (i: number) => { const e = p.edge?.[i]; if (!e) return undefined; const q = e.split(' '); return `${Math.max(1, (+q[0] || 1) * K)}px ${q[1] === 'dash' ? 'dashed' : q[1] === 'dot' ? 'dotted' : 'solid'} ${q[q.length - 1]}`; };
            return <div key={`${p.r}:${p.c}`} role="gridcell" aria-rowindex={p.r + 1} aria-colindex={p.c + 1} data-lit={lit?.has(`${p.r}:${p.c}`) || undefined} style={{ left: p.box.x * K + SIDE, top: p.box.y * K + HEAD, width: p.box.w * K, height: p.box.h * K, background: s.bg ?? (p.clip !== p.box ? undefined : p.t && joinAt(n, p.r, p.c) ? '#fff' : undefined), color: s.color, font: `${s.italic ? 'italic ' : ''}${s.weight} ${s.size * K}px/${s.line} ${family(s.font).css}`, textDecoration: [s.underline && 'underline', s.strike && 'line-through'].filter(Boolean).join(' ') || undefined, textAlign: s.align as 'left', justifyContent: s.valign === 'top' ? 'flex-start' : s.valign === 'middle' ? 'center' : 'flex-end', borderTop: side(0), borderRight: side(1), borderBottom: side(2), borderLeft: side(3) }}>
              {p.bar && <i className="pap-fill" style={{ left: (p.bar.x - p.box.x) * K, top: (p.bar.y - p.box.y) * K, width: p.bar.w * K, height: p.bar.h * K, background: p.bar.color }} />}
              {p.t && <span style={{ marginLeft: Math.min(0, (p.clip.x - p.box.x) * K), width: p.clip !== p.box ? p.clip.w * K : undefined, whiteSpace: n.cells[p.r]?.[p.c]?.wrap || p.t.includes('\n') ? 'pre-wrap' : 'pre', paddingLeft: (n.pad + (n.cells[p.r]?.[p.c]?.indent ?? 0) * 7) * K }}>{p.t}</span>}</div>; })}
          {page.nodes.filter((x) => x !== full && !x.hidden && x.type !== 'adjust').map((x) => <Thing key={x.id} node={x} doc={doc} />)}
          <div className="pap-on" style={{ left: X[spot[1]] * K + SIDE, top: Y[spot[0]] * K + HEAD, width: (X[spot[1] + spot[3]] - X[spot[1]]) * K, height: (Y[spot[0] + spot[2]] - Y[spot[0]]) * K }} />
        </div>
      </div>
      {tabs.length > 1 && <div className="pap-tabs" role="tablist">{tabs.map((p) => <button key={p.id} type="button" role="tab" aria-selected={p === page} onClick={() => onTab(p.id)}>{p.name}</button>)}</div>}
    </div>
  );
};
