import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IconArrowsMaximize, IconBrush, IconBulb, IconChevronDown, IconEraser, IconGhost2, IconLine, IconMagnet, IconPencil, IconPlayerPlayFilled, IconPlayerStopFilled, IconPointer, IconSlice, IconVolumeOff, IconWand } from '@tabler/icons-react';
import { PickSound, PickTrack } from './PickTrack';
import { cx } from '../../ui';
import { HUE } from '../../app/ToolIcon';
import { openMenu, type Acts } from '../media/Ctx';
import { IconButton, clamp, uid } from '../media/kit';
import { Pop, type PaneProps } from '../media/panes';
import { combo, keyFor, useWay, type NoteAsk } from './hands';
import { IDEAS, SHAPINGS, STAMPS, chordName, stamped, type IdeaKind } from './ideas';
import { INSTRUMENTS } from './synth/instruments';
import { forNotes, unplayed, endOf } from './mixer';
import { sheet as fresh, tint, useFrame, useStudio, type Studio } from './studio';
import { KEYS, SCALES, barOf, beatOf, fits, inBars, keyOf, noteName, type Note } from './time';

/* The note editor: keys up the left, time along the top, how hard each note is played at the foot. */

export type Tool = 'draw' | 'paint' | 'erase' | 'select' | 'mute' | 'slice';
const TOOLS: [Tool, string, typeof IconPencil][] = [['draw', 'Draw notes', IconPencil], ['paint', 'Paint a row of notes', IconBrush], ['erase', 'Erase', IconEraser], ['select', 'Select', IconPointer], ['mute', 'Mute notes', IconVolumeOff], ['slice', 'Slice', IconSlice]];
/** What notes stick to, in beats. */
export const GRIDS: [number, string][] = [[0, 'Off'], [4, 'Bar'], [2, '1/2'], [1, '1/4'], [0.5, '1/8'], [1 / 3, '1/8 triplet'], [0.25, '1/16'], [1 / 6, '1/16 triplet'], [0.125, '1/32'], [1 / 12, '1/32 triplet'], [0.0625, '1/64']];
export const gridName = (g: number) => GRIDS.find(([v]) => Math.abs(v - g) < 1e-3)?.[1] ?? 'Off';
const RULER = 24, LEAST = { px: 6, row: 5 }, MOST = { px: 480, row: 40 };
/** Notes that were copied, from the first one on. They can go into any other pattern. */
let board: Note[] = [];
const black = (p: number) => [1, 3, 6, 8, 10].includes(((p % 12) + 12) % 12);

export const useSheet = (s: Studio) => s.band?.sheet;
const unit = (p: Studio['project']) => 4 / (p.set?.unit ?? 4);

export const NotesHead: React.FC<PaneProps> = ({ opt, set, w }) => {
  const s = useStudio(), way = useWay(), sh = useSheet(s), b = s.band!, tool = (opt.tool as Tool) ?? 'draw', grid = (opt.grid as number) ?? 0.25, tip = (a: NoteAsk) => keyFor(way.notes, a), stamp = (opt.stamp as number) ?? 0, cue = sh?.scene ? b.player.stage.get(sh.track)?.scene === sh.scene : false;
  const p = s.project, key = p.set?.key ?? 0, scale = p.set?.scale ?? 0, lit = opt.scale !== false, send = (a: NoteAsk) => window.dispatchEvent(new CustomEvent('jx-notes', { detail: a }));
  if (!sh) return null;
  return <>
    <IconButton tip={cue && s.playing ? 'Stop this pattern' : 'Play only this'} onClick={() => { if (cue && s.playing) { b.player.song(); b.player.stop(); } else if (sh.scene) b.player.launch([{ track: sh.track, scene: sh.scene }], true); else if (sh.clip) { b.player.song(); s.player.seek(sh.clip.start); void b.player.play(sh.clip.start); } }}>{cue && s.playing ? <IconPlayerStopFilled size={16} /> : <IconPlayerPlayFilled size={16} />}</IconButton>
    <span className="nt-tools" role="radiogroup" aria-label="Tool">{TOOLS.map(([id, name, Icon]) => <IconButton key={id} tip={name} keys={tip(id)} on={tool === id} onClick={() => set({ tool: id })}><Icon size={17} /></IconButton>)}</span>
    <Pop tip="Notes stick to" button={<><IconMagnet size={16} />{gridName(grid)}</>}>{(shut) => GRIDS.map(([v, n]) => <button key={n} type="button" aria-pressed={v === grid} onClick={() => { shut(); set({ grid: v }); }}>{n}</button>)}</Pop>
    <Pop tip="One click puts down" button={<>{STAMPS[stamp][0]}</>}>{(shut) => STAMPS.map(([n], i) => <button key={n} type="button" aria-pressed={i === stamp} onClick={() => { shut(); set({ stamp: i }); }}>{n}</button>)}</Pop>
    <Pop tip="Key and scale" wide button={<>{KEYS[key]} {SCALES[scale][0].toLowerCase()}</>}>{() => <div className="nt-scale"><div className="nt-keys12">{KEYS.map((k, i) => <button key={k} type="button" aria-pressed={i === key} onClick={() => b.tune({ key: i })}>{k}</button>)}</div><div className="nt-list">{SCALES.map(([n], i) => <button key={n} type="button" aria-pressed={i === scale} onClick={() => b.tune({ scale: i })}>{n}</button>)}</div><button type="button" aria-pressed={lit} onClick={() => set({ scale: !lit })}>Show the scale</button><button type="button" aria-pressed={opt.only === 'scale'} onClick={() => set({ only: opt.only === 'scale' ? '' : 'scale' })}>Only keys of the scale</button></div>}</Pop>
    <Pop tip="Change the notes" wide button={<><IconWand size={16} />{w > 760 && 'Shape'}</>}>{(shut) => <div className="pn-kinds nt-shape">{Object.entries(SHAPINGS).map(([g, l]) => <div key={g}><h4>{g}</h4>{l.map(([n]) => <button key={n} type="button" onClick={() => { shut(); send(`do.${n}`); }}>{n}<kbd>{keyFor(way.notes, `do.${n}`)}</kbd></button>)}</div>)}</div>}</Pop>
    <Pop tip="Give me an idea" wide button={<><IconBulb size={16} />{w > 700 && 'Ideas'}</>}>{(shut) => <IdeaMenu drums={!!drumKeys(s, sh.track)} onPick={(name) => { shut(); send(`do.idea:${name}`); }} />}</Pop>
    <span className="is-end"><IconButton tip="Notes of the other tracks" keys={tip('ghosts')} on={opt.ghosts !== false} onClick={() => set({ ghosts: opt.ghosts === false })}><IconGhost2 size={17} /></IconButton><IconButton tip="Fit the notes" keys={tip('fit')} onClick={() => send('fit')}><IconArrowsMaximize size={17} /></IconButton></span>
  </>;
};
const IdeaMenu: React.FC<{ drums: boolean; onPick: (name: string) => void }> = ({ drums, onPick }) => {
  const kinds: IdeaKind[] = drums ? ['Drums'] : ['Chords', 'Melody', 'Bass', 'Runs'], [kind, setKind] = useState<IdeaKind>(kinds[0]);
  return <div className="nt-ideas">{kinds.length > 1 && <div className="ms-pick" role="radiogroup" aria-label="Kind">{kinds.map((k) => <button key={k} type="button" role="radio" aria-checked={k === kind} onClick={() => setKind(k)}>{k}</button>)}</div>}<div className="nt-list">{IDEAS.filter((i) => i.kind === kind).map((i) => <button key={i.name} type="button" onClick={() => onPick(i.name)}>{i.name}<kbd>{i.tags.split(' ')[0]}</kbd></button>)}</div></div>;
};

