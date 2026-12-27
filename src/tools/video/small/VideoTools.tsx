import React, { useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronDown, Download, FileUp, Play, Plus, Scan, Square, Trash2, Undo2 } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import { IntakeContext } from '../../../components/intake';
import { useI18n, type I18n, type MessageKey } from '../../../i18n';
import type { ToolContextProps } from '../../../types/tool';
import { formatAudioTime } from '../../../utils/audioCore';
import { baseName, formatBytes, triggerDownload } from '../../../utils/format';
import { classifyFile } from '../../../utils/matcher';
import { EMPTY } from '../../audio/mixer';
import { run, type Key, type Keys } from '../../media/keys';
import { subtitles } from '../../media/open';
import { ScopeSet, scopeName, scopePicture } from '../../media/ScopeSet';
import { FileOrder } from '../../parts/FileOrder';
import { Select } from '../../parts/Select';
import { useFiles, useResult } from '../../parts/files';
import { effectOf } from '../effects';
import { Engine } from '../engine';
import { canFilm } from '../film';
import { FILTERS, TEXT_STYLES, cssFilter, endOf, sizeOf, type Asset, type Clip, type Project } from '../model';
import { fromWheel, readCube, toWheel, type Lut } from '../nodes';
import { Reels } from '../sound';
import { calmed, watched, type Shake } from '../steady';
import { follow, thin, windowKeys } from '../track';
import { lettered } from '../words';
import { WEIGHT, Writer, finished, type Ext } from './export';
import { load, loadSlides, type Loaded } from './load';
import { GIFS, LETTERS, RECIPES, boxOf, cropOf, fromP, knobsOf, looked, nameOf, partsOf, perBy, rateBy, said, shortBy, startOf, toP, windowOf, type Knob, type Made, type Recipe, type Stuff, type Values, type Worded } from './recipes';
import './small.css';

const met = new WeakSet<HTMLVideoElement>();
/** Now and then a browser calls a film ready before it has a picture to show. What was drawn then is black, and would stay so until the next jump. So it is told to look again once the first picture is there. */
function arrived(engine: Engine) {
  for (const el of engine['media'].values()) {
    if (!(el instanceof HTMLVideoElement) || met.has(el)) continue; met.add(el); const look = () => { if (el.paused && !el.seeking && el.readyState >= 2) el.dispatchEvent(new Event('seeked')); };
    el.requestVideoFrameCallback?.(look); setTimeout(look, 700);
  }
}

/** The studio's own word for something, in the language of the page. Numbers and names such as "4:5" are the same everywhere. */
export const wordKey = (s: string) => `vid.${s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}` as MessageKey;
const word = (t: I18n['t'], s: string) => { const k = wordKey(s), w = t(k); return !w || w === k ? s : w; };
const FILMS = 'video/*,.mp4,.m4v,.mov,.webm,.mkv,.ogv,.3gp,.avi,.divx', PHOTOS = 'image/*,.heic,.heif,.tif,.tiff,.psd,.svg', SOUNDS = 'audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.opus', DECKS = '.pptx,.pptm,.ppsx,.ppsm,.potx,.potm,.ppt,.pdf';
const TAKES = { film: FILMS, films: FILMS, gif: 'image/gif,image/webp,image/png,.gif,.webp,.apng,.png', photos: `${PHOTOS},${FILMS}`, 'photo-and-sound': `${PHOTOS},${SOUNDS}`, slides: DECKS }, SECOND = { sound: SOUNDS, picture: `${PHOTOS},${FILMS}`, film: `${FILMS},${PHOTOS}` };
/** Pictures that go into one folder. */
const MANY = 1500;
const LINES = '1\n00:00:00,000 --> 00:00:02,000\n';

const Turn: React.FC<{ name: string; q: Knob; v: number; on: (v: number) => void }> = ({ name, q, v, on }) => {
  const { t } = useI18n(); if (q.names) return <div className="field"><span className="field-label">{name}</span><Select label={name} value={Math.round(v)} onChange={(x) => on(Number(x))}>{q.names.map((o, i) => <option key={o} value={i}>{word(t, o)}</option>)}</Select></div>;
  const text = said(q, v), step = q.log || !q.step ? 0.001 : 1 / Math.max(1, Math.round((q.max - q.min) / q.step)); // A whole number of steps, so that the end can be reached.
  return <label className="field"><span className="field-label">{name} ({text})</span><input type="range" aria-valuetext={text} min={0} max={1} step={step} value={toP(q, v)} onChange={(e) => on(fromP(q, Number(e.target.value)))} onDoubleClick={() => on(q.reset)} /></label>;
};

/** A colour to push one range of light towards. The middle leaves it alone. */
const Wheel: React.FC<{ name: string; id: string; far: number; v: Values; on: (p: Values) => void }> = ({ name, id, far, v, on }) => {
  const { t } = useI18n(), [x, y] = toWheel(v[`${id}.r`], v[`${id}.g`], v[`${id}.b`]).map((n) => n / far), put = (x: number, y: number) => { const l = Math.max(1, Math.hypot(x, y)), [r, g, b] = fromWheel((x / l) * far, (y / l) * far); on({ [`${id}.r`]: r, [`${id}.g`]: g, [`${id}.b`]: b }); };
  const move = (e: React.PointerEvent) => { if (e.type === 'pointermove' && !e.currentTarget.hasPointerCapture(e.pointerId)) return; const r = e.currentTarget.getBoundingClientRect(); put(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1); };
  return <div className="field vid-wheel"><span className="field-label">{name}</span><div role="slider" tabIndex={0} aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(Math.hypot(x, y) * 100)} title={t('vid.wheel')}
    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={move} onDoubleClick={() => put(0, 0)}
    onKeyDown={(e) => { const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (by) { e.preventDefault(); put(x + by[0] * 0.05, y + by[1] * 0.05); } else if (e.key === 'Home') put(0, 0); }}><i style={{ left: `${50 + x * 50}%`, top: `${50 + y * 50}%` }} /></div></div>;
};

