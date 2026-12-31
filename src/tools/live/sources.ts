import { toast } from '../../ui';
import { getAudioContext } from '../../utils/audioCore';
import { uid } from '../media/small';
import type { Asset } from '../video/model';
import { arrived, feeds, type Feed } from '../video/feeds';

/* Where the pictures and the sound of a show come from: cameras, screens, microphones, and films with a clock of their own. Nothing here starts by itself. A camera or a microphone is only ever asked for right after a press. */

type Filmed = HTMLVideoElement & { requestVideoFrameCallback?: (on: (now: number, meta: { captureTime?: number; presentedFrames: number }) => void) => number };
export interface Source {
  id: string; el?: Filmed; stream?: MediaStream; /** Its sound, before the mixer. */ voice?: AudioNode; /** What it is sent to now. */ to?: AudioNode; gate?: GainNode;
  /** Pictures that came in the last second, and how old they were when they came, where the browser says. */ rate: number; late: number; count: number; since: number;
  /** Why it is not there. */ why?: string; /** Stopped by hand. */ held?: boolean;
}

const film = (): Filmed => { const v = document.createElement('video') as Filmed; v.playsInline = true; v.muted = true; v.autoplay = true; v.disablePictureInPicture = true; return v; };
/** Notes every picture that arrives, so that nothing is sent to the graphics card twice. */
function counted(s: Source, el: Filmed) {
  arrived.set(el, 0); let last = -1;
  if (el.requestVideoFrameCallback) { const on = (now: number, meta: { captureTime?: number }) => { if (s.el !== el) return; arrived.set(el, (arrived.get(el) ?? 0) + 1); s.count++; if (meta.captureTime) s.late = s.late ? s.late * 0.9 + (now - meta.captureTime) * 0.1 : now - meta.captureTime; if (now - s.since > 1000) { s.rate = Math.round((s.count * 1000) / (now - s.since)); s.count = 0; s.since = now; } el.requestVideoFrameCallback!(on); }; el.requestVideoFrameCallback(on); return undefined; }
  return () => { if (el.currentTime !== last) { last = el.currentTime; arrived.set(el, (arrived.get(el) ?? 0) + 1); } };
}
const said = (e: unknown, what: string) => { const n = (e as { name?: string })?.name; return n === 'NotAllowedError' ? `${what} was not allowed. You can allow it in the bar with the address.` : n === 'NotFoundError' || n === 'OverconstrainedError' ? `No ${what.toLowerCase()} was found` : n === 'NotReadableError' ? `Another app is using the ${what.toLowerCase()}` : `${what} could not be started`; };

