import React, { useState, useSyncExternalStore } from 'react';
import { IconChevronDown, IconChevronUp, IconDiamond, IconDots, IconEye, IconEyeOff, IconPlus, IconX } from '@tabler/icons-react';
import { cx } from '../../../ui';
import { addStep, cook, drawIn, dropStep, giveBrush, inked, lines, moveStep, muteStep, RECIPES, setStep, stepName, takeBrush, twinStep, upInk } from '../../../studio/inks';
import { MAKERS, maker, valuesOf } from '../../../studio/steps';
import { addPoints, onTime, pause, play, seek, timeOf } from '../../../studio/play';
import { moment, stepDial } from '../../../studio/time';
import { patchDeep } from '../../../studio/store';
import type { Brush } from '../../../studio/store';
import type { Step } from '../../../studio/model';
import { Fader, IconButton } from '../../media/kit';
import { Pop, type PaneProps } from '../../media/panes';
import { menu, openMenu, type Acts } from '../../media/Ctx';
import { Brushes, Stroke } from './brushes';
import { Ink, Nr, Sect, useDoc } from './bits';
import { hands } from './acts';

const pc = { scale: 100, unit: '%' }, GROUPS = ['Shape', 'Copies', 'Pieces', 'Weight'] as const;
const stepActs = (s: Step, i: number, n: number): Acts => [{ name: s.off ? 'Switch it on' : 'Switch it off', run: () => muteStep(s.id) }, { name: 'Copy it', run: () => twinStep(s.id) }, { name: 'Earlier', off: !i, run: () => moveStep(s.id, i - 1) }, { name: 'Later', off: i === n - 1, run: () => moveStep(s.id, i + 1) }, { name: 'Back to how it was', run: () => setStep(s.id, Object.fromEntries((maker(s.kind)?.dials ?? []).map((d) => [d.id, d.def]))) }, { name: 'Point on the timeline for all its values', run: () => addPoints((maker(s.kind)?.dials ?? []).filter((d) => !d.pick).map((d) => stepDial(s.id, s.kind, d.id)), inked().map((x) => x.id)) }, null, { name: 'Delete', bad: true, run: () => dropStep(s.id) }];
const Card: React.FC<{ s: Step; i: number; n: number }> = ({ s, i, n }) => {
  const m = maker(s.kind), v = valuesOf(s), [open, setOpen] = useState(true); if (!m) return null; const wide = m.dials.filter((d) => !d.pick), up = (id: string, x: number) => setStep(s.id, { [id]: x }, `step${s.id}${id}`);
  return <li className={cx('im-step', s.off && 'is-off')} {...menu(() => stepActs(s, i, n), m.name)}><header><button type="button" className="im-step-name" aria-expanded={open} data-tip={m.tip} onClick={() => setOpen(!open)}>{m.name}</button><IconButton tip="Earlier" disabled={!i} onClick={() => moveStep(s.id, i - 1)}><IconChevronUp size={16} /></IconButton><IconButton tip="Later" disabled={i === n - 1} onClick={() => moveStep(s.id, i + 1)}><IconChevronDown size={16} /></IconButton><IconButton tip={s.off ? 'Switch it on' : 'Switch it off'} onClick={() => muteStep(s.id)}>{s.off ? <IconEyeOff size={16} /> : <IconEye size={16} />}</IconButton><IconButton tip="More" onClick={(e) => openMenu(e, stepActs(s, i, n), m.name)}><IconDots size={16} /></IconButton></header>
    {open && <div className="im-step-in">{wide.map((d) => <Fader key={d.id} label={d.name} value={v[d.id]} min={d.min} max={d.max} step={d.step ?? 0.5} digits={(d.step ?? 0.5) < 1 ? 1 : 0} unit={d.unit} reset={d.def} extra={<button type="button" className="im-key" aria-label={`${d.name}: point on the timeline`} data-tip="Point on the timeline" onClick={() => addPoints([stepDial(s.id, s.kind, d.id)], inked().map((x) => x.id))}><IconDiamond size={12} /></button>} onChange={(x) => up(d.id, x)} />)}
      {m.dials.filter((d) => d.pick).map((d) => <div key={d.id} className="ms-line"><span>{d.name}</span><div className="ms-pick" role="radiogroup" aria-label={d.name}>{d.pick!.map((l, k) => <button key={l} type="button" role="radio" aria-checked={v[d.id] === k} onClick={() => up(d.id, k)}>{l}</button>)}</div></div>)}</div>}</li>;
};
const Adder: React.FC = () => <Pop tip="Add a step" className="im-chip" wide button={<><IconPlus size={15} />Step</>}>{(shut) => <div className="im-steplist">{GROUPS.map((g) => <section key={g}><h4>{g}</h4>{MAKERS.filter((m) => m.group === g).map((m) => <button key={m.kind} type="button" onClick={() => { shut(); addStep(m.kind); }}><b>{m.name}</b><small>{m.tip}</small></button>)}</section>)}</div>}</Pop>;
/** Has the lines draw themselves and shows it at once, with the timeline beside it where there is room. */
let away = false; /** Stops, and leaves the whole line on show rather than half of it. */
const halt = () => { pause(); seek(away ? 0 : timeOf()?.len ?? 0); };
const drawNow = (long?: number, gap?: number, back?: boolean) => { if (!drawIn(long, gap, back)) return; away = !!back; if (!hands.api?.compact) hands.api?.show('time'); play(); };

