import { getAudioContext } from '../../utils/audioCore';
import { copy, raw, soundSetup, videoSetup, warmup } from '../video/film';
import { mp4, webm, type Film, type Heard } from '../video/mux';

/* Records what goes out into a film that has a length and can be searched, as the exports of the video studio are. What a browser records by itself has neither. The sound clock is the clock of both, so that they stay together for hours. */

const HEAR = `registerProcessor('jx-live-ear',class extends AudioWorkletProcessor{constructor(){super();this.n=0;this.b=new Float32Array(4096);this.on=true;this.port.onmessage=()=>{this.on=false}}process([i]){if(!this.on)return false;const l=i[0],r=i[1]||l;if(!this.n)this.at=currentFrame;if(l){this.b.set(l,this.n);this.b.set(r,2048+this.n)}else{this.b.fill(0,this.n,this.n+128);this.b.fill(0,2048+this.n,2176+this.n)}this.n+=128;if(this.n===2048){this.port.postMessage({at:this.at,b:this.b},[this.b.buffer]);this.b=new Float32Array(4096);this.n=0}return true}})`;
let known: WeakSet<BaseAudioContext> | undefined;
const learnt = async (ctx: AudioContext) => { if ((known ??= new WeakSet()).has(ctx)) return; const url = URL.createObjectURL(new Blob([HEAR], { type: 'text/javascript' })); try { await ctx.audioWorklet.addModule(url); known.add(ctx); } finally { URL.revokeObjectURL(url); } };

export interface Tape { /** A new picture is there. */ frame: () => void; size: () => number; /** Seconds of film so far. */ long: () => number; /** Ends it and gives the file. */ end: () => Promise<{ file: Blob; ext: string } | null> }
const asked = new Map<string, Promise<{ ext: string; vc: VideoEncoderConfig; ac: AudioEncoderConfig; first: number } | null>>();
/** What this browser can make a film with. Finding out takes a while, so it is asked once for each size. */
const setups = (w: number, h: number, fps: number, bits: number, rate: number) => {
  const k = [w, h, fps, bits, rate].join(); let x = asked.get(k); if (!x) { x = (async () => { for (const ext of ['mp4', 'webm']) { const vc = await videoSetup({ ext, w, h, fps, bits }), ac = await soundSetup(ext, 160_000, rate); if (vc && ac) return { ext, vc, ac, first: ac.codec === 'opus' ? 0 : await warmup(ac) }; } return null; })(); asked.set(k, x); x.catch(() => asked.delete(k)); } return x;
};
/** Finds that out ahead, in a quiet moment, so that pressing Record does not hold up the show. */
export async function prime(picture: HTMLCanvasElement, fps: number, bits: number) { if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') return; try { await setups(picture.width & ~1, picture.height & ~1, fps, bits, getAudioContext().sampleRate); } catch { /* It is asked again when it is needed. */ } }
/** Starts recording. Null where the browser cannot do it this way. */
export async function tape(picture: HTMLCanvasElement, from: AudioNode, fps: number, bits: number, broke: (e: unknown) => void): Promise<Tape | null> {
  const ctx = getAudioContext(); if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined' || !ctx.audioWorklet) return null; await ctx.resume(); if (ctx.state !== 'running') return null;
  const w = picture.width & ~1, h = picture.height & ~1; const found = await setups(w, h, fps, bits, ctx.sampleRate); if (!found) return null; const { ext, vc, ac, first } = found;
  await learnt(ctx); const aac = ac.codec !== 'opus', lead = aac ? 2048 : 0, sound: Heard = { packets: [], setup: new Uint8Array(), codec: aac ? 'aac' : 'opus', /* Opus counts 48000 a second, whatever goes in. */ rate: aac ? ctx.sampleRate : 48000, size: aac ? 1024 : 960, skip: aac ? lead + first : 312 }, about: Film = { w, h, fps, video: true, audio: sound }, file = (ext === 'mp4' ? mp4 : webm)(about);
  let setup = new Uint8Array(), bad = false, bytes = 0, made = 0, sent = 0, over = false; const fail = (e: unknown) => { if (!bad) { bad = true; broke(e); } };
  const ve = new VideoEncoder({ error: fail, output: (c, m) => { if (m?.decoderConfig?.description) setup = raw(m.decoderConfig.description); if (m?.decoderConfig?.colorSpace) about.full = !!m.decoderConfig.colorSpace.fullRange; bytes += c.byteLength; file.add({ data: copy(c), at: c.timestamp / 1e6, key: c.type === 'key' }); } }); ve.configure(vc);
  const ae = new AudioEncoder({ error: fail, output: (c, m) => { if (m?.decoderConfig?.description) { sound.setup = raw(m.decoderConfig.description); if (!aac && sound.setup.length > 11) sound.skip = sound.setup[10] | (sound.setup[11] << 8); } bytes += c.byteLength; file.hear({ data: copy(c), at: c.timestamp / 1e6, key: true }); } }); ae.configure(ac);
  if (!aac) sound.setup = Uint8Array.from([...'OpusHead'].map((c) => c.charCodeAt(0)).concat([1, 2, 56, 1, 0x80, 0xbb, 0, 0, 0, 0, 0]));
  const put = (b: Float32Array, n: number) => { const d = new AudioData({ format: 'f32-planar', sampleRate: ctx.sampleRate, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((sent / ctx.sampleRate) * 1e6), data: b as Float32Array<ArrayBuffer> }); ae.encode(d); d.close(); sent += n; }; if (lead) put(new Float32Array(lead * 2), lead);
  // The first sound that arrives says when the film begins.
  let zero = -1; const ear = new AudioWorkletNode(ctx, 'jx-live-ear', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 2, channelCountMode: 'explicit' }); ear.port.onmessage = (e) => { if (over || bad || ae.state !== 'configured') return; const { at, b } = e.data as { at: number; b: Float32Array }; if (zero < 0) zero = at / ctx.sampleRate; put(b, 2048); }; from.connect(ear);
  // It gives off silence. A browser only runs what leads to the speakers.
  ear.connect(ctx.destination);
  /** A film has the same time between all its pictures. One that is late is shown for longer. */
  const frame = () => { if (over || bad || zero < 0 || ve.state !== 'configured') return; const due = Math.floor((ctx.currentTime - zero) * fps) + 1; for (; made < due && ve.encodeQueueSize < 12; made++) { const f = new VideoFrame(picture, { timestamp: Math.round((made * 1e6) / fps), duration: Math.round(1e6 / fps), visibleRect: { x: 0, y: 0, width: w, height: h } }); ve.encode(f, { keyFrame: made % (fps * 2) === 0 }); f.close(); } };
  return {
    frame, size: () => bytes, long: () => made / fps,
    end: async () => {
      if (over) return null; frame(); over = true; from.disconnect(ear); ear.disconnect(); ear.port.postMessage(0); ear.port.onmessage = null;
      try { if (ae.state === 'configured') { put(new Float32Array(8192), 4096); await ae.flush(); } if (ve.state === 'configured') await ve.flush(); if (!made) { file.stop(); return null; } await file.ready(); return { file: await file.end(made / fps, setup), ext }; } finally { if (ve.state !== 'closed') ve.close(); if (ae.state !== 'closed') ae.close(); }
    },
  };
}
