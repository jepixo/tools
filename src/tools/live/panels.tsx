import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  IconAppWindow, IconArrowLeft, IconArrowRight, IconBroadcast, IconCamera, IconCameraRotate, IconCopy, IconDeviceDesktop, IconDeviceMobile, IconDeviceTv, IconLayoutGrid, IconLetterT, IconLock, IconMicrophone, IconMovie, IconPencil, IconPlayerPauseFilled, IconPlayerPlayFilled, IconPlayerStopFilled,
  IconPlus, IconPower, IconRefresh, IconSparkles, IconSquare, IconStack3, IconTrash, IconUpload, IconVideo, IconVolume, IconVolumeOff, IconX, IconArrowsMaximize, IconArrowsMinimize, IconLockOpen,
} from '@tabler/icons-react';
import { HUE } from '../../app/ToolIcon';
import { cx, toast } from '../../ui';
import { openMenu, type Acts } from '../media/Ctx';
import { Choose, Fader, IconButton, NameBox, brief } from '../media/kit';
import { leaf, split, type Editor, type PaneProps, type Space } from '../media/panes';
import type { Line } from '../video/lines';
import { STAND, sizeOf, type Asset, type Stand } from '../video/model';
import { EDITORS as FILM, PlayerBody, useFull } from '../video/panels';
import { useStudio } from '../video/studio';
import { keepFit, useAir, useLive, useOuts, useSources } from './live';
import { ALL_WAYS } from './mix';
import { PLACES, isGreen } from './sets';
import { TITLES, clipOf, isOver, lineOf } from './show';
import { Sources } from './sources';
import { portrayed } from './portrait';

const nameOf = (s: { root: Parameters<typeof lineOf>[0] }, id: string) => lineOf(s.root, id)?.name ?? '';
/** A canvas the director paints a small picture of a shot on, about as wide as it is seen. */
const Tile: React.FC<{ id: string }> = ({ id }) => {
  const { director, root } = useLive(), box = useRef<HTMLCanvasElement>(null), { w, h } = sizeOf(root, 180);
  useEffect(() => { const c = box.current!, all = director.tiles.get(id) ?? new Set(); all.add(c); director.tiles.set(id, all); return () => { all.delete(c); if (!all.size) director.tiles.delete(id); }; }, [director, id]);
  return <canvas ref={box} width={w} height={h} style={{ aspectRatio: `${w} / ${h}` }} aria-hidden />;
};

