import React from 'react';
import { cx } from '../../ui';
import { Choose, Count, Fader, Pick } from '../media/kit';
import { Shape } from './AspectPicker';
import { ASPECTS, FPS, SHORTS, endOf, shortOf, setOf, sizeOf, timecode, type Aspect, type Project, type Settings } from './model';
import { useStudio } from './studio';

/** What to change for another shape. One of your own starts from the size there is. */
export const shapeTo = (p: Project, aspect: Aspect): Partial<Project> => { if (aspect !== 'own' || p.set?.own) return { aspect }; const { w, h } = sizeOf(p); return { aspect, set: { ...p.set, own: [w, h] } }; };
export const AspectPicker: React.FC<{ project: Project; onChange: (p: Partial<Project>) => void }> = ({ project, onChange }) => (
  <div className="ms-aspects" role="radiogroup" aria-label="Shape">{[...(Object.keys(ASPECTS) as Aspect[]), 'own' as const].map((a) => <button key={a} type="button" role="radio" aria-checked={a === project.aspect} onClick={() => onChange(shapeTo(project, a))}><span><Shape ratio={a === 'own' ? setOf(project).own : ASPECTS[a]} own={a === 'own'} /></span>{a === 'own' ? 'Custom' : a}</button>)}</div>
);
/** What holds for the whole project. An export starts from these. */
export const ProjectSettings: React.FC = () => {
  const { project, name, setName, onProject, quality, setQuality } = useStudio(), v = setOf(project), { w, h } = sizeOf(project), own = project.aspect === 'own';
  const set = (p: Partial<Settings>, tag?: string) => onProject({ set: { ...project.set, ...p } }, tag);
  return (
    <div className="ms-insp-body is-many is-project">
      <section>
        <label className="ms-line"><span>Name</span><input className="ms-field" value={name} placeholder="Untitled" spellCheck={false} onChange={(e) => setName(e.target.value)} /></label>
        <Choose label="Preset" value={own ? 'own' : shortOf(project)} items={[...SHORTS.map(([n, word]) => { const z = sizeOf(project, n); return [n, `${word} (${z.w} × ${z.h})`] as [string | number, string]; }), ['own', 'Custom']]} onChange={(val) => (val === 'own' ? onProject(shapeTo(project, 'own')) : onProject({ aspect: own ? '16:9' : project.aspect, set: { ...project.set, short: Number(val) } }))} />
        <div className="ms-line"><span>Size</span><div><Count label="Width" value={own ? v.own[0] : w} min={16} max={8192} step={2} onChange={(n) => onProject({ aspect: 'own', set: { ...project.set, own: [Math.round(n / 2) * 2, own ? v.own[1] : h] } })} />×<Count label="Height" value={own ? v.own[1] : h} min={16} max={8192} step={2} onChange={(n) => onProject({ aspect: 'own', set: { ...project.set, own: [own ? v.own[0] : w, Math.round(n / 2) * 2] } })} /></div></div>
        <Choose label="Frame rate" value={v.fps} items={FPS.map((n) => [n, `${n} fps`])} onChange={(n) => set({ fps: Number(n) })} />
      </section>
      <section><div className="ms-sub">Shape</div><AspectPicker project={project} onChange={onProject} /></section>
      <section>
        <div className="ms-sub">Behind the clips</div>
        <div className="ms-backs">{['#000000', '#ffffff', '#F2AA00', '#3FC8FF', '#FF4A4A', '#3FC557'].map((c) => <button key={c} type="button" aria-label={c} aria-pressed={project.back === c} style={{ background: c }} onClick={() => onProject({ back: c })} />)}<button type="button" className={cx('is-blur')} aria-pressed={project.back === 'blur'} onClick={() => onProject({ back: 'blur' })}>Blur</button><button type="button" className="is-blur" aria-pressed={project.back === 'none'} onClick={() => onProject({ back: 'none' })}>None</button></div>
        {project.back === 'none' && <p className="ms-note">Turn on a see-through background in the export to keep it. Else it is black.</p>}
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