/** The film from end to end. Pressing somewhere goes there; the two ends of a chosen stretch can be pulled. */
const Strip: React.FC<{ engine: Engine; total: number; /** The little pictures of each film in it, and where it begins and ends, from 0 to 1. */ rows: { image?: HTMLCanvasElement; still?: string; from: number; to: number }[]; span?: [number, number]; onSpan: (a: number, b: number) => void }> = ({ engine, total, rows, span, onSpan }) => {
  const { t } = useI18n(), box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), line = useRef<HTMLElement>(null), grip = useRef<'a' | 'b' | ''>('');
  useEffect(() => {
    const c = canvas.current!, g = c.getContext('2d')!; g.fillStyle = '#1f1f1f'; g.fillRect(0, 0, c.width, c.height);
    const put = (src: HTMLCanvasElement | HTMLImageElement | undefined, image: HTMLCanvasElement | undefined, from: number, to: number) => {
      if (!src) return; const [iw, ih] = src instanceof HTMLImageElement ? [src.naturalWidth, src.naturalHeight] : [src.width, src.height], x = from * c.width, room = (to - from) * c.width, wide = Math.max(1, Math.min((iw * c.height) / ih, 1e5));
      g.save(); g.beginPath(); g.rect(x, 0, room - (rows.length > 1 ? 2 : 0), c.height); g.clip(); if (wide >= room && src === image) g.drawImage(src, x, 0, room, c.height); else for (let i = 0; i * wide < room; i++) g.drawImage(src, x + i * wide, 0, wide, c.height); g.restore();
    };
    let off = false; for (const { image, still, from, to } of rows) if (image?.width) put(image, image, from, to); else if (still) { const im = new Image(); im.onload = () => { if (!off) put(im, undefined, from, to); }; im.src = still; }
    return () => { off = true; };
  }, [rows]);
  useEffect(() => { const move = () => { const at = Math.min(engine.clock.t, total); if (line.current) line.current.style.left = `${total ? (at / total) * 100 : 0}%`; box.current?.setAttribute('aria-valuenow', at.toFixed(2)); }; move(); return engine.clock.sub(move); }, [engine, total]);
  const at = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); return Math.min(total, Math.max(0, ((e.clientX - r.left) / r.width) * total)); };
  const go = (e: React.PointerEvent) => { const x = at(e); if (span && grip.current) onSpan(grip.current === 'a' ? Math.min(x, span[1] - 0.05) : span[0], grip.current === 'b' ? Math.max(x, span[0] + 0.05) : span[1]); engine.seek(x); };
  return (
    <div ref={box} className="vid-strip" role="slider" tabIndex={0} aria-label={t('vid.place-in-film')} aria-valuemin={0} aria-valuemax={Number(total.toFixed(2))} aria-valuenow={0}
      onPointerDown={(e) => { const r = e.currentTarget.getBoundingClientRect(), near = (s: number) => Math.abs(e.clientX - r.left - (s / total) * r.width); grip.current = !span ? '' : Math.min(near(span[0]), near(span[1])) > 16 ? '' : near(span[0]) <= near(span[1]) ? 'a' : 'b'; e.currentTarget.setPointerCapture(e.pointerId); go(e); }}
      onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) go(e); }}
      onKeyDown={(e) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); engine.seek(engine.clock.t + by * (e.shiftKey ? 1 / 30 : 1)); } }}>
      <canvas ref={canvas} width={960} height={56} />{span && total > 0 && <><b style={{ left: 0, width: `${(span[0] / total) * 100}%` }} /><b style={{ left: `${(span[1] / total) * 100}%`, right: 0 }} /><u style={{ left: `${(span[0] / total) * 100}%` }} /><u style={{ left: `${(span[1] / total) * 100}%` }} /></>}<i ref={line} />
    </div>
  );
};

/** Every look on a small picture of the film itself. */
const Thumbs: React.FC<{ engine: Engine; clip: Clip; list: string[]; on: string; onPick: (n: string) => void }> = ({ engine, clip, list, on, onPick }) => {
  const { t } = useI18n(), box = useRef<HTMLDivElement>(null), film = useRef(clip); film.current = clip;
  useEffect(() => {
    let off = false, tries = 0; const timer = setInterval(() => {
      const clip = film.current; if (off || (!engine.raw(clip) && tries++ < 60)) return; clearInterval(timer); if (!engine.raw(clip)) return;
      box.current?.querySelectorAll('canvas').forEach((c) => { const l = looked(c.dataset.look!, 1); if (l.nodes) { engine.small(clip, l.nodes, 132, c); return; } const base = engine.small(clip, [], 132); if (!base) return; c.width = base.width; c.height = base.height; const g = c.getContext('2d')!; g.filter = cssFilter(FILTERS.find((f) => f.name === c.dataset.look)!.grade, 0.2); g.drawImage(base, 0, 0); });
    }, 120); return () => { off = true; clearInterval(timer); };
  }, [engine, clip.asset]);
  return <div ref={box} className="vid-looks" role="group" aria-label={t('vid.style')}>{list.map((n) => <button key={n} type="button" aria-pressed={on === n} onClick={() => onPick(n)}><canvas data-look={n} width={132} height={74} /><span>{word(t, n)}</span></button>)}</div>;
};

const RATIOS: [string, number][] = [['Free', 0], ['1:1', 1], ['9:16', 9 / 16], ['4:5', 4 / 5], ['16:9', 16 / 9], ['4:3', 4 / 3]];
/** The frame that is cut out, over the picture. */
const Frame: React.FC<{ v: Values; shape: number; ratio: number; on: (p: Values) => void; kind?: string }> = ({ v, shape, ratio, on, kind }) => {
  const c = cropOf(v), box = useRef<HTMLDivElement>(null), held = useRef<{ x: number; y: number; how: string; c: typeof c } | null>(null);
  const place = (e: React.PointerEvent) => { const r = box.current!.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, px: 20 / r.width, py: 20 / r.height }; };
  const down = (e: React.PointerEvent) => { const p = place(e), side = (a: number, lo: number, hi: number, by: number) => (Math.abs(a - lo) < by ? '-' : Math.abs(a - hi) < by ? '+' : '0'), x = side(p.x, c.l, c.l + c.w, p.px), y = side(p.y, c.t, c.t + c.h, p.py), within = p.x > c.l - p.px && p.x < c.l + c.w + p.px && p.y > c.t - p.py && p.y < c.t + c.h + p.py; if (!within) return; box.current!.setPointerCapture(e.pointerId); held.current = { x: p.x, y: p.y, how: x + y, c }; };
  const move = (e: React.PointerEvent) => {
    const h = held.current; if (!h) return; const p = place(e), dx = p.x - h.x, dy = p.y - h.y, k = h.c, lim = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n)); if (h.how === '00') { on({ 'o.l': lim(k.l + dx, 0, 1 - k.w), 'o.t': lim(k.t + dy, 0, 1 - k.h), 'o.w': k.w, 'o.h': k.h }); return; }
    let l = k.l, t = k.t, r = k.l + k.w, b = k.t + k.h; if (h.how[0] === '-') l = lim(l + dx, 0, r - 0.04); if (h.how[0] === '+') r = lim(r + dx, l + 0.04, 1); if (h.how[1] === '-') t = lim(t + dy, 0, b - 0.04); if (h.how[1] === '+') b = lim(b + dy, t + 0.04, 1);
    if (ratio) { const w0 = r - l, want = (w0 * shape) / ratio; if (h.how[0] !== '0') { const hh = Math.min(want, h.how[1] === '-' ? b : 1 - t), ww = (hh * ratio) / shape; if (h.how[1] === '-') t = b - hh; else b = t + hh; if (h.how[0] === '-') l = r - ww; else r = l + ww; } else { const ww = Math.min(((b - t) * ratio) / shape, 1 - l); r = l + ww; const hh = (ww * shape) / ratio; if (h.how[1] === '-') t = b - hh; else b = t + hh; } }
    on({ 'o.l': l, 'o.t': t, 'o.w': r - l, 'o.h': b - t });
  };
  return <div ref={box} className={`vid-crop${kind ? ` ${kind}` : ''}`} onPointerDown={down} onPointerMove={move} onPointerUp={() => { held.current = null; }} onPointerCancel={() => { held.current = null; }}><div style={{ left: `${c.l * 100}%`, top: `${c.t * 100}%`, width: `${c.w * 100}%`, height: `${c.h * 100}%` }}><i /><i /><i /><i /></div></div>;
};

