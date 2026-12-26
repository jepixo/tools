import React from 'react';
import { IconAdjustmentsHorizontal, IconBinaryTree2, IconCornerLeftDown, IconEye, IconEyeOff, IconPlus, IconTrash } from '@tabler/icons-react';
import { cx } from '../../../ui';
import { mapNodes, type Node } from '../../../studio/model';
import { addAdjust } from '../../../studio/ops';
import { edit, endGesture, get, patch, setNodes } from '../../../studio/store';
import { Fader } from '../../media/kit';
import { openMenu, type Acts } from '../../media/Ctx';
import { CurveBody } from '../../video/colour';
import { effectOf } from '../../video/effects';
import { after, firm, outOf, remove } from '../../video/graph';
import { effectList } from '../../video/NodeGraph';
import { isDot, MIXER, named, newNode, nodeDial, type ColourNode } from '../../video/nodes';
import { useStudio as useBridged } from '../../video/studio';
import type { PaneProps } from '../../media/panes';
import { hands } from './acts';
import { Driven, Sect } from './bits';
import { takesEffects } from './bridge';

/** One dial of a simple adjustment. An id with plus signs turns several values together. */
interface Knob { id: string; name: string; min: number; max: number; rest: number; scale?: number; unit?: string; step?: number; digits?: number }
/** A single adjustment as people know them from photo apps. Each is one colour node that shows only the dials it is about. */
export interface Kind { id: string; name: string; group: string; knobs?: Knob[]; fx?: string; curve?: boolean; v?: Record<string, number> }
const k = (id: string, name: string, min: number, max: number, rest = 0, more: Partial<Knob> = {}): Knob => ({ id, name, min, max, rest, scale: 100, ...more });
const rgb = (id: string, name: string, far = 0.5) => (['r', 'g', 'b'] as const).map((c, i) => k(`${id}.${c}`, `${name} ${['red', 'green', 'blue'][i]}`, -far, far));
export const KINDS: Kind[] = [
  { id: 'bright', name: 'Brightness and contrast', group: 'Light', knobs: [k('offset.y', 'Brightness', -0.5, 0.5), k('con', 'Contrast', 0, 2, 1)] },
  { id: 'exposure', name: 'Exposure', group: 'Light', knobs: [k('gain.y', 'Exposure', 0, 2, 1), k('offset.y', 'Offset', -0.5, 0.5), k('gamma.y', 'Midtones', -1, 1)] },
  { id: 'levels', name: 'Levels', group: 'Light', knobs: [k('lift.y', 'Blacks', -0.25, 0.25), k('gamma.y', 'Midtones', -1, 1), k('gain.y', 'Whites', 0, 2, 1)] },
  { id: 'curves', name: 'Curves', group: 'Light', curve: true },
  { id: 'shades', name: 'Shadows and highlights', group: 'Light', knobs: [k('shadow', 'Shadows', -1, 1), k('light', 'Highlights', -1, 1), k('detail', 'Clarity', -1, 1)] },
  { id: 'vibrance', name: 'Vibrance', group: 'Colour', knobs: [k('boost', 'Vibrance', -1, 1), k('sat', 'Saturation', 0, 2, 1)] },
  { id: 'hue', name: 'Hue and saturation', group: 'Colour', knobs: [k('hue', 'Hue', -180, 180, 0, { scale: 1, unit: '°', step: 1 }), k('sat', 'Saturation', 0, 2, 1), k('offset.y', 'Lightness', -0.5, 0.5)] },
  { id: 'balance', name: 'Colour balance', group: 'Colour', knobs: [...rgb('lift', 'Shadows', 0.25), ...rgb('gamma', 'Midtones'), ...rgb('gain', 'Highlights')] },
  { id: 'bw', name: 'Black and white', group: 'Colour', v: Object.fromEntries((['r', 'g', 'b'] as const).flatMap((o) => (['r', 'g', 'b'] as const).map((c, i) => [`mix.${o}${c}`, [0.3, 0.59, 0.11][i]]))), knobs: (['r', 'g', 'b'] as const).map((c, i) => k(`mix.r${c}+mix.g${c}+mix.b${c}`, ['Reds', 'Greens', 'Blues'][i], -1, 2, [0.3, 0.59, 0.11][i])) },
  { id: 'filter', name: 'Photo filter', group: 'Colour', v: { temp: 0.3 }, knobs: [k('temp', 'Warmth', -1, 1), k('tint', 'Tint', -1, 1)] },
  { id: 'mixer', name: 'Channel mixer', group: 'Colour', knobs: MIXER.map((d) => k(d.id, d.name, d.min, d.max, d.reset)) },
  { id: 'duo', name: 'Gradient map', group: 'Colour', fx: 'duo' }, { id: 'raw', name: 'Camera RAW', group: 'Colour', fx: 'raw' },
  { id: 'invert', name: 'Invert', group: 'Special', fx: 'invert' }, { id: 'poster', name: 'Posterise', group: 'Special', fx: 'poster' }, { id: 'thresh', name: 'Threshold', group: 'Special', fx: 'thresh' }, { id: 'edge', name: 'Vignette', group: 'Special', fx: 'edge' },
  { id: 'sharp', name: 'Sharpen', group: 'Detail', fx: 'sharp' }, { id: 'blur', name: 'Blur', group: 'Detail', fx: 'gauss' }, { id: 'noise', name: 'Remove noise', group: 'Detail', fx: 'noise' }, { id: 'grain', name: 'Grain', group: 'Detail', v: { grain: 0.35 }, knobs: [k('grain', 'Grain', 0, 1)] },
  { id: 'all', name: 'Light and colour', group: 'Everything' },
];
const GROUPED = [...new Set(KINDS.map((x) => x.group))];
const kindOf = (x: ColourNode) => KINDS.find((q) => q.id === x.as);
/** The node an adjustment is made of. */
const seed = (q: Kind): Partial<ColourNode> => ({ name: q.name, as: q.id === 'all' ? undefined : q.id, ...(q.fx && { fx: q.fx }) });
const onNode = (id: string, fn: (l: ColourNode[]) => ColourNode[], key = '') => patch([id], (n) => { const l = fn(n.nodes ?? []); return { ...n, nodes: l.length ? l : undefined }; }, key);
/** A new layer that changes everything below it, or only the layer it is clipped to. */
export const layAdjust = (q: Kind, clip = false) => { addAdjust({ ...q.v }, q.name, seed(q), clip); hands.api?.show('props'); };
/** The same as one more node on a layer of its own. */
export const giveNode = (id: string, q: Kind) => { onNode(id, (l) => after(l, outOf(l), { ...newNode(), ...seed(q), v: { ...q.v } })); hands.api?.show('props'); };
export const giveEffect = (id: string, fx: string) => { onNode(id, (l) => after(l, outOf(l), { ...newNode(), fx, name: effectOf(fx)?.name })); hands.api?.show('props'); };
const byGroup = (run: (q: Kind) => void): Acts => GROUPED.flatMap((g, i) => [i ? null : false, ...KINDS.filter((x) => x.group === g).map((q) => ({ name: q.name, run: () => run(q) }))]);
export const adjustList = (clip = false): Acts => byGroup((q) => layAdjust(q, clip));
/** Everything about the colours and effects of one layer, for its row and its menu. */
export const colourActs = (n: Node): Acts => [
  { name: 'Add an adjustment', more: () => byGroup((q) => giveNode(n.id, q)) }, { name: 'Add an effect', more: () => effectList((fx) => giveEffect(n.id, fx)) },
  n.type !== 'adjust' && { name: 'Adjust it with a clipped layer', more: () => adjustList(true) }, null,
  { name: 'All colour settings', run: () => hands.api?.show('light') }, { name: 'Open its nodes', run: () => hands.api?.show('nodes') },
  !!n.nodes?.length && null, !!n.nodes?.length && { name: n.nodes.every((x) => x.off) ? 'Turn them on' : 'Turn them off', run: () => { const off = !n.nodes!.every((x) => x.off); onNode(n.id, (l) => l.map((x) => ({ ...x, off: off || undefined }))); } }, !!n.nodes?.length && { name: 'Take them all off', bad: true, run: () => patch([n.id], { nodes: undefined }) },
];
export const nodeName = (x: ColourNode) => x.name || effectOf(x.fx)?.name || (x.kind === 'merge' ? 'Merge' : x.kind === 'source' ? 'Picture' : x.kind === 'masks' ? 'Mask' : 'Colour');
/** The nodes of a layer that do something, in the order the picture runs through them. */
export const steps = (n: Node) => firm(n.nodes ?? []).filter((x) => !isDot(x) && !x.num);
export const switchNode = (page: string, id: string, node: string) => edit((d) => setNodes(d, page, (l) => mapNodes(l, (n) => (n.id === id ? ({ ...n, nodes: n.nodes?.map((x) => (x.id === node ? { ...x, off: !x.off || undefined } : x)) } as Node) : n))));
export const dropNode = (id: string, node: string) => onNode(id, (l) => remove(l, node));

