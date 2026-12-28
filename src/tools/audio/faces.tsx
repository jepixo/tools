import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IconFileMusic, IconPlus, IconTrash, IconWaveSquare } from '@tabler/icons-react';
import { cx } from '../../ui';
import { HUE } from '../../app/ToolIcon';
import { IconButton, NameBox, clamp, uid } from '../media/kit';
import { Select } from '../media/Select';
import { menu } from '../media/Ctx';
import { KINDS, type Device, type Param } from './devices';
import { Moves } from './Automation';
import { Knob } from './Rack';
import { DRUMS, FIRST, PADS, WAYS, type Own, type Zone, padNames } from './synth/instruments';
import { waveAt } from './synth/tables';
import { cargo, freqAt, freqTo, sheet, tint, useStudio, type Sound } from './studio';
import { noteName } from './time';
import { chopped } from './hear';
import { spread, wholeZone } from './zones';

/* The pictures on the instruments. Each one can be dragged. */

export interface FaceProps { d: Device; track: string; of: string; /** Turns knobs. */ turn: (p: Record<string, number>, tag?: string) => void; /** Changes what the instrument holds besides knobs. */ own: (fn: (o: Own) => Own, tag?: string) => void }
/** A canvas that is drawn again when something it shows has changed. */
export const Pic: React.FC<{ draw: (g: CanvasRenderingContext2D, w: number, h: number, ink: { text: string; quiet: string; hue: string; grid: string; box: string }) => void; className?: string; label?: string; onDrag?: (x: number, y: number, first: boolean, e: React.PointerEvent) => void; onEnd?: () => void; onTwice?: (x: number, y: number) => void }> = ({ draw, className, label, onDrag, onEnd, onTwice }) => {
  const ref = useRef<HTMLCanvasElement>(null), fn = useRef(draw); fn.current = draw; const { theme } = useStudio();
  const paint = useRef(() => { const c = ref.current, o = sheet(c); if (o && c) fn.current(o.g, o.w, o.h, { text: tint(c, '--text'), quiet: tint(c, '--quiet'), hue: tint(c, '--hue'), grid: tint(c, '--grid'), box: tint(c, '--box') }); }).current;
  useEffect(paint); useEffect(() => { const ro = new ResizeObserver(paint); ro.observe(ref.current!); return () => ro.disconnect(); }, [paint]); useEffect(() => { const id = requestAnimationFrame(paint); return () => cancelAnimationFrame(id); }, [theme, paint]);
  const at = (e: { clientX: number; clientY: number }): [number, number] => { const r = ref.current!.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)]; };
  return <canvas ref={ref} className={cx('in-pic', onDrag && 'is-live', className)} role={onDrag ? 'application' : 'img'} aria-label={label} onPointerDown={onDrag && ((e) => { if (e.button) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); onDrag(...at(e), true, e); })} onPointerMove={onDrag && ((e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) onDrag(...at(e), false, e); })} onPointerUp={onEnd} onPointerCancel={onEnd} onDoubleClick={onTwice && ((e) => onTwice(...at(e)))} />;
};
const curve = (g: CanvasRenderingContext2D, n: number, w: number, fn: (i: number) => number, hue: string, fill?: number) => { g.beginPath(); for (let i = 0; i <= n; i++) { const y = fn(i / n); if (i) g.lineTo((i / n) * w, y); else g.moveTo(0, y); } g.strokeStyle = hue; g.lineWidth = 2.2; g.lineJoin = 'round'; g.stroke(); if (fill !== undefined) { g.lineTo(w, fill); g.lineTo(0, fill); g.closePath(); g.fillStyle = hue; g.globalAlpha = 0.18; g.fill(); g.globalAlpha = 1; } };