/* ---------- On air ---------- */
const AirHead: React.FC<PaneProps> = () => {
  const d = useAir(), s = useLive(), c = d.change;
  return <><b className={cx('lv-tally', d.air && 'is-on')}>{d.air ? (c ? `${nameOf(s, c.from)} to ${nameOf(s, c.to)}` : nameOf(s, d.air)) : 'Nothing on air'}</b><span className="is-end" />
    <IconButton tip={d.holds ? 'Changes wait until you send them' : 'Changes to what is on air show at once'} on={d.holds} onClick={() => d.hold(!d.holds)}>{d.holds ? <IconLock size={17} /> : <IconLockOpen size={17} />}</IconButton>
    <IconButton tip="Black" disabled={!d.air} onClick={() => d.black()}><IconSquare size={17} /></IconButton></>;
};
const AirBody: React.FC<PaneProps> = () => {
  const d = useAir(), { root, open, goLive, outs } = useLive(), o = useOuts(), box = useRef<HTMLDivElement>(null), view = useRef<HTMLCanvasElement>(null), [full, big, flip] = useFull(box), { w, h } = sizeOf(root, 720), waits = useSyncExternalStore(d.often, () => d.waiting);
  // The picture itself is put here, not a copy of it. If two panels show it, the second one gets copies.
  const own = useRef(false), [copy, setCopy] = useState(false);
  useEffect(() => { const c = d.mixer.canvas, el = box.current!.querySelector('.lv-frame')!; if (!c.isConnected) { own.current = true; setCopy(false); el.prepend(c); return () => { own.current = false; c.remove(); }; } setCopy(true); return undefined; }, [d]);
  useEffect(() => (copy && view.current ? d.show(view.current) : undefined), [d, copy]);
  const shot = !isOver(root, open) && !!lineOf(root, open);
  return <div ref={box} className={cx('ms-player', 'lv-air', d.air && 'is-on', big && 'is-big')}>
    <div className="ms-stage"><div className="ms-frame lv-frame" style={{ '--ratio': w / h, aspectRatio: `${w} / ${h}` } as React.CSSProperties}>{copy && <canvas ref={view} aria-label="On air" />}
      <div className="lv-marks">{d.air && <i className="is-live">LIVE</i>}{o.rec && <i>REC</i>}{outs.opened && <i>WINDOW</i>}</div>
      {!d.air && <div className="ms-cover lv-first"><button type="button" className="ms-btn is-main" disabled={!shot} onClick={() => goLive(open)}><IconBroadcast size={18} />Go live with {nameOf({ root }, open)}</button></div>}</div></div>
    <div className="ms-transport"><Numbers /><div>{waits && <button type="button" className="ms-btn is-main" onClick={() => d.push()}><IconUpload size={17} />Send changes</button>}</div><div><IconButton tip={full ? 'Leave full screen' : 'Full screen'} onClick={flip}>{full ? <IconArrowsMinimize size={18} /> : <IconArrowsMaximize size={18} />}</IconButton></div></div>
  </div>;
};
/** What the show costs the device, in figures that were measured. */
const Numbers: React.FC = () => { const { director: d } = useLive(); useSyncExternalStore(d.often, d.beat); const s = d.stats; return <span className={cx('ms-time', 'lv-num', s.fps > 0 && s.fps < s.aim * 0.9 && 'is-low')} data-tip={`${s.ms.toFixed(1)} ms of work for each picture${s.late ? `, cameras ${Math.round(s.late)} ms behind` : ''}`}><b>{Math.round(s.fps)}</b> fps, {s.short}p</span>; };

/* ---------- The shot being worked on ---------- */
const ReadyHead: React.FC<PaneProps> = () => { const s = useLive(), d = useAir(), st = useStudio(); return <><b className={cx('lv-tally', s.open !== d.air && 'is-next')}>{nameOf(s, s.open)}</b><span className="is-end" />{s.open === d.air && <span className="lv-warn">On air now</span>}<IconButton tip="Save this frame" onClick={st.save}><IconCamera size={17} /></IconButton></>; };
const ReadyBody: React.FC<PaneProps> = (p) => {
  const s = useLive(), d = s.director, st = useStudio(), over = isOver(s.root, s.open); useEffect(() => { d.seen++; return () => { d.seen--; }; }, [d]);
  return <PlayerBody {...p} empty={over ? <></> : <div className="ms-cover lv-first"><button type="button" className="ms-btn" onClick={() => void s.camera()}><IconVideo size={18} />Camera</button><button type="button" className="ms-btn" onClick={() => void s.screen()}><IconDeviceDesktop size={18} />Screen</button><button type="button" className="ms-btn" onClick={() => st.browse('media')}><IconMovie size={18} />Film or picture</button></div>}
    foot={(full) => <><div><IconButton tip="Play it from its start" onClick={() => d.rehearse()}><IconPlayerPlayFilled size={18} /></IconButton></div><div /><div>{full}</div></>} />;
};

