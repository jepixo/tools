import { uid } from '../media/small';
import { BLANK, PLAIN, STAND, newClip, type Asset, type Clip, type Grade, type Live, type Project, type TextItem, type Way } from '../video/model';
import { emptyLike, freshName, type Line } from '../video/lines';
import type { ColourNode } from '../video/nodes';

/* A show is a project of the video studio in which nothing comes after anything else. Each of its timelines is a shot: whatever lies on it is there at once, and goes on for as long as the shot is on air. Some of them lie over every shot, such as names and logos. */

/** Longer than any show: a day. */
export const FOREVER = 86400;
export const WAY: Way = { kind: 'dissolve', long: 0.6 };
export const liveOf = (p: Project): Live => p.live ?? { over: [], way: WAY };
export const isOver = (p: Project, id: string) => !!p.live?.over.includes(id);
/** The shots, and what lies over them. */
export const shotsOf = (p: Project): Line[] => (p.lines ?? []).filter((l) => !isOver(p, l.id));
export const oversIn = (p: Project): Line[] => (p.live?.over ?? []).flatMap((id) => p.lines?.find((l) => l.id === id) ?? []);
export const lineOf = (p: Project, id: string) => p.lines?.find((l) => l.id === id);

const same = <T>(l: T[], on: (x: T) => T): T[] => { const out = l.map(on); return out.some((x, i) => x !== l[i]) ? out : l; };
const clipOn = (c: Clip): Clip => (c.over === 0 && c.to - c.from === FOREVER && c.speed === 1 && !c.enter && !c.fadeOut ? c : { ...c, over: 0, from: c.from, to: c.from + FOREVER, speed: 1, enter: undefined, fadeOut: 0 });
const textOn = (x: TextItem): TextItem => (x.start === 0 && x.duration === FOREVER ? x : { ...x, start: 0, duration: FOREVER });
/** Everything on it is there from the start and stays. */
export const lasting = (p: Project): Project => { const clips = same(p.clips, clipOn), texts = same(p.texts, textOn); return clips === p.clips && texts === p.texts && !p.audios.length ? p : { ...p, clips, texts, audios: [] }; };

/** Puts a show in order after any change: what lies on the main timeline goes into a shot, and there is always one. */
export function settled(p: Project): Project {
  let out = p; const { clips, texts, audios } = p;
  if (clips.length || texts.length || audios.length || !shotsOf(p).length) {
    const id = `shot-${p.lines?.length ?? 0}-${clips[0]?.id ?? texts[0]?.id ?? 'first'}`, name = freshName(p, 'Shot');
    out = { ...p, clips: [], texts: [], audios: [], whole: undefined, lines: [...(p.lines ?? []), { id, name, project: { ...emptyLike(p), clips, texts, ...(p.whole && { whole: p.whole }), ...(p.tracks && { tracks: p.tracks }) } }] };
  }
  // The shape of the picture is one for the whole show.
  const lines = same(out.lines!, (l) => { let q = lasting(l.project); if (q.aspect !== out.aspect || q.set !== out.set) q = { ...q, aspect: out.aspect, ...(out.set && { set: out.set }) }; return q === l.project ? l : { ...l, project: q }; });
  const live = liveOf(out), over = live.over.filter((id) => lines.some((l) => l.id === id)), kept = over.length === live.over.length ? live : { ...live, over };
  return lines === out.lines && kept === out.live ? out : { ...out, lines, live: kept };
}
/** Any project as a show. A film's clips become shots of their own. */
export const begun = (p: Project): Project => settled(p.live ? p : !p.lines && p.clips.length > 1 ? { ...p, clips: [], texts: [], audios: [], lines: p.clips.map((c, i) => ({ id: uid(), name: `Shot ${i + 1}`, project: { ...emptyLike(p), clips: [c], ...(i ? {} : { texts: p.texts }) } })) } : p);
export const EMPTY_SHOW = begun({ ...BLANK, aspect: '16:9' });

/** A source on a shot: over the whole picture if it is the first, else as a small one in a corner with depth. */
export const shown = (a: Asset, first: boolean, at = 0): Clip => ({ ...newClip(a), fill: true, over: 0, to: FOREVER, ...(!first && { fill: false, scale: 0.3, x: at % 2 ? -0.31 : 0.31, y: 0.29, deep: 0.4 }) });

/** Everything on a source that is about the source and not about its place. */
export const looksOf = (c?: Clip): Partial<Clip> => (c ? { grade: c.grade, nodes: c.nodes, comp: c.comp, nums: c.nums, drives: c.drives } : {});
export const clipOf = (p: Project, asset: string): Clip | undefined => p.lines?.flatMap((l) => l.project.clips).filter((c) => c.asset === asset).at(-1);
/** The same, on the shot. The small one in front throws a shadow. */
export const with_ = (p: Project, a: Asset, over: boolean, /** Where it was shown before. Its colours and effects come along. */ was?: Clip): Project => { const first = !p.clips.length && !over; return { ...p, clips: [...p.clips, { ...shown(a, first, p.clips.length - 1), ...looksOf(was) }], ...(!first && !p.stage && { stage: { ...STAND, near: 0, sway: 0 } }) }; };

