import React, { useEffect, useRef, useState } from 'react';
import { IconBolt, IconColorPicker, IconPlus } from '@tabler/icons-react';
import { menu, type Acts } from '../media/Ctx';
import { IconButton, Pick, clamp, useClock } from '../media/kit';
import { Pop, type PaneProps } from '../media/panes';
import { Dials, Empty, Reset, Wheel, Which, nowOf, useGrade, usePicture, type Grade } from './colour';
import { effectOf } from './effects';
import { IN, before, firm } from './graph';
import { assetOf, fullOf, listOf } from './model';
import { HDR, WARP, WARP_HUES, WARP_RINGS, ZONES, named, newNode, nodeValue, zoneShare, type ColourNode, type Pt } from './nodes';

/* HDR wheels */
const zoneIds = (id: string) => [...['y', 'r', 'g', 'b'].map((c) => `${id}.${c}`), `${id}.sat`, ...(id === 'hz.all' ? [] : [`${id}.at`, `${id}.fall`])];
const LOW = -8, TOP = 4;
export const HdrHead: React.FC<PaneProps> = () => { const g = useGrade(); return <><Which g={g} /><span className="is-end" /><Reset g={g} tip="Reset the HDR wheels" on={(n) => n} ids={HDR.map((d) => d.id)} /></>; };
/** How much light the picture has where, and which part of it each wheel reaches. The handles move the edges of the zones. */
const Zones: React.FC<{ g: Grade; n: ColourNode; w: number; on: string; setOn: (id: string) => void }> = ({ g, n, w, on, setOn }) => {
  const { s, clip, at, sel } = g, hist = useRef(new Float32Array(72)), [, again] = useState(0), H = 84, X = (e: number) => ((e - LOW) / (TOP - LOW)) * w, held = useRef<{ id: string; x: number; v: number } | null>(null);
  usePicture(() => {
    const c = clip && s.engine.small(clip, before(fullOf(nowOf(s, clip, false)), n.id), 110); if (!c) return; const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, b = new Float32Array(72), lin = (v: number) => (v / 255) ** 2.2;
    for (let i = 0; i < d.length; i += 4) { const e = Math.log2(Math.max(1e-6, 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2])) / 0.18); b[clamp(Math.floor(((e - LOW) / (TOP - LOW)) * 72), 0, 71)]++; } const top = Math.max(1, [...b].sort((x, y) => y - x)[3]); hist.current = b.map((v) => Math.min(1, Math.sqrt(v / top))); again((q) => q + 1);
  }, [clip, at]);
  const line = (id: string) => Array.from({ length: 73 }, (_, i) => { const e = LOW + (i / 72) * (TOP - LOW); return `${X(e).toFixed(1)},${(H - 4 - zoneShare(n, id, e) * (H - 12)).toFixed(1)}`; }).join(' ');
  return <svg className="hz-map" width={w} height={H} role="group" aria-label="Zones of light">
    <polygon className="is-hist" points={`0,${H} ${[...hist.current].map((v, i) => `${((i + 0.5) / 72) * w},${H - v * (H - 10)}`).join(' ')} ${w},${H}`} />
    <line className="is-white" x1={X(2.47)} x2={X(2.47)} y1={0} y2={H}><title>White of a normal screen</title></line>
    {ZONES.slice(1).map(([id, name]) => <g key={id} className={on === id ? 'is-on' : undefined}><polyline points={line(id)} />
      <g className="hz-grip" transform={`translate(${clamp(X(nodeValue(n, `${id}.at`)), 7, w - 7)} 0)`} onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setOn(id); held.current = { id, x: e.clientX, v: nodeValue(n, `${id}.at`) }; }} onPointerMove={(e) => { const h = held.current; if (h?.id === id) s.turn(sel, { [named(n.id, `${id}.at`)]: clamp(h.v + ((e.clientX - h.x) / w) * (TOP - LOW), LOW, TOP) }, `${id}at`); }} onPointerUp={() => { held.current = null; }} onPointerCancel={() => { held.current = null; }} onDoubleClick={() => s.turn(sel, { [named(n.id, `${id}.at`)]: ZONES.find((z) => z[0] === id)![2] }, `${id}at`)}><title>{`${name}: drag to move its edge`}</title><rect x={-11} width={22} height={H} /><path d="M-6 0h12v7l-6 6-6-6z" /></g></g>)}
  </svg>;
};
export const HdrBody: React.FC<PaneProps> = ({ w, h }) => {
  const g = useGrade(), [on, setOn] = useState('hz.all'); useClock(g.s.engine.clock); if (!g.clip || !g.node) return <Empty />; const n = listOf(nowOf(g.s, g.clip), g.board)[g.at] ?? g.node;
  const cols = Math.max(1, Math.min(7, Math.floor((w - 16) / 148))), size = clamp(Math.min((w - 30) / cols - 26, h - 190), 78, 170), zone = ZONES.find(([id]) => id === on)!;
  return <div className="ms-insp-body cg-body"><Zones g={g} n={n} w={Math.max(120, w - 28)} on={on} setOn={setOn} />
    <div className="cg-wheels" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>{ZONES.map(([id, name]) => <div key={id} className={cx2('hz-zone', on === id && 'is-on')} onPointerDownCapture={() => setOn(id)}><Wheel g={g} id={id} name={name} size={size} /></div>)}</div>
    <h4 className="hz-name">{zone[1]}</h4><div className="ms-many"><Dials g={g} ids={zoneIds(on).slice(4)} /></div></div>;
};
const cx2 = (...l: (string | false)[]) => l.filter(Boolean).join(' ');

