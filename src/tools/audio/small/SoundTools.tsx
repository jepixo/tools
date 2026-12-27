import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bandage, ChevronDown, Download, Eraser, Play, Square, Undo2, Volume1 } from 'lucide-react';
import { DropZone } from '../../../components/DropZone';
import { useI18n, type I18n, type MessageKey } from '../../../i18n';
import type { ToolContextProps } from '../../../types/tool';
import { decodeAudioFile, drawWaveform, formatAudioTime, getAudioContext } from '../../../utils/audioCore';
import { baseName, formatBytes, triggerDownload } from '../../../utils/format';
import { HEARS, heard, mute } from '../../media/open';
import { Select } from '../../parts/Select';
import { useResult } from '../../parts/files';
import { RATE, canSing, song } from '../../video/film';
import { KINDS, type Param } from '../devices';
import { loudness, peakOf, repaint, toAmp, toDb, wav } from '../dsp';
import { LOUD, Player, RATES, leveled, mixdown, pieceOf, ring, totalOf, trackOf, type Project } from '../mixer';
import { heatPicture } from '../spectrum';
import { freqAt, freqTo, fromP, hz, say, toP } from '../studio';
import { Heat, type Mark, type View } from './Heat';
import { Mic } from './Mic';
import { QUIET, RECIPES, controlsOf, devicesOf, kindsOf, learnt, nameOf, quietest, startOf, stylesOf, type Control, type Recipe, type Values } from './recipes';
import './small.css';

/** The studio's own word for something, in the language of the page. */
export const wordKey = (s: string) => `snd.${s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}` as MessageKey;
/** Notes, numbers and names such as "Pop 2" are the same everywhere. */
const word = (t: I18n['t'], s: string) => { const k = wordKey(s), w = t(k); return !w || w === k ? s : w; };

const Knob: React.FC<{ name: string; q: Param; v: number; on: (v: number) => void }> = ({ name, q, v, on }) => {
  const { t } = useI18n();
  if (q.options) return <div className="field"><span className="field-label">{name}</span><Select label={name} value={Math.round(v)} onChange={(x) => on(Number(x))}>{q.options.map((o, i) => <option key={o} value={i}>{word(t, o)}</option>)}</Select></div>;
  const whole = q.digits === 0 && !q.log, text = say(q, v);
  return (
    <label className="field"><span className="field-label">{name} ({text})</span>
      <input type="range" aria-valuetext={text} min={0} max={1} step={whole ? 1 / (q.max - q.min) : 0.001} value={toP(q, v)} onChange={(e) => on(fromP(q, Number(e.target.value)))} onDoubleClick={() => on(q.def)} />
    </label>
  );
};

/** What the sound looks like. Pressing somewhere plays from there. */
const Wave: React.FC<{ buf: AudioBuffer; player: Player; total: number; mark?: [number, number]; onSeek: (t: number) => void }> = ({ buf, player, total, mark, onSeek }) => {
  const { t } = useI18n(), canvas = useRef<HTMLCanvasElement>(null), line = useRef<HTMLElement>(null), box = useRef<HTMLDivElement>(null);
  useEffect(() => { drawWaveform(canvas.current!, buf, { waveColor: '#3FC557', bgColor: '#1f1f1f', ...(mark && { selStart: mark[0], selEnd: mark[1] }) }); }, [buf, mark?.[0]]);
  useEffect(() => { const move = () => { const at = Math.min(player.clock.t, total); if (line.current) line.current.style.left = `${total ? (at / total) * 100 : 0}%`; box.current?.setAttribute('aria-valuenow', at.toFixed(1)); }; move(); return player.clock.sub(move); }, [player, total]);
  return (
    <div ref={box} className="snd-wave" role="slider" tabIndex={0} aria-label={t('snd.position')} aria-valuemin={0} aria-valuemax={Number(total.toFixed(1))} aria-valuenow={0}
      onPointerDown={(e) => { const r = e.currentTarget.getBoundingClientRect(); onSeek(((e.clientX - r.left) / r.width) * total); }}
      onKeyDown={(e) => { const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (by) { e.preventDefault(); onSeek(Math.max(0, Math.min(total, player.clock.t + by))); } }}>
      <canvas ref={canvas} width={800} height={96} /><i ref={line} />
    </div>
  );
};

