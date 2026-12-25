import React, { useLayoutEffect, useRef, useState } from 'react';
import { areaOf, nearColour, roomOf, tones } from '../../../studio/area';
import { addMask, livePaint } from '../../../studio/brush';
import { assets } from '../../../studio/assets';
import { maskRect } from '../../../studio/fx';
import { BLEND_SETS, blendName, find, rad, type Blend, type Cut, type Fade, type Mask, type Node } from '../../../studio/model';
import { plainFade } from '../../../studio/mix';
import { cutWith, maskFrom, uncut } from '../../../studio/ops';
import { canPath } from '../../../studio/commands';
import type { Way } from '../../../studio/Stage';
import { get, patch, selected, set, useStudio } from '../../../studio/store';
import { cx } from '../../../ui';
import { Fader } from '../../media/kit';
import { Ink, Sect, useDoc } from './bits';

const pc = { scale: 100, unit: '%' };
export const BlendPick: React.FC<{ value: Blend; onChange: (b: Blend) => void }> = ({ value, onChange }) => <select className="ms-field" aria-label="Blend" value={value} onChange={(e) => onChange(e.target.value as Blend)}>{BLEND_SETS.map(([g, l]) => <optgroup key={g} label={g}>{l.map((b) => <option key={b} value={b}>{blendName(b)}</option>)}</optgroup>)}</select>;
/** Paints on the selected area, or stops. */
export const quick = (on = !get().quick) => { if (on) set({ quick: true, mask: null, tool: 'brush', color: '#ffffff', color2: '#000000', seen: get().seen === 'off' ? 'red' : get().seen }); else set({ quick: false, tool: 'marquee' }); };
const Chip: React.FC<{ on?: boolean; tip?: string; off?: boolean; run: () => void; children: React.ReactNode }> = ({ on, tip, off, run, children }) => <button type="button" className={cx('im-chip', on && 'is-on')} aria-pressed={on} disabled={off} data-tip={tip} onClick={run}>{children}</button>;
/** How a mask is shown while one paints on it. */
export const Seen: React.FC = () => { const seen = useStudio((s) => s.seen) ?? 'off'; return <div className="ms-pick im-pick" role="radiogroup" aria-label="How the mask is shown">{([['off', 'Result'], ['red', 'Red'], ['grey', 'Mask']] as const).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={seen === k} onClick={() => set({ seen: k })}>{l}</button>)}</div>; };

/** Everything that hides parts of a layer. */
export const MaskSect: React.FC<{ n: Node }> = ({ n }) => {
  const { sel, mask } = useDoc(), m = n.mask, c = n.cut, s = selected(), up = (p: Partial<Mask>, key = '') => patch([n.id], (x) => ({ ...x, mask: x.mask && { ...x.mask, ...p } }), key), shape = (p: Partial<Cut>, key = '') => patch([n.id], (x) => ({ ...x, cut: x.cut && { ...x.cut, ...p } }), key), most = Math.max(20, Math.round(Math.min(n.w, n.h) / 3));
  if (s.length > 1) return s.some(canPath) ? <Sect name="Mask"><Chip run={() => cutWith()} tip="The highest shape cuts the others">Cut to the shape on top</Chip></Sect> : null;
  return <Sect name="Mask">{m ? <><div className="im-wrap"><Chip on={mask === n.id} run={() => set(mask === n.id ? { mask: null, tool: 'select' } : { sel: [n.id], mask: n.id, quick: false, tool: 'brush', color: m.invert ? '#ffffff' : '#000000', color2: m.invert ? '#000000' : '#ffffff' })}>{mask === n.id ? 'Stop painting' : 'Paint on it'}</Chip><Chip on={!!m.invert} run={() => up({ invert: !m.invert || undefined })}>Turned around</Chip><Chip on={!!m.off} run={() => up({ off: !m.off || undefined })}>Off</Chip><Chip run={() => { set({ mask: null }); patch(sel, { mask: undefined }); }}>Delete</Chip></div>
    <Fader label="Strength" value={m.density ?? 1} min={0} max={1} {...pc} reset={1} onChange={(v) => up({ density: v >= 1 ? undefined : v }, 'mden')} /><Fader label="Soft edge" value={m.feather ?? 0} min={0} max={most} step={0.5} digits={1} reset={0} onChange={(v) => up({ feather: v || undefined }, 'mfea')} />{mask === n.id && <div className="ms-line"><span>Show</span><div><Seen /></div></div>}</> : <div className="im-wrap"><Chip run={() => addMask([n.id])}>{areaOf() ? 'From the area' : 'Shows all'}</Chip>{!areaOf() && <Chip run={() => addMask([n.id], 'hide')}>Hides all</Chip>}{n.type !== 'adjust' && <><Chip run={() => maskFrom(n.id, 'light')} tip="Shows the layer where it is light">From its lights</Chip><Chip run={() => maskFrom(n.id, 'dark')} tip="Shows the layer where it is dark">From its darks</Chip></>}</div>}
    {c ? <><p className="im-lab">Shape</p><div className="im-wrap"><Chip on={!!c.invert} run={() => shape({ invert: !c.invert || undefined })}>Turned around</Chip><Chip on={!!c.off} run={() => shape({ off: !c.off || undefined })}>Off</Chip><Chip run={() => uncut(n.id)} tip="Makes it a layer again, to change it">Take out</Chip><Chip run={() => patch([n.id], { cut: undefined })}>Delete</Chip></div><Fader label="Soft edge" value={c.feather ?? 0} min={0} max={most} step={0.5} digits={1} reset={0} onChange={(v) => shape({ feather: v || undefined }, 'cfea')} /></> : <p className="ms-note">Select a shape along with this layer to cut it to that shape.</p>}</Sect>;
};
const OPEN: Fade = { of: 'light', own: [0, 1], under: [0, 1], soft: 0.1 };
/** Shows a layer by how bright it, or what lies beneath, is. */
export const FadeSect: React.FC<{ n: Node }> = ({ n }) => {
  const { sel } = useDoc(), f = n.fade ?? OPEN, up = (p: Partial<Fade>, key = 'fade') => { const o = { ...f, ...p }; patch(sel, { fade: plainFade(o) && o.of === 'light' ? undefined : o }, key); };
  const pair = (k: 'own' | 'under', name: string) => <><p className="im-lab">{name}</p><Fader label="From" value={f[k][0]} min={0} max={1} {...pc} reset={0} onChange={(v) => up({ [k]: [Math.min(v, f[k][1]), f[k][1]] }, `fa${k}`)} /><Fader label="To" value={f[k][1]} min={0} max={1} {...pc} reset={1} onChange={(v) => up({ [k]: [f[k][0], Math.max(v, f[k][0])] }, `fb${k}`)} /></>;
  return <Sect name="Show by brightness" shut end={n.fade && <button type="button" className="im-chip" onClick={() => patch(sel, { fade: undefined })}>Reset</button>}><div className="ms-line"><span>Look at</span><div><select className="ms-field" aria-label="Look at" value={f.of} onChange={(e) => up({ of: e.target.value as Fade['of'] }, '')}><option value="light">Brightness</option><option value="red">Red</option><option value="green">Green</option><option value="blue">Blue</option></select></div></div>{pair('own', 'This layer')}{pair('under', 'What lies beneath')}<Fader label="Soft" value={f.soft} min={0} max={0.6} {...pc} reset={0.1} onChange={(soft) => up({ soft }, 'fsoft')} /></Sect>;
};
/** Areas by brightness and by colour. */
export const ByTone: React.FC<{ shut: () => void }> = ({ shut }) => {
  const color = useStudio((s) => s.color), [reach, setReach] = useState(40), go = (a: number, b: number, s: number) => () => { tones(a, b, s); shut(); };
  return <div className="im-edge"><button type="button" onClick={go(0.66, 1, 0.3)}>The lights</button><button type="button" onClick={go(0.33, 0.66, 0.25)}>The middle tones</button><button type="button" onClick={go(0, 0.33, 0.3)}>The darks</button><div className="ms-line"><span>Near this colour</span><Ink label="Colour to select" value={color} onChange={(c) => c && set({ color: c })} /></div><Fader label="Reach" value={reach} min={2} max={150} step={1} onChange={setReach} /><button type="button" onClick={() => { nearColour(color, reach); shut(); }}>Select it</button></div>;
};

