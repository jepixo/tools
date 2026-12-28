import React, { useContext, useRef, useState } from 'react';
import { IconChevronDown, IconFileMusic, IconPlus, IconRefresh, IconRouteAltRight, IconSearch, IconTrash, IconWaveSine, IconWind } from '@tabler/icons-react';
import { HUE } from '../../app/ToolIcon';
import { useI18n, type MessageKey } from '../../i18n';
import { InstTag } from './PickTrack';
import { cx, toast } from '../../ui';
import { VOICE_PRESETS, applyAudioEffects, formatAudioTime, getAudioContext } from '../../utils/audioCore';
import { NameBox, Fader, IconButton, Pick, clamp } from '../media/kit';
import { menu, openMenu } from '../media/Ctx';
import { DialActs, dialMenu } from '../media/dial';
import { Pop, type PaneProps } from '../media/panes';
import { deviceActs, pluginActs, trackActs } from './menus';
import { PAN, SEND, VOLUME, gainOf, reTime } from './auto';
import { Moves } from './Automation';
import { EFFECTS, KINDS, MIXED, newDevice, type Device } from './devices';
import { toDb, dbText } from './dsp';
import { forNotes, MASTER, lengthOf, pieceOf, type Tap } from './mixer';
import { FxShelf, IdeaShelf, OwnShelf, PresetShelf, SongShelf } from './Browser';
import { EFFECT_GRAPHS } from './synth/presets';
import { DeviceMenu, Knob, heights, hill, rule } from './Rack';
import { aimed, carry, freqAt, hz, receive, sheet, tint, useFrame, useLastAim, useStudio } from './studio';

/* ---------- Mixer ---------- */
const TOP = 2, toPos = (g: number) => (g / TOP) ** 0.4, toGain = (p: number) => TOP * p ** 2.5;
const level = (d: number) => clamp((d + 60) / 63, 0, 1);

/** Left and right, with the highest moment held for a while. A click on it clears the overload light. */
const Meter: React.FC<{ tap: () => Tap | undefined; wide?: boolean }> = ({ tap, wide }) => {
  const ref = useRef<HTMLCanvasElement>(null), m = useRef({ v: [-90, -90], top: [-90, -90], at: [0, 0], hot: false });
  useFrame(() => {
    const c = ref.current, o = sheet(c); if (!o || !c) return; const { g, w, h } = o, t = tap(), p = t?.peaks() ?? [0, 0], now = performance.now(), q = m.current, head = 7, H = h - head, scale = wide ? 26 : 0, bw = (w - scale - 2) / 2;
    p.forEach((x, i) => { const d = toDb(x); if (d > 0) q.hot = true; q.v[i] = Math.max(d, q.v[i] - 0.7); if (d >= q.top[i]) { q.top[i] = d; q.at[i] = now; } else if (now - q.at[i] > 1400) q.top[i] -= 0.5; const X = i * (bw + 2); g.fillStyle = tint(c, '--rail'); g.fillRect(X, head, bw, H); let from = -60; for (const [to, hue] of [[-12, HUE.green], [-3, HUE.yellow], [3, HUE.red]] as const) { if (q.v[i] <= from) break; const a = level(from), b = level(Math.min(to, q.v[i])); g.fillStyle = hue; g.fillRect(X, head + H * (1 - b), bw, H * (b - a)); from = to; } if (q.top[i] > -59) { g.fillStyle = tint(c, '--text'); g.fillRect(X, head + H * (1 - level(q.top[i])), bw, 2); } g.fillStyle = q.hot ? HUE.red : tint(c, '--rail'); g.fillRect(X, 0, bw, 4); });
    if (wide) { g.fillStyle = tint(c, '--quiet'); g.font = '400 10.5px Lexend, sans-serif'; g.textAlign = 'right'; for (const d of [0, -6, -12, -20, -30, -45]) g.fillText(String(d), w, head + H * (1 - level(d)) + 4); }
  });
  return <canvas ref={ref} className="au-meter" data-tip="Click to clear" onClick={() => { m.current.hot = false; m.current.top = [-90, -90]; }} />;
};

