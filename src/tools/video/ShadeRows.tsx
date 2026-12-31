import React, { useRef, useState, useSyncExternalStore } from 'react';
import { trouble } from './script/trouble';
import { IconFolderOpen, IconLogout2, IconArrowsLeftRight, IconArrowsHorizontal, IconChevronDown, IconFlame, IconMinus, IconScissors, IconPlus, IconRotateClockwise2, IconX } from '@tabler/icons-react';
import { cx, toast } from '../../ui';
import { menu, type Acts } from '../media/Ctx';
import { clamp } from '../media/kit';
import { Select } from '../media/Select';
import { CurveBody, afresh, useGrade, usePicture, type Grade } from './colour';
import { FIRE_LOOKS, lookNode } from './fire/presets';
import { FABRICS } from './cloth/fabrics';
import { PaperRow } from './cloth/PaperRow';
import { fabricNode } from './cloth/presets';
import { above, heart, plainRef, portName, shown } from './group';
import { STUFFS, matterNode } from './render/presets';
import { WATER_LOOKS, stuffNode } from './water/presets';
import { fires } from './engine';
import { scripts } from './grader';
import { inside, valueOf, type Dial, type Layer, type Selection } from './model';
import { NONE, labelOf, named, type ColourNode, type CurveId } from './nodes';
import { RAMP, dialId, shaderOf, type SockKind } from './shaders';
import { OPEN, momentIn, type ShadeLine } from './sockets';
import type { Studio } from './studio';

/** What only shader nodes have on them. */
const KINDS: Record<SockKind, string> = { f: 'Value', v: 'Vector', c: 'Colour', s: 'Shader', l: 'Light', w: 'World', p: 'Picture', k: 'Closure', b: 'Bundle', t: 'Text', h: 'Shape', e: 'Emitter', o: 'Force', x: 'Solid', m: 'Simulation', d: 'Colours of fire', y: 'Camera', u: 'Light of fire', r: 'Sparks', W: 'Emitter of water', a: 'Simulation of water', g: 'Look of water', n: 'Piece of cloth', q: 'Fabric', i: 'Pins', j: 'Seam', z: 'Simulation of cloth', K: 'Body', J: 'Joint', Q: 'World of physics', A: 'Follow', C: 'Script', D: 'Rule', E: 'Game', T: 'Thing', M: 'Material', R: 'Surroundings', P: 'Place', G: 'Mesh', B: 'Armature' };
export const kindName = (t: SockKind) => KINDS[t];
/** The shape of a socket says which family it is of: what is round turns into anything else that is round, the rest only fits its own shape and colour. Squares are masks. */
export type Form = 'round' | 'gem' | 'word' | 'part' | 'look' | 'spot';
export const formOf = (t: SockKind): Form => ('fvcp'.includes(t) ? 'round' : 'slwkb'.includes(t) ? 'gem' : t === 't' ? 'word' : 'heoxrWnijTGBKJACD'.includes(t) ? 'part' : t === 'P' ? 'spot' : 'look');
const FORMS: Record<Form, string> = { round: '', gem: 'M0-5.6L5.6 0L0 5.6L-5.6 0Z', word: 'M-5.4-3H5.4V3H-5.4Z', part: 'M-4.4-5.2L5.2 0L-4.4 5.2Z', look: 'M-1.8-5.4H1.8V-1.8H5.4V1.8H1.8V5.4H-1.8V1.8H-5.4V-1.8H-1.8Z', spot: 'M0 6.2L-4.2 .4A4.8 4.8 0 1 1 4.2 .4Z' };
/** What is drawn in a socket that is not round. */
export const Mark: React.FC<{ t: SockKind }> = ({ t }) => { const d = FORMS[formOf(t)]; return d ? <svg viewBox="-7 -7 14 14" aria-hidden><path d={d} /></svg> : null; };
/** What a socket is called by its looks. */
export const sockClass = (t: SockKind) => `is-s-${t}${formOf(t) === 'round' ? '' : ' is-cut'}`;
/** Several settings at the playhead, as one line of text so that nothing is drawn again without need. */
const useValues = (s: Studio, sel: NonNullable<Selection>, ids: string[]) => { const its = inside(s.project, sel), all = ids.join(' '); return useSyncExternalStore(s.engine.clock.sub, () => { if (!its) return ''; const now = momentIn(its.item, its.of(s.engine.clock.t), !(its.item as Layer).drives); return all.split(' ').map((id) => Math.round(valueOf(now, id) * 1e4) / 1e4).join(' '); }).split(' ').map(Number); };
const hex = (c: number[]) => `#${c.map((x) => Math.round(clamp(x || 0, 0, 1) * 255).toString(16).padStart(2, '0')).join('')}`, rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