/** The curve a plugin bends the sound along, as the studio draws it. */
const Curve: React.FC<{ kind: string; p: Record<string, number> }> = ({ kind, p }) => {
  const plot = KINDS[kind].plot; if (!plot) return null; let d = '';
  for (let i = 0; i <= 160; i++) { const y = plot(i / 160, p); d += `${i ? 'L' : 'M'}${i * 2} ${(62 - Math.max(0, Math.min(1, Number.isFinite(y) ? y : 0)) * 58).toFixed(1)}`; }
  return <svg className="snd-curve" viewBox="0 0 320 64" preserveAspectRatio="none" aria-hidden><path d={d} /></svg>;
};

interface Written { ext: 'wav' | 'm4a' | 'opus'; bits: 16 | 24 | 32; rate: number; kbps: number }
const twins = (b: AudioBuffer) => { if (b.numberOfChannels < 2) return true; const l = b.getChannelData(0), r = b.getChannelData(1); for (let i = 0; i < l.length; i += 7) if (Math.abs(l[i] - r[i]) > 2e-6) return false; return true; };
const single = (b: AudioBuffer) => { if (b.numberOfChannels < 2) return b; const n = new AudioBuffer({ length: b.length, numberOfChannels: 1, sampleRate: b.sampleRate }); n.copyToChannel(b.getChannelData(0), 0); return n; };
/** A sound that went over the top is turned down as a whole, as a file would cut it off. */
const within = (b: AudioBuffer) => { const top = peakOf(b); if (top <= 1) return b; const n = new AudioBuffer({ length: b.length, numberOfChannels: b.numberOfChannels, sampleRate: b.sampleRate }), k = 0.985 / top; for (let c = 0; c < b.numberOfChannels; c++) { const from = b.getChannelData(c), to = n.getChannelData(c); for (let i = 0; i < to.length; i++) to[i] = from[i] * k; } return n; };
const projectOf = (id: string, name: string, buffer: AudioBuffer, fx: Project['master']['fx']): Project => ({ tracks: [{ ...trackOf(name, ''), id: 'small', clips: [{ ...pieceOf(name, buffer), id }], fx }], master: { gain: 1, fx: [] } });

/** A marked part and what was done to it: filled in from what is around it, or made quieter by so many decibels. */
interface Edit extends Mark { how: 'heal' | number }
const change = (b: AudioBuffer, e: Edit) => repaint(b, e.a, e.z, e.lo, e.hi, e.how === 'heal' ? 'heal' : e.how === -Infinity ? 0 : toAmp(e.how));
const TOP = 20000;

