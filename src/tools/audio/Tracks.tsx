import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { IconArrowAutofitWidth, IconArrowsJoin, IconChevronRight, IconCopy, IconCut, IconFileMusic, IconMagnet, IconMicrophone, IconMusicPlus, IconPiano, IconPlugConnected, IconScissors, IconSlice, IconTrash, IconZoomScan } from '@tabler/icons-react';
import { useI18n } from '../../i18n';
import { cx } from '../../ui';
import { Others } from '../media/Others';
import { NameBox, Fader, IconButton, UndoKeys, Playhead, Ruler, Wave, Zoom, clamp, peaksOf, useSize, widest } from '../media/kit';
import { menu, openMenu } from '../media/Ctx';
import { Pop, type PaneProps } from '../media/panes';
import { clipActs, laneActs, trackActs } from './menus';
import { VOLUME } from './auto';
import { HOW, Moves, lanesOf, putLanes, spotOf, touch } from './Automation';
import { Channels, type Folds } from '../media/Channels';
import { Strips } from './Strips';
import { MASTER, ampOf, endOf, lengthOf, notesPiece, pieceOf, totalOf, type Piece, type Track } from './mixer';
import { cargo, receive, useStudio, type Studio } from './studio';
import { Mini } from './Steps';
import { PresetList } from './Inst';
import { InstTag, playedWith } from './PickTrack';
import { useWay } from './hands';
import { barOf, beatOf, inBars } from './time';

const RATE = 120, PAD = 14, BAR = 22;
const cache = new WeakMap<AudioBuffer, Float32Array>();
const peaks = (b: AudioBuffer) => { let p = cache.get(b); if (!p) { p = peaksOf(b, RATE); cache.set(b, p); } return p; };
/** The knobs of a track, its plugins and the clip picked on it, one row each. */
const Rows: React.FC<{ id: string; own: string; clip?: Piece; pps: number; head: boolean; folds: Folds; setFolds: (f: Folds) => void }> = ({ id, own, clip, pps, head, folds, setFolds }) => {
  const s = useStudio(), lanes = [...lanesOf(s, id, own), ...(clip ? lanesOf(s, clip.id, `Clip: ${clip.name}`).map((l) => ({ ...l, group: l.group!.startsWith('Clip: ') ? l.group : `${l.group} on the clip` })) : [])];
  return <Channels id={id} lanes={lanes} how={HOW} pps={pps} pad={PAD + (head ? 0 : 92)} head={head} clock={s.player.clock} snap={s.snap} folds={folds} setFolds={setFolds} put={(l, tag) => putLanes(s, l, tag)} turn={(l, v, tag) => { const o = spotOf(s, l.id); if (o) s.turn(o.at, { [o.id]: v }, `${o.id}${tag}`); }} seek={(t) => s.player.seek(t)} graph={(l) => { s.graph(); touch(l.id); }} clearFns={(l) => { const o = spotOf(s, l.id); if (o) s.setFns(o.at, o.id, undefined); }} />;
};
/** What a clip on the timeline sticks to: a sixteenth, a beat or a bar, whichever can still be told apart. */
const gridOf = (s: Studio, pps: number) => { const beat = beatOf(s.project), bar = barOf(s.project) * beat; return inBars(s.project) ? [beat / 4, beat, bar].find((x) => x * pps >= 9) ?? bar : 0; };
type Drag = { mode: 'move' | 'l' | 'r'; clip: Piece; track: string; x: number; y: number; from: number; moved: boolean };

