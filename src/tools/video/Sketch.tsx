import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { IconBrush } from '@tabler/icons-react';
import { addCanvas } from '../../studio/assets';
import { withBoards } from '../../studio/boards';
import { isPaint } from '../../studio/brush';
import { copy, duplicate, hasClip, order, paste, selectAll } from '../../studio/commands';
import { loadFonts } from '../../studio/fonts';
import { openFiles, pristine } from '../../studio/io/files';
import { make, moveBy, setBox, type Doc } from '../../studio/model';
import { intoFrame } from '../../studio/ops';
import { onTime, pause, play, seek } from '../../studio/play';
import { fitPage, keepClear } from '../../studio/Stage';
import { edit, fresh, get, mark, newDoc, open, patch, rebase, redo, redraw, remove, set, setPage, subscribe, timeline, undo, useStudio as useFile } from '../../studio/store';
import { TIME, moment, poseDoc } from '../../studio/time';
import { toast, withToast } from '../../ui';
import { decodeImageToCanvas } from '../../utils/imageCodecs';
import { ImageContext, type ImageApi } from '../image/studio/context';
import { shelf, useBridge } from '../image/studio/bridge';
import { KINDS_OF } from '../image/studio/kinds';
import { EDITORS } from '../image/studio/spaces';
import { KEYED } from '../image/studio/tools';
import { uid } from '../media/kit';
import type { PaneProps } from '../media/panes';
import { facts, pageOf, picturesOf } from './design';
import { apply, under as within } from '../media/merge';
import { others, tell, useDrawing } from './drawing';
import { inside, still, type Asset, type Clip, type Design } from './model';
import { StudioContext, useStudio } from './studio';
import '../../studio/studio.css';
import '../media/tree.css';
import '../image/studio/image.css';

/* The canvas, the brushes and the layers of the Image Studio on a design in a video. The open file of that studio is the design itself: what is drawn there is in the video a moment later. */

const KIND = KINDS_OF.image;
/** A see-through page as large as the video, that moves. */
export function blank(w: number, h: number, fps: number, name: string): Asset {
  const page = make.page(w, h, 'Page 1', { bg: null, margin: 0, time: { ...TIME, len: 5, fps: Math.min(60, Math.max(1, Math.round(fps))), loop: true } }), design: Design = { doc: withBoards(newDoc(name, [page])), page: page.id };
  return { id: uid(), name, kind: 'image', url: '', duration: 0, w, h, design, ...facts(design) };
}

/** Pictures of the other designs, which the open one must not throw away as unused. */
const kept = new Set<string>();
const guard = (list: Asset[], before: Doc, but: Doc) => { kept.forEach((id) => fresh.delete(id)); kept.clear(); const docs = new Set(list.flatMap((a) => (!a.design || a.design.doc.id === but.id ? [] : [a.design.doc.id === before.id ? before : a.design.doc]))); docs.forEach((d) => picturesOf(d).forEach((p) => { if (!fresh.has(p.id)) { fresh.add(p.id); kept.add(p.id); } })); };
/** Every version that came from here. One of them coming back is no reason to open it again. */
const mine = new WeakSet<Doc>();
const typing = (e: Event) => !!(e.target as Element | null)?.closest?.('input:not([type=range]),textarea,select,dialog,[contenteditable]');

/** Files that become layers of their own in the video: a PDF, or a saved project. */
const WHOLE = /\.(pdf|jpxo|jpxvideo|jpxaudio)$/i;
/** Puts files on the page that is open. The drawing always stays the same file, or the video would lose sight of it. */
async function added(l: File[], at?: { x: number; y: number }) {
  const { doc, page } = get(), had = new Set(doc.pages.map((p) => p.id)), fold = mark(); if (pristine()) set({ past: 1 }); // An empty file would be swapped for the picture.
  try { await openFiles(l, async () => null, at); } finally {
    const more = get().doc.pages.filter((p) => !had.has(p.id)); if (!more.length) { if (get().doc === doc) set({ past: get().past && timeline().now }); } else {
      const { nodes, w, h, bg } = more.find((p) => !p.loose && p.nodes.length) ?? more[0], g = make.group([...(bg ? [make.rect({ x: 0, y: 0, w, h }, { fill: bg, name: 'Background' })] : []), ...nodes], l[0].name.replace(/\.[^.]+$/, ''));
      edit((d) => ({ ...setPage({ ...d, pages: d.pages.filter((p) => had.has(p.id)) }, page, (p) => { const k = Math.min(1, (p.w * 0.9) / g.w, (p.h * 0.9) / g.h), c = at ?? { x: p.w / 2, y: p.h / 2 }; return nodes.length ? { ...p, nodes: [...p.nodes, setBox(g, { x: c.x - (g.w * k) / 2, y: c.y - (g.h * k) / 2, w: g.w * k, h: g.h * k })] } : p; }), boards: doc.boards }), '', { page, sel: [g.id] });
      if (more.filter((p) => !p.loose).length > 1) toast('Only the first page is in the drawing. Drop the file on the timeline to get them all.', 'info', 6000);
    } fold();
  }
}

