import React, { useEffect, useState } from 'react';
import { IconArrowDown, IconArrowUp, IconClick, IconPlayerPlay, IconPresentation, IconTrash } from '@tabler/icons-react';
import { cx } from '../../../ui';
import { boardOf, pagesOf } from '../../../studio/boards';
import { onSlides } from '../../../studio/deck';
import { walk, type Cue, type Node, type Page, type Play, type Show, type Tap } from '../../../studio/model';
import { rekey, seek } from '../../../studio/play';
import { buildsOf, depths, hush, lastTurn, peek, present, rehearse, reorder, type Build } from '../../../studio/present';
import { ARRIVE, actOf, playOf } from '../../../studio/show';
import { curPage, edit, endGesture, get, patch, set, setPage } from '../../../studio/store';
import { menu } from '../../media/Ctx';
import { Choose, Fader, IconButton } from '../../media/kit';
import type { PaneProps } from '../../media/panes';
import { clipOf, clipsHere, nameOf } from '../../../studio/clips';
import { newClip, openClip } from '../../../studio/clipdesk';
import { Nr, Sect, useDoc } from './bits';
import { Check, layersOf, parted } from './clips';

const WAY: Record<keyof Show, string> = { in: 'comes in', loop: 'keeps moving', out: 'leaves' };
const HOW: Record<Cue, string> = { click: 'On a click', with: 'With the one before', after: 'After the one before', layer: 'When a layer is clicked', over: 'When a layer is pointed at' };
const called = (n: Node) => (n.type === 'text' && (!n.name || /^text$/i.test(n.name)) ? n.text.split('\n')[0].slice(0, 32) || 'Text' : n.name || n.type);
const layers = (p: Page): [string, string][] => { const l: [string, string][] = []; walk(p.nodes, (n) => { if (!n.hidden && n.type !== 'adjust') l.unshift([n.id, called(n)]); }); return l; };
/** Writes one movement of one layer. */
const write = (id: string, kind: keyof Show, f: (p: Play) => Play, tag = '') => rekey([id], (n) => (n.show?.[kind] ? { ...n, show: { ...n.show, [kind]: f(n.show[kind]!) } } : n), tag);
/** Sets off a movement by something else, or lets it follow the timeline again. */
function starts(p: Play, on: string, page: Page, own: string): Play { const { on: _o, of, turn, ...rest } = p; void _o; if (on === 'time') { const { wait: _w, apart: _a, times: _t, ...bare } = rest; void _w; void _a; void _t; return bare; } const cue = on as Cue, tied = cue === 'layer' || cue === 'over'; return { ...rest, on: cue, turn: turn ?? lastTurn(page), ...(tied && { of: of ?? own }) }; }
/** When a movement begins: with the timeline, or by a click, another movement or a layer. */
export const Starts: React.FC<{ n: Node; kind: keyof Show; play: Play; /** Changes all chosen layers. */ up: (f: (p: Play, id: string) => Play, tag?: string) => void }> = ({ n, kind, play, up }) => {
  const page = curPage(), deep = n.type === 'text' ? Math.max(0, ...depths(n).map((d) => d ?? 0)) : 0, many = n.type === 'text' && depths(n).filter((d) => d !== null).length > 1;
  return <><Choose label="Begins" value={play.on ?? 'time'} items={[['time', page.time ? 'With the timeline' : 'By itself'], ...(Object.entries(HOW) as [string, string][])]} onChange={(on) => up((p, id) => starts(p, on, page, id))} />
    {(play.on === 'layer' || play.on === 'over') && <Choose label="Layer" value={play.of ?? n.id} items={layers(page).map(([id, name]) => [id, id === n.id ? `${name} (this one)` : name])} onChange={(of) => up((p) => ({ ...p, of }))} />}
    {play.on && <Fader label="Waits" value={play.wait ?? 0} min={0} max={10} step={0.05} digits={2} unit=" s" reset={0} onChange={(wait) => up((p) => ({ ...p, wait: wait || undefined }), 'wait')} />}
    {play.on && kind === 'loop' && <Choose label="Repeats" value={play.times ?? 0} items={[[0, 'Without end'], [1, 'Once'], [2, 'Twice'], ...[3, 4, 5, 10].map((k): [number, string] => [k, `${k} times`])]} onChange={(v) => up((p) => ({ ...p, times: +v || undefined }))} />}
    {play.on && kind !== 'loop' && many && <Choose label="Paragraphs" value={play.apart ?? -1} items={[[-1, 'All together'], [1, deep ? 'One by one, with what is under them' : 'One by one'], ...Array.from({ length: Math.min(deep, 4) }, (_, i): [number, string] => [i + 2, i + 1 === deep ? 'Every line on its own' : `One by one, down to level ${i + 2}`])]} onChange={(v) => up((p) => ({ ...p, apart: +v < 0 ? undefined : +v }))} />}</>;
};
/** What a new movement gets here: on slides it waits for a click, elsewhere it follows the timeline. */
export const fresh = (p: Play, was?: Play): Play => (was ? { ...p, ...(was.on && { on: was.on, of: was.of, wait: was.wait, turn: was.turn, times: was.times, apart: was.apart }) } : onSlides() && !curPage().time ? { ...p, on: 'click', turn: lastTurn(curPage()) } : p);
/** Everything that moves on the page, in the order it is played. */
export const BuildsPane: React.FC<PaneProps> = () => {
  const { page, sel } = useDoc(), l = buildsOf(page), [over, setOver] = useState(-1); useEffect(() => hush, []); if (page.loose) return <p className="ms-note im-none">Movements belong to a page. Select one first.</p>; const show = (b: Build) => { if (page.time) seek(0); peek([b.id], b.kind); }, drop = (b: Build) => rekey([b.id], (n) => { const s = { ...n.show }; delete s[b.kind]; return { ...n, show: Object.keys(s).length ? s : undefined }; });
  return <div className="im-list"><div className="im-listbar"><button type="button" className="im-chip" disabled={!l.length} onClick={rehearse}><IconPlayerPlay size={16} />Try it here</button><button type="button" className="im-chip" onClick={() => present(true)}><IconPresentation size={16} />Present from here</button></div>
    <div className="bd">{l.length ? <ol className="bd-list">{l.map((b, i) => { const at = l[i - 1]?.click !== b.click || !i, how = b.play.on ?? 'with'; return <React.Fragment key={b.id + b.kind}>{at && <li className="bd-head">{b.click === undefined ? 'Set off by a layer' : b.click ? `Click ${b.click}` : 'By itself'}</li>}
      <li className={cx('bd-row', sel.includes(b.id) && 'is-on', over === i && 'is-over')} draggable onDragStart={(e) => { e.dataTransfer.setData('text/x-build', String(i)); e.dataTransfer.effectAllowed = 'move'; }} onDragOver={(e) => { if (e.dataTransfer.types.includes('text/x-build')) { e.preventDefault(); setOver(i); } }} onDragLeave={() => setOver(-1)} onDrop={(e) => { setOver(-1); const k = e.dataTransfer.getData('text/x-build'); if (k) { e.preventDefault(); reorder(page.id, l, +k, i); } }} {...menu(() => [...(Object.entries(HOW) as [Cue, string][]).map(([k, name]) => ({ name, on: b.play.on === k, run: () => write(b.id, b.kind, (p) => starts(p, k, page, b.id)) })), null, { name: 'Show it once', run: () => show(b) }, { name: 'Earlier', off: !i, run: () => reorder(page.id, l, i, i - 1) }, { name: 'Later', off: i === l.length - 1, run: () => reorder(page.id, l, i, i + 1) }, null, { name: 'Remove the movement', bad: true, run: () => drop(b) }], b.name)}>
        <button type="button" onClick={() => { set({ sel: [b.id], mask: null }); show(b); }}><i className={`is-${b.kind}`} /><span><b>{b.name || 'Layer'}</b><small>{WAY[b.kind]}: {actOf(b.play.id, b.kind)?.name ?? b.play.id}{how === 'after' ? ', after the one before' : how === 'with' && b.play.on ? ', with the one before' : ''}{b.play.apart !== undefined ? ', by paragraph' : ''}{b.play.wait ? `, waits ${+b.play.wait.toFixed(2)} s` : ''}</small></span></button>
        <IconButton tip="Earlier" disabled={!i} onClick={() => reorder(page.id, l, i, i - 1)}><IconArrowUp size={15} /></IconButton><IconButton tip="Later" disabled={i === l.length - 1} onClick={() => reorder(page.id, l, i, i + 1)}><IconArrowDown size={15} /></IconButton><IconButton tip="Remove" onClick={() => drop(b)}><IconTrash size={15} /></IconButton></li></React.Fragment>; })}</ol> : <p className="ms-note im-none">Nothing is set off by a click yet. Select a layer, give it a movement under Movements, and choose when it begins.</p>}<PageShow /></div></div>;
};
/** How a page comes up while presenting, how long it stays, and what one wants to say. */
export const PageShow: React.FC = () => {
  const { page } = useDoc(), up = (p: Partial<Page>, tag = '') => edit((d) => setPage(d, page.id, (q) => ({ ...q, ...p })), tag), e = page.enter, mates = pagesOf(get().doc, boardOf(get().doc, page.id)?.id).filter((p) => !p.loose), PICK = ['fade', 'right', 'left', 'rise', 'sink', 'zoom', 'zoom-out', 'wipe', 'open', 'split-x', 'flip', 'door', 'blur', 'spin', 'roll', 'explode', 'static', 'glitch', 'fold', 'swing-in'];
  const list = ARRIVE.filter((a) => PICK.includes(a.id) || a.id === e?.id).sort((a, b) => PICK.indexOf(a.id) - PICK.indexOf(b.id));
  return <Sect name="While presenting"><Choose label="Comes up" value={e?.id ?? ''} items={[['', 'At once'], ...list.map((a): [string, string] => [a.id, a.name])]} onChange={(id) => up({ enter: id ? { ...playOf(actOf(id, 'in')!), by: 'whole', gap: 0, long: e?.long ?? 0.6 } : undefined })} />
    {e && <><Fader label="Length" value={e.long} min={0.1} max={4} step={0.05} digits={2} unit=" s" reset={0.6} onChange={(long) => up({ enter: { ...e, long } }, 'enter')} />{mates.length > 1 && <button type="button" className="im-chip" onClick={() => { const s = new Set(mates.map((p) => p.id)); edit((d) => ({ ...d, pages: d.pages.map((p) => (s.has(p.id) ? { ...p, enter: e } : p)) })); }}>The same on all {mates.length}</button>}</>}
    <label className="ms-line"><span>Goes on by itself</span><input type="checkbox" checked={page.stay !== undefined} onChange={(x) => up({ stay: x.target.checked ? 5 : undefined })} /></label>{page.stay !== undefined && <Fader label="After" value={page.stay} min={0} max={60} step={0.5} digits={1} unit=" s" reset={5} onChange={(stay) => up({ stay }, 'stay')} />}
    <label className="ms-line"><span>Leave it out</span><input type="checkbox" checked={!!page.skip} onChange={(x) => up({ skip: x.target.checked || undefined })} /></label>
    <textarea className="ms-field" aria-label="Notes" rows={4} placeholder="Notes for the one who speaks" value={page.notes ?? ''} onChange={(x) => up({ notes: x.target.value || undefined }, 'notes')} onBlur={endGesture} onKeyDown={(x) => x.stopPropagation()} /></Sect>;
};
/** Which clip a click plays, and how it gets along with those that run. */
const ClipTap: React.FC<{ t: Tap; to: (t: Tap) => void }> = ({ t, to }) => {
  const { doc: d, page: p } = useDoc(), c = clipOf(d, t.to), [here, others] = parted(d, p), up = (x: Partial<Tap>) => { const o = { ...t, ...x }; for (const k of Object.keys(o) as (keyof Tap)[]) if (o[k] === undefined || o[k] === false) delete o[k]; to(o); };
  return <><Choose label="Clip" value={c ? c.id : ''} items={[...(c ? [] : [['', 'Choose one'] as [string, string]]), ...here.map((x): [string, string] => [x.id, x.name]), ...others.map((x): [string, string] => [x.id, `${x.name}, from another page`]), ['new', 'New clip']]} onChange={(v) => { const id = v === 'new' ? newClip() : v; if (id) up({ to: id, on: undefined }); }} />
    {c?.tracks.length === 1 && <Choose label="Moves" value={t.on ?? ''} items={[['', 'The layer of the clip'], ...layersOf(p).map((n): [string, string] => [n.id, nameOf(n)])]} onChange={(v) => up({ on: v || undefined })} />}
    <Check label="Override" tip="Begins at once and takes over the layers it moves. Without it, it waits until they are done." on={!!t.over} onChange={(v) => up({ over: v })} />
    <Check label="Backwards" tip="Runs from the end to where it began" on={!!t.rev} onChange={(v) => up({ rev: v, again: undefined })} />
    {!c?.loop && <Check label="From the beginning" tip="Goes back to where it first began, then plays" on={t.again !== undefined} onChange={(v) => up({ again: v ? 0.3 : undefined, rev: undefined })} />}{!c?.loop && t.again !== undefined && <Nr label="Way back" unit=" s" tip="How long the way back to the beginning takes" value={t.again} min={0} max={30} step={0.1} onChange={(again) => up({ again })} />}
    {c && p.open !== c.id && <button type="button" className="ms-btn" onClick={() => openClip(c.id)}>Show it in the timeline</button>}</>;
};
/** What a click on the layer does while presenting. */
export const ClickSect: React.FC<{ n: Node }> = ({ n }) => {
  const t = n.tap, d = get().doc, to = (tap?: Tap) => patch(get().sel, { tap }), pages = pagesOf(d, boardOf(d, get().page)?.id).filter((p) => !p.loose), far = t?.do === 'page' && !pages.some((p) => p.id === t.to) ? d.pages.find((p) => p.id === t.to) : undefined;
  return <Sect name="When clicked" shut={!t} end={t && <IconClick size={15} />}><Choose label="Does" value={t?.do ?? ''} items={[['', 'Nothing of its own'], ['next', 'Goes on'], ['back', 'Goes back'], ['first', 'To the first page'], ['last', 'To the last page'], ['page', 'To a page'], ['again', 'To the page before'], ['link', 'Opens a link'], ['clip', 'Plays a clip'], ['end', 'Ends the show']]} onChange={(v) => { if (v === 'clip') { const p = curPage(), l = clipsHere(d, p), id = (l.find((c) => c.id !== p.arrive) ?? l[0] ?? d.clips?.[0])?.id ?? newClip(); if (id) to({ do: 'clip', to: id }); return; } to(v ? { do: v as Tap['do'], ...(v === 'page' && { to: pages[0]?.id }), ...(v === 'link' && { to: 'https://' }) } : undefined); }} />
    {t?.do === 'clip' && <ClipTap t={t} to={to} />}
    {t?.do === 'page' && <Choose label="Page" value={t.to ?? ''} items={[...pages, ...(far ? [far] : [])].map((p, i): [string, string] => [p.id, `${i + 1}. ${p.name}`])} onChange={(v) => to({ do: 'page', to: v })} />}
    {t?.do === 'link' && <><input className="ms-field" type="url" aria-label="Address" placeholder="https://" value={t.to ?? ''} spellCheck={false} onChange={(e) => patch(get().sel, { tap: { do: 'link', to: e.target.value } }, 'tap')} onBlur={endGesture} onKeyDown={(e) => e.stopPropagation()} />{!!t.to && !/^(https?:\/\/.|mailto:.)/i.test(t.to) && <p className="ms-note is-bad">Begin with https:// or mailto:</p>}</>}
    {t && <p className="ms-note">Works while presenting.</p>}</Sect>;
};