/* ---------- Shots ---------- */
const shotActs = (s: ReturnType<typeof useLive>, l: Line, edit: () => void): Acts => {
  const own = s.live.ways?.[l.id];
  return [{ name: 'Put on air', icon: <IconBroadcast size={17} />, run: () => s.goLive(l.id) }, { name: 'Cut to it', run: () => s.goLive(l.id, true) }, { name: 'Change it', icon: <IconPencil size={17} />, run: edit }, null,
    { name: 'Comes in by', icon: <IconDeviceTv size={17} />, more: () => [{ name: 'The way of the show', on: !own, run: () => { const { [l.id]: _, ...ways } = s.live.ways ?? {}; s.setLive({ ways }); } }, ...ALL_WAYS.map((w) => ({ name: w.name, on: own?.kind === w.id, run: () => s.setLive({ ways: { ...s.live.ways, [l.id]: { kind: w.id, long: w.long } } }) }))] },
    { name: 'Move left', icon: <IconArrowLeft size={17} />, run: () => s.moveShot(l.id, -1) }, { name: 'Move right', icon: <IconArrowRight size={17} />, run: () => s.moveShot(l.id, 1) }];
};
const ShotsHead: React.FC<PaneProps> = () => { const s = useLive(); return <><span className="is-end" /><label className="lv-quick" data-tip={s.quick ? 'A press puts a shot on air' : 'A press gets a shot ready'}><input type="checkbox" role="switch" checked={s.quick} onChange={(e) => s.setQuick(e.target.checked)} /><span>Press goes live</span></label><IconButton tip="New shot" onClick={(e) => openMenu(e, newShot(s), 'New shot')}><IconPlus size={18} /></IconButton></>; };
/** What a new shot can begin with. */
const newShot = (s: ReturnType<typeof useLive>): Acts => [{ name: 'Empty', icon: <IconPlus size={17} />, run: s.addShot }, null, ...PLACES.map((p) => ({ name: p.name, icon: <IconStack3 size={17} />, run: () => void s.addPlace(p.id) }))];
const ShotsBody: React.FC<PaneProps> = () => {
  const s = useLive(), st = useStudio(), d = useAir();
  const change = (l: Line) => { s.edit(l.id); if (st.compact) st.show('props'); };
  const copy = (l: Line) => st.copyLine(l.id), drop = (l: Line) => { if (s.shots.length < 2) { toast('A show needs at least one shot'); return; } if (d.air === l.id) { toast(`${l.name} is on air. Take it off first.`, 'bad'); return; } if (s.open === l.id) s.edit(s.shots.find((x) => x.id !== l.id)!.id); st.dropLine(l.id); };
  return <div className="lv-shots">{s.shots.map((l, i) => { const on = d.air === l.id || d.change?.to === l.id, next = s.open === l.id && !on; return (
    <div key={l.id} className={cx('lv-shot', on && 'is-on', next && 'is-next', s.open === l.id && 'is-open')} onContextMenu={(e) => openMenu(e, [...shotActs(s, l, () => change(l)), null, { name: 'Copy', icon: <IconCopy size={17} />, run: () => copy(l) }, { name: 'Delete', icon: <IconTrash size={17} />, bad: true, run: () => drop(l) }], l.name)}>
      <button type="button" className="lv-pic" aria-label={`${s.quick ? 'Put on air' : 'Get ready'}: ${l.name}${on ? ', on air' : ''}`} aria-pressed={on} onClick={() => s.press(l.id)} onDoubleClick={() => s.goLive(l.id)}><Tile id={l.id} /><em>{i + 1}</em>{on && <b>On air</b>}{next && <b>Ready</b>}</button>
      <div><NameBox className="lv-named" label={`Name of ${l.name}`} value={l.name} onName={(v) => st.renameLine(l.id, v)} /><IconButton tip={`More for ${l.name}`} onClick={(e) => openMenu(e, [...shotActs(s, l, () => change(l)), null, { name: 'Copy', icon: <IconCopy size={17} />, run: () => copy(l) }, { name: 'Delete', icon: <IconTrash size={17} />, bad: true, run: () => drop(l) }], l.name)}><IconPencil size={15} /></IconButton></div>
    </div>); })}
    <button type="button" className="ms-tray lv-new" onClick={(e) => openMenu(e, newShot(s), 'New shot')}><svg aria-hidden><rect x="1.5" y="1.5" rx="10" /></svg><IconPlus size={24} stroke={2.2} /><span>New shot</span></button></div>;
};