const Swatch: React.FC<{ s: Studio; sel: NonNullable<Selection>; name: string; ids: string[] }> = ({ s, sel, name, ids }) => { const c = useValues(s, sel, ids), h = hex(c); return <label className="nr-swatch" style={{ background: h }} title="Choose a colour" onClick={(e) => e.stopPropagation()}><input type="color" aria-label={name} value={h} onChange={(e) => { const x = rgb(e.target.value); s.turn(sel, Object.fromEntries(ids.map((id, i) => [id, Math.round(x[i] * 1e3) / 1e3])), ids[0]); }} /></label>; };
/** The numbers of a vector, while they are folded away. */
const Numbers: React.FC<{ s: Studio; sel: NonNullable<Selection>; ids: string[] }> = ({ s, sel, ids }) => <em>{useValues(s, sel, ids).map((x) => Math.round(x * 100) / 100).join('  ')}</em>;
const Words: React.FC<{ n: ColourNode; name: string; say: [string, string]; flip: (more: Partial<ColourNode>, tag?: string) => void }> = ({ n, name, say: [k, rest], flip }) => <input type="text" className="nr-words" aria-label={name} placeholder={name} spellCheck={false} autoComplete="off" value={n.say?.[k] ?? rest} onChange={(e) => flip({ say: { ...n.say, [k]: e.target.value } }, `say${n.id}${k}`)} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur(); }} />;

/** The code of a Script node. What is wrong with it stands below it. */
const Code: React.FC<{ n: ColourNode; name: string; say: [string, string]; flip: (more: Partial<ColourNode>, tag?: string) => void }> = ({ n, name, say: [k, rest], flip }) => {
  const [bad, setBad] = useState(() => scripts.get(n.id) ?? ''), [mine, setMine] = useState<string>(), text = n.say?.[k] ?? rest; const mesh = n.op === 'geocode'; usePicture(() => setBad((n.op === 'script3d' ? '' : mesh ? trouble.get(text) : scripts.get(n.id)) ?? ''), [n.id, text]);
  const done = () => { if (mine !== undefined && mine !== text) flip({ say: { ...n.say, [k]: mine } }); setMine(undefined); };
  return <><textarea aria-label={name} spellCheck={false} value={mine ?? text} onChange={(e) => setMine(e.target.value)} onBlur={done} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); e.currentTarget.blur(); } }} /><p className={cx(bad && 'is-bad')} title={bad || undefined} role="status">{bad || (n.op === 'script3d' ? 'GDScript, runs in a game' : mesh ? 'Blood: fn point, fn bend or fn build' : 'Gives a vec3 from a, b, p, q and time')}</p></>;
};

