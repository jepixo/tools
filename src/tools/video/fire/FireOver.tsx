import React, { useEffect, useRef, useState } from 'react';
import { IconArrowsMove, IconHandGrab, IconPlayerRecord, IconBulb, IconCube, IconFlame, IconFocus2, IconFrame, IconPoint, IconResize, IconRotate360, IconSunHigh, IconViewfinder } from '@tabler/icons-react';
import { cx } from '../../../ui';
import { HUE } from '../../../app/ToolIcon';
import { IconButton, clamp, useClock } from '../../media/kit';
import { nowOf, useGrade } from '../colour';
import { inner, isGroup, undone } from '../group';
import { fullOf, listOf } from '../model';
import { named, type ColourNode } from '../nodes';
import type { V3 } from './grid';
import { BOXED, along, handlesOf, hull, pictureOf, seen, spun, sunTo, under, type Grip } from './handles';
import { isFire } from './nodes';
import { grab as pull_, keeps } from '../cloth/pull';
import { PieceOver, placeable } from '../cloth/PieceOver';

/** Whether a node of a fire is chosen, so that the fire and what lights it can be grabbed in the player. */
/** The Fire Picture of a group, so that a whole fire can be moved while it is one node. */
const burns = (l: ColourNode[], n: ColourNode) => (isGroup(n) ? inner(l, n.id).find((x) => BOXED.includes(x.op!) && !x.off) : undefined);
export const useFireOver = () => { const { s, clip, node } = useGrade(); return !!clip && !!s.fire && !!node && s.colour.node === node.id && (isFire(node) || !!burns(listOf(clip, 'nodes'), node)) && !s.engine.exporting && (!s.playing || (ways.cloth === 'pull' && isCloth(listOf(clip, 'nodes'), node))); };
const ICONS = { sun: IconSunHigh, lamp: IconBulb, spot: IconViewfinder, aim: IconFocus2, shape: IconFlame, force: IconArrowsMove };
const round = (x: number, k: number) => Math.round(x * k) / k, css = (c: V3) => `rgb(${c.map((x) => Math.round(255 * Math.min(1, x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055))).join(' ')})`;
const AXES: { k: 'x' | 'y' | 'z'; d: V3; hue: string }[] = [{ k: 'x', d: [1, 0, 0], hue: HUE.red }, { k: 'y', d: [0, 1, 0], hue: HUE.green }, { k: 'z', d: [0, 0, 1], hue: HUE.blue }];
type Way = 'pull' | 'place' | 'turn' | 'scale';
/** What a finger does to it. Cloth is there to be pulled at. */
const ways: { fire: Way; cloth: Way } = { fire: 'place', cloth: 'pull' }, isCloth = (l: ColourNode[], n: ColourNode) => (isGroup(n) ? burns(l, n) : pictureOf(l, n.id))?.op === 'cloth';
const WAYS: [Way, string, typeof IconFrame][] = [['place', 'Move the fire', IconArrowsMove], ['turn', 'Turn the fire', IconRotate360], ['scale', 'Scale the fire', IconResize]];
type P2 = [number, number];

