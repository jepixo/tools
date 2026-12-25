import React from 'react';
import { cx } from '../../ui';
import { Fader, Pick, clamp } from '../media/kit';
import { Shape } from './AspectPicker';
import { ASPECTS, FPS, SHORTS, endOf, shortOf, setOf, sizeOf, timecode, type Aspect, type Project, type Settings } from './model';
import { useStudio } from './studio';

/** What to change for another shape. One of your own starts from the size there is. */
export const shapeTo = (p: Project, aspect: Aspect): Partial<Project> => { if (aspect !== 'own' || p.set?.own) return { aspect }; const { w, h } = sizeOf(p); return { aspect, set: { ...p.set, own: [w, h] } }; };
export const AspectPicker: React.FC<{ project: Project; onChange: (p: Partial<Project>) => void }> = ({ project, onChange }) => (
  <div className="ms-aspects" role="radiogroup" aria-label="Shape">{[...(Object.keys(ASPECTS) as Aspect[]), 'own' as const].map((a) => <button key={a} type="button" role="radio" aria-checked={a === project.aspect} onClick={() => onChange(shapeTo(project, a))}><span><Shape ratio={a === 'own' ? setOf(project).own : ASPECTS[a]} own={a === 'own'} /></span>{a === 'own' ? 'Custom' : a}</button>)}</div>
);
/** A number that is taken over when you are done typing. */
export const Count: React.FC<{ label: string; value: number; min: number; max: number; onChange: (n: number) => void }> = ({ label, value, min, max, onChange }) => <input key={value} className="ms-field ms-count" inputMode="decimal" aria-label={label} defaultValue={value} onFocus={(e) => e.currentTarget.select()} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') { e.currentTarget.value = String(value); e.currentTarget.blur(); } }} onBlur={(e) => { const n = Number(e.target.value.replace(',', '.')); if (Number.isFinite(n) && n > 0) { const v = clamp(n, min, max); e.target.value = String(v); if (v !== value) onChange(v); } else e.target.value = String(value); }} />;
export const Choose: React.FC<{ label: string; value: string | number; items: [string | number, string][]; onChange: (v: string) => void }> = ({ label, value, items, onChange }) => <label className="ms-line"><span>{label}</span><select className="ms-field" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>{items.map(([v, name]) => <option key={v} value={v}>{name}</option>)}</select></label>;

/** What holds for the whole project. An export starts from these. */
export const ProjectSettings: React.FC = () => {
  const { project, name, setName, onProject, quality, setQuality } = useStudio(), v = setOf(project), { w, h } = sizeOf(project), own = project.aspect === 'own';
  const set = (p: Partial<Settings>, tag?: string) => onProject({ set: { ...project.set, ...p } }, tag);
  return (
    <div className="ms-insp-body is-many is-project">
      <section>
        <label className="ms-line"><span>Name</span><input className="ms-field" value={name} placeholder="Untitled" spellCheck={false} onChange={(e) => setName(e.target.value)} /></label>
        {own ? <div className="ms-line"><span>Size</span><div><Count label="Width" value={v.own[0]} min={16} max={8192} onChange={(n) => set({ own: [Math.round(n / 2) * 2, v.own[1]] })} />×<Count label="Height" value={v.own[1]} min={16} max={8192} onChange={(n) => set({ own: [v.own[0], Math.round(n / 2) * 2] })} /></div></div>
          : <Choose label="Size" value={shortOf(project)} items={SHORTS.map(([n, word]) => { const z = sizeOf(project, n); return [n, `${word}, ${z.w} × ${z.h}`]; })} onChange={(n) => set({ short: Number(n) })} />}
        <Choose label="Frame rate" value={v.fps} items={FPS.map((n) => [n, `${n} fps`])} onChange={(n) => set({ fps: Number(n) })} />
      </section>
      <section><div className="ms-sub">Shape</div><AspectPicker project={project} onChange={onProject} /></section>
      <section>
        <div className="ms-sub">Behind the clips</div>
        <div className="ms-backs">{['#000000', '#ffffff', '#F2AA00', '#3FC8FF', '#FF4A4A', '#3FC557'].map((c) => <button key={c} type="button" aria-label={c} aria-pressed={project.back === c} style={{ background: c }} onClick={() => onProject({ back: c })} />)}<button type="button" className={cx('is-blur')} aria-pressed={project.back === 'blur'} onClick={() => onProject({ back: 'blur' })}>Blur</button><button type="button" className="is-blur" aria-pressed={project.back === 'none'} onClick={() => onProject({ back: 'none' })}>None</button></div>
        {project.back === 'none' && <p className="ms-note">An exported video shows black here.</p>}
      </section>
      <section>
        <div className="ms-sub">New on the timeline</div>
        <Fader label="A picture stays" value={v.still} min={0.5} max={20} step={0.5} digits={1} unit="s" reset={4} onChange={(still) => set({ still }, 'still')} />
        <Fader label="A transition takes" value={v.cut} min={0.1} max={2} step={0.1} digits={1} unit="s" reset={0.5} onChange={(cut) => set({ cut }, 'cut')} />
        <div className="ms-line"><span>Preview</span><Pick label="Preview" value={String(quality)} items={[{ value: '1', label: 'Full' }, { value: '0.5', label: 'Half' }, { value: '0.25', label: 'Quarter' }]} onChange={(q) => setQuality(Number(q))} /></div>
        <p className="ms-note">{w} × {h}, {timecode(endOf(project), v.fps)} long, {project.clips.length} {project.clips.length === 1 ? 'clip' : 'clips'}</p>
      </section>
    </div>
  );
};