/** The stops of a Colour Ramp. Drag them, press the strip to add one. */
const Ramp: React.FC<{ s: Studio; sel: NonNullable<Selection>; n: ColourNode; dials: Dial[]; at: number; flip: (more: Partial<ColourNode>, tag?: string) => void }> = ({ s, sel, n, dials, at, flip }) => {
  const own = (k: string) => named(n.id, dialId('ramp', k)), ids = dials.map((d) => named(n.id, d.id)), all = useValues(s, sel, ids), of = (k: string) => all[ids.indexOf(own(k))], count = clamp(Math.round(of('n')), 1, RAMP), mode = n.v[dialId('ramp', 'int')] ?? 0, stops = Array.from({ length: count }, (_, i) => ({ i, p: of(`p${i}`), c: ['r', 'g', 'b'].map((k) => of(k + i)), a: of(`a${i}`) })), line = [...stops].sort((a, b) => a.p - b.p);
  const css = (x: { c: number[]; a: number }) => `rgb(${x.c.map((q) => Math.round(clamp(q, 0, 1) * 255)).join(' ')} / ${clamp(x.a, 0, 1)})`, grad = `linear-gradient(90deg, ${line.flatMap((x, j) => [`${css(x)} ${x.p * 100}%`, ...(Math.round(mode) === 4 && line[j + 1] ? [`${css(x)} ${line[j + 1].p * 100}%`] : [])]).join(', ')}${line.length < 2 ? `, ${css(line[0])} 100%` : ''})`;
  const choose = (i: number, tag?: string) => flip({ tiles: [...(n.tiles ?? []).filter((x) => !x.startsWith('stop:')), `stop:${i}`] }, tag), write = (l: typeof stops, tag: string) => s.turn(sel, Object.fromEntries([[own('n'), l.length] as [string, number], ...l.flatMap((x, i) => [[own(`p${i}`), x.p], [own(`r${i}`), x.c[0]], [own(`g${i}`), x.c[1]], [own(`b${i}`), x.c[2]], [own(`a${i}`), x.a]] as [string, number][])]), tag);
  const add = (p: number) => { if (count >= RAMP) return; const b = line.find((x) => x.p >= p), a = [...line].reverse().find((x) => x.p <= p), f = a && b && b.p > a.p ? (p - a.p) / (b.p - a.p) : 0, u = a ?? b!, v = b ?? a!, tag = `ra${Date.now()}`; write([...stops, { i: count, p, c: u.c.map((x, k) => x + (v.c[k] - x) * f), a: u.a + (v.a - u.a) * f }], tag); choose(count, tag); };
  const widest = () => { let best = 0.5, far = 0; line.forEach((x, j) => { const next = line[j + 1]; if (next && next.p - x.p > far) { far = next.p - x.p; best = (x.p + next.p) / 2; } }); return far ? best : line[0].p < 0.5 ? 1 : 0; };
  const hold = (e: React.PointerEvent<HTMLElement>, i: number) => { if (e.button) return; e.stopPropagation(); const el = e.currentTarget, box = el.parentElement!.getBoundingClientRect(), x0 = e.clientX, tag = `rs${Date.now()}`; let far = false; if (i !== at) choose(i); el.setPointerCapture(e.pointerId); el.onpointermove = (ev) => { if (!far && Math.abs(ev.clientX - x0) < 3) return; far = true; s.turn(sel, { [own(`p${i}`)]: Math.round(clamp((ev.clientX - box.left) / box.width, 0, 1) * 1e3) / 1e3 }, tag); }; el.onpointerup = el.onpointercancel = () => { el.onpointermove = el.onpointerup = el.onpointercancel = null; }; };
  const act = (name: string, icon: React.ReactNode, run: () => void, off = false) => <button type="button" title={name} aria-label={name} disabled={off} onClick={run}>{icon}</button>;
  return <><div className="nr-ramp" onPointerDown={(e) => { if (e.button) return; const r = e.currentTarget.getBoundingClientRect(); add(Math.round(clamp((e.clientX - r.left) / r.width, 0, 1) * 1e3) / 1e3); }}><s style={{ backgroundImage: grad }} />{stops.map((x) => <button key={x.i} type="button" className={cx(x.i === at && 'is-on')} aria-label={`Stop ${x.i + 1}`} aria-pressed={x.i === at} style={{ left: `${x.p * 100}%`, '--dye': css({ ...x, a: 1 }) } as React.CSSProperties} onPointerDown={(e) => hold(e, x.i)} onKeyDown={(e) => { const d = { ArrowLeft: -0.01, ArrowRight: 0.01 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); s.turn(sel, { [own(`p${x.i}`)]: clamp(x.p + d, 0, 1) }, `rk${x.i}`); } }} />)}</div>
    <div className="nr-acts">{act('Add a stop', <IconPlus size={14} />, () => add(widest()), count >= RAMP)}{act('Remove this stop', <IconMinus size={14} />, () => { const tag = `rm${Date.now()}`; write(stops.filter((x) => x.i !== at), tag); choose(Math.max(0, at - 1), tag); }, count < 2)}{act('Turn round', <IconArrowsLeftRight size={14} />, () => write(stops.map((x) => ({ ...x, p: 1 - x.p })), `rf${Date.now()}`))}{act('Same distance', <IconArrowsHorizontal size={14} />, () => write(stops.map((x) => ({ ...x, p: count < 2 ? x.p : line.findIndex((y) => y.i === x.i) / (count - 1) })), `re${Date.now()}`))}<span>{`Stop ${at + 1} of ${count}`}</span></div></>;
};
const CHANNELS: Record<string, [CurveId, string][]> = { curves: [['y', 'All'], ['r', 'Red'], ['g', 'Green'], ['b', 'Blue']], vcurves: [['r', 'X'], ['g', 'Y'], ['b', 'Z']], fcurve: [['y', 'Value']] };
const Bend: React.FC<{ n: ColourNode; high: number }> = ({ n, high }) => { const l = CHANNELS[n.op!] ?? CHANNELS.curves, [which, setWhich] = useState<CurveId>(l[0][0]); return <>{l.length > 1 && <Select<string> label="Curve" value={which} items={l.map(([v, name]) => [v, `${name}${n.curves?.[v] ? ' •' : ''}`] as const)} onChange={(v) => setWhich(v as CurveId)} />}<CurveBody w={OPEN} h={high - (l.length > 1 ? 24 : 0)} opt={{}} set={() => {}} id="" which={which} /></>; };