/* ---------- Switching ---------- */
/** What a way looks like half done. Until its picture is made there is a plain tile of the same size. */
const Portrait: React.FC<{ id: string }> = ({ id }) => { const [src, setSrc] = useState<string>(), here = useRef(true); useEffect(() => { here.current = true; const now = portrayed(id, (url) => { if (here.current) setSrc(url); }); if (now) setSrc(now); return () => { here.current = false; }; }, [id]); return src ? <img src={src} alt="" draggable={false} /> : <i />; };
const SwitchBody: React.FC<PaneProps> = ({ w }) => {
  const s = useLive(), d = useAir(), { way } = s.live, ready = s.open !== d.air && !isOver(s.root, s.open) && !!lineOf(s.root, s.open), bar = useRef<HTMLInputElement>(null);
  // While a way runs by itself, the bar goes along with it.
  useEffect(() => { let raf = 0; const go = () => { const el = bar.current, c = d.change; if (el && document.activeElement !== el || (el && c?.since !== undefined)) { const v = c ? c.p : 0; el!.value = String(v); el!.style.setProperty('--p', String(v)); } raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); return () => cancelAnimationFrame(raf); }, [d]);
  const pick = (id: string, long: number) => { s.setLive({ way: { kind: id, long } }); d.mixer.ready(id); };
  return <div className={cx('lv-switch', w < 260 && 'is-slim')}>
    <div className="lv-go"><button type="button" className="ms-btn" disabled={!ready} onClick={() => s.take(true)} data-tip="Space">Cut</button><button type="button" className="ms-btn is-main" disabled={!ready} onClick={() => s.take()} data-tip="Enter">{(ALL_WAYS.find((x) => x.id === way.kind) ?? ALL_WAYS[1]).name}</button></div>
    <label className="lv-bar"><span>By hand</span><input ref={bar} type="range" min={0} max={1} step={0.001} defaultValue={0} disabled={!ready && !d.change} onInput={(e) => { const v = +e.currentTarget.value, was = d.air; e.currentTarget.style.setProperty('--p', String(v)); d.bar(s.open, v); if (v >= 1) { e.currentTarget.blur(); if (was) s.edit(was); } }} onPointerUp={(e) => e.currentTarget.blur()} /></label>
    <div className="lv-ways" role="radiogroup" aria-label="Transition">{ALL_WAYS.map((x) => <button key={x.id} type="button" role="radio" aria-checked={way.kind === x.id} onClick={() => pick(x.id, x.long)}><Portrait id={x.id} /><span>{x.name}</span></button>)}</div>
    {way.kind !== 'cut' && <Fader label="Length" value={way.long} min={0.1} max={4} step={0.05} digits={2} unit="s" reset={ALL_WAYS.find((x) => x.id === way.kind)?.long ?? 0.6} onChange={(long) => s.setLive({ way: { ...way, long } }, 'way')} />}
  </div>;
};

