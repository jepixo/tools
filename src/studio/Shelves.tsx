/** Two shelves that any studio can show: finished looks for words, and movements for layers. They only say what was picked. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { IconPlus, IconX } from '@tabler/icons-react';
import { cx } from '../ui';
import { Choose, Fader } from '../tools/media/kit';
import { drawNodeAt } from './at';
import { useFont, wordsReady } from './fonts';
import { LOOKS, LOOK_SETS, wantsDark, wearLook, type TextLook } from './looks';
import { make, styleReach, type Play, type Show, type TextNode } from './model';
import { ARRIVE, KEEP, actOf, playOf, type Act } from './show';
import { fit } from './text';
import './shelves.css';

const none = () => {}, still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** True once the element has been near the view, and whether it is there now. */
function useNear(el: React.RefObject<HTMLElement | null>) { const [near, setNear] = useState(false); useEffect(() => { const o = new IntersectionObserver((l) => setNear(l[l.length - 1].isIntersecting), { rootMargin: '80px' }); if (el.current) o.observe(el.current); return () => o.disconnect(); }, [el]); return near; }
/** Makes the drawing as sharp as the screen and says how large it is. */
function clean(c: HTMLCanvasElement) { const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (!w || !h) return null; const W = Math.round(w * d), H = Math.round(h * d); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d')!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); return { g, w, h, d }; }
const words = (text: string, size: number, p: Partial<TextNode> = {}) => { const n = make.text({ x: 0, y: 0, w: 10, h: size }, text, { size, auto: true, ...p }) as TextNode; return { ...fit(n, text), x: 0, y: 0 }; };

/* ---------- looks ---------- */
const LookTile: React.FC<{ look: TextLook; on: boolean; onPick: (l: TextLook) => void }> = ({ look, on, onPick }) => {
  const box = useRef<HTMLButtonElement>(null), pic = useRef<HTMLCanvasElement>(null), near = useNear(box), [done, setDone] = useState(false);
  useEffect(() => {
    if (!near || done) return; let live = true;
    const draw = () => { const c = pic.current; if (!c || !live) return; const s = clean(c); if (!s) return; const n = wearLook(words(look.name, 40), look), m = styleReach(n.styles) + (n.shadow ? 4 : 0) + 3, k = Math.min(1.1, (s.w - 8) / (n.w + m * 2), (s.h - 4) / (n.h + m * 2)); s.g.setTransform(s.d * k, 0, 0, s.d * k, (s.d * (s.w - n.w * k)) / 2, (s.d * (s.h - n.h * k)) / 2); drawNodeAt(s.g, n, { fields: [], scale: s.d * k, ready: none }, 0, 0); };
    void wordsReady([{ font: look.font, weight: look.weight, italic: !!look.italic, text: look.name }]).then(() => { if (!live) return; draw(); setDone(true); }); return () => { live = false; };
  }, [near, done, look]);
  return <button ref={box} type="button" className={cx('lk-look', wantsDark(look) && 'is-dark', done && 'is-done')} aria-label={`${look.set}, ${look.name}`} aria-pressed={on} data-tip={look.name} onClick={() => onPick(look)}><canvas ref={pic} aria-hidden /></button>;
};
const Chips: React.FC<{ label: string; items: string[]; value: string; onChange: (v: string) => void }> = ({ label, items, value, onChange }) => <div className="lk-chips" role="tablist" aria-label={label}>{items.map((x) => <button key={x} type="button" role="tab" aria-selected={x === value} onClick={(e) => { onChange(x); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }}>{x}</button>)}</div>;
/** Every look, by kind. `chosen` says that picking one changes a text instead of adding one. */
export const TextLooks: React.FC<{ chosen?: string; onPick: (l: TextLook) => void; onNew: () => void }> = ({ chosen, onPick, onNew }) => {
  const [set, setSet] = useState('All'), list = useMemo(() => (set === 'All' ? LOOKS : LOOKS.filter((l) => l.set === set)), [set]), pick = (l: TextLook) => { void useFont(l.font); onPick(l); };
  return <div className="lk"><div className="lk-head"><button type="button" className="ms-btn" onClick={onNew}><IconPlus size={16} />New text</button><p>{chosen ? 'A style changes the selected text.' : 'A style adds a new text.'}</p></div><Chips label="Kinds of style" items={['All', ...LOOK_SETS]} value={set} onChange={setSet} /><div className="lk-looks" key={set}>{list.map((l) => <LookTile key={l.id} look={l} on={false} onPick={pick} />)}</div></div>;
};

/* ---------- movements ---------- */
const running = new Set<(now: number) => void>(); let raf = 0, last = 0;
const beat = (now: number) => { raf = running.size ? requestAnimationFrame(beat) : 0; if (now - last < 32) return; last = now; running.forEach((f) => f(now)); };
const onBeat = (f: (now: number) => void) => { running.add(f); raf ||= requestAnimationFrame(beat); return () => { running.delete(f); }; };
type Kind = keyof Show;
const REST = 0.9, KINDS: [Kind, string][] = [['in', 'In'], ['out', 'Out'], ['loop', 'Loop']];
const MoveTile: React.FC<{ act: Act; kind: Kind; on: boolean; onPick: (a: Act) => void }> = ({ act, kind, on, onPick }) => {
  const box = useRef<HTMLButtonElement>(null), pic = useRef<HTMLCanvasElement>(null), near = useNear(box), over = useRef(false);
  useEffect(() => {
    if (!near) return; const c = pic.current!, ink = getComputedStyle(c).color, long = Math.min(1.6, act.long), n = { ...words(act.by === 'line' ? 'One\nTwo' : act.by === 'word' ? 'One two' : 'Hello', act.by === 'line' ? 19 : act.by === 'word' ? 21 : 26, { weight: 700, fill: hexOf(ink), align: 'center', line: 1.15 }), show: { [kind]: { ...playOf(act), long: kind === 'loop' ? act.long : long } } } as TextNode, len = kind === 'loop' ? 1e6 : long + REST; let from = 0;
    const draw = (t: number) => { const s = clean(c); if (!s) return; const k = Math.min(1, (s.w - 14) / n.w); s.g.setTransform(s.d * k, 0, 0, s.d * k, (s.d * (s.w - n.w * k)) / 2, (s.d * (s.h - n.h * k)) / 2); drawNodeAt(s.g, n, { fields: [], scale: s.d * k, ready: none }, t, len); };
    const rest = () => draw(kind === 'in' ? len : kind === 'out' ? 0 : 0.01), calm = still(); rest(); return onBeat((now) => { if (calm && !over.current) { if (from) { from = 0; rest(); } return; } from ||= now; const t = (now - from) / 1000; draw(kind === 'loop' ? t : t % (len + 0.15)); });
  }, [near, act, kind]);
  return <button ref={box} type="button" className="lk-move" aria-pressed={on} onPointerEnter={() => { over.current = true; }} onPointerLeave={() => { over.current = false; }} onClick={() => onPick(act)}><canvas ref={pic} aria-hidden /><span>{act.name}</span></button>;
};
const hexOf = (css: string) => { const c = document.createElement('canvas').getContext('2d')!; c.fillStyle = css; const v = c.fillStyle; return v.startsWith('#') ? v : '#888888'; };
const pc = { scale: 100, unit: '%' };
/** Ways in, ways out and movements that go on, with their settings. `show` is what the chosen layer has now. */
export const Moves: React.FC<{ show?: Show; /** The chosen layer is a text. */ text: boolean; onShow: (kind: Kind, p: Play | undefined, picked: boolean) => void; /** Further settings of the movement in hand. */ more?: (kind: Kind, p: Play) => React.ReactNode }> = ({ show, text, onShow, more }) => {
  const [kind, setKind] = useState<Kind>('in'), all = kind === 'loop' ? KEEP : ARRIVE, sets = useMemo(() => [...new Set(all.map((a) => a.set))], [all]), [set, setSet] = useState('All'), now = show?.[kind], act = now && actOf(now.id, kind), up = (p: Partial<Play>) => now && onShow(kind, { ...now, ...p }, false), list = set === 'All' || !sets.includes(set) ? all : all.filter((a) => a.set === set);
  return <div className="lk"><div className="lk-kinds" role="tablist" aria-label="When">{KINDS.map(([k, name]) => <button key={k} type="button" role="tab" aria-selected={k === kind} onClick={() => setKind(k)}>{name}{show?.[k] && <i aria-label="in use" />}</button>)}</div>
    <Chips label="Kinds of movement" items={['All', ...sets]} value={sets.includes(set) ? set : 'All'} onChange={setSet} />
    {now && act && <div className="lk-dials"><header><b>{act.name}</b><button type="button" className="ms-btn" onClick={() => onShow(kind, undefined, false)}><IconX size={15} />Remove</button></header>
      <Fader label={kind === 'loop' ? 'One round' : 'Length'} value={now.long} min={0.1} max={6} step={0.05} digits={2} unit=" s" reset={act.long} onChange={(long) => up({ long })} /><Fader label="Strength" value={now.much ?? 1} min={0} max={3} {...pc} reset={1} onChange={(much) => up({ much })} />
      <Choose label="Moves by" value={now.by} items={text ? [['letter', 'Letter'], ['word', 'Word'], ['line', 'Line'], ['whole', 'All at once']] : [['letter', 'Tiles'], ['word', 'Columns'], ['line', 'Bands'], ['whole', 'All at once']]} onChange={(by) => up({ by: by as Play['by'], ...(now.by === 'whole' && kind !== 'loop' && !now.gap && { gap: 0.6 }) })} />
      {kind !== 'loop' && now.by !== 'whole' && <><Fader label="One after another" value={now.gap} min={0} max={0.95} {...pc} reset={act.gap} onChange={(gap) => up({ gap })} /><Choose label="Starts with" value={now.order ?? 'first'} items={[['first', 'The first'], ['last', 'The last'], ['middle', 'The middle'], ['edges', 'Both ends'], ['mixed', 'Any, at random']]} onChange={(order) => up({ order: order as Play['order'] })} /></>}{more?.(kind, now)}</div>}
    <div className="lk-moves">{list.map((a) => <MoveTile key={`${kind}${a.id}`} act={a} kind={kind} on={now?.id === a.id} onPick={(x) => onShow(kind, playOf(x), true)} />)}</div></div>;
};
