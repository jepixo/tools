import React, { createContext, useContext, useEffect, useState } from 'react';
import { IconMathFunction, IconDownload, IconSettings } from '@tabler/icons-react';
import { HUE } from '../../app/ToolIcon';
import { formatAudioTime } from '../../utils/audioCore';
import { formatBytes, triggerDownload } from '../../utils/format';
import { Choose, Pick } from '../media/kit';
import type { Editor } from '../media/panes';
import { RATE, canSing, song } from '../video/film';
import { meter, peakOf, toDb, wavOf } from './dsp';
import { LOUD, RATES, SET, mixdown, ring, stretched, totalOf, type Project, type Settings } from './mixer';
import type { Range } from './studio';
import { FormulasBody } from '../media/formulas';

/** How the mix is written. Zero, or nothing, means: as the project says. */
export interface Out { ext: 'wav' | 'mp3' | 'm4a' | 'opus' | 'mid'; rate: number; bits: number; kbps: number; loud?: number; part: 'all' | 'range' | 'tracks' }
export const OUT: Out = { ext: 'wav', rate: 0, bits: 0, kbps: 192, part: 'all' };
const PRESETS: [string, Partial<Out>][] = [['Master', { bits: 32, rate: 0 }], ['CD', { bits: 16, rate: 44100 }], ['Streaming', { bits: 24, rate: 44100, loud: -14 }], ['Podcast', { ext: 'm4a', kbps: 128, loud: -16 }], ['Small file', { ext: 'opus', kbps: 96 }], ['Tracks', { part: 'tracks' }]];

/** What only the audio studio on its own has. In the video studio the video's project and export stand here. */
export interface Desk { project: Project; set: (p: Partial<Settings>) => void; name: string; setName: (v: string) => void; range: Range | null; out: Out; setOut: (p: Partial<Out>) => void; busy: boolean; got: string; run: () => void }
export const DeskContext = createContext<Desk>(null as unknown as Desk);

/** Mixes and writes the file. Returns what to say about it. */
export async function write(o: Out, project: Project, range: Range | null, name: string): Promise<{ file: string; size: number; word: string }> {
  const set = { ...SET, ...project.set }, small = o.ext !== 'wav', rate = small ? RATE : o.rate || set.rate, bits = (o.bits || set.bits) as 16 | 24 | 32, title = name.trim() || 'mix', part = o.part === 'range' && range, total = totalOf(project.tracks);
  if (o.ext === 'mid') { const { midiOf } = await import('./midi'), b = new Blob([midiOf(project) as BlobPart], { type: 'audio/midi' }), file = `${title}.mid`, n = project.tracks.filter((k) => k.inst?.length).length; triggerDownload(b, file); return { file, size: b.size, word: `the notes of ${n} ${n === 1 ? 'track' : 'tracks'}` }; }
  const make = async (b: AsyncIterable<AudioBuffer>) => { if (o.ext === 'wav') return wavOf(b, bits); if (o.ext === 'mp3') return (await import('./small/mp3')).mp3Of(b, rate, o.kbps as 192); const f = await song(o.ext as 'm4a' | 'opus', b, o.kbps * 1000); if (!f) throw new Error('Nothing was written'); return f; };
  if (o.part === 'tracks') {
    const { default: JSZip } = await import('jszip'), zip = new JSZip(), list = project.tracks.filter((k) => !k.bus && k.clips.length); let i = 0;
    // The buses stay on, so what a track sends to them is in its file.
    for (const k of list) { const one = { set: project.set, tracks: project.tracks.map((x) => (x.id === k.id ? { ...x, solo: true, muted: false } : { ...x, solo: false })), master: { gain: 1, fx: [] } }, mix = stretched((a, z) => mixdown(one, a, z, rate), { from: 0, to: total, rate, lead: () => ring(one) }); zip.file(`${String(++i).padStart(2, '0')} ${k.name.replace(/[\\/:*?"<>|]/g, ' ')}.${o.ext}`, await make(mix)); }
    const b = await zip.generateAsync({ type: 'blob' }), file = `${title} tracks.zip`; triggerDownload(b, file); return { file, size: b.size, word: `${list.length} ${list.length === 1 ? 'track' : 'tracks'}` };
  }
  const m = meter(rate); let high = 0; const mix = stretched((a, z) => mixdown(project, a, z, rate), { from: part ? part.a : 0, to: part ? part.b : total + ring(project), rate, lead: () => ring(project), loud: o.loud ?? set.loud, ...(!part && { least: total }) });
  const b = await make((async function* () { for await (const x of mix) { m.add(x); high = Math.max(high, peakOf(x)); yield x; } })()), file = `${title}.${o.ext}`; triggerDownload(b, file);
  const l = m.value(), top = toDb(high); return { file, size: b.size, word: `${Number.isFinite(l) ? `${l.toFixed(1)} LUFS, ` : ''}peak ${top.toFixed(1)} dB${top > 0.05 && (small || bits !== 32) ? '. Over 0 dB is cut off, so turn the master down or pick a loudness.' : ''}` };
}