/* ---------- Sources ---------- */
const SourcesHead: React.FC<PaneProps> = () => { const s = useLive(); return <><span className="is-end" /><IconButton tip={s.loud ? 'You hear the show here' : 'Hear the show here. Use headphones if a microphone is on.'} on={s.loud} onClick={() => s.setLoud(!s.loud)}>{s.loud ? <IconVolume size={17} /> : <IconVolumeOff size={17} />}</IconButton></>; };
const LOOK = { camera: IconVideo, screen: IconDeviceDesktop, sound: IconMicrophone };
const SourcesBody: React.FC<PaneProps> = () => {
  const s = useLive(), st = useStudio(), all = useSources(); useAir(); const list = st.assets.filter((a) => !a.line && !a.hidden), busy = useRef(false);
  const cameras = async (e: React.MouseEvent) => { const at = { clientX: e.clientX, clientY: e.clientY, preventDefault: () => undefined, stopPropagation: () => undefined }, l = (await Sources.devices('videoinput')).filter((d) => d.label), phone = matchMedia('(pointer: coarse)').matches; if (l.length < 2 && !phone) { await s.camera(); return; } openMenu(at, phone && l.length < 2 ? [{ name: 'Front camera', run: () => void s.camera(undefined, false) }, { name: 'Back camera', run: () => void s.camera(undefined, true) }] : l.map((d) => ({ name: d.label, on: st.assets.some((a) => a.from === d.deviceId && all.isOn(a.id)), run: () => void s.camera(d.deviceId) })), 'Camera'); };
  const mics = async (e: React.MouseEvent) => { const at = { clientX: e.clientX, clientY: e.clientY, preventDefault: () => undefined, stopPropagation: () => undefined }, l = (await Sources.devices('audioinput')).filter((d) => d.label); if (l.length < 2) { await s.microphone(); return; } openMenu(at, l.map((d) => ({ name: d.label, run: () => void s.microphone(d.deviceId) })), 'Microphone'); };
  const acts = (a: Asset): Acts => [a.kind !== 'audio' && { name: 'New shot with it', icon: <IconLayoutGrid size={17} />, run: () => s.put(a, true) }, a.kind !== 'audio' && { name: 'Add to this shot', icon: <IconPlus size={17} />, run: () => s.put(a) }, a.kind === 'video' && { name: 'Remove green screen', icon: <IconSparkles size={17} />, on: isGreen(clipOf(s.root, a.id)), off: !clipOf(s.root, a.id), run: () => s.green(a, !isGreen(clipOf(s.root, a.id))) }, a.live === 'camera' && { name: 'Other side', icon: <IconCameraRotate size={17} />, run: () => void (async () => { if (busy.current) return; busy.current = true; const front = all.all.get(a.id)?.stream?.getVideoTracks()[0]?.getSettings().facingMode !== 'environment'; await all.camera(a.id, undefined, { back: front }); busy.current = false; })() }, !a.live && { name: 'From the start', icon: <IconRefresh size={17} />, run: () => all.run(a.id, true, true) }, null, { name: 'Remove', icon: <IconTrash size={17} />, bad: true, run: () => s.forget(a) }];
  return <div className="lv-list">
    <div className="lv-add"><button type="button" className="ms-btn" onClick={(e) => void cameras(e)}><IconVideo size={18} />Camera</button><button type="button" className="ms-btn" onClick={() => void s.screen()}><IconDeviceDesktop size={18} />Screen</button><button type="button" className="ms-btn" onClick={(e) => void mics(e)}><IconMicrophone size={18} />Microphone</button><button type="button" className="ms-btn" onClick={() => st.browse('media')}><IconMovie size={18} />File</button></div>
    {!list.length && <p className="ms-note">A camera or a microphone only starts when you press for it. Nothing leaves this device until you record or send.</p>}
    {list.map((a) => { const Icon = a.live ? LOOK[a.live] : a.kind === 'audio' ? IconVolume : IconMovie, x = all.all.get(a.id), on = a.live ? all.isOn(a.id) : all.runs(a.id); return <div key={a.id} className={cx('lv-row', on && 'is-on')} onContextMenu={(e) => openMenu(e, acts(a), a.name)}>
      <i>{a.thumb ? <img src={a.thumb} alt="" /> : <Icon size={20} />}</i><button type="button" className="lv-name" onClick={(e) => openMenu(e, acts(a), a.name)}><b>{a.name}</b><span>{a.live ? (on ? (a.live === 'sound' ? 'On' : `On, ${x?.el?.videoWidth || a.w} × ${x?.el?.videoHeight || a.h}`) : 'Off') : a.kind === 'image' ? 'Picture' : on ? 'Playing' : 'Stopped'}</span></button>
      {a.live ? <IconButton tip={on ? 'Turn it off' : 'Turn it on'} on={on} onClick={() => void s.wake(a)}><IconPower size={18} /></IconButton> : a.kind !== 'image' && <IconButton tip={on ? 'Stop' : 'Play'} onClick={() => { if (!x) all.play(a); all.hold(a.id); }}>{on ? <IconPlayerPauseFilled size={17} /> : <IconPlayerPlayFilled size={17} />}</IconButton>}
    </div>; })}
  </div>;
};

