import React, { useRef, useState } from 'react';
import { IconArrowLeft, IconArrowRight, IconBrush, IconCheck, IconEraser, IconEye, IconEyeOff, IconLasso, IconPlayerStop, IconPointerMinus, IconPointerPlus, IconTrash } from '@tabler/icons-react';
import { cx, toast } from '../../ui';
import { openMenu } from '../media/Ctx';
import { IconButton, uid } from '../media/kit';
import { Dials, FormDot, form, momentOf, nowOf, type Grade } from './colour';
import { before } from './graph';
import { WIDE, segment, trace } from './magic';
import { assetOf, fullOf, inside, type Clip } from './model';
import { ROTO_IDS, nodeValue, type ColourNode, type Magic, type Pt, type RotoShape } from './nodes';
import { anchors, centred, wayOf } from './roto';
import { Select } from '../media/Select';

const OPS: [RotoShape['op'], string][] = [['add', 'Add'], ['take', 'Take away'], ['cross', 'Only where both']];
/** Ends a shape that is being drawn. */
export const finish = (g: Grade) => { const { s } = g, c = g.clip && s.engine.small(g.clip, [], 160), asp = c ? c.width / c.height : 16 / 9; g.patch((n) => { const open = n.roto?.find((x) => x.id === s.colour.shape && !x.brush), good = !open || open.p.length >= 9, out = good ? n : { ...n, roto: n.roto!.filter((x) => x !== open) }, still = ['w.x', 'w.y', 'w.w', 'w.h', 'w.turn'].every((k) => !g.clip?.keys?.[`n:${n.id}:${k}`] && !g.clip?.drives?.[`n:${n.id}:${k}`]); return still && !out.shapes ? centred(out, asp) : out; }); s.setColour({ tool: '' }); };

/** The list of drawn shapes and strokes with what belongs to each. */
export const RotoPanel: React.FC<{ g: Grade }> = ({ g }) => {
  const { s, node } = g, l = node!.roto ?? [], { tool } = s.colour, now = l.find((x) => x.id === s.colour.shape) ?? l.at(-1), put = (id: string, p: Partial<RotoShape>) => g.patch((n) => ({ ...n, roto: n.roto?.map((x) => (x.id === id ? { ...x, ...p } : x)) })), go = (t: typeof tool) => (tool === t ? finish(g) : (tool === 'roto' && finish(g), s.setColour({ tool: t, shape: '', window: true })));
  return <><div className="ms-pair is-three"><button type="button" className="ms-btn" aria-pressed={tool === 'roto'} onClick={() => go('roto')}><IconLasso size={17} />Draw</button><button type="button" className="ms-btn" aria-pressed={tool === 'brush'} onClick={() => go('brush')}><IconBrush size={17} />Brush</button><button type="button" className="ms-btn" aria-pressed={tool === 'rub'} onClick={() => go('rub')}><IconEraser size={17} />Rub out</button></div>
    {tool === 'roto' && <div className="ms-line"><span>Tap for corners, pull for curves. Tap the first point to close.</span><button type="button" className="ms-btn is-main" onClick={() => finish(g)}><IconCheck size={17} />Done</button></div>}
    {(tool === 'brush' || tool === 'rub') && <label className="ms-line"><span>Brush size</span><input type="range" min={0.005} max={0.3} step={0.005} value={s.colour.size} aria-label="Brush size" onChange={(e) => s.setColour({ size: Number(e.target.value) })} /></label>}
    {l.length > 0 && <div className="rt-list" role="listbox" aria-label="Shapes">{l.map((x) => <div key={x.id} className={cx(now === x && 'is-on', x.off && 'is-off')}><button type="button" role="option" aria-selected={now === x} onClick={() => s.setColour({ shape: x.id, window: true })}>{x.brush ? <IconBrush size={15} /> : <IconLasso size={15} />}{x.name}</button>
      <Select<RotoShape['op']> className="ms-field" label="How it counts" value={x.op} items={OPS as [RotoShape['op'], string][]} onChange={(op) => put(x.id, { op })} />
      <IconButton tip={x.off ? 'Turn on' : 'Turn off'} onClick={() => put(x.id, { off: !x.off })}>{x.off ? <IconEyeOff size={16} /> : <IconEye size={16} />}</IconButton><IconButton tip="Remove" onClick={() => g.patch((n) => { const shapes = { ...n.shapes }; delete shapes[`r:${x.id}`]; return { ...n, roto: n.roto?.filter((y) => y.id !== x.id), shapes: Object.keys(shapes).length ? shapes : undefined }; })}><IconTrash size={16} /></IconButton></div>)}</div>}
    {now && <><div className="ms-line"><span>{now.name}, its form</span><FormDot g={g} id={`r:${now.id}`} name={`${now.name}, its form`} /></div><div className="ms-many"><Dials g={g} ids={ROTO_IDS.map((k) => `r.${now.id}.${k}`)} /></div></>}</>;
};