const Card: React.FC<{ n: Node; x: ColourNode }> = ({ n, x }) => {
  const s = useBridged(), q = kindOf(x), fx = effectOf(x.fx), knobs: Knob[] = q?.knobs ?? (fx ? fx.dials.map((d) => ({ ...d, rest: d.reset })) : Object.keys(x.v).map(nodeDial).filter((d) => !!d.name).map((d) => ({ ...d, rest: d.reset })));
  const turn = (id: string, v: number) => onNode(n.id, (l) => l.map((o) => { if (o.id !== x.id) return o; const w = { ...o.v }; id.split('+').forEach((i) => { w[i] = v; }); return { ...o, v: w }; }), `adj${x.id}${id}`);
  const pick = () => { if (s.colour.node !== x.id || s.colour.board !== 'nodes') s.setColour({ board: 'nodes', node: x.id }); }, open = (pane: string) => { pick(); hands.api?.show(pane); };
  const other = [x.curves && !q?.curve && ['huecurves', 'Curves'], x.key && ['mask', 'One colour only'], x.window && ['window', 'Part of the picture'], x.lut && ['looks', 'Look']].filter(Boolean) as [string, string][];
  return <section className={cx('im-card', x.off && 'is-off')} onPointerDownCapture={pick}>
    <header><button type="button" className="ms-ico" aria-label={x.off ? 'Turn on' : 'Turn off'} data-tip={x.off ? 'Turn on' : 'Turn off'} onClick={() => onNode(n.id, (l) => l.map((o) => (o.id === x.id ? { ...o, off: !o.off || undefined } : o)))}>{x.off ? <IconEyeOff size={17} /> : <IconEye size={17} />}</button><b>{nodeName(x)}</b>
      <button type="button" className="ms-ico" aria-label="Open in the nodes" data-tip="Open in the nodes" onClick={() => open('nodes')}><IconBinaryTree2 size={17} /></button><button type="button" className="ms-ico" aria-label="Take it off" data-tip="Take it off" onClick={() => dropNode(n.id, x.id)}><IconTrash size={16} /></button></header>
    {q?.curve ? <div className="im-curve">{s.colour.node === x.id ? <CurveBody {...({ opt: {}, set: () => {}, id: `cv${x.id}`, w: 260, h: 190 } as PaneProps)} /> : <button type="button" className="ms-btn" onClick={pick}>Show the curve</button>}</div> : knobs.map((d) => <Driven key={d.id} n={n} id={d.id.includes('+') ? '' : named(x.id, d.id)}><Fader label={d.name} value={x.v[d.id.split('+')[0]] ?? d.rest} min={d.min} max={d.max} reset={d.rest} scale={d.scale} unit={d.unit} step={d.step} digits={d.digits} onChange={(v) => turn(d.id, v)} /></Driven>)}
    {(q || !fx) && <div className="im-wrap">{other.map(([p, l]) => <button key={p} type="button" className="im-chip" onClick={() => open(p)}>{l}</button>)}<button type="button" className="im-chip" onClick={() => open(q?.curve ? 'curves' : 'wheels')}>{q?.curve ? 'Bigger curve' : 'Colour wheels'}</button></div>}
  </section>;
};
/** All adjustments and effects on a layer, each with its own dials. */
export const NodeCards: React.FC<{ n: Node }> = ({ n }) => {
  if (!takesEffects(n)) return null; const l = steps(n), add = (acts: () => Acts) => (e: React.MouseEvent) => openMenu(e, acts());
  return <Sect name="Adjustments and effects" shut={n.type !== 'adjust' && !l.length}>{l.map((x) => <Card key={x.id} n={n} x={x} />)}
    <div className="im-wrap"><button type="button" className="ms-btn" onClick={add(() => byGroup((q) => giveNode(n.id, q)))}><IconPlus size={16} />Adjustment</button><button type="button" className="ms-btn" onClick={add(() => effectList((fx) => giveEffect(n.id, fx)))}><IconPlus size={16} />Effect</button></div>
    {n.type === 'adjust' && <button type="button" role="switch" aria-checked={!!n.clip} className={cx('ms-btn', n.clip && 'is-main')} onClick={() => { patch(get().sel, { clip: n.clip ? undefined : true }); endGesture(); }}><IconCornerLeftDown size={16} />Only the layer below</button>}
    <button type="button" className="ms-btn" onClick={() => hands.api?.show('light')}><IconAdjustmentsHorizontal size={16} />All settings</button></Sect>;
};