/* ---------- Titles ---------- */
const TitlesBody: React.FC<PaneProps> = () => {
  const s = useLive(), st = useStudio(), d = useAir();
  return <div className="lv-list">
    {s.overs.map((l) => { const on = d.isOver(l.id); return <div key={l.id} className={cx('lv-title', on && 'is-on', s.open === l.id && 'is-open')}>
      <header><button type="button" role="switch" aria-checked={on} className="lv-flip" aria-label={`${l.name} on air`} onClick={() => d.over(l.id, !on)}><i /></button><NameBox className="lv-named" label={`Name of ${l.name}`} value={l.name} onName={(v) => st.renameLine(l.id, v)} /><IconButton tip="Change how it looks" on={s.open === l.id} onClick={() => { s.edit(l.id); if (st.compact) st.show('live.depth'); }}><IconPencil size={16} /></IconButton><IconButton tip="Remove" onClick={() => { d.over(l.id, false); if (s.open === l.id) s.edit(s.shots[0].id); st.dropLine(l.id); }}><IconX size={16} /></IconButton></header>
      {l.project.texts.map((x) => <div key={x.id} className="lv-words"><input className="ms-field" aria-label={`Words in ${l.name}`} value={x.text} spellCheck={false} disabled={x.runs === 'now'} onChange={(e) => s.write(l.id, (p) => ({ ...p, texts: p.texts.map((y) => (y.id === x.id ? { ...y, text: e.target.value } : y)) }), `w${x.id}`)} />{/^\d{1,4}$/.test(x.text) && [-1, 1].map((n) => <button key={n} type="button" className="ms-chip" aria-label={n < 0 ? 'One less' : 'One more'} onClick={() => s.write(l.id, (p) => ({ ...p, texts: p.texts.map((y) => (y.id === x.id ? { ...y, text: String(Math.max(0, (parseInt(y.text, 10) || 0) + n)) } : y)) }))}>{n < 0 ? '−' : '+'}</button>)}</div>)}
    </div>; })}
    {!s.overs.length && <p className="ms-note">A title lies over every shot. Turn it on and off with its switch, and change its words while it is on air.</p>}
    <div className="lv-add">{TITLES.map((t) => <button key={t.id} type="button" className="ms-btn" onClick={() => s.addTitle(t)}><IconPlus size={16} />{t.name}</button>)}</div>
  </div>;
};

/* ---------- Depth ---------- */
const DepthBody: React.FC<PaneProps> = () => {
  const s = useLive(), st = useStudio(), p = st.project, g = p.stage, set = (v: Partial<Stand>, tag: string) => s.write(s.open, (q) => ({ ...q, stage: { ...STAND, ...q.stage, ...v } }), tag), layers = [...p.texts.map((x) => ({ id: x.id, name: x.text || 'Text', deep: x.deep ?? 0, kind: 'text' as const })), ...p.clips.map((c) => ({ id: c.id, name: c.name ?? st.byId.get(c.asset)?.name ?? 'Layer', deep: c.deep ?? 0, kind: 'clip' as const }))];
  return <div className="lv-list lv-depth">
    <label className="ms-line"><span>Depth on this shot</span><input type="checkbox" role="switch" checked={!!g} onChange={(e) => (e.target.checked ? set({}, 'on') : s.write(s.open, ({ stage: _, ...q }) => q))} /></label>
    {g ? <><h4>Camera</h4><Fader label="Left and right" value={g.x} min={-1} max={1} step={0.01} digits={2} reset={0} onChange={(x) => set({ x }, 'x')} /><Fader label="Up and down" value={g.y} min={-1} max={1} step={0.01} digits={2} reset={0} onChange={(y) => set({ y }, 'y')} /><Fader label="Drifts by itself" value={g.sway} min={0} max={2} step={0.01} digits={2} reset={STAND.sway} onChange={(sway) => set({ sway }, 'sway')} /><Fader label="How fast" value={g.pace} min={0} max={2} step={0.01} digits={2} reset={STAND.pace} onChange={(pace) => set({ pace }, 'pace')} />
      <h4>Light</h4><Fader label="Shadows" value={g.shade} min={0} max={1} step={0.01} digits={2} reset={STAND.shade} onChange={(shade) => set({ shade }, 'shade')} /><Fader label="Near looks larger" value={g.near} min={0} max={1} step={0.01} digits={2} reset={STAND.near} onChange={(near) => set({ near }, 'near')} />
      <h4>How far in front</h4>{layers.map((l) => <Fader key={l.id} label={l.name} value={l.deep} min={-1} max={1} step={0.01} digits={2} reset={0} onChange={(v) => s.write(s.open, (q) => (l.kind === 'text' ? { ...q, texts: q.texts.map((x) => (x.id === l.id ? { ...x, deep: v } : x)) } : { ...q, clips: q.clips.map((c) => (c.id === l.id ? { ...c, deep: v } : c)) }), `d${l.id}`)} />)}</>
      : <p className="ms-note">Layers then stand at different distances. They shift against each other as the camera drifts, and throw shadows.</p>}
  </div>;
};