/** The names of the keys, on an instrument whose keys are drums. */
export function drumKeys(s: Studio, track: string): Record<number, string> | null { const d = s.project.tracks.find((k) => k.id === track)?.inst?.find((x) => INSTRUMENTS[x.kind]?.keys); return d ? INSTRUMENTS[d.kind].keys!(d.p, d.own) : null; }

type Act = { mode: 'move' | 'end' | 'start' | 'box' | 'pan' | 'hit' | 'erase' | 'paint' | 'mute' | 'slice' | 'key' | 'span' | 'seek' | 'zoom' | 'low'; x: number; y: number; t: number; p: number; was: Note[]; sel: Set<string>; id?: string; left: number; top: number; moved: boolean; last?: string; x2?: number; y2?: number; add?: boolean; /** The finger that does it. */ by: number };

export const NotesBody: React.FC<PaneProps> = ({ opt, set, w, h }) => {
  const s = useStudio(), way = useWay(), b = s.band, sh = useSheet(s), hands = way.hands;
  if (!b) return <p className="au-none">Open the Audio studio to write notes.</p>;
  if (!sh) return <NoSheet s={s} />;
  const k = s.project.tracks.find((x) => x.id === sh.track); return <><Roll key={sh.track} s={s} sh={sh} hands={hands} opt={opt} set={set} w={w} h={h} />{unplayed(k) && <div className="nt-mute" role="status"><span>No sound on this track yet</span><PickSound k={k} /></div>}</>;
};
/** Nothing to write on yet: one press puts it there. */
const NoSheet: React.FC<{ s: Studio }> = ({ s }) => {
  const k = s.track, b = s.band!; if (!forNotes(k) && s.project.tracks.some(forNotes)) return <PickTrack only="notes" say="Tap a track to see its notes." />;
  return <div className="au-none nt-none"><p>{forNotes(k) ? `No notes on ${k.name} yet.` : 'Notes go on a track of their own.'}</p>
    <button type="button" className="ms-btn is-main" onClick={() => { const id = forNotes(k) ? k.id : b.newTrack(); b.write(id, 'Notes', [], barOf(s.project), 0); }}>{forNotes(k) ? 'Write some' : 'Start a track'}</button></div>;
};