const Slide: React.FC<{ value: number; onChange: (g: number) => void; label: string; extra?: React.ReactNode }> = ({ value, onChange, label, extra }) => {
  const ref = useRef<HTMLDivElement>(null), grab = useRef(0), p = toPos(value), [typed, setTyped] = useState<string>(), text = value < 0.001 ? '-∞' : dbText(value);
  const at = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return 1 - (e.clientY - r.top - 13) / (r.height - 26); };
  const more = useContext(DialActs), acts = dialMenu({ name: label, value, min: 0, max: TOP, say: (v) => (v < 0.001 ? '-∞ dB' : `${dbText(v)} dB`), def: 1, set: onChange, type: (el) => (el.parentElement?.querySelector('.au-db') as HTMLElement | null)?.focus() }, more);
  return <>{extra}<div ref={ref} {...acts} className="au-slide" role="slider" tabIndex={0} aria-label={label} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={TOP} aria-valuenow={value} aria-valuetext={`${text} dB`} style={{ '--p': p } as React.CSSProperties}
    onPointerDown={(e) => { if (e.button) return; e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId); const q = at(e); grab.current = Math.abs(q - p) < 0.09 ? q - p : 0; onChange(toGain(clamp(q - grab.current, 0, 1))); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) { const g = toGain(clamp(at(e) - grab.current, 0, 1)); onChange(Math.abs(toDb(g)) < 0.25 ? 1 : g); } }}
    onDoubleClick={() => onChange(1)} onKeyDown={(e) => { const by = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (by) { e.preventDefault(); e.stopPropagation(); onChange(clamp(value * 10 ** (by / 40), 0, TOP)); } }}><i /><b /></div>
    <input className="au-db" aria-label={`${label} in decibels`} value={typed ?? text} onFocus={(e) => { setTyped(text); const el = e.currentTarget; requestAnimationFrame(() => el.select()); }} onChange={(e) => setTyped(e.target.value)} onBlur={() => { const v = parseFloat((typed ?? '').replace(',', '.')); if (Number.isFinite(v)) onChange(clamp(10 ** (v / 20), 0, TOP)); setTyped(undefined); }} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></>;
};

/** The plugins of one strip, one slot each, top to bottom. What comes out of a slot goes into the next. */
const Slots: React.FC<{ home: string; name: string; hue?: string; fx: Device[] }> = ({ home, name, hue, fx }) => {
  const s = useStudio(), [over, setOver] = useState(-1), n = Math.max(8, fx.length + 1), ends = { onDragLeave: () => setOver(-1) };
  const into = (i: number) => ({ ...ends, onDragOver: (e: React.DragEvent) => { e.preventDefault(); if (over !== i) setOver(i); }, onDrop: (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setOver(-1); receive(s, home, Math.min(i, fx.length), e.ctrlKey); } });
  return <aside className="au-slots" style={{ '--hue': hue ?? 'var(--text)' } as React.CSSProperties} aria-label={`Plugins on ${name}`}><h4>{name}</h4><ol>{Array.from({ length: n }, (_, i) => {
    const d = fx[i], k = d && KINDS[d.kind];
    if (!k) return <li key={`no${i}`} className={cx('is-free', over === i && 'is-over')} {...into(i)}><Pop tip="Add plugin" wide button={<><b>{i + 1}</b><span>Empty</span><IconPlus size={14} /></>}>{(shut) => <DeviceMenu onPick={(x) => { shut(); s.addDevice(newDevice(x), home); }} />}</Pop></li>;
    return <li key={d.id} className={cx(!d.on && 'is-off', over === i && 'is-over')} style={{ '--hue': k.hue } as React.CSSProperties} {...into(i)} {...carry({ type: 'move', home, id: d.id }, k.name)} {...menu(() => deviceActs(s, home, d), k.name)}>
      <button type="button" className="au-lamp" aria-pressed={d.on} aria-label={d.on ? `Bypass ${k.name}` : `Turn ${k.name} on`} data-tip={d.on ? 'Bypass' : 'Turn on'} onClick={() => s.setFx(home, (l) => l.map((x) => (x.id === d.id ? { ...x, on: !x.on } : x)))}><i /></button>
      <button type="button" className="au-slot" data-tip="Click for its knobs, drag to move" onClick={() => s.rack(home, d.id)}>{k.name}</button>
      <Moves at={{ home, dev: d.id }} q={MIXED(d)}>{(v, on) => <Knob small param={MIXED(d)} value={v} onChange={on} />}</Moves></li>;
  })}</ol></aside>;
};
const Dots: React.FC<{ fx: Device[] }> = ({ fx }) => <div className="au-dots" aria-hidden>{fx.map((d) => KINDS[d.kind] && <i key={d.id} className={cx(!d.on && 'is-off')} style={{ background: KINDS[d.kind].hue }} />)}</div>;