/* ---------- Waves, filters, envelopes, swings ---------- */
export const WaveFace: React.FC<FaceProps> = ({ d, of, turn }) => {
  const p = d.p, table = Math.round(p[`${of}_table`]), pos = p[`${of}_pos`], buf = useRef(new Float32Array(160)), from = useRef({ y: 0, v: 0 });
  return <Pic label="Wave, drag up and down to move through the table" draw={(g, w, h, ink) => { for (let k = 7; k >= 0; k--) { waveAt(table, k / 7, buf.current); const up = (k / 7) * h * 0.42, x0 = (k / 7) * w * 0.16; g.globalAlpha = 0.22; g.beginPath(); buf.current.forEach((v, i) => { const x = x0 + 6 + (i / 159) * (w * 0.8 - 6), y = h * 0.74 - up - v * h * 0.15; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.strokeStyle = ink.text; g.lineWidth = 1; g.stroke(); } g.globalAlpha = 1; waveAt(table, pos, buf.current); const up = pos * h * 0.42, x0 = pos * w * 0.16; g.beginPath(); buf.current.forEach((v, i) => { const x = x0 + 6 + (i / 159) * (w * 0.8 - 6), y = h * 0.74 - up - v * h * 0.2; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.strokeStyle = ink.hue; g.lineWidth = 2.6; g.lineJoin = 'round'; g.stroke(); }}
    onDrag={(_, y, first) => { if (first) from.current = { y, v: pos }; else turn({ [`${of}_pos`]: clamp(from.current.v + (from.current.y - y) * 1.4, 0, 1) }, `${of}_pos`); }} />;
};
/** How much a filter lets through at a pitch, near enough for a picture. */
export function through(type: number, f0: number, res: number, shape: number, f: number): number {
  const x = f / f0, q = 0.6 + res * res * 14, den = Math.sqrt((1 - x * x) ** 2 + (x / q) ** 2) + 1e-6, lp = 1 / den, hp = (x * x) / den, bp = (x / q) / den;
  switch (type) { case 0: return lp; case 1: return lp * lp / Math.max(1, Math.sqrt(q)); case 2: return hp; case 3: return hp * hp / Math.max(1, Math.sqrt(q)); case 4: return bp; case 5: return bp * bp; case 6: return Math.abs(1 - x * x) / den; case 7: return 1 + bp * (2 + res * 6); case 8: return (lp * lp) / Math.max(1, q / 2.4);
    case 9: case 10: { const s = type === 9 ? 1 : -1, a = 2 * Math.PI * x, r = 0.3 + res * 0.62; return 0.8 / Math.sqrt(1 + r * r - 2 * r * s * Math.cos(a)); }
    case 11: { const v = [[800, 1150, 2900], [400, 1700, 2600], [270, 2300, 3000], [450, 800, 2830], [325, 700, 2700]], i = clamp(shape, 0, 0.999) * 4, a = v[Math.floor(i)], b = v[Math.floor(i) + 1] ?? a, t = i % 1, by = f0 / 1000; return a.reduce((m, y, k) => m + (1 - k * 0.25) / Math.sqrt(1 + (9 * (f / ((y + (b[k] - y) * t) * by) - ((y + (b[k] - y) * t) * by) / f)) ** 2), 0.03); }
    default: { let m = 0; for (let k = 0; k < 4; k++) m += Math.atan(x * 2 ** (k - 1.5)); return Math.abs(Math.cos(m)) + 0.04; } }
}
export const FilterFace: React.FC<FaceProps> = ({ d, of, turn }) => {
  const p = d.p, type = Math.round(p[`${of}_type`]) - 1, f0 = p[`${of}_freq`], res = p[`${of}_res`], mix = p[`${of}_mix`] ?? 1;
  return <Pic label="Filter, drag sideways for the cutoff and up for the resonance" draw={(g, w, h, ink) => { g.strokeStyle = ink.grid; g.lineWidth = 1; for (const f of [100, 1000, 10000]) { const x = Math.round(freqTo(f) * w) + 0.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } const y = (f: number) => { const m = type < 0 ? 1 : 1 - mix + mix * through(type, f0, res, p[`${of}_shape`] ?? 0, f); return clamp(h * 0.42 - (20 * Math.log10(m + 1e-5) / 60) * h, 2, h - 1); }; curve(g, Math.ceil(w / 2), w, (i) => y(freqAt(i)), type < 0 ? ink.quiet : ink.hue, h); if (type >= 0) { g.beginPath(); g.arc(clamp(freqTo(f0) * w, 6, w - 6), clamp(y(f0), 7, h - 7), 6, 0, 7); g.fillStyle = ink.text; g.fill(); } }}
    onDrag={(x, y) => turn({ [`${of}_freq`]: clamp(freqAt(x), 20, 20000), [`${of}_res`]: clamp(1.05 - y * 1.1, 0, 1), ...(type < 0 && { [`${of}_type`]: 2 }) }, `${of}_xy`)} />;
};
const segment = (t: number, max: number) => (t / max) ** 0.32, back = (x: number, max: number) => max * clamp(x, 0, 1) ** (1 / 0.32);
export const EnvFace: React.FC<FaceProps> = ({ d, of, turn }) => {
  const p = d.p, id = (x: string) => `${of}_${x}`, grab = useRef(''), A = segment(p[id('a')], 12) * 0.3, D = A + segment(p[id('d')], 20) * 0.32, S = p[id('s')], R0 = Math.max(D + 0.04, 0.68), R = R0 + segment(p[id('r')], 20) * 0.31, bow = (p[id('c')] ?? 0.5) * 5 + 0.01;
  const fall = (t: number) => (Math.exp(-t * bow) - Math.exp(-bow)) / (1 - Math.exp(-bow));
  return <Pic label="Envelope, drag its corners" draw={(g, w, h, ink) => { const Y = (v: number) => h - 5 - v * (h - 12); curve(g, 160, w, (x) => Y(x < A ? 1 - fall(x / Math.max(A, 1e-4)) : x < D ? S + (1 - S) * fall((x - A) / Math.max(1e-4, D - A)) : x < R0 ? S : x < R ? S * fall((x - R0) / Math.max(1e-4, R - R0)) : 0), ink.hue, h); for (const [x, v] of [[A, 1], [D, S], [R, 0]]) { g.beginPath(); g.arc(clamp(x * w, 6, w - 6), Y(v), 5.5, 0, 7); g.fillStyle = ink.text; g.fill(); } }}
    onDrag={(x, y, first) => { if (first) { const l: [string, number, number][] = [['a', A, 0.04], ['d', D, 1 - S], ['r', R, 0.95]]; grab.current = l.reduce((m, q) => (Math.hypot(q[1] - x, (q[2] - y) * 0.6) < Math.hypot(m[1] - x, (m[2] - y) * 0.6) ? q : m))[0]; return; } if (grab.current === 'a') turn({ [id('a')]: Math.max(0.001, back(x / 0.3, 12)) }, id('a')); else if (grab.current === 'd') turn({ [id('d')]: Math.max(0.002, back((x - A) / 0.32, 20)), [id('s')]: clamp(1.04 - y * 1.1, 0, 1) }, id('d')); else turn({ [id('r')]: Math.max(0.002, back((x - R0) / 0.31, 20)) }, id('r')); }} />;
};
const wander = [0.1, 0.8, -0.4, 0.5, -0.9, 0.3, 0.9, -0.2, 0.1];
export const lfoAt = (shape: number, x: number, row?: number[]) => { const t = ((x % 1) + 1) % 1; switch (shape) { case 0: return Math.sin(2 * Math.PI * t); case 1: return t < 0.25 ? t * 4 : t < 0.75 ? 2 - t * 4 : t * 4 - 4; case 2: return t * 2 - 1; case 3: return 1 - t * 2; case 4: return t < 0.5 ? 1 : -1; case 5: return wander[Math.floor(t * 8)]; case 6: { const i = Math.floor(t * 8), f = t * 8 - i, s = f * f * (3 - 2 * f); return wander[i] * (1 - s) + wander[i + 1] * s; } default: { const r = row?.length ? row : [0]; const q = t * r.length, i = Math.floor(q) % r.length; return r[i] * (1 - (q % 1)) + r[(i + 1) % r.length] * (q % 1); } } };
export const LfoFace: React.FC<FaceProps> = ({ d, of, turn, own }) => {
  const shape = Math.round(d.p[`${of}_shape`]), row = d.own?.rows?.[of], from = useRef<[number, number] | null>(null), drawn = shape === 7;
  const put = (x: number, y: number) => { const n = 32, v = clamp(1.08 - y * 2.16, -1, 1), i = Math.min(n - 1, Math.floor(x * n)); own((o) => { const r = [...(o.rows?.[of]?.length === n ? o.rows[of] : Array.from({ length: n }, (_, k) => lfoAt(drawn ? 0 : shape, k / n)))], [a, b] = from.current ?? [i, v], lo = Math.min(a, i), hi = Math.max(a, i); for (let k = lo; k <= hi; k++) r[k] = hi === lo ? v : a < i ? b + ((v - b) * (k - a)) / (i - a) : v + ((b - v) * (k - i)) / (a - i); return { ...o, rows: { ...o.rows, [of]: r } }; }, `${of}row`); from.current = [i, v]; };
  return <Pic label="Swing, draw your own on it" draw={(g, w, h, ink) => { g.fillStyle = ink.grid; g.fillRect(0, h / 2, w, 1); curve(g, Math.ceil(w / 2), w, (x) => h / 2 - lfoAt(shape, x + (d.p[`${of}_phase`] ?? 0), row) * h * 0.42, ink.hue, h / 2); }} onDrag={(x, y, first) => { if (first) { from.current = null; if (!drawn) turn({ [`${of}_shape`]: 7 }, `${of}_shape`); } put(x, y); }} onEnd={() => { from.current = null; }} />;
};
export const StepsFace: React.FC<FaceProps> = ({ d, of, own }) => {
  const n = Math.round(d.p[`${of}_count`] ?? 16), row = d.own?.rows?.[of] ?? [], put = (x: number, y: number) => { const i = Math.min(n - 1, Math.floor(x * n)), v = Math.round(clamp(1.06 - y * 1.12, 0, 1) * 24) / 24; own((o) => { const r = [...(o.rows?.[of] ?? [])]; while (r.length < n) r.push(0); r[i] = v; return { ...o, rows: { ...o.rows, [of]: r } }; }, `${of}row`); };
  return <Pic label="Step row, drag to set each step" draw={(g, w, h, ink) => { for (let i = 0; i < n; i++) { const x = (i / n) * w, W = w / n - 2, v = row[i] ?? 0; g.fillStyle = ink.text; g.globalAlpha = i % 4 ? 0.07 : 0.13; g.fillRect(x + 1, 2, W, h - 4); g.globalAlpha = 1; g.fillStyle = ink.hue; g.fillRect(x + 1, 2 + (1 - v) * (h - 6), W, v * (h - 6) + 2); } }} onDrag={(x, y) => put(x, y)} />;
};

/* ---------- Movements ---------- */
/* ---------- Drums ---------- */
export const OWNSOUND = DRUMS.length - 1;
export const padZone = (i: number, name: string, buffer: AudioBuffer): Zone => ({ id: `p${i}`, name, buffer, lo: FIRST + i, hi: FIRST + i, vl: 0, vh: 1, root: 60 });
/** What the pads of a kit can be given: a drum, a recording, a file, or a sound of the song. */
export function usePads({ d, turn, own }: Pick<FaceProps, 'd' | 'track' | 'turn' | 'own'>) {
  const s = useStudio(), [over, setOver] = useState(-1);
  const give = (i: number, x: { name: string; buffer: AudioBuffer }) => { own((o) => ({ ...o, zones: [...(o.zones ?? []).filter((z) => z.id !== `p${i}`), padZone(i, x.name, x.buffer)], names: { ...o.names, [`p${i}`]: x.name } })); turn({ [`p${i}_kind`]: OWNSOUND, [`p${i}_tone`]: 1, [`p${i}_decay`]: 1, [`p${i}_snap`]: 1 }); };
  const files = async (i: number, l: FileList) => { const got = await Promise.all([...l].slice(0, PADS - i).map((f) => s.decode(f))); got.forEach((x, k) => { if (x) give(i + k, x); }); };
  const drum = (i: number, k: number) => { turn({ [`p${i}_kind`]: k }); own((o) => { const { [`p${i}`]: _, ...rest } = o.names ?? {}; return { ...o, names: rest }; }); };
  const on = (i: number) => ({ 'data-over': over === i || undefined, onDragOver: (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setOver(i); }, onDragLeave: () => setOver(-1), onDrop: (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setOver(-1); const c = cargo.now; cargo.now = null; if (e.dataTransfer.files.length) void files(i, e.dataTransfer.files); else if (c?.type === 'sound') give(i, c.sound); else if (c?.type === 'made') void c.get().then((x: Sound) => give(i, x)); },
    ...menu(() => [{ name: 'Sound', more: () => DRUMS.slice(0, -1).map((n, k) => ({ name: n, on: Math.round(d.p[`p${i}_kind`]) === k, run: () => drum(i, k) })) }, { name: 'Use a sound of this song', off: !s.sounds.length, more: () => s.sounds.map((x) => ({ name: x.name, run: () => give(i, x) })) }], padNames(d.p, d.own)[i]) });
  return { give, files, drum, on };
}
/** What one pad has besides its knobs. */
export const PadTool: React.FC<FaceProps & { at: number; pads: ReturnType<typeof usePads> }> = ({ d, at, pads }) => {
  const s = useStudio(), file = useRef<HTMLInputElement>(null);
  return <div className="wr-pad"><Select className="ms-field" label="Drum" value={Math.round(d.p[`p${at}_kind`])} items={DRUMS.map((n, i) => [i, n] as const).filter(([i]) => i !== OWNSOUND || Math.round(d.p[`p${at}_kind`]) === OWNSOUND || d.own?.zones?.some((z) => z.id === `p${at}`))} onChange={(v) => pads.drum(at, v)} /><button type="button" className="ms-btn" onClick={() => file.current?.click()}><IconFileMusic size={16} />Use a file</button>
    {s.clip && !s.clip.notes && <button type="button" className="ms-btn" data-tip="Cuts the picked clip where it hits and lays the pieces on the pads" onClick={() => { const c = s.clip!; chopped(c.buffer, c.from, c.to, PADS).forEach((x, i) => pads.give(i, { name: `Cut ${i + 1}`, buffer: x })); }}>Chop the picked clip</button>}
    <input ref={file} type="file" accept="audio/*" multiple hidden onChange={(e) => { if (e.target.files?.length) void pads.files(at, e.target.files); e.target.value = ''; }} /></div>;
};
/** The keys that are held now. */
export function useDown() { const b = useStudio().band, [, up] = useState(0); useEffect(() => b?.hear(() => up((n) => n + 1)), [b]); return b?.down ?? new Set<number>(); }

/* ---------- Drawbars, wiring, recordings ---------- */
export const BarsFace: React.FC<FaceProps> = ({ d, turn }) => { const l = KINDS[d.kind].params.filter((q) => /^b\d$/.test(q.id)); return <Pic className="is-bars" label="Drawbars, pull them down" draw={(g, w, h, ink) => l.forEach((q, i) => { const x = (i / 9) * w, W = w / 9 - 4, v = d.p[q.id], tone = [HUE.yellow, HUE.yellow, ink.text, ink.text, ink.quiet, ink.text, ink.quiet, ink.quiet, ink.text][i]; g.fillStyle = ink.grid; g.fillRect(x + 2 + W * 0.36, 0, W * 0.28, h); g.fillStyle = tone; g.beginPath(); g.roundRect(x + 2, 0, W, 20 + v * (h - 38), [0, 0, 6, 6]); g.fill(); g.fillStyle = ink.box; g.font = '500 11px Lexend, sans-serif'; g.textAlign = 'center'; g.fillText(String(Math.round(v * 8)), x + 2 + W / 2, 12 + v * (h - 38)); })} onDrag={(x, y) => { const q = l[clamp(Math.floor(x * 9), 0, 8)]; turn({ [q.id]: Math.round(clamp(y * 1.25 - 0.12, 0, 1) * 8) / 8 }, 'bars'); }} />; };
export const OpsFace: React.FC<FaceProps> = ({ d }) => { const way = WAYS[Math.round(d.p.algo)] ?? WAYS[0], deep = (n: number): number => { const to = way.bends.filter(([a]) => a === n).map(([, z]) => z); return to.length ? 1 + Math.max(...to.map(deep)) : 0; }; return <Pic label={`Wiring: ${way.name}`} draw={(g, w, h, ink) => { const need = [1, 2, 3, 4].filter((n) => way.heard.includes(n) || way.bends.some((b) => b.includes(n))), rows = new Map<number, number[]>(); need.forEach((n) => rows.set(deep(n), [...(rows.get(deep(n)) ?? []), n])); const top = Math.max(...rows.keys()), H = Math.min(24, (h - 12) / (top + 1) - 8), spot = new Map<number, [number, number]>(); rows.forEach((l, r) => l.forEach((n, i) => spot.set(n, [((i + 1) / (l.length + 1)) * w, h - 14 - H / 2 - r * (H + 9)]))); g.lineWidth = 2; g.strokeStyle = ink.quiet; way.bends.forEach(([a, z]) => { const p = spot.get(a)!, q = spot.get(z)!; g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); }); way.heard.forEach((n) => { const p = spot.get(n)!; g.beginPath(); g.moveTo(...p); g.lineTo(p[0], h); g.stroke(); }); spot.forEach(([x, y], n) => { g.fillStyle = way.heard.includes(n) ? ink.hue : ink.text; g.beginPath(); g.roundRect(x - 17, y - H / 2, 34, H, 6); g.fill(); g.fillStyle = way.heard.includes(n) ? '#1f1f1f' : ink.box; g.font = '500 12px Lexend, sans-serif'; g.textAlign = 'center'; g.fillText(String(n), x, y + 4); }); }} />; };

const shapes = new WeakMap<AudioBuffer, Float32Array>();
const shapeOf = (b: AudioBuffer) => { let l = shapes.get(b); if (!l) { const n = 400, d = b.getChannelData(0), k = d.length / n; l = new Float32Array(n); for (let i = 0; i < n; i++) { let m = 0; for (let j = Math.floor(i * k); j < (i + 1) * k; j += Math.max(1, Math.floor(k / 200))) m = Math.max(m, Math.abs(d[j] ?? 0)); l[i] = m; } shapes.set(b, l); } return l; };
export const ZonesFace: React.FC<FaceProps> = ({ d, turn, own }) => {
  const s = useStudio(), b = s.band!, zones = d.own?.zones ?? [], [at, setAt] = useState(0), z = zones[at] ?? zones[0], file = useRef<HTMLInputElement>(null), [over, setOver] = useState(false), start = d.p.how > 0.5 ? d.p.pos : d.p.start;
  const give = (l: { name: string; buffer: AudioBuffer }[], add = false) => { if (!l.length) return; own((o) => { const n = [...(add ? o.zones ?? [] : []), ...l.map((x) => wholeZone(x.name, x.buffer))]; return { ...o, zones: n.length > 1 ? spread(n) : n, from: l[0].name }; }); }, files = async (l: Iterable<File>, add = false) => give((await Promise.all([...l].map((f) => s.decode(f)))).filter((x) => x !== null), add);
  const patch = (p: Partial<Zone>, tag?: string) => own((o) => ({ ...o, zones: o.zones?.map((x) => (x.id === z?.id ? { ...x, ...p } : x)) }), tag);
  return <div className={cx('in-zones', over && 'is-over')} onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); e.stopPropagation(); setOver(false); const c = cargo.now; cargo.now = null; if (e.dataTransfer.files.length) void files(e.dataTransfer.files); else if (c?.type === 'sound') give([c.sound]); else if (c?.type === 'made') void c.get().then((x) => give([x])); }}>
    <input ref={file} type="file" accept="audio/*,.wav,.mp3,.flac,.ogg,.m4a,.aif,.aiff" multiple hidden onChange={(e) => { if (e.target.files?.length) void files(e.target.files, e.target.dataset.add === 'yes'); e.target.value = ''; }} />
    {z ? <Pic label="The recording, drag to set where it starts" draw={(g, w, h, ink) => { const l = shapeOf(z.buffer); g.fillStyle = ink.hue; for (let x = 0; x < w; x += 3) { const v = l[Math.floor((x / w) * l.length)], H = Math.max(1.5, v * (h - 6)); g.globalAlpha = x / w < start && d.p.how < 0.5 ? 0.3 : 1; g.fillRect(x, (h - H) / 2, 2, H); } g.globalAlpha = 1; g.fillStyle = ink.text; g.fillRect(start * w, 0, 2, h); if (z.ls !== undefined && z.le !== undefined) { g.globalAlpha = 0.2; g.fillRect((z.ls / z.buffer.duration) * w, 0, ((z.le - z.ls) / z.buffer.duration) * w, h); g.globalAlpha = 1; } }} onDrag={(x) => turn({ [d.p.how > 0.5 ? 'pos' : 'start']: Math.min(0.99, x) }, 'start')} />
      : <button type="button" className="ms-tray is-slim" onClick={() => { file.current!.dataset.add = ''; file.current!.click(); }}><svg aria-hidden><rect x="1.5" y="1.5" rx="9" /></svg><IconFileMusic size={18} /><span>Drop a sound here</span></button>}
    {z && <div className="in-zone">{zones.length > 1 ? <Select label="Recording" find value={z.id} items={zones.map((x) => [x.id, `${x.name}, ${noteName(x.lo)} to ${noteName(x.hi)}`] as const)} onChange={(v) => setAt(zones.findIndex((x) => x.id === v))} /> : <b>{z.name}</b>}<Select label="Its own key" tip="The key that plays it as it was recorded" value={z.root} find items={Array.from({ length: 108 }, (_, i) => [i + 12, noteName(i + 12)] as const)} onChange={(v) => { patch({ root: v }); if (zones.length > 1) own((o) => ({ ...o, zones: spread(o.zones ?? []) })); }} /></div>}
    <div className="in-row"><button type="button" className="ms-btn" onClick={() => { file.current!.dataset.add = ''; file.current!.click(); }}><IconFileMusic size={16} />{z ? 'Change' : 'Open a file'}</button>{z && <button type="button" className="ms-btn" data-tip="Another recording for other keys" onClick={() => { file.current!.dataset.add = 'yes'; file.current!.click(); }}><IconPlus size={16} />Add one</button>}<button type="button" className="ms-btn" disabled={!s.clip || !!s.clip.notes} onClick={() => { const c = s.clip!; give([{ name: c.name, buffer: b.piece(c) }]); }}><IconWaveSquare size={16} />Use the picked clip</button>{z && <button type="button" className="ms-btn" aria-pressed={z.ls !== undefined} onClick={() => patch(z.ls === undefined ? { ls: z.buffer.duration * 0.3, le: z.buffer.duration * 0.9 } : { ls: undefined, le: undefined })}>Loop its middle</button>}</div></div>;
};
export type { Param };
