import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IconMovie, IconArrowsLeftRight, IconChevronRight, IconKeyframes, IconLetterT, IconMusic, IconPlus, IconSitemap, IconSparkles, IconStack2, IconVolume, IconVolumeOff, IconVideoPlus } from '@tabler/icons-react';
import { cx } from '../../ui';
import { Others } from '../media/Others';
import { IconButton, Playhead, Ruler, Wave, useSize, widest } from '../media/kit';
import type { Folds } from '../media/Channels';
import { openMenu } from '../media/Ctx';
import { itemActs, lineActs } from './menus';
import { ItemRows } from './rows';
import { FxRows } from './strips';
import { FX_CARD, layEffect } from './AddNode';
import { useStudio } from './studio';
import type { Engine } from './engine';
import type { ColourNode } from './nodes';
import { PEAKS, dragged, endOf, inside, lengthOf, lifted, oversOf, placeOf, placesOf, rowsOf, setOf, stackOf, wholeOf, type Asset, type Clip, type Grip, type Project, type Selection } from './model';
import { isQuiet } from './sound';
import { Ready } from './keep/Ready';
import { keeps } from './keep/wires';

const HEAD = 52, OPEN = 272, PAD = 14, TALL = 58;
export { DRAG_TYPE } from './studio';
import { DRAG_TYPE } from './studio';

/** Small frames along a clip. */
const Strip: React.FC<{ asset: Asset; clip: Clip; width: number }> = ({ asset, clip, width }) => {
  const ref = useRef<HTMLCanvasElement>(null), { strip } = asset;
  useEffect(() => {
    const c = ref.current; if (!c || !strip) return; const w = Math.min(16000, Math.max(1, Math.round(width))); c.width = w; c.height = TALL; const g = c.getContext('2d')!, tile = (TALL * strip.w) / strip.h;
    for (let x = 0; x < w; x += tile) { const t = clip.from + ((x + tile / 2) / width) * (clip.to - clip.from), i = strip.count === 1 ? 0 : asset.run ? Math.floor((t / asset.run) * strip.count) % strip.count : Math.min(strip.count - 1, Math.max(0, Math.floor((t / asset.duration) * strip.count))); g.drawImage(strip.image, i * strip.w, 0, strip.w, strip.h, x, 0, tile, TALL); }
  }, [strip, asset.duration, asset.run, clip.from, clip.to, width]);
  return <canvas ref={ref} aria-hidden />;
};

type Drag = { sel: NonNullable<Selection>; grip: Grip; d: number; /** How far a clip was pulled up or down, and whether that takes it to the other kind of track. */ dy?: number; lift?: boolean };