/** Low panels start without the slots. */
const insOn = (opt: PaneProps['opt'], w: number) => (opt.ins as boolean | undefined) ?? w > 300;
export const MixerHead: React.FC<PaneProps> = ({ opt, set, w }) => { const s = useStudio(), on = insOn(opt, w); return <><IconButton tip="Plugin slots" on={on} onClick={() => set({ ins: !on })}><IconRouteAltRight size={17} /></IconButton><button type="button" className="pn-pop-b" onClick={s.addBus}><IconPlus size={16} />Bus</button></>; };
export const MixerBody: React.FC<PaneProps> = ({ opt, set, w, h }) => {
  const s = useStudio(), live = useRef(s), { tracks, master } = s.project, buses = tracks.filter((t) => t.bus), main = !!opt.main || !s.track, on = main ? { home: MASTER, name: 'Master', hue: undefined, fx: master.fx } : { home: s.track!.id, name: s.track!.name, hue: s.track!.hue, fx: s.track!.fx };
  live.current = s; const drop = (home: string) => ({ onDragOver: (e: React.DragEvent) => e.preventDefault(), onDrop: (e: React.DragEvent) => { e.preventDefault(); receive(s, home, undefined, e.ctrlKey); } });
  return (
    <div className="au-desk"><div className="au-mix">
      {[...tracks.filter((t) => !t.bus), ...buses].map((t) => (
        <section key={t.id} className={cx('au-strip', !main && t.id === s.track?.id && 'is-on', t.bus && 'is-bus')} style={{ '--hue': t.hue } as React.CSSProperties} {...drop(t.id)} onContextMenu={(e) => { const box = e.currentTarget; menu(() => trackActs(() => live.current, t, () => box.querySelector<HTMLInputElement>('header input')?.focus()), t.name).onContextMenu(e); }} onPointerDown={() => { if (opt.main) set({ main: false }); if (s.track?.id !== t.id) s.pick(t.id, t.clips[0]?.id ?? ''); }}>
          <header><NameBox label="Track name" value={t.name} onName={(name) => s.patchTrack(t.id, { name })} />{t.bus && <IconButton tip="Remove bus" onClick={() => s.edit((l) => l.filter((x) => x.id !== t.id).map((x) => { const { [t.id]: _, ...sends } = x.sends; return { ...x, sends }; }))}><IconTrash size={14} /></IconButton>}</header>
          {s.band && tracks.some(forNotes) && !t.bus && <InstTag k={t} />}
          <Dots fx={t.fx} />
          {(h > 260 || s.compact) && <div className="au-turns"><Moves at={{ home: t.id }} q={PAN}>{(v, on, extra) => <Knob small param={PAN} value={v} onChange={(pan) => on(Math.abs(pan) < 0.03 ? 0 : pan)} extra={extra} />}</Moves>{!t.bus && buses.map((b) => <span key={b.id} style={{ '--hue': b.hue } as React.CSSProperties}><Moves at={{ home: t.id }} q={{ ...SEND, id: b.id, name: b.name }}>{(v, on, extra) => <Knob small param={{ ...SEND, name: b.name }} value={v} onChange={on} extra={extra} />}</Moves></span>)}</div>}
          <div className="au-run"><Moves at={{ home: t.id }} q={VOLUME}>{(v, on, extra) => <Slide label={`${t.name} volume`} value={v} onChange={on} extra={extra} />}</Moves><Meter tap={() => s.player.rig?.strips.get(t.id)?.tap} /></div>
          <footer><button type="button" className={cx('ms-tog', t.muted && 'is-mute')} aria-label="Mute" aria-pressed={t.muted} onClick={() => s.patchTrack(t.id, { muted: !t.muted })}>M</button><button type="button" className={cx('ms-tog', t.solo && 'is-solo')} aria-label="Solo" aria-pressed={t.solo} onClick={() => s.patchTrack(t.id, { solo: !t.solo })}>S</button></footer>
        </section>
      ))}
      {!tracks.length && <p className="au-none">Tracks show up here as you add them.</p>}
      <section className={cx('au-strip is-master', main && 'is-on')} onPointerDown={() => { if (!opt.main) set({ main: true }); }} {...drop(MASTER)} {...menu(() => [{ name: 'Add a plugin', more: () => pluginActs((kind) => s.addDevice(newDevice(kind), MASTER)) }, { name: 'Add a bus', run: s.addBus }, { name: 'Reset the volume', run: () => s.turn({ home: MASTER }, { [VOLUME.id]: 1 }) }], 'Master')}><header><b>Master</b></header><Dots fx={master.fx} /><div className="au-run"><Moves at={{ home: MASTER }} q={VOLUME}>{(v, on, extra) => <Slide label="Master volume" value={v} onChange={on} extra={extra} />}</Moves><Meter wide tap={() => s.player.rig?.tap} /></div></section>
    </div>{insOn(opt, w) && <Slots key={on.home} {...on} />}</div>
  );
};

