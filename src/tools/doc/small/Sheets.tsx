import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { IconChevronDown, IconChevronUp, IconSearch } from '@tabler/icons-react';
import { useI18n } from '../../../i18n';
import { cellsOf, usedOf } from '../../../studio/cells';
import type { TableNode } from '../../../studio/model';
import { sheetIn } from '../../../studio/sheet/make';
import { onPage } from '../../media/links';
import type { Sort } from './arranged';
import type { Doc, Field, Page } from './from';
import { Grid } from './Grid';

interface Hit { page: string; r: number; c: number }
/** What the cells of a sheet show, and what was typed into them. */
function said(doc: Doc, page: Page): { r: number; c: number; s: string }[] {
  const full = sheetIn(page) ?? (page.nodes.find((n) => n.type === 'table') as TableNode | undefined); if (!full) return []; const u = usedOf(full), n = { ...full, rows: full.rows.slice(0, u.rows), cols: full.cols.slice(0, u.cols) };
  return onPage(page.id, () => [...cellsOf(n, doc.fields as Field[])]).flatMap(({ r, c, t }) => { const own = full.cells[r]?.[c]?.t ?? ''; return t || own ? [{ r, c, s: `${t}\n${own.startsWith('=') ? '' : own}`.toLocaleLowerCase() }] : []; });
}
/** The sheets of a file with a box to find something in them. It looks in all of them, beginning with the one in view. */
export const Sheets: React.FC<{ doc: Doc; at: Page; tabs: Page[]; onTab: (id: string) => void; q: string; onQ: (s: string) => void; sort?: Sort | null; onSort?: (c: number) => void; names?: number[]; children?: React.ReactNode }> = ({ doc, at, tabs, onTab, q, onQ, sort, onSort, names, children }) => {
  const { t } = useI18n(), want = useDeferredValue(q).trim().toLocaleLowerCase(), had = useRef(new WeakMap<Page, ReturnType<typeof said>>()), [i, setI] = useState(0), shown = useRef(at.id); shown.current = at.id;
  const hits = useMemo<Hit[]>(() => { if (!want) return []; const k = Math.max(0, tabs.findIndex((p) => p.id === shown.current)); return [...tabs.slice(k), ...tabs.slice(0, k)].flatMap((p) => { let l = had.current.get(p); if (!l) had.current.set(p, (l = said(doc, p))); return l.filter((x) => x.s.includes(want)).map(({ r, c }) => ({ page: p.id, r, c })); }); }, [want, doc]);
  const go = (n: number, l = hits) => { if (!l.length) return; const k = (n + l.length) % l.length; setI(k); if (l[k].page !== shown.current) onTab(l[k].page); };
  useEffect(() => { setI(0); go(0, hits); }, [hits]);
  const lit = useMemo(() => new Set(hits.filter((h) => h.page === at.id).map((h) => `${h.r}:${h.c}`)), [hits, at.id]), spot = hits[i]?.page === at.id ? hits[i] : undefined;
  return <>
    <div className="pap-find"><label><IconSearch size={18} /><input type="search" className="input" aria-label={t('q.sh.find')} placeholder={t('q.sh.find')} value={q} onChange={(e) => onQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); go(i + (e.shiftKey ? -1 : 1)); } }} /></label>
      {want && <><span role="status">{hits.length ? t('sm.page-of', { n: i + 1, count: hits.length }) : t('q.sh.none')}</span><button type="button" className="btn-ghost btn-sm" aria-label={t('q.sh.up')} disabled={hits.length < 2} onClick={() => go(i - 1)}><IconChevronUp size={18} /></button><button type="button" className="btn-ghost btn-sm" aria-label={t('q.sh.down')} disabled={hits.length < 2} onClick={() => go(i + 1)}><IconChevronDown size={18} /></button></>}</div>
    {children}
    <Grid key={at.id} doc={doc} page={at} tabs={tabs} onTab={onTab} lit={lit} spot={spot} sort={sort} onSort={onSort} names={names} />
  </>;
};