interface Tools { g: Grade; n: ColourNode; asp: number; local: (e: { clientX: number; clientY: number }) => Pt; seen: (p: Pt) => Pt; pull: (e: React.PointerEvent, on: (p: Pt, start: Pt) => void) => void }
/** Takes the clicks while a shape or a stroke is drawn. */
export const RotoCatch: React.FC<Omit<Tools, 'asp' | 'pull'>> = ({ g, n, local, seen }) => {
  const { s } = g, { tool, shape } = s.colour;
  const put = (x: RotoShape, tag: string) => g.patch((q) => ({ ...q, roto: q.roto?.some((y) => y.id === x.id) ? q.roto.map((y) => (y.id === x.id ? x : y)) : [...(q.roto ?? []), x] }), tag);
  const down = (e: React.PointerEvent) => {
    if (e.button) return; e.stopPropagation(); e.preventDefault(); s.engine.pause(); const id = e.pointerId, at = seen(local(e)), tag = `roto${Math.round(e.timeStamp)}`, many = (n.roto ?? []).filter((x) => !x.brush === (tool === 'roto')).length + 1; let move: (ev: PointerEvent) => void;
    if (tool === 'roto') { const was = n.roto?.find((x) => x.id === shape && !x.brush), base: RotoShape = was ?? { id: uid(), name: `Shape ${many}`, op: 'add', p: [] }; if (base.p.length > 600) return; const draw = (h: Pt) => put({ ...base, p: [...base.p, at, [-h[0] || 0, -h[1] || 0], h] }, tag); draw([0, 0]); s.setColour({ shape: base.id }); const x0 = e.clientX, y0 = e.clientY; move = (ev) => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 4) { const p = seen(local(ev)); draw([p[0] - at[0], p[1] - at[1]]); } }; }
    else { const base: RotoShape = { id: uid(), name: `${tool === 'rub' ? 'Rubber' : 'Stroke'} ${many}`, op: tool === 'rub' ? 'take' : 'add', brush: true, size: s.colour.size, p: [at] }; let l = [at], late = 0; const draw = () => { late = 0; put({ ...base, p: l }, tag); }; draw(); s.setColour({ shape: base.id }); move = (ev) => { const p = seen(local(ev)), q = l.at(-1)!; if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.012) return; l = [...l, p]; late ||= requestAnimationFrame(draw); }; }
    const go = (ev: PointerEvent) => { if (ev.pointerId === id) move(ev); }, up = (ev: PointerEvent) => { if (ev.pointerId !== id) return; window.removeEventListener('pointermove', go); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); }; window.addEventListener('pointermove', go); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  };
  return <div className="rt-catch" onPointerDown={down} />;
};
const mix = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], plus = (a: Pt, b: Pt): Pt => [a[0] + b[0], a[1] + b[1]], less = (a: Pt, b: Pt): Pt => [a[0] - b[0], a[1] - b[1]];
/** Puts a point on the way between two others without changing the shape. */
const cleave = (p: Pt[], i: number, k: number): Pt[] => { const l = anchors(p), j = (i + 1) % l.length, a = l[i], b = l[j], A = a[0], B = plus(A, a[2]), D = b[0], C = plus(D, b[1]), x = mix(A, B, k), y = mix(B, C, k), z = mix(C, D, k), u = mix(x, y, k), v = mix(y, z, k), m = mix(u, v, k); l[i] = [A, a[1], less(x, A)]; l[j] = [D, less(z, D), j === i ? a[2] : b[2]]; l.splice(i + 1, 0, [m, less(u, m), less(v, m)]); return l.flat(); };
/** The outlines on the picture, with points and handles that can be pulled. */
export const RotoLines: React.FC<Tools> = ({ g, n, asp, seen, local, pull }) => {
  const { s } = g, { tool, shape } = s.colour, v = (id: string) => nodeValue(n, id), a = (v('w.turn') * Math.PI) / 180, zx = v('w.w') / 2, zy = v('w.h') / 2, at = ([x, y]: Pt): Pt => [0.5 + v('w.x') + (x * zx * Math.cos(a) - y * zy * Math.sin(a)) / asp, 0.5 + v('w.y') + x * zx * Math.sin(a) + y * zy * Math.cos(a)], spot = (p: Pt) => { const q = at(p); return { left: `${q[0] * 100}%`, top: `${q[1] * 100}%` }; };
  const l = n.roto ?? [], now = l.find((x) => x.id === shape) ?? l.at(-1), drawing = tool === 'roto', put = (x: RotoShape, p: Pt[], tag?: string) => form(g, `r:${x.id}`, p, tag), swap = (p: Pt[], i: number, t: [Pt, Pt, Pt]) => [...p.slice(0, i * 3), ...t, ...p.slice(i * 3 + 3)];
  /** Changes the number of points, in every keyframe alike. */
  const all = (x: RotoShape, fn: (p: Pt[]) => Pt[]) => g.patch((q) => ({ ...q, roto: q.roto?.map((y) => (y.id === x.id ? { ...y, p: fn(y.p) } : y)), shapes: q.shapes?.[`r:${x.id}`] ? { ...q.shapes, [`r:${x.id}`]: q.shapes[`r:${x.id}`]!.map((z) => ({ ...z, p: fn(z.p) })) } : q.shapes }));
  const nearest = (x: RotoShape, p: Pt) => { const t = anchors(x.p); let best = [0, 0.5], far = 1e9; t.forEach((A, i) => { const B = t[(i + 1) % t.length]; for (let k = 0.05; k < 1; k += 0.05) { const m = 1 - k, q = [0, 1].map((c) => m ** 3 * A[0][c] + 3 * m * m * k * (A[0][c] + A[2][c]) + 3 * m * k * k * (B[0][c] + B[1][c]) + k ** 3 * B[0][c]), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < far) { far = d; best = [i, k]; } } }); return best; };
  const soft = (x: RotoShape, i: number) => all(x, (p) => { const t = anchors(p), c = t[i], flat = Math.hypot(...c[1]) + Math.hypot(...c[2]) < 1e-4, A = t[(i + t.length - 1) % t.length][0], B = t[(i + 1) % t.length][0], h: Pt = [(B[0] - A[0]) / 6, (B[1] - A[1]) / 6]; return swap(p, i, flat ? [c[0], [-h[0], -h[1]], h] : [c[0], [0, 0], [0, 0]]); });
  return <div className="rt-lines"><svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden>{l.filter((x) => !x.off).map((x) => { const d = wayOf(x, (p) => at(p).map((q) => Math.round(q * 1e5) / 1e3) as Pt, x.brush || (drawing && x === now)); return <g key={x.id} transform="scale(.01)" className={cx(now === x && 'is-on', x.brush && 'is-brush')}><path d={d} className="is-back" vectorEffect="non-scaling-stroke" /><path d={d} vectorEffect="non-scaling-stroke" /><path d={d} className="is-hit" vectorEffect="non-scaling-stroke" onPointerDown={(e) => { if (tool) return; if (x !== now) { e.stopPropagation(); s.setColour({ shape: x.id }); return; } const was = x.p; pull(e, (p, q) => { const D = less(seen(p), seen(q)); put(x, was.map((z, i) => (x.brush || i % 3 === 0 ? plus(z, D) : z)), `rm${Math.round(e.timeStamp)}`); }); }} onDoubleClick={(e) => { if (x.brush) return; e.stopPropagation(); const [i, k] = nearest(x, seen(local(e))); all(x, (p) => cleave(p, i, k)); }} /></g>; })}</svg>
    {now && !now.brush && !now.off && anchors(now.p).map((c, i, t) => <React.Fragment key={i}>
      {([1, 2] as const).map((k) => Math.hypot(...c[k]) > 1e-4 && <React.Fragment key={k}><i className="rt-arm" ref={(el) => { if (!el?.parentElement) return; const r = el.parentElement, A = at(c[0]), B = at(plus(c[0], c[k])), dx = (B[0] - A[0]) * r.clientWidth, dy = (B[1] - A[1]) * r.clientHeight; el.style.width = `${Math.hypot(dx, dy)}px`; el.style.rotate = `${Math.atan2(dy, dx)}rad`; }} style={spot(c[0])} /><i className="rt-handle" style={spot(plus(c[0], c[k]))} onPointerDown={(e) => { const tag = `rh${Math.round(e.timeStamp)}`, free = e.altKey; pull(e, (p) => { const h = less(seen(p), c[0]), o = c[k === 1 ? 2 : 1], size = Math.hypot(...o), len = Math.hypot(...h) || 1, other: Pt = free ? o : [(-h[0] / len) * size, (-h[1] / len) * size]; put(now, swap(now.p, i, k === 1 ? [c[0], h, other] : [c[0], other, h]), tag); }); }} /></React.Fragment>)}
      <i className={cx('rt-dot', drawing && i === 0 && t.length > 2 && 'is-first')} title={drawing && i === 0 ? 'Close the shape' : 'Double click: corner or curve'} style={spot(c[0])} onPointerDown={(e) => { if (drawing) { if (i === 0 && t.length > 2) { e.stopPropagation(); e.preventDefault(); finish(g); } return; } const tag = `rp${Math.round(e.timeStamp)}`; pull(e, (p) => put(now, swap(now.p, i, [seen(p), c[1], c[2]]), tag)); }} onDoubleClick={(e) => { e.stopPropagation(); soft(now, i); }} onContextMenu={(e) => openMenu(e, [{ name: 'Corner or curve', run: () => soft(now, i) }, { name: 'Remove this point', bad: true, off: t.length < 4, run: () => all(now, (p) => [...p.slice(0, i * 3), ...p.slice(i * 3 + 3)]) }], 'Point')} />
    </React.Fragment>)}</div>;
};