/* ---------- From one shot to the next ---------- */
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const round = (a: number, b: number, p: number) => { let d = b - a; if (Math.abs(d) > 180) d -= Math.sign(d) * 360; return a + d * p; };
export const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const gradeMix = (a: Grade, b: Grade, p: number): Grade => Object.fromEntries(Object.keys(PLAIN).map((k) => [k, mix(a[k as keyof Grade], b[k as keyof Grade], p)])) as unknown as Grade;
/** Values of nodes that are in both graphs under the same name or in the same place go over smoothly. That is how a camera in a 3D scene flies from one shot to the next. */
function nodesMix(a: ColourNode[] | undefined, b: ColourNode[] | undefined, p: number): ColourNode[] | undefined {
  if (!a || !b || a === b) return p < 0.5 && !b ? a : b;
  const kin = (n: ColourNode, i: number) => a.find((x) => x.id === n.id) ?? (a[i] && a[i].op === n.op && a[i].fx === n.fx && a[i].kind === n.kind ? a[i] : undefined);
  return b.map((n, i) => { const o = kin(n, i); if (!o || o === n) return n; const v: Record<string, number> = { ...n.v }; for (const k of new Set([...Object.keys(o.v), ...Object.keys(n.v)])) { const x = o.v[k], y = n.v[k]; if (x !== undefined && y !== undefined) v[k] = mix(x, y, p); } return { ...n, v }; });
}
/** Which layer of `a` goes on as which of `b`: the same one, or else one with the same source. Texts go by their place in the list if they have the same words. */
export function pairs(a: Project, b: Project): Map<string, string> {
  const out = new Map<string, string>(), had = new Set<string>(), put = (x: { id: string }, y?: { id: string }) => { if (y && !had.has(y.id) && !out.has(x.id)) { out.set(x.id, y.id); had.add(y.id); } };
  for (const x of b.clips) put(x, a.clips.find((y) => y.id === x.id)); for (const x of b.clips) put(x, a.clips.find((y) => y.asset === x.asset && !had.has(y.id)));
  for (const x of b.texts) put(x, a.texts.find((y) => y.id === x.id)); for (const x of b.texts) put(x, a.texts.find((y) => y.text === x.text && !had.has(y.id))); return out;
}
/** Whether two shots have anything in common that can move from its place in one to its place in the other. */
export const moves = (a: Project, b: Project) => pairs(a, b).size > 0;
/** The picture on the way from one shot to the other. What is in both moves, what is in one of them comes or goes. */
export function between(a: Project, b: Project, p: number): Project {
  const kin = pairs(a, b), gone = new Set(kin.values()), k = ease(p), whole = (c?: Clip) => !!c && c.fill && c.scale >= 1 && c.opacity >= 1 && !c.rotation && Math.abs(c.x) < 0.01 && Math.abs(c.y) < 0.01 && !c.nodes, met = b.clips.filter((c) => kin.has(c.id));
  // What grows over the whole picture covers the rest, and what shrinks away from it uncovers the rest. So there the rest only has to be behind it, and nothing fades through black.
  const covers = met.some(whole), bares = met.some((c) => whole(a.clips.find((x) => x.id === kin.get(c.id)))), out = covers ? Math.min(1, (1 - k) / 0.06) : Math.max(0, 1 - k * 1.8), come = Math.max(0, (k - 0.45) / 0.55), under = bares ? b.clips.findIndex((c) => kin.has(c.id)) : 0;
  const calm = <T extends Clip | TextItem>(x: T): T => ('text' in x ? { ...x, motion: 'none', show: x.show && { loop: x.show.loop } } : { ...x, fadeIn: 0 });
  const clips = [...a.clips.filter((c) => !gone.has(c.id)).map((c) => calm({ ...c, opacity: c.opacity * out })), ...b.clips.map((c, i): Clip => {
    const o = kin.has(c.id) ? a.clips.find((x) => x.id === kin.get(c.id)) : undefined; if (!o) return i < under ? calm(c) : calm({ ...c, opacity: c.opacity * come, scale: c.scale * mix(0.86, 1, come) });
    // One that fills the picture and one that fits into it are not the same size at the same scale, so the change of kind waits for the middle.
    return calm({ ...c, id: c.id, x: mix(o.x, c.x, k), y: mix(o.y, c.y, k), scale: mix(o.scale, c.scale, k), rotation: round(o.rotation, c.rotation, k), opacity: mix(o.opacity, c.opacity, k), deep: mix(o.deep ?? 0, c.deep ?? 0, k), grade: gradeMix(o.grade, c.grade, k), nodes: nodesMix(o.nodes, c.nodes, k), fill: k < 0.5 ? o.fill : c.fill });
  })];
  const texts = [...a.texts.filter((x) => !gone.has(x.id)).map((x) => calm({ ...x, opacity: (x.opacity ?? 1) * out })), ...b.texts.map((x): TextItem => {
    const o = kin.has(x.id) ? a.texts.find((y) => y.id === kin.get(x.id)) : undefined; if (!o) return calm({ ...x, opacity: (x.opacity ?? 1) * come });
    return calm({ ...x, x: mix(o.x, x.x, k), y: mix(o.y, x.y, k), size: mix(o.size, x.size, k), rotation: round(o.rotation, x.rotation, k), opacity: mix(o.opacity ?? 1, x.opacity ?? 1, k), deep: mix(o.deep ?? 0, x.deep ?? 0, k) });
  })];
  const s = a.stage ?? (b.stage && { ...b.stage, sway: 0, shade: 0, near: 0 }), t = b.stage ?? (a.stage && { ...a.stage, sway: 0, shade: 0, near: 0 });
  return { ...b, clips, texts, whole: k < 0.5 ? a.whole : b.whole, back: k < 0.5 ? a.back : b.back, stage: s && t && { x: mix(s.x, t.x, k), y: mix(s.y, t.y, k), near: mix(s.near, t.near, k), sway: mix(s.sway, t.sway, k), pace: t.pace, shade: mix(s.shade, t.shade, k) } };
}

