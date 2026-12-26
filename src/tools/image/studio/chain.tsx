import React, { useState } from 'react';
import { IconAdjustments, IconArrowRight, IconBinaryTree2, IconChevronLeft, IconFile, IconPlus, IconSparkles } from '@tabler/icons-react';
import { cx } from '../../../ui';
import { blendName, find, type Node } from '../../../studio/model';
import { set } from '../../../studio/store';
import { menu, openMenu } from '../../media/Ctx';
import { IconButton } from '../../media/kit';
import type { PaneProps } from '../../media/panes';
import { hands, layerActs } from './acts';
import { adjustList, colourActs, nodeName, steps } from './adjust';
import { useDoc } from './bits';
import { takesEffects } from './bridge';
import { ICON, PageShot, Shot } from './lists';

/** A layer with what is clipped to it. Together they are one picture before they meet the rest. */
interface Column { base: Node; clipped: Node[] }
const columns = (l: Node[]) => { const out: Column[] = []; for (const n of l) { const last = out.at(-1); if (n.clip && last) last.clipped.push(n); else out.push({ base: n, clipped: [] }); } return out; };

/** The page as a chain of nodes: from its paper on the left to the finished page on the right, in the order of the layers. */
export const Chain: React.FC<PaneProps> = () => {
  const { page, sel } = useDoc(), [into, setInto] = useState(''), group = find(page.nodes, into), inside = group?.type === 'group' ? group : undefined, l = inside ? inside.kids : page.nodes, cols = columns(l);
  const box = (n: Node, small = false) => { const Icon = ICON[n.type], fx = takesEffects(n) ? steps(n) : []; return <button key={n.id} type="button" className={cx('im-cn', sel.includes(n.id) && 'is-on', n.hidden && 'is-hidden', n.type === 'adjust' && 'is-adjust', small && 'is-small')} aria-pressed={sel.includes(n.id)}
    onClick={(e) => set({ sel: e.shiftKey || e.ctrlKey || e.metaKey ? (sel.includes(n.id) ? sel.filter((i) => i !== n.id) : [...sel, n.id]) : [n.id], mask: null })} onDoubleClick={() => { if (n.type === 'group') setInto(n.id); else if (takesEffects(n)) hands.api?.show('nodes'); }} {...menu(() => { if (!sel.includes(n.id)) set({ sel: [n.id], mask: null }); return layerActs(); }, n.name)}>
    {n.type === 'adjust' ? <span className="im-shot is-tile"><IconAdjustments size={18} /></span> : <Shot n={n} />}<span><b><Icon size={13} />{n.name}</b><small>{n.type === 'group' ? `${n.kids.length} layers inside` : fx.length ? fx.map(nodeName).join(' → ') : n.type === 'adjust' ? 'Nothing set yet' : 'No effects'}</small></span></button>; };
  const chosen = sel.length === 1 ? find(page.nodes, sel[0]) : undefined;
  return <div className="im-chain"><div className="im-listbar">{inside && <button type="button" className="im-chip" onClick={() => setInto('')}><IconChevronLeft size={15} />{page.loose ? 'Canvas' : page.name}</button>}<b>{inside ? inside.name : page.loose ? 'Canvas' : page.name}</b><i />
    <button type="button" className="im-chip" onClick={(e) => openMenu(e, adjustList(), 'Adjustment layer')}><IconPlus size={15} />Adjustment</button>{chosen && takesEffects(chosen) && <><IconButton tip="Colour and effects" onClick={(e) => openMenu(e, colourActs(chosen), chosen.name)}><IconSparkles size={17} /></IconButton><IconButton tip="Open its nodes" onClick={() => hands.api?.show('nodes')}><IconBinaryTree2 size={17} /></IconButton></>}</div>
    <div className="im-flow" role="group" aria-label="The layers as nodes">
      <div className="im-link"><div className="im-main"><span className="im-cn is-end"><span className="im-shot is-tile"><IconFile size={18} /></span><span><b>{inside ? 'Empty' : 'Paper'}</b><small>{inside ? 'Start of the group' : page.bg ? 'Its colour' : 'See-through'}</small></span></span></div></div>
      {cols.map(({ base, clipped }) => { const flat = base.type === 'adjust' && !clipped.length; return <div key={base.id} className="im-link"><div className="im-main"><IconArrowRight className="im-wire" size={16} />{flat ? box(base) : <span className="im-join" data-tip={`Laid over what is on its left: ${blendName(base.blend)}`}>{blendName(base.blend)}{base.opacity < 1 && <small>{Math.round(base.opacity * 100)} %</small>}</span>}</div>{!flat && <div className="im-feed">{[...clipped].reverse().map((n) => box(n, true))}{box(base)}</div>}</div>; })}
      <div className="im-link"><div className="im-main"><IconArrowRight className="im-wire" size={16} /><span className="im-cn is-end">{inside ? <Shot n={inside} /> : <PageShot page={page} max={64} />}<span><b>{inside ? 'Group' : page.loose ? 'Canvas' : 'Page'}</b><small>Finished picture</small></span></span></div></div>
    </div>
    {!l.length && <p className="ms-note im-none">Every layer shows up here as a node, in the order they are laid.</p>}</div>;
};