const LANES = ['w.x', 'w.y', 'w.w', 'w.h', 'w.turn'], SAME = 1 / 60;
/** Where the window stands at a moment of its path. */
const windowAt = (path: Keys, t: number): Values => Object.fromEntries(LANES.map((id) => [id, path[id] ? run(path[id], undefined, 0, t, { min: -1e4, max: 1e4 }) : 0]));
/** The frame around the part that is hidden. It goes along while the film plays. */
const Part: React.FC<{ engine: Engine; v: Values; path: Keys | null; a: Asset; on: (p: Values) => void }> = ({ engine, v, path, a, on }) => { const t = useSyncExternalStore(engine.clock.sub, engine.clock.get); return <Frame v={path ? boxOf(windowAt(path, t), a) : v} shape={a.w / a.h} ratio={0} on={on} kind={`is-part${Math.round(v['o.form']) ? '' : ' is-oval'}`} />; };

const hueOf = ([r, g, b]: number[]) => { const m = Math.max(r, g, b), d = m - Math.min(r, g, b); if (d < 8) return undefined; const h = m === r ? ((g - b) / d) % 6 : m === g ? (b - r) / d + 2 : (r - g) / d + 4; return Math.round((h * 60 + 360) % 360); };
/** Text files are written in more than one way. */
const plain = async (f: File) => { const b = new Uint8Array(await f.arrayBuffer()), as = (k: string, fatal = false) => new TextDecoder(k, { fatal }).decode(b); if (b[0] === 0xff && b[1] === 0xfe) return as('utf-16le'); if (b[0] === 0xfe && b[1] === 0xff) return as('utf-16be'); try { return as('utf-8', true); } catch { return as('windows-1252'); } };

interface Out { blob: Blob; name: string }
interface Files { list: (Loaded | undefined)[]; part: number | null }
const free = (x: Loaded | 'bad') => { if (x !== 'bad') for (const a of x.slides ?? [x.asset]) URL.revokeObjectURL(a.url); };
/** Opens the files of the tool, each once. */
function useLoaded(files: File[], slides: boolean, fail: (f: File, e: unknown) => void): Files & { stop: () => void } {
  const had = useRef(new Map<File, Loaded | 'bad'>()), [, redraw] = useState(0), [part, setPart] = useState<number | null>(null), off = useRef(false), key = files.map((f) => `${f.name}${f.size}${f.lastModified}`).join('|'), failed = useRef(fail); failed.current = fail;
  useEffect(() => {
    let gone = false; off.current = false; const again = () => { if (!gone) redraw((n) => n + 1); };
    for (const [f, x] of had.current) if (!files.includes(f)) { free(x); had.current.delete(f); }
    void (async () => {
      for (const f of files) {
        if (gone || had.current.has(f)) continue; setPart(0); let was = 0;
        try { const x = await (slides && f === files[0] ? loadSlides : load)(f, (p) => { const now = performance.now(); if (!gone && now - was > 100) { was = now; setPart(p); } return !gone && !off.current; }, again); if (gone) { if (x) free(x); return; } if (x) had.current.set(f, x); }
        catch (e) { console.warn(e); if (gone) return; had.current.set(f, 'bad'); failed.current(f, e); } again();
      }
      if (!gone) setPart(null);
    })(); return () => { gone = true; setPart(null); };
  }, [key]);
  useEffect(() => { const all = had.current; return () => { all.forEach(free); all.clear(); }; }, []);
  return { list: files.map((f) => { const x = had.current.get(f); return x === 'bad' ? undefined : x; }), part, stop: () => { off.current = true; } };
}

