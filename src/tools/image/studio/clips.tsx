import React from 'react';
import { IconCopy, IconPlus, IconTarget, IconTrash } from '@tabler/icons-react';
import { cx } from '../../../ui';
import { openMenu, type Acts } from '../../media/Ctx';
import { Pop } from '../../media/panes';
import { clipOf, clipsHere, nameOf, usesOf } from '../../../studio/clips';
import { assign, dropClip, dropTrack, nameClip, newClip, openClip, ownClip, setArrive } from '../../../studio/clipdesk';
import { walk, type Clip, type Doc, type Node, type Page, type Track } from '../../../studio/model';
import { endGesture, get } from '../../../studio/store';
import { useDoc } from './bits';

/* The clips of a page, as the Timeline and the settings of a layer offer them. */
export const Check: React.FC<{ label: string; on: boolean; tip?: string; off?: boolean; onChange: (v: boolean) => void }> = ({ label, on, tip, off, onChange }) => <label className="tl-check" data-tip={tip}><input type="checkbox" checked={on} disabled={off} onChange={(e) => onChange(e.target.checked)} />{label}</label>;
export const parted = (d: Doc, p: Page): [here: Clip[], others: Clip[]] => { const here = clipsHere(d, p); return [here, (d.clips ?? []).filter((c) => !here.includes(c))]; };
const places = (d: Doc, c: Clip, p: Page) => { const n = usesOf(d, c.id); return p.arrive === c.id ? 'as it appears' : n ? `${n} ${n === 1 ? 'place' : 'places'}` : 'not used'; };

/** Everything that can be done with the open clip and the others. */
export const clipMenu = (): Acts => { const { doc: d, page: id } = get(), p = d.pages.find((x) => x.id === id)!, c = clipOf(d, p.open), [here, others] = parted(d, p), one = (x: Clip) => ({ name: x.name, on: x.id === c?.id, run: () => openClip(x.id) }); return [...here.map(one), others.length > 0 && { name: 'From other pages', more: () => others.map(one) }, null, { name: 'New clip', run: () => { newClip(); } }, ...(c ? [{ name: 'Plays when the page appears', on: p.arrive === c.id, run: () => setArrive(p.arrive !== c.id) }, { name: 'Make its own copy', run: () => ownClip(c.id) }, null, { name: 'Delete the clip', bad: true, run: () => dropClip(c.id) }] : [])]; };
const List: React.FC<{ l: Clip[]; d: Doc; p: Page; shut: () => void }> = ({ l, d, p, shut }) => <>{l.map((c) => <button key={c.id} type="button" className={cx('tl-clip', p.open === c.id && 'is-on')} aria-pressed={p.open === c.id} onClick={() => { openClip(c.id); shut(); }}><span>{c.name}</span><small>{places(d, c, p)}</small></button>)}</>;
export const ClipPop: React.FC<{ className: string; button: React.ReactNode }> = ({ className, button }) => {
  const { doc: d, page: p } = useDoc(), c = clipOf(d, p.open), [here, others] = parted(d, p);
  return <Pop tip="Clips" className={className} button={button}>{(shut) => <div className="tl-list tl-clips">
    {c && <><input className="ms-field" aria-label="Name of the clip" value={c.name} spellCheck={false} onChange={(e) => nameClip(c.id, e.target.value)} onBlur={() => { if (!c.name.trim()) nameClip(c.id, 'Clip'); endGesture(); }} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') e.currentTarget.blur(); }} /><Check label="Plays when the page appears" on={p.arrive === c.id} onChange={setArrive} /></>}
    {here.length > 0 && <h4>On this page</h4>}<List l={here} d={d} p={p} shut={shut} />{others.length > 0 && <h4>From other pages</h4>}<List l={others} d={d} p={p} shut={shut} />
    <div className="tl-acts"><button type="button" onClick={() => { newClip(); shut(); }}><IconPlus size={16} />New clip</button>{c && <><button type="button" data-tip="A clip of its own for this page, so that changes stay here" onClick={() => ownClip(c.id)}><IconCopy size={16} />Make its own copy</button><button type="button" className="is-bad" onClick={() => { dropClip(c.id); shut(); }}><IconTrash size={16} />Delete the clip</button></>}</div></div>}</Pop>;
};

export const layersOf = (p: Page): Node[] => { const l: Node[] = []; walk(p.nodes, (n) => { l.push(n); }); return l; };
/** A track that moves nothing on this page, and the way to give it a layer. */
export const LooseTrack: React.FC<{ t: Track; page: Page; side: number }> = ({ t, page, side }) => {
  const out = page.fit?.[page.open!]?.[t.id] === '', acts = (): Acts => ['Moves the layer', ...layersOf(page).slice(0, 60).map((n) => ({ name: nameOf(n), run: () => assign(t.id, n.id) })), null, { name: 'Leave it out on this page', on: out, run: () => assign(t.id, out ? undefined : '') }, { name: 'Delete the track', bad: true, run: () => dropTrack(t.id) }];
  return <div className="tl-row is-loose" onContextMenu={(e) => openMenu(e, acts(), t.name)}><div className="tl-name" style={{ width: side, paddingLeft: 26 }}><span>{t.name}</span><button type="button" className="tl-here" aria-label={`${t.name}: choose a layer`} data-tip={out ? 'Left out on this page' : 'No layer here has this name. Choose one.'} onClick={(e) => openMenu(e, acts(), t.name)}><IconTarget size={14} /></button></div></div>;
};
