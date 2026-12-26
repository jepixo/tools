import React from 'react';
import { IconAlignCenter, IconAlignLeft, IconAlignRight, IconFlipHorizontal, IconFlipVertical, IconPlugConnected, IconRotateClockwise2, IconStack2, IconTrash, IconVolume, IconVolumeOff, IconX } from '@tabler/icons-react';
import { KeyDot, dotOf } from '../media/curves';
import { DialActs, DialFn } from '../media/dial';
import { FnButton, formulaOf, pointActs } from '../media/functions';
import { Fader, IconButton, Pick, useClock } from '../media/kit';
import { AUDIO_DIALS, CLIP_DIALS, GRADE_DIALS, MIXES, TEXT_DIALS, inside, lengthOf, lifted, still, valueOf, type AudioItem, type Clip, type Dial, type Mix, type Selection, type TextItem } from './model';
import { isQuiet } from './sound';
import { driveActs, drivenIn, feedOf, momentIn, nameOf } from './sockets';
import { useStudio } from './studio';
import { ProjectSettings } from './Settings';
import { FontPicker } from '../../studio/FontPicker';
import { Moves } from '../../studio/Shelves';
import { showOf } from './words';

export type ClipTab = 'video' | 'audio' | 'speed' | 'adjust' | 'fx';
const Colour: React.FC<{ label: string; value: string; none?: boolean; onChange: (v: string) => void }> = ({ label, value, none, onChange }) => (
  <div className="ms-line"><span>{label}</span><div>{none && <button type="button" className="ms-chip" aria-pressed={!value} onClick={() => onChange(value ? '' : '#1f1f1f')}>{value ? 'On' : 'Off'}</button>}{(value || !none) && <input type="color" aria-label={label} value={value || '#1f1f1f'} onChange={(e) => onChange(e.target.value)} />}</div></div>
);
const Flat: React.FC<{ children: React.ReactNode }> = ({ children }) => <div className="ms-insp-body">{children}</div>;

/** One slider of an item. Its diamond puts a point at the playhead, and from then on moving the slider sets the value for that moment. */
export const Turn: React.FC<{ sel: NonNullable<Selection>; dial: Dial; label?: string }> = ({ sel, dial, label }) => {
  const s = useStudio(), t = useClock(s.engine.clock), its = inside(s.project, sel); if (!its) return null;
  const k = its.of(t), from = feedOf(its.item, dial.id), ruled = !from && its.item.fns?.[dial.id]?.some((f) => f.kind === 'formula' && !f.off && !/\bvalue\b|wiggle|loopOut/.test(f.text)), v = valueOf(ruled ? drivenIn(its.item, k) : momentIn(its.item, k, !from), dial.id), now = Math.min(dial.max, Math.max(dial.min, v)), turn = (x: number) => s.turn(sel, { [dial.id]: x }, dial.id);
  const dot = dotOf(its.item.keys?.[dial.id], k, v, 'smooth', (keys, last) => s.setKeys(sel, dial.id, keys, last), (x) => { s.engine.pause(); s.engine.seek(its.at(x)); }), fns = its.item.fns?.[dial.id] ?? [];
  if (dial.names) return <div className="ms-line"><span>{label ?? dial.name}</span><div className="ms-choice"><select className="ms-field" aria-label={label ?? dial.name} value={Math.round(now)} onChange={(e) => turn(Number(e.target.value))}>{dial.names.map((x, i) => <option key={x} value={dial.min + i}>{x}</option>)}</select><KeyDot name={dial.name} dot={dot} /></div></div>;
  return <DialActs.Provider value={() => [...driveActs(s, sel, dial, s.colour.board), null, ...pointActs({ dot, fns, at: its.of(its.from), setFns: (l) => s.setFns(sel, dial.id, l), clear: () => s.setKeys(sel, dial.id, undefined, v), graph: () => { s.select(sel); s.graph(dial.id); } })]}><DialFn.Provider value={from ? null : formulaOf(fns, its.of(its.from), (l) => s.setFns(sel, dial.id, l))}><Fader label={label ?? dial.name} value={now} min={dial.min} max={dial.max} step={dial.step} scale={dial.scale} unit={dial.unit} digits={dial.digits} reset={dial.reset} onChange={turn}
    extra={from ? <button type="button" className="ms-chip nr-from" title="Take the wire off" onClick={() => s.feed(sel.id, dial.id)}><IconPlugConnected size={13} /><span>{nameOf(from, (its.item as Clip).nums!)}</span><IconX size={12} /></button> : <span className="kf-extra"><FnButton name={dial.name} span={dial} points={its.item.keys?.[dial.id]?.length ?? 0} fns={fns} at={its.of(its.from)} onChange={(l, tag) => s.setFns(sel, dial.id, l, tag)} /><KeyDot name={dial.name} dot={dot} /></span>} /></DialFn.Provider></DialActs.Provider>;
};
const dial = (l: Dial[], id: string) => l.find((d) => d.id === id)!;
export const Grading: React.FC<{ clip: Clip }> = ({ clip }) => <>{GRADE_DIALS.map((d) => <Turn key={d.id} sel={{ kind: 'clip', id: clip.id }} dial={d} />)}</>;
export const tabsOf = (film: boolean): { value: ClipTab; label: string }[] => [{ value: 'video', label: film ? 'Video' : 'Picture' }, ...(film ? [{ value: 'audio' as const, label: 'Audio' }, { value: 'speed' as const, label: 'Speed' }] : []), { value: 'adjust', label: 'Adjust' }, { value: 'fx', label: 'Effects' }];