/* ---------- Analyser ---------- */
export const ScopeHead: React.FC<PaneProps> = ({ opt, set }) => <><Pick label="View" value={(opt.as as string) ?? 'line'} items={[{ value: 'line', label: 'Spectrum' }, { value: 'fall', label: 'Waterfall' }]} onChange={(v) => set({ as: v })} /><Pick label="Listen to" value={(opt.of as string) ?? 'master'} items={[{ value: 'track', label: 'Track' }, { value: 'master', label: 'Master' }]} onChange={(v) => set({ of: v })} /></>;
export const ScopeBody: React.FC<PaneProps> = ({ opt }) => {
  const s = useStudio(), ref = useRef<HTMLCanvasElement>(null), data = useRef(new Uint8Array(4096)), held = useRef<Float32Array | null>(null), fall = useRef<HTMLCanvasElement | null>(null), as = opt.as ?? 'line', mouse = useRef<number | null>(null);
  useFrame(() => {
    const c = ref.current, o = sheet(c); if (!o || !c) return; const { g, w, h } = o, rig = s.player.rig, tap = opt.of === 'track' && s.track ? rig?.strips.get(s.track.id)?.tap : rig?.tap, hue = tint(c, '--hue'), quiet = tint(c, '--quiet'), H = h - 16;
    if (as === 'fall') {
      const f = fall.current ??= document.createElement('canvas'), W = Math.round(w), HH = Math.max(1, Math.round(H)); if (f.width !== W || f.height !== HH) { f.width = W; f.height = HH; } const k = f.getContext('2d')!; if (s.playing && tap) { k.globalCompositeOperation = 'copy'; k.drawImage(f, 0, 2); k.globalCompositeOperation = 'source-over'; heights(tap, Math.ceil(W / 2), data.current).forEach((v, i) => { k.fillStyle = `rgba(${v > 0.66 ? '242,170,0' : '255,74,74'},${v ** 1.6})`; k.fillRect(i * 2, 0, 2, 2); }); } g.drawImage(f, 0, 0, w, H); rule(g, w, h, 'transparent', quiet); return;
    }
    rule(g, w, h, tint(c, '--grid'), quiet); g.save(); g.beginPath(); g.rect(0, 0, w, H); g.clip(); g.fillStyle = hue; g.globalAlpha = 0.85; const now = hill(g, tap, w, H, data.current); g.globalAlpha = 1;
    const n = Math.ceil(w / 2) + 1; if (held.current?.length !== n) held.current = new Float32Array(n); const top = held.current; g.beginPath(); for (let i = 0; i < n; i++) { top[i] = Math.max(now?.[i] ?? 0, top[i] - 0.0018); const y = H - top[i] * H * 0.94; if (i) g.lineTo(i * 2, y); else g.moveTo(0, y); } g.strokeStyle = tint(c, '--text'); g.lineWidth = 1.6; g.globalAlpha = 0.6; g.stroke(); g.restore();
    if (mouse.current !== null) { const x = mouse.current, f = freqAt(x / w), semi = Math.round(12 * Math.log2(f / 440)) + 69; g.fillStyle = tint(c, '--text'); g.fillRect(x, 0, 1, H); g.font = '500 12px Lexend, sans-serif'; g.textAlign = x > w - 110 ? 'right' : 'left'; g.fillText(`${hz(f)}Hz  ${['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][((semi % 12) + 12) % 12]}${Math.floor(semi / 12) - 1}`, x + (x > w - 110 ? -8 : 8), 16); }
  });
  return <canvas ref={ref} className="au-scope" aria-label="Spectrum of what is playing" onPointerMove={(e) => { mouse.current = e.nativeEvent.offsetX; }} onPointerLeave={() => { mouse.current = null; }} />;
};

