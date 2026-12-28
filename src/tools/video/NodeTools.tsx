import React, { useMemo } from 'react';
import { IconChevronDown, IconChevronLeft, IconPower, IconTrash } from '@tabler/icons-react';
import { cx } from '../../ui';
import { useGrade } from './colour';
import { firm, remove } from './graph';
import { labelOf, type ColourNode } from './nodes';
import { EDITORS } from './panels';
import { Select } from '../media/Select';
import type { PaneProps } from '../media/panes';

/** Which panel changes which part of a colour node. */
const ROOMS: Record<string, string> = { prim: 'wheels', wheels: 'wheels', log: 'wheels', hdr: 'hdr', curves: 'huecurves', warp: 'warper', mixer: 'mixer', detail: 'detail', key: 'mask', window: 'window' };
const MASKING = ['window', 'mask', 'track'], ALL = ['wheels', 'hdr', 'huecurves', 'warper', 'mixer', 'detail', 'looks', 'raw', ...MASKING];
/** The panels that belong to a node. One that joins pictures or brings one in has all it needs on itself. */
export const roomsOf = (n?: ColourNode): string[] => (!n ? ALL : n.num || n.kind ? [] : n.fx ? ['effects', ...MASKING] : n.tool ? [...new Set([ROOMS[n.tool] ?? 'wheels', ...MASKING])] : ALL);

/* On a desktop: one panel that shows the tools of the chosen node. */
/** The tools it can show now, and the one it does. It keeps the one you chose and comes back to it with the next node that has it. */
function useRoom({ opt, set }: PaneProps) {
  const g = useGrade(), rooms = roomsOf(g.node), want = opt.room as string, /* A second panel starts with the next tool, so the two never begin alike. */ room = rooms.includes(want) ? want : opt.slot ? (rooms === ALL ? 'huecurves' : rooms[Math.min(opt.slot as number, rooms.length - 1)]) : rooms[0];
  return { g, rooms, room, opt: useMemo(() => (room === 'effects' ? { tab: 'set', ...opt } : opt), [room, opt]), go: (r: string) => set({ room: r }) };
}
export const ToolsHead: React.FC<PaneProps> = (p) => { const { rooms, room, opt, go } = useRoom(p), Head = room ? EDITORS[room].Head : undefined; return room ? <><Select className="ms-field cg-which is-room" label="Tool" tip="What to change on this node" value={room} items={rooms.map((r) => [r, EDITORS[r].name] as const)} onChange={go} />{Head && <Head key={room} {...p} opt={opt} />}</> : null; };
export const ToolsBody: React.FC<PaneProps> = (p) => { const { g, room, opt } = useRoom(p), Body = room ? EDITORS[room].Body : undefined; return Body ? <Body key={room} {...p} opt={opt} /> : <div className="ms-insp-body"><p className="ms-note">{g.node ? `Everything ${labelOf(g.node, g.nodes, g.s.byId)} can do is on the node itself.` : 'Choose a node.'}</p></div>; };

/** On a phone: the tools of the chosen node. Above the main row while the nodes are open, in its place while one of the tools is. */
export const NodeTools: React.FC<{ open: string; go: (id: string) => void }> = ({ open, go }) => {
  const g = useGrade(), { clip, node: n, nodes, idle } = g, home = open === 'nodes'; if (!clip || (home && (idle || !n))) return null;
  const rooms = roomsOf(n), list = home || rooms.includes(open) ? rooms : [open, ...rooms], flip = (more: Partial<ColourNode>) => g.edit((l) => l.map((x) => (x.id === n!.id ? { ...x, ...more } : x))), key = (word: string, Icon: React.ComponentType<{ size?: string | number }>, on: () => void, lit?: boolean) => <button key={word} type="button" className={cx(lit && 'is-on')} aria-pressed={lit} ref={lit ? inView : undefined} onClick={on}><Icon size={home ? 20 : 22} /><span>{word}</span></button>;
  return <>{list.map((id) => key(EDITORS[id].name, EDITORS[id].icon, () => go(id), id === open))}
    {home && n && <>{key(n.open ? 'Fold' : 'Unfold', IconChevronDown, () => flip({ open: !n.open }))}{key(n.off ? 'Turn on' : 'Turn off', IconPower, () => flip({ off: !n.off || undefined }))}{nodes.length > 1 && key('Remove node', IconTrash, () => { const l = remove(firm(nodes), n.id); if (l) g.edit(() => l); })}</>}</>;
};

/** At the start of a tool's header on a phone: the node it changes, and the way back to the nodes. */
export const NodeCrumb: React.FC<{ back: () => void }> = ({ back }) => { const g = useGrade(), n = g.node, name = n ? labelOf(n, g.nodes, g.s.byId) : 'Nodes'; return <button type="button" className="pn-crumb" aria-label={`Back to the nodes, ${name}`} title="Back to the nodes" onClick={back}><IconChevronLeft size={20} />{n?.hue && <i style={{ background: n.hue }} />}<span>{name}</span></button>; };
const inView = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest', inline: 'center' });