/* Colour warper */
const hueName = (i: number) => ['Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Mint', 'Cyan', 'Sky blue', 'Blue', 'Violet', 'Pink', 'Rose'][i], spot = (i: number, r: number): Pt => { const a = (i / WARP_HUES) * 2 * Math.PI, q = r / WARP_RINGS; return [Math.cos(a) * q, Math.sin(a) * q]; };
export const WarpHead: React.FC<PaneProps> = ({ opt, set }) => {
  const g = useGrade(), { tool } = g.s.colour, { setColour } = g.s; useEffect(() => () => setColour({ tool: '' }), [setColour]);
  return <><IconButton tip="Pick a colour in the picture" on={tool === 'warp'} disabled={!g.node} onClick={() => setColour({ tool: tool === 'warp' ? '' : 'warp', node: g.node?.id })}><IconColorPicker size={17} /></IconButton><Pick label="What moves along" value={`${opt.reach ?? 1}`} items={[{ value: '0', label: 'Point', tip: 'Only the point you drag' }, { value: '1', label: 'Near', tip: 'The points beside it come along a little' }, { value: '2', label: 'Wide', tip: 'Many points come along' }]} onChange={(v) => set({ reach: Number(v) })} /><Which g={g} /><span className="is-end" /><Reset g={g} tip="Put all colours back" on={(n) => n} ids={WARP.map((d) => d.id)} /></>;
};
export const WarpBody: React.FC<PaneProps> = ({ w, h, opt }) => {
  const g = useGrade(), { s, clip, node, at, sel } = g, ref = useRef<HTMLCanvasElement>(null), cloud = useRef<Uint8ClampedArray | null>(null), [, again] = useState(0), held = useRef<{ i: number; r: number; x: number; y: number; from: Record<string, number> } | null>(null), reach = Number(opt.reach ?? 1); useClock(s.engine.clock);
  const big = Math.round(clamp(Math.min(w - 24, h > 420 ? h - 190 : h - 40), 150, 460)), R = big / 2 - 14, mid = big / 2, now = clip ? listOf(nowOf(s, clip), g.board)[at] : undefined, v = (id: string) => (now ? nodeValue(now, id) : 0), place = (i: number, r: number): Pt => { if (!r) return [0, 0]; const [x, y] = spot(i, r), k = `wp.${((i % WARP_HUES) + WARP_HUES) % WARP_HUES}.${r}`; return [x + v(`${k}.x`), y + v(`${k}.y`)]; };
  const [pi, pr] = (s.colour.point ?? '0.4').split('.').map(Number);
  usePicture(() => { const c = clip && s.engine.small(clip, before(fullOf(nowOf(s, clip, false)), node?.id ?? ''), 120); if (!c) return; cloud.current = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; again((n) => n + 1); }, [clip, at]);
  useEffect(() => {
    const c = ref.current; if (!c || !now) return; const dpr = Math.min(2, devicePixelRatio || 1); c.width = big * dpr; c.height = big * dpr; const x = c.getContext('2d')!; x.scale(dpr, dpr); const css = getComputedStyle(c), ink = css.getPropertyValue('--text'), P = ([a, b]: Pt): Pt => [mid + a * R, mid - b * R];
    const q = x.createConicGradient(0, mid, mid); for (let i = 0; i <= 12; i++) q.addColorStop(i / 12, `hsl(${360 - i * 30} 75% 50%)`); x.fillStyle = css.getPropertyValue('--ground'); x.beginPath(); x.arc(mid, mid, R + 8, 0, 7); x.fill(); x.globalAlpha = 0.3; x.fillStyle = q; x.beginPath(); x.arc(mid, mid, R, 0, 7); x.fill(); const o = x.createRadialGradient(mid, mid, 0, mid, mid, R); o.addColorStop(0, css.getPropertyValue('--ground')); o.addColorStop(1, 'transparent'); x.globalAlpha = 0.8; x.fillStyle = o; x.fill();
    const d = cloud.current; if (d) { x.globalAlpha = 0.5; for (let i = 0; i < d.length; i += 8) { const a = Math.max(d[i], d[i + 1], d[i + 2]), b = a - Math.min(d[i], d[i + 1], d[i + 2]); if (b < 6) continue; const hue = a === d[i] ? ((d[i + 1] - d[i + 2]) / b + 6) % 6 : a === d[i + 1] ? (d[i + 2] - d[i]) / b + 2 : (d[i] - d[i + 1]) / b + 4, r = b / a, [X, Y] = P([Math.cos((hue * Math.PI) / 3) * r, Math.sin((hue * Math.PI) / 3) * r]); x.fillStyle = `rgb(${d[i]} ${d[i + 1]} ${d[i + 2]})`; x.fillRect(X, Y, 1.6, 1.6); } }
    x.globalAlpha = 0.55; x.strokeStyle = ink; x.lineWidth = 1; for (let r = 1; r <= WARP_RINGS; r++) { x.beginPath(); for (let i = 0; i <= WARP_HUES; i++) x.lineTo(...P(place(i, r))); x.stroke(); } for (let i = 0; i < WARP_HUES; i++) { x.beginPath(); for (let r = 0; r <= WARP_RINGS; r++) x.lineTo(...P(place(i, r))); x.stroke(); }
    x.globalAlpha = 1; for (let i = 0; i < WARP_HUES; i++) for (let r = 1; r <= WARP_RINGS; r++) { const on = i === pi && r === pr, k = `wp.${i}.${r}`, moved = v(`${k}.x`) || v(`${k}.y`) || v(`${k}.l`); x.beginPath(); x.arc(...P(place(i, r)), on ? 7 : moved ? 5 : 3.5, 0, 7); x.fillStyle = on ? css.getPropertyValue('--red') || '#E03131' : moved ? ink : css.getPropertyValue('--ground'); x.fill(); x.lineWidth = 1.6; x.strokeStyle = ink; x.stroke(); }
  });
  if (!clip || !node || !now) return <Empty />;
  const where = (e: { clientX: number; clientY: number }): Pt => { const r = ref.current!.getBoundingClientRect(); return [(((e.clientX - r.left) / r.width) * big - mid) / R, (mid - ((e.clientY - r.top) / r.height) * big) / R]; };
  /** The points that go with one, and how far. */
  const party = (i: number, r: number) => { const out: [string, number][] = [], [x, y] = spot(i, r), far = [0, 0.42, 0.85][reach]; for (let a = 0; a < WARP_HUES; a++) for (let b = 1; b <= WARP_RINGS; b++) { const [X, Y] = spot(a, b), k = a === i && b === r ? 1 : far ? Math.max(0, 1 - Math.hypot(X - x, Y - y) / far) : 0; if (k > 0) out.push([`wp.${a}.${b}`, k === 1 ? 1 : k * k * (3 - 2 * k)]); } return out; };
  const go = (i: number, r: number, from: Record<string, number>, dx: number, dy: number, tag: string) => s.turn(sel, Object.fromEntries(party(i, r).flatMap(([k, p]) => [[named(node.id, `${k}.x`), clamp((from[`${k}.x`] ?? 0) + dx * p, -1, 1)], [named(node.id, `${k}.y`), clamp((from[`${k}.y`] ?? 0) + dy * p, -1, 1)]])), tag), all = () => Object.fromEntries(WARP.map((d) => [d.id, v(d.id)]));
  const nearest = (p: Pt, far: number): [number, number] | null => { let best: [number, number] | null = null, m = far / R; for (let i = 0; i < WARP_HUES; i++) for (let r = 1; r <= WARP_RINGS; r++) { const [x, y] = place(i, r), q = Math.hypot(x - p[0], y - p[1]); if (q < m) { m = q; best = [i, r]; } } return best; };
  const k = `wp.${pi}.${pr}`, acts = (): Acts => [{ name: 'Put this point back', run: () => s.turn(sel, Object.fromEntries(['x', 'y', 'l'].map((c) => [named(node.id, `${k}.${c}`), 0])), 'wp0') }, { name: 'Put this colour back', run: () => s.turn(sel, Object.fromEntries([1, 2, 3, 4].flatMap((r) => ['x', 'y', 'l'].map((c) => [named(node.id, `wp.${pi}.${r}.${c}`), 0]))), 'wp0') }, { name: 'Make this colour grey', run: () => s.turn(sel, Object.fromEntries([1, 2, 3, 4].flatMap((r) => { const [x, y] = spot(pi, r); return [[named(node.id, `wp.${pi}.${r}.x`), -x], [named(node.id, `wp.${pi}.${r}.y`), -y]]; })), 'wp0') }];
  return <div className="ms-insp-body wp-body"><canvas ref={ref} className="wp-map" tabIndex={0} role="application" aria-label="Colours of the picture as a net. Drag a point to turn its colour into another one, arrow keys move the chosen point" style={{ width: big, height: big }} {...menu(acts, `${hueName(pi)}, ring ${pr}`)}
      onPointerDown={(e) => { const p = where(e), hit = nearest(p, e.pointerType === 'touch' ? 26 : 16); if (!hit) return; s.setColour({ point: hit.join('.') }); if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); held.current = { i: hit[0], r: hit[1], x: p[0], y: p[1], from: all() }; }}
      onPointerMove={(e) => { const m = held.current; if (!m) return; const p = where(e), slow = e.shiftKey ? 0.2 : 1; go(m.i, m.r, m.from, (p[0] - m.x) * slow, (p[1] - m.y) * slow, 'warp'); }} onPointerUp={() => { held.current = null; }} onPointerCancel={() => { held.current = null; }} onDoubleClick={() => s.turn(sel, Object.fromEntries(party(pi, pr).flatMap(([q]) => ['x', 'y', 'l'].map((c) => [named(node.id, `${q}.${c}`), 0]))), 'wp0')}
      onKeyDown={(e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); go(pi, pr, all(), d[0] * 0.01, d[1] * 0.01, 'warpk'); } }} />
    <h4 className="hz-name">{`${hueName(pi)}, ${['', 'pale', 'soft', 'strong', 'strongest'][pr]}`}</h4><div className="ms-many"><Dials g={g} ids={[`${k}.x`, `${k}.y`, `${k}.l`]} /></div></div>;
};
/** The point of the net a colour belongs to. */
export const pointFor = (hue: number, sat: number) => `${Math.round(hue * WARP_HUES) % WARP_HUES}.${clamp(Math.round(sat * WARP_RINGS), 1, WARP_RINGS)}`;

