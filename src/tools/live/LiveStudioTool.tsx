import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { IconAdjustments, IconBroadcast, IconDeviceTv, IconLayoutGrid, IconLetterT, IconPlayerRecordFilled, IconPlayerStopFilled, IconSettings, IconSparkles, IconVideo, IconVolume } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { HUE } from '../../app/ToolIcon';
import { toast } from '../../ui';
import { trackOf } from '../audio/mixer';
import { brief, uid } from '../media/kit';
import { Film } from '../video/VideoStudioTool';
import { emptyLike, freshName, withLine, writeLine } from '../video/lines';
import { sizeOf, type Asset, type Live, type Project } from '../video/model';
import type { Hands, Suit, Worn } from '../video/suit';
import { feeds } from '../video/feeds';
import { Director } from './director';
import { LiveContext, fitWas, useOuts, type Stage } from './live';
import { Outs } from './outs';
import { EDITORS, ship } from './panels';
import { PLACES, nextEye, greenOut, isGreen, placed } from './sets';
import { begun, clipOf, looksOf, isOver, lineOf, liveOf, oversIn, settled, shotsOf, shown, titled, with_, type Title } from './show';
import { Sources, liveAsset } from './sources';
import './live.css';

const HUES = [HUE.red, HUE.blue, HUE.green, HUE.yellow];
/** Whether something can be heard: microphones, films, music and shared screens. */
const sounds = (a: Asset) => !a.line && !a.hidden && (a.kind === 'audio' || (a.kind === 'video' && a.live !== 'camera'));
/** The mixer has a track for every source. They carry no clips, as what is heard comes in live. */
const desk: Suit['desk'] = (root, assets) => {
  const had = root.sound?.tracks ?? [], l = [...assets.values()].filter(sounds), kept = had.filter((t) => t.bus || l.some((a) => a.id === t.id)), more = l.filter((a) => !had.some((t) => t.id === a.id)).map((a, i) => { const { clips: _, ...t } = trackOf(a.name, HUES[(had.length + i) % 4]); return { ...t, id: a.id }; });
  return { master: root.sound?.master ?? { gain: 1, fx: [] }, tracks: [...kept, ...more].map((t) => ({ ...t, name: assets.get(t.id)?.name ?? t.name, clips: [] })) };
};
const desked: Suit['desked'] = (root, _was, now) => ({ ...root, sound: { master: now.master, tracks: now.tracks.map(({ clips: _, ...t }) => t) } });

const Top: React.FC<{ name: string }> = ({ name }) => {
  const outs = useOuts(), [, tick] = useState(0); useEffect(() => { if (!outs.rec && !outs.cast) return; const w = window.setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(w); }, [outs.rec, outs.cast]);
  const on = !!outs.rec; return <>{outs.cast && <span className={`lv-sign is-${outs.cast.state}`}><IconBroadcast size={17} />{outs.cast.state === 'live' ? brief((performance.now() - outs.cast.since) / 1000) : outs.cast.state === 'again' ? 'Reconnecting' : 'Connecting'}</span>}
    <button type="button" className={`ms-btn is-main lv-rec${on ? ' is-hot' : ''}`} aria-pressed={on} onClick={() => void outs.record(name)}>{on ? <IconPlayerStopFilled size={18} /> : <IconPlayerRecordFilled size={18} />}{on ? brief((performance.now() - outs.rec!.since) / 1000) : 'Record'}</button></>;
};