/** The one source that is all there is to see, just as it comes. It can go to the graphics card straight away, and nothing has to be drawn. */
export function bare(p: Project): Clip | undefined {
  const seen = p.clips.filter((c) => c.opacity > 0), c = seen[0]; if (seen.length !== 1 || p.texts.length || p.back === 'blur' || p.whole?.nodes?.length || p.whole?.comp?.length) return undefined;
  return !c.nodes && !c.comp && !c.keys && !c.fns && !c.drives && !c.mix && !c.fadeIn && c.opacity === 1 && c.scale === 1 && !c.x && !c.y && !c.rotation && !c.flipX && !c.flipY && !(p.stage && c.deep) && (Object.keys(PLAIN) as (keyof Grade)[]).every((k) => c.grade[k] === PLAIN[k]) ? c : undefined;
}
/** How long the longest movement of its words takes to come in or to leave. */
export const enters = (p: Project) => Math.max(0.35, ...p.texts.map((x) => (x.motion !== 'none' ? 0.6 : x.show?.in?.long ?? 0)), ...p.clips.map((c) => c.fadeIn));
export const leaves = (p: Project) => Math.max(0.35, ...p.texts.map((x) => x.show?.out?.long ?? 0));
/** The same on its way out from `t` on. */
export const leaving = (p: Project, t: number): Project => { const long = leaves(p); return { ...p, clips: p.clips.map((c) => ({ ...c, to: c.from + t + long, fadeOut: long })), texts: p.texts.map((x) => ({ ...x, duration: t + long, ...(!x.show?.out && { keys: { ...x.keys, opacity: [{ t, v: x.opacity ?? 1 }, { t: t + long, v: 0 }] } }) })) }; };
/** Whether it looks the same from one picture to the next once it has come in, so that it need not be drawn over and over. */
export const rests = (p: Project, moving: (asset: string) => boolean) => !p.clips.some((c) => c.nodes || c.comp || c.fns || c.keys || moving(c.asset)) && !p.texts.some((x) => x.nodes || x.comp || x.fns || x.keys || x.show?.loop || x.runs || x.text.includes('=')) && !(p.stage && p.stage.sway && [...p.clips, ...p.texts].some((x) => x.deep)) && !p.whole;

