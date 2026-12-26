import React, { useCallback, useEffect, useRef, useState } from 'react';
import { IconDownload, IconFlagFilled, IconX } from '@tabler/icons-react';
import { triggerDownload } from '../../utils/format';
import { toast } from '../../ui';
import { LOUD } from '../audio/mixer';
import { Swap } from './colour';
import { Choose, Count, IconButton, Pick, useClock } from '../media/kit';
import { size as sizeText } from '../media/Projects';
import { formats, type Engine, type Job } from './engine';
import { canFilm, canSing } from './film';
import { FPS, SHORTS, exact, marked, setOf, shortOf, sizeOf, timecode, type Project } from './model';
import { useStudio } from './studio';

/** How the video is written. Zero, or nothing, means: as the project says. */
export interface Out { what: Job['what']; ext: 'mp4' | 'webm'; short: number; fps: number; quality: 'small' | 'good' | 'best' | 'own'; mbps: number; way: 'every' | 'quick'; part: 'all' | 'range'; sound: boolean; clear: boolean; loud?: number; song: 'wav' | 'm4a' | 'opus'; depth: number }
export const OUT: Out = { what: 'video', ext: 'mp4', short: 0, fps: 0, quality: 'good', mbps: 12, way: 'every', part: 'all', sound: true, clear: false, song: 'wav', depth: 24 };
const PRESETS: [string, Partial<Out>][] = [
  ['YouTube', { ext: 'mp4', short: 1080, loud: -14 }], ['4K', { ext: 'mp4', short: 2160, quality: 'best' }], ['Small file', { ext: 'mp4', short: 720, quality: 'small' }], ['See-through', { ext: 'webm', clear: true }],
  ['GIF', { what: 'gif', short: 480, fps: 15 }], ['Pictures', { what: 'frames' }], ['Sound only', { what: 'sound' }],
];
const WEIGHT = { small: 0.06, good: 0.13, best: 0.3 }, TO = { gif: 'gif', frames: 'zip' };
/** Everything an export needs to know, with the project's own settings filled in. */
export function plan(o: Out, project: Project, total: number, range: { a: number; b: number } | null, name: string) {
  const short = o.short || shortOf(project), all = o.fps || setOf(project).fps, fps = o.what === 'gif' ? Math.min(50, all) : all, clear = o.clear && (o.what !== 'video' || o.ext === 'webm'), { w, h } = sizeOf(project, short), part = o.part === 'range' && !!range, from = part ? Math.max(0, range!.a) : 0, to = part ? Math.min(total, range!.b) : total;
  const bits = Math.round(o.quality === 'own' ? o.mbps * 1e6 : w * h * fps * WEIGHT[o.quality]), ext = o.what === 'video' ? o.ext : o.what === 'sound' ? o.song : TO[o.what], title = name.trim() || 'video';
  const job: Job = { what: o.what, ext, short, fps: exact(fps), bits, name: title, from, to, clear, silent: !o.sound, loud: o.loud ?? setOf(project).loud, depth: o.depth };
  return { job, w, h, fps, from, to, part, file: `${title}.${ext}`, seconds: Math.max(0, to - from) };
}

const Progress: React.FC<{ engine: Engine; from: number; to: number }> = ({ engine, from, to }) => {
  const p = Math.max(0, Math.min(1, (useClock(engine.clock) - from) / (to - from))), begun = useRef(0), now = performance.now(); if (p > 0 && !begun.current) begun.current = now; const left = p > 0.02 ? ((now - begun.current) * (1 - p)) / p / 1000 : undefined;
  return <><div className="ms-bar" role="progressbar" aria-valuenow={Math.round(p * 100)}><i style={{ width: `${p * 100}%` }} /></div><p><b>{Math.round(p * 100)}%</b>{left === undefined ? '' : p >= 0.999 ? ' · finishing' : left > 90 ? ` · about ${Math.round(left / 60)} min left` : ` · about ${Math.ceil(left)}s left`}</p></>;
};