/* Camera RAW */
const LIGHTS: [string, number, number][] = [['As taken', 6500, 0], ['Daylight', 5500, 0.05], ['Cloudy', 7500, 0.05], ['Shade', 9000, 0.05], ['Light bulb', 3200, 0], ['Neon tube', 4200, 0.25], ['Flash', 6000, 0]];
const rawOf = (g: Grade) => { const l = g.clip ? g.clip.nodes ?? [] : []; return l.find((n) => n.fx === 'raw'); };
export const RawHead: React.FC<PaneProps> = () => {
  const g = useGrade(), { s, clip } = g, n = rawOf(g), q = n && clip ? { ...g, board: 'nodes' as const, node: n, at: clip.nodes!.indexOf(n) } : undefined;
  const auto = () => { if (!clip || !n) return; const c = s.engine.small(clip, before(fullOf(nowOf(s, clip, false)), n.id), 200); if (!c) return; const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, l: number[] = []; for (let i = 0; i < d.length; i += 4) l.push(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]); l.sort((a, b) => a - b); const p = (k: number) => (l[Math.floor(k * (l.length - 1))] / 255) ** 2.2, mid = p(0.5), ev = clamp(Math.log2(0.16 / Math.max(0.004, mid)) * 0.6, -1.5, 2); s.turn(g.sel, Object.fromEntries(Object.entries({ ev, high: -clamp((p(0.98) * 2 ** ev - 0.7) * 0.9, 0, 0.8), shade: clamp((0.03 - p(0.1) * 2 ** ev) * 14, 0, 0.5), black: 0, white: 0, vib: 0.15 }).map(([k, v]) => [named(n.id, `f.raw.${k}`), v])), 'rawauto'); };
  return <>{n && <><Pop tip="Light the picture was taken in" button={<>White balance</>}>{(shut) => LIGHTS.map(([name, temp, tint]) => <button key={name} type="button" onClick={() => { s.turn(g.sel, { [named(n.id, 'f.raw.temp')]: temp, [named(n.id, 'f.raw.tint')]: tint }, 'rawwb'); shut(); }}>{name}</button>)}</Pop><button type="button" className="ms-chip" onClick={auto}><IconBolt size={15} />Auto</button></>}<span className="is-end" />{q && <Reset g={q} tip="Reset Camera RAW" on={(x) => x} ids={effectOf('raw')!.dials.map((d) => d.id)} />}</>;
};
const PARTS: [string, string[]][] = [['White balance', ['temp', 'tint']], ['Light', ['ev', 'con', 'high', 'shade', 'white', 'black']], ['Character', ['tex', 'clar', 'haze', 'vib', 'sat']], ['Detail', ['sharp', 'noise', 'cnoise']]];
export const RawBody: React.FC<PaneProps> = () => {
  const g = useGrade(), { s, clip } = g, n = rawOf(g), deep = clip && 'asset' in clip ? s.byId.get(assetOf(clip) ?? '')?.deep : undefined; if (!clip) return <Empty />;
  const start = () => { const x: ColourNode = { ...newNode(), fx: 'raw' }; s.onNodes(clip.id, (l) => { return firm([{ ...x, from: [IN] }, ...firm(l).map((n) => ({ ...n, from: n.from.map((f) => (f === IN ? x.id : f)) }))]); }, undefined, 'nodes'); s.setColour({ board: 'nodes', node: x.id }); }, note = deep ? 'This RAW photo keeps more light than the screen shows. Lower the exposure or the highlights to bring back bright parts.' : 'This file has no hidden light: parts that are fully white stay white. RAW photos (DNG) keep more.';
  if (!n) return <div className="ms-insp-body"><button type="button" className="ms-btn is-go" onClick={start}><IconPlus size={17} />Turn on Camera RAW</button><p className="ms-note">{note}</p></div>;
  const q: Grade = { ...g, board: 'nodes', node: n, at: clip.nodes!.indexOf(n) }; return <div className="ms-insp-body cg-body">{PARTS.map(([name, l]) => <section key={name}><h4 className="hz-name">{name}</h4><div className="ms-many"><Dials g={q} ids={l.map((k) => `f.raw.${k}`)} /></div></section>)}<p className="ms-note">{note}</p></div>;
};