/** Holds the design that is open, for all the panels at once. */
export const DrawHost: React.FC<{ onAssets: (fn: (l: Asset[]) => Asset[]) => void }> = ({ onAssets }) => {
  const s = useStudio(), { engine, compact, theme } = s, pic = useRef<HTMLInputElement>(null), one = useRef<HTMLInputElement>(null), into = useRef(''), held = useRef(''), openId = useRef(''), now = useRef(s); now.current = s;
  const show = (kind: string, opt?: Record<string, unknown>, calm?: boolean) => { const id = `d.${kind === 'layers' ? 'outliner' : kind}`; if (!(compact && calm)) now.current.show(id, opt, calm); };
  const files = (l: File[], at?: { x: number; y: number }) => void withToast('Opening…', 'Opened', 'That file could not be opened', async () => { const own = l.filter((f) => WHOLE.test(f.name)), rest = l.filter((f) => !own.includes(f)); if (own.length) await now.current.take(own, true); if (rest.length) await added(rest, at); });
  const api = useMemo<ImageApi>(() => ({
    kind: KIND, base: KIND.tools, sign: () => undefined, compact, lying: false, full: false, setFull: () => undefined, show, pictures: () => pic.current?.click(), give: () => undefined, replace: (id) => { into.current = id; one.current?.click(); }, files, open: () => pic.current?.click(), fresh: () => undefined, extra: { carry: () => undefined },
    under: (g, p) => {
      const { project, byId } = now.current, c = project.clips.find((x) => x.id === held.current), d = c && byId.get(c.asset)?.design, its = c && inside(project, { kind: 'clip', id: c.id }), film = engine.below; if (!c || d?.page !== p.id || !its || !film) return false;
      const v = still(c, its.of(engine.clock.t), true) as Clip, { width: W, height: H } = film, k = (v.fill ? Math.max : Math.min)(W / p.w, H / p.h) * v.scale; if (!(k > 1e-4)) return false;
      g.translate(p.w / 2, p.h / 2); g.scale((v.flipX ? -1 : 1) / k, (v.flipY ? -1 : 1) / k); g.rotate((-v.rotation * Math.PI) / 180); g.translate(-(W / 2 + v.x * W), -(H / 2 + v.y * H)); g.drawImage(film, 0, 0); return true;
    },
  }), [compact, engine]); // eslint-disable-line react-hooks/exhaustive-deps
  const studio = useBridge({ theme, compact, show, browse: () => pic.current?.click() });

  /* ---------- which design is open ---------- */
  const paper = useDrawing((d) => d.paper), { clips } = s.project, designOf = (c?: Clip) => (c ? s.byId.get(c.asset)?.design : undefined), chosen = s.sel?.kind === 'clip' ? clips.find((c) => c.id === s.sel!.id) : undefined;
  const under = () => { const t = engine.clock.t, l = clips.filter((c) => designOf(c)), on = l.filter((c) => { const x = inside(s.project, { kind: 'clip', id: c.id }); return x && t >= x.from && t < x.to; }); return on.find((c) => c.over !== undefined) ?? on[0] ?? l[0]; };
  const sheet = paper && (!designOf(chosen) || chosen!.id === paper.layer) ? s.byId.get(paper.asset)?.design : undefined, clip = sheet ? undefined : designOf(chosen) ? chosen! : clips.find((c) => c.id === held.current && designOf(c)) ?? under(), design = sheet ? { ...sheet, page: paper!.page } : designOf(clip), it = sheet ? `paper ${paper!.asset}` : clip?.id ?? '', on = useRef(''); on.current = design ? it : '';
  const send = useRef(() => undefined as void), late = useRef(0), soon = useRef(0);
  send.current = () => {
    clearTimeout(late.current); late.current = 0; const { doc, saved } = get(); if (saved || doc.id !== openId.current) return; mine.add(doc); set({ saved: true });
    onAssets((l) => l.map((a) => { if (a.design?.doc.id !== doc.id) return a; const d = { doc, page: a.design.page }, p = pageOf(d); return p ? { ...a, design: d, w: p.w, h: p.h, run: p.time?.len } : doc.boards?.some((b) => b.kind === 'pattern') ? { ...a, design: d } : a; }));
    clearTimeout(soon.current); soon.current = window.setTimeout(() => onAssets((l) => l.map((a) => (a.design?.doc.id === doc.id && pageOf(a.design) ? { ...a, ...facts(a.design) } : a))), 700);
  };
  useEffect(() => { void loadFonts(); keepClear(0); const off = subscribe(() => { if (!get().saved && !late.current && get().doc.id === openId.current) late.current = window.setTimeout(() => send.current(), 120); }); return () => { off(); send.current(); keepClear(76); engine.split = ''; tell({ clip: '', studio: undefined, api: undefined, past: 0, future: 0, key: () => false }); }; }, [engine]);

  // What others change in the open design goes into every step of undo too, so that undoing only takes back what was done here.
  useEffect(() => { const was = { ...others }; others.mine = (d) => { if (d.id === openId.current) mine.add(d); }; others.put = (ops) => { if (get().doc.id !== openId.current) return; const l = within(ops, 'designs', openId.current, 'doc'); if (l.length) quiet(() => rebase((d) => poseDoc(apply(d, l)))); }; return () => { Object.assign(others, was); }; }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- one moment for both ---------- */
  const busy = useRef(false), quiet = (f: () => void) => { const was = busy.current; busy.current = true; try { f(); } finally { busy.current = was; } };
  /** Where the page is when the video is at `t`, and the other way round. The round of a loop it is in stays the same. */
  const its = () => { const p = get().doc.pages.find((x) => x.id === get().page), x = inside(now.current.project, { kind: 'clip', id: held.current }); return p?.time && x && get().doc.id === openId.current ? { ...x, time: p.time } : undefined; };
  /** It was the video that made the page play. */
  const led = useRef(false);
  const follow = useRef(() => undefined as void); follow.current = () => {
    const x = its(); if (!x || busy.current) return; const { t } = engine.clock, { len, loop } = x.time, raw = x.of(t), k = loop && len > 0 ? raw % len : Math.min(raw, len);
    quiet(() => { if (engine.playing) { if (t < x.from || t >= x.to || (!loop && raw >= len)) { pause(); return; } led.current = true; if (!moment.playing) play(); moment.live = k; } else if (led.current) { led.current = false; pause(); seek(k); } else if (moment.playing) { /* The playhead of the film was taken by hand. */ pause(); seek(k); } else if (Math.abs(moment.t - k) > 1e-4) seek(k); });
  };
  useEffect(() => {
    const a = engine.clock.sub(() => follow.current());
    const b = onTime(() => {
      if (busy.current || engine.playing || led.current) return; const x = its(); if (!x) return; const { len, loop, fps } = x.time, raw = x.of(engine.clock.t), k = moment.playing ? moment.live : moment.t, t = Math.min(x.to - 1e-3, Math.max(x.from, x.at((loop && len > 0 ? Math.floor(raw / len + 1e-6) * len : 0) + k)));
      if (Math.abs(t - engine.clock.t) > 0.5 / fps) quiet(() => engine.seek(t));
    });
    const c = engine.watch(() => { if (held.current && !moment.playing) redraw(); });
    const d = (e: PointerEvent) => { if (engine.playing && (e.target as Element | null)?.closest?.('.im-room .stage')) engine.pause(); }; window.addEventListener('pointerdown', d, true);
    return () => { a(); b(); c(); window.removeEventListener('pointerdown', d, true); };
  }, [engine]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!s.playing) follow.current(); }, [s.playing, s.project]);

  /* ---------- opening it ---------- */
  useLayoutEffect(() => {
    if (!it || !design) { send.current(); held.current = ''; engine.split = ''; tell({ clip: '' }); return; }
    held.current = clip?.id ?? ''; const { doc } = design; if (doc.id !== openId.current || get().doc.id !== doc.id || !(mine.has(doc) || doc === get().doc)) {
      send.current(); guard(s.assets, get().doc, doc);
      const { tool, brush, color, color2 } = get(); openId.current = doc.id; mine.add(doc); quiet(() => { open(doc.boards ? doc : withBoards(doc), KIND.id); set({ page: design.page, tool, brush, color, color2 }); }); requestAnimationFrame(() => fitPage());
    } else if (get().page !== design.page) { quiet(() => set({ page: design.page, sel: [], mask: null })); requestAnimationFrame(() => fitPage()); }
    const under_ = clip?.id ?? ''; if (engine.split !== under_) { engine.split = under_; if (!engine.playing) engine.draw(); } tell({ clip: it }); follow.current();
  }, [it, design?.doc, design?.page]); // eslint-disable-line react-hooks/exhaustive-deps

  const past = useFile((g) => g.past), future = useFile((g) => g.future), key = useRef((e: KeyboardEvent): boolean => {
    if (typing(e) || e.altKey || !on.current) return false; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(), g = get(), paint = isPaint(g.tool), go = (f: () => unknown) => { f(); return true; };
    if (c) return k === 'z' ? go(e.shiftKey ? redo : undo) : k === 'y' ? go(redo) : k === 'd' ? go(duplicate) : k === 'a' ? go(selectAll) : k === 'c' && g.sel.length ? go(copy) : k === 'v' && hasClip() ? go(paste) : false;
    if (k === 'delete' || k === 'backspace') return go(() => { if (g.mask) { patch([g.mask], { mask: undefined }); set({ mask: null }); } else remove(); });
    if (k === 'escape') return go(() => { if (g.mask) set({ mask: null, tool: 'select' }); else if (g.tool !== 'select') set({ tool: 'select' }); else set({ sel: [] }); });
    if (k === '[' || k === ']') return go(() => (paint ? set({ brush: { ...g.brush, size: Math.max(1, Math.min(2000, Math.round(g.brush.size * (k === ']' ? 1.18 : 0.85) + (k === ']' ? 0.6 : -0.4)))) } }) : order(k === ']' ? 'forward' : 'backward')));
    const a = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (a) return !!g.sel.length && !(e.target as Element).closest?.('[role=slider],[role=separator],[role=tab],[role=radio]') && go(() => { const m = e.shiftKey ? 10 : 1; patch(g.sel, (n) => (n.locked ? n : moveBy(n, a[0] * m, a[1] * m)), 'nudge'); });
    if (e.repeat || e.shiftKey) return false; if (k === 'x') return go(() => set({ color: g.color2, color2: g.color })); const t = KEYED[k]; return !!t && go(() => set({ tool: t }));
  });
  // The panels take what is new here, the rest of the studio only what it needs.
  useLayoutEffect(() => { tell({ studio, api, past, future, undo, redo, key: key.current }); });
  return <><input ref={pic} type="file" multiple hidden accept="image/*,.svg,.psd,.tif,.tiff,.heic,.heif" onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) files(f); }} />
    <input ref={one} type="file" hidden accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void decodeImageToCanvas(f).then((c) => { const a = addCanvas(c, f.name.replace(/\.[^.]+$/, '')); shelf.ids.unshift(a.id); intoFrame(into.current, a.id); }).catch(() => toast('That picture could not be opened', 'bad')); }} /></>;
};

/** One panel of the image studio, given the design that is open. */
const Part: React.FC<PaneProps & { kind: string; head?: boolean }> = ({ kind, head, ...p }) => {
  const clip = useDrawing((d) => d.clip), studio = useDrawing((d) => d.studio), api = useDrawing((d) => d.api), v = useStudio(), E = EDITORS[kind], On = head ? E.Head : E.Body;
  if (!clip || !studio || !api) return head ? null : <div className="ms-note dr-none"><p>{kind === 'canvas' ? 'Draw on top of the video, or on a clip that is a drawing.' : 'Nothing is being drawn yet.'}</p><button type="button" className="ms-btn is-main" onClick={v.draw}><IconBrush size={18} />New drawing</button></div>;
  return On ? <StudioContext.Provider value={studio}><ImageContext.Provider value={api}><On {...p} /></ImageContext.Provider></StudioContext.Provider> : null;
};
export default Part;