/* Magic mask */
/** The picture that arrives at the node, small enough to look at quickly. */
const small = (g: Grade) => { const { s, clip, node } = g, c = s.engine.small(clip!, before(fullOf(nowOf(s, clip!)), node!.id), WIDE); return c && { w: c.width, h: c.height, px: c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data }; };
export const mark = (g: Grade, p: Pt, out: boolean) => {
  if (p[0] < 0 || p[1] < 0 || p[0] > 1 || p[1] > 1) return; const img = small(g), n = g.node!; if (!img) return; const t = momentOf(g), was = n.magic?.w === img.w && n.magic.h === img.h ? n.magic : undefined, near = was?.frames.find((f) => Math.abs(f.t - t) < 0.05), here = was && Math.abs(was.at - t) < 0.05, marks = [...(here ? was!.marks : []), { x: p[0], y: p[1], out: out || undefined }];
  if (!near && !marks.some((m) => !m.out)) { toast('First tap something to pick, then what to leave out'); return; }
  // Marks made on this picture count from scratch; on one that was followed to, they put right what is there.
  const old = near && !here ? near.d : undefined, d = segment(img.px, img.w, img.h, marks, old); g.patch((q) => ({ ...q, window: 'magic', magic: { w: img.w, h: img.h, marks, at: t, frames: [...(was?.frames ?? []).filter((f) => Math.abs(f.t - t) >= 0.05), { t, d }].sort((a, b) => a.t - b.t) } }), `magic${Math.round(performance.now())}`);
};
export const MagicPanel: React.FC<{ g: Grade }> = ({ g }) => {
  const { s, node, clip } = g, { tool } = s.colour, m = node!.magic, file = s.byId.get(assetOf(clip) ?? ''), film = file?.kind === 'video' && !file.line, [share, setShare] = useState(-1), stop = useRef(false);
  const run = async (dir: 1 | -1) => {
    if (!m || !clip) return; const its = inside(s.project, g.sel)!, t = its.of(s.engine.clock.t), from = m.frames.reduce((a, b) => (Math.abs(b.t - t) < Math.abs(a.t - t) ? b : a)), end = dir > 0 ? (clip as Clip).to - 0.04 : (clip as Clip).from; stop.current = false; s.engine.pause(); setShare(0); const got: Magic['frames'] = [];
    try { const held = await trace(file!.url, from.t, end, from.d, m.w, m.h, 1 / 15, (q, at, d) => { got.push({ t: at, d }); setShare(q); return !stop.current; }); if (!held) toast('It lost sight of it here. Mark it again on this picture and go on', 'info', 5000); }
    catch (e) { console.warn(e); toast('This video could not be followed', 'bad'); }
    setShare(-1); if (!got.length) return; const lo = Math.min(got[0].t, got.at(-1)!.t) - 0.03, hi = Math.max(got[0].t, got.at(-1)!.t) + 0.03; g.patch((q) => (q.magic ? { ...q, magic: { ...q.magic, frames: [...q.magic.frames.filter((f) => f.t < lo || f.t > hi), ...got].sort((a, b) => a.t - b.t) } } : q)); s.engine.seek(its.at(got.at(-1)!.t));
  };
  return <><div className="ms-pair"><button type="button" className="ms-btn" aria-pressed={tool === 'magic'} onClick={() => s.setColour({ tool: tool === 'magic' ? '' : 'magic', window: true })}><IconPointerPlus size={17} />Pick</button><button type="button" className="ms-btn" aria-pressed={tool === 'magicout'} onClick={() => s.setColour({ tool: tool === 'magicout' ? '' : 'magicout', window: true })}><IconPointerMinus size={17} />Leave out</button></div>
    {!m && <p className="ms-note">Tap the person or thing in the picture. Tap again to take in more, or use Leave out where it took too much.</p>}
    {m && film && (share >= 0 ? <button type="button" className="ms-btn cg-run" onClick={() => { stop.current = true; }} style={{ '--p': share } as React.CSSProperties}><IconPlayerStop size={17} />Following, {Math.round(share * 100)}%</button> : <div className="ms-pair"><button type="button" className="ms-btn" onClick={() => void run(-1)}><IconArrowLeft size={17} />Follow back</button><button type="button" className="ms-btn" onClick={() => void run(1)}>Follow forward<IconArrowRight size={17} /></button></div>)}
    {m && <button type="button" className="ms-btn" onClick={() => g.patch((n) => ({ ...n, magic: undefined }))}><IconTrash size={17} />Start again</button>}</>;
};
