import React, { useMemo } from 'react';
import { wordOfDial } from './mesh/words';
import { Channels, type Change, type Folds } from '../media/Channels';
import type { Key, Lane } from '../media/keys';
import { useClock } from '../media/kit';
import { effectOf } from './effects';
import { firm } from './graph';
import { AUDIO_DIALS, CLIP_DIALS, GRADE_DIALS, TEXT_DIALS, dialOf, inside, layerOf, listOf, type Clip, said, valueOf, type Dial, type Selection } from './model';
import { DETAIL, HDR, WARP, KEYER, LUTMIX, MIX, MIXER, NODE_DIALS, OP_DIALS, PRIMARY, ROTO_IDS, SOURCE_DIALS, WINDOW, joins, labelOf, named, nodeDial, partsOf, restOf, shapeAt, type ColourNode, type CurveId, type FormId, type Shape } from './nodes';
import { shadeDials } from './shaders';
import { numOf } from './numbers';
import { bake, feedOf, nameOf } from './sockets';
import { useStudio, type Studio } from './studio';

const CURVES: [CurveId, string][] = [['y', 'Light curve'], ['r', 'Red curve'], ['g', 'Green curve'], ['b', 'Blue curve'], ['hh', 'Hue to hue'], ['hs', 'Hue to saturation'], ['hl', 'Hue to light'], ['ls', 'Light to saturation'], ['ss', 'Saturation to saturation'], ['sl', 'Saturation to light']];
const PARTS: [string, Dial[]][] = [['Wheels', NODE_DIALS.filter((d) => /^(lift|gamma|gain|offset)\./.test(d.id))], ['Log wheels', NODE_DIALS.filter((d) => /^(low|mid|high|split)\./.test(d.id))], ['HDR wheels', HDR], ['Colour warper', WARP], ['Primaries', PRIMARY], ['Mixer', MIXER], ['Blur and grain', DETAIL], ['Colour mask', KEYER], ['Window', WINDOW]];