/** The tracks: names on the left, sound on the right. A clip's bar moves it, its edges trim it, and dragging over its wave marks a range. */
export const TracksBody: React.FC<PaneProps> = ({ opt, set }) => {
  const s0 = useStudio(), { player, snap, compact, playing, theme, range, setRange: onRange, pick: onPick, patchTrack: onTrack, edit } = s0, tracks = s0.project.tracks.filter((k) => !k.bus), clip = s0.clip?.id ?? '', track = s0.track?.id ?? '';
  const live = useRef(s0); live.current = s0; const folds = (opt.folds as Folds) ?? {}, setFolds = (f: Folds) => set({ folds: f }), strips = compact && !!opt.strips, open = (id: string) => folds[id] ?? strips;
  const pps = (opt.pps as number) ?? 80, setPps = (v: number) => set({ pps: v });
  const onClip = (from: string, to: string, next: Piece) => edit((l) => l.map((k) => (from === to && k.id === to ? { ...k, clips: k.clips.map((c) => (c.id === next.id ? next : c)) } : k.id === from ? { ...k, clips: k.clips.filter((c) => c.id !== next.id) } : k.id === to ? { ...k, clips: [...k.clips, next] } : k)));
  const { t } = useI18n(), way = useWay(), band = s0.band, p0 = s0.project, bars = inBars(p0), beat = beatOf(p0), bar = barOf(p0) * beat, grid = gridOf(s0, pps);
  const scroller = useRef<HTMLDivElement>(null), drag = useRef<Drag | null>(null), mark = useRef<number | null>(null);
  const [ghost, setGhost] = useState<{ track: string; clip: Piece } | null>(null);
  const { w: view } = useSize(scroller);
  const played = !!band && tracks.some((k) => k.inst), side = compact ? (played ? 124 : 92) : 190, head = side, high = compact ? 76 : played ? 86 : 80, total = totalOf(tracks), width = PAD + total * pps + Math.max(200, view * 0.4);
  const timeAt = (x: number) => { const box = scroller.current!; return Math.max(0, (x - box.getBoundingClientRect().left - head + box.scrollLeft - PAD) / pps); };
  const left = (s: number) => PAD + s * pps;

  // Ctrl and the wheel zoom, and so do two fingers. The moment under them stays where it is.
  const marking = !!opt.marking, touch = useRef(false), hold = useRef<{ t: number; x: number } | null>(null), last = useRef({ x: 0, y: 0 });
  useLayoutEffect(() => { const h = hold.current; if (h && scroller.current) scroller.current.scrollLeft = PAD + h.t * pps - h.x; hold.current = null; }, [pps]);
  const zoom = useRef(setPps); zoom.current = setPps; const scale = useRef(pps); scale.current = pps; const long = useRef(total); long.current = total;
  useEffect(() => { const box = scroller.current; if (!box) return; const grab = (x: number, t?: number) => { const at = x - box.getBoundingClientRect().left - side; hold.current = { x: at, t: t ?? Math.max(0, (at + box.scrollLeft - PAD) / scale.current) }; };
    let two: { gap: number; pps: number; t: number } | null = null; const read = (e: TouchEvent) => ({ gap: Math.max(20, Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY)), x: (e.touches[0].clientX + e.touches[1].clientX) / 2 });
    const down = (e: TouchEvent) => { if (e.touches.length !== 2) return; e.preventDefault(); drag.current = null; mark.current = null; setGhost(null); const r = read(e); grab(r.x); two = { gap: r.gap, pps: scale.current, t: hold.current!.t }; hold.current = null; };
    const pull = (e: TouchEvent) => { if (!two || e.touches.length !== 2) return; e.preventDefault(); const r = read(e), next = clamp((two.pps * r.gap) / two.gap, widest(long.current, 4), 600); grab(r.x, two.t); if (Math.abs(next - scale.current) < 0.01) { box.scrollLeft = PAD + two.t * next - hold.current!.x; hold.current = null; } else zoom.current(next); };
    const up = (e: TouchEvent) => { if (e.touches.length < 2) two = null; };
    const f = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); grab(e.clientX); zoom.current(clamp(scale.current * Math.exp(-e.deltaY / 400), widest(long.current, 4), 600)); }; box.addEventListener('wheel', f, { passive: false }); box.addEventListener('touchstart', down, { passive: false }); box.addEventListener('touchmove', pull, { passive: false }); box.addEventListener('touchend', up); box.addEventListener('touchcancel', up);
    return () => { box.removeEventListener('wheel', f); box.removeEventListener('touchstart', down); box.removeEventListener('touchmove', pull); box.removeEventListener('touchend', up); box.removeEventListener('touchcancel', up); }; }, [side]);

  /** Pulls a time to a nearby edge, the playhead or the start. */
  const near = (s: number, not: string) => { if (!snap) return s; let best = grid ? Math.round(s / grid) * grid : s, gap = grid ? Math.min(6 / pps, Math.abs(best - s)) : 8 / pps; for (const x of [0, player.clock.t, ...tracks.flatMap((k) => k.clips.filter((c) => c.id !== not).flatMap((c) => [c.start, endOf(c)]))]) if (Math.abs(x - s) < gap) { gap = Math.abs(x - s); best = x; } return best; };
  const begin = (mode: Drag['mode'], c: Piece, id: string) => (e: React.PointerEvent) => { if (e.button) return; touch.current = e.pointerType !== 'mouse'; if (touch.current && c.id !== clip) return; e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); onPick(id, c.id); last.current = { x: e.clientX, y: e.clientY }; drag.current = { mode, clip: c, track: id, x: e.clientX, y: e.clientY, from: scroller.current!.scrollLeft, moved: false }; slide(); };
  /** Held near an edge, a clip pulls the timeline along. */
  const slide = () => requestAnimationFrame(() => { const box = scroller.current; if (!drag.current || !box) return; if (drag.current.moved) { const r = box.getBoundingClientRect(), x = last.current.x, edge = 40, by = x > r.right - edge ? x - r.right + edge : x < r.left + head + edge ? x - r.left - head - edge : 0; if (by) { box.scrollLeft += clamp(by, -edge, edge) / 4; pulled.current(last.current.x, last.current.y); } } slide(); });
  const move = (e: React.PointerEvent) => { last.current = { x: e.clientX, y: e.clientY }; shift(e.clientX, e.clientY); };
  const shift = (x0: number, y0: number) => {
    const d = drag.current; if (!d) return; const by = (x0 - d.x + scroller.current!.scrollLeft - d.from) / pps, c = d.clip; if (!d.moved && Math.hypot(x0 - d.x, y0 - d.y) < 4) return; d.moved = true;
    if (d.mode === 'move') {
      const raw = Math.max(0, c.start + by), a = near(raw, c.id), b = near(raw + lengthOf(c), c.id) - lengthOf(c), start = Math.max(0, a !== raw ? a : b), row = document.elementsFromPoint(x0, y0).find((x) => (x as HTMLElement).dataset?.track) as HTMLElement | undefined;
      setGhost((g) => ({ track: row?.dataset.track ?? g?.track ?? d.track, clip: { ...c, start } }));
    } else if (d.mode === 'l') { const s = clamp(near(c.start + by, c.id), Math.max(0, c.start - c.from), endOf(c) - 0.05), k = s - c.start; setGhost({ track: d.track, clip: { ...c, start: s, from: c.from + k, voice: undefined } }); }
    else { const s = clamp(near(endOf(c) + by, c.id), c.start + 0.05, c.notes ? Infinity : c.start + c.buffer.duration - c.from); setGhost({ track: d.track, clip: { ...c, to: c.from + s - c.start, voice: undefined } }); }
  };
  const pulled = useRef(shift); pulled.current = shift;
  const drop = () => { const d = drag.current; drag.current = null; if (d?.moved && ghost) { const n = ghost.clip, most = lengthOf(n); onClip(d.track, ghost.track, { ...n, fadeIn: Math.min(n.fadeIn, most / 2), fadeOut: Math.min(n.fadeOut, most / 2) }); } setGhost(null); };

  /** Puts the open pattern, or a new clip for notes, where nothing lies yet. */
  const lay = (e: React.MouseEvent, id: string) => {
    const k = tracks.find((x) => x.id === id), el = e.target as Element; if (!band || !k?.inst || el.closest('.ms-item, .ms-head')) return false; const at = Math.floor(timeAt(e.clientX) / bar + 1e-6) * bar; if (k.clips.some((c) => c.start < at + bar - 1e-3 && endOf(c) > at + 1e-3)) return false;
    const cell = k.cells?.[band.scene]; if (way.hands.patterns && cell?.notes) { edit((l) => l.map((x) => (x.id === id ? { ...x, clips: [...x.clips, { ...notesPiece(p0.scenes?.find((y) => y.id === band.scene)?.name ?? k.name, cell.notes!, cell.span, at, beat), cell: band.scene }] } : x))); onPick(id, ''); } else if (!way.hands.patterns) band.write(id, k.name, [], barOf(p0), at); else return false; return true;
  };
  /** Takes in whatever is dropped on the timeline. */
  const take = async (c: NonNullable<typeof cargo.now>, row: string | undefined, at: number) => {
    const k = tracks.find((x) => x.id === row), start = near(at, ''); if (c.type === 'sound') s0.lay([pieceOf(c.sound.name, c.sound.buffer, start)], row); else if (c.type === 'made') { const x = await c.get(); s0.lay([pieceOf(x.name, x.buffer, start)], k && !k.inst ? k.id : undefined); }
    else if (c.type === 'preset') band?.cast(c.ready, k?.inst ? k.id : undefined); else if (c.type === 'idea') { player.seek(start); band?.idea(c.name, k?.id); } else if (c.type === 'scene') band?.place(c.id.split('/')[1] ?? c.id, start);
  };
  /** Pointing at a track beside its clips. A finger may be about to scroll, so for one this waits until it lifts. */
  const blank = (e: React.MouseEvent, id: string) => { if (way.hands.lane === 'click' && lay(e, id)) return; const el = e.target as Element; if (el.closest('.ms-item')) return; onPick(id, ''); onRange(null); if (!el.closest('.ms-head')) player.seek(timeAt(e.clientX)); };

  const paint = (c: Piece, k: Track) => {
    const len = lengthOf(c), px = Math.max(4, len * pps), on = c.id === clip, hit = on && range && range.b > c.start && range.a < endOf(c) ? { a: Math.max(range.a, c.start) - c.start, b: Math.min(range.b, endOf(c)) - c.start } : null;
    return (
      <div key={c.id} data-clip={c.id} className={cx('ms-item', 'is-sound', c.notes && 'is-notes', on && 'is-sel', c.off && 'is-mute', ghost?.clip.id === c.id && 'is-lifted')} style={{ left: left(c.start), width: px, background: k.hue }} onDoubleClick={() => { if (c.notes && band) { onPick(k.id, c.id); band.show('notes'); } }} onContextMenu={(e) => { if (way.hands.right === 'erase' && !compact && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); edit((l) => l.map((x) => (x.id === k.id ? { ...x, clips: x.clips.filter((y) => y.id !== c.id) } : x))); return; } if (c.id !== clip) onPick(k.id, c.id); openMenu(e, clipActs(() => live.current, k, c, () => setFolds({ ...folds, [k.id]: true })), c.name); }} onPointerMove={move} onPointerUp={drop} onPointerCancel={() => { drag.current = null; setGhost(null); }} onClick={(e) => { if (!touch.current) return; onPick(k.id, c.id); if (!marking && (e.target as Element).closest('.ms-body')) player.seek(timeAt(e.clientX)); }}>
        <div className="ms-bar-b" tabIndex={0} role="button" aria-label={c.name} data-tip={compact ? undefined : t('daw.dragClip')} onPointerDown={begin('move', c, k.id)} onKeyDown={(e) => { if (e.key === 'Enter') onPick(k.id, c.id); }}><span>{c.name}{c.notes && px > 150 && <small>{playedWith(k)}</small>}{c.fx.length > 0 && <IconPlugConnected size={13} />}</span></div>
        <div className="ms-body" onPointerDown={(e) => { if (e.button) return; touch.current = e.pointerType !== 'mouse'; if (touch.current && !marking) return; onPick(k.id, c.id); e.currentTarget.setPointerCapture(e.pointerId); const s = timeAt(e.clientX); mark.current = s; onRange(null); player.seek(s); }}
          onPointerMove={(e) => { if (mark.current === null) return; const s = clamp(timeAt(e.clientX), c.start, endOf(c)), a = Math.min(mark.current, s), b = Math.max(mark.current, s); if ((b - a) * pps > 4) onRange({ a, b }); }} onPointerUp={() => { mark.current = null; }} onPointerCancel={() => { mark.current = null; }}>
          {c.notes ? <Mini notes={c.notes} span={c.span ?? 4} from={c.from / beat} to={c.to / beat} /> : <Wave peaks={peaks(c.buffer)} rate={RATE} from={c.from} to={c.to} width={px} height={high - BAR - 8} gain={ampOf(c)} theme={theme} />}{c.notes && c.span ? Array.from({ length: Math.min(200, Math.floor((c.to / beat - 1e-6) / c.span)) }, (_, i) => (i + 1) * c.span! * beat - c.from).filter((x) => x > 0).map((x) => <u key={x} className="nt-round" style={{ left: x * pps }} />) : null}
          {c.fadeIn > 0 && <i className="ms-fade" style={{ width: c.fadeIn * pps }} />}{c.fadeOut > 0 && <i className="ms-fade is-r" style={{ width: c.fadeOut * pps }} />}
          {hit && <i className="ms-mark" style={{ left: hit.a * pps, width: (hit.b - hit.a) * pps }} />}
        </div>
        <i className="ms-grip" aria-label={t('daw.trimStart')} onPointerDown={begin('l', c, k.id)} /><i className="ms-grip is-r" aria-label={t('daw.trimEnd')} onPointerDown={begin('r', c, k.id)} />
      </div>
    );
  };

  return (
    <div className={cx('ms-lines', bars && 'has-bars', bars && beat * pps < 9 && 'is-far', ghost && 'is-dragging', marking && 'is-marking')} ref={scroller} style={{ '--head': `${head}px`, '--high': `${high}px`, ...(bars && { '--bar': `${bar * pps}px`, '--beat': `${beat * pps}px`, '--pad': `${PAD}px` }) } as React.CSSProperties} onDragOver={(e) => e.preventDefault()} onContextMenu={(e) => { if (!e.defaultPrevented) openMenu(e, laneActs(() => live.current, timeAt(e.clientX)), 'Song'); }}
      onDrop={(e) => {
        e.preventDefault(); e.stopPropagation(); const el = e.target as Element, row = el.closest<HTMLElement>('.ms-row[data-track]')?.dataset.track, over = el.closest<HTMLElement>('[data-clip]')?.dataset.clip, c = cargo.now;
        if (e.dataTransfer.files.length) s0.open([...e.dataTransfer.files], row, timeAt(e.clientX)); else if (c && c.type !== 'new' && c.type !== 'move') { cargo.now = null; if (c.type !== 'mod') void take(c, row, timeAt(e.clientX)); } else if (over ?? row) receive(s0, (over ?? row)!, undefined, e.ctrlKey);
      }}>
      <div className="ms-lines-in" style={{ width: head + width }} onClick={(e) => { if (band && e.target === e.currentTarget) onPick('', ''); }}>
        <div className="ms-row is-ruler"><div className="ms-head" /><Ruler scroller={scroller} pps={pps} pad={PAD} head={head} width={width} theme={theme} bars={bars ? { bar, beat: beat * (4 / (p0.set?.unit ?? 4)) } : undefined} onSeek={(s) => player.seek(s)} /></div>
        {tracks.map((k) => (
          <React.Fragment key={k.id}><div className={cx('ms-row is-track', played && 'is-played', k.id === track && 'is-on')} data-track={k.id} style={played ? ({ '--hue': k.hue } as React.CSSProperties) : undefined} onPointerDown={(e) => { touch.current = e.pointerType !== 'mouse'; if (!e.button && !touch.current) blank(e, k.id); }} onClick={(e) => { if (touch.current) blank(e, k.id); }}>
            <div className="ms-head" onContextMenu={(e) => { const box = e.currentTarget; if (k.id !== track) onPick(k.id, k.clips[0]?.id ?? ''); menu(() => trackActs(() => live.current, k, () => box.querySelector<HTMLInputElement>('input:not([type=range])')?.focus(), () => setFolds({ ...folds, [k.id]: !open(k.id) })), k.name).onContextMenu(e); }}>
              <button type="button" className="ms-unfold" aria-expanded={open(k.id)} aria-label={`Keyframes of ${k.name}`} data-tip="Show every knob" onClick={() => { onPick(k.id, clip && k.clips.some((c) => c.id === clip) ? clip : k.clips[0]?.id ?? ''); setFolds({ ...folds, [k.id]: !open(k.id) }); }}><IconChevronRight size={16} stroke={2.6} /></button>
              <i style={{ background: k.hue }} />
              <NameBox label={k.name} value={k.name} onName={(name) => onTrack(k.id, { name })} />
              {played && <InstTag k={k} keep={clip && k.clips.some((c) => c.id === clip) ? clip : ''} />}
              <button type="button" className={cx('ms-tog', k.muted && 'is-mute')} aria-label={t('daw.mute')} data-tip={t('daw.mute')} aria-pressed={k.muted} onClick={() => onTrack(k.id, { muted: !k.muted })}>M</button>
              <button type="button" className={cx('ms-tog', k.solo && 'is-solo')} aria-label={t('daw.solo')} data-tip={t('daw.solo')} aria-pressed={k.solo} onClick={() => onTrack(k.id, { solo: !k.solo })}>S</button>
              {!compact && <Moves at={{ home: k.id }} q={VOLUME}>{(v, on) => <input type="range" aria-label={t('daw.volume')} data-tip={t('daw.volume')} min={0} max={1.5} step={0.01} value={Math.min(1.5, v)} style={{ '--p': Math.min(1, v / 1.5) } as React.CSSProperties} onChange={(e) => on(Number(e.target.value))} />}</Moves>}
            </div>
            <div onDoubleClick={(e) => { if (way.hands.lane === 'double' && !(e.target as Element).closest('.ms-item')) lay(e, k.id); }} className={cx('ms-lane', (k.muted || (!k.solo && tracks.some((x) => x.solo))) && 'is-quiet')} onContextMenu={(e) => { if (k.id !== track) onPick(k.id, ''); openMenu(e, laneActs(() => live.current, timeAt(e.clientX)), k.name); }}>
              {k.clips.filter((c) => c.id !== ghost?.clip.id || ghost.track === k.id).map((c) => paint(c.id === ghost?.clip.id ? ghost.clip : c, k))}
              {ghost && ghost.track === k.id && !k.clips.some((c) => c.id === ghost.clip.id) && paint(ghost.clip, k)}
            </div>
          </div>
          {open(k.id) && (compact ? <Strips home={k.id} own={k.name} clips={k.clips} pps={pps} pad={PAD} /> : <Rows id={k.id} own={k.name} clip={k.clips.find((c) => c.id === clip)} pps={pps} head={!compact} folds={folds} setFolds={setFolds} />)}</React.Fragment>
        ))}
        {strips && [...s0.project.tracks.filter((k) => k.bus), { id: MASTER, name: 'Master', hue: 'var(--text)' }].map((k) => <React.Fragment key={k.id}><div className="ms-row is-out" style={{ '--c': k.hue } as React.CSSProperties}><b><i />{k.name}</b></div><Strips home={k.id} own={k.name} pps={pps} pad={PAD} /></React.Fragment>)}
        <div className="ms-row is-new">{band && played ? <NewTrack /> : <><button type="button" className="ms-btn" aria-label={t('daw.addTrack')} onClick={s0.browse}><IconMusicPlus size={18} />{compact ? 'Track' : t('daw.addTrack')}</button>{band && <Pop tip="Add an instrument" wide className="ms-inst-b" button={<><IconPiano size={18} />Instrument</>}>{(shut) => <PresetList onPick={(x) => { shut(); band.cast(x); }} />}</Pop>}</>}</div>
        <Playhead clock={player.clock} scroller={scroller} pps={pps} pad={PAD} head={head} playing={playing} /><Others pps={pps} left={head + PAD} mark="data-clip" />
      </div>
    </div>
  );
};

