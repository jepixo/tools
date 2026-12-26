import React, { useRef } from 'react';
import { IconEye, IconEyeOff, IconMathFunction, IconTrash } from '@tabler/icons-react';
import { cx } from '../../ui';
import type { DialFormula } from './dial';
import { Insert } from './finder';
import { formula, trial } from './formula';
import type { Fn, Span } from './keys';
import { Fader, IconButton, Pick, uid } from './kit';
import { Pop } from './panes';
import type { Acts } from './Ctx';
import type { Dot } from './curves';

export const KINDS: { kind: Fn['kind']; name: string; say: string }[] = [
  { kind: 'wiggle', name: 'Wiggle', say: 'Moves around by chance' }, { kind: 'wave', name: 'Wave', say: 'Swings up and down' }, { kind: 'loop', name: 'Loop', say: 'Repeats the points after the last one' },
  { kind: 'drift', name: 'Drift', say: 'Keeps going one way' }, { kind: 'steps', name: 'Steps', say: 'Jumps instead of gliding' }, { kind: 'formula', name: 'Formula', say: 'Typed, like an After Effects expression' },
];
export const fresh = (kind: Fn['kind'], at: number): Fn => {
  const b = { id: uid(), at }, seed = Math.floor(Math.random() * 1e6);
  switch (kind) { case 'wiggle': return { ...b, kind, rate: 2, amount: 0.1, rough: 1, seed }; case 'wave': return { ...b, kind, rate: 0.5, amount: 0.1, shape: 'sine' }; case 'loop': return { ...b, kind, way: 'repeat' }; case 'drift': return { ...b, kind, amount: 0.05 }; case 'steps': return { ...b, kind, rate: 6 }; default: return { ...b, kind, text: 'wiggle(2, 10)', seed }; }
};
/** The points and functions of a slider, for its menu. */
export const pointActs = (o: { dot: Dot; fns: Fn[]; at: number; setFns: (l: Fn[] | undefined) => void; clear: () => void; graph: () => void }): Acts => [
  { name: o.dot.here ? 'Remove the point here' : 'Add a point here', run: o.dot.toggle }, { name: 'Point before', off: !o.dot.prev, run: o.dot.prev }, { name: 'Point after', off: !o.dot.next, run: o.dot.next }, { name: 'Remove all points', off: !o.dot.any, run: o.clear }, null,
  { name: 'Add a function', more: () => KINDS.map((k) => ({ name: k.name, off: k.kind === 'loop' && o.fns.some((f) => f.kind === 'loop'), run: () => o.setFns([...o.fns, fresh(k.kind, o.at)]) })) }, { name: 'Remove its functions', off: !o.fns.length, run: () => o.setFns(undefined) }, { name: 'Show its curve', run: o.graph },
];
/** The formula among the functions of a slider, for the field that shows its value. */
export const formulaOf = (fns: Fn[] | undefined, at: number, put: (l: Fn[] | undefined) => void): DialFormula => {
  const l = fns ?? [], now = l.filter((f) => f.kind === 'formula' && !f.off).pop(), out = (n: Fn[]) => put(n.length ? n : undefined);
  return { text: now?.kind === 'formula' ? now.text : undefined, put: (t) => { const bare = t?.replace(/^\s*=\s*/, ''), text = bare !== undefined && formula(bare).error ? t! : bare; out(text === undefined ? l.filter((f) => f !== now) : now ? l.map((f) => (f === now ? { ...f, text } as Fn : f)) : [...l, { ...fresh('formula', at), text } as Fn]); } };
};
const Typed: React.FC<{ f: Extract<Fn, { kind: 'formula' }>; hint: string; set: (text: string, tag?: string) => void }> = ({ f, hint, set }) => {
  const box = useRef<HTMLTextAreaElement>(null), bad = trial(f.text);
  return <><textarea ref={box} className="ms-field fn-text" rows={Math.min(8, Math.max(2, f.text.split('\n').length))} value={f.text} aria-label="Formula" aria-invalid={!!bad} spellCheck={false} autoCapitalize="off" autoCorrect="off" onKeyDown={(e) => e.stopPropagation()} onChange={(e) => set(e.target.value, 't')} />
    <p className={cx('ms-note', bad && 'is-bad')} role="status">{bad ?? hint}</p><Insert box={box} onText={(t) => set(t)} />
    <div className="fn-samples">{SAMPLES.map((s) => <button key={s} type="button" className="ms-chip" onClick={() => set(s)}>{s}</button>)}</div></>;
};
const SAMPLES = ['wiggle(2, 10)', 'value + sin(time * 4) * 10', 'loopOut("pingpong")', 'time * 90', 'value + 40 * exp(-3 * time) * cos(12 * time)', 'linear(time, 0, 2, 0, 100)'];

