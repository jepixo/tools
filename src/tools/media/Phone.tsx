import React, { useEffect, useRef, useState } from 'react';
import { IconArrowsMaximize, IconArrowsMinimize, IconX } from '@tabler/icons-react';
import { cx } from '../../ui';
import { IconButton, UndoKeys, clamp, useSize } from './kit';
import type { Editor, PaneProps } from './panes';

export type View = (id: string, w: number, h: number) => PaneProps;

/** One editor with its tools in a row above it. It is told its real size, as a panel is. */
export const Slot: React.FC<{ id: string; editor: Editor; view: View; bare?: boolean; /** What stands before its tools: the way back. */ crumb?: React.ReactNode; children?: React.ReactNode }> = ({ id, editor: E, view, bare, crumb, children }) => {
  const body = useRef<HTMLDivElement>(null), { w, h } = useSize(body), props = view(id, w, h);
  return <>
    {!bare && <div className={cx('pn-head pn-phonebar', E.own)}>{crumb}<div className="pn-tools">{E.Head ? <E.Head {...props} /> : <b>{E.name}</b>}</div>{children}</div>}
    <div ref={body} className={cx('pn-body', E.own)}><E.Body {...props} /></div>
  </>;
};

/** On a phone the main editor stays in view and one more opens beside it: below when upright, to the right when lying down. Its edge can be dragged. `rest` is what is there when nothing else is open. */
export const PhoneStage: React.FC<{ editors: Record<string, Editor>; open: string; onClose: () => void; view: View; wide: boolean; main?: string; bare?: boolean; rest?: string; first?: { x: number; y: number }; /** A slim timeline that stays while another panel is open. */ line?: React.ReactNode; /** Before the tools of the open panel. */ crumb?: React.ReactNode }> = ({ editors, open: asked, onClose, view, wide, main = 'tracks', bare, rest = '', first = { x: 0.6, y: 0.56 }, line, crumb }) => {
  const box = useRef<HTMLDivElement>(null), from = useRef<{ at: number; share: number } | null>(null), [shares, setShares] = useState(first), [full, setFull] = useState(false);
  const open = asked || rest, only = open === rest, axis = wide ? 'x' : 'y', share = shares[axis], big = full && !!open, put = (v: number) => setShares((s) => ({ ...s, [axis]: v }));
  const roomy = !!editors[asked]?.full; useEffect(() => { if (roomy) setFull(true); }, [asked, roomy]);
  const at = (e: React.PointerEvent) => (wide ? e.clientX : e.clientY);
  const drop = () => { if (!from.current) return; from.current = null; if (share < 0.25 && !only) { onClose(); put(first[axis]); } else if (share > 0.88) { setFull(true); put(first[axis]); } else put(clamp(share, 0.34, 0.8)); };
  return (
    <div ref={box} className={cx('pn-phone', wide && 'is-wide', big && 'is-full')}>
      {!big && <section className="pn-slot"><Slot id={main} editor={editors[main]} view={view} bare={bare} /></section>}
      {!only && line}
      {open && <div className="pn-pull" role="separator" tabIndex={0} aria-label="Resize" aria-orientation={wide ? 'vertical' : 'horizontal'} aria-valuemin={34} aria-valuemax={80} aria-valuenow={Math.round((big ? 0.8 : share) * 100)}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { at: at(e), share: big ? 1 : share }; }}
          onPointerMove={(e) => { const f = from.current, r = box.current?.getBoundingClientRect(); if (!f || !r) return; const v = clamp(f.share + (f.at - at(e)) / (wide ? r.width : r.height), 0.1, 1); if (big) { if (v > 0.92) return; setFull(false); } put(v); }}
          onPointerUp={drop} onPointerCancel={drop}
          onKeyDown={(e) => { const by = { ArrowUp: 0.05, ArrowLeft: 0.05, ArrowDown: -0.05, ArrowRight: -0.05 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); setFull(false); put(clamp(share + by, 0.34, 0.8)); } }}><i /></div>}
      {open && <section className="pn-slot is-open" aria-label={editors[open].name} style={big ? { flex: 1 } : { flex: `0 0 calc(${share * 100}% - 10px)` }}>
        <Slot key={open} id={open} editor={editors[open]} view={view} crumb={crumb}>
          {!only && !line && (bare ? open !== 'au.tracks' : big) && <UndoKeys />}<IconButton tip={big ? `Show the ${editors[main].name.toLowerCase()}` : 'Fill the screen'} onClick={() => setFull(!big)}>{big ? <IconArrowsMinimize size={18} /> : <IconArrowsMaximize size={18} />}</IconButton>
          {!only && <IconButton tip="Close" onClick={() => { setFull(false); onClose(); }}><IconX size={20} /></IconButton>}
        </Slot>
      </section>}
    </div>
  );
};