/** One button for every kind of new track. */
const NewTrack: React.FC = () => { const s = useStudio(), b = s.band!, [list, setList] = useState(false); return <Pop tip="Add a track" wide className="ms-inst-b" button={<><IconMusicPlus size={18} />Add a track</>}>{(shut) => list ? <PresetList onPick={(x) => { shut(); setList(false); b.cast(x); }} /> : <><button type="button" onClick={() => setList(true)}><IconPiano size={17} />An instrument</button><button type="button" onClick={() => { shut(); s.browse(); }}><IconFileMusic size={17} />A sound file</button><button type="button" onClick={() => { shut(); b.newTrack('Recordings'); }}><IconMicrophone size={17} />An empty one to record on</button></>}</Pop>; };

export const TracksHead: React.FC<PaneProps> = ({ opt, set, w }) => {
  const { t } = useI18n(), s = useStudio(), total = totalOf(s.project.tracks), pps = (opt.pps as number) ?? 80, [cross, setCross] = useState(1), many = s.project.tracks.filter((k) => k.clips.length).length;
  return <>
    <UndoKeys /><IconButton tip={t('daw.split')} keys="S" disabled={!total} onClick={s.split}><IconSlice size={17} /></IconButton><IconButton tip={t('daw.duplicate')} keys="Ctrl D" disabled={!s.clip} onClick={s.copy}><IconCopy size={17} /></IconButton><IconButton tip={t('common.remove')} keys="Del" disabled={!s.clip && !s.track} onClick={s.remove}><IconTrash size={17} /></IconButton>
    {s.compact && <IconButton tip="Mark a range by dragging over a clip" on={!!opt.marking} onClick={() => { set({ marking: !opt.marking }); if (opt.marking) s.setRange(null); }}><IconArrowAutofitWidth size={17} /></IconButton>}
    {s.clip && s.range && <><IconButton tip={t('daw.trimSelection')} onClick={s.keep}><IconScissors size={17} /></IconButton><IconButton tip={t('daw.cut')} onClick={s.remove}><IconCut size={17} /></IconButton></>}
    <Pop tip={t('daw.multiMerge')} button={<IconArrowsJoin size={17} />}>{(shut) => <div className="au-merge"><Fader label={t('daw.crossfade')} value={cross} min={0} max={5} step={0.1} digits={1} unit="s" reset={1} onChange={setCross} /><button type="button" className="ms-btn" disabled={s.busy || many < 2} onClick={() => { shut(); void s.merge(cross); }}>{t('au.mergeN', { count: many })}</button></div>}</Pop>
    <span className="is-end"><IconButton tip={t('daw.snap')} keys="N" on={s.snap} onClick={() => s.setSnap(!s.snap)}><IconMagnet size={17} /></IconButton></span>
    {!(s.compact && w < 560) && <Zoom pps={pps} min={widest(total, 4)} max={600} label={t('daw.zoomIn')} onChange={(v) => set({ pps: v })} />}<IconButton tip={t('daw.fit')} disabled={!total} onClick={() => set({ pps: clamp((w - (s.compact ? 92 : 190) - 40) / total, widest(total, 4), 600) })}><IconZoomScan size={17} /></IconButton>
  </>;
};