/** Makes the pictures of a fire ahead, says how far that is, and takes them off again. */
const Bake: React.FC<{ s: Studio; sel: NonNullable<Selection>; n: ColourNode; flip: (more: Partial<ColourNode>, tag?: string) => void }> = ({ s, sel, n, flip }) => {
  const e = s.engine, at = useSyncExternalStore(e.clock.sub, () => (e.baking ? (e.baking.node === n.id ? Math.floor(e.baking.share * 100) : -2) : -1)), [bad, setBad] = useState(''); usePicture(() => setBad(fires().troubleOf(n)), [n.id]);
  const go = async () => { const b = await e.bake(sel, n.id).catch((x) => { console.warn(x); return undefined; }); if (b) s.onNodes(sel.id, (l) => l.map((q) => (q.id === n.id ? { ...q, baked: b } : q))); else if (!stopped.current) toast('There is no picture to bake. Wire this node to the end of the graph first.', 'bad'); }, stopped = useRef(false);
  if (at >= 0) return <button type="button" className="nr-bake is-on" style={{ '--p': `${at}%` } as React.CSSProperties} onClick={() => { stopped.current = true; e.cancel(); }}><span>{`Baking ${at}%`}</span><em>Stop</em></button>; if (bad) return <p className="nr-bake is-bad" role="status" title={bad}>{bad}</p>;
  const fits = !!n.baked && e.bakedFits(sel, n);
  return <div className="nr-bake"><button type="button" disabled={at === -2} title="Works it out once, so that it plays smoothly and exports faster" onClick={() => { stopped.current = false; void go(); }}><IconFlame size={13} /><span>{!n.baked ? 'Bake' : fits ? 'Baked' : 'Changed, bake again'}</span></button>{n.baked && <button type="button" title="Burn live again" aria-label="Burn live again" onClick={() => flip({ baked: undefined })}><IconX size={13} /></button>}</div>;
};