/** One small sound tool, whichever recipe it is opened with: drop a sound, turn a few knobs while it plays, save it. */
export const SoundTool: React.FC<ToolContextProps> = ({ attachedFiles, preset }) => {
  const { t, intlLocale } = useI18n(), r: Recipe = RECIPES[preset!.recipe as string], file = attachedFiles[0] ?? null;
  const [buf, setBuf] = useResult<AudioBuffer | null>(file, null), [err, setErr] = useResult(file, '');
  const [picked, setPicked] = useState(r.pick?.[0] ?? ''), [vals, setVals] = useState<Record<string, Values>>({}), base = useMemo(() => startOf(r, picked), [r, picked]), v = vals[picked] ?? base;
  const [quiet, setQuiet] = useResult<number | null>(buf, null), [open, setOpen] = useState(false), [plain, setPlain] = useState(false), [playing, setPlaying] = useState(false);
  const [songs, setSongs] = useState<string[]>([]), [w, setW] = useState<Written>({ ext: 'wav', bits: 16, rate: 0, kbps: 192 });
  const [busy, setBusy] = useState(false), [out, setOut] = useResult<{ blob: Blob; name: string; of: object } | null>(file, null);
  const [view, setView] = useResult<View | null>(buf, null), [mark, setMark] = useResult<Mark | null>(buf, null), [edits, setEdits] = useResult<Edit[]>(buf, []), [healed, setHealed] = useResult<AudioBuffer | null>(buf, null), [mending, setMending] = useState(false);
  const player = useMemo(() => new Player(), []), job = useRef(0), baked = useRef<{ of: AudioBuffer; key: string; made: AudioBuffer } | null>(null), ids = useRef(new WeakMap<AudioBuffer, string>());
  // A new object whenever something changes that the file depends on. A file made before that is out of date.
  const state = useMemo(() => ({}), [buf, v, picked, w, quiet, healed, r.heat && !r.marks && view]), fresh = out?.of === state ? out : null;
  useEffect(() => { let on = true; void canSing().then((l) => on && setSongs(l)); return () => { on = false; }; }, []);
  useEffect(() => { player.open = true; player.onState = () => setPlaying(player.playing); return () => { job.current++; player.close(); }; }, [player]);

  useEffect(() => {
    player.stop(); player.clock.set(0); job.current++; setBusy(false); if (!file) return; let off = false; setErr('');
    void (async () => {
      try { const b = await decodeAudioFile(await heard(file)); if (off) return; if (r.learns && b.duration > QUIET) setQuiet(null); setBuf(b); }
      catch (e) { console.warn(e); const none = await mute(file).catch(() => false); if (!off) setErr(t(none ? 'snd.none' : 'daw.unreadable', { name: file.name })); }
    })();
    return () => { off = true; };
  }, [file]);

  const at = buf && r.learns ? quiet ?? quietest(buf) : 0, print = useMemo(() => (buf && r.learns ? learnt(buf, at) : null), [buf, at]);
  const key = JSON.stringify((r.own ?? []).map((q) => v[q.id]));
  /** The sound the plugins get. */
  const ready = async (): Promise<AudioBuffer> => { if (!r.bake) return healed ?? buf!; const had = baked.current; if (had?.of === buf && had!.key === key) return had!.made; const made = await r.bake(buf!, v); baked.current = { of: buf!, key, made }; return made; };
  const fxOf = (on: boolean) => (r.idle?.(v) ? [] : devicesOf(r, picked, v, { on, print })), idOf = (b: AudioBuffer) => { if (!ids.current.has(b)) ids.current.set(b, Math.random().toString(36).slice(2)); return ids.current.get(b)!; };
  const project = async () => { const b = plain ? buf! : await ready(); return projectOf(idOf(b), file!.name, b, fxOf(!plain)); };
  const total = buf ? buf.duration : 0, lasting = useRef(0);
  // What plays follows the knobs. A plugin turns along at once; what has to be worked out first follows a moment later.
  const asked = useRef(0);
  useEffect(() => {
    if (!buf || !playing) return; const ask = ++asked.current;
    const wait = setTimeout(async () => { try { const p = await project(); if (ask !== asked.current || !player.playing) return; lasting.current = totalOf(p.tracks) + ring(p); player.load(p); } catch (e) { console.warn(e); } }, r.bake && baked.current?.key !== key && !plain ? 250 : 0);
    return () => clearTimeout(wait);
  }, [v, picked, plain, print, playing, healed]);
  // It plays on until the last echo is gone.
  useEffect(() => player.clock.sub(() => { if (player.playing && player.clock.t >= lasting.current && lasting.current) { player.stop(); player.clock.set(0); } }), [player]);

  const play = async (from = player.clock.t) => {
    if (!buf) return; setErr(''); const ask = ++asked.current;
    try { const p = await project(); if (ask !== asked.current) return; lasting.current = totalOf(p.tracks) + ring(p); player.load(p); if (from >= lasting.current - 0.02) from = 0; player.clock.set(from); await player.play(from); } catch (e) { console.warn(e); setErr(t('img.conversionFailed')); }
  };
  const save = async () => {
    if (!buf || !file) return; const ask = ++job.current, gone = () => job.current !== ask; setBusy(true); setErr('');
    try {
      await new Promise((ok) => setTimeout(ok, 20));
      const from = await ready(); if (gone()) return; const fx = fxOf(true), rate = w.ext !== 'wav' ? RATE : w.rate || from.sampleRate;
      let mix = fx.length || rate !== from.sampleRate || from.numberOfChannels > 2 ? await mixdown(projectOf('out', file.name, from, fx), 0, undefined, rate) : from; if (gone()) return;
      if (r.level) mix = await leveled(mix, r.level(v)); if (gone()) return;
      if (w.ext !== 'wav' || w.bits !== 32) mix = within(mix); if (twins(mix) && from.numberOfChannels < 2) mix = single(mix);
      const blob = w.ext === 'wav' ? wav(mix, w.bits) : await song(w.ext, mix, w.kbps * 1000, gone); if (gone()) return; if (!blob) throw new Error('Nothing was written');
      setOut({ blob, name: `${baseName(file.name)}${r.tag && `-${r.tag}`}.${w.ext}`, of: state });
    } catch (e) { console.warn(e); if (!gone()) setErr(t('img.conversionFailed')); } finally { if (!gone()) setBusy(false); }
  };
  /** Does something to the marked part, or takes the last thing back. Only the steps are kept, not every sound in between. */
  const mend = async (how?: Edit['how']) => {
    if (!buf || mending || (how !== undefined && !mark)) return; setMending(true); setErr(''); await new Promise((ok) => setTimeout(ok, 30));
    try { if (how !== undefined) { const e = { ...mark!, how }; setHealed(change(healed ?? buf, e)); setEdits((l) => [...l, e]); } else { const l = edits.slice(0, -1); setHealed(l.length ? l.reduce(change, buf) : null); setEdits(l); } setPlain(false); }
    catch (e) { console.warn(e); setErr(t('img.conversionFailed')); } finally { setMending(false); }
  };
  const shot = async () => {
    if (!buf || !file) return; const ask = ++job.current, gone = () => job.current !== ask; setBusy(true); setErr('');
    try { await document.fonts?.load?.('400 15px Lexend').catch(() => {}); const c = await heatPicture(buf, ...(view ?? [0, buf.duration]), 1600, 760, formatAudioTime, gone); if (!c || gone()) return; const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png')); if (gone()) return; if (!blob) throw new Error('No picture'); setOut({ blob, name: `${baseName(file.name)}-${r.tag}.png`, of: state }); }
    catch (e) { console.warn(e); if (!gone()) setErr(t('img.conversionFailed')); } finally { if (!gone()) setBusy(false); }
  };
  const edge = (name: string, at: number, text: string, on: (p: number) => Mark) => <label className="field"><span className="field-label">{name} ({text})</span><input type="range" aria-valuetext={text} min={0} max={1} step={0.001} disabled={!buf} value={at} onChange={(e) => setMark(on(Number(e.target.value)))} /></label>, all: Mark = { a: 0, z: total, lo: 20, hi: TOP }, m = mark ?? all;
  const halt = () => { job.current++; setBusy(false); };

  const turn = (p: Values) => setVals((all) => ({ ...all, [picked]: { ...(all[picked] ?? base), ...p } }));
  const { front, more } = controlsOf(r, picked), styles = stylesOf(r, picked);
  const isOn = (s: Values) => Object.entries({ ...base, ...s }).every(([k, x]) => Math.abs(v[k] - x) < 1e-6);
  const knob = (c: Control) => (c.id === 'lufs' && Math.round(v.aim) < LOUD.length - 1 ? null : c.id === 'wide.fill' && r.idle?.(v) ? null : <Knob key={c.id} name={word(t, nameOf(r, c, v))} q={c.q} v={v[c.id]} on={(x) => turn({ [c.id]: x })} />);
  const curve = kindsOf(r, picked).find((k) => KINDS[k].plot && KINDS[k].axis !== undefined);
  const number = (x: number, unit: string) => (Number.isFinite(x) ? `${x.toLocaleString(intlLocale, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} ${unit}` : `−∞ ${unit}`);
  const levels = useMemo(() => (buf && (r.tells || r.level) ? { lufs: loudness(buf), top: toDb(peakOf(buf)) } : null), [buf]);
  const Stat = ({ name, value }: { name: string; value: string }) => <div className="stat-card"><span className="stat-val">{value}</span><span className="stat-label">{name}</span></div>;

  return (
    <div className="field snd" style={{ gap: 12 }}>
      {r.records && <Mic onStart={() => player.stop()} />}
      <DropZone accept={HEARS} label={t(preset!.recipe === 'extract' ? 'snd.drop-film' : 'snd.drop')} detail={buf ? formatAudioTime(buf.duration) : undefined} />
      {err && <div className="notice warn" role="alert">{err}</div>}
      {r.pick && <div className="field"><span className="field-label">{t('snd.effect')}</span><Select label={t('snd.effect')} value={picked} onChange={setPicked}>{r.pick.map((k) => <option key={k} value={k}>{word(t, KINDS[k].name)}</option>)}</Select></div>}
      {Object.keys(styles).length > 1 && <div className="snd-styles" role="group" aria-label={t('snd.style')}>{Object.entries(styles).map(([n, s]) => <button key={n} type="button" className={`btn-ghost btn-sm${isOn(s) ? ' btn-ye' : ''}`} aria-pressed={isOn(s)} onClick={() => turn({ ...base, ...s })}>{word(t, n)}</button>)}</div>}
      {levels && <div className="grid-3">
        <Stat name={t('snd.loudness')} value={number(levels.lufs, 'LUFS')} /><Stat name={t('snd.peak')} value={number(levels.top, 'dB')} />
        {r.tells && buf && <><Stat name={t('snd.length')} value={formatAudioTime(buf.duration)} /><Stat name={t('snd.channels')} value={t(buf.numberOfChannels < 2 ? 'snd.mono' : buf.numberOfChannels < 3 ? 'snd.stereo' : 'snd.surround')} />
          {LOUD.filter(([n]) => n).map(([n, name]) => <Stat key={n} name={t('snd.to-reach', { name: word(t, name) })} value={Number.isFinite(levels.lufs) ? `${n - levels.lufs > 0 ? '+' : ''}${number(n - levels.lufs, 'dB')}` : '–'} />)}</>}
      </div>}
      {front.length > 0 && <div className={front.length === 1 ? 'field' : 'grid-3'}>{front.map(knob)}</div>}
      {curve && <Curve kind={curve} p={Object.fromEntries(KINDS[curve].params.map((q) => [q.id, v[`${curve}.${q.id}`]]))} />}
      {r.learns && buf && buf.duration > QUIET && <label className="field"><span className="field-label">{t('snd.quiet')} ({formatAudioTime(at)})</span><input type="range" min={0} max={Math.max(0.01, buf.duration - QUIET)} step={0.01} value={at} onChange={(e) => setQuiet(Number(e.target.value))} /></label>}
      {more.length > 0 && <div className="field"><button type="button" className="btn-ghost btn-sm snd-more" aria-expanded={open} onClick={() => setOpen(!open)}><ChevronDown size={15} /> {t('snd.more')}</button>{open && <div className="grid-3">{more.map(knob)}</div>}</div>}
      {buf && r.heat && <Heat buf={plain ? buf : healed ?? buf} player={player} view={view ?? [0, total]} onView={setView} onSeek={(x) => { if (player.playing) void play(x); else player.clock.set(x); }} {...(r.marks && { mark, onMark: (x: Mark | null) => { setMark(x); if (x && !player.playing) player.clock.set(x.a); } })} />}
      {buf && r.marks && <>
        <p className="snd-hint">{t('snd.mark-hint')}</p>
        <div className="grid-2">{edge(t('snd.mark-from'), total ? m.a / total : 0, formatAudioTime(m.a), (p) => ({ ...m, a: Math.min(p * total, m.z - 0.01) }))}{edge(t('snd.mark-to'), total ? m.z / total : 1, formatAudioTime(m.z), (p) => ({ ...m, z: Math.max(p * total, m.a + 0.01) }))}{edge(t('snd.mark-low'), freqTo(m.lo), `${hz(m.lo)}Hz`, (p) => ({ ...m, lo: Math.min(freqAt(p), m.hi / 1.05) }))}{edge(t('snd.mark-high'), freqTo(m.hi), `${hz(m.hi)}Hz`, (p) => ({ ...m, hi: Math.max(freqAt(p), m.lo * 1.05) }))}</div>
        <div className="row">
          <button type="button" className="btn-ghost" disabled={!mark || mending} onClick={() => void mend('heal')}><Bandage size={15} /> {t('snd.heal')}</button><button type="button" className="btn-ghost" disabled={!mark || mending} onClick={() => void mend(-Infinity)}><Eraser size={15} /> {t('snd.erase')}</button><button type="button" className="btn-ghost" disabled={!mark || mending} onClick={() => void mend(-12)}><Volume1 size={15} /> {t('snd.quieter')}</button>
          <button type="button" className="btn-ghost" disabled={!edits.length || mending} onClick={() => void mend()}><Undo2 size={15} /> {t('snd.undo')}{edits.length > 0 && ` (${edits.length})`}</button>
        </div></>}
      {buf && !r.heat && <Wave buf={buf} player={player} total={total} mark={r.learns && buf.duration > QUIET ? [at, at + QUIET] : undefined} onSeek={(x) => { if (player.playing) void play(x); else player.clock.set(x); }} />}
      {!r.tells && (!r.heat || r.marks) && (!r.records || buf) && <div className="grid-3">
        <div className="field"><span className="field-label">{t('snd.save-as')}</span><Select label={t('snd.save-as')} value={w.ext} onChange={(ext) => setW({ ...w, ext })}><option value="wav">WAV</option>{songs.includes('m4a') && <option value="m4a">M4A</option>}{songs.includes('opus') && <option value="opus">Opus</option>}</Select></div>
        {r.writes && (w.ext === 'wav' ? <>
          <div className="field"><span className="field-label">{t('snd.bit-depth')}</span><Select label={t('snd.bit-depth')} value={w.bits} onChange={(bits) => setW({ ...w, bits })}><option value={16}>16 bit</option><option value={24}>24 bit</option><option value={32}>32 bit float</option></Select></div>
          <div className="field"><span className="field-label">{t('snd.sample-rate')}</span><Select label={t('snd.sample-rate')} value={w.rate} onChange={(rate) => setW({ ...w, rate })}><option value={0}>{t('snd.as-it-is')}</option>{RATES.map((n) => <option key={n} value={n}>{`${n / 1000} kHz`}</option>)}</Select></div></>
          : <div className="field"><span className="field-label">{t('snd.quality')}</span><Select label={t('snd.quality')} value={w.kbps} onChange={(kbps) => setW({ ...w, kbps })}>{[64, 96, 128, 192, 256].map((n) => <option key={n} value={n}>{`${n} kbit/s`}</option>)}</Select></div>)}
      </div>}
      {!r.tells && (!r.writes || r.marks) && (!r.heat || r.marks) && <label className="row" style={{ fontWeight: 600 }}><input type="checkbox" checked={plain} onChange={(e) => setPlain(e.target.checked)} /> {t('snd.hear')}</label>}
      <div className="row">
        <button type="button" className="btn-ghost" disabled={!buf} onClick={() => (playing ? player.stop() : void play())}>{playing ? <Square size={15} /> : <Play size={15} />} {t(playing ? 'common.stop' : 'daw.play')}</button>
        {!r.tells && <button type="button" className={r.records && !buf ? 'btn-ghost' : 'btn'} disabled={!buf || busy || mending} onClick={() => void (r.heat && !r.marks ? shot() : save())}>{t(busy ? 'au.rendering' : r.heat && !r.marks ? 'snd.save-picture' : 'snd.save')}</button>}
        {busy && <button type="button" className="btn-ghost" onClick={halt}>{t('snd.cancel')}</button>}
        {fresh && <button type="button" className="dl-link" onClick={() => triggerDownload(fresh.blob, fresh.name)}><Download size={15} /> {t('common.download', { name: fresh.name })} ({formatBytes(fresh.blob.size)})</button>}
      </div>
    </div>
  );
};