/* ---------- Loudness ---------- */
const GOALS = { '-14': 'Streaming', '-16': 'Podcast', '-23': 'Broadcast' } as Record<string, string>;
export const LoudHead: React.FC<PaneProps> = ({ opt, set }) => { const s = useStudio(), goal = (opt.goal as string) ?? '-14'; return <><Pop tip="Aim for" button={<>{GOALS[goal]} {goal}</>}>{(shut) => Object.entries(GOALS).map(([v, n]) => <button key={v} type="button" onClick={() => { shut(); set({ goal: v }); }}>{n}<kbd>{v} LUFS</kbd></button>)}</Pop><IconButton tip="Measure again" onClick={() => s.player.resetLoud()}><IconRefresh size={17} /></IconButton></>; };
const show = (v?: number) => (v === undefined || v < -69 ? '--' : v.toFixed(1).replace(/^-0\.0$/, '0.0'));
export const LoudBody: React.FC<PaneProps> = ({ opt, w, h }) => {
  const s = useStudio(), ref = useRef<HTMLCanvasElement>(null), nums = useRef<(HTMLElement | null)[]>([]), bar = useRef<HTMLElement>(null), twin = useRef<HTMLElement>(null), L = useRef(new Float32Array(2048)), R = useRef(new Float32Array(2048)), goal = Number(opt.goal ?? -14);
  useFrame(() => {
    const m = s.player.loud; [m?.i, m?.s, m?.m, m?.top].forEach((v, i) => { const el = nums.current[i], t = show(v); if (el && el.textContent !== t) el.textContent = t; }); nums.current[0]?.parentElement?.setAttribute('data-fit', m && m.i > -69 ? (Math.abs(m.i - goal) < 1 ? 'yes' : m.i > goal ? 'over' : 'under') : '');
    if (bar.current) bar.current.style.setProperty('--v', `${clamp(((m?.m ?? -60) + 60) / 60, 0, 1) * 100}%`); if (twin.current) twin.current.style.left = `${((m?.alike ?? 0) + 1) * 50}%`;
    const c = ref.current, o = sheet(c); if (!o || !c) return; const { g, w: W, h: H } = o, r = Math.min(W, H) / 2 - 4, x0 = W / 2, y0 = H / 2; g.strokeStyle = tint(c, '--grid'); g.beginPath(); g.moveTo(x0, y0 - r); g.lineTo(x0 + r, y0); g.lineTo(x0, y0 + r); g.lineTo(x0 - r, y0); g.closePath(); g.moveTo(x0, y0 - r); g.lineTo(x0, y0 + r); g.moveTo(x0 - r, y0); g.lineTo(x0 + r, y0); g.stroke(); const tap = s.player.rig?.tap; if (!tap) return; tap.l.getFloatTimeDomainData(L.current); tap.r.getFloatTimeDomainData(R.current); g.fillStyle = tint(c, '--hue'); g.globalAlpha = 0.6; for (let i = 0; i < 2048; i += 2) { const a = L.current[i], b = R.current[i]; g.fillRect(x0 + ((b - a) / 2) * r, y0 - ((a + b) / 2) * r, 1.8, 1.8); } g.globalAlpha = 1;
  });
  return <div className={cx('au-loud', w > h * 1.5 && 'is-row')}><div className="au-nums"><div className="is-main"><small>Integrated</small><b ref={(e) => { nums.current[0] = e; }}>--</b><span>LUFS, aim {goal}</span></div>{['Short term', 'Momentary', 'Peak dB'].map((n, i) => <div key={n}><small>{n}</small><b ref={(e) => { nums.current[i + 1] = e; }}>--</b></div>)}<i ref={bar} className="au-lbar"><u style={{ left: `${((goal + 60) / 60) * 100}%` }} /></i></div><div className="au-field"><canvas ref={ref} aria-label="Stereo picture" /><div className="au-twin" data-tip="How alike left and right are"><i ref={twin} /></div></div></div>;
};