/* ---------- Sending it out ---------- */
/** What OBS needs, in the order in which it is done. */
const Clean: React.FC = () => {
  const o = useOuts(), s = useLive();
  return <><h4>OBS on a computer</h4><button type="button" className="ms-btn" aria-pressed={o.opened} onClick={() => o.open()}><IconAppWindow size={18} />{o.opened ? 'Close the clean window' : 'Open the clean window'}</button>
    <label className="ms-line"><span>Let the sound be heard, for OBS</span><input type="checkbox" role="switch" checked={s.loud} onChange={(e) => s.setLoud(e.target.checked)} /></label>
    <details className="lv-how"><summary>How to stream with OBS</summary><ol>
      <li>Open the clean window. It shows only the picture on air.</li>
      <li>In OBS, press + under Sources. On Windows or Linux choose Window Capture. On a Mac choose macOS Screen Capture, then Window Capture.</li>
      <li>Pick the window named Live output.</li>
      <li>Hold Alt (Option on a Mac) and drag the top edge down until the address bar is gone. Then press Ctrl+F (Cmd+F) to fit it.</li>
      <li>For sound, turn on the switch above, and tick Capture Audio on the source if OBS shows it. Wear headphones while a microphone is on.</li>
      <li>In OBS, open Settings, then Stream, and sign in to YouTube or Twitch. Press Start Streaming.</li>
    </ol><p className="ms-note">Keep the clean window open and uncovered. A browser can stop drawing a window that is hidden or made small.</p></details></>;
};
/** What an app that streams the screen of a phone needs. */
const Alone: React.FC = () => {
  const d = useAir(), { bare } = useLive();
  return <><h4>A phone, or this whole screen</h4><button type="button" className="ms-btn" disabled={!d.air} onClick={bare}><IconDeviceMobile size={18} />Show only the picture</button><p className="ms-note">{d.air ? 'Swipe for the next shot. Tap twice to fill the screen. Hold a finger on it to come back.' : 'Put a shot on air first.'}</p>
    <details className="lv-how"><summary>How to stream from a phone</summary><ol>
      <li>Get an app that streams the screen of a phone, such as Streamlabs, and sign in to YouTube or Twitch there.</li>
      <li>Here, put a shot on air and press Show only the picture.</li>
      <li>Start the screen stream in that app, then come back here.</li>
      <li>Let that app use the microphone, and leave it off here. Most phones give it to one app at a time.</li>
    </ol><p className="ms-note">For an upright stream, choose an upright shape under Project first. Turn off notifications, as they would be seen too.</p></details></>;
};
const SendBody: React.FC<PaneProps> = () => {
  const s = useLive(), st = useStudio(), d = useAir(), o = useOuts(), [place, setPlace] = useState(''), [key, setKey] = useState(''), [fit, setFit] = useState({ short: d.wanted, fps: d.aim, rate: o.rate }), c = o.cast, busy = o.busy;
  const put = (v: Partial<typeof fit>) => { const n = { ...fit, ...v }; setFit(n); keepFit(n); o.rate = n.rate; if (n.short !== d.wanted || n.fps !== d.aim) d.want(n.short, n.fps); };
  return <div className="lv-list lv-send">
    <h4>Picture</h4><Choose label="Size" value={fit.short} items={[[1080, '1080p'], [720, '720p'], [480, '480p'], [360, '360p']]} onChange={(v) => !busy && put({ short: +v })} /><Choose label="Pictures a second" value={fit.fps} items={[[60, '60'], [30, '30'], [24, '24']]} onChange={(v) => !busy && put({ fps: +v })} /><Fader label="Megabits a second" value={fit.rate} min={1} max={20} step={0.5} digits={1} reset={6} onChange={(rate) => put({ rate })} />
    {d.short < d.wanted && <p className="ms-note">Drawn at {d.short}p for now, so that no pictures are lost on this device.</p>}{busy && <p className="ms-note">Size and pictures a second can change once the recording and the stream have ended.</p>}
    {st.compact ? <><Alone /><Clean /></> : <><Clean /><Alone /></>}
    <h4>Stream by WHIP</h4>{c ? <><dl><dt>State</dt><dd>{c.state === 'live' ? `Live for ${brief((performance.now() - c.since) / 1000)}` : c.state === 'again' ? 'Reconnecting' : 'Connecting'}</dd><dt>Sent</dt><dd>{(c.bits / 1e6).toFixed(1)} Mbit/s, {Math.round(c.fps)} fps</dd><dt>There and back</dt><dd>{Math.round(c.trip)} ms{c.lost > 0.5 && `, ${c.lost.toFixed(1)}% lost`}</dd></dl><button type="button" className="ms-btn is-main" onClick={() => o.end()}><IconPlayerStopFilled size={18} />End the stream</button></>
      : <form onSubmit={(e) => { e.preventDefault(); void o.send(place, key).then(() => setKey('')); }} autoComplete="off"><input className="ms-field" aria-label="Address of the service" placeholder="https:// address of the service" value={place} onChange={(e) => setPlace(e.target.value)} spellCheck={false} /><input className="ms-field" type="password" aria-label="Stream key" placeholder="Stream key" autoComplete="off" data-1p-ignore data-lpignore="true" value={key} onChange={(e) => setKey(e.target.value)} /><button type="submit" className="ms-btn is-main" disabled={!place.trim() || !d.air}><IconBroadcast size={18} />Start the stream</button><p className="ms-note">{d.air ? 'The key is used for this stream only. It is not saved, and it is not part of the project.' : 'Put a shot on air first.'}</p></form>}
    {s.outs.rec && <p className="ms-note">Recording, {(s.outs.rec.size / 1e6).toFixed(0)} MB so far.</p>}
  </div>;
};