export const Inspector: React.FC<{ tab: ClipTab }> = ({ tab }) => {
  const { setProject, engine, project, name, sel, byId: assets, onClip, onText, onAudio, onProject, gradeAll, clearGrade, remove, transition } = useStudio();
  const clip = sel?.kind === 'clip' ? project.clips.find((c) => c.id === sel.id) : undefined, text = sel?.kind === 'text' ? project.texts.find((t) => t.id === sel.id) : undefined, audio = sel?.kind === 'audio' ? project.audios.find((a) => a.id === sel.id) : undefined;
  if (sel?.kind === 'cut') { const c = project.clips.find((x) => x.id === sel.id); return <Flat><p className="ms-note">Choose a transition in the library. It plays as you pick it.</p>{c?.enter && <Fader label="Length" value={c.enter.duration} min={0.1} max={2} step={0.1} digits={1} unit="s" reset={0.5} onChange={(duration) => onClip(c.id, { enter: { ...c.enter!, duration } }, 'enter')} />}<button type="button" className="ms-btn" disabled={!c?.enter} onClick={() => transition(sel.id, null)}><IconTrash size={18} />Take it off</button></Flat>; }
  if (clip) {
    const film = assets.get(clip.asset)?.kind === 'video', now = tabsOf(film).some((x) => x.value === tab) ? tab : 'video', set = (patch: Partial<Clip>) => onClip(clip.id, patch, Object.keys(patch).join());
    return (
      <>
        <Flat key={now}>
          {now === 'video' && <>
            <Pick label="Fit" value={clip.fill ? 'fill' : 'fit'} items={[{ value: 'fit', label: 'Fit' }, { value: 'fill', label: 'Fill frame' }]} onChange={(v) => onClip(clip.id, { fill: v === 'fill' })} />
            {clip.over !== undefined && <label className="ms-line"><span>Mix as</span><select className="ms-field" aria-label="Mix as" value={clip.mix ?? 'source-over'} onChange={(e) => onClip(clip.id, { mix: e.target.value as Mix })}>{MIXES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>}
            {['scale', 'x', 'y', 'rotation', 'opacity'].map((id) => <Turn key={id} sel={sel!} dial={dial(CLIP_DIALS, id)} />)}
            <div className="ms-line"><span>Turn and mirror</span><div>
              <IconButton tip="Turn 90°" onClick={() => { const its = inside(project, sel)!, was = still(clip, its.of(engine.clock.t), true).rotation; onClip(clip.id, { rotation: ((was + 270) % 360) - 180 }); }}><IconRotateClockwise2 size={18} /></IconButton><IconButton tip="Mirror" on={clip.flipX} onClick={() => onClip(clip.id, { flipX: !clip.flipX })}><IconFlipHorizontal size={18} /></IconButton><IconButton tip="Flip" on={clip.flipY} onClick={() => onClip(clip.id, { flipY: !clip.flipY })}><IconFlipVertical size={18} /></IconButton>
            </div></div>
            <button type="button" className="ms-btn" onClick={() => setProject(lifted(project, clip.id))}><IconStack2 size={18} />{clip.over === undefined ? 'Put over the other clips' : 'Put on the main track'}</button>
            <Fader label="Fade in" value={clip.fadeIn} min={0} max={3} step={0.1} digits={1} unit="s" reset={0} onChange={(fadeIn) => set({ fadeIn })} /><Fader label="Fade out" value={clip.fadeOut} min={0} max={3} step={0.1} digits={1} unit="s" reset={0} onChange={(fadeOut) => set({ fadeOut })} />
          </>}
          {now === 'audio' && <>
            <Turn sel={sel!} dial={dial(CLIP_DIALS, 'volume')} />
            <button type="button" className="ms-btn" aria-pressed={clip.muted} onClick={() => onClip(clip.id, { muted: !clip.muted })}>{clip.muted ? <IconVolumeOff size={18} /> : <IconVolume size={18} />}{clip.muted ? 'Muted' : 'Mute this clip'}</button>
            {isQuiet(project) && <p className="ms-note">All clip sound is off. Turn it on beside the video track.</p>}
          </>}
          {now === 'speed' && <>
            <Fader label="Speed" value={clip.speed} min={0.25} max={4} step={0.05} digits={2} unit="×" reset={1} onChange={(speed) => set({ speed })} />
            <Pick label="Speed" value={String(clip.speed)} items={['0.5', '1', '1.5', '2', '3'].map((v) => ({ value: v, label: `${v}×` }))} onChange={(v) => onClip(clip.id, { speed: Number(v) })} />
            <div className="ms-line"><span>Length</span><b>{lengthOf(clip).toFixed(1)}s</b></div>
          </>}
          {now === 'adjust' && <>
            <Grading clip={clip} />
            <div className="ms-pair"><button type="button" className="ms-btn" onClick={() => clearGrade(clip.id)}>Reset</button><button type="button" className="ms-btn" onClick={() => gradeAll(clip.grade)}>Use on all clips</button></div>
          </>}
        </Flat>
      </>
    );
  }
  if (text) {
    const set = (patch: Partial<TextItem>) => onText(text.id, patch, Object.keys(patch).join());
    return (
      <>
        <Flat key={text.id}>
          {!text.sticker && <>
            <textarea className="ms-field" aria-label="Text" rows={3} value={text.text} onChange={(e) => set({ text: e.target.value })} />
            <div className="ms-line"><span>Font</span><FontPicker value={text.font} onChange={(font) => onText(text.id, { font })} /></div>
            <Fader label="Weight" value={text.weight ?? (text.font === 'Lexend' ? 700 : 400)} min={100} max={900} step={100} digits={0} onChange={(weight) => set({ weight })} />
            <div className="ms-line"><span>Italic</span><button type="button" className="ms-chip" aria-pressed={!!text.italic} onClick={() => onText(text.id, { italic: !text.italic || undefined })}>{text.italic ? 'On' : 'Off'}</button></div>
          </>}
          <Turn sel={sel!} dial={dial(TEXT_DIALS, 'size')} />
          {!text.sticker && <>
            <Colour label="Colour" value={text.color} onChange={(color) => set({ color, grad: undefined })} />
            <Colour label="Background" none value={text.styles?.plate?.color ?? text.box} onChange={(box) => set(text.styles?.plate ? { box: '', styles: { ...text.styles, plate: box ? { ...text.styles.plate, color: box } : undefined } } : { box })} />
            <Colour label="Outline" none value={text.styles?.outline?.color ?? text.outline} onChange={(outline) => set(text.styles?.outline ? { outline: '', styles: { ...text.styles, outline: outline ? { ...text.styles.outline, color: outline } : undefined } } : { outline })} />
            <Turn sel={sel!} dial={dial(TEXT_DIALS, 'letter')} /><Turn sel={sel!} dial={dial(TEXT_DIALS, 'line')} />
            <Pick label="Align" value={text.align} items={[{ value: 'left', tip: 'Left', label: <IconAlignLeft size={18} /> }, { value: 'center', tip: 'Centre', label: <IconAlignCenter size={18} /> }, { value: 'right', tip: 'Right', label: <IconAlignRight size={18} /> }]} onChange={(align) => onText(text.id, { align })} />
          </>}
          {['x', 'y', 'rotation', 'opacity'].map((id) => <Turn key={id} sel={sel!} dial={dial(TEXT_DIALS, id)} />)}
          <Fader label="Length" value={text.duration} min={0.2} max={Math.max(20, text.duration)} step={0.1} digits={1} unit="s" onChange={(duration) => set({ duration })} />
          <div className="ms-sub">Animation</div>
          <Moves show={showOf(text)} text={!text.sticker} onShow={(kind, p, picked) => {
            const show = { ...showOf(text), [kind]: p }; if (!p) delete show[kind]; onText(text.id, { motion: 'none', show: Object.keys(show).length ? show : undefined }, picked ? undefined : `show${kind}`);
            if (p && picked) { const at = kind === 'out' ? Math.max(0, text.duration - p.long - 0.3) : 0; engine.pause(); engine.seek(text.start + at); requestAnimationFrame(() => engine.play()); }
          }} />
        </Flat>
      </>
    );
  }
  if (audio) {
    const set = (patch: Partial<AudioItem>) => onAudio(audio.id, patch, Object.keys(patch).join()), len = audio.to - audio.from;
    return (
      <>
        <Flat key={audio.id}>
          <Turn sel={sel!} dial={AUDIO_DIALS[0]} />
          <Fader label="Fade in" value={audio.fadeIn} min={0} max={Math.min(10, len)} step={0.1} digits={1} unit="s" reset={0} onChange={(fadeIn) => set({ fadeIn })} /><Fader label="Fade out" value={audio.fadeOut} min={0} max={Math.min(10, len)} step={0.1} digits={1} unit="s" reset={0} onChange={(fadeOut) => set({ fadeOut })} />
          <div className="ms-pair"><button type="button" className="ms-btn" aria-pressed={audio.muted} onClick={() => onAudio(audio.id, { muted: !audio.muted })}>{audio.muted ? <IconVolumeOff size={18} /> : <IconVolume size={18} />}{audio.muted ? 'Muted' : 'Mute'}</button><button type="button" className="ms-btn" onClick={remove}><IconTrash size={18} />Delete</button></div>
        </Flat>
      </>
    );
  }
  return <ProjectSettings />;
};