/** The fire as a thing in space, with its lights, shapes and forces, on the picture. Pulling one moves its sliders, or puts a keyframe where they have some. */
export const FireOver: React.FC = () => {
  const g = useGrade(), { s, clip, node } = g, { engine } = s; useClock(engine.clock); const [, again] = useState(0), ref = useRef<HTMLDivElement>(null), fingers = useRef(new Map<number, P2>()); useEffect(() => again((n) => n + 1), [s.project]);
  const b = clip && engine.frameOf(g.sel), W = engine.picture.width, H = engine.picture.height, now = clip && nowOf(s, clip), raw = now ? listOf(now, 'nodes') : [], l = now ? fullOf(now) : [], pic = node && (isGroup(node) ? l.find((n) => n.id === burns(raw, node)?.id) : pictureOf(l, node.id)), h = pic && handlesOf(l, pic), kind = pic?.op === 'cloth' ? 'cloth' : 'fire', way = ways[kind], fresh = useRef(h); fresh.current = h;
  if (!clip || !now || !node || !b || !pic || !h) return null;
  const wide = b.w / b.h, flipX = 'flipX' in now && !!now.flipX, flipY = 'flipY' in now && !!now.flipY, { view, body, space, mid } = h;
  const local = (e: { clientX: number; clientY: number }): P2 => { const r = ref.current!.parentElement!.getBoundingClientRect(), dx = ((e.clientX - r.left) / r.width) * W - b.x, dy = ((e.clientY - r.top) / r.height) * H - b.y, k = (-b.turn * Math.PI) / 180, x = (dx * Math.cos(k) - dy * Math.sin(k)) / b.w, y = (dx * Math.sin(k) + dy * Math.cos(k)) / b.h; return [0.5 + (flipX ? -x : x), 0.5 + (flipY ? -y : y)]; };
  const set = (id: string, op: string, p: Record<string, number>, tag: string) => s.turn(g.sel, Object.fromEntries(Object.entries(p).map(([k, x]) => [named(id, `s.${op}.${k}`), undone(raw, id, `s.${op}.${k}`, x)])), tag), op = (id: string) => l.find((n) => n.id === id)!.op!, three = (k: string, p: V3, most: number, by: number) => Object.fromEntries(['x', 'y', 'z'].map((a, i) => [`${k}.${a}`, clamp(round(p[i], by), -most, most)]));
  const place = (t: Grip, p: V3, tag: string) => set(t.id, op(t.id), three(t.dial, t.inside ? space.into(p) : p, t.inside ? 10 : 20, 100), tag), aimed = (t: Grip, [a, c]: P2, tag: string) => set(t.id, op(t.id), { round: round(a, 10), up: round(c, 10) }, tag), choose = (id: string) => s.setColour({ board: g.board, node: id });
  const pull = (e: React.PointerEvent, on: (p: P2, from: P2) => void) => { if (e.button) return; e.preventDefault(); e.stopPropagation(); engine.pause(); const from = local(e), x = e.clientX, y = e.clientY, id = e.pointerId; let far = false; const move = (ev: PointerEvent) => { if (ev.pointerId !== id || (!far && Math.hypot(ev.clientX - x, ev.clientY - y) < 4)) return; far = true; on(local(ev), from); }, end = (ev: PointerEvent) => { if (ev.pointerId !== id) return; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); }; window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end); };
  /** Where a grip is drawn. One that is out of the picture waits at its edge, so that it can always be reached. */
  const spot = (p: V3) => { const q = seen(view, p, wide), away = q.far < 0.05 || q.x < 0.02 || q.x > 0.98 || q.y < 0.03 || q.y > 0.97; return { ...q, away, x: clamp(q.far < 0.05 ? 1 - q.x : q.x, 0.03, 0.97), y: clamp(q.far < 0.05 ? 0.97 : q.y, 0.04, 0.96) }; };
  const grab = (e: React.PointerEvent, t: Grip) => { choose(t.id); if (t.held) { e.stopPropagation(); return; } const at = spot(t.at), tag = `fire${Math.round(e.timeStamp)}`, deep = Math.max(0.2, at.far); pull(e, (p, q) => { const x = at.x + p[0] - q[0], y = at.y + p[1] - q[1]; if (t.kind === 'sun') aimed(t, sunTo(view, h.ball, t.round!, t.up!, x, y, wide), tag); else place(t, under(view, x, y, deep, wide), tag); }); };
  const slide = (e: React.PointerEvent, t: Grip) => { choose(t.id); if (t.held) { e.stopPropagation(); return; } const tag = `fire${Math.round(e.timeStamp)}`; pull(e, (p, q) => place(t, along(view, t.at, p[0] - q[0], p[1] - q[1], wide), tag)); };
  const KEYS: Record<string, P2> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }, nudge = (e: React.KeyboardEvent, t: Grip) => { const k = KEYS[e.key]; if (!k || t.held) return; e.preventDefault(); e.stopPropagation(); const m = e.shiftKey ? 5 : 1; if (t.kind === 'sun') aimed(t, [t.round! + k[0] * m, clamp(t.up! + k[1] * m, -89, 89)], 'firekeys'); else place(t, t.at.map((x, i) => x + (view.x[i] * k[0] + view.y[i] * k[1]) * 0.02 * m) as V3, 'firekeys'); };

  /* The fire itself. */
  const own = !h.grips.some((t) => t.id === node.id), held = { place: !!pic.ins?.place, turn: !!pic.ins?.turn, scale: !!pic.ins?.scale }, put = (p: { place?: V3; turn?: V3; scale?: number }, tag: string) => set(pic.id, pic.op!, { ...(p.place && !held.place ? three('place', p.place, 20, 100) : {}), ...(p.turn && !held.turn ? three('turn', p.turn, 360, 10) : {}), ...(p.scale && !held.scale ? { scale: clamp(round(p.scale, 100), 0.05, 20) } : {}) }, tag);
  const plus = (a: V3, d: V3, k: number) => a.map((x, i) => x + d[i] * k) as V3, centre = seen(view, mid, wide), high = ref.current?.clientHeight ? (ref.current.clientHeight * b.h) / H : 240, reach = (70 / high) * 2 * view.tall * Math.max(0.1, centre.far), axis = (p: V3) => { const q = seen(view, p, wide); return [(q.x - centre.x) * wide, q.y - centre.y] as P2; };
  /** An axis on the picture: which way it goes and how far a metre is. One that points at you is drawn aslant, so that it can still be pulled. */
  const arrow = (d: V3) => { const e = 0.02 * centre.far, a = axis(plus(mid, d, e)), full = e / (2 * view.tall * centre.far), size = Math.hypot(...a); if (size > full * 0.35) return { x: a[0] / size, y: a[1] / size, metre: size / e }; const t = seen(view, plus(mid, d, 1), wide).far < centre.far ? 1 : -1; return { x: -0.707 * t, y: 0.707 * t, metre: full / e }; };
  const free = (e: React.PointerEvent) => {
    if (e.button) return; e.preventDefault(); e.stopPropagation(); engine.pause(); if (own) { /* stays chosen */ } else choose(pic.id); const f = fingers.current; f.set(e.pointerId, local(e)); if (f.size > 1) return; const tag = `fireown${Math.round(e.timeStamp)}`, x0 = e.clientX, y0 = e.clientY; let from = new Map(f), was = body, seat = mid, many = 1, on = false;
    const start = () => { from = new Map(f); was = fresh.current?.body ?? was; seat = fresh.current?.mid ?? seat; many = f.size; }, dist = (p: P2, q: P2) => Math.max(0.02, Math.hypot((p[0] - q[0]) * wide, p[1] - q[1])), dir = (p: P2, q: P2) => Math.atan2(q[1] - p[1], (q[0] - p[0]) * wide);
    const move = (ev: PointerEvent) => {
      if (!f.has(ev.pointerId)) return; if (!on && f.size < 2 && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return; on = true; f.set(ev.pointerId, local(ev)); if (f.size !== many) { start(); return; } const k = [...f.keys()], a = f.get(k[0])!, a0 = from.get(k[0]); if (!a0) { start(); return; } const c0 = seen(view, seat, wide), to = (dx: number, dy: number) => was.place.map((q, i) => q + under(view, c0.x + dx, c0.y + dy, c0.far, wide)[i] - seat[i]) as V3;
      if (f.size > 1) { const c = f.get(k[1])!, d0 = from.get(k[1]); if (!d0) { start(); return; } put({ scale: (was.scale * dist(a, c)) / dist(a0, d0), turn: spun(was.turn, view.z, ((dir(a, c) - dir(a0, d0)) * 180) / Math.PI), place: to((a[0] + c[0] - a0[0] - d0[0]) / 2, (a[1] + c[1] - a0[1] - d0[1]) / 2) }, tag); return; }
      if (way === 'place') put({ place: to(a[0] - a0[0], a[1] - a0[1]) }, tag); else if (way === 'turn') put({ turn: spun(spun(was.turn, [0, 1, 0], (a[0] - a0[0]) * wide * 220), view.x, (a[1] - a0[1]) * 220) }, tag); else put({ scale: was.scale * Math.exp(((a[0] - a0[0]) * wide - (a[1] - a0[1])) * 1.6) }, tag);
    }, end = (ev: PointerEvent) => { f.delete(ev.pointerId); if (f.size) return; window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  };
  const slip = (e: React.PointerEvent, d: V3) => { const w = arrow(d), was = body.place, tag = `fireown${Math.round(e.timeStamp)}`; pull(e, (p, q) => put({ place: plus(was, d, ((p[0] - q[0]) * wide * w.x + (p[1] - q[1]) * w.y) / w.metre) }, tag)); };
  const wheel = (e: React.PointerEvent, d: V3) => { const was = body.turn, tag = `fireown${Math.round(e.timeStamp)}`, face = d.reduce((x, y, i) => x + y * view.z[i], 0); let last = 0, sum = 0; pull(e, (p, q) => {
    if (Math.abs(face) > 0.6) { const ang = (z: P2) => Math.atan2(z[1] - centre.y, (z[0] - centre.x) * wide), now_ = ang(p) - ang(q); let step = now_ - last; step -= 2 * Math.PI * Math.round(step / (2 * Math.PI)); last = now_; sum += step; put({ turn: spun(was, d, ((sum * 180) / Math.PI) * Math.sign(face)) }, tag); return; }
    // Seen from the side a ring is a line: it turns by how far the finger goes along it.
    const r: P2 = [(q[0] - centre.x) * wide, q[1] - centre.y], n = axis(plus(mid, d, 0.02 * centre.far)), size = Math.hypot(...n) || 1, t: P2 = [n[1] / size, -n[0] / size], k = Math.sign(t[0] * n[1] - t[1] * n[0]) || 1; void r; put({ turn: spun(was, d, (((p[0] - q[0]) * wide * t[0] + (p[1] - q[1]) * t[1]) * -k * high) / 70 / 0.0174533) }, tag);
  }); };
  const stretch = (e: React.PointerEvent) => { const was = body.scale, tag = `fireown${Math.round(e.timeStamp)}`; pull(e, (p, q) => { const d = (z: P2) => Math.max(0.02, Math.hypot((z[0] - centre.x) * wide, z[1] - centre.y)); put({ scale: (was * d(p)) / d(q) }, tag); }); };
  const press = (e: React.KeyboardEvent, on: (k: number, m: number) => void) => { const k = KEYS[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); on(k[0] || k[1], e.shiftKey ? 5 : 1); };

  const frame = { left: `${(b.x / W) * 100}%`, top: `${(b.y / H) * 100}%`, width: `${(b.w / W) * 100}%`, height: `${(b.h / H) * 100}%`, transform: `translate(-50%,-50%) rotate(${b.turn}deg) scale(${flipX ? -1 : 1},${flipY ? -1 : 1})` }, near = 0.05;
  const path = (p: V3[]) => p.map((x) => seen(view, x, wide)).reduce((d, q, i, all) => (q.far < near ? d : `${d}${i && all[i - 1].far >= near ? 'L' : 'M'}${(q.x * 100).toFixed(2)} ${(q.y * 100).toFixed(2)}`), ''), at = (q: { x: number; y: number }) => ({ left: `${q.x * 100}%`, top: `${q.y * 100}%` });
  const corners = h.corners.map((c) => seen(view, c, wide)), hold = corners.every((c) => c.far > near) ? hull(corners) : [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }], px = (n: number) => n / high, mark = spot(mid), tip = (d: V3) => { const w = arrow(d); return { x: mark.x + (w.x * px(70)) / wide, y: mark.y + w.y * px(70) }; };
  const ring = (d: V3) => { const u: V3 = d[0] ? [0, 1, 0] : [1, 0, 0], v: V3 = d[2] ? [0, 1, 0] : [0, 0, 1]; return Array.from({ length: 49 }, (_, i) => plus(plus(mid, u, Math.cos((i * Math.PI) / 24) * reach), v, Math.sin((i * Math.PI) / 24) * reach)); };
  return <div ref={ref} className="cg-over fv-over">
    <div className="cg-frame" style={frame}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
        <polygon className="fv-body" points={(way === 'pull' ? [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }] : hold).map((c) => `${c.x * 100},${c.y * 100}`).join(' ')} style={{ cursor: way === 'pull' ? 'grab' : way === 'place' ? 'move' : way === 'turn' ? 'grab' : 'nwse-resize' }} onPointerDown={way === 'pull' ? (e) => { pull_(e, { s, engine, clip, sel: g.sel, l, pic, view, space, wide, high, local }); } : free} />
        {!s.playing && h.lines.map((x, i) => <path key={i} d={path(x.p)} className={cx(x.soft && 'is-soft', x.id === node.id && 'is-on')} vectorEffect="non-scaling-stroke" />)}
        {own && way === 'place' && AXES.map((a) => { const t = tip(a.d); return <path key={a.k} className="fv-axis" style={{ stroke: a.hue }} d={`M${mark.x * 100} ${mark.y * 100}L${t.x * 100} ${t.y * 100}`} vectorEffect="non-scaling-stroke" />; })}
        {own && way === 'turn' && AXES.map((a) => { const d = path(ring(a.d)); return <React.Fragment key={a.k}><path className="fv-axis" style={{ stroke: a.hue }} d={d} vectorEffect="non-scaling-stroke" />{!held.turn && <path className="fv-hit" data-axis={a.k} d={d} vectorEffect="non-scaling-stroke" onPointerDown={(e) => wheel(e, a.d)} />}</React.Fragment>; })}
      </svg>
      {own && way === 'place' && !held.place && AXES.map((a) => <button key={a.k} type="button" className="fv-tip" style={{ ...at(tip(a.d)), background: a.hue }} aria-label={`Move the fire along ${a.k.toUpperCase()}`} onPointerDown={(e) => slip(e, a.d)} onKeyDown={(e) => press(e, (k, m) => put({ place: plus(body.place, a.d, 0.02 * k * m) }, 'firekeys'))}>{a.k.toUpperCase()}</button>)}
      {own && way === 'scale' && !held.scale && <button type="button" className="fv-tip is-scale" style={at({ x: mark.x + px(50) / wide, y: mark.y - px(50) })} aria-label="Scale the fire up or down" onPointerDown={stretch} onKeyDown={(e) => press(e, (k, m) => put({ scale: body.scale + 0.02 * k * m }, 'firekeys'))}><IconResize size={15} /></button>}
      {!s.playing && h.grips.map((t) => { const q = spot(t.at), foot = (t.kind === 'lamp' || t.kind === 'spot') && spot([t.at[0], 0, t.at[2]]), Icon = t.thing ? IconCube : ICONS[t.kind], on = node.id === t.id; return <React.Fragment key={`${t.id}${t.kind}`}>
        {foot && !foot.away && <button type="button" className={cx('fv-foot', on && 'is-on')} style={at(foot)} aria-label={`Slide ${t.name} over the floor`} data-tip="Slide it over the floor" disabled={t.held} onPointerDown={(e) => slide(e, t)}><IconPoint size={14} /></button>}
        <button type="button" className={cx('fv-grip', `is-${t.kind}`, on && 'is-on', q.away && 'is-away', t.held && 'is-held')} style={{ ...at(q), ...(t.colour ? { '--lamp': css(t.colour) } : {}) } as React.CSSProperties} aria-label={`Move ${t.name}`} data-tip={t.held ? `${t.name}: a wire decides where it is` : t.name} onPointerDown={(e) => grab(e, t)} onKeyDown={(e) => nudge(e, t)}>{t.kind === 'shape' && t.name.startsWith('Solid') ? <IconCube size={16} /> : <Icon size={16} />}</button>
      </React.Fragment>; })}
      {!s.playing && placeable(node) && <PieceOver g={g} n={node} view={view} space={space} wide={wide} pull={pull} />}
    </div>
    <div className="fv-ways" onPointerDown={(e) => e.stopPropagation()}>{kind === 'cloth' && <><IconButton tip="Pull the cloth" on={way === 'pull'} onClick={() => { ways.cloth = 'pull'; again((n) => n + 1); }}><IconHandGrab size={17} /></IconButton>{way === 'pull' && <IconButton tip="Keep what I pull in the film" on={keeps.on} onClick={() => { keeps.on = !keeps.on; again((n) => n + 1); }}><IconPlayerRecord size={17} /></IconButton>}</>}{WAYS.map(([id, tip_, Icon]) => <IconButton key={id} tip={kind === 'cloth' ? tip_.replace('fire', 'cloth') : tip_} on={own && way === id} onClick={() => { ways[kind] = id; again((n) => n + 1); if (!own) choose(pic.id); }}><Icon size={17} /></IconButton>)}<IconButton tip="Back to the frame of the layer" onClick={() => choose('')}><IconFrame size={17} /></IconButton></div>
  </div>;
};