/* ---------- Browser ---------- */
/** One of the effects that are made of nodes. */
const wired = (x: (typeof EFFECT_GRAPHS)[number]): Device => { const d = newDevice('patch'); return { ...d, p: { ...d.p, ...x.p }, own: x.own }; };
type Shelf = 'songs' | 'fx' | 'presets' | 'ideas' | 'own' | 'sounds' | 'plugins' | 'voices';
const SHELVES: [Shelf, string, boolean][] = [['fx', 'Sound library', false], ['presets', 'Instruments', true], ['ideas', 'Ideas', true], ['songs', 'Songs', true], ['own', 'My sounds', false], ['sounds', 'In this song', false], ['plugins', 'Plugins', false], ['voices', 'Voices', false]];
export const BrowserHead: React.FC<PaneProps> = ({ opt, set, w }) => { const s = useStudio(), now = (opt.shelf as Shelf) ?? (s.band ? 'fx' : 'plugins'), l = SHELVES.filter(([, , b]) => !b || s.band); return w > 760 ? <Pick label="Show" value={now} items={l.map(([value, label]) => ({ value, label }))} onChange={(shelf) => set({ shelf, find: '' })} /> : <Pop tip="Show" className="in-now" button={<><span>{SHELVES.find(([v]) => v === now)?.[1]}</span><IconChevronDown size={12} stroke={2.6} /></>}>{(shut) => l.map(([v, n]) => <button key={v} type="button" aria-pressed={v === now} onClick={() => { shut(); set({ shelf: v, find: '' }); }}>{n}</button>)}</Pop>; };
export const BrowserBody: React.FC<PaneProps> = ({ opt, set }) => {
  const s = useStudio(), { t } = useI18n(), shelf = (opt.shelf as Shelf) ?? (s.band ? 'fx' : 'plugins'), find = ((opt.find as string) ?? '').toLowerCase(), hit = (n: string) => n.toLowerCase().includes(find), to = aimed(s, useLastAim()) ?? aimed(s, 'track'), home = to?.home, more = { find: (opt.find as string) ?? '', opt, set };
  const make = (name: string, fn: (i: number, sr: number) => number) => { const ctx = getAudioContext(), sr = ctx.sampleRate, b = ctx.createBuffer(1, sr * 4, sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = fn(i, sr); s.lay([pieceOf(name, b)]); };
  return <>
    <div className="au-top"><label className="au-find"><IconSearch size={16} /><input value={(opt.find as string) ?? ''} placeholder="Search" aria-label="Search" onChange={(e) => set({ find: e.target.value })} /></label>{shelf === 'sounds' && s.sounds.length > 0 && <button type="button" className="ms-tray is-plus" aria-label={t('daw.openFile')} data-tip={t('daw.openFile')} onClick={s.browse}><svg aria-hidden><rect x="1.5" y="1.5" rx="9" /></svg><IconPlus size={20} stroke={2.2} /></button>}</div>
    <div className="au-shelf">
      {shelf === 'fx' && <FxShelf {...more} />}{shelf === 'presets' && <PresetShelf {...more} />}{shelf === 'ideas' && <IdeaShelf {...more} />}{shelf === 'songs' && <SongShelf {...more} />}{shelf === 'own' && <OwnShelf {...more} />}
      {shelf === 'sounds' && <>
        {!s.sounds.length && <button type="button" className="ms-tray is-slim" onClick={s.browse}><svg aria-hidden><rect x="1.5" y="1.5" rx="11" /></svg><IconFileMusic size={19} /><span>{t('daw.openFile')}</span></button>}
        {s.sounds.filter((x) => hit(x.name)).map((x) => <button key={x.id} type="button" className="au-item" {...carry({ type: 'sound', sound: x }, x.name)} onContextMenu={(e) => openMenu(e, [{ name: 'Add at the playhead', run: () => s.lay([pieceOf(x.name, x.buffer, s.player.clock.t)], s.track && !s.track.bus ? s.track.id : undefined) }, { name: 'Add on a new track', run: () => s.lay([pieceOf(x.name, x.buffer, s.player.clock.t)]) }], x.name)} onClick={() => s.lay([pieceOf(x.name, x.buffer, s.player.clock.t)], s.track && !s.track.bus ? s.track.id : undefined)}><i className="au-dot" style={{ '--hue': HUE.green } as React.CSSProperties} /><b>{x.name}</b><small>{formatAudioTime(x.buffer.duration).slice(0, 5)}</small></button>)}
        <h4>Generate</h4>
        <button type="button" className="au-item" onClick={() => make(t('daw.toneName'), (i, sr) => Math.sin((2 * Math.PI * 440 * i) / sr) * 0.35)}><IconWaveSine size={17} /><b>{t('daw.toneName')}</b></button><button type="button" className="au-item" onClick={() => make('White noise', () => (Math.random() - 0.5) * 0.4)}><IconWind size={17} /><b>White noise</b></button>
      </>}
      {shelf === 'plugins' && [...new Set(Object.values(EFFECTS).map((k) => k.group))].map((g) => { const l = Object.entries(EFFECTS).filter(([, k]) => k.group === g && (hit(k.name) || hit(k.about))); return (l.length > 0 || (g === 'Nodes' && EFFECT_GRAPHS.some((x) => hit(x.name) || hit(x.about)))) && <React.Fragment key={g}><h4>{g}</h4>{l.map(([id, k]) => <button key={id} type="button" className="au-item is-tall" style={{ '--hue': k.hue } as React.CSSProperties} data-tip={home ? `Click to add to ${to!.home === MASTER ? 'the master' : `${to!.home === s.clip?.id ? 'clip' : 'track'} ${to!.name}`}, or drag it` : 'Drag it onto a track or a rack'} {...carry({ type: 'new', device: () => newDevice(id) }, k.name)} onContextMenu={(e) => openMenu(e, [s.clip && { name: `Add to the clip ${s.clip.name}`, run: () => s.addDevice(newDevice(id), s.clip!.id) }, s.track && { name: `Add to the track ${s.track.name}`, hue: s.track.hue, run: () => s.addDevice(newDevice(id), s.track!.id) }, { name: 'Add to the master', run: () => s.addDevice(newDevice(id), MASTER) }], k.name)} onClick={() => { if (!to) return; s.addDevice(newDevice(id), to.home); toast(`${k.name} added to ${to.name}`, 'ok'); }}><i className="au-dot" /><b>{k.name}</b><small>{k.about}</small></button>)}{g === 'Nodes' && EFFECT_GRAPHS.filter((x) => hit(x.name) || hit(x.about)).map((x) => <button key={x.name} type="button" className="au-item is-tall" style={{ '--hue': HUE.blue } as React.CSSProperties} {...carry({ type: 'new', device: () => wired(x) }, x.name)} onClick={() => { if (!to) return; s.addDevice(wired(x), to.home); toast(`${x.name} added to ${to.name}`, 'ok'); }}><i className="au-dot" /><b>{x.name}</b><small>{x.about}</small></button>)}</React.Fragment>; })}
      {shelf === 'voices' && <>{!s.clip && <p className="ms-note">{t('daw.pickClip')}</p>}{VOICE_PRESETS.filter((v) => hit(v.name)).map((v) => { const c = s.clip, on = c?.voice?.id === v.id; return <button key={v.id} type="button" className="au-item is-tall" aria-pressed={on} disabled={!c || s.busy} onClick={() => { if (!c) return; if (on) s.patchClip(c.id, { ...reTime(c, c.voice!.from - c.from), buffer: c.voice!.buffer, from: c.voice!.from, to: c.voice!.to, voice: undefined }); else void s.bake(c, (b) => applyAudioEffects(b, v.effects), v.id); }}><i className="au-dot" style={{ '--hue': HUE.yellow } as React.CSSProperties} /><b>{t(`au.voice.${v.id}.name` as MessageKey)}</b><small>{t(`au.voice.${v.id}.desc` as MessageKey)}</small></button>; })}</>}
    </div>
  </>;
};

/* ---------- Properties ---------- */
const HUES = Object.values(HUE);
export const PropsBody: React.FC<PaneProps> = () => {
  const s = useStudio(), { t } = useI18n(), c = s.clip, k = s.track, [speed, setSpeed] = useState(1);
  if (!k) return <p className="au-none">Select a clip or a track.</p>;
  const half = c ? lengthOf(c) / 2 : 1;
  return <div className="au-props">
    {c && <section><h4>Clip</h4><NameBox className="ms-field" label="Clip name" value={c.name} onName={(name) => s.patchClip(c.id, { name })} />
      <Fader label="Starts at" value={c.start} min={0} max={Math.max(30, c.start + 10)} digits={2} unit=" s" onChange={(start) => s.patchClip(c.id, { start }, `${c.id}start`)} /><Moves at={{ home: c.id }} q={gainOf(c)}>{(v, on, extra) => (c.plain ? <Fader label="Volume" value={v} min={0} max={2} scale={100} unit="%" reset={1} onChange={on} extra={extra} /> : <Fader label="Gain" value={v} min={-36} max={24} step={0.1} digits={1} unit=" dB" reset={0} onChange={on} extra={extra} />)}</Moves>
      <Fader label={t('daw.fadeIn')} value={c.fadeIn} min={0} max={half} digits={2} unit=" s" reset={0} onChange={(fadeIn) => s.patchClip(c.id, { fadeIn }, `${c.id}in`)} /><Fader label={t('daw.fadeOut')} value={c.fadeOut} min={0} max={half} digits={2} unit=" s" reset={0} onChange={(fadeOut) => s.patchClip(c.id, { fadeOut }, `${c.id}out`)} />
      <Fader label={t('au.speed')} value={speed} min={0.5} max={2} digits={2} unit="×" reset={1} onChange={setSpeed} /><button type="button" className="ms-btn" disabled={s.busy || Math.abs(speed - 1) < 0.005} onClick={() => void s.bake(c, (b) => applyAudioEffects(b, { speed })).then(() => setSpeed(1))}>{t(s.busy ? 'au.rendering' : 'daw.applyToClip')}</button>
      <p className="ms-note">{formatAudioTime(lengthOf(c))}, {c.buffer.numberOfChannels > 1 ? 'stereo' : 'mono'}, {hz(c.buffer.sampleRate)}Hz</p></section>}
    <section><h4>{k.bus ? 'Bus' : 'Track'}</h4><NameBox className="ms-field" label="Track name" value={k.name} onName={(name) => s.patchTrack(k.id, { name })} />
      <Moves at={{ home: k.id }} q={VOLUME}>{(v, on, extra) => <Fader label={t('daw.volume')} value={v} min={0} max={2} scale={100} unit="%" reset={1} onChange={on} extra={extra} />}</Moves><Moves at={{ home: k.id }} q={PAN}>{(v, on, extra) => <Fader label={t('daw.pan')} value={v} min={-1} max={1} scale={100} reset={0} onChange={on} extra={extra} />}</Moves>
      <div className="au-hues" role="radiogroup" aria-label="Colour">{HUES.map((x) => <button key={x} type="button" role="radio" aria-checked={x === k.hue} aria-label={x} style={{ background: x }} onClick={() => s.patchTrack(k.id, { hue: x })} />)}</div></section>
  </div>;
};