const DEPTHS: [number, string][] = [[16, '16 bit'], [24, '24 bit'], [32, '32 bit float']], rateName = (n: number) => `${n / 1000} kHz`;
const ProjectBody: React.FC = () => {
  const { project, set, name, setName } = useContext(DeskContext), v = { ...SET, ...project.set }, n = project.tracks.filter((k) => !k.bus).length;
  return (
    <div className="ms-insp-body is-many is-project">
      <section>
        <label className="ms-line"><span>Name</span><input className="ms-field" value={name} placeholder="Untitled" spellCheck={false} onChange={(e) => setName(e.target.value)} /></label>
        <Choose label="Sample rate" value={v.rate} items={RATES.map((r) => [r, rateName(r)])} onChange={(r) => set({ rate: Number(r) })} />
        <Choose label="Depth" value={v.bits} items={DEPTHS} onChange={(b) => set({ bits: Number(b) as Settings['bits'] })} />
        <Choose label="Loudness" value={v.loud} items={LOUD} onChange={(l) => set({ loud: Number(l) })} />
      </section>
      <section><p className="ms-note">An export starts from these. {formatAudioTime(totalOf(project.tracks))} long, {n} {n === 1 ? 'track' : 'tracks'}.</p></section>
    </div>
  );
};
const ExportBody: React.FC = () => {
  const { project, name, setName, range, out: o, setOut: set, busy, got, run } = useContext(DeskContext), [songs, setSongs] = useState<string[]>([]), base = { ...SET, ...project.set }, notes = o.ext === 'mid', played = project.tracks.some((k) => k.inst?.length), small = o.ext !== 'wav', part = o.part === 'range' && !range ? 'all' : o.part, total = totalOf(project.tracks), long = part === 'range' ? range!.b - range!.a : total, count = part === 'tracks' ? project.tracks.filter((k) => !k.bus && k.clips.length).length : 1;
  useEffect(() => { let on = true; void canSing().then((l) => on && setSongs(l)); return () => { on = false; }; }, []);
  const rate = o.rate || base.rate, bits = o.bits || base.bits, size = long * count * (small ? o.kbps * 125 : (rate * bits * 2) / 8);
  return (
    <div className="ms-insp-body is-many is-project">
      <section className="is-all"><div className="ms-chips">{PRESETS.filter(([, v]) => !v.ext || songs.includes(v.ext)).map(([word, v]) => { const full = { ...OUT, ...v }; return <button key={word} type="button" className="ms-chip" aria-pressed={(Object.keys(full) as (keyof Out)[]).every((k) => o[k] === full[k])} onClick={() => set({ ...OUT, loud: undefined, ...v })}>{word}</button>; })}</div></section>
      <section>
        <label className="ms-line"><span>Name</span><input className="ms-field" value={name} placeholder="mix" spellCheck={false} onChange={(e) => setName(e.target.value)} /></label>
        <div className="ms-line"><span>Format</span><Pick label="Format" value={o.ext} items={[{ value: 'wav', label: 'WAV' }, { value: 'mp3', label: 'MP3' }, ...(songs.includes('m4a') ? [{ value: 'm4a' as const, label: 'M4A' }] : []), ...(songs.includes('opus') ? [{ value: 'opus' as const, label: 'Opus' }] : []), ...(played ? [{ value: 'mid' as const, label: 'MIDI' }] : [])]} onChange={(ext) => set({ ext })} /></div>
        {notes ? <p className="ms-note">The notes of every instrument, for any other music program. Sounds and effects stay here.</p> : small ? <Choose label="Quality" value={o.kbps} items={[[64, '64 kbit, speech'], [96, '96 kbit'], [128, '128 kbit'], [192, '192 kbit'], [256, '256 kbit, best']]} onChange={(v) => set({ kbps: Number(v) })} />
          : <><Choose label="Sample rate" value={o.rate} items={[[0, `Project, ${rateName(base.rate)}`], ...RATES.map((r): [number, string] => [r, rateName(r)])]} onChange={(v) => set({ rate: Number(v) })} /><Choose label="Depth" value={o.bits} items={[[0, `Project, ${base.bits} bit`], ...DEPTHS]} onChange={(v) => set({ bits: Number(v) })} /></>}
      </section>
      {!notes && <section>
        <Choose label="Part" value={part} items={[['all', 'Everything'], ...(range ? [['range', 'Selection'] as [string, string]] : []), ['tracks', 'Each track on its own']]} onChange={(v) => set({ part: v as Out['part'] })} />
        {part === 'tracks' ? <p className="ms-note">All files are equally long, so they line up again anywhere. They come without the master's plugins.</p> : <Choose label="Loudness" value={o.loud ?? 'p'} items={[['p', `Project, ${LOUD.find(([n]) => n === base.loud)?.[1].toLowerCase() ?? base.loud}`], ...LOUD]} onChange={(v) => set({ loud: v === 'p' ? undefined : Number(v) })} />}
      </section>}
      <section className="is-go"><p className="ms-note" aria-live="polite">{got || (notes ? formatAudioTime(total) : `${formatAudioTime(long)}, about ${formatBytes(size)}`)}</p><button type="button" className="ms-btn is-main" disabled={!total || busy} onClick={run}><IconDownload size={18} />{busy ? 'Mixing…' : 'Export'}</button></section>
    </div>
  );
};
export const OWN: Record<string, Editor> = {
  formulas: { name: 'Formulas', group: 'Project', icon: IconMathFunction, hue: HUE.blue, Body: FormulasBody },
  project: { name: 'Project', group: 'Project', icon: IconSettings, hue: HUE.yellow, Body: ProjectBody },
  export: { name: 'Export', group: 'Project', icon: IconDownload, hue: HUE.green, Body: ExportBody },
};