/** One small video tool, whichever recipe it is opened with: drop a film, turn a few knobs while it plays, save it. */
export const VideoTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t } = useI18n(), r: Recipe = RECIPES[preset!.recipe as string], of = r.of ?? 'film', intake = useContext(IntakeContext), many = of === 'films' || of === 'photos', pair = !!r.other || many || of === 'photo-and-sound';
  /* The files: what the tool works on, and the second one it may take. */
  const kinds = attachedFiles.map((f) => [f, classifyFile(f)] as const), sounds = kinds.filter(([, k]) => k === 'audio').map(([f]) => f), sights = kinds.filter(([, k]) => k !== 'audio').map(([f]) => f);
  const main = many ? sights : of === 'photo-and-sound' ? sights.filter((f) => classifyFile(f) === 'image').slice(-1) : r.other === 'picture' || r.other === 'film' ? [kinds.find(([, k]) => k === 'video')?.[0]].flatMap((f) => f ?? []) : sights.slice(0, 1);
  const second = r.other === 'sound' ? sounds.at(-1) : r.other ? sights.filter((f) => f !== main[0]).at(-1) : undefined, [order, setOrder] = useFiles(main), all = second ? [...order, second] : order, id = all.map((f) => `${f.name}${f.size}${f.lastModified}`).join('|'), first = order[0] ?? null;
  const [err, setErr] = useResult(id, ''), opened = useLoaded(all, of === 'slides', (f, e) => setErr(of === 'slides' && f === all[0] && e instanceof Error && e.message ? `${f.name}: ${e.message}` : t(e instanceof Error && /No picture/.test(e.message) ? 'vid.no-picture' : 'vid.unreadable', { name: f.name })));
  const got = opened.list.slice(0, order.length), ready = order.length > 0 && got.every(Boolean), films = got.flatMap((x) => x?.slides ?? x?.asset ?? []), other = second ? opened.list[order.length]?.asset : undefined, a: Asset | undefined = ready ? films[0] : undefined;
  /* What is set. */
  const [picked, setPicked] = useState(r.pick?.[0] ?? ''), [vals, setVals] = useState<Record<string, Values>>({}), base = useMemo(() => startOf(r, picked, a), [r, picked, a?.id]), v = useMemo(() => ({ ...base, ...vals[picked] }), [base, vals, picked]);
  const [open, setOpen] = useState(false), [before, setBefore] = useState(false), [ratio, setRatio] = useState(0), [colour, setColour] = useState(typeof r.colour === 'string' ? r.colour : '#2b6cff'), [letters, setLetters] = useState(r.asks === 'lines' ? 'Caption' : 'Outline'), [text, setText] = useState(''), [lut, setLut] = useState<Lut>();
  const [cut, setCut] = useResult<[number, number] | null>(a?.id, null), [w, setW] = useState<{ ext: Ext; q: keyof typeof WEIGHT; short: number; fps: number }>({ ext: 'mp4', q: 'good', short: 0, fps: 0 });
  const [playing, setPlaying] = useState(false), [part, setPart] = useState<number | null>(null), [out, setOut] = useResult<{ files: Out[]; of: object; note?: string } | null>(id, null);
  /* What was found out about the film: how it shakes, or where the marked part goes. */
  const [shake, setShake] = useResult<Shake | null>(a?.id, null), [path, setPath] = useResult<Keys | null>(a?.id, null), [lost, setLost] = useResult<number | null>(a?.id, null), [eye, setEye] = useState<number | null>(null), looks = useRef(0);
  /* Several texts: the one being worked on lives in the fields above, the others wait here. */
  const [pile, setPile] = useState<Worded[]>([]), [cur, setCur] = useState(0), live: Worded = { text, letters, colour, v }, texts = pile.length ? pile.map((x, i) => (i === cur ? live : x)) : [live];
  const lines = useMemo(() => (r.asks === 'lines' ? subtitles(`${text.trim()}\n`) : []), [text]), it: Stuff = { files: films, other, lut, text, colour, lines, letters, shake, path, texts: r.asks === 'text' ? texts : undefined }, made: Made = { v, picked, it }, clear = !!r.clear?.(made);
  const project = useMemo<Project | null>(() => (ready ? r.build(made, false) : null), [ready, v, picked, id, films.map((f) => f.id).join(), other?.id, lut, text, colour, letters, shake, path, pile, cur]);
  const assets = useMemo(() => new Map([...films, ...(other ? [other] : [])].map((x) => [x.id, x])), [films.map((f) => f.id).join(), other?.id]);
  const total = project ? endOf(project) : 0, span: [number, number] | undefined = r.span ? cut ?? [0, Math.min(total, r.span)] : undefined, spanned = useRef(span); spanned.current = span;
  const fps = Math.min(60, Math.max(10, ...got.map((x) => x?.fps ?? 0).filter(Boolean).concat(of === 'photo-and-sound' ? [] : many && films.every((f) => f.kind === 'image') ? [30] : [])));
  // The pictures in the strip: those of the one film, or of every film after the other.
  const rows = useMemo(() => { const on = project?.clips.filter((c) => c.over === undefined) ?? []; let at = 0; return on.map((c) => { const x = assets.get(c.asset), long = (c.to - c.from) / c.speed, from = at / total; at += long; return { image: x?.strip?.image, still: x?.kind === 'image' ? x.thumb ?? x.url : undefined, from, to: Math.min(1, at / total) }; }); }, [project, total, got.map((x) => x?.asset.strip?.image?.width ?? 0).join()]);
  // A new object whenever something changes that the file depends on. A file made before that is out of date.
  const state = useMemo(() => ({}), [project, w, cut]), fresh = out?.of === state ? out : null;

  /* The player. */
  const engine = useMemo(() => new Engine(new Reels()), []), view = useRef<HTMLCanvasElement>(null), job = useRef(0), writer = useRef<Writer | null>(null);
  useEffect(() => { engine.onState = () => setPlaying(engine.playing); return () => { job.current++; writer.current?.stop(); engine.clear(); engine.dispose(); }; }, [engine]);
  useEffect(() => (project && view.current ? engine.show(view.current) : undefined), [engine, !!project]);
  useEffect(() => { if (!project) { engine.pause(); return; } engine.load(project, assets, EMPTY); arrived(engine); if (project.texts.length) void lettered(project.texts, 4000).then(() => { if (!engine.playing) engine.draw(); }); }, [engine, project, assets]);
  useEffect(() => { engine.before = before; if (!engine.playing) engine.draw(); }, [engine, before]);
  useEffect(() => { engine.clock.set(0); setBefore(false); }, [engine, a?.id]);
  useEffect(() => engine.clock.sub(() => { const s = spanned.current; if (s && engine.playing && engine.clock.t >= s[1] - 0.005) setTimeout(() => { if (engine.playing) { engine.pause(); engine.seek(s[1] < total - 0.02 ? s[0] : 0); } }, 0); }), [engine, total]);
  useEffect(() => { let on = true; void (async () => { const can = await Promise.all((['mp4', 'webm'] as const).map((ext) => canFilm({ ext, w: 640, h: 360, fps: 30, bits: 1e6 }))); if (on && !can[0] && can[1]) setW((x) => ({ ...x, ext: 'webm' })); })(); return () => { on = false; }; }, []);
  const play = () => { if (playing) { engine.pause(); return; } if (span && (engine.clock.t < span[0] - 0.01 || engine.clock.t >= span[1] - 0.05)) engine.seek(span[0]); engine.play(); };

  /* Watching the film. A later look calls off the one before. */
  const watching = async (job: (on: (share: number) => boolean) => Promise<void>) => { const ask = ++looks.current; engine.pause(); setErr(''); setEye(0); try { await job((q) => { if (looks.current === ask) setEye(q); return looks.current === ask; }); } catch (e) { console.warn(e); if (looks.current === ask) setErr(t('vid.not-followed')); } finally { if (looks.current === ask) setEye(null); } };
  const calm = () => { if (a) void watching(async (on) => { const s = await watched(a.url, Math.max(0.1, a.duration - 0.04), on); if (s) setShake(s); else if (on(1)) throw new Error('Nothing was seen'); }); }, unwatch = () => { looks.current++; setEye(null); };
  useEffect(() => { if (r.watches && a) calm(); return unwatch; }, [a?.id]);
  /** Follows the marked part from this moment on. The first time it also looks where it came from. */
  const trail = () => {
    if (!a) return; const now = Math.min(engine.clock.t, a.duration - 0.05), at = path ? windowAt(path, now) : windowOf(v, a), end = a.duration - 0.04; setLost(null);
    void watching(async (on) => {
      const box = { x: 0.5 + at['w.x'], y: 0.5 + at['w.y'], w: (at['w.w'] * a.h) / a.w, h: at['w.h'], turn: at['w.turn'], round: !Math.round(v['o.form']) }, all: Keys = Object.fromEntries(LANES.map((id) => [id, (path?.[id] ?? []).filter((k) => k.t < now - SAME)])), both = !path && now > 0.1; let done = 0, away: number | null = null;
      for (const to of both ? [end, 0] : [end]) {
        if (Math.abs(to - now) < 0.05) continue; const part = both ? Math.abs(to - now) / end : 1, from = done, got = await follow(a.url, now, to, box, 1 / 15, (q) => on(from + q * part)); if (!on(from + part)) return; done += part; if (got.lost && to === end) away = got.path.at(-1)!.t;
        for (const [id, l] of windowKeys(thin(got.path), (k) => at[k], { place: true, size: true, turn: true })) all[id] = [...all[id].filter((k) => !l.some((n) => Math.abs(n.t - k.t) < 1e-3)), ...l].sort((p: Key, q: Key) => p.t - q.t);
      }
      setPath(all); setLost(away); if (away !== null) engine.seek(away);
    });
  };
  /** Puts the frame somewhere else. What was followed after this moment is let go of. */
  const place = (p: Values) => { if (!path || !a) { turn(p); return; } const now = engine.clock.t, w = windowOf({ ...v, ...boxOf(windowAt(path, now), a), ...p }, a); setLost(null); setPath(Object.fromEntries(LANES.map((id) => [id, [...(path[id] ?? []).filter((k) => k.t < now - SAME), { t: now, v: w[id], how: 'line' as const }]]))); };

  const turn = (p: Values) => setVals((all) => ({ ...all, [picked]: { ...all[picked], ...p } }));
  const { front, more } = knobsOf(r, picked), hidden = (q: Knob) => r.hides?.(q.id, v), loose = !!r.drags || !!r.other, isOn = (s: Values) => Object.entries(loose ? s : { ...base, ...s }).every(([k, x]) => Math.abs((v[k] ?? 0) - x) < 1e-4);
  const knob = (q: Knob) => (hidden(q) ? null : <Turn key={q.id} name={word(t, nameOf(r, q))} q={q} v={v[q.id]} on={(x) => turn({ [q.id]: x })} />);
  const tinted = typeof r.colour === 'function' ? r.colour(v) : !!r.colour;

  /* What will come out. */
  const missing = !ready ? '' : r.must && r.other && !other ? t(r.other === 'sound' ? 'vid.need-sound' : r.other === 'film' ? 'vid.need-film' : 'vid.need-picture') : r.other === 'picture' && !r.must && Math.round(v['o.back']) === 1 && !other ? t('vid.need-picture') : r.asks === 'lut' && !lut ? t('vid.need-lut') : r.asks === 'lines' && !lines.length ? t('vid.need-lines') : r.asks === 'text' && !texts.some((x) => x.text.trim()) ? t('vid.need-text') : of === 'films' && films.length < 2 ? t('vid.need-more') : '';
  const kind = r.gif?.(v) ? 'gif' : r === RECIPES.clear ? (['film', 'gif', 'frames'] as const)[Math.round(v['o.as'])] : r.makes ?? 'film', ext: Ext = clear ? 'webm' : w.ext, last = useMemo(() => (ready ? r.build(made, true) : null), [project]);
  const per = r.makes === 'frames' ? perBy(v['o.per']) || fps : fps, [from, to] = span ?? [0, total], count = Math.max(1, Math.round((to - from) * per)), short = r.sized ? shortBy(v['o.short']) : r.writes ? w.short : 0, rate = r.sized ? rateBy(v['o.fps']) || fps : (r.writes && w.fps) || fps;
  const aim = Math.min(v['o.mb'] * 1e6, a?.file?.size ?? Infinity), fitted = last && r.sized && !short ? fitting(last, aim, total, rate) : short, size = last ? (kind === 'gif' ? sizeOf(last, gifShort(r, v, last)) : finished(last, fitted)) : { w: 0, h: 0 }, parts = kind === 'parts' ? partsOf(v, total) : [], old = got[0]?.made;

  const save = async () => {
    if (!last || !first || !a || missing) return; const ask = ++job.current, gone = () => job.current !== ask; engine.pause(); setErr(''); setOut(null); setPart(0); const name = `${baseName(first.name)}${r.tag && `-${r.tag}`}`, files: Out[] = []; let note = '';
    const pen = new Writer({ project: last, assets, fps: rate, short: r.sized && !short ? fitted : short, ext, weight: WEIGHT[w.q], silent: r.silent, clear }, (p) => { if (!gone()) setPart(p); }); writer.current = pen; pen.total = total;
    try {
      const type = kind === 'frames' && r !== RECIPES.clear ? ['image/jpeg', 'image/png'][Math.round(v['o.as'])] : kind === 'frame' ? ['image/png', 'image/jpeg', 'image/webp'][Math.round(v['o.as'])] : 'image/png', end = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[type]!;
      if (r === RECIPES.old && old && !w.short && !w.fps && w.q === 'good' && old.name.endsWith(`.${ext}`)) files.push({ blob: old, name: `${name}.${ext}` });
      else if (kind === 'film') { const b = r.sized ? await pen.under(aim, total, true, !short) : await pen.film(from, to); if (b) files.push({ blob: b, name: `${name}.${ext}` }); if (b && r.sized && b.size > v['o.mb'] * 1e6 * 1.01) note = t('vid.not-smaller'); }
      else if (kind === 'parts') for (const [i, [x, y]] of parts.entries()) { const b = await pen.film(x, y, x / total, y / total); if (!b) break; files.push({ blob: b, name: `${name}-${String(i + 1).padStart(String(parts.length).length, '0')}.${ext}` }); }
      else if (kind === 'gif') { const b = await pen.gif(from, to, gifShort(r, v, last), r.makes === 'gif' ? v['o.rate'] : r.gif ? 12 : Math.min(25, fps)); if (b) files.push({ blob: b, name: `${name}.gif` }); }
      else if (kind === 'frame') { const at = Math.min(engine.clock.t, Math.max(0, total - 1 / fps)); await pen.pictures(at, 1, fps, type, (b) => files.push({ blob: b, name: `${name}.${end}` })); }
      else if (count > MANY) throw new Error('too many');
      else { const { default: JSZip } = await import('jszip'), zip = new JSZip(); if (await pen.pictures(from, count, per, type, (b, i) => zip.file(`${baseName(first.name)} ${String(i + 1).padStart(4, '0')}.${end}`, b))) files.push({ blob: await zip.generateAsync({ type: 'blob' }), name: `${name}.zip` }); }
      if (gone()) return; if (!files.length || (kind === 'parts' && files.length < parts.length)) throw new Error('Nothing was written'); setOut({ files, of: state, note });
    } catch (e) { console.warn(e); if (!gone()) setErr(e instanceof Error && e.message === 'too many' ? t('vid.too-many', { count, most: MANY }) : t(e instanceof Error && /cannot write/.test(e.message) ? 'vid.cannot-write' : 'img.conversionFailed')); } finally { pen.close(); if (writer.current === pen) writer.current = null; if (!gone()) setPart(null); }
  };
  const shot = async () => { if (!first) return; const ask = ++job.current; setErr(''); try { const blob = await scopePicture(engine.picture, (l) => t(scopeName(l))); if (job.current === ask) setOut({ files: [{ blob, name: `${baseName(first.name)}-scopes-${formatAudioTime(engine.clock.t).replace(/[:.]/g, '-')}.png` }], of: state }); } catch (e) { console.warn(e); setErr(t('img.conversionFailed')); } };
  const zoom = useMemo(() => (shake ? calmed(shake, Math.round(v['o.how']) + 1).zoom : 1), [shake, v]), seen = useMemo(() => ({ picture: () => engine.picture, watch: (on: () => void) => engine.watch(on) }), [engine]);
  const halt = () => { job.current++; writer.current?.stop(); setPart(null); };
  const zipped = async (files: Out[]) => { const { default: JSZip } = await import('jszip'), zip = new JSZip(); files.forEach((f) => zip.file(f.name, f.blob)); triggerDownload(await zip.generateAsync({ type: 'blob' }), `${baseName(first!.name)}-${r.tag}.zip`); };

  /* A finger on the picture. */
  const held = useRef<{ x: number; y: number; v: Values; by: [number, number] } | null>(null), spotOf = (v: Values) => { const p = r.build({ ...made, v, it: r.asks === 'text' ? { ...it, texts: [{ ...live, text: text || 'x', v }] } : it }, false), x = p.texts[0] ?? p.clips.find((c) => c.over !== undefined) ?? p.clips[0]; return [x?.x ?? 0, x?.y ?? 0]; };
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!project) return; const b = e.currentTarget.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
    if (r.drags === 'hue') { if (r.pick && picked !== 'green') return; const clip = project.clips.find((c) => c.id === 'main'), s = clip && engine.raw(clip); if (!s) return; const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d')!; g.drawImage(s.src, x * s.w, y * s.h, 1, 1, 0, 0, 1, 1); const h = hueOf([...g.getImageData(0, 0, 1, 1).data]); if (h !== undefined) turn({ 'f.green.hue': h }); return; }
    if (!Array.isArray(r.drags)) return; const [kx, ky] = r.drags, zero = spotOf({ ...v, [kx]: 0, [ky]: 0 }), one = spotOf({ ...v, [kx]: 0.1, [ky]: 0.1 }); held.current = { x, y, v, by: [(one[0] - zero[0]) * 10, (one[1] - zero[1]) * 10] }; e.currentTarget.setPointerCapture(e.pointerId);
  };
  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => { const h = held.current; if (!h || !Array.isArray(r.drags)) return; const b = e.currentTarget.getBoundingClientRect(), d = [(e.clientX - b.left) / b.width - h.x, (e.clientY - b.top) / b.height - h.y], next: Values = {}; r.drags.forEach((k, i) => { const q = r.own!.find((o) => o.id === k)!; if (Math.abs(h.by[i]) > 1e-4) next[k] = Math.min(q.max, Math.max(q.min, h.v[k] + d[i] / h.by[i])); }); turn(next); };

  const hold = (l: Worded[], i: number) => { const x = l[i]; setPile(l.length > 1 ? l : []); setCur(i); setText(x.text); setLetters(x.letters); setColour(x.colour); setVals((all) => ({ ...all, [picked]: x.v })); }, ends = (x: Worded) => Math.min(total, x.v['o.from'] + x.v['o.long']);
  const lookAt = (x: Worded) => { engine.pause(); if (engine.clock.t < x.v['o.from'] || engine.clock.t >= ends(x)) engine.seek(Math.min(x.v['o.from'] + 0.6, (x.v['o.from'] + ends(x)) / 2)); };
  /** The next text begins at the place in the film that is shown, or once this one is over. Where neither leaves room, it stands under it. */
  const another = () => {
    const here = Math.min(engine.clock.t, total), a = v['o.from'], b = ends(live), at = b < total - 0.3 ? b : here > a + 0.3 && here < total - 0.3 ? here : -1, long = at < 0 ? total - a : total - at;
    const l = texts.map((x, i) => (i === cur && at >= 0 && at < b ? { ...x, v: { ...x.v, 'o.long': at - a } } : x)), next: Worded = { text: '', letters, colour, v: { ...v, 'o.from': at < 0 ? a : at, 'o.long': long, ...(at < 0 && { 'o.y': v['o.y'] > 0.2 ? v['o.y'] - 0.18 : v['o.y'] + 0.18 }) } }; hold([...l, next], l.length); if (at >= 0) lookAt(next); setTimeout(() => field.current?.focus(), 30);
  };
  const field = useRef<HTMLTextAreaElement>(null), setTime = (x: number, y: number) => { const s = Math.max(0, Math.min(x, total - 0.1)), e = Math.max(s + 0.1, Math.min(total, y)); turn({ 'o.from': s, 'o.long': e >= total - 0.02 ? 600 : e - s }); };
  const pickRatio = (n: number) => { setRatio(n); if (!n || !a) return; const s = a.w / a.h, w = Math.min(1, n / s), h = Math.min(1, s / n); turn({ 'o.l': (1 - w) / 2, 'o.t': (1 - h) / 2, 'o.w': w, 'o.h': h }); };
  const links = fresh?.files.map((f) => <button key={f.name} type="button" className="dl-link" onClick={() => triggerDownload(f.blob, f.name)}><Download size={15} /> {t('common.download', { name: f.name })} ({formatBytes(f.blob.size)})</button>), crowd = (fresh?.files.length ?? 0) > 2, styles = r.styles ?? {}, busy = part !== null, setSpan = (x: number, y: number) => setCut([Math.max(0, x), Math.min(total, y)]);
  const readLut = async (f?: File) => { if (!f) return; setErr(''); try { setLut(readCube(await f.text(), f.name.replace(/\.cube$/i, ''))); } catch (e) { console.warn(e); setErr(t('vid.bad-lut', { name: f.name })); } }, readLines = async (f?: File) => { if (!f) return; setErr(''); const s = await plain(f); if (!subtitles(`${s}\n`).length) { setErr(t('vid.bad-lines', { name: f.name })); return; } setText(s.replace(/\r/g, '').replace(/^\uFEFF/, '').trim()); };
  const Hand: React.FC<{ label: string; accept: string; note?: string; on: (f?: File) => void }> = ({ label, accept, note, on }) => <label className="btn-ghost vid-hand"><FileUp size={15} /> {label}{note && <small>{note}</small>}<input type="file" className="hide" accept={accept} onChange={(e) => { on(e.target.files?.[0]); e.target.value = ''; }} /></label>;

  return (
    <div className="field vid" style={{ gap: 12 }}>
      <DropZone accept={TAKES[of] + (pair && r.other && of !== 'photo-and-sound' ? `,${SECOND[r.other]}` : '')} multiple={pair} label={t(of === 'films' ? 'vid.drop-films' : of === 'gif' ? 'vid.drop-gif' : of === 'photos' ? 'vid.drop-photos' : of === 'photo-and-sound' ? 'vid.drop-still' : of === 'slides' ? 'sm.drop-slides' : 'vid.drop')} detail={a && total ? formatAudioTime(total) : undefined} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {opened.part !== null && <div className="vid-wait" role="status"><span>{t('vid.opening')}{opened.part > 0 && ` ${Math.round(opened.part * 100)}%`}</span><i style={{ width: `${opened.part * 100}%` }} />{opened.part > 0 && <button type="button" className="btn-ghost btn-sm" onClick={opened.stop}>{t('vid.cancel')}</button>}</div>}
      {of === 'gif' && a && !a.moving && <div className="notice">{t('vid.stands-still')}</div>}
      {many && <FileOrder files={order} onOrder={setOrder} />}
      {project && <div className="vid-stage"><div className={clear ? 'is-clear' : undefined}>
        <canvas ref={view} aria-label={t('common.preview')} data-drags={Array.isArray(r.drags) || r.drags === 'hue' || undefined} onPointerDown={down} onPointerMove={drag} onPointerUp={() => { held.current = null; }} onPointerCancel={() => { held.current = null; }} />
        {r.drags === 'crop' && a && <Frame v={v} shape={a.w / a.h} ratio={ratio} on={turn} />}
        {r.drags === 'part' && a && eye === null && !before && <Part engine={engine} v={v} path={path} a={a} on={place} />}
      </div></div>}
      {project && <Strip engine={engine} total={total} rows={rows} span={span} onSpan={setSpan} />}
      {project && r.tells && <ScopeSet {...seen} />}
      {eye !== null && <div className="vid-wait" role="status"><span>{t(r.watches ? 'vid.watching' : 'vid.following')} {Math.round(eye * 100)}%</span><i style={{ width: `${eye * 100}%` }} /><button type="button" className="btn-ghost btn-sm" onClick={unwatch}>{t('vid.cancel')}</button></div>}
      {project && r.watches && !shake && eye === null && <div className="row"><button type="button" className="btn-ghost" onClick={calm}><Scan size={15} /> {t('vid.watch-it')}</button></div>}
      {shake && project && <p className="vid-note">{t(zoom >= 1.59 ? 'vid.mirrored' : 'vid.larger', { percent: Math.round((zoom - 1) * 100) })}</p>}
      {project && r.drags === 'part' && <><p className="vid-note">{lost !== null ? t('vid.lost', { time: formatAudioTime(lost) }) : t(path ? 'vid.followed' : 'vid.mark-part')}</p>
        <div className="row"><button type="button" className="btn-ghost" disabled={eye !== null} onClick={trail}><Scan size={15} /> {t(path ? 'vid.follow-on' : 'vid.follow')}</button>{path && <button type="button" className="btn-ghost" disabled={eye !== null} onClick={() => { const b = boxOf(windowAt(path, engine.clock.t), a!); setPath(null); setLost(null); turn(b); }}><Undo2 size={15} /> {t('vid.stay-put')}</button>}</div></>}
      {(r.other || r.asks === 'lut' || r.asks === 'lines') && order.length > 0 && <div className="row">
        {r.other && (r.must || r.other === 'sound' || Math.round(v['o.back']) === 1) && <Hand label={t(r.other === 'sound' ? 'vid.pick-sound' : r.other === 'film' ? 'vid.pick-film' : 'vid.pick-picture')} accept={SECOND[r.other]} note={second?.name} on={(f) => f && intake?.add([f])} />}
        {r.asks === 'lut' && <Hand label={t('vid.pick-lut')} accept=".cube" note={lut?.name} on={(f) => void readLut(f)} />}
        {r.asks === 'lines' && <Hand label={t('vid.pick-lines')} accept=".srt,.vtt" note={lines.length ? t('vid.lines', { count: lines.length }) : undefined} on={(f) => void readLines(f)} />}
      </div>}
      {(r.asks === 'lines' || r.asks === 'text') && <>{texts.length > 1 && <div className="vid-styles" role="group" aria-label={t('q.txt.all')}>{texts.map((x, i) => <button key={i} type="button" className={`btn-ghost btn-sm vid-said${i === cur ? ' btn-ye' : ''}`} aria-pressed={i === cur} onClick={() => { if (i !== cur) { hold(texts, i); lookAt(texts[i]); } }}><span>{x.text.trim().split('\n')[0] || t('q.txt.n', { n: i + 1 })}</span><small>{formatAudioTime(x.v['o.from'])}</small></button>)}</div>}
        <label className="field"><span className="field-label">{t(r.asks === 'text' ? 'vid.your-text' : 'vid.subtitles')}</span><textarea ref={field} className="textarea" rows={r.asks === 'text' ? 2 : 5} value={text} placeholder={r.asks === 'lines' ? LINES : undefined} onChange={(e) => setText(e.target.value)} /></label>
        <div className="snd-styles vid-styles" role="group" aria-label={t('vid.style')}>{LETTERS.map((n) => <button key={n} type="button" className={`btn-ghost btn-sm${letters === n ? ' btn-ye' : ''}`} aria-pressed={letters === n} onClick={() => { setLetters(n); setColour(TEXT_STYLES.find((s) => s.name === n)!.style.color); }}>{word(t, n)}</button>)}</div></>}
      {r.asks === 'text' && project && <><div className="grid-3">
        <label className="field"><span className="field-label">{t('au.start', { time: formatAudioTime(Math.min(total, v['o.from'])) })}</span><input type="range" min={0} max={Math.max(0.1, total)} step={0.01} value={Math.min(total, v['o.from'])} onChange={(e) => { const x = Number(e.target.value), y = ends(live); setTime(Math.min(x, y - 0.1), y); engine.seek(Math.min(x, y - 0.1)); }} /></label>
        <label className="field"><span className="field-label">{t('au.end', { time: formatAudioTime(ends(live)) })}</span><input type="range" min={0} max={Math.max(0.1, total)} step={0.01} value={ends(live)} onChange={(e) => { const y = Math.max(Number(e.target.value), v['o.from'] + 0.1); setTime(v['o.from'], y); engine.seek(Math.max(v['o.from'], y - 0.05)); }} /></label></div>
        <div className="row"><button type="button" className="btn-ghost btn-sm" disabled={!text.trim()} onClick={another}><Plus size={15} /> {t('q.txt.more')}</button>{texts.length > 1 && <button type="button" className="btn-ghost btn-sm" onClick={() => { const l = texts.filter((_, i) => i !== cur); hold(l, Math.max(0, cur - 1)); lookAt(l[Math.max(0, cur - 1)]); }}><Trash2 size={15} /> {t('q.txt.drop')}</button>}</div></>}
      {r.pick && r.thumbs && project && <Thumbs engine={engine} clip={project.clips[0]} list={r.pick} on={picked} onPick={(n) => { setVals((all) => ({ ...all, [n]: { ...all[picked] } })); setPicked(n); }} />}
      {r.pick && !r.thumbs && <div className="field"><span className="field-label">{t('vid.effect')}</span><Select label={t('vid.effect')} value={picked} onChange={setPicked}>{r.pick.map((k) => <option key={k} value={k}>{word(t, effectOf(k)!.name)}</option>)}</Select></div>}
      {r.drags === 'crop' && <div className="vid-styles" role="group" aria-label={t('vid.shape')}>{RATIOS.map(([n, x]) => <button key={n} type="button" className={`btn-ghost btn-sm${ratio === x ? ' btn-ye' : ''}`} aria-pressed={ratio === x} onClick={() => pickRatio(x)}>{word(t, n)}</button>)}</div>}
      {Object.keys(styles).length > 0 && <div className="vid-styles" role="group" aria-label={t('vid.style')}>{Object.entries(styles).map(([n, s]) => <button key={n} type="button" className={`btn-ghost btn-sm${isOn(s) ? ' btn-ye' : ''}`} aria-pressed={isOn(s)} onClick={() => turn(loose ? s : { ...base, ...s })}>{word(t, n)}</button>)}</div>}
      {r === RECIPES.grade && <div className="grid-3"><Wheel name={t('vid.dark-parts')} id="lift" far={0.12} v={v} on={turn} /><Wheel name={t('vid.middle-tones')} id="gamma" far={0.4} v={v} on={turn} /><Wheel name={t('vid.light-parts')} id="gain" far={0.4} v={v} on={turn} /></div>}
      {(front.length > 0 || tinted) && <div className={front.length === 1 && !tinted ? 'field' : 'grid-3'}>{front.map(knob)}{tinted && <label className="field"><span className="field-label">{t('vid.colour')}</span><input type="color" value={colour} onChange={(e) => setColour(e.target.value)} /></label>}</div>}
      {span && project && <div className="grid-3">
        <label className="field"><span className="field-label">{t('au.start', { time: formatAudioTime(span[0]) })}</span><input type="range" min={0} max={Math.max(0.01, total)} step={0.01} value={span[0]} onChange={(e) => { const x = Math.min(Number(e.target.value), span[1] - 0.05); setSpan(x, span[1]); engine.seek(x); }} /></label>
        <label className="field"><span className="field-label">{t('au.end', { time: formatAudioTime(span[1]) })}</span><input type="range" min={0} max={Math.max(0.01, total)} step={0.01} value={span[1]} onChange={(e) => { const x = Math.max(Number(e.target.value), span[0] + 0.05); setSpan(span[0], x); engine.seek(x); }} /></label>
        <div className="row vid-ends"><button type="button" className="btn-ghost btn-sm" onClick={() => setSpan(Math.min(engine.clock.t, span[1] - 0.05), span[1])}>{t('vid.start-here')}</button><button type="button" className="btn-ghost btn-sm" onClick={() => setSpan(span[0], Math.max(engine.clock.t, span[0] + 0.05))}>{t('vid.end-here')}</button></div>
      </div>}
      {more.length > 0 && <div className="field"><button type="button" className="btn-ghost btn-sm vid-more" aria-expanded={open} onClick={() => setOpen(!open)}><ChevronDown size={15} /> {t('vid.more-settings')}</button>{open && <div className="grid-3">{more.map(knob)}</div>}</div>}
      {(kind === 'film' || kind === 'parts') && !clear && !r.tells && <div className="grid-3">
        <div className="field"><span className="field-label">{t('vid.save-as')}</span><Select label={t('vid.save-as')} value={w.ext} onChange={(ext) => setW({ ...w, ext })}><option value="mp4">MP4</option><option value="webm">WebM</option></Select></div>
        {!r.sized && <div className="field"><span className="field-label">{t('vid.quality')}</span><Select label={t('vid.quality')} value={w.q} onChange={(q) => setW({ ...w, q })}><option value="small">{t('vid.small-file')}</option><option value="good">{t('vid.good')}</option><option value="best">{t('vid.best')}</option></Select></div>}
        {r.writes && <><div className="field"><span className="field-label">{t('vid.size')}</span><Select label={t('vid.size')} value={w.short} onChange={(short) => setW({ ...w, short })}><option value={0}>{t('vid.as-it-is')}</option>{[2160, 1440, 1080, 720, 480, 360, 240].map((n) => <option key={n} value={n}>{`${n}p`}</option>)}</Select></div>
          <div className="field"><span className="field-label">{t('vid.pictures-a-second')}</span><Select label={t('vid.pictures-a-second')} value={w.fps} onChange={(fps) => setW({ ...w, fps })}><option value={0}>{t('vid.as-it-is')}</option>{[60, 50, 30, 25, 24, 15].map((n) => <option key={n} value={n}>{String(n)}</option>)}</Select></div></>}
      </div>}
      {r.before && project && <label className="row" style={{ fontWeight: 600 }}><input type="checkbox" checked={before} onChange={(e) => setBefore(e.target.checked)} /> {t('vid.see-original')}</label>}
      {project && !r.tells && <p className="vid-note">{missing || [`${size.w} × ${size.h}`, kind === 'frame' ? <Now key="now" engine={engine} /> : formatAudioTime(to - from), kind === 'frames' ? t('vid.pictures', { count }) : kind === 'parts' ? t('vid.parts-made', { count: parts.length }) : r.sized && (a?.file?.size ?? 0) > 0 && a!.file!.size <= v['o.mb'] * 1e6 ? t('vid.small-already', { size: formatBytes(a!.file!.size) }) : ''].filter(Boolean).map((x, i) => <React.Fragment key={i}>{i > 0 && ' · '}{x}</React.Fragment>)}</p>}
      {busy && <div className="vid-wait" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}><span>{t('vid.writing')} {Math.round(part * 100)}%</span><i style={{ width: `${part * 100}%` }} /></div>}
      {fresh?.note && <div className="notice warn">{fresh.note}</div>}
      {crowd && <div className="vid-files">{links}</div>}
      <div className="row">
        <button type="button" className="btn-ghost" disabled={!project} onClick={play}>{playing ? <Square size={15} /> : <Play size={15} />} {t(playing ? 'common.stop' : 'daw.play')}</button>
        <button type="button" className="btn" disabled={!project || busy || !!missing || eye !== null || (r.watches && !shake)} onClick={() => void (r.tells ? shot() : save())}>{busy ? `${Math.round(part * 100)}%` : t(r.tells ? 'snd.save-picture' : kind === 'frame' ? 'vid.save-frame' : 'vid.export')}</button>
        {busy && <button type="button" className="btn-ghost" onClick={halt}>{t('vid.cancel')}</button>}
        {!crowd && links}
        {fresh && fresh.files.length > 1 && <button type="button" className="btn-ghost" onClick={() => void zipped(fresh.files)}><Download size={15} /> {t('vid.all-zip')}</button>}
      </div>
    </div>
  );
};

/** The moment on the screen. */
const Now: React.FC<{ engine: Engine }> = ({ engine }) => <>{formatAudioTime(useSyncExternalStore(engine.clock.sub, engine.clock.get))}</>;
/** A GIF is made no larger than the film. */
const gifShort = (r: Recipe, v: Values, p: Project) => Math.min(r.makes === 'gif' || r.gif ? GIFS[Math.round(v['o.gif'])] : 480, finished(p).short);
/** The largest size that still looks good in so few bytes. */
function fitting(p: Project, bytes: number, seconds: number, fps: number): number { const bits = (bytes * 8) / Math.max(0.1, seconds) - 192_000, whole = finished(p).short; for (const s of [whole, 1440, 1080, 720, 540, 480, 360]) { if (s > whole) continue; const { w, h } = finished(p, s); if (bits / (w * h * fps) > 0.045) return s; } return Math.min(whole, 240); }