/** Every slider of a clip, a text or a sound, as curves. Of the colour nodes only what was changed, and `also`. With `all`, everything that can move, sorted into groups in groups. */
export function lanesOf(s: Studio, sel: Selection, also = '', all = false, /** Only these nodes, with everything they have. */ only?: Set<string>): Lane[] {
  const its = inside(s.project, sel), film = its && 'grade' in its.item && s.byId.get(its.item.asset)?.kind === 'video'; if (!its || !sel) return []; const { item } = its;
  const fedBy = (id: string): Lane['fed'] => { const n = feedOf(item, id); return n && { name: nameOf(n, (item as Clip).nums!), off: () => s.feed(sel.id, id), bake: () => bake(s, sel, dialOf(item, id)) }; };
  const lane = (d: Dial, path: string[]): Lane => ({ id: d.id, name: wordOfDial(d.id, d.name), group: path.length > 2 ? path[1] : path.at(-1) ?? '', path, min: d.min, max: d.max, scale: d.scale, keys: item.keys?.[d.id] ?? [], fns: item.fns?.[d.id] ?? [], base: valueOf(item, d.id), fed: fedBy(d.id), show: (v) => said(d, v), at: its.at, of: its.of, from: its.from, to: its.to });
  const textDials = 'sticker' in item && item.sticker ? TEXT_DIALS.filter((d) => d.id !== 'letter' && d.id !== 'line') : TEXT_DIALS;
  if (sel.kind === 'text' && !('nodes' in item && item.nodes)) return textDials.map((d) => lane(d, [])); if (sel.kind === 'audio') return AUDIO_DIALS.map((d) => lane(d, []));
  const words = 'text' in item, all4 = sel.kind === 'whole', out: Lane[] = all4 ? [] : words ? textDials.map((d) => lane(d, ['Text'])) : [...CLIP_DIALS.filter((d) => d.id !== 'volume' || film).map((d) => lane(d, ['Clip'])), ...GRADE_DIALS.map((d) => lane(d, ['Colour', 'Adjust']))], names = new Set<string>();
  { const list = firm(listOf(item as Clip, 'nodes')); if (only) out.length = 0; for (const n of list) {
    if (only && !only.has(n.id)) continue;
    let name = labelOf(n, list, s.byId); const no = list.filter((x) => !joins(x)).indexOf(n) + 1; if (no && name !== `Node ${no}`) name = `${no} ${name}`; for (let i = 2, was = name; names.has(name); i++) name = `${was} ${i}`; names.add(name); if (n.kind === 'masks') continue;
    const home = [all4 ? 'Whole video' : 'Nodes', name], e = effectOf(n.fx), put = (l: Dial[], part: string | null, on: boolean) => l.forEach((d) => { const id = named(n.id, d.id); if (all ? on || d.id in n.v || item.keys?.[id] || item.fns?.[id] : d.id in n.v || item.keys?.[id] || item.fns?.[id] || id === also) out.push(lane(nodeDial(id), part ? [...home, part] : home)); });
    if (n.kind === 'shade') { put(shadeDials(n.op), null, true); /* The bones of a skeleton and the shapes of a mesh. */ for (const b of n.bones ?? []) put(['px', 'py', 'pz', 'rx', 'ry', 'rz', 'sx', 'sy', 'sz'].map((k) => ({ id: `b.${b.id}.${k}` }) as Dial), b.name, !!only); if (n.mesh?.shapes?.length) put(n.mesh.shapes.slice(1).map((k) => ({ id: `k.${k.name}` }) as Dial), 'Shape keys', !!only); continue; }
    if (n.kind !== 'source') put([MIX], null, true); else put(SOURCE_DIALS, null, true); if (n.how && OP_DIALS[n.how]) put(OP_DIALS[n.how]!, null, true); if (e) put(e.dials, e.name, true); if (n.kind) continue; if (n.lut) put([LUTMIX], null, true);
    for (const [part, l] of PARTS) {
      put(l, part, part === 'Colour mask' ? !!n.key : part === 'Window' ? !!n.window && n.window !== 'magic' : !e && part !== 'Colour warper');
      if (all && (part === 'Primaries' || (part === 'Window' && n.window === 'pen'))) for (const [id, word] of part === 'Window' ? [['pen', 'Outline'] as const] : CURVES) {
        const l = n.shapes?.[id]; if (part !== 'Window' && e && !l?.length && !n.curves?.[id]) continue;
        out.push({ id: named(n.id, `~${id}`), name: word, path: [...home, part === 'Window' ? part : 'Curves'], form: true, min: 0, max: 1, keys: (l ?? []).map((x): Key => ({ t: x.t, v: 0, how: 'smooth', p: x.p })), fns: [], base: 0, show: () => (l?.length || (id === 'pen' ? n.pen : n.curves?.[id]) ? 'Drawn' : '–'), at: its.at, of: its.of, from: its.from, to: its.to });
      }
    }
    if (n.window === 'roto') for (const x of n.roto ?? []) { const at = [...home, 'Window', x.name], id = `r:${x.id}` as FormId, l = n.shapes?.[id]; put(ROTO_IDS.map((k) => ({ id: `r.${x.id}.${k}` }) as Dial), null, false); ROTO_IDS.forEach((k) => { const q = named(n.id, `r.${x.id}.${k}`); if (all && !out.some((o) => o.id === q)) out.push(lane(nodeDial(q), at)); }); if (all) out.push({ id: named(n.id, `~${id}`), name: 'Form', path: at, form: true, min: 0, max: 1, keys: (l ?? []).map((y): Key => ({ t: y.t, v: 0, how: 'smooth', p: y.p })), fns: [], base: 0, show: () => 'Drawn', at: its.at, of: its.of, from: its.from, to: its.to }); }
  } }
  const nums = (!only && 'nums' in item && item.nums) || []; for (const n of nums) for (const d of numOf(n).dials) { const id = named(n.id, d.id); if (all || d.id in n.v || item.keys?.[id] || item.fns?.[id] || id === also) out.push(lane(nodeDial(id), ['Numbers', nameOf(n, nums)])); }
  return out;
}
/** Points on the row of a drawn curve become its shapes. A new point takes the curve as it is there. */
const drawn = (n: ColourNode, id: FormId, keys: Key[] | undefined, now: number): ColourNode => {
  const old = n.shapes?.[id], at = (t: number) => (old?.length ? shapeAt(old, t, id) : id === 'pen' ? n.pen ?? [] : id.startsWith('r:') ? n.roto?.find((x) => x.id === id.slice(2))?.p ?? [] : n.curves?.[id as CurveId] ?? restOf(id as CurveId)), shapes = { ...n.shapes }; if (keys?.length) shapes[id] = keys.map((k): Shape => ({ t: k.t, p: k.p ?? at(k.t) })); else delete shapes[id];
  const p = at(now), out = { ...n, shapes: Object.keys(shapes).length ? shapes : undefined }; return keys?.length ? out : id.startsWith('r:') ? { ...out, roto: n.roto?.map((x) => (x.id === id.slice(2) ? { ...x, p } : x)) } : id === 'pen' ? { ...out, pen: p } : { ...out, curves: { ...n.curves, [id]: p } };
};
/** Sets the points of several rows in one step. */
export const putLanes = (s: Studio, sel: NonNullable<Selection>, list: Change[], tag?: string) => {
  const forms = list.filter(([l]) => l.form), nums = list.filter(([l]) => !l.form), as = tag ?? (forms.length && nums.length ? `both${Date.now()}` : undefined); if (nums.length) s.setMany(sel, Object.fromEntries(nums.map(([lane, keys]) => [lane.id, { keys }])), as); if (!forms.length) return; const now = inside(s.project, sel)?.of(s.engine.clock.t) ?? 0;
  s.onNodes(sel.id, (l) => l.map((n) => forms.reduce((x, [lane, keys]) => { const [node, form] = partsOf(lane.id); return node === n.id ? drawn(x, form.slice(1) as FormId, keys, now) : x; }, n)), as ?? `forms${Math.round(now * 1000)}`, 'nodes');
};
/** The sliders of one thing on a row: the picked one, or else the one at the playhead. */
export const ItemRows: React.FC<{ id: string; kind: 'clip' | 'text' | 'audio' | 'whole'; items: { id: string; start: number; end: number }[]; pps: number; pad: number; head: boolean; folds: Folds; setFolds: (f: Folds) => void }> = ({ id, kind, items, ...rest }) => {
  const s = useStudio(), t = useClock(s.engine.clock), it = items.find((x) => s.sel?.kind === kind && s.sel.id === x.id) ?? items.find((x) => t >= x.start && t < x.end) ?? items[0], one = it?.id;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lanes = useMemo(() => (one ? lanesOf(s, { kind, id: one }, '', true) : []), [s.project, s.byId, kind, one]); if (!it) return null; const sel = { kind, id: it.id };
  const put = (list: Change[], tag?: string) => putLanes(s, sel, list, tag);
  return <Channels key={it.id} id={id} lanes={lanes} how="smooth" clock={s.engine.clock} snap={s.snap} put={put} turn={(l, v, tag) => s.turn(sel, { [l.id]: v }, tag)} clearFns={(l) => s.setFns(sel, l.id, undefined)} graph={(l) => { s.select(sel); s.graph(l.id); }}
    seek={(x) => { s.engine.pause(); s.engine.seek(x); }} {...rest} />;
};