/** Writes the file, and shows how far it is. */
export const ExportRun: React.FC<{ engine: Engine; project: Project; out: Out; total: number; range: { a: number; b: number } | null; name: string; onClose: () => void }> = ({ engine, project, out, total, range, name, onClose }) => {
  const [{ job, w, h, from, to, part, file }] = useState(() => plan(out, project, total, range, name)), [done, setDone] = useState<Blob>(), box = useRef<HTMLDivElement>(null), small = useRef<HTMLCanvasElement>(null), begun = useRef(false), shut = useRef(onClose); shut.current = onClose;
  const run = useCallback(async () => {
    const mime = formats().find((x) => x.ext === job.ext)?.mime, plays = job.what === 'video' && !job.clear && !part && mime !== undefined, every = job.what !== 'video' || ((out.way === 'every' || !plays) && (await canFilm({ ext: job.ext, w, h, fps: job.fps, bits: job.bits })));
    try {
      if (!every && !plays) throw new Error('This browser cannot write that');
      const blob = await (every ? engine.film(job) : engine.export({ short: job.short, fps: job.fps, mime: mime!, bits: job.bits })); if (!blob) { shut.current(); return; } triggerDownload(blob, file); setDone(blob);
    } catch (e) { console.error(e); toast(e instanceof Error && /sound to export/.test(e.message) ? 'There is no sound to export' : job.what === 'video' ? 'The export did not work. Try WebM or a smaller size.' : 'The export did not work', 'bad', 6000); shut.current(); }
  }, [engine, file, h, job, out.way, part, w]);
  useEffect(() => { if (begun.current) return; begun.current = true; void run(); }, [run]);
  // The picture that is being drawn, small.
  useEffect(() => { const show = () => { const c = small.current, p = engine.picture; if (!c || !p.width) return; const k = Math.min(1, 420 / Math.max(p.width, p.height)), W = Math.round(p.width * k), H = Math.round(p.height * k); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d')!; g.clearRect(0, 0, W, H); g.drawImage(p, 0, 0, W, H); }; show(); const id = done ? 0 : setInterval(show, 400); return () => clearInterval(id); }, [engine, done]);
  useEffect(() => { box.current?.querySelector<HTMLElement>('.ms-go')?.focus(); }, [done]);
  const close = () => { if (done) onClose(); else engine.cancel(); };
  return (
    <div className="ms-veil"><div ref={box} className="ms-dialog is-run" role="dialog" aria-modal aria-label="Export" onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Escape') close(); }}>
      <header><h2>{done ? 'Saved' : 'Exporting'}</h2><IconButton tip={done ? 'Close' : 'Cancel'} onClick={close}><IconX size={20} /></IconButton></header>
      {job.what !== 'sound' && <div className="ms-run-pic" data-clear={job.clear || undefined}><canvas ref={small} /></div>}
      <footer>{done ? <><p>{file} ({sizeText(done.size)})</p><button type="button" className="ms-btn" onClick={() => triggerDownload(done, file)}><IconDownload size={18} />Save again</button><button type="button" className="ms-btn is-main ms-go" onClick={onClose}>Done</button></>
        : <div className="ms-run">{job.what === 'sound' ? <p>Mixing the sound</p> : <Progress engine={engine} from={from} to={to} />}<button type="button" className="ms-btn ms-go" onClick={close}>Cancel</button></div>}</footer>
    </div></div>
  );
};

/** What the file will be. */
export const ExportBody: React.FC = () => {
  const { project, total, range, setRange, name, setName, out: o, setOut: set, startExport, engine } = useStudio(), p = plan(o, project, total, range, name), { job, w, h, fps } = p, [songs, setSongs] = useState<string[]>([]), [can, setCan] = useState(true), plays = formats().some((x) => x.ext === o.ext), base = setOf(project), film = o.what === 'video', quick = film && !p.part && !job.clear && plays;
  useEffect(() => { let on = true; void canSing().then((l) => on && setSongs(l)); return () => { on = false; }; }, []);
  useEffect(() => { let on = true; if (film) void canFilm({ ext: o.ext, w, h, fps: job.fps, bits: job.bits }).then((v) => on && setCan(v)); return () => { on = false; }; }, [film, o.ext, w, h, job.fps, job.bits]);
  const cannot = film && !can && !quick, mark = (side: 'i' | 'o') => setRange(marked(range, side, engine.clock.t, total));
  return (
    <div className="ms-insp-body is-many is-project">
      <section className="is-all"><div className="ms-chips">{PRESETS.map(([word, v]) => { const full = { ...OUT, part: o.part, ...v }; return <button key={word} type="button" className="ms-chip" aria-pressed={(Object.keys(full) as (keyof Out)[]).every((k) => o[k] === full[k])} onClick={() => set({ ...OUT, loud: undefined, part: o.part, ...v })}>{word}</button>; })}</div></section>
      <section>
        <label className="ms-line"><span>Name</span><input className="ms-field" value={name} placeholder="video" spellCheck={false} onChange={(e) => setName(e.target.value)} /></label>
        <Choose label="Make" value={o.what} items={[['video', 'Video'], ['gif', 'GIF'], ['frames', 'PNG pictures'], ['sound', 'Sound only']]} onChange={(v) => set({ what: v as Out['what'] })} />
        {film && <div className="ms-line"><span>Format</span><Pick label="Format" value={o.ext} items={[{ value: 'mp4', label: 'MP4' }, { value: 'webm', label: 'WebM' }]} onChange={(ext) => set({ ext, ...(ext === 'mp4' && { clear: false }) })} /></div>}
        {o.what === 'sound' && <><Choose label="Format" value={o.song} items={[['wav', 'WAV'], ...(songs.includes('m4a') ? [['m4a', 'M4A'] as [string, string]] : []), ...(songs.includes('opus') ? [['opus', 'Opus'] as [string, string]] : [])]} onChange={(v) => set({ song: v as Out['song'] })} />{o.song === 'wav' && <Choose label="Depth" value={o.depth} items={[[16, '16 bit'], [24, '24 bit'], [32, '32 bit float']]} onChange={(v) => set({ depth: Number(v) })} />}</>}
      </section>
      {o.what !== 'sound' && <section>
        <Choose label="Size" value={o.short} items={[[0, `Project, ${shortOf(project)}p`], ...SHORTS]} onChange={(v) => set({ short: Number(v) })} />
        <Choose label="Frame rate" value={o.fps} items={[[0, `Project, ${base.fps} fps`], ...FPS.filter((n) => o.what !== 'gif' || n <= 50).map((n): [number, string] => [n, `${n} fps`])]} onChange={(v) => set({ fps: Number(v) })} />
        {film && <><Choose label="Quality" value={o.quality} items={[['small', 'Small file'], ['good', 'Good'], ['best', 'Best'], ['own', 'Set it yourself']]} onChange={(v) => set({ quality: v as Out['quality'] })} />{o.quality === 'own' && <div className="ms-line"><span>Mbit per second</span><div><Count label="Mbit per second" value={o.mbps} min={0.2} max={200} onChange={(mbps) => set({ mbps })} /></div></div>}</>}
        <Swap label="See-through background" on={job.clear!} set={(clear) => set({ clear, ...(clear && film && { ext: 'webm' }) })} />
        {job.clear && film && <p className="ms-note">Chrome, Edge, Firefox and OBS show it see-through. Many editors want PNG pictures instead.</p>}
      </section>}
      <section>
        <div className="ms-line"><span>Part</span><Pick label="Part" value={p.part ? 'range' : 'all'} items={[{ value: 'all', label: 'Everything' }, { value: 'range', label: 'A part' }]} onChange={(v) => { if (v === 'range' && !range) setRange({ a: 0, b: total }); set({ part: v }); }} /></div>
        {p.part && <div className="ms-line"><span>{timecode(p.from, fps)} to {timecode(p.to, fps)}</span><div><IconButton tip="Start at the playhead" keys="I" onClick={() => mark('i')}><IconFlagFilled size={17} /></IconButton><IconButton tip="End at the playhead" keys="O" onClick={() => mark('o')}><IconFlagFilled size={17} style={{ transform: 'scaleX(-1)' }} /></IconButton></div></div>}
        {film && <Swap label="Sound" on={o.sound} set={(sound) => set({ sound })} />}
        {(o.what === 'sound' || (film && o.sound)) && <Choose label="Loudness" value={o.loud ?? 'p'} items={[['p', `Project, ${LOUD.find(([n]) => n === base.loud)?.[1].toLowerCase() ?? base.loud}`], ...LOUD]} onChange={(v) => set({ loud: v === 'p' ? undefined : Number(v) })} />}
        {quick && can && <div className="ms-line"><span>Way</span><Pick label="Way" value={o.way} items={[{ value: 'every', label: 'Every frame' }, { value: 'quick', label: 'Quick' }]} onChange={(way) => set({ way })} /></div>}
        {quick && (o.way === 'quick' || !can) && <p className="ms-note">It plays through once while it records, so keep this tab open. Loudness and the sound switch have no effect this way.</p>}
      </section>
      <section className="is-go"><p className="ms-note">{cannot ? 'This browser cannot write that. Try the other format or a smaller size.' : <>{o.what === 'sound' ? '' : `${w} × ${h}, `}{timecode(p.seconds, fps)}{film && `, up to ${sizeText(((job.bits + (job.silent ? 0 : 192_000)) / 8) * p.seconds)}`}</>}</p><button type="button" className="ms-btn is-main" disabled={!p.seconds || cannot} onClick={startExport}><IconDownload size={18} />Export</button></section>
    </div>
  );
};
