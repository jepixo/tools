import { IconAlignBoxCenterMiddle, IconArrowBackUp, IconArrowBarToDown, IconArrowBarToUp, IconArrowDown, IconArrowUp, IconBoxMultiple, IconClipboard, IconCopy, IconCut, IconEye, IconFilePlus, IconLayersIntersect, IconLock, IconPhoto, IconSelectAll, IconStack2, IconTrash, IconStackPop, IconVectorBezier } from '@tabler/icons-react';
import { toast, type MenuEntry } from '../ui';
import { addPage, align, canPath, combine, copy, duplicate, editPoints, group, hasClip, order, paste, rasterise, selectAll, spread, toggle, ungroup } from './commands';
import { get, remove, selected, undo } from './store';
import { T } from './strings';

const i = 18;
export const combineItems = (): MenuEntry[] => ([['union', T.union], ['difference', T.subtract], ['intersection', T.intersect], ['xor', T.exclude]] as const).map(([k, label]) => ({ label, run: () => void combine(k).then((ok) => { if (!ok) toast(T.selectTwo); }) }));
export function layerMenu(at?: { x: number; y: number }): MenuEntry[] {
  const s = selected(); const pasteIt: MenuEntry = { label: T.paste, icon: <IconClipboard size={i} />, keys: 'Ctrl V', disabled: !hasClip(), run: () => paste(undefined, at) };
  if (!s.length) return [pasteIt, { label: T.selectAll, icon: <IconSelectAll size={i} />, keys: 'Ctrl A', run: selectAll }, { label: T.undo, icon: <IconArrowBackUp size={i} />, keys: 'Ctrl Z', disabled: !get().past, run: undo }, { divider: true }, { label: T.addPage, icon: <IconFilePlus size={i} />, run: () => addPage() }];
  return [
    { header: s.length > 1 ? `${s.length} ${T.layers.toLowerCase()}` : s[0].name },
    { label: T.cut, icon: <IconCut size={i} />, keys: 'Ctrl X', run: () => { copy(); remove(); } }, { label: T.copy, icon: <IconCopy size={i} />, keys: 'Ctrl C', run: copy }, pasteIt, { label: T.duplicate, icon: <IconBoxMultiple size={i} />, keys: 'Ctrl D', run: duplicate }, { divider: true },
    { label: T.arrange, icon: <IconStack2 size={i} />, items: [{ label: T.front, icon: <IconArrowBarToUp size={i} />, keys: 'Shift ]', run: () => order('front') }, { label: T.forward, icon: <IconArrowUp size={i} />, keys: ']', run: () => order('forward') }, { label: T.backward, icon: <IconArrowDown size={i} />, keys: '[', run: () => order('backward') }, { label: T.back, icon: <IconArrowBarToDown size={i} />, keys: 'Shift [', run: () => order('back') }] },
    { label: T.align, icon: <IconAlignBoxCenterMiddle size={i} />, items: [...([['l', T.alLeft], ['c', T.alCentre], ['r', T.alRight], ['t', T.alTop], ['m', T.alMiddle], ['b', T.alBottom]] as const).map(([k, label]) => ({ label, run: () => align(k) })), { divider: true }, { label: T.spreadX, disabled: s.length < 3, run: () => spread('x') }, { label: T.spreadY, disabled: s.length < 3, run: () => spread('y') }] },
    ...(s.length > 1 && s.every(canPath) ? [{ label: T.combine, icon: <IconLayersIntersect size={i} />, items: combineItems() }] : []), ...(s.length === 1 && canPath(s[0]) ? [{ label: T.editPoints, icon: <IconVectorBezier size={i} />, run: editPoints }] : []),
    ...(s.some((n) => n.type === 'group') ? [{ label: T.ungroup, icon: <IconStackPop size={i} />, keys: 'Ctrl Shift G', run: ungroup }] : []), ...(s.length > 1 ? [{ label: T.group, icon: <IconStack2 size={i} />, keys: 'Ctrl G', run: group }] : []), ...(s.every((n) => n.type !== 'field' && n.type !== 'redact') ? [{ label: T.toImage, icon: <IconPhoto size={i} />, run: rasterise }] : []), { divider: true },
    { label: s.every((n) => n.locked) ? T.unlock : T.lock, icon: <IconLock size={i} />, run: () => toggle('locked') }, { label: s.every((n) => n.hidden) ? T.show : T.hide, icon: <IconEye size={i} />, run: () => toggle('hidden') }, { label: T.delete, icon: <IconTrash size={i} />, keys: 'Del', danger: true, run: () => remove() },
  ];
}
