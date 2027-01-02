import React, { useEffect, useRef, useState } from 'react';
import { IconArrowBackUp, IconArrowForwardUp, IconArrowsMaximize, IconArrowsMinimize, IconX } from '@tabler/icons-react';
import { useI18n } from '../../i18n';
import { cx } from '../../ui';
import { IconButton, clamp, useSize } from './kit';
import { HomeMenu } from './HomeMenu';
import { Slot, type View } from './Phone';
import type { Editor } from './panes';

/** A phone on its side: the picture in the middle, the actions in a narrow column on the left, the tools on the right and the timeline over the full width below. An editor opens in place of the tools; a `big` one takes the full height. The edge above the timeline can be dragged. */
export const Sideways: React.FC<{ editors: Record<string, Editor>; view: View; main: string; line: string; open: string; onClose: () => void; big: boolean; undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean; /** The row above the tools. */ head: React.ReactNode; keys: React.ReactNode; /** Stays under an open editor. */ strip?: React.ReactNode; /** The slider in hand, over the timeline while an editor is open. */ now?: React.ReactNode; /** A slim timeline for an editor that fills the screen. */ slim?: React.ReactNode; /** Before the tools of the open editor. */ crumb?: React.ReactNode }> = ({ editors, view, main, line, open, onClose, big, undo, redo, canUndo, canRedo, head, keys, strip, now, slim, crumb }) => {
  const { t } = useI18n(), box = useRef<HTMLDivElement>(null), low = useRef<HTMLDivElement>(null), from = useRef<{ y: number; share: number } | null>(null), [share, setShare] = useState(0.56), [full, setFull] = useState(false), whole = full && !!open;
  const roomy = !!editors[open]?.full; useEffect(() => { if (roomy) setFull(true); }, [open, roomy]);
  const { w, h } = useSize(low), L = editors[line], props = view(line, w, h), put = (v: number) => setShare(clamp(v, 0.36, 0.76)), drop = () => { from.current = null; };
  return (
    <div ref={box} className={cx('sw', big && !!open && 'is-big', whole && 'is-full')} style={{ '--top': `${share * 100}%` } as React.CSSProperties}>
      <div className="sw-acts" role="toolbar" aria-label="Edit" aria-orientation="vertical">
        <HomeMenu />
        <IconButton tip={t('daw.undo')} disabled={!canUndo} onClick={undo}><IconArrowBackUp size={20} /></IconButton><IconButton tip={t('daw.redo')} disabled={!canRedo} onClick={redo}><IconArrowForwardUp size={20} /></IconButton>
        {L.Head && <L.Head {...props} />}
      </div>
      {!whole && <section className="sw-main" aria-label={editors[main].name}><Slot id={main} editor={editors[main]} view={view} bare /></section>}
      <section className="sw-side" aria-label={open ? editors[open].name : 'Tools'}>
        {whole && !roomy && slim}{open ? <><Slot key={open} id={open} editor={editors[open]} view={view} crumb={crumb}><IconButton tip={whole ? 'Smaller' : 'Fill the screen'} onClick={() => setFull(!full)}>{whole ? <IconArrowsMinimize size={18} /> : <IconArrowsMaximize size={18} />}</IconButton><IconButton tip="Close" onClick={() => { setFull(false); onClose(); }}><IconX size={20} /></IconButton></Slot>{strip && <nav className="ms-keys sw-strip" aria-label="Tools">{strip}</nav>}</>
          : <><header>{head}</header><nav className="ms-keys sw-keys" aria-label="Tools">{keys}</nav></>}
      </section>
      {!whole && <div className="sw-pull" role="separator" tabIndex={0} aria-label="Resize" aria-orientation="horizontal" aria-valuemin={36} aria-valuemax={76} aria-valuenow={Math.round(share * 100)}
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = { y: e.clientY, share }; }} onPointerMove={(e) => { const f = from.current, r = box.current?.getBoundingClientRect(); if (f && r) put(f.share + (e.clientY - f.y) / r.height); }} onPointerUp={drop} onPointerCancel={drop} onDoubleClick={() => put(0.56)}
          onKeyDown={(e) => { const by = { ArrowUp: -0.05, ArrowDown: 0.05 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); put(share + by); } }}><i /></div>}
      <section className="sw-line" aria-label={L.name} hidden={whole}>
        {open && now}<div ref={low} className="pn-body"><L.Body {...props} /></div>
      </section>
    </div>
  );
};
