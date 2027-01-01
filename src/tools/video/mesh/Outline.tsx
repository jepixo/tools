import React, { useMemo } from 'react';
import { IconBone, IconBulb, IconCamera, IconCode, IconCube, IconEye, IconEyeOff, IconFilter, IconPlus, IconSphere, IconStack2, IconTool, IconTopologyStar3, IconVideo, IconWorld, IconArrowsMove, IconVector } from '@tabler/icons-react';
import { cx, toast } from '../../../ui';
import { openMenu, type Acts } from '../../media/Ctx';
import { useClock } from '../../media/kit';
import { Pop, type PaneProps } from '../../media/panes';
import { Tree, TreeSearch, type TreeRow } from '../../media/Tree';
import type { ColourNode } from '../nodes';
import { shaderOf } from '../shaders';
import { useStudio } from '../studio';
import type { Bone } from './bones';
import { menuOf } from './menus';
import { chainOf, mapOf } from './nodes';
import { change } from './Props';
import { solid, tell, useDesk3, useSolid, type Desk3 } from './solid';
import { askFront } from './ViewPanel';
import { calledOf, everythingIn, isEmpty } from './work';
import { ask as askBox } from '../game/live';

/** Everything in the scene as a tree: what hangs on what, and under each thing what it is made of. It is the list of layers of the drawing studios, for things in space. */
interface Row extends TreeRow { icon: React.ReactNode; kind: 'scene' | 'thing' | 'part' | 'bone'; n?: ColourNode; /** The thing it belongs to. */ of?: string; part?: ColourNode; bone?: Bone; tab?: string }
const bare = (r?: string) => r?.split(':')[0] ?? '';
const iconOf = (n: ColourNode) => (n.op === 'firelamp' ? <IconBulb size={16} /> : n.op === 'cam3d' ? <IconVideo size={16} /> : n.op === 'rig3d' ? <IconBone size={16} /> : isEmpty(n) ? <IconArrowsMove size={16} /> : <IconCube size={16} />);
const isOpen = (o: Record<string, boolean>, k: string, first: boolean) => o[k] ?? first;
const rowsOf = (l: ColourNode[], scene: string, open: Record<string, boolean>, find: string, only: string): Row[] => {
  const all = mapOf(l), sc = all.get(scene), things = everythingIn(l, scene), ids = new Set(things.map((n) => n.id)), out: Row[] = [], kids = new Map<string, ColourNode[]>(), kindOf = (n: ColourNode) => (n.op === 'firelamp' ? 'Light' : n.op === 'cam3d' ? 'Camera' : n.op === 'rig3d' ? 'Armature' : isEmpty(n) ? 'Empty' : 'Mesh'); if (!sc) return out;
  const word = find.trim().toLowerCase(); if (word || only) { for (const n of things) if ((!word || calledOf(n).toLowerCase().includes(word)) && (!only || kindOf(n) === only)) out.push({ key: n.id, depth: 0, name: calledOf(n), icon: iconOf(n), kind: 'thing', n }); return out; }
  for (const n of things) { const up = bare(n.ins?.up), k = up && ids.has(up) && up !== n.id ? up : ''; kids.set(k, [...(kids.get(k) ?? []), n]); }
  out.push({ key: 'scene', depth: 0, name: sc.name ?? 'Scene', icon: <IconStack2 size={16} />, kind: 'scene', count: things.length }); if (!isOpen(open, 'o:scene', true)) return out; const seen = new Set<string>();
  const go = (n: ColourNode, deep: number) => {
    if (seen.has(n.id)) return; seen.add(n.id); const { base, mods } = n.op === 'object3d' ? chainOf(l, n) : { base: undefined, mods: [] }, stuffs = ['stuff', 'stuff2', 'stuff3', 'stuff4'].map((k) => all.get(bare(n.ins?.[k]))).filter((x): x is ColourNode => !!x), below = kids.get(n.id) ?? [], inner = !!base || mods.length > 0 || stuffs.length > 0 || !!n.bones?.length; out.push({ key: n.id, depth: deep, name: calledOf(n), icon: iconOf(n), kind: 'thing', n, count: Number(inner) + below.length }); if (!isOpen(open, `o:${n.id}`, below.length > 0)) return;
    const part = (x: ColourNode, name: string, icon: React.ReactNode, tab: string) => out.push({ key: `${n.id}/${x.id}`, depth: deep + 1, name, icon, kind: 'part', of: n.id, part: x, tab }); if (base) part(base, base.name ?? 'Mesh', <IconVector size={16} />, 'data'); mods.forEach((m) => part(m, m.name ?? shaderOf(m.op).name, <IconTool size={16} />, 'modifiers')); stuffs.forEach((m) => part(m, m.name ?? 'Material', <IconSphere size={16} />, 'material'));
    if (n.bones) { const by = new Map<string, Bone[]>(); n.bones.forEach((b) => by.set(b.up ?? '', [...(by.get(b.up ?? '') ?? []), b])); const bone = (b: Bone, d: number) => { const sub = by.get(b.id) ?? []; out.push({ key: `${n.id}/${b.id}`, depth: d, name: b.name, icon: <IconBone size={15} />, kind: 'bone', of: n.id, bone: b, count: sub.length }); if (isOpen(open, `o:${n.id}/${b.id}`, true)) sub.forEach((x) => bone(x, d + 1)); }; (by.get('') ?? []).forEach((b) => bone(b, deep + 1)); }
    below.forEach((x) => go(x, deep + 1));
  };
  (kids.get('') ?? []).forEach((n) => go(n, 1)); things.forEach((n) => go(n, 1)); const room = all.get(bare(sc.ins?.room)); if (room) out.push({ key: `scene/${room.id}`, depth: 1, name: room.name ?? 'World', icon: <IconWorld size={16} />, kind: 'part', part: room, tab: 'world' }); return out;
};
const pick = (desk: Desk3, r: Row, rows: Row[], how: 'new' | 'flip' | 'range') => {
  const { ui } = solid(); if (r.kind === 'scene') { tell({ ui: { ...ui, sel: [], active: '', mode: 'object' } }); return; } if (r.kind === 'bone') { tell({ ui: { ...ui, sel: [r.of!], active: r.of!, mode: ui.active === r.of && ui.mode !== 'object' ? ui.mode : 'pose', bones: [r.bone!.id], bone: r.bone!.id } }); return; }
  if (r.kind === 'part') { if (r.of) tell({ ui: { ...ui, sel: [r.of], active: r.of, mode: ui.active === r.of ? ui.mode : 'object' } }); desk.s.show('props3d', { tab: r.tab }, true); return; } const id = r.n!.id; if (ui.mode !== 'object') { if (ui.active === id) return; desk.run('mode.set', { to: 'Object' }, true); }
  const u = solid().ui; let sel = [id]; if (how === 'flip') sel = u.sel.includes(id) ? u.sel.filter((x) => x !== id) : [...u.sel, id]; if (how === 'range') { const ids = rows.filter((x) => x.kind === 'thing').map((x) => x.key), a = ids.indexOf(u.active), b = ids.indexOf(id); if (a >= 0) sel = [...new Set([...u.sel, ...ids.slice(Math.min(a, b), Math.max(a, b) + 1)])]; } tell({ ui: { ...u, sel, active: sel.includes(id) ? id : sel.at(-1) ?? '' } }); if (sel.includes(id)) desk.s.setColour({ node: id });
};
export const OutlineBody: React.FC<PaneProps> = ({ opt }) => {
  const desk = useDesk3(), s = useStudio(), open = useSolid((d) => d.open), ui = useSolid((d) => d.ui); useSolid((d) => d.draft); const t = useClock(s.engine.clock); void t; const l = desk.home?.layer.nodes ?? [], find = (opt.find as string) ?? '', only = (opt.only as string) ?? '';
  const rows = useMemo(() => (desk.home ? rowsOf(l, desk.home.scene, open, find, only) : []), [l, desk.home?.scene, open, find, only]); // eslint-disable-line react-hooks/exhaustive-deps
  const eye = desk.home && bare(mapOf(l).get(desk.home.scene)?.ins?.eye);
  const rename = (r: Row, to: string) => { if (r.kind === 'bone') { tell({ ui: { ...solid().ui, sel: [r.of!], active: r.of!, bones: [r.bone!.id], bone: r.bone!.id } }); desk.run('armature.bone_set', { name: to, deform: !r.bone!.handle, tied: !!r.bone!.tied }); } else change(desk, (w) => w.update(r.kind === 'scene' ? desk.home!.scene : (r.part ?? r.n)!.id, { name: to })); };
  /** Hangs things on another one, or takes them off. What is chosen goes along. */
  const hang = (r: Row, to: string) => change(desk, (w) => { const { sel } = solid().ui; for (const kid of sel.includes(r.key) ? sel : [r.key]) { if (kid === to) continue; let round = false; for (let u: string | undefined = to; u; u = bare(w.node(u)?.ins?.up) || undefined) if (u === kid) round = true; if (round) { toast('A thing cannot hang on what hangs on it'); continue; } w.hang(kid, to || undefined); } });
  const acts = (r: Row, name: () => void): Acts => { if (r.kind === 'scene') return menuOf(askFront, 'add', desk); if (r.kind === 'thing' && !solid().ui.sel.includes(r.key)) pick(desk, r, rows, 'new'); return [{ name: 'Rename', keys: 'F2', run: name }, (r.part ?? r.n) && { name: 'Open in the nodes', icon: <IconTopologyStar3 size={17} />, run: () => { s.setColour({ node: (r.part ?? r.n)!.id }); s.show('nodes', { mode: 'nodes' }); } }, ...(r.kind === 'thing' ? [null, ...menuOf(askFront, 'object', desk)] : [])]; };
  const look = (r: Row) => { const on = r.kind === 'thing' ? ui.sel.includes(r.key) : r.kind === 'bone' ? ui.bones.includes(r.bone!.id) && ui.active === r.of : false, off = !!(r.part ?? r.n)?.off, first = r.kind === 'scene' || r.kind === 'bone' || (r.kind === 'thing' && rows.some((x) => x.kind === 'thing' && bare(x.n!.ins?.up) === r.key)); return {
    on, open: isOpen(open, `o:${r.key}`, first), className: cx(r.kind === 'scene' ? 'is-board' : r.kind !== 'thing' && 'is-part', on && r.key === ui.active && 'is-active', off && 'is-hidden'), icon: <span className="im-kind">{r.icon}</span>, after: <>
      {r.n?.op === 'cam3d' && <button type="button" className={cx('im-flagb', eye === r.key && 'is-set')} aria-label="Active camera" aria-pressed={eye === r.key} data-tip="Take the picture with this camera" onClick={() => change(desk, (w) => w.wire(desk.home!.scene, 'eye', `${r.key}:y`))}><IconCamera size={16} /></button>}
      {r.kind === 'thing' && !!r.n!.ins?.acts && <button type="button" className="im-flagb is-set" aria-label="Open its script" data-tip="Open its script" onClick={() => desk.s.show('script3d', { file: bare(r.n!.ins!.acts) })}><IconCode size={15} /></button>}{(r.kind === 'thing' || r.tab === 'modifiers') && <button type="button" className={cx('im-flagb', 'is-eye', off && 'is-set')} aria-label={off ? 'Show' : 'Hide'} data-tip={off ? 'Show' : 'Hide'} onClick={() => change(desk, (w) => w.update((r.part ?? r.n)!.id, { off: off ? undefined : true }))}>{off ? <IconEyeOff size={15} /> : <IconEye size={15} />}</button>}</> }; };
  return <Tree rows={rows} label="Things" high={s.compact ? 40 : 30} look={look} onPress={(r, e) => pick(desk, r, rows, e.shiftKey ? 'range' : e.ctrlKey || e.metaKey ? 'flip' : 'new')} onOpen={(r, on) => tell({ open: { ...solid().open, [`o:${r.key}`]: on } })} onName={rename} acts={acts} see={ui.active} onBack={() => tell({ ui: { ...solid().ui, sel: [], active: '', mode: 'object' } })}
    onKey={(r, e) => { if (e.key === ' ') { pick(desk, r, rows, 'new'); return true; } if (e.key !== 'Delete' || r.kind !== 'thing') return false; pick(desk, r, rows, 'new'); desk.run('object.delete'); return true; }}
    carries={(r) => (r.kind !== 'thing' ? 0 : ui.sel.includes(r.key) ? ui.sel.length : 1)} over={(r, to) => ((to.kind === 'thing' || to.kind === 'scene') && to.key !== r.key ? 'in' : null)} onDrop={(r, to) => hang(r, to.kind === 'scene' ? '' : to.key)} none={<p className="ms-note im-none">{find || only ? 'Nothing here has that name or kind.' : 'Nothing here yet. Add something with the plus above.'}</p>} />;
};
export const OutlineHead: React.FC<PaneProps> = ({ opt, set }) => { const desk = useDesk3(); return <><TreeSearch className="p3-search" value={(opt.find as string) ?? ''} label="Search the scene" onChange={(find) => set({ find })} /><Pop tip="Show only" button={<IconFilter size={16} />}>{(shut) => <>{['', 'Mesh', 'Light', 'Camera', 'Armature', 'Empty'].map((k) => <button key={k} type="button" aria-pressed={((opt.only as string) ?? '') === k} onClick={() => { set({ only: k }); shut(); }}>{k || 'Everything'}</button>)}</>}</Pop><button type="button" className="ms-ico" aria-label="Add" data-tip="Add" onClick={(e) => (solid().way.startsWith('g.') ? askBox('add') : openMenu(e, menuOf(askFront, 'add', desk), 'Add'))}><IconPlus size={17} /></button></>; };