/** All sources of a show that is open. */
export class Sources {
  all = new Map<string, Source>(); private subs = new Set<() => void>(); private n = 0;
  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; }; count = () => this.n;
  private told() { this.n++; this.subs.forEach((f) => f()); }
  isOn = (id: string) => !!this.all.get(id)?.stream || !!this.all.get(id)?.el;
  /** Cameras and microphones as the device calls them. Without leave they have no names. */
  static async devices(kind: 'videoinput' | 'audioinput') { return (await navigator.mediaDevices?.enumerateDevices?.().catch(() => [])  ?? []).filter((d) => d.kind === kind && d.deviceId); }

  /** Asks for a camera. The size is a wish: the device gives what comes closest. */
  async camera(id: string, from?: string, how: { back?: boolean; tall?: number; fps?: number } = {}): Promise<{ w: number; h: number; name: string; from?: string } | null> {
    return this.ask(id, 'Camera', () => navigator.mediaDevices.getUserMedia({ video: { ...(from ? { deviceId: { exact: from } } : how.back !== undefined ? { facingMode: how.back ? 'environment' : 'user' } : {}), width: { ideal: Math.round(((how.tall ?? 720) * 16) / 9) }, height: { ideal: how.tall ?? 720 }, frameRate: { ideal: how.fps ?? 30 } } }));
  }
  async screen(id: string) {
    if (!navigator.mediaDevices?.getDisplayMedia) { toast('This browser cannot share a screen. Phones cannot do it from a web page.', 'bad', 6000); return null; }
    return this.ask(id, 'Screen', () => navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 30 } }, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }));
  }
  async microphone(id: string, from?: string, plain = false) {
    return this.ask(id, 'Microphone', () => navigator.mediaDevices.getUserMedia({ audio: { ...(from && { deviceId: { exact: from } }), echoCancellation: !plain, noiseSuppression: !plain, autoGainControl: !plain } }));
  }
  private async ask(id: string, what: string, get: () => Promise<MediaStream>) {
    if (!navigator.mediaDevices) { toast('Cameras only work on a safe page, with https in front of its address', 'bad', 6000); return null; }
    try { void getAudioContext().resume(); return await this.put(id, await get()); } catch (e) { if (what === 'Screen' && (e as { name?: string })?.name === 'NotAllowedError') return null; console.warn(e); toast(said(e, what), 'bad', 6000); return null; }
  }
  /** Takes in a stream, wherever it comes from. */
  async put(id: string, stream: MediaStream): Promise<{ w: number; h: number; name: string; from?: string }> {
    this.off(id, false); const s: Source = { id, stream, rate: 0, late: 0, count: 0, since: performance.now() }, v = stream.getVideoTracks()[0], a = stream.getAudioTracks()[0]; this.all.set(id, s); let w = 0, h = 0;
    const gone = () => { if (this.all.get(id) === s) { this.off(id); toast('A source has stopped', 'bad'); } };
    if (v) {
      const el = (s.el = film()); el.srcObject = new MediaStream([v]); v.addEventListener('ended', gone); const look = counted(s, el), feed: Feed = { now: () => { look?.(); return el.readyState >= 2 && el.videoWidth ? { src: el, w: el.videoWidth, h: el.videoHeight } : undefined; } }; feeds.set(id, feed);
      await new Promise<void>((ok) => { el.onloadedmetadata = () => ok(); setTimeout(ok, 4000); void el.play().catch(() => undefined); }); w = el.videoWidth; h = el.videoHeight; void el.play().catch(() => undefined);
    } else if (a) a.addEventListener('ended', gone);
    if (a) { const ctx = getAudioContext(), from = ctx.createMediaStreamSource(new MediaStream([a])); s.voice = from; s.gate = ctx.createGain(); from.connect(s.gate); }
    this.told(); return { w: w || 1280, h: h || 720, name: (v ?? a)?.label ?? '', from: (v ?? a)?.getSettings().deviceId };
  }
  /** A film or a sound from the library. It runs over and over by a clock of its own, whichever shots it is on. */
  play(a: Asset) {
    if (this.all.has(a.id) || a.live || a.line || a.kind === 'image' || !a.url) return; const s: Source = { id: a.id, rate: 0, late: 0, count: 0, since: performance.now() }, el = (s.el = film()); this.all.set(a.id, s); el.autoplay = false; el.loop = true; el.src = a.url; el.muted = false;
    if (a.kind === 'video') { const look = counted(s, el); let good: { src: HTMLVideoElement; w: number; h: number } | undefined; feeds.set(a.id, { now: () => { look?.(); if (el.readyState >= 2 && el.videoWidth) good = { src: el, w: el.videoWidth, h: el.videoHeight }; return el.readyState >= 1 ? good : undefined; } }); }
    // Its sound goes through the mixer alone, so a film that nobody mixes is silent.
    const ctx = getAudioContext(); try { s.voice = ctx.createMediaElementSource(el); s.gate = ctx.createGain(); s.gate.gain.value = 0; s.voice.connect(s.gate); } catch (e) { console.warn(e); }
    this.told();
  }
  run(id: string, on: boolean, again = false) { const el = this.all.get(id)?.el; if (!el || el.srcObject) return; if (again) el.currentTime = 0; if (on) void el.play().catch(() => undefined); else el.pause(); }
  /** Stops a film or lets it go on, by hand. */
  hold(id: string) { const s = this.all.get(id), el = s?.el; if (!s || !el || el.srcObject) return; s.held = !el.paused; if (el.paused) void el.play().catch(() => undefined).then(() => this.told()); else el.pause(); this.told(); }
  runs = (id: string) => { const el = this.all.get(id)?.el; return !!el && !el.paused; };
  /** Sends the sound of a source on, and opens or shuts it without a click. */
  hear(id: string, to: AudioNode | undefined, on: boolean) {
    const s = this.all.get(id); if (!s?.gate) return; if (s.to !== to) { s.gate.disconnect(); if (to) s.gate.connect(to); s.to = to; }
    const g = s.gate.gain, v = on ? 1 : 0; if (Math.abs(g.value - v) > 1e-3) g.setTargetAtTime(v, s.gate.context.currentTime, 0.04);
  }
  off(id: string, tell = true) {
    const s = this.all.get(id); if (!s) return; this.all.delete(id); feeds.delete(id); s.stream?.getTracks().forEach((t) => t.stop()); s.gate?.disconnect(); s.voice?.disconnect(); if (s.el) { s.el.pause(); s.el.srcObject = null; if (s.el.src) { s.el.removeAttribute('src'); s.el.load(); } } s.el = undefined; if (tell) this.told();
  }
  /** Lets go of everything that has left the library. A source that has just begun may not be in it yet, and stays. */
  keep(ids: Set<string>) { for (const id of [...this.all.keys()]) if (!ids.has(id) && this.seen.has(id)) this.off(id); this.seen = ids; } private seen = new Set<string>();
  quit() { for (const id of [...this.all.keys()]) this.off(id, false); this.told(); }
}
export const liveAsset = (live: NonNullable<Asset['live']>, name: string, w = 1280, h = 720, from?: string, id = uid()): Asset => ({ id, kind: live === 'sound' ? 'audio' : 'video', name, url: '', duration: 0, w: live === 'sound' ? 0 : w, h: live === 'sound' ? 0 : h, live, from });
