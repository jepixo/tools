import React, { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { IconArrowsMaximize, IconArrowsMinimize, IconPlus, IconPower, IconRoute, IconSchema, IconTrash, IconX } from '@tabler/icons-react';
import { HUE } from '../../app/ToolIcon';
import { cx, toast } from '../../ui';
import { DialActs } from '../media/dial';
import { menu, openMenu } from '../media/Ctx';
import { IconButton, NameBox, clamp, uid, useSize } from '../media/kit';
import { Pop, type PaneProps } from '../media/panes';
import { Select } from '../media/Select';
import { Moves } from './Automation';
import { KINDS, type Device, type Param } from './devices';
import { BarsFace, EnvFace, FilterFace, LfoFace, OpsFace, PadTool, StepsFace, WaveFace, ZonesFace, useDown, usePads, type FaceProps } from './faces';
import { opened } from './Graph';
import { Knob } from './Rack';
import { useStudio } from './studio';
import { FIRST, INSTRUMENTS, PADS } from './synth/instruments';
import { missing, moot, quick, shown, spotOf, type Line, type Shown, type Spot } from './synth/spots';
import { TABLES } from './synth/tables';

/* An instrument as its graph: the sound goes from left to right, what moves it comes from below, and the part that is picked has its knobs in a bar of its own. */

const FH = 50, GX = 20, GY = 14, PH = 42;
interface Box { x: number; y: number; w: number; h: number }
/** Sets the parts out so that all of them fit across: the way of the sound in rows, and what moves it under them. */
function laid(nodes: Shown[], lines: Line[], width: number): { at: Map<string, Box>; h: number; frame?: Box } {
  const at = new Map<string, Box>(), pads = nodes.filter((n) => n.face === 'pads'), all = width - 16; let x0 = 8, y0 = 10, room = all, frame: Box | undefined, low = 0;
  if (pads.length) { const side = all > 760, W = side ? 460 : all, w = (W - 12 - 18) / 4; frame = { x: 8, y: 6, w: W, h: 4 * PH + 18 + 12 }; pads.forEach((n) => { const i = Number(n.id.slice(1)); at.set(n.id, { x: 14 + (i % 4) * (w + 6), y: 12 + Math.floor(i / 4) * (PH + 6), w, h: PH }); }); if (side) { x0 = 8 + W + 34; room = all - W - 34; low = frame.y + frame.h; } else y0 = frame.y + frame.h + 26; }
  const n = clamp(Math.floor((room + GX) / (108 + GX)), 2, 9), fw = Math.min(150, (room - GX * (n - 1)) / n), way = nodes.filter((q) => !q.move && q.face !== 'pads'), moves = nodes.filter((q) => q.move);
  const deep = new Map<string, number>(), go = (id: string, seen: string[]): number => { if (deep.has(id)) return deep.get(id)!; if (seen.includes(id)) return -1; const l = lines.filter((q) => q.b === id && !q.move && way.some((z) => z.id === q.a)).map((q) => go(q.a, [...seen, id]) + 1), d = Math.max(0, ...l); deep.set(id, d); return d; };
  way.forEach((q) => go(q.id, [])); const cols: Shown[][] = []; way.forEach((q) => (cols[deep.get(q.id)!] ??= []).push(q)); let y = y0;
  // What isn't needed until later stands right before it.
  for (let i = 0; i < cols.length; i++) for (const q of [...(cols[i] ?? [])]) if (!lines.some((l) => l.b === q.id && !l.move)) { const to = lines.filter((l) => l.a === q.id && !l.move).map((l) => deep.get(l.b) ?? 1); const d = to.length ? Math.min(...to) - 1 : i; if (d > i) { cols[i] = cols[i].filter((z) => z !== q); (cols[d] ??= []).push(q); } }
  const real = cols.filter((c) => c?.length); for (let i = 0; i < real.length; i += n) { const l = real.slice(i, i + n), high = Math.max(...l.map((c) => c.length)) * (FH + GY) - GY; l.forEach((c, k) => { const own = c.length * (FH + GY) - GY; c.forEach((q, j) => at.set(q.id, { x: x0 + k * (fw + GX), y: y + (high - own) / 2 + j * (FH + GY), w: fw, h: FH })); }); y += high + 26; }
  const goal = (q: Shown) => { const l = lines.filter((z) => z.a === q.id).map((z) => at.get(z.b)).filter(Boolean) as Box[]; return l.length ? l.reduce((s, b) => s + b.x, 0) / l.length : 1e4; }; [...moves].sort((a, b) => goal(a) - goal(b)).forEach((q, i) => at.set(q.id, { x: x0 + (i % n) * (fw + GX), y: y + 4 + Math.floor(i / n) * (FH + GY), w: fw, h: FH })); if (moves.length) y += 4 + Math.ceil(moves.length / n) * (FH + GY);
  return { at, h: Math.max(y, low + 10), frame };
}
/** A path with round corners. */
const path = (l: [number, number][], r = 9) => l.map(([x, y], i) => { if (!i) return `M${x} ${y}`; if (i === l.length - 1) return `L${x} ${y}`; const [a, b] = l[i - 1], [c, d] = l[i + 1], k = Math.min(r, Math.hypot(x - a, y - b) / 2, Math.hypot(c - x, d - y) / 2), u = Math.hypot(x - a, y - b) || 1, v = Math.hypot(c - x, d - y) || 1; return `L${x - ((x - a) / u) * k} ${y - ((y - b) / u) * k}Q${x} ${y} ${x + ((c - x) / v) * k} ${y + ((d - y) / v) * k}`; }).join('');
const drawn = (a: Box, z: Box, move: boolean) => {
  if (move) { const x1 = a.x + a.w / 2, x2 = z.x + z.w / 2; if (a.y > z.y + z.h - 4) { const y1 = a.y, y2 = z.y + z.h, d = Math.max(16, (y1 - y2) * 0.45); return `M${x1} ${y1}C${x1} ${y1 - d} ${x2} ${y2 + d} ${x2} ${y2}`; } const s = a.x < z.x ? 1 : -1, xa = s > 0 ? a.x + a.w : a.x, xz = s > 0 ? z.x : z.x + z.w; return `M${xa} ${a.y + a.h - 10}C${xa + 14 * s} ${a.y + a.h - 10} ${xz - 14 * s} ${z.y + z.h - 10} ${xz} ${z.y + z.h - 10}`; }
  const x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = z.x, y2 = z.y + z.h / 2; if (x2 > x1) { const d = Math.max(10, (x2 - x1) * 0.5); return `M${x1} ${y1}C${x1 + d} ${y1} ${x2 - d} ${y2} ${x2} ${y2}`; }
  const y = z.y > a.y + a.h ? z.y - 13 : a.y + a.h + 7; return path([[x1, y1], [x1 + 8, y1], [x1 + 8, y], [x2 - 8, y], [x2 - 8, y2], [x2, y2]], 7);
};

type Card = { d: Device; track: string; w: number; h: number; opt: PaneProps['opt']; set: PaneProps['set'] };
/** Its graph with the bar of the part that is picked, side by side where there is room. */
export const Wires: React.FC<Card> = ({ d, track, w: w0, h: h0, opt, set }) => {
  const s = useStudio(), host = useRef<HTMLDivElement>(null), size = useSize(host), w = size.w || w0, h = size.h || h0, b = s.band!, low = h < 270 && w > 440 && w <= 700, side = w > 700 || low, bar = low ? w * 0.5 : side ? clamp(w * 0.36, 300, 400) + 1 : 0, wide = Math.max(240, w - bar), { nodes, lines } = useMemo(() => shown(d), [d]), { at, h: high, frame } = useMemo(() => laid(nodes, lines, wide), [nodes, lines, wide]), on = nodes.find((n) => n.id === opt.node), big = !!opt.tall && !!on && !side, box = useRef<HTMLDivElement>(null), [arm, setArm] = useState(''), lit = useDown(), I = INSTRUMENTS[d.kind], reach = I.reach ?? {};
  const turn: FaceProps['turn'] = (p, tag) => s.turn({ home: track, dev: d.id }, p, tag), own: FaceProps['own'] = (fn, tag) => b.setInst(track, (l) => l.map((x) => (x.id === d.id ? { ...x, own: fn(x.own ?? {}) } : x)), tag && `${d.id}${tag}`), pads = usePads({ d, track, turn, own });
  const pick = (id: string) => set({ node: id === opt.node && !arm ? undefined : id }), bring = (x: Spot) => { own((o) => ({ ...o, off: o.off?.filter((i) => i !== x.id), ...(!x.into && { kept: [...(o.kept ?? []).filter((i) => i !== x.id), x.id] }) })); if (x.into) turn(x.into); set({ node: x.id }); };
  const goals = arm ? new Set(Object.keys(reach).flatMap((id) => nodes.filter((n) => homeOf(d.kind, id) === n.id).map((n) => n.id))) : null, link = (to: string) => { own((o) => (o.mods?.some((m) => m.from === arm && m.to === to) ? o : { ...o, mods: [...(o.mods ?? []), { id: uid(), from: arm, to, amt: 0.3 }] })); setArm(''); set({ node: arm }); };
  useEffect(() => { if (!arm) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') setArm(''); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, [arm]);
  useLayoutEffect(() => { const el = box.current, p = on && at.get(on.id); if (!el || !p) return; if (p.y < el.scrollTop + 4 || p.y + p.h > el.scrollTop + el.clientHeight - 4) el.scrollTo({ top: Math.max(0, p.y - (el.clientHeight - p.h) / 2), behavior: 'smooth' }); }, [on?.id, high, h]);
  const free = () => { const o = opened(d); if (!o) return; b.setInst(track, (l) => l.map((x) => (x.id === d.id ? { ...x, kind: 'nodes', p: o.p, own: o.own, keys: undefined, fns: undefined } : x))); set({ node: undefined }); toast('Every part and cable can be changed now. Undo brings it back.', 'ok', 6000); };
  const add = missing(d, nodes), more = (shut: () => void) => <>{(['Sound', 'Movement'] as const).map((f) => { const l = add.filter((x) => (f === 'Movement') === !!x.from); return l.length > 0 && <React.Fragment key={f}><h4>{f}</h4>{l.map((x) => <button key={x.id} type="button" onClick={() => { shut(); bring(x); }}><i className="au-dot" style={{ '--hue': x.from ? HUE.yellow : HUE.green } as React.CSSProperties} />{x.name}</button>)}</React.Fragment>; })}{!I.keys && <><div className="au-send" /><button type="button" onClick={() => { shut(); free(); }}><IconSchema size={17} />Rewire it by hand</button></>}</>;
  const tapped = (e: React.PointerEvent | React.KeyboardEvent, n: Shown) => { const i = Number(n.id.slice(1)); b.strike(FIRST + i, 'clientY' in e ? clamp(1.05 - ((e.clientY - e.currentTarget.getBoundingClientRect().top) / PH) * 0.7, 0.3, 1) : 0.85, track); };
  return <div ref={host} className={cx('wr', side && 'is-side', low && 'is-low', on && 'has-node', big && 'is-tall', arm && 'is-arming')} style={{ '--hue': HUE[I.hue] } as React.CSSProperties}>
    {!big && <div ref={box} className="wr-view" role="group" aria-label={`How ${d.own?.from ?? I.name} is made`} data-parts={nodes.length} data-cables={lines.length} onClick={(e) => { if (!(e.target as Element).closest('.wr-n, .wr-add, [popover]')) { set({ node: undefined }); setArm(''); } }}>
      <div className="wr-in" style={{ width: wide, height: high + 38 }}>
        {frame && <i className="wr-frame" style={{ left: frame.x, top: frame.y, width: frame.w, height: frame.h }} />}
        <svg aria-hidden width={wide} height={high}>{lines.map((l) => { const a = at.get(l.a), z = at.get(l.b); if (!a || !z || /^p\d/.test(l.a)) return null; return <path key={l.id} className={cx(l.move && 'is-move', l.off && 'is-off', on && (l.a === on.id || l.b === on.id) && 'is-lit')} d={drawn(a, z, l.move)} />; })}{frame && at.get('sum') && <path d={at.get('sum')!.x > frame.x + frame.w ? drawn(frame, at.get('sum')!, false) : path([[frame.x + 22, frame.y + frame.h], [frame.x + 22, at.get('sum')!.y]])} />}</svg>
        {nodes.map((n) => { const p = at.get(n.id)!, pad = n.face === 'pads', key = FIRST + Number(n.id.slice(1)); return <button key={n.id} type="button" data-node={n.id} aria-pressed={n === on} aria-label={`${n.name}${n.note ? `, ${n.note}` : ''}${n.off ? ', off' : n.idle ? ', not used yet' : ''}`} className={cx('wr-n', n.move && 'is-move', n.off && 'is-off', n.idle && !n.off && 'is-idle', n === on && 'is-on', pad && 'is-pad', pad && lit.has(key) && 'is-lit', goals && (goals.has(n.id) ? 'is-goal' : 'is-no'))} style={{ left: p.x, top: p.y, width: p.w, height: p.h, '--hue': HUE[n.hue] } as React.CSSProperties}
          onPointerDown={pad ? (e) => { if (!e.button) { e.currentTarget.setPointerCapture(e.pointerId); tapped(e, n); } } : undefined} onPointerUp={pad ? () => b.release(key) : undefined} onPointerCancel={pad ? () => b.release(key) : undefined} onClick={() => (pad ? set({ node: n.id }) : pick(n.id))} onKeyDown={pad ? (e) => { if (e.key === 'Enter' && !e.repeat) { tapped(e, n); setTimeout(() => b.release(key), 150); } } : undefined} {...(pad ? pads.on(Number(n.id.slice(1))) : menu(() => acts(n), n.name))}><b>{n.name}</b>{!pad && <small>{n.off ? 'Off' : n.idle && !n.note.startsWith('Silent') ? (n.move ? 'Moves nothing yet' : 'Not heard') : n.note}</small>}</button>; })}
        {(add.length > 0 || !I.keys) && <span className="wr-more" style={{ top: high }}><Pop tip="Add a part" wide className="wr-add" button={<><IconPlus size={15} />Part</>}>{more}</Pop></span>}
      </div></div>}
    {on ? <Dock key={on.id} {...{ d, track, turn, own, n: on, lines, arm, setArm, link, big, side, pads }} acts={acts(on)} shut={() => { set({ node: undefined, tall: undefined }); setArm(''); }} grow={() => set({ tall: !big || undefined })} go={(id) => set({ node: id })} />
      : <div className="wr-dock is-main"><p>{arm ? <>Now tap the part with the knob that {d.own?.names?.[arm] ?? I.from![arm]} should move</> : 'Tap a part to change it'}{arm && <button type="button" className="ms-btn" onClick={() => setArm('')}>Never mind</button>}</p>{!arm && <div className="au-knobs">{quick(d).map((id) => <Dial key={id} id={id} {...{ d, track, turn }} long />)}</div>}</div>}
  </div>;

  function acts(n: Shown) { const flip = () => own((o) => ({ ...o, off: n.off ? o.off?.filter((x) => x !== n.id) : [...(o.off ?? []), n.id] })), end = () => { own((o) => ({ ...o, off: o.off?.filter((x) => x !== n.id), kept: o.kept?.filter((x) => x !== n.id && !(n.ends && x in n.ends)), mods: n.from ? o.mods?.filter((m) => m.from !== n.id) : o.mods })); if (n.ends) turn(n.ends); set({ node: undefined }); }; return [{ name: n.off ? 'Turn it on' : 'Turn it off', icon: <IconPower size={17} />, off: n.fixed, run: flip }, { name: 'Take it out', icon: <IconTrash size={17} />, bad: true, off: n.fixed || (!n.ends && !n.from), run: end }]; }
};
/** On which part the knob is that a movement can go to. */
const PSEUDO: Record<string, [string, string]> = { pitch: ['note', 'Pitch'], amp: ['amp', 'Loudness'], pan: ['amp', 'Pan'] };
const homes = new Map<string, Map<string, string>>();
export const homeOf = (kind: string, id: string): string | undefined => { let m = homes.get(kind); if (!m) { m = new Map(); const add = (x?: Spot) => x?.ids.forEach((i) => { if (!m!.has(i)) m!.set(i, x.id); }); INSTRUMENTS[kind].params.forEach(() => undefined); for (const x of allSpots(kind)) add(x); homes.set(kind, m); } return m.get(id) ?? PSEUDO[id]?.[0]; };
const allSpots = (kind: string) => missing({ kind, id: '', on: true, p: {}, own: {} } as unknown as Device, []).concat(['note', 'amp', 'out', 's1', 'b1', 'bars', 'smp', 'sum', 'o1', 'o2', 'o3', 'o4', ...Array.from({ length: PADS }, (_, i) => `p${i}`)].map((id) => spotOf(kind, id)).filter(Boolean) as Spot[]);
export const knobName = (kind: string, id: string) => { const h = homeOf(kind, id), n = PSEUDO[id]?.[1] ?? KINDS[kind].params.find((q) => q.id === id)?.name ?? id; return h ? `${spotOf(kind, h)?.name}: ${n}` : n; };

/** The bar of one part. */
const Dock: React.FC<{ d: Device; track: string; turn: FaceProps['turn']; own: FaceProps['own']; n: Shown; lines: Line[]; arm: string; setArm: (v: string) => void; link: (to: string) => void; big: boolean; side: boolean; pads: ReturnType<typeof usePads>; acts: { name: string; icon: React.ReactNode; off?: boolean; bad?: boolean; run: () => void }[]; shut: () => void; grow: () => void; go: (id: string) => void }> = ({ d, track, turn: turn0, own, n, arm, setArm, link, big, side, pads, acts, shut, grow }) => {
  const I = INSTRUMENTS[d.kind], reach = I.reach ?? {}, mods = d.own?.mods ?? [], f: FaceProps = { d, track, of: n.of ?? '', own, turn: (p, tag) => turn(p, tag) }, mine = n.from ? mods.filter((m) => m.from === n.id) : [], ids = n.ids.filter((id) => !moot(d.kind, id, d.p, d.own)), extra = Object.entries(PSEUDO).filter(([id, [h]]) => h === n.id && reach[id]);
  /** A knob that is turned down to nothing must not take its part away from under the finger. */
  const turn: FaceProps['turn'] = (p, tag) => { const gone = n.ends && Object.keys(p).find((k) => k in n.ends! && !k.endsWith('_type') && !k.endsWith('_on') && p[k] === n.ends![k]); if (gone && !d.own?.kept?.includes(gone)) own((o) => ({ ...o, kept: [...(o.kept ?? []), gone] }), tag); turn0(p, tag); };
  return <section className="wr-dock" aria-label={`${n.name}: its settings`} style={{ '--hue': HUE[n.hue] } as React.CSSProperties}>
    <header><i className="au-dot" />{/^m\d$/.test(n.id) || n.face === 'pads' ? <NameBox className="wr-name" label="Its name" value={n.name} onName={(v) => own((o) => ({ ...o, names: { ...o.names, [n.id]: v } }))} /> : <b>{n.name}</b>}
      {n.from && I.reach && <button type="button" className={cx('ms-btn wr-arm', arm && 'is-main')} aria-pressed={!!arm} onClick={() => setArm(arm ? '' : n.id)}><IconRoute size={16} />{arm ? 'Tap a part' : 'Move a knob'}</button>}
      <span className="is-end">{!acts[0].off && <button type="button" className="au-power" aria-pressed={!n.off} aria-label={acts[0].name} data-tip={acts[0].name} onClick={acts[0].run}><IconPower size={16} stroke={2.6} /></button>}{!acts[1].off && <IconButton tip={acts[1].name} onClick={acts[1].run}><IconTrash size={17} /></IconButton>}{!side && <IconButton tip={big ? 'Show the graph' : 'More room for this'} onClick={grow}>{big ? <IconArrowsMinimize size={17} /> : <IconArrowsMaximize size={17} />}</IconButton>}<IconButton tip="Done with this part" onClick={shut}><IconX size={17} /></IconButton></span></header>
    <div className={cx('wr-set', n.off && 'is-off')}>
      {n.idle && !n.move && !n.off && <p>{n.note.startsWith('Silent') ? 'Its level is at 0, so it makes no sound yet.' : 'What it feeds is silent, so it is not heard yet.'}</p>}
      {arm && arm !== n.id && <p role="status">Tap the knob it should move</p>}{arm && extra.length > 0 && <div className="wr-goals">{extra.map(([id, [, name]]) => <button key={id} type="button" className="ms-btn is-main" onClick={() => link(id)}>{name}</button>)}</div>}
      {n.face === 'wave' && <WaveFace {...f} />}{n.face === 'filter' && <FilterFace {...f} />}{n.face === 'env' && <EnvFace {...f} />}{n.face === 'lfo' && <LfoFace {...f} />}{n.face === 'steps' && <StepsFace {...f} />}{n.face === 'bars' && <BarsFace {...f} />}{n.face === 'ops' && <OpsFace {...f} />}{n.face === 'zones' && <ZonesFace {...f} />}{n.face === 'pads' && <PadTool {...f} at={Number(n.id.slice(1))} pads={pads} />}
      <div className="au-knobs">{(n.face === 'bars' ? ids.filter((x) => x === 'click') : ids).map((id) => <Dial key={id} id={id} {...{ d, track, turn, arm }} link={arm && arm !== n.id && reach[id] ? () => link(id) : undefined} />)}</div>
      {mine.length > 0 && <div className="wr-mods">{mine.map((m) => <div key={m.id}><span>{knobName(d.kind, m.to)}</span><Amount m={m} own={own} name={knobName(d.kind, m.to)} /></div>)}</div>}{n.from && I.reach && !mine.length && !arm && <p>It moves nothing yet. Press Move a knob, then tap the part and the knob.</p>}
      {(() => { const by = mods.filter((m) => homeOf(d.kind, m.to) === n.id && m.from !== n.id); return by.length > 0 && <div className="wr-mods"><h4>Moved by</h4>{by.map((m) => <div key={m.id}><span>{d.own?.names?.[m.from] ?? I.from?.[m.from]} on {knobName(d.kind, m.to).split(': ')[1]}</span><Amount m={m} own={own} name={`${I.from?.[m.from]} on ${knobName(d.kind, m.to)}`} /></div>)}</div>; })()}
    </div></section>;
};
const Amount: React.FC<{ m: { id: string; amt: number }; own: FaceProps['own']; name: string }> = ({ m, own, name }) => { const put = (amt: number) => own((o) => ({ ...o, mods: o.mods?.map((x) => (x.id === m.id ? { ...x, amt } : x)) }), m.id); return <><input type="range" aria-label={`How far: ${name}`} min={-1} max={1} step={0.01} value={m.amt} style={{ '--p': (m.amt + 1) / 2 } as React.CSSProperties} onChange={(e) => put(Math.abs(Number(e.target.value)) < 0.025 ? 0 : Number(e.target.value))} onDoubleClick={() => put(0)} /><output>{Math.round(m.amt * 100)}%</output><IconButton tip="Take this movement off" onClick={() => own((o) => ({ ...o, mods: o.mods?.filter((x) => x.id !== m.id) }))}><IconX size={15} /></IconButton></>; };

const named = (q: Param, d: Device, long?: boolean): Param => { const n = d.own?.names?.[q.id]; if (n) return { ...q, name: n }; if (!long) return q; const h = homeOf(d.kind, q.id), s = h && spotOf(d.kind, h)?.name; return s && !['note', 'out', 'sum'].includes(h!) && s !== q.name && !/^m\d$/.test(q.id) ? { ...q, name: h === 'amp' || ['s1', 'b1'].includes(h!) || q.id === 'f1_freq' ? q.name : s } : q; };
/** One knob of an instrument. Small dots show that something moves it. */
export const Dial: React.FC<{ id: string; d: Device; track: string; turn: FaceProps['turn']; arm?: string; link?: () => void; /** It stands by itself, so it says what it belongs to. */ long?: boolean }> = ({ id, d, track, turn, arm, link, long }) => {
  const q0 = KINDS[d.kind].params.find((x) => x.id === id); if (!q0) return null; const q = named(q0, d, long), mods = (d.own?.mods ?? []).filter((m) => m.to === id);
  if (/_table$/.test(id)) return <label className="au-choice is-wide"><span>Waves</span><Select label="Waves" find value={Math.round(d.p[id])} items={TABLES.map((t, i) => [i, t.name] as const)} onChange={(v) => turn({ [id]: v }, id)} /></label>;
  if (q.options) { const l = q.options.map((o, i) => [i, o] as const); return <label className="au-choice"><span>{q.name}</span><Select label={q.name} value={Math.round(d.p[id])} items={/^f\d_type$/.test(id) ? l.slice(1) : l} onChange={(v) => turn({ [id]: v }, id)} /></label>; }
  const inner = (v: number, on: (v: number) => void, extra?: React.ReactNode) => <span className={cx('in-dial', arm && (link ? 'is-goal' : 'is-no'))} onPointerDownCapture={(e) => { if (arm) { e.preventDefault(); e.stopPropagation(); link?.(); } }}><MoreActs d={d} id={id} track={track}><Knob param={q} value={v} small onChange={on} extra={extra} /></MoreActs>{mods.length > 0 && <u aria-label="Moved by itself">{mods.slice(0, 4).map((m) => <i key={m.from} />)}</u>}</span>;
  return q.still ? inner(d.p[id], (v) => turn({ [id]: v }, id)) : <Moves at={{ home: track, dev: d.id }} q={q}>{(v, on, extra) => inner(v, (x) => { on(x); if (d.p[id] === undefined) turn({ [id]: x }, id); }, extra)}</Moves>;
};
const MoreActs: React.FC<{ d: Device; id: string; track: string; children: React.ReactNode }> = ({ d, id, track, children }) => {
  const outer = useContext(DialActs), b = useStudio().band!, I = INSTRUMENTS[d.kind], mods = d.own?.mods ?? []; if (!I?.reach?.[id] || !I.from) return <>{children}</>;
  const flip = (src: string) => b.setInst(track, (l) => l.map((x) => (x.id === d.id ? { ...x, own: { ...x.own, mods: mods.some((m) => m.from === src && m.to === id) ? mods.filter((m) => !(m.from === src && m.to === id)) : [...mods, { id: uid(), from: src, to: id, amt: 0.3 }] } } : x)));
  return <DialActs.Provider value={() => [{ name: 'Move it with', more: () => Object.entries(I.from!).map(([src, n]) => ({ name: d.own?.names?.[src] ?? n, on: mods.some((m) => m.from === src && m.to === id), run: () => flip(src) })) }, ...(outer ? [null, ...outer()] : [])]}>{children}</DialActs.Provider>;
};
void openMenu;