/** What a mask hides, in red or in grey, over the page. */
export const SeeMask: React.FC<{ w: Way }> = ({ w }) => {
  const ref = useRef<HTMLCanvasElement>(null), mask = useStudio((s) => s.mask), isQuick = useStudio((s) => s.quick), seen = useStudio((s) => s.seen) ?? 'off', area = useStudio((s) => s.area), rev = useStudio((s) => s.rev), n = mask ? find(w.page.nodes, mask) : undefined, on = seen !== 'off' && (isQuick || !!n?.mask);
  useLayoutEffect(() => {
    const c = ref.current; if (!c || !on) return; const d = Math.min(2, devicePixelRatio || 1); c.width = Math.round(w.dim.w * d); c.height = Math.round(w.dim.h * d); const g = c.getContext('2d')!, m = livePaint.now ?? (isQuick ? (area?.page === w.page.id ? area.canvas : null) : assets.get(n!.mask!.asset)?.canvas), r = isQuick ? (area?.page === w.page.id && !livePaint.now ? area.box : roomOf(w.page)) : maskRect(n!); g.setTransform(w.z * d, 0, 0, w.z * d, w.X(0) * d, w.Y(0) * d);
    if (!isQuick && n) { g.translate(n.x + n.w / 2, n.y + n.h / 2); g.rotate(rad(n.rot)); g.translate(-n.w / 2, -n.h / 2); if (n.type === 'image' && (n.flipX || n.flipY)) { g.translate(n.flipX ? n.w : 0, n.flipY ? n.h : 0); g.scale(n.flipX ? -1 : 1, n.flipY ? -1 : 1); } if (n.type === 'image') { g.beginPath(); g.rect(0, 0, n.w, n.h); g.clip(); } }
    const flip = !isQuick && !!n?.mask?.invert, red = seen === 'red'; g.fillStyle = red ? '#ff2020' : flip ? '#fff' : '#000'; const lay = () => m && g.drawImage(m, r.x, r.y, r.w, r.h);
    if (red) { if (flip) { lay(); g.globalCompositeOperation = 'source-in'; g.fillRect(r.x, r.y, r.w, r.h); } else { g.fillRect(r.x, r.y, r.w, r.h); g.globalCompositeOperation = 'destination-out'; lay(); } }
    // White shows, black hides.
    else { const o = document.createElement('canvas'); o.width = m?.width ?? 1; o.height = m?.height ?? 1; const q = o.getContext('2d')!; if (m) q.drawImage(m, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = flip ? '#000' : '#fff'; q.fillRect(0, 0, o.width, o.height); g.fillRect(r.x, r.y, r.w, r.h); g.drawImage(o, r.x, r.y, r.w, r.h); }
  }, [w, on, seen, n, area, rev, isQuick]);
  return on ? <canvas ref={ref} className="im-ants" style={{ width: w.dim.w, height: w.dim.h, opacity: seen === 'red' ? 0.5 : 1 }} /> : null;
};
