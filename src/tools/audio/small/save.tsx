import React from 'react';
import { useI18n } from '../../../i18n';
import { Select } from '../../parts/Select';
import { RATE, song } from '../../video/film';
import { peakOf, wav } from '../dsp';
import { RATES } from '../mixer';
import { mp3, MP3_RATES, type Kbps } from './mp3';

/** How a sound is written: the kind of file, and how fine. `rate` 0 keeps the rate it has. */
export interface Written { ext: 'mp3' | 'wav' | 'm4a' | 'opus'; bits: 16 | 24 | 32; rate: number; kbps: Kbps }
export const AS_WAV: Written = { ext: 'wav', bits: 16, rate: 0, kbps: 192 };
/** The rate a sound needs before it is written this way. */
export const rateFor = (w: Written, own: number) => (w.ext === 'wav' ? w.rate || own : w.ext === 'mp3' ? (MP3_RATES.includes(own) ? own : RATE) : RATE);
/** Both sides are the same, so one of them will do. */
export const twins = (b: AudioBuffer) => { if (b.numberOfChannels < 2) return true; const l = b.getChannelData(0), r = b.getChannelData(1); for (let i = 0; i < l.length; i += 7) if (Math.abs(l[i] - r[i]) > 2e-6) return false; return true; };
export const single = (b: AudioBuffer) => { if (b.numberOfChannels < 2) return b; const n = new AudioBuffer({ length: b.length, numberOfChannels: 1, sampleRate: b.sampleRate }); n.copyToChannel(b.getChannelData(0) as Float32Array<ArrayBuffer>, 0); return n; };
/** A sound that went over the top is turned down as a whole, as a file would cut it off. */
export const within = (b: AudioBuffer) => { const top = peakOf(b); if (top <= 1) return b; const n = new AudioBuffer({ length: b.length, numberOfChannels: b.numberOfChannels, sampleRate: b.sampleRate }), k = 0.985 / top; for (let c = 0; c < b.numberOfChannels; c++) { const from = b.getChannelData(c), to = n.getChannelData(c); for (let i = 0; i < to.length; i++) to[i] = from[i] * k; } return n; };
/** The same sound at another rate, and on two sides at most. Six channels are mixed so that the voice in the middle one stays. */
export async function rated(b: AudioBuffer, rate: number): Promise<AudioBuffer> { if (b.sampleRate === rate && b.numberOfChannels < 3) return b; const o = new OfflineAudioContext(Math.min(2, b.numberOfChannels), Math.max(1, Math.round(b.duration * rate)), rate), s = o.createBufferSource(); s.buffer = b; s.connect(o.destination); s.start(); return o.startRendering(); }
/** Writes the file. The sound has to come at `rateFor`. */
export const write = (b: AudioBuffer, w: Written, off = () => false): Promise<Blob | null> => (w.ext === 'wav' ? Promise.resolve(wav(b, w.bits)) : w.ext === 'mp3' ? mp3(b, w.kbps, off) : song(w.ext, b, w.kbps * 1000, off));
/** All of it: the rate, the level and the file. */
export async function saved(b: AudioBuffer, w: Written, off = () => false): Promise<Blob> { const r = await rated(b, rateFor(w, b.sampleRate)), blob = await write(w.ext === 'wav' && w.bits === 32 ? r : within(r), w, off); if (!blob) throw new Error('Nothing was written'); return blob; }
/** The kind of file that fits what was dropped: an MP3 stays one, and so does what was already made small. */
export const kindFor = (name: string, songs: string[]): Written['ext'] => (/\.(wav|aiff?|flac)$/i.test(name) ? 'wav' : /\.(m4a|aac)$/i.test(name) && songs.includes('m4a') ? 'm4a' : /\.(opus|ogg|webm)$/i.test(name) && songs.includes('opus') ? 'opus' : 'mp3');

export const SaveAs: React.FC<{ w: Written; onW: (w: Written) => void; songs: string[] }> = ({ w, onW, songs }) => {
  const { t } = useI18n();
  return <div className="field"><span className="field-label">{t('snd.save-as')}</span><Select label={t('snd.save-as')} value={w.ext} onChange={(ext) => onW({ ...w, ext })}><option value="mp3">MP3</option><option value="wav">WAV</option>{songs.includes('m4a') && <option value="m4a">M4A</option>}{songs.includes('opus') && <option value="opus">Opus</option>}</Select></div>;
};
/** How fine it is written, for the few who want to say so. */
export const HowFine: React.FC<{ w: Written; onW: (w: Written) => void }> = ({ w, onW }) => {
  const { t } = useI18n();
  if (w.ext === 'wav') return <>
    <div className="field"><span className="field-label">{t('snd.bit-depth')}</span><Select label={t('snd.bit-depth')} value={w.bits} onChange={(bits) => onW({ ...w, bits })}><option value={16}>16 bit</option><option value={24}>24 bit</option><option value={32}>32 bit float</option></Select></div>
    <div className="field"><span className="field-label">{t('snd.sample-rate')}</span><Select label={t('snd.sample-rate')} value={w.rate} onChange={(rate) => onW({ ...w, rate })}><option value={0}>{t('snd.as-it-is')}</option>{RATES.map((n) => <option key={n} value={n}>{`${n / 1000} kHz`}</option>)}</Select></div></>;
  return <div className="field"><span className="field-label">{t('snd.quality')}</span><Select label={t('snd.quality')} value={w.kbps} onChange={(kbps) => onW({ ...w, kbps })}>{(w.ext === 'mp3' ? [64, 96, 128, 192, 256, 320] : [64, 96, 128, 192, 256]).map((n) => <option key={n} value={n}>{`${n} kbit/s`}</option>)}</Select>{w.ext === 'mp3' && <small className="quick-note"><a href="/licenses/mp3-encoder.txt" target="_blank" rel="noreferrer">{t('q.mp3.credit')}</a></small>}</div>;
};