/** Looks that a group offers for a node inside. Choosing one fills in that node, and everything in it stays open to change. */
const LISTS: Record<string, { id: string; name: string; to: (n: ColourNode) => ColourNode }[]> = { fire: FIRE_LOOKS.map((k) => ({ id: k.id, name: k.name.replace(/ look$/, ''), to: (n) => ({ ...n, ...lookNode(k), id: n.id }) })), cloth: FABRICS.map((k) => ({ id: k.id, name: k.name, to: (n) => { const to = fabricNode(k); return { ...n, ...to, v: { ...to.v, ...Object.fromEntries(Object.entries(n.v).filter(([d]) => /\.tears?$/.test(d))) }, id: n.id }; } })), water: WATER_LOOKS.map((k) => ({ id: k.id, name: k.name.replace(/ look$/, ''), to: (n) => ({ ...n, ...stuffNode(k), id: n.id }) })), stuff: STUFFS.map((k) => ({ id: k.id, name: k.name, to: (n) => ({ ...n, ...matterNode(k), id: n.id }) })) };
const Pick: React.FC<{ g: Grade; n: ColourNode; name: string }> = ({ g, n, name }) => { const p = n.face!.pick!, l = [...(p.own ? [{ id: 'own', name: 'As made', to: (x: ColourNode) => ({ ...x, v: p.own! }) }] : []), ...(LISTS[p.list] ?? [])], now = g.nodes.find((x) => x.id === p.node), on = l.find((k) => now && Object.keys({ ...k.to(now).v, ...now.v }).every((q) => k.to(now).v[q] === now.v[q])); return <label className="nr-pick"><span>{name}</span><Select<string> label={name} value={on?.id ?? ''} items={[...(on ? [] : [['', 'Your own'] as const]), ...l.map((k) => [k.id, k.name] as const)]} onChange={(v) => { const k = l.find((x) => x.id === v); if (k) g.edit((q) => q.map((x) => (x.id === p.node ? k.to(x) : x))); }} /></label>; };