const Ready: React.FC = () => <Pop tip="Ready-made rows of steps" className="im-chip" wide button="Ready-made">{(shut) => <div className="im-ready">{RECIPES.map(([k]) => <button key={k} type="button" className="im-chip" onClick={() => { shut(); cook(k); }}>{k}</button>)}</div>}</Pop>;
/** The brush on a line, what the line goes through, and how it draws itself. */
export const StrokePane: React.FC<PaneProps> = () => {
  useDoc(); const running = useSyncExternalStore(onTime, () => moment.playing), all = lines(), n = all.find((x) => x.ink) ?? all[0], k = n?.ink, [long, setLong] = useState(1.2), [gap, setGap] = useState(0.6); if (!n) return <div className="ms-insp-body"><p className="ms-note">Select a line or a shape. A brush can run along it, and the line can go through steps that bend, copy or move it. Switch on “Keep as lines” to paint strokes that stay lines.</p></div>;
  const mine: Brush | undefined = k && { ...k.brush, size: Math.min(n.strokeW, 40) }, steps = k?.steps ?? [];
  const pick = (label: string) => <Pop tip="Brushes" className="im-chip" wide button={label}>{(shut) => <Brushes small onPick={shut} onTake={(name, kit) => giveBrush({ hard: 0.9, flow: 1, space: 0.1, tolerance: 0, size: n.strokeW || 12, ...kit, name })} />}</Pop>;
  return <div className="ms-insp-body" key={n.id}>
    <Sect name="Brush on the line">{mine ? <><div className="im-now"><Stroke brush={mine} w={260} h={56} /></div><div className="im-wrap">{pick(k!.brush.name ?? 'Own brush')}<button type="button" className="im-chip" onClick={() => giveBrush()}>The one in hand</button><button type="button" className="im-chip" onClick={takeBrush}>Take it off</button></div>
      <div className="ms-line"><span>Colour</span><div><Ink label="Colour of the line" value={n.stroke} onChange={(c) => c && patchDeep((x) => (x.ink ? { stroke: c } : {}), 'stroke')} />{k!.color2 && <Ink label="Second colour" value={k!.color2} onChange={(c) => c && upInk({ color2: c }, 'ink2')} />}<Nr label="Size" value={n.strokeW} min={0.5} max={1000} step={0.5} onChange={(strokeW) => patchDeep((x) => (x.ink ? { strokeW } : {}), 'sw')} /></div></div><div className="im-wrap"><button type="button" className="im-chip" data-tip="Another roll of the dice for scattered marks" onClick={() => upInk({ seed: 1 + Math.floor(Math.random() * 1e6) })}>Other chance</button></div></>
      : <><p className="ms-note">This outline is plain. Give it a brush and it stays a line you can bend.</p><div className="im-wrap">{pick('Choose a brush')}<button type="button" className="im-chip" onClick={() => giveBrush()}>The one in hand</button></div></>}</Sect>
    <Sect name="What the line goes through"><ol className="im-steps">{k && steps.length > 0 && <li className="im-step-end">The line</li>}{steps.map((s, i) => <Card key={s.id} s={s} i={i} n={steps.length} />)}{k && steps.length > 0 && <li className="im-step-end">The brush paints it</li>}</ol><div className="im-wrap"><Adder /><Ready />{steps.length > 1 && <button type="button" className="im-chip" onClick={() => upInk({ steps: undefined })}><IconX size={14} />All off</button>}</div></Sect>
    <Sect name="Drawing itself">{k && <><Fader label="Drawn from" value={k.from ?? 0} min={0} max={1} {...pc} reset={0} onChange={(from) => upInk({ from }, 'inkfrom')} /><Fader label="Drawn up to" value={k.to ?? 1} min={0} max={1} {...pc} reset={1} onChange={(to) => upInk({ to }, 'inkto')} /></>}
      <Fader label="Takes" value={long} min={0.1} max={10} step={0.1} digits={1} unit=" s" reset={1.2} onChange={setLong} />{all.length > 1 && <Fader label="Next one starts after" value={gap} min={0} max={1.5} {...pc} reset={0.6} onChange={setGap} />}<div className="im-wrap"><button type="button" className="ms-btn" onClick={() => drawNow(long, gap)}>Draw itself</button><button type="button" className="im-chip" onClick={() => drawNow(long, gap, true)}>Wipe itself away</button>{running && <button type="button" className="im-chip" onClick={halt}>Stop</button>}</div></Sect></div>;
};
/** The entries for a line in the menus. */
export const inkActs = (): Acts => { const l = lines(), k = inked(), s = k[0]?.ink?.steps ?? []; if (!l.length) return []; return [{ name: k.length ? 'Swap for the brush in hand' : 'Give it the brush in hand', run: () => giveBrush() }, { name: 'Take the brush off', off: !k.length, run: takeBrush }, null, { name: 'Add a step', more: () => MAKERS.map((m) => ({ name: m.name, run: () => addStep(m.kind) })) }, { name: 'Ready-made', more: () => RECIPES.map(([r]) => ({ name: r, run: () => cook(r) })) }, ...s.map((x) => ({ name: stepName(x), on: !x.off, run: () => muteStep(x.id) })), null, { name: 'Draw itself', run: () => drawNow() }, { name: 'Wipe itself away', run: () => drawNow(1.2, 0.6, true) }]; };