/** What a slider does by itself. They work from top to bottom, on top of the points. */
export const Functions: React.FC<{ name: string; span: Span; points: number; fns: Fn[]; at: number; onChange: (l: Fn[] | undefined, tag?: string) => void }> = ({ name, span, points, fns, at, onChange }) => {
  const put = (l: Fn[], tag?: string) => onChange(l.length ? l : undefined, tag);
  const pct = { min: 0, step: 0.005, scale: 100, digits: 1, unit: '%' };
  return (
    <div className="fn-list">
      <b className="fn-title">{name}</b>
      {fns.map((f) => {
        const set = (patch: object, tag?: string) => put(fns.map((x) => (x === f ? ({ ...x, ...patch } as Fn) : x)), tag && f.id + tag);
        return <section key={f.id} className={cx('fn', f.off && 'is-off')}>
          <header><b>{KINDS.find((k) => k.kind === f.kind)!.name}</b><IconButton tip={f.off ? 'Turn on' : 'Turn off'} onClick={() => set({ off: !f.off })}>{f.off ? <IconEyeOff size={17} /> : <IconEye size={17} />}</IconButton><IconButton tip="Remove" onClick={() => put(fns.filter((x) => x !== f))}><IconTrash size={17} /></IconButton></header>
          {(f.kind === 'wiggle' || f.kind === 'wave') && <><Fader label="Times a second" value={f.rate} min={0.05} max={20} step={0.05} digits={2} reset={2} onChange={(rate) => set({ rate }, 'r')} /><Fader label="How far" value={f.amount} max={1} {...pct} reset={0.1} onChange={(amount) => set({ amount }, 'a')} /></>}
          {f.kind === 'wiggle' && <><Fader label="Roughness" value={f.rough} min={1} max={6} step={1} reset={1} onChange={(rough) => set({ rough }, 'o')} /><button type="button" className="ms-chip" onClick={() => set({ seed: Math.floor(Math.random() * 1e6) })}>Another way</button></>}
          {f.kind === 'wave' && <Pick label="Shape" value={f.shape} items={[{ value: 'sine', label: 'Sine' }, { value: 'triangle', label: 'Triangle' }, { value: 'square', label: 'Square' }, { value: 'saw', label: 'Saw' }]} onChange={(shape) => set({ shape })} />}
          {f.kind === 'loop' && <><Pick label="Way" value={f.way} items={[{ value: 'repeat', label: 'Repeat' }, { value: 'back', label: 'Back and forth' }, { value: 'on', label: 'Carry on' }]} onChange={(way) => set({ way })} />{points < 2 && <p className="ms-note">Add at least two points for it to repeat.</p>}</>}
          {f.kind === 'drift' && <Fader label="A second" value={f.amount} {...pct} min={-1} max={1} reset={0.05} onChange={(amount) => set({ amount }, 'a')} />}
          {f.kind === 'steps' && <Fader label="Steps a second" value={f.rate} min={0.5} max={30} step={0.5} digits={1} reset={6} onChange={(rate) => set({ rate }, 'r')} />}
          {f.kind === 'formula' && <Typed f={f} set={(text, tag) => set({ text }, tag)} hint={`“value” is the slider${Math.abs(span.max * (span.scale ?? 1)) > 1e5 ? '' : `, from ${+(span.min * (span.scale ?? 1)).toFixed(2)} to ${+(span.max * (span.scale ?? 1)).toFixed(2)}`}. “time” is in seconds.`} />}
        </section>;
      })}
      <div className="fn-add">{KINDS.map((k) => <button key={k.kind} type="button" disabled={k.kind === 'loop' && fns.some((f) => f.kind === 'loop')} onClick={() => put([...fns, fresh(k.kind, at)])}><b>{k.name}</b><span>{k.say}</span></button>)}</div>
    </div>
  );
};

export const FnButton: React.FC<React.ComponentProps<typeof Functions> & { label?: string }> = ({ label, ...p }) => {
  const live = p.fns.filter((f) => !f.off).length;
  return <Pop wide tip={`${p.name}: functions`} className={cx('fn-b', p.fns.length > 0 && 'has', p.fns.length > 0 && !live && 'is-off', !!label && 'is-long')} button={<><IconMathFunction size={label ? 17 : 15} stroke={2.2} />{label}{label && p.fns.length ? ` ${p.fns.length}` : ''}</>}>{() => <Functions {...p} />}</Pop>;
};