export const ShadeRow: React.FC<{ s: Studio; sel: NonNullable<Selection>; n: ColourNode; line: ShadeLine; high: number; port?: React.ReactNode; flip: (more: Partial<ColourNode>, tag?: string) => void }> = ({ s, sel, n, line: x, high, port, flip }) => {
  const g = useGrade(), own = n.tiles ?? [], turn = () => flip({ tiles: x.open ? own.filter((k) => k !== x.id) : [...own, x.id] }), ids = (x.dials ?? []).map((d) => named(n.id, d.id)), style = { height: high };
  /** The group this node is in, which can show this socket on its outside. */
  const [home] = above(g.nodes, x.door ? x.door.node : n.id), key = x.sock && (x.door || home) ? (x.shade === 'out' ? (x.door ? x.id : plainRef(g.nodes, `${n.id}:${x.id}`)) : x.door ? x.id : portName(n.id, `ins:${x.id}`)) : '', side = x.shade === 'out' ? 'outs' as const : 'ins' as const, outer = g.nodes.find((q) => q.id === (x.door ? n.id : home)), stays = !!outer?.face?.[side]?.includes(key);
  const acts = (): Acts => [!!key && !!outer && { name: stays ? `Take it off the outside of ${labelOf(outer, g.nodes)}` : `Put it on the outside of ${labelOf(outer, g.nodes)}`, off: !!x.door && x.fed, icon: <IconLogout2 size={17} />, run: () => g.edit((l) => shown(l, outer.id, side, key)) }, x.open !== undefined && { name: x.open ? 'Fold' : 'Unfold', run: turn }, !!ids.length && { name: 'Reset', icon: <IconRotateClockwise2 size={17} />, run: () => afresh({ ...g, node: n, at: g.nodes.findIndex((q) => q.id === n.id) }, x.dials!.map((d) => d.id), (q) => q) }];
  if (x.shade === 'pick') return <div className="nr-extra is-line" style={style}><Pick g={g} n={n} name={x.name} /></div>;
  if (x.shade === 'enter') return <div className="nr-extra is-line" style={style}><button type="button" className="nr-act" onClick={() => { s.setColour({ into: n.id, node: heart(g.nodes, n.id) ?? NONE }); }}><IconFolderOpen size={13} />Open the group</button></div>;
  if (x.shade === 'table') return <div className="nr-extra is-line" style={style}><button type="button" className="nr-act" onClick={() => s.pattern?.(sel.id, n.id)}><IconScissors size={13} />Open the pattern</button></div>;
  if (x.shade === 'paper') return <div className="nr-extra is-paper" style={style}><PaperRow n={n} assets={s.assets} open={(how, calm) => s.pattern?.(sel.id, n.id, how, calm)} /></div>;
  if (x.shade === 'out') return <div className="nr nr-sock is-out" style={style} {...(key ? menu(acts, x.name) : {})}><span>{x.name}</span>{port}</div>;
  if (x.shade === 'fold') return <button type="button" className={cx('nr-tile', x.used && 'is-used')} data-tile={x.id} aria-expanded={x.open} style={{ paddingLeft: 9 }} onPointerDown={(e) => e.stopPropagation()} onClick={turn} {...menu(acts, x.name)}><IconChevronDown size={13} /><span>{x.name}</span>{x.used && <i />}</button>;
  if (x.shade === 'ramp') return <div className="nr-extra is-ramp" style={style} {...menu(acts, x.name)}><Ramp s={s} sel={sel} n={n} dials={x.dials!} at={Number(x.id)} flip={flip} /></div>;
  if (x.shade === 'curve') return <div className="nr-extra is-curve" style={style}><Bend n={n} high={high} /></div>;
  if (x.shade === 'about') { const now = n.say?.[x.id] ?? '', put = (v: string) => flip({ say: { ...n.say, [x.id]: v } }), things = x.id === 'thing' ? g.nodes.filter((q) => ['object3d', 'cam3d', 'rig3d'].includes(q.op ?? '')) : []; return <div className="nr-extra is-line" style={style}><label className="nr-pick"><span>{x.name}</span>{x.id === 'thing' ? <Select<string> label={x.name} value={now} items={[['', 'Choose one'], ...things.map((q) => [q.id, labelOf(q, g.nodes)] as const)]} onChange={put} /> : <input type="text" key={now} defaultValue={now || (x.id === 'key' ? 'E' : 'score')} aria-label={x.name} spellCheck={false} onBlur={(e) => { if (e.target.value !== now) put(e.target.value.trim()); }} onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') e.currentTarget.blur(); }} />}</label></div>; }
  if (x.shade === 'code') return <div className="nr-extra is-code" style={style}><Code n={n} name={x.name} say={x.say!} flip={flip} /></div>;
  if (x.shade === 'bake') return !s.fire ? <div className="nr" style={style}><span>Burns in the Video Studio</span></div> : <div className="nr-extra is-bake" style={style}><Bake s={s} sel={sel} n={n} flip={flip} /></div>;
  if (x.shade === 'say') return <div className="nr nr-sock" style={style}><Words n={n} name={x.name} say={x.say!} flip={flip} /></div>;
  const dye = x.shade === 'dye' || x.sock?.t === 'c', opens = x.open !== undefined && !x.fed;
  return <div className={cx('nr nr-sock', x.fed && 'is-wired')} style={style} data-tile={opens ? x.id : undefined} {...menu(acts, x.name)}>{port}{x.say ? <Words n={n} name={x.name} say={x.say} flip={flip} /> : opens ? <button type="button" className="nr-open" aria-expanded={x.open} aria-label={x.name} onClick={turn}><IconChevronDown size={13} /><span>{x.name}</span>{!dye && !x.open && <Numbers s={s} sel={sel} ids={ids} />}</button> : <span>{x.name}</span>}{opens && dye && <Swatch s={s} sel={sel} name={x.name} ids={ids} />}</div>;
};
export const helpOf = (n: ColourNode) => shaderOf(n.op).help;