const G = 'Live';
/** Every panel of the video studio, with the ones for a show in front. */
export const EDITORS: Record<string, Editor> = {
  'live.air': { name: 'On air', group: G, icon: IconBroadcast, hue: HUE.red, Head: AirHead, Body: AirBody }, 'live.shots': { name: 'Shots', group: G, icon: IconLayoutGrid, hue: HUE.yellow, Head: ShotsHead, Body: ShotsBody }, 'live.switch': { name: 'Switch', group: G, icon: IconDeviceTv, hue: HUE.red, Body: SwitchBody },
  'live.sources': { name: 'Sources', group: G, icon: IconVideo, hue: HUE.blue, Head: SourcesHead, Body: SourcesBody }, 'live.titles': { name: 'Titles', group: G, icon: IconLetterT, hue: HUE.yellow, Body: TitlesBody }, 'live.depth': { name: 'Depth', group: G, icon: IconStack3, hue: HUE.blue, Body: DepthBody }, 'live.send': { name: 'Send', group: G, icon: IconBroadcast, hue: HUE.green, Body: SendBody },
  ...Object.fromEntries(Object.entries(FILM).filter(([id]) => !['timeline', 'export', 'curves', 'd.time', 'au.tracks', 'au.wave', 'au.auto'].includes(id))),
  player: { name: 'Ready', group: G, icon: IconSparkles, hue: HUE.green, Head: ReadyHead, Body: ReadyBody },
};
export const ship = (): Space[] => [
  { id: 'live', name: 'Live', root: split('y', 0.56, split('x', 0.5, leaf('player'), leaf('live.air')), split('x', 0.2, leaf('live.sources'), split('x', 0.42, leaf('live.shots'), split('x', 0.5, leaf('live.switch'), leaf('live.titles'))))) },
  { id: 'build', name: 'Build', root: split('x', 0.22, leaf('library'), split('x', 0.68, split('y', 0.7, leaf('player'), leaf('live.shots')), split('y', 0.5, leaf('props'), leaf('live.depth')))) },
  { id: 'nodes', name: 'Nodes', root: split('y', 0.74, split('x', 0.38, split('y', 0.5, leaf('player'), leaf('live.air')), leaf('nodes')), leaf('live.shots')) },
  { id: 'sound', name: 'Sound', root: split('y', 0.5, split('x', 0.45, leaf('live.air'), split('x', 0.4, leaf('live.sources'), leaf('live.shots'))), split('x', 0.5, leaf('au.mixer'), leaf('au.rack', { aim: 'track' }))) },
  { id: 'send', name: 'Send', root: split('x', 0.7, split('y', 0.7, leaf('live.air'), leaf('live.shots')), split('y', 0.62, leaf('live.send'), leaf('live.switch'))) },
];