export const Timeline: React.FC<{
  engine: Engine; project: Project; assets: Map<string, Asset>; pps: number; setPps: (v: number) => void; sel: Selection; onSelect: (s: Selection) => void; snap: boolean; compact: boolean; playing: boolean; theme: string;
  folds: Folds; setFolds: (f: Folds) => void; onDrop: (next: Project) => void; onQuiet: () => void; onAdd: (what: 'media' | 'audio' | 'text') => void; onAsset: (id: string, at: number) => void; /** A double click on a strip that holds a timeline. */ onOpen: (clip: string) => void; onFiles: (files: File[]) => void;
  /** What the playhead cap shows: seconds (default) or 1-indexed frame number. */ headUnit?: 'seconds' | 'frames';
}> = ({ engine, project, assets, pps, setPps, sel, onSelect, snap, compact, playing, theme, folds, setFolds, onDrop, onQuiet, onAdd, onAsset, onOpen, onFiles, headUnit = 'seconds' }) => {
  const scroller = useRef<HTMLDivElement>(null), s = useStudio();
  const { w: view } = useSize(scroller);
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragging = useRef(false), pinch = useRef<{ far: number; pps: number } | null>(null);
  const wide = !compact && Object.entries(folds).some(([k, v]) => v && !k.includes('/')), head = compact ? 0 : wide ? OPEN : HEAD, pad = compact ? view / 2 : PAD;
  const shown = useMemo(() => (drag && !(drag.sel.kind === 'clip' && drag.grip === 'move') ? dragged(project, drag.sel, drag.grip, drag.d, assets) : project), [project, drag, assets]);
  const sims = keeps(project), places = placesOf(shown.clips), total = endOf(shown), width = pad + total * pps + (compact ? view / 2 : Math.max(200, view * 0.4));
  // Trimming the front of a clip keeps its end still under the hand; the gap closes when it is let go.
  const lead = drag?.sel.kind === 'clip' && drag.grip === 'left' ? drag.sel.id : '', from = places.findIndex((p) => p.clip.id === lead);
  const slack = lead ? lengthOf(project.clips.find((c) => c.id === lead)!) - lengthOf(shown.clips.find((c) => c.id === lead)!) : 0;
  const texts = rowsOf(shown.texts, (x) => [x.start, x.start + x.duration]), audios = rowsOf(shown.audios, (x) => [x.start, x.start + x.to - x.from]);
  const stack = stackOf(shown.clips), above = (id: string) => project.clips.find((c) => c.id === id)?.over !== undefined;
  const landing = drag?.sel.kind === 'clip' && drag.grip === 'move' && above(drag.sel.id) === !!drag.lift ? placesOf((drag.lift ? lifted(project, drag.sel.id, placeOf(project.clips, drag.sel.id)!.start + drag.d) : dragged(project, drag.sel, 'move', drag.d, assets)).clips).findIndex((p) => p.clip.id === drag.sel.id) : -1;
  const rest = places.filter((p) => p.clip.id !== drag?.sel.id);
  const left = (t: number) => pad + t * pps;
  const timeAt = (x: number) => { const box = scroller.current!; return Math.max(0, (x - box.getBoundingClientRect().left - head + box.scrollLeft - pad) / pps); };

  // On a phone the timeline itself is what you scrub with.
  useEffect(() => {
    const box = scroller.current; if (!box || !compact) return;
    const on = () => {
      const t = box.scrollLeft / pps, x = engine.clock.t * pps; if (Math.abs(box.scrollLeft - x) <= 1.5) return;
      // The phone was turned or the length changed: nobody scrolled, so the playhead stays.
      if (!box.dataset.hand) { box.scrollLeft = x; return; }
      if (engine.playing) engine.pause(); engine.seek(t); };
    const hand = () => { box.dataset.hand = '1'; }, by = ['pointerdown', 'touchstart', 'wheel'] as const; by.forEach((k) => box.addEventListener(k, hand, { passive: true, capture: true }));
    box.addEventListener('scroll', on, { passive: true }); return () => { box.removeEventListener('scroll', on); by.forEach((k) => box.removeEventListener(k, hand, { capture: true })); };
  }, [compact, pps, engine]);
  const least = widest(endOf(project), 2);
  useEffect(() => {
    const box = scroller.current; if (!box) return;
    const wheel = (e: WheelEvent) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); setPps(Math.min(400, Math.max(least, pps * Math.exp(-e.deltaY * 0.002)))); } else if (!e.shiftKey && !e.deltaX && box.scrollHeight <= box.clientHeight + 1) { e.preventDefault(); box.scrollLeft += e.deltaY; } };
    const apart = (e: TouchEvent) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    const press = (e: TouchEvent) => { pinch.current = e.touches.length === 2 ? { far: apart(e), pps } : null; };
    const hold = (e: TouchEvent) => { const p = pinch.current; if (p && e.touches.length === 2) { e.preventDefault(); setPps(Math.min(400, Math.max(least, (p.pps * apart(e)) / Math.max(20, p.far)))); } else if (dragging.current) e.preventDefault(); };
    box.addEventListener('wheel', wheel, { passive: false }); box.addEventListener('touchstart', press, { passive: true }); box.addEventListener('touchend', press); box.addEventListener('touchmove', hold, { passive: false });
    return () => { box.removeEventListener('wheel', wheel); box.removeEventListener('touchstart', press); box.removeEventListener('touchend', press); box.removeEventListener('touchmove', hold); };
  }, [pps, setPps, least]);

  const begin = (e: React.PointerEvent, item: NonNullable<Selection>, grip: Grip) => {
    if (e.button || engine.exporting) return; e.stopPropagation();
    const x0 = e.clientX, y0 = e.clientY, scroll0 = scroller.current!.scrollLeft, touch = e.pointerType === 'touch' && grip === 'move', id = e.pointerId;
    let live = !touch, moved = false, now: Drag = { sel: item, grip, d: 0 }; if (!touch) { onSelect(item); e.preventDefault(); } else dragging.current = false;
    // A finger scrolls the timeline; holding still for a moment picks the item up instead.
    const timer = touch ? window.setTimeout(() => { live = dragging.current = true; onSelect(item); navigator.vibrate?.(12); }, 320) : 0; if (!touch) dragging.current = true;
    const marks = snap ? [0, engine.clock.t, ...[...placesOf(project.clips), ...oversOf(project.clips)].filter((p) => item.kind !== 'clip' || p.clip.id !== item.id).flatMap((p) => [p.start, p.end]), ...project.texts.filter((x) => x.id !== item.id).flatMap((x) => [x.start, x.start + x.duration]), ...project.audios.filter((x) => x.id !== item.id).flatMap((x) => [x.start, x.start + x.to - x.from])] : [];
    const span = (): [number, number] => { if (item.kind === 'text') { const x = project.texts.find((i) => i.id === item.id)!; return [x.start, x.start + x.duration]; } if (item.kind === 'audio') { const x = project.audios.find((i) => i.id === item.id)!; return [x.start, x.start + x.to - x.from]; } const p = placeOf(project.clips, item.id)!; return [p.start, p.end]; };
    const [a, b] = span(), high = item.kind === 'clip' && above(item.id), edges = item.kind === 'clip' && grip === 'move' && !high ? [] : grip === 'move' ? [a, b] : grip === 'left' ? [a] : [b];
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return; const dx = ev.clientX - x0 + scroller.current!.scrollLeft - scroll0, dy = item.kind === 'clip' && grip === 'move' ? ev.clientY - y0 : 0;
      if (!live) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) end(); return; }
      if (!moved && Math.abs(dx) < 4 && Math.abs(dy) < 12) return; moved = true; let d = dx / pps, best = 8 / pps;
      for (const edge of edges) for (const m of marks) { const off = m - (edge + dx / pps); if (Math.abs(off) < best) { best = Math.abs(off); d = dx / pps + off; } }
      now = { ...now, d, dy, lift: high ? dy > 34 : dy < -34 }; setDrag(now);
    };
    const end = () => { clearTimeout(timer); dragging.current = false; setDrag(null); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', end); };
    const up = (ev: PointerEvent) => { if (ev.pointerId !== id) return; if (!moved) { if (touch) onSelect(item); } else { const next = now.lift ? lifted(project, item.id, Math.max(0, a + now.d)) : dragged(project, item, grip, now.d, assets); if (next !== project) onDrop(next); } end(); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', end);
  };
  /** Little diamonds where a slider has a point. Pressing one goes there. */
  const marks = (kind: 'clip' | 'text' | 'audio' | 'whole', id: string, start: number, len: number) => {
    const its = inside(shown, { kind, id }), forms = its && kind !== 'audio' ? [...((its.item as Clip).nodes ?? []), ...((its.item as Clip).comp ?? [])].flatMap((n) => Object.values(n.shapes ?? {}).flat()) : [], all: { t: number }[] = its ? [...Object.values(its.item.keys ?? {}).flat(), ...forms] : []; if (!its || !all.length) return null; const list = [...new Set(all.map((k) => Math.round((its.at(k.t) - its.from) * 1000) / 1000))].filter((t) => t >= -0.001 && t <= len + 0.001);
    return list.map((t) => <i key={t} className="ms-point" style={{ left: t * pps }} onPointerDown={(e) => { if (e.button) return; e.stopPropagation(); onSelect({ kind, id }); if (engine.playing) engine.pause(); engine.seek(start + t); }} />);
  };
  const [goal, setGoal] = useState(''), badge = (c: { nodes?: ColourNode[]; comp?: ColourNode[] }) => [...(c.nodes ?? []), ...(c.comp ?? [])].some((n) => !n.off && n.kind !== 'source' && (n.fx || Object.keys(n.v).length > 0 || n.curves || n.lut)) && <IconSparkles size={12} aria-label="Has effects or colours" />;
  const is = (kind: string, id: string) => sel?.kind === kind && sel.id === id;
  /** The layer under an effect that is being dragged. */
  const clipAt = (e: React.DragEvent) => (e.target as Element).closest<HTMLElement>('.ms-item.is-clip, .ms-item.is-text, .ms-item.is-whole')?.dataset.id ?? '';
  const rowOf = (x: NonNullable<Selection>) => { if (x.kind === 'whole') return 'whole'; if (x.kind === 'text') return `text${texts.findIndex((r) => r.some((y) => y.id === x.id))}`; if (x.kind === 'audio') return `audio${audios.findIndex((r) => r.some((y) => y.id === x.id))}`; const i = stack.findIndex((r) => r.some((y) => y.clip.id === x.id)); return i < 0 ? 'main' : `over${i}`; };
  const menuOf = (e: React.MouseEvent, x: NonNullable<Selection>, name: string) => { if (!is(x.kind, x.id)) onSelect(x); openMenu(e, itemActs(s, x, () => setFolds({ ...folds, [rowOf(x)]: true })), name); };
  const block = (kind: 'clip' | 'text' | 'audio', id: string, start: number, len: number, name: string, inner: React.ReactNode, extra?: string) => {
    const up = drag?.sel.id === id && kind === 'clip' && drag.grip === 'move';
    return (
      <div key={id} role="button" tabIndex={0} aria-label={name} aria-pressed={is(kind, id)} data-id={id} className={cx('ms-item', `is-${kind}`, goal === id && 'is-goal', extra, is(kind, id) && 'is-sel', up && 'is-lifted', len * pps < 26 && 'is-slim')} style={{ left: left(start), width: Math.max(3, len * pps - 2), transform: up ? `translate(${drag!.d * pps}px, ${drag!.dy ?? 0}px)` : undefined }}
        onContextMenu={(e) => menuOf(e, { kind, id }, name)} onDoubleClick={kind === 'clip' && !compact ? () => onOpen(id) : undefined}
        onPointerDown={(e) => begin(e, { kind, id }, 'move')} onKeyDown={(e) => { if (e.key === 'Enter') onSelect({ kind, id }); }}>
        {inner}{kind !== 'audio' && sims && <Ready engine={engine} id={id} pps={pps} long={len} />}{marks(kind, id, start, len)}<i className="ms-grip" onPointerDown={(e) => begin(e, { kind, id }, 'left')} /><i className="ms-grip is-r" onPointerDown={(e) => begin(e, { kind, id }, 'right')} />
      </div>
    );
  };
  /** Unfolds a row into the sliders of what is picked on it. */
  const unfold = (id: string, icon: React.ReactNode) => <button type="button" className="ms-unfold is-icon" aria-expanded={!!folds[id]} aria-label="Keyframes" data-tip="Show every slider" onClick={() => setFolds({ ...folds, [id]: !folds[id] })}><IconChevronRight size={15} stroke={2.6} />{icon}{wide && <b>{id === 'whole' ? 'Whole' : id === 'main' ? 'Video' : id.startsWith('over') ? 'Over' : id.startsWith('text') ? 'Text' : 'Audio'}</b>}</button>;
  const rows = (id: string, kind: 'clip' | 'text' | 'audio' | 'whole', items: { id: string; start: number; end: number }[]) => <>{kind !== 'audio' && !drag && <FxRows items={items} kind={kind} left={left} pps={pps} head={!compact} />}
    {compact && items.some((x) => is(kind, x.id)) && <div className="ms-row is-ghost is-keys"><button type="button" aria-expanded={!!folds[id]} onClick={() => setFolds({ ...folds, [id]: !folds[id] })}><IconKeyframes size={15} />{folds[id] ? 'Hide the sliders' : 'Show the sliders over time'}</button></div>}
    {folds[id] && !drag && <ItemRows id={id} kind={kind} items={items} pps={pps} pad={pad} head={!compact} folds={folds} setFolds={setFolds} />}</>;
  const empty = !project.clips.length && !project.audios.length && !project.texts.length;
  const seek = (t: number) => { if (engine.playing) engine.pause(); engine.seek(t); };

  return (
    <div className={cx('ms-lines', compact && 'is-compact', wide && 'is-wide', drag && 'is-dragging')} ref={scroller} style={{ '--head': `${head}px` } as React.CSSProperties}
      onDragOver={(e) => { e.preventDefault(); if (e.dataTransfer.types.includes(FX_CARD)) { const id = clipAt(e); e.dataTransfer.dropEffect = id ? 'copy' : 'none'; setGoal(id); } else e.dataTransfer.dropEffect = 'copy'; }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setGoal(''); }}
      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setGoal(''); const fx = e.dataTransfer.getData(FX_CARD), on = fx && clipAt(e); if (fx) { if (on) layEffect(s, on, fx); return; } const id = e.dataTransfer.getData(DRAG_TYPE); if (id) onAsset(id, timeAt(e.clientX)); else if (e.dataTransfer.files.length) onFiles([...e.dataTransfer.files]); }}>
      <div className="ms-lines-in" style={{ width: head + width }} onPointerDown={(e) => { if (e.button || compact || (e.target as Element).closest('.ms-head, .ms-item, .ms-ruler, button')) return; onSelect(null); seek(timeAt(e.clientX)); }} onClick={(e) => { if (compact && !(e.target as Element).closest('.ms-item, button')) onSelect(null); }} onContextMenu={(e) => { if (!e.defaultPrevented) openMenu(e, lineActs(s, timeAt(e.clientX)), 'Timeline'); }}>
        <div className="ms-row is-ruler">{!compact && <div className="ms-head" />}<Ruler scroller={scroller} pps={pps} pad={pad} head={head} width={width} theme={theme} fps={headUnit === 'frames' ? setOf(project).fps : undefined} onSeek={compact ? () => undefined : seek} />{s.range && <i className="ms-marked" style={{ left: head + pad + s.range.a * pps, width: Math.max(2, (s.range.b - s.range.a) * pps) }} />}</div>
        {!empty && (project.whole || sel?.kind === 'whole') && <><div className="ms-row is-whole">{!compact && <div className="ms-head">{unfold('whole', <IconSitemap size={17} />)}</div>}<div className="ms-lane"><div role="button" tabIndex={0} aria-label="Whole video" aria-pressed={is('whole', 'whole')} data-id="whole" className={cx('ms-item is-whole', goal === 'whole' && 'is-goal', is('whole', 'whole') && 'is-sel')} style={{ left: left(0), width: Math.max(3, endOf(project) * pps - 2) }} onContextMenu={(e) => menuOf(e, { kind: 'whole', id: 'whole' }, 'Whole video')} onPointerDown={(e) => { if (!e.button) e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); onSelect({ kind: 'whole', id: 'whole' }); }} onKeyDown={(e) => { if (e.key === 'Enter') onSelect({ kind: 'whole', id: 'whole' }); }}><span className="ms-name">Whole video{badge(wholeOf(project))}</span>{marks('whole', 'whole', 0, endOf(project))}</div></div></div>{rows('whole', 'whole', [{ id: 'whole', start: 0, end: endOf(project) }])}</>}
        {texts.map((row, i) => <React.Fragment key={i}><div className="ms-row is-text">{!compact && <div className="ms-head">{unfold(`text${i}`, <IconLetterT size={17} />)}</div>}<div className="ms-lane">{row.map((x) => block('text', x.id, x.start, x.duration, x.text, <span className="ms-name">{x.text}{badge(x)}</span>, x.sticker ? 'is-sticker' : undefined))}</div></div>{rows(`text${i}`, 'text', row.map((x) => ({ id: x.id, start: x.start, end: x.start + x.duration })))}</React.Fragment>)}
        {stack.map((row, i) => <React.Fragment key={`o${i}`}><div className="ms-row is-over">{!compact && <div className="ms-head">{unfold(`over${i}`, <IconStack2 size={17} />)}</div>}<div className="ms-lane">{row.map(({ clip, start }) => { const a = assets.get(clip.asset), len = lengthOf(clip); return a && block('clip', clip.id, start, len, clip.name ?? a.name, <><Strip asset={a} clip={clip} width={len * pps} /><span className="ms-name">{a.line && <IconMovie size={13} />}{clip.name ?? a.name}{badge(clip)}{clip.muted && a.kind === 'video' && <IconVolumeOff size={12} />}<em>{len.toFixed(1)}s</em></span></>); })}</div></div>{rows(`over${i}`, 'clip', row.map((p) => ({ id: p.clip.id, start: p.start, end: p.end })))}</React.Fragment>).reverse()}
        <div className="ms-row is-main">
          {!compact && <div className="ms-head is-two">{unfold('main', null)}<IconButton tip={isQuiet(project) ? 'Turn clip sound on' : 'Mute all clips'} on={isQuiet(project)} onClick={onQuiet}>{isQuiet(project) ? <IconVolumeOff size={18} /> : <IconVolume size={18} />}</IconButton></div>}
          <div className="ms-lane">
            {empty && <button type="button" className="ms-start" style={{ left: compact ? pad + 8 : pad }} onClick={() => onAdd('media')}><svg aria-hidden><rect x="1.5" y="1.5" rx="11" /></svg><IconVideoPlus size={22} /><span>{compact ? 'Add video' : 'Drop videos, pictures or music here to start'}</span></button>}
            {places.map(({ clip, start }, i) => {
              const a = assets.get(clip.asset); if (!a) return null; const len = lengthOf(clip), s = start + (from >= 0 && i >= from ? slack : 0);
              return block('clip', clip.id, s, len, clip.name ?? a.name, <><Strip asset={a} clip={clip} width={len * pps} /><span className="ms-name">{a.line && <IconMovie size={13} />}{clip.name ?? a.name}{badge(clip)}{clip.speed !== 1 && ` · ${clip.speed}×`}{clip.muted && a.kind === 'video' && <IconVolumeOff size={12} />}<em>{len.toFixed(1)}s</em></span></>);
            })}
            {!drag && places.slice(1).map(({ clip, start }) => <button key={clip.id} type="button" className={cx('ms-cut', clip.enter && 'has', is('cut', clip.id) && 'is-sel')} style={{ left: left(start) }} aria-label="Transition" data-tip="Transition" onContextMenu={(e) => menuOf(e, { kind: 'cut', id: clip.id }, 'Transition')} onClick={() => onSelect({ kind: 'cut', id: clip.id })}>{clip.enter ? <IconArrowsLeftRight size={13} stroke={2.4} /> : <IconPlus size={13} stroke={2.6} />}</button>)}
            {landing >= 0 && <i className="ms-landing" style={{ left: left(rest[landing]?.start ?? rest.at(-1)?.end ?? 0) - 2 }} />}
            {compact && !empty && <button type="button" className="ms-plus" style={{ left: left(places.at(-1)?.end ?? 0) + 8 }} aria-label="Add video" onClick={() => onAdd('media')}><IconPlus size={22} /></button>}
          </div>
        </div>
        {rows('main', 'clip', places.map((p) => ({ id: p.clip.id, start: p.start, end: p.end })))}
        {audios.map((row, i) => <React.Fragment key={i}><div className="ms-row is-audio">{!compact && <div className="ms-head">{unfold(`audio${i}`, <IconMusic size={17} />)}</div>}<div className="ms-lane">{row.map((x) => { const a = assets.get(x.asset), len = x.to - x.from; return a && block('audio', x.id, x.start, len, x.name ?? a.name, <>{a.peaks && <Wave peaks={a.peaks} rate={PEAKS} from={x.from} to={x.to} width={len * pps} height={40} gain={x.muted ? 0 : x.volume} theme={theme} />}<span className="ms-name">{x.name ?? a.name}{x.muted && <IconVolumeOff size={12} />}</span></>); })}</div></div>{rows(`audio${i}`, 'audio', row.map((x) => ({ id: x.id, start: x.start, end: x.start + x.to - x.from })))}</React.Fragment>)}
        {compact && !empty && <>{!audios.length && <div className="ms-row is-ghost"><button type="button" style={{ left: pad }} onClick={() => onAdd('audio')}><IconMusic size={15} />Add audio</button></div>}{!texts.length && <div className="ms-row is-ghost"><button type="button" style={{ left: pad }} onClick={() => onAdd('text')}><IconLetterT size={15} />Add text</button></div>}</>}
        <Playhead clock={engine.clock} scroller={scroller} pps={pps} pad={pad} head={head} centred={compact} playing={playing} label={(t) => (headUnit === 'frames' ? String(Math.round(t * setOf(project).fps) + 1) : `${t.toFixed(1)}s`)} /><Others pps={pps} left={head + pad} mark="data-id" />
      </div>
    </div>
  );
};