function use({ studio, reels, root, open, goTo, writeRoot, setAssets, setSel, setSheet, away }: Hands): Worn {
  const { engine, assets, byId, compact } = studio, now = useRef({ root, open, assets, byId }); now.current = { root, open, assets, byId };
  const [{ sources, director, outs }] = useState(() => { const sources = new Sources(), director = new Director(engine, reels, sources, root); return { sources, director, outs: new Outs(director, () => engine.sound) }; });
  const [quick, setQuick] = useState(compact), [loud, setLoud] = useState(false);
  useEffect(() => { const f = fitWas(); outs.rate = f.rate; director.want(f.short, f.fps); director.start(); return () => { outs.quit(); director.dispose(); }; }, [director, outs]);
  // In StrictMode and after a fast change the studio comes back with the same director, which has to take hold of its engine again.
  useEffect(() => { engine.onPlay = () => director.rehearse(); engine.hear(loud ? 1 : 0); }, [engine, director, loud]);
  useLayoutEffect(() => { director.load(root, byId, open); }, [director, root, byId, open]);
  useEffect(() => { director.picked = !!studio.sel; }, [director, studio.sel]);
  useEffect(() => { sources.keep(new Set(assets.map((a) => a.id))); }, [sources, assets]);
  // Nothing is left on by accident, and closing the page by mistake would end the show.
  useEffect(() => { const stay = (e: BeforeUnloadEvent) => { if (outs.watched) e.preventDefault(); }; window.addEventListener('beforeunload', stay); return () => window.removeEventListener('beforeunload', stay); }, [outs]);
  const awake = useRef<WakeLockSentinel | null>(null); useEffect(() => { const ask = () => { if (!document.hidden && outs.watched && !awake.current) void navigator.wakeLock?.request('screen').then((l) => { awake.current = l; l.addEventListener('release', () => { awake.current = null; }); }).catch(() => undefined); else if (!outs.watched) void awake.current?.release(); }; const off = outs.sub(ask); document.addEventListener('visibilitychange', ask); return () => { off(); document.removeEventListener('visibilitychange', ask); void awake.current?.release(); }; }, [outs]);

  const write = useCallback((id: string, fn: (p: Project) => Project, tag?: string) => writeRoot((r) => writeLine(r, id, fn), tag && `${id}${tag}`), [writeRoot]);
  const setLive = useCallback((p: Partial<Live>, tag?: string) => writeRoot((r) => ({ ...r, live: { ...liveOf(r), ...p } }), tag && `live${tag}`), [writeRoot]);
  const edit = useCallback((id: string) => { setSel(null); goTo([id]); }, [goTo, setSel]);
  const goLive = useCallback((id: string, cut = false) => { director.take(id, cut ? { kind: 'cut', long: 0 } : undefined); }, [director]);
  const take = useCallback((cut = false) => { const { open: id, root: r } = now.current, was = director.air; if (!lineOf(r, id) || isOver(r, id) || id === was) return; goLive(id, cut); if (was) edit(was); }, [director, goLive, edit]);
  const press = useCallback((id: string) => { if (quick) goLive(id); edit(id); if (quick && compact) setSheet(''); }, [quick, compact, goLive, edit, setSheet]);
  const bare = useCallback(() => void outs.bare((n) => { const l = shotsOf(now.current.root), i = l.findIndex((x) => x.id === (director.change?.to ?? director.air)), to = l[(i + n + l.length) % l.length]; if (!to || (to.id === director.air && !director.change)) return; goLive(to.id); edit(to.id); }), [outs, director, goLive, edit]);
  const addShot = useCallback(() => { const id = uid(); writeRoot((r) => withLine(r, { id, name: freshName(r, 'Shot'), project: emptyLike(r) })); edit(id); }, [writeRoot, edit]);
  const addPlace = useCallback(async (which: string) => {
    const place = PLACES.find((x) => x.id === which)!, { root: r, open: at, byId: all } = now.current, films = (l?: { project: Project }) => l?.project.clips.map((c) => all.get(c.asset)).filter((a): a is Asset => !!a && !a.design && a.kind === 'video'), a = films(lineOf(r, at))?.find((x) => x.live !== 'screen') ?? [...all.values()].find((x) => x.live === 'camera');
    const again = nextEye(r, place, (x) => { const q = all.get(x); return q?.hidden && !q.live ? q.name : undefined; }); if (again) { const id = uid(); writeRoot((q) => withLine(q, { id, name: freshName(q, place.name), project: again })); edit(id); return; }
    const { blank } = await import('../video/Sketch'), { w, h } = sizeOf(r, 720), made = await placed(emptyLike(r), place, (name) => blank(w, h, 30, name), a && { a, looks: clipOf(r, a.id) }), id = uid(); setAssets((l) => [...l, ...made.assets]); writeRoot((q) => withLine(q, { id, name: freshName(q, place.name), project: made.project })); edit(id); if (a && !isGreen(clipOf(r, a.id))) toast(`With a green wall behind you, choose Remove green screen on ${a.name}`);
  }, [writeRoot, setAssets, edit]);
  const green = useCallback((a: Asset, on: boolean) => writeRoot((r) => ({ ...r, lines: r.lines?.map((l) => (l.project.clips.some((c) => c.asset === a.id) ? { ...l, project: { ...l.project, clips: l.project.clips.map((c) => (c.asset === a.id ? { ...c, nodes: on ? greenOut(c.nodes) : c.nodes?.filter((n) => n.fx !== 'chroma') } : c)) } } : l)) })), [writeRoot]);
  const addTitle = useCallback((t: Title) => { const l = titled(now.current.root, t); writeRoot((r) => withLine({ ...r, live: { ...liveOf(r), over: [...liveOf(r).over, l.id] } }, l)); edit(l.id); if (!compact) return; setSheet('live.titles'); }, [writeRoot, edit, compact, setSheet]);
  const moveShot = useCallback((id: string, by: number) => writeRoot((r) => { const l = [...(r.lines ?? [])], s = shotsOf(r), i = s.findIndex((x) => x.id === id), to = s[i + by]; if (!to) return r; const a = l.findIndex((x) => x.id === id), b = l.findIndex((x) => x.id === to.id); [l[a], l[b]] = [l[b], l[a]]; return { ...r, lines: l }; }), [writeRoot]);
  /** Shows a source. The first one fills a shot of its own, and `fresh` always makes one. */
  const put = useCallback((a: Asset, fresh = false) => {
    const { root: r, open: id } = now.current, at = lineOf(r, id), bare = at && !at.project.clips.length && !at.project.texts.length; if (a.kind === 'audio') return;
    if (!fresh || (bare && !isOver(r, id))) { write(id, (p) => with_(p, a, isOver(r, id), clipOf(r, a.id))); return; }
    const own = uid(); writeRoot((q) => withLine(q, { id: own, name: a.name, project: { ...emptyLike(q), clips: [{ ...shown(a, true), ...looksOf(clipOf(q, a.id)) }] } })); edit(own);
  }, [write, writeRoot, edit]);
  /** A small picture of a camera, for the lists. It is taken once somebody has had the time to look into it. */
  const portray = (id: string) => void setTimeout(() => { const f = feeds.get(id)?.now(); if (!f) return; const c = document.createElement('canvas'), k = 240 / Math.max(f.w, f.h); c.width = Math.round(f.w * k); c.height = Math.round(f.h * k); c.getContext('2d')!.drawImage(f.src, 0, 0, c.width, c.height); const thumb = c.toDataURL('image/webp', 0.7); setAssets((l) => l.map((x) => (x.id === id ? { ...x, thumb } : x))); }, 1200);
  const add = useCallback((a: Asset, fresh: boolean) => { if (a.live !== 'sound') portray(a.id); setAssets((l) => [...l, a]); if (a.kind !== 'audio') put(a, fresh); }, [setAssets, put]);
  const naming = (word: string) => { const n = now.current.assets.filter((a) => a.name.startsWith(word)).length; return n ? `${word} ${n + 1}` : word; };
  const camera = useCallback(async (from?: string, back?: boolean) => { const id = uid(), got = await sources.camera(id, from, { back, tall: director.wanted > 720 ? 1080 : 720, fps: director.aim }); if (got) add(liveAsset('camera', naming('Camera'), got.w, got.h, got.from, id), true); }, [sources, director, add]);
  const screen = useCallback(async () => { const id = uid(), got = await sources.screen(id); if (got) add(liveAsset('screen', naming('Screen'), got.w, got.h, undefined, id), true); }, [sources, add]);
  const microphone = useCallback(async (from?: string) => { const id = uid(), got = await sources.microphone(id, from); if (got) add(liveAsset('sound', naming('Microphone'), 0, 0, got.from, id), false); }, [sources, add]);
  const wake = useCallback(async (a: Asset) => { if (sources.all.get(a.id)?.stream) { sources.off(a.id); return; } const got = a.live === 'camera' ? await sources.camera(a.id, a.from, { tall: director.wanted > 720 ? 1080 : 720, fps: director.aim }) : a.live === 'screen' ? await sources.screen(a.id) : await sources.microphone(a.id, a.from); if (got && got.w && (got.w !== a.w || got.h !== a.h) && a.live !== 'sound') setAssets((l) => l.map((x) => (x.id === a.id ? { ...x, w: got.w, h: got.h } : x))); }, [sources, director, setAssets]);
  const forget = useCallback((a: Asset) => { const r = now.current.root, on = (r.lines ?? []).filter((l) => l.project.clips.some((c) => c.asset === a.id)).length; if (on && !confirm(`${a.name} is on ${on === 1 ? 'a shot' : `${on} shots`}. Remove it from there too?`)) return; sources.off(a.id); writeRoot((q) => ({ ...q, lines: q.lines?.map((l) => (l.project.clips.some((c) => c.asset === a.id) ? { ...l, project: { ...l.project, clips: l.project.clips.filter((c) => c.asset !== a.id) } } : l)) })); setAssets((l) => l.filter((x) => x.id !== a.id)); }, [sources, writeRoot, setAssets]);

  const stage = useMemo((): Stage => ({ director, sources, outs, root, live: liveOf(root), open, shots: shotsOf(root), overs: oversIn(root), quick, setQuick, loud, setLoud, edit, take, press, goLive, bare, addShot, addPlace, green, setLive, addTitle, write, moveShot, camera, screen, microphone, wake, put, forget }), [director, sources, outs, root, open, quick, loud, edit, take, press, goLive, bare, addShot, addPlace, green, setLive, addTitle, write, moveShot, camera, screen, microphone, wake, put, forget]);
  return {
    wrap: (all) => <LiveContext.Provider value={stage}>{all}</LiveContext.Provider>,
    acts: <LiveContext.Provider value={stage}><Top name={studio.name} /></LiveContext.Provider>,
    clear: () => { if (outs.busy) toast('The recording ended with the show it belongs to'); outs.quit(); director.clear(); },
    key: (e) => {
      if (away || e.ctrlKey || e.metaKey) return false; const k = e.key.toLowerCase(), n = /^Digit([1-9])$/.exec(e.code)?.[1], on = (e.target as HTMLElement).closest?.('button:focus-visible, [role=radiogroup], .pn-bar, [role=separator], input');
      if (n) { const l = stage.shots[+n - 1]; if (!l) return false; if (e.shiftKey) { goLive(l.id); edit(l.id); } else press(l.id); return true; }
      if (on) return false; if (k === ' ') { take(true); return true; } if (k === 'enter') { take(); return true; }
      // These cut a film, and there is none here.
      return ['s', 'q', 'w', 'i', 'o', 'arrowleft', 'arrowright', 'home', 'end'].includes(k);
    },
    keys: (key) => <>{key('Shots', <IconLayoutGrid size={22} />, () => setSheet(''))}{key('Sources', <IconVideo size={22} />, () => setSheet('live.sources'))}{key('Titles', <IconLetterT size={22} />, () => setSheet('live.titles'))}{key('Switch', <IconDeviceTv size={22} />, () => setSheet('live.switch'))}{key('Send', <IconBroadcast size={22} />, () => setSheet('live.send'))}{key('Sound', <IconVolume size={22} />, () => setSheet('au.mixer'))}{key('Effects', <IconSparkles size={22} />, () => setSheet('effects'))}{key('Depth', <IconAdjustments size={22} />, () => setSheet('live.depth'))}{key('Project', <IconSettings size={22} />, () => setSheet('project'))}</>,
  };
}

const LIVE: Suit = {
  id: 'live-studio', name: 'Live Studio', kind: 'live', hue: HUE.red, untitled: 'Untitled show', projects: 'Shows', store: 'jpxo_live_panels1', editors: EDITORS, ship, main: 'live.air', stays: ['live.shots', 'live.sources', 'live.titles', 'live.switch', 'live.send'], rest: 'live.shots', timed: false,
  after: settled, begin: (p) => { const project = begun(p.clips.length || p.texts.length || p.lines ? p : { ...p, aspect: '16:9' }); return { project, open: shotsOf(project)[0].id }; }, desk, desked, use,
  place: (p, list) => list.filter((a) => a.kind !== 'audio').reduce((q, a) => with_(q, a, q.back === 'none'), p),
};
export const LiveStudioTool: React.FC<ToolContextProps> = (p) => <Film {...p} suit={LIVE} />;
Object.assign(LiveStudioTool, { studio: true });