const Roll: React.FC<{ s: Studio; sh: NonNullable<ReturnType<typeof useSheet>>; hands: ReturnType<typeof useWay>['hands'] } & Pick<PaneProps, 'opt' | 'set' | 'w' | 'h'>> = ({ s, sh, hands, opt, set, w, h }) => {
  const b = s.band!, way = useWay(), ref = useRef<HTMLCanvasElement>(null), act = useRef<Act | null>(null), draft = useRef<Note[] | null>(null), [sel, setSel] = useState<Set<string>>(() => new Set()), dirty = useRef(true), last = useRef({ d: 0.5, v: 0.8 }), spots = useRef(new Map<number, { x: number; y: number }>()), two = useRef<{ gapX: number; gapY: number; px: number; row: number; t: number; y: number } | null>(null), tap = useRef({ at: 0, id: '' });
  const tool = (opt.tool as Tool) ?? 'draw', grid = (opt.grid as number) ?? 0.25, stamp = (opt.stamp as number) ?? 0, ghosts = opt.ghosts !== false, lit = opt.scale !== false, only = (opt.only as string) ?? '', p = s.project, key = keyOf(p), bar = barOf(p), beat = beatOf(p), step = grid || 0.25, side = s.compact ? 46 : 62;
  const drums = drumKeys(s, sh.track), hue = p.tracks.find((k) => k.id === sh.track)?.hue ?? HUE.green;
  const rows = useMemo(() => { const all = Array.from({ length: 128 }, (_, i) => 127 - i); if (only === 'scale') return all.filter((q) => fits(key, q)); if (only === 'used') { const u = new Set(sh.notes.map((n) => n.p)); if (u.size) return all.filter((q) => u.has(q)); } if (drums && only !== 'all') { const l = all.filter((q) => drums[q] || sh.notes.some((n) => n.p === q)); if (l.length) return l; } return all; }, [only, key.root, key.steps.length, drums ? Object.keys(drums).join() : '', drums || only === 'used' ? sh.notes : null]); // eslint-disable-line react-hooks/exhaustive-deps
  const at = useMemo(() => { const m = new Array<number>(128).fill(-1); rows.forEach((q, i) => { m[q] = i; }); return m; }, [rows]);
  const low = clamp((opt.low as number) ?? Math.min(s.compact ? 54 : 78, h * 0.24), 0, Math.max(0, h - 120)), high = Math.max(20, h - RULER - low);
  const view = useRef({ px: (opt.px as number) ?? 0, row: (opt.row as number) ?? 0, x: 0, y: -1 }), v = view.current;
  const wide = Math.max(1, w - side), most = Math.max(LEAST.row, Math.min(MOST.row, high / 4));
  const ready = w > side + 20 && h > 60; if (!v.px && ready) v.px = clamp(wide / Math.max(sh.span, bar), LEAST.px, MOST.px); if (!v.row && ready) v.row = drums ? clamp(high / Math.min(16, rows.length), 10, 26) : s.compact ? 18 : 16;
  const bounds = () => { v.px = clamp(v.px, LEAST.px, MOST.px); v.row = clamp(v.row, Math.max(LEAST.row, high / rows.length), Math.max(most, high / rows.length)); v.x = clamp(v.x, 0, Math.max(0, Math.max(sh.span * 1.5, sh.span + bar * 2) - wide / v.px)); v.y = clamp(v.y, 0, Math.max(0, rows.length - high / v.row)); };
  if (v.y < 0 && ready) { const l = sh.notes.map((n) => at[n.p]).filter((i) => i >= 0), mid = l.length ? (Math.min(...l) + Math.max(...l)) / 2 : drums ? rows.length / 2 : at[60]; v.y = mid + 0.5 - high / v.row / 2; } if (ready) bounds();
  const notes = draft.current ?? sh.notes; dirty.current = true;
  const others = useMemo(() => { if (!ghosts || drums) return []; const l: Note[] = []; for (const k of p.tracks) { if (k.id === sh.track || !k.inst || drumKeys(s, k.id)) continue; if (sh.scene && k.cells?.[sh.scene]?.notes) l.push(...k.cells[sh.scene].notes!); else if (sh.clip) for (const c of k.clips) if (c.notes && endOf(c) > sh.clip.start && c.start < endOf(sh.clip)) { const by = (c.start - c.from - sh.clip.start + sh.clip.from) / beat; for (let r = 0; r * (c.span ?? 4) * beat < c.to; r++) for (const n of c.notes) l.push({ ...n, t: n.t + by + r * (c.span ?? 0) }); } } return l.filter((n) => n.t >= 0 && n.t < sh.span); }, [ghosts, p.tracks, sh.track, sh.scene, sh.clip, sh.span, beat]); // eslint-disable-line react-hooks/exhaustive-deps
  const X = (t: number) => side + (t - v.x) * v.px, Y = (q: number) => RULER + (at[q] - v.y) * v.row, T = (x: number) => (x - side) / v.px + v.x, P = (y: number) => rows[clamp(Math.floor((y - RULER) / v.row + v.y), 0, rows.length - 1)];
  const near = (t: number, free: boolean) => (grid && !free ? Math.round(t / grid) * grid : t), floor = (t: number, free: boolean) => (grid && !free ? Math.floor(t / grid + 1e-6) * grid : t);
  const commit = (fn: (l: Note[]) => Note[], tag?: string, span?: number) => b.setNotes({ track: sh.track, clip: sh.clip, scene: sh.scene }, fn, tag && `${sh.key}${tag}`, span);
  const chosen = () => { const l = notes.filter((n) => sel.has(n.id)); return l.length ? l : notes; }, hear = (q: number, vel = last.current.v) => b.ping(q, vel, sh.track);
  const find = (x: number, y: number, touch = false) => { if (y < RULER || y > RULER + high || x < side) return null; for (let i = notes.length - 1; i >= 0; i--) { const n = notes[i], a = X(n.t), z = Math.max(a + 5, X(n.t + n.d)), t = Y(n.p); if (at[n.p] < 0) continue; const pad = touch ? 5 : 0; if (x >= a - pad && x <= z + pad && y >= t - pad && y <= t + v.row + pad) return { n, end: z - x < Math.min(touch ? 16 : 9, (z - a) / 3) || x > z, start: x - a < Math.min(6, (z - a) / 4) && !touch }; } return null; };

  /** Where the song is within these notes, or nothing. */
  const where = (): number | null => {
    const cue = sh.scene ? b.player.stage.get(sh.track) : undefined, t = s.player.clock.t; if (cue) return cue.scene === sh.scene && s.playing && t >= cue.start ? ((t - cue.start) / beat) % sh.span : null; if (b.player.stage.has(sh.track)) return null;
    const c = sh.clip ?? p.tracks.find((k) => k.id === sh.track)?.clips.find((x) => x.cell === sh.scene && t >= x.start && t < endOf(x)); return c && t >= c.start && t < endOf(c) ? ((t - c.start + c.from) / beat) % sh.span : null;
  };
  const was = useRef<number | null>(null), down = useRef(0); useEffect(() => b.hear(() => { down.current++; dirty.current = true; }), [b]);
  useFrame(() => {
    const now = where(); if (now !== was.current) { was.current = now; dirty.current = true; } if (!dirty.current || !v.px || !v.row) return; const c = ref.current, o = fresh(c); if (!o || !c) return; dirty.current = false; const { g, w: W, h: H } = o, text = tint(c, '--text'), quiet = tint(c, '--quiet'), line = tint(c, '--grid'), box = tint(c, '--box'), ground = tint(c, '--ground'), foot = RULER + high, ns = draft.current ?? sh.notes, d = b.down;
    g.font = '400 10.5px Lexend, sans-serif'; g.textBaseline = 'middle'; g.fillStyle = ground; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(side, RULER, W - side, high); g.clip();
    for (let i = Math.floor(v.y); i < Math.min(rows.length, v.y + high / v.row + 1); i++) { const q = rows[i], y = RULER + (i - v.y) * v.row, dark = drums ? i % 2 === 1 : black(q), off = lit && !drums && !fits(key, q); if (dark || off) { g.globalAlpha = off ? 0.085 : 0.04; g.fillStyle = text; g.fillRect(side, y, W - side, v.row); } if (lit && !drums && ((q - key.root) % 12 + 12) % 12 === 0) { g.globalAlpha = 0.13; g.fillStyle = hue; g.fillRect(side, y, W - side, v.row); } g.globalAlpha = 1; if (v.row > 9 || q % 12 === 0) { g.fillStyle = line; g.globalAlpha = q % 12 === 0 ? 1 : 0.4; g.fillRect(side, Math.round(y + v.row) - 0.5, W - side, 0.5); g.globalAlpha = 1; } }
    g.restore();
    // Lines of time, only as many as can be told apart.
    const un = unit(p); let every = grid && grid < un ? grid : un; while (every * v.px < 7) every = every < un - 1e-6 ? un : every < bar - 1e-6 ? bar : every * 2;
    for (let i = Math.max(0, Math.floor(v.x / every)); i * every < v.x + wide / v.px + 1; i++) { const t = i * every, x = Math.round(X(t)) + 0.5; if (x < side) continue; const big = Math.abs(t / bar - Math.round(t / bar)) < 1e-4, mid = Math.abs(t / un - Math.round(t / un)) < 1e-4; g.strokeStyle = big ? quiet : line; g.globalAlpha = big ? 0.75 : mid ? 1 : 0.55; g.beginPath(); g.moveTo(x, big ? 4 : RULER); g.lineTo(x, H); g.stroke(); g.globalAlpha = 1; if (big && bar * v.px > 24) { g.fillStyle = quiet; g.textAlign = 'left'; g.fillText(String(Math.round(t / bar) + 1), x + 5, 12); } }
    if (X(sh.span) < W) { g.fillStyle = box; g.globalAlpha = 0.72; g.fillRect(Math.max(side, X(sh.span)), RULER, W, H); g.globalAlpha = 1; }
    g.save(); g.beginPath(); g.rect(side, RULER, W - side, high); g.clip();
    for (const n of others) if (at[n.p] >= 0) { g.fillStyle = text; g.globalAlpha = 0.16; g.fillRect(X(n.t), Y(n.p) + 2, Math.max(3, n.d * v.px - 1), v.row - 4); } g.globalAlpha = 1;
    for (const n of ns) {
      if (at[n.p] < 0) continue; const x = X(n.t), y = Y(n.p) + 0.5, W2 = Math.max(4, n.d * v.px - 1), H2 = v.row - 1.5, on = sel.has(n.id), r = Math.min(4, H2 / 2, W2 / 2); if (x > W || x + W2 < side || y > foot || y + H2 < RULER) continue; const sounds = now !== null && now >= n.t && now < n.t + n.d && !n.off;
      g.globalAlpha = n.off ? 0.3 : 0.5 + n.v * 0.5; g.fillStyle = hue; g.beginPath(); g.roundRect(x, y, W2, H2, r); if (n.slide) { g.globalAlpha *= 0.55; g.fill(); g.globalAlpha = 1; g.fillStyle = text; g.beginPath(); g.moveTo(x + 3, y + H2 - 3); g.lineTo(x + Math.min(W2 - 2, H2), y + 3); g.lineTo(x + Math.min(W2 - 2, H2), y + H2 - 3); g.fill(); } else g.fill(); g.globalAlpha = 1;
      if (on || sounds) { g.lineWidth = 2; g.strokeStyle = text; g.beginPath(); g.roundRect(x + 1, y + 1, Math.max(2, W2 - 2), Math.max(2, H2 - 2), r); g.stroke(); g.lineWidth = 1; }
      if (H2 > 11 && W2 > 30 && !drums) { g.fillStyle = '#1f1f1f'; g.textAlign = 'left'; g.fillText(noteName(n.p), x + 5 + (n.slide ? H2 : 0), y + H2 / 2 + 0.5); }
    }
    const a = act.current; if (a?.mode === 'box' && a.moved) { g.fillStyle = text; g.globalAlpha = 0.12; g.fillRect(Math.min(a.x, a.x2!), Math.min(a.y, a.y2!), Math.abs(a.x2! - a.x), Math.abs(a.y2! - a.y)); g.globalAlpha = 1; g.strokeStyle = text; g.strokeRect(Math.min(a.x, a.x2!) + 0.5, Math.min(a.y, a.y2!) + 0.5, Math.abs(a.x2! - a.x), Math.abs(a.y2! - a.y)); } if (a?.mode === 'slice' && a.moved) { g.strokeStyle = HUE.red; g.lineWidth = 2; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(a.x2!, a.y2!); g.stroke(); g.lineWidth = 1; }
    g.restore();
    // How hard.
    if (low > 20) { g.fillStyle = line; g.fillRect(0, foot, W, 1); g.save(); g.beginPath(); g.rect(side, foot, W - side, low); g.clip(); for (const n of ns) { const x = X(n.t), y = foot + 5 + (1 - n.v) * (low - 9); if (x < side - 8 || x > W) continue; const on = sel.has(n.id); g.fillStyle = on ? text : hue; g.globalAlpha = n.off ? 0.3 : 1; g.fillRect(x, y, 3, foot + low - y); g.beginPath(); g.arc(x + 1.5, y, on ? 5 : 4, 0, 7); g.fill(); } g.restore(); g.globalAlpha = 1; g.fillStyle = quiet; g.textAlign = 'left'; g.fillText('Touch', 7, foot + 13); }
    // The keys.
    g.save(); g.beginPath(); g.rect(0, RULER, side, high); g.clip(); for (let i = Math.floor(v.y); i < Math.min(rows.length, v.y + high / v.row + 1); i++) { const q = rows[i], y = RULER + (i - v.y) * v.row, on = d.has(q) || (now !== null && ns.some((n) => n.p === q && !n.off && now >= n.t && now < n.t + n.d)); g.fillStyle = on ? hue : drums ? box : black(q) ? '#1f1f1f' : '#f4f4f4'; g.fillRect(0, y, side - 1, v.row - (v.row > 8 ? 1 : 0)); const name = drums?.[q] ?? (q % 12 === 0 || (v.row >= 13 && (!black(q) || !s.compact)) || on ? noteName(q) : ''); if (name && v.row > 7) { g.fillStyle = on ? '#1f1f1f' : drums ? text : black(q) ? '#d8d8d8' : '#1f1f1f'; g.textAlign = drums ? 'left' : 'right'; g.fillText(name, drums ? 5 : side - 6, y + v.row / 2, side - 9); } } g.restore();
    // What the notes make together.
    if (!drums && v.px > 9) { const at0 = new Map<number, number[]>(); for (const n of ns) if (!n.off) { const t = Math.round(n.t * 8) / 8; at0.set(t, [...(at0.get(t) ?? []), n.p]); } let free = side; g.fillStyle = text; g.textAlign = 'left'; g.font = '500 11px Lexend, sans-serif'; for (const [t, l] of [...at0].sort((x, y) => x[0] - y[0])) { if (l.length < 3) continue; const x = X(t) + (Math.abs(t / bar - Math.round(t / bar)) < 1e-4 ? 20 : 3), n = chordName(l); if (x < free || !n || x > W) continue; g.fillText(n, x, 12); free = x + g.measureText(n).width + 8; } }
    const e = X(sh.span); if (e > side && e < W + 6) { g.fillStyle = hue; g.fillRect(e - 2, 0, 3, RULER); g.beginPath(); g.moveTo(e + 1, 2); g.lineTo(e - 9, 2); g.lineTo(e + 1, 14); g.fill(); }
    if (now !== null) { const x = X(now); if (x >= side) { g.fillStyle = text; g.fillRect(x - 0.75, 0, 1.5, H); } }
  });

  const zoomAt = (x: number, y: number, bx: number, by: number) => { const t = T(x), q = (y - RULER) / v.row + v.y; v.px = clamp(v.px * bx, LEAST.px, MOST.px); v.row = clamp(v.row * by, LEAST.row, MOST.row); v.x = t - (x - side) / v.px; v.y = q - (y - RULER) / v.row; bounds(); dirty.current = true; keepView(); };
  const kept = useRef(0), keepView = () => { clearTimeout(kept.current); kept.current = window.setTimeout(() => set({ px: v.px, row: v.row }), 400); }; useEffect(() => () => clearTimeout(kept.current), []);
  const fit = () => { const l = chosen(); v.px = wide / sh.span; v.x = 0; if (l.length) { const i = l.map((n) => at[n.p]).filter((x) => x >= 0), a = Math.min(...i) - 2, z = Math.max(...i) + 3; v.row = clamp(high / (z - a), LEAST.row, 24); v.y = (a + z) / 2 - high / v.row / 2; } bounds(); dirty.current = true; keepView(); };
  const wheel = useRef((_: WheelEvent) => undefined as void); wheel.current = (e) => { e.preventDefault(); e.stopPropagation(); const r = ref.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, k = e.deltaMode ? 24 : 1, foot = RULER + high; if (e.ctrlKey || e.metaKey) zoomAt(x, y, Math.exp((-e.deltaY * k) / 400), 1); else if (e.altKey) zoomAt(x, y, 1, Math.exp((-e.deltaY * k) / 400)); else if (e.shiftKey || (y > foot && !e.deltaX)) { v.x += ((e.deltaY || e.deltaX) * k) / v.px; bounds(); } else { v.y += (e.deltaY * k) / v.row / 2; v.x += (e.deltaX * k) / v.px; bounds(); } dirty.current = true; };
  useEffect(() => { const c = ref.current!, f = (e: WheelEvent) => wheel.current(e); c.addEventListener('wheel', f, { passive: false }); return () => c.removeEventListener('wheel', f); }, []);

  const drop = (ids: Set<string>) => { commit((l) => l.filter((n) => !ids.has(n.id))); setSel((x) => new Set([...x].filter((i) => !ids.has(i)))); };
  const putDown = (t: number, q: number, d = last.current.d): Note[] => (drums ? [q] : stamped(key, q, stamp)).filter((x) => x >= 0 && x < 128).map((x) => ({ id: uid(), p: x, t, d, v: last.current.v }));
  const menuAt = (e: React.MouseEvent, n: Note | null, t: number, q: number) => {
    const ids = n ? (sel.has(n.id) ? sel : new Set([n.id])) : sel, all = notes.filter((x) => ids.has(x.id)); if (n && !sel.has(n.id)) setSel(ids); const hint = (a: NoteAsk) => keyFor(way.notes, a), one = (name: string, a: NoteAsk, off = false): Acts[number] => ({ name, keys: hint(a), off, run: () => ask.current(a) });
    const l: Acts = n ? [one('Delete', 'remove'), one('Mute', 'off'), { name: 'Slide', keys: hint('slide'), on: all.every((x) => x.slide), run: () => ask.current('slide') }, null, one('Copy', 'copy'), one('Cut', 'cut'), one('Again right after', 'twice'), null] : [{ name: 'Add a note here', run: () => { const x = putDown(floor(t, false), q); commit((o) => [...o, ...x]); setSel(new Set(x.map((y) => y.id))); } }, { name: 'Paste here', keys: hint('paste'), off: !board.length, run: () => paste(floor(t, false)) }, one('Select all', 'all'), null];
    openMenu(e, [...l, ...Object.entries(SHAPINGS).map(([g, x]) => ({ name: g, more: () => x.map(([name]) => one(name, `do.${name}`)) })), null, { name: 'Show', more: () => [{ name: 'Every key', on: !only || only === 'all', run: () => set({ only: 'all' }) }, { name: 'Keys of the scale', on: only === 'scale', run: () => set({ only: 'scale' }) }, { name: 'Keys in use', on: only === 'used', run: () => set({ only: 'used' }) }] }], n ? `${all.length > 1 ? `${all.length} notes` : drums?.[n.p] ?? noteName(n.p)}` : 'Notes');
  };
  const paste = (t: number) => { if (!board.length) return; const l = board.map((n) => ({ ...n, id: uid(), t: n.t + t })); commit((o) => [...o, ...l]); setSel(new Set(l.map((n) => n.id))); };

  const start = (e: React.PointerEvent) => {
    const c = e.currentTarget as HTMLCanvasElement, r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, touch = e.pointerType === 'touch'; c.focus({ preventScroll: true }); c.setPointerCapture(e.pointerId); spots.current.set(e.pointerId, { x, y });
    const busy = act.current; if (spots.current.size === 2 && busy?.moved && busy.mode !== 'pan' && busy.mode !== 'key') return; /* A palm on the glass does not take a note out of the hand. */ if (busy?.mode === 'key') b.release(Number(busy.last));
    if (spots.current.size === 2) { const [a, z] = [...spots.current.values()], mx = (a.x + z.x) / 2, my = (a.y + z.y) / 2; two.current = { gapX: Math.max(30, Math.abs(a.x - z.x)), gapY: Math.max(30, Math.abs(a.y - z.y)), px: v.px, row: v.row, t: T(mx), y: (my - RULER) / v.row + v.y }; if (act.current && !act.current.moved) draft.current = null; act.current = null; dirty.current = true; return; }
    if (spots.current.size > 2) return; const foot = RULER + high, t = T(x), q = P(y), base: Act = { mode: 'move', x, y, t, p: q, was: notes, sel, left: v.x, top: v.y, moved: false, by: e.pointerId }, go = (m: Act['mode'], more: Partial<Act> = {}) => { act.current = { ...base, ...more, mode: m }; };
    if (e.button === 1) { e.preventDefault(); go('pan'); return; }
    if (x < side && y >= RULER && y < foot) { if (!e.button) { b.strike(q, clamp(0.35 + (x / side) * 0.6, 0.2, 1), sh.track); go('key', { last: String(q) }); } return; }
    if (y < RULER) { if (e.button) return; if (Math.abs(x - X(sh.span) + 4) < 12) go('span'); else { go('seek'); seek(t); } return; }
    if (y >= foot) { if (!e.button) { if (y < foot + 5 && !touch) go('low'); else { go('hit'); hit(x, y, base); } } return; }
    const f = find(x, y, touch), ctrl = e.ctrlKey || e.metaKey;
    if (e.button === 2) { if (hands.right === 'erase') { go('erase'); if (f) rub(f.n.id); } return; }
    if (tool === 'erase') { go('erase'); if (f) rub(f.n.id); return; } if (tool === 'mute') { go('mute'); if (f) hush(f.n); return; } if (tool === 'slice') { go('slice', { x2: x, y2: y }); return; }
    if (f && !(ctrl && hands.add !== 'mod')) {
      const two2 = performance.now() - tap.current.at < 350 && tap.current.id === f.n.id; tap.current = { at: performance.now(), id: f.n.id }; if (two2 && (hands.twice || touch)) { drop(new Set([f.n.id])); tap.current.id = ''; act.current = null; return; }
      let on = sel; if (e.shiftKey && hands.add !== 'click') { on = new Set(sel); if (on.has(f.n.id)) on.delete(f.n.id); else on.add(f.n.id); } else if (!sel.has(f.n.id)) on = new Set([f.n.id]); setSel(on); last.current = { d: f.n.d, v: f.n.v }; hear(f.n.p, f.n.v);
      if (e.shiftKey && hands.add === 'click') { const l = notes.filter((n) => on.has(n.id)), twin = l.map((n) => ({ ...n, id: uid() })), next = [...notes, ...twin]; draft.current = next; const ids = new Set(twin.map((n) => n.id)); setSel(ids); go('move', { was: next, sel: ids, id: twin[l.findIndex((n) => n.id === f.n.id)].id }); return; }
      go(f.end ? 'end' : f.start && hands.add !== 'click' ? 'start' : 'move', { sel: on, id: f.n.id }); return;
    }
    const twice = performance.now() - tap.current.at < 350 && !tap.current.id; tap.current = { at: performance.now(), id: '' };
    const box = tool === 'select' || (ctrl && hands.add === 'click'), puts = !box && (hands.add === 'click' || (hands.add === 'mod' && ctrl) || (hands.add === 'double' && twice) || tool === 'paint' || touch);
    if (touch && tool !== 'paint' && !box) { go('pan', { add: true }); return; }
    if (!puts || box) { if (hands.add === 'double' && tool === 'select' && twice) { /* Two clicks add with every tool there. */ } else { if (!e.shiftKey) setSel(new Set()); go('box', { x2: x, y2: y, sel: e.shiftKey ? sel : new Set() }); return; } }
    const n = putDown(floor(t, e.altKey), q), ids = new Set(n.map((k) => k.id)); draft.current = [...notes, ...n]; setSel(ids); hear(q); if (n.length > 1) n.slice(1).forEach((k) => b.ping(k.p, k.v, sh.track));
    go(tool === 'paint' ? 'paint' : hands.add === 'click' && !e.shiftKey ? 'move' : 'end', { was: draft.current, sel: ids, id: n[0]?.id, moved: true, last: `${n[0]?.t}/${q}` }); dirty.current = true;
  };
  const seek = (t: number) => { if (sh.clip) s.player.seek(Math.max(0, sh.clip.start - sh.clip.from + Math.min(t, sh.span) * beat)); };
  const rub = (id: string) => { const next = (draft.current ?? notes).filter((n) => n.id !== id); draft.current = next; dirty.current = true; }, hush = (n: Note) => { if (act.current) act.current.last = n.id; draft.current = (draft.current ?? notes).map((x) => (x.id === n.id ? { ...x, off: x.off ? undefined : true } : x)); dirty.current = true; };
  const hit = (x: number, y: number, a: Act) => { const foot = RULER + high, lv = clamp(1 - (y - foot - 5) / (low - 9), 0.02, 1), l = draft.current ?? notes, from = a.x2 ?? x, near2 = l.filter((n) => { const nx = X(n.t) + 1.5; return nx >= Math.min(from, x) - 7 && nx <= Math.max(from, x) + 7; }), some = near2.some((n) => sel.has(n.id)), ids = new Set((some ? near2.filter((n) => sel.has(n.id)) : near2).map((n) => n.id)); a.x2 = x; if (!ids.size) return; draft.current = l.map((n) => (ids.has(n.id) ? { ...n, v: lv } : n)); last.current.v = lv; dirty.current = true; };
  const cut = (a: Act, x: number, y: number) => { const l: Note[] = []; for (const n of a.was) { const y0 = Y(n.p), y1 = y0 + v.row, lo = Math.min(a.y, y), hi = Math.max(a.y, y); if (hi < y0 || lo > y1) { l.push(n); continue; } const mid = clamp(y0 + v.row / 2, lo, hi), cx = Math.abs(y - a.y) < 2 ? x : a.x + ((x - a.x) * (mid - a.y)) / (y - a.y), t = near(T(cx), false); if (t > n.t + 0.01 && t < n.t + n.d - 0.01) l.push({ ...n, d: t - n.t }, { ...n, id: uid(), t, d: n.t + n.d - t }); else l.push(n); } draft.current = l; };
  const move = (e: React.PointerEvent) => {
    const c = e.currentTarget as HTMLCanvasElement, r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (!c.hasPointerCapture(e.pointerId)) { const f = y >= RULER && y < RULER + high && x >= side ? find(x, y) : null; c.style.cursor = x < side && y >= RULER ? 'pointer' : y < RULER ? (Math.abs(x - X(sh.span) + 4) < 12 ? 'ew-resize' : 'pointer') : y >= RULER + high ? (y < RULER + high + 5 ? 'ns-resize' : 'default') : tool === 'erase' ? 'cell' : f ? (f.end || (f.start && hands.add !== 'click') ? 'ew-resize' : 'grab') : tool === 'select' || hands.add !== 'click' ? 'default' : 'crosshair'; return; }
    spots.current.set(e.pointerId, { x, y }); const z = two.current; if (z && spots.current.size === 2) { const [a, k] = [...spots.current.values()], mx = (a.x + k.x) / 2, my = (a.y + k.y) / 2; v.px = clamp((z.px * Math.max(30, Math.abs(a.x - k.x))) / z.gapX, LEAST.px, MOST.px); v.row = clamp((z.row * Math.max(30, Math.abs(a.y - k.y))) / z.gapY, LEAST.row, MOST.row); v.x = z.t - (mx - side) / v.px; v.y = z.y - (my - RULER) / v.row; bounds(); dirty.current = true; keepView(); return; }
    const a = act.current; if (!a || a.by !== e.pointerId) return; if (!a.moved && Math.hypot(x - a.x, y - a.y) < (e.pointerType === 'touch' ? 9 : 3)) return; a.moved = true; const free = e.altKey; dirty.current = true;
    if (a.mode === 'pan') { v.x = a.left - (x - a.x) / v.px; v.y = a.top - (y - a.y) / v.row; bounds(); return; }
    if (a.mode === 'key') { const q = P(y); if (String(q) !== a.last) { b.release(Number(a.last)); b.strike(q, 0.8, sh.track); a.last = String(q); } return; }
    if (a.mode === 'seek') { seek(Math.max(0, T(x))); return; } if (a.mode === 'span') { const g = Math.max(grid || 0.25, unit(p)), t = Math.max(g, free ? T(x) : Math.round(T(x) / g) * g); if (Math.abs(t - sh.span) > 1e-6) commit((l) => l, 'span', t); return; }
    if (a.mode === 'low') { set({ low: clamp(h - y, 0, h - 130) }); return; } if (a.mode === 'hit') { hit(x, y, a); return; }
    if (a.mode === 'erase') { const f = find(x, y); if (f && (draft.current ?? notes).some((n) => n.id === f.n.id)) rub(f.n.id); return; } if (a.mode === 'mute') { const f = find(x, y); if (f && f.n.id !== a.last) hush(f.n); return; }
    if (a.mode === 'slice') { a.x2 = x; a.y2 = y; return; }
    if (a.mode === 'box') { a.x2 = x; a.y2 = y; const t0 = T(Math.min(a.x, x)), t1 = T(Math.max(a.x, x)), y0 = Math.min(a.y, y), y1 = Math.max(a.y, y); setSel(new Set([...a.sel, ...notes.filter((n) => at[n.p] >= 0 && n.t < t1 && n.t + n.d > t0 && Y(n.p) < y1 && Y(n.p) + v.row > y0).map((n) => n.id)])); return; }
    if (a.mode === 'paint') { const t = floor(T(x), false), q = P(y), k = `${t}/${q}`; if (t < 0 || k === a.last) return; a.last = k; const l = draft.current ?? notes; if (l.some((n) => n.p === q && t >= n.t - 1e-6 && t < n.t + n.d - 1e-6)) return; const n = putDown(t, q, Math.min(last.current.d, Math.max(step, 0.05))); draft.current = [...l, ...n]; hear(q); return; }
    const me = a.was.find((n) => n.id === a.id); if (!me) return; const by = T(x) - a.t;
    if (a.mode === 'move') { const first = Math.min(...a.was.filter((n) => a.sel.has(n.id)).map((n) => n.t)), dt = Math.max(-first, near(me.t + by, free) - me.t), to = clamp(at[P(y)] - at[a.p], -127, 127), ends = a.was.filter((n) => a.sel.has(n.id)).map((n) => at[n.p]), dr = clamp(to, -Math.min(...ends), rows.length - 1 - Math.max(...ends)); draft.current = a.was.map((n) => (a.sel.has(n.id) ? { ...n, t: n.t + dt, p: rows[at[n.p] + dr] } : n)); const now = rows[at[me.p] + dr]; if (String(now) !== a.last && a.last !== undefined && !a.last.includes('/')) hear(now, me.v); a.last = String(now); }
    else if (a.mode === 'end') { const d = near(me.t + me.d + by, free) - me.t - me.d; draft.current = a.was.map((n) => (a.sel.has(n.id) ? { ...n, d: Math.max(grid && !free ? Math.min(grid, n.d) : 0.03, n.d + d) } : n)); last.current.d = Math.max(0.03, draft.current.find((n) => n.id === a.id)!.d); }
    else if (a.mode === 'start') { const d = near(me.t + by, free) - me.t; draft.current = a.was.map((n) => { if (!a.sel.has(n.id)) return n; const k = clamp(d, -n.t, n.d - 0.03); return { ...n, t: n.t + k, d: n.d - k }; }); }
  };
  const end = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; spots.current.delete(e.pointerId); if (two.current) { if (spots.current.size < 2) two.current = null; if (!spots.current.size) act.current = null; return; }
    const a = act.current; if (a && a.by !== e.pointerId) return; act.current = null; dirty.current = true; if (!a) return; /* Moving a note and taking it again at once is not a double tap. */ if (draft.current && Math.hypot(x - a.x, y - a.y) > 4) tap.current.at = 0; if (a.mode === 'key') { b.release(Number(a.last)); return; }
    if (a.mode === 'pan' && a.add && !a.moved && e.type === 'pointerup') { const f = find(x, y, true); if (f) return; if (sel.size > 1) { setSel(new Set()); return; } const n = putDown(floor(T(x), false), P(y)); setSel(new Set(n.map((k) => k.id))); n.forEach((k) => b.ping(k.p, k.v, sh.track)); commit((l) => [...l, ...n]); return; }
    /* A note that was pulled over the edge is still in sight afterwards. */ const it = a.mode === 'move' && draft.current?.find((n) => n.id === a.id); if (it) { const i = at[it.p], many = high / v.row; if (i < v.y + 1) v.y = i - 1; else if (i > v.y + many - 2) v.y = i - many + 2; bounds(); }
    if (a.mode === 'slice') cut(a, x, y); const next = draft.current; draft.current = null; if (next && next !== sh.notes && e.type !== 'pointercancel') commit(() => next, a.mode === 'hit' ? 'hit' : undefined);
  };

  /** Whatever a key, a button or a menu asks for. */
  const ask = useRef((_: string) => false as boolean); ask.current = (a) => {
    const on = notes.filter((n) => sel.has(n.id)), some = on.length ? on : notes, ids = new Set(some.map((n) => n.id)), swap = (fn: (n: Note) => Partial<Note>, tag?: string) => { commit((l) => l.map((n) => (ids.has(n.id) ? { ...n, ...fn(n) } : n)), tag); return true; }, keysBy = (d: number) => { const l = some.map((n) => at[n.p]); if (!on.length || Math.min(...l) - d < 0 || Math.max(...l) - d >= rows.length) return true; if (on.length) hear(rows[at[on[0].p] - d], on[0].v); return swap((n) => ({ p: rows[at[n.p] - d] }), 'keys'); };
    if (TOOLS.some(([t]) => t === a)) { set({ tool: a }); return true; }
    switch (a) {
      case 'all': setSel(new Set(notes.map((n) => n.id))); return true; case 'none': if (!sel.size) return false; setSel(new Set()); return true; case 'invert': setSel(new Set(notes.filter((n) => !sel.has(n.id)).map((n) => n.id))); return true;
      case 'copy': case 'cut': { if (!on.length) return true; const t = Math.floor(Math.min(...on.map((n) => n.t)) / bar + 1e-6) * bar; board = on.map((n) => ({ ...n, t: n.t - t })); if (a === 'cut') drop(ids); return true; }
      case 'paste': { const now = where(), t = on.length ? Math.ceil(Math.max(...on.map((n) => n.t + n.d)) / bar - 1e-6) * bar : Math.floor((now ?? v.x) / bar + 1e-6) * bar; paste(t); return true; }
      case 'twice': { if (!some.length) return true; const x = Math.floor(Math.min(...some.map((n) => n.t)) / unit(p) + 1e-6) * unit(p), z = Math.max(...some.map((n) => n.t + n.d)), long = z - x, by = Math.max(unit(p), Math.ceil(long / unit(p) - 1e-6) * unit(p)), l = some.map((n) => ({ ...n, id: uid(), t: n.t + by })); commit((o) => [...o, ...l]); setSel(new Set(l.map((n) => n.id))); return true; }
      case 'remove': if (!on.length) return true; drop(ids); return true; case 'keyUp': return on.length ? keysBy(1) : ((v.y -= 1), bounds(), (dirty.current = true)); case 'keyDown': return on.length ? keysBy(-1) : ((v.y += 1), bounds(), (dirty.current = true));
      case 'octUp': return on.length && Math.max(...on.map((n) => n.p)) > 115 ? true : swap((n) => ({ p: Math.min(127, n.p + 12) }), 'keys'); case 'octDown': return on.length && Math.min(...on.map((n) => n.p)) < 12 ? true : swap((n) => ({ p: Math.max(0, n.p - 12) }), 'keys');
      case 'before': case 'after': { if (!on.length) { v.x += (a === 'after' ? 1 : -1) * unit(p); bounds(); dirty.current = true; return true; } const d = a === 'after' ? step : -Math.min(step, Math.min(...on.map((n) => n.t))); return swap((n) => ({ t: n.t + d }), 'time'); }
      case 'longer': return swap((n) => ({ d: n.d + step }), 'long'); case 'shorter': return swap((n) => ({ d: Math.max(Math.min(step, n.d), n.d - step) }), 'long'); case 'louder': return swap((n) => ({ v: Math.min(1, n.v + 0.05) }), 'v'); case 'softer': return swap((n) => ({ v: Math.max(0.05, n.v - 0.05) }), 'v');
      case 'off': { if (!on.length) return true; const off = !on.every((n) => n.off); return swap(() => ({ off: off || undefined })); } case 'slide': { if (!on.length) return true; const sl = !on.every((n) => n.slide); return swap(() => ({ slide: sl || undefined })); }
      case 'ghosts': set({ ghosts: !ghosts }); return true; case 'scale': set({ scale: !lit }); return true; case 'only': set({ only: only === 'used' ? 'all' : 'used' }); return true; case 'fit': fit(); return true; case 'zoom': fit(); return true;
      case 'glue': { const by = new Map<number, Note[]>(); on.forEach((n) => by.set(n.p, [...(by.get(n.p) ?? []), n])); const l = [...by.values()].map((x) => { const t = Math.min(...x.map((n) => n.t)); return { ...x[0], t, d: Math.max(...x.map((n) => n.t + n.d)) - t }; }); if (on.length) { commit((o) => [...o.filter((n) => !ids.has(n.id)), ...l]); setSel(new Set(l.map((n) => n.id))); } return true; }
      case 'stamp': set({ stamp: (stamp + 1) % STAMPS.length }); return true; case 'idea': { const l = IDEAS.filter((i) => (drums ? i.kind === 'Drums' : i.kind === 'Melody' || i.kind === 'Chords')); ask.current(`do.idea:${l[Math.floor(Math.random() * l.length)].name}`); return true; }
    }
    if (a.startsWith('do.idea:')) { const i = IDEAS.find((x) => x.name === a.slice(8)); if (!i) return false; const l = i.make(keyOf(p), Math.floor(Math.random() * 1e6)); commit(() => l, undefined, Math.ceil(i.beats / bar) * bar); setSel(new Set()); view.current.y = -1; view.current.px = 0; if (!s.playing && sh.scene) b.player.launch([{ track: sh.track, scene: sh.scene }]); return true; }
    if (a.startsWith('do.')) { const fn = Object.values(SHAPINGS).flat().find(([n]) => n === a.slice(3))?.[1]; if (!fn || !some.length) return !!fn; const l = fn(some, step, keyOf(p)); commit((o) => [...o.filter((n) => !ids.has(n.id)), ...l]); if (on.length) setSel(new Set(l.map((n) => n.id))); return true; }
    return false;
  };
  useEffect(() => { const f = (e: Event) => { ask.current((e as CustomEvent<string>).detail); }; window.addEventListener('jx-notes', f); return () => window.removeEventListener('jx-notes', f); }, []);
  return <canvas ref={ref} className={cx('nt-roll')} style={{ '--hue': hue } as React.CSSProperties} tabIndex={0} role="application" aria-label={`Notes of ${sh.name}`} data-count={sh.notes.length} data-span={sh.span} data-view={JSON.stringify({ px: v.px, row: v.row, x: v.x, y: v.y, side, top: RULER, high, first: rows[0], rows: rows.length })} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
    onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (hands.right === 'erase' && !s.compact) return; if (y < RULER || x < side || y > RULER + high) return; act.current = null; draft.current = null; menuAt(e, find(x, y, s.compact)?.n ?? null, T(x), P(y)); }}
    onKeyDown={(e) => { if (b.typing?.(e)) return; const a = way.notes[combo(e)]; if (a && ask.current(a)) { e.preventDefault(); e.stopPropagation(); } }} />;
};
export { inBars };