/* ---------- Ready-made titles ---------- */
const word = (text: string, p: Partial<TextItem>): TextItem => ({ id: uid(), text, start: 0, duration: FOREVER, font: 'Lexend', color: '#ffffff', box: '', outline: '', align: 'left', motion: 'none', x: 0, y: 0, rotation: 0, size: 40, weight: 600, line: 1.15, ...p });
const come = (id: string, long = 0.6, by: 'letter' | 'word' | 'line' | 'whole' = 'whole', gap = 0) => ({ in: { id, long, by, gap }, out: { id, long: long * 0.7, by, gap } });
const plate = (color: string, more: Partial<NonNullable<NonNullable<TextItem['styles']>['plate']>> = {}) => ({ plate: { color, x: 0.5, y: 0.26, round: 0.18, ...more } });
const deepWords = (color: string) => ({ deep: { color, x: 0.05, y: 0.07 }, bevel: { size: 0.03, amount: 0.5, angle: -60 } });
export interface Title { id: string; name: string; make: () => Partial<Project> }
/** Each is made of plain texts at different depths, so every word, colour and place can be changed. */
const flat = (sway: number, shade = 0.6) => ({ ...STAND, near: 0, sway, shade });
export const TITLES: Title[] = [
  { id: 'name', name: 'Name', make: () => ({ stage: flat(0.25), texts: [word('Your name', { hold: 'left', x: -0.43, y: 0.27, size: 52, deep: 0.55, styles: plate('#E03131'), show: come('left', 0.6) }), word('What you do', { hold: 'left', x: -0.41, y: 0.385, size: 29, weight: 500, color: '#1f1f1f', deep: 0.3, styles: plate('#ffffff'), show: come('left', 0.8) })] }) },
  { id: 'title', name: '3D title', make: () => ({ stage: flat(0.7, 0.75), texts: [word('GOING LIVE', { align: 'center', weight: 800, size: 118, letter: 0.01, y: -0.04, deep: 0.8, color: '#ffffff', styles: deepWords('#E03131'), show: come('pop-letters', 0.9, 'letter', 0.6) }), word('Starts in a moment', { align: 'center', y: 0.12, size: 36, deep: 0.3, show: come('fade', 0.7) })] }) },
  { id: 'news', name: 'Headline', make: () => ({ stage: flat(0.15), texts: [word('BREAKING', { hold: 'left', x: -0.43, y: 0.29, size: 28, weight: 800, deep: 0.6, styles: plate('#F2AA00', { round: 0 }), color: '#1f1f1f', show: come('drop', 0.5) }), word('Write what is happening here', { hold: 'left', x: -0.43, y: 0.385, size: 44, deep: 0.35, styles: plate('#1f1f1f', { round: 0 }), show: come('left', 0.7) })] }) },
  { id: 'score', name: 'Score', make: () => ({ stage: flat(0.12), texts: [word('HOME', { hold: 'right', x: -0.335, y: -0.4, size: 28, deep: 0.25, styles: plate('#1f1f1f', { round: 0, y: 0.32 }) }), word('0', { align: 'center', x: -0.285, y: -0.4, size: 40, weight: 800, deep: 0.5, styles: plate('#E03131', { round: 0, x: 0.34, y: 0.1 }) }), word('0', { align: 'center', x: -0.235, y: -0.4, size: 40, weight: 800, deep: 0.5, styles: plate('#3FC8FF', { round: 0, x: 0.34, y: 0.1 }), color: '#1f1f1f' }), word('AWAY', { hold: 'left', x: -0.185, y: -0.4, size: 28, deep: 0.25, styles: plate('#1f1f1f', { round: 0, y: 0.32 }) })] }) },
  { id: 'tag', name: 'Corner tag', make: () => ({ stage: flat(0.2), texts: [word('LIVE', { hold: 'right', x: 0.45, y: -0.41, size: 28, weight: 800, letter: 0.06, deep: 0.4, styles: plate('#E03131', { round: 0.5 }), show: come('pop', 0.5) })] }) },
  { id: 'count', name: 'Countdown', make: () => ({ stage: flat(0.4, 0.75), texts: [word('Starting in', { align: 'center', y: -0.14, size: 36, deep: 0.2 }), word('5:00', { runs: 'down', align: 'center', weight: 800, size: 150, y: 0.03, deep: 0.7, styles: deepWords('#1a7fb0') })] }) },
  { id: 'clock', name: 'Clock', make: () => ({ stage: flat(0.2), texts: [word('12:00', { runs: 'now', hold: 'right', x: 0.45, y: 0.41, size: 36, weight: 700, deep: 0.35, styles: plate('#1f1f1f') })] }) },
  { id: 'own', name: 'Empty', make: () => ({ texts: [] }) },
];
/** A title as a line that lies over the shots. */
export const titled = (p: Project, t: Title): Line => ({ id: uid(), name: freshName(p, t.name), project: { ...emptyLike(p), back: 'none', ...t.make() } });
/** Times that run by themselves: down from what is written, up from it, or the time of day. `t` is how long it has been on. */
export const dated = (p: Project, t: number, now = new Date()): Project => {
  const texts = same(p.texts, (x) => { if (!x.runs) return x; if (x.runs === 'now') return { ...x, text: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` }; const l = x.text.split(':').map((v) => parseInt(v, 10) || 0), at = l.reduce((a, v) => a * 60 + v, 0), s = Math.max(0, x.runs === 'down' ? Math.ceil(at - t) : Math.floor(at + t)), two = (v: number) => String(v).padStart(2, '0'); return { ...x, text: `${s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}` : Math.floor(s / 60)}:${two(s % 60)}` }; });
  return texts === p.texts ? p : { ...p, texts };
};
