import { toast } from '../../ui';
import { getAudioContext } from '../../utils/audioCore';
import { spool, type Spool } from '../media/spool';
import type { Director } from './director';
import type { Tape } from './tape';

/* Where a show goes: into a file, into a window without anything round it that other programs can pick up, and out to a service by WebRTC. All three get the same picture and the same sound. */

const KINDS = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4d0028,mp4a.40.2', 'video/webm;codecs=h264,opus', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
export const kindToUse = () => (typeof MediaRecorder === 'undefined' ? undefined : KINDS.find((k) => MediaRecorder.isTypeSupported(k)));
export interface Rec { since: number; size: number; paused: number }
export interface Cast { state: 'joining' | 'live' | 'again'; since: number; /** Bits a second, pictures a second, and how long the way there and back takes. */ bits: number; fps: number; trip: number; /** Lost on the way, in percent. */ lost: number; /** What the line holds the picture back by. */ why: string }

export class Outs {
  private d: Director; private sound: () => AudioNode; private subs = new Set<() => void>(); private n = 0;
  rec?: Rec; cast?: Cast; window_?: Window | null; /** Megabits a second of the picture. */ rate = 6;
  private recorder?: MediaRecorder; private pc?: RTCPeerConnection; private place = ''; private key = ''; private timer = 0; private tries = 0; private tap?: MediaStreamAudioDestinationNode; private pic?: MediaStream; private fps = 0;
  constructor(d: Director, sound: () => AudioNode) { this.d = d; this.sound = sound; d.onReady = () => { void import('./tape').then((t) => t.prime(d.mixer.canvas, d.aim, this.rate * 1e6)); }; }
  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; }; count = () => this.n; private told() { this.n++; this.subs.forEach((f) => f()); }

  /** The picture and the sound as they go out. One stream serves all. */
  private feed(): MediaStream {
    if (!this.pic || this.fps !== this.d.aim) { this.pic?.getTracks().forEach((t) => t.stop()); this.pic = this.d.mixer.canvas.captureStream(this.d.aim); this.fps = this.d.aim; }
    if (!this.tap) { this.tap = getAudioContext().createMediaStreamDestination(); this.sound().connect(this.tap); } void getAudioContext().resume(); return new MediaStream([...this.pic.getVideoTracks(), ...this.tap.stream.getAudioTracks()]);
  }

  private name = ''; private tape?: Tape; private offTape?: () => void; private starting = false;
  /** Starts recording, or ends it. */
  async record(name: string) {
    this.name = name; if (this.starting) return; if (this.tape) { await this.cut(); return; } if (this.recorder) { this.recorder.stop(); return; } this.starting = true;
    try {
      const { tape } = await import('./tape'), t = await tape(this.d.mixer.canvas, this.sound(), this.d.aim, this.rate * 1e6, (e) => { console.warn(e); toast('The recording stopped. What was recorded so far is kept.', 'bad', 6000); void this.cut(); });
      if (!t) { this.plain(); return; } this.tape = t; this.offTape = this.d.after(() => { t.frame(); if (this.rec) this.rec.size = t.size(); }); this.rec = { since: performance.now(), size: 0, paused: 0 }; this.told();
    } catch (e) { console.warn(e); this.plain(); } finally { this.starting = false; }
  }
  private async cut() { const t = this.tape; if (!t) return; this.tape = undefined; this.offTape?.(); this.rec = undefined; this.told(); try { const got = await t.end(); this.save(got?.file, got?.ext ?? 'mp4'); } catch (e) { console.warn(e); toast('The recording could not be finished', 'bad', 6000); } }
  private save(b: Blob | undefined, ext: string) { if (!b?.size) { toast('Nothing was recorded', 'bad'); return; } const a = document.createElement('a'), url = URL.createObjectURL(b), two = (v: number) => String(v).padStart(2, '0'), t = new Date(); a.href = url; a.download = `${this.name || 'Show'} ${t.getFullYear()}-${two(t.getMonth() + 1)}-${two(t.getDate())} ${two(t.getHours())}.${two(t.getMinutes())}.${ext}`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 60_000); toast('The recording is in your downloads', 'ok'); }
  /** Where a browser cannot make a proper film, it records in its own way. */
  private plain() {
    const mime = kindToUse(); if (!mime) { toast('This browser cannot record', 'bad'); return; }
    const kept: Spool = spool(); let line = Promise.resolve(); const rec = (this.recorder = new MediaRecorder(this.feed(), { mimeType: mime, videoBitsPerSecond: this.rate * 1e6, audioBitsPerSecond: 160_000 })), box = mime.split(';')[0];
    rec.ondataavailable = (e) => { if (!e.data.size) return; line = line.then(async () => { kept.push(new Uint8Array(await e.data.arrayBuffer())); await kept.ready(); if (this.rec) this.rec.size = kept.size(); }); };
    rec.onerror = (e) => { console.warn(e); toast('The recording stopped. What was recorded so far is kept.', 'bad', 6000); };
    rec.onstop = () => { this.recorder = undefined; this.rec = undefined; this.told(); void line.then(() => kept.end([], box)).then((b) => this.save(b, box.endsWith('mp4') ? 'mp4' : 'webm')); };
    rec.start(1000); this.rec = { since: performance.now(), size: 0, paused: 0 }; this.told();
  }

  /** A window with nothing but the picture, for OBS, a second screen or a projector. */
  open() {
    if (this.window_ && !this.window_.closed) { this.window_.close(); this.window_ = undefined; this.told(); return; }
    // One point of the picture on one point of the screen, where it fits, so that OBS gets it as sharp as it is.
    const { width: pw, height: ph } = this.d.mixer.canvas, dense = window.devicePixelRatio || 1, k = Math.min(1 / dense, (screen.availWidth * 0.96) / pw, (screen.availHeight * 0.86) / ph), across = Math.round(pw * k), down = Math.round(ph * k), w = window.open('', 'jpxo-live-out', `popup,width=${across},height=${down}`); if (!w) { toast('The browser held the window back. Allow pop-ups for this page.', 'bad', 6000); return; } this.window_ = w; const { document: q } = w; q.title = 'Live output'; q.body.replaceChildren(); q.body.style.cssText = 'margin:0;background:#000;overflow:hidden;cursor:none';
    // The picture itself goes there, so nothing is packed and unpacked on the way.
    const v = q.createElement('canvas'); v.style.cssText = 'width:100vw;height:100vh;object-fit:contain;display:block'; q.body.append(v); v.ondblclick = () => void (q.fullscreenElement ? q.exitFullscreen() : v.requestFullscreen()); const off = this.d.show(v), look = window.setInterval(() => { if (!w.closed) return; clearInterval(look); off(); if (this.window_ === w) { this.window_ = undefined; this.told(); } }, 500); this.told();
  }
  /** Nothing but the picture, over the whole screen, for an app that streams the screen of a phone. A swipe brings the next shot or the one before, two taps fill the screen or show all of the picture, and a long press ends it. */
  alone?: HTMLElement;
  async bare(by: (n: number) => void) {
    if (this.alone) { this.dressed?.(); return; } const c = this.d.mixer.canvas, home = c.parentElement, before = c.nextSibling, box = document.createElement('div'); box.className = 'lv-bare'; box.tabIndex = -1; box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'Only the picture'); box.append(c);
    let at: { x: number; y: number } | undefined, hold = 0, tap = 0, real = false; const off = new AbortController(), on = { signal: off.signal };
    box.addEventListener('pointerdown', (e) => { at = { x: e.clientX, y: e.clientY }; clearTimeout(hold); hold = window.setTimeout(() => { at = undefined; end(); }, 800); }, on);
    box.addEventListener('pointermove', (e) => { if (at && Math.hypot(e.clientX - at.x, e.clientY - at.y) > 14) clearTimeout(hold); }, on);
    box.addEventListener('pointerup', (e) => { clearTimeout(hold); if (!at) return; const x = e.clientX - at.x, y = e.clientY - at.y; at = undefined; if (Math.abs(x) > 48 && Math.abs(x) > Math.abs(y)) { tap = 0; by(x < 0 ? 1 : -1); return; } if (Math.hypot(x, y) > 14) return; if (e.timeStamp - tap < 350) { tap = 0; box.classList.toggle('is-filled'); } else tap = e.timeStamp; }, on);
    box.addEventListener('pointercancel', () => { clearTimeout(hold); at = undefined; }, on); box.addEventListener('contextmenu', (e) => e.preventDefault(), on);
    document.addEventListener('fullscreenchange', () => { if (real && document.fullscreenElement !== box) end(); }, on); window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } }, { ...on, capture: true });
    const end = (this.dressed = () => { if (this.alone !== box) return; this.alone = this.dressed = undefined; clearTimeout(hold); off.abort(); this.d.only = false; try { screen.orientation?.unlock?.(); } catch { /* it was never held */ } if (document.fullscreenElement === box) void document.exitFullscreen().catch(() => undefined); if (home?.isConnected && !home.contains(c)) home.insertBefore(c, before?.parentNode === home ? before : home.firstChild); else c.remove(); box.remove(); this.told(); });
    document.body.append(box); this.alone = box; this.d.only = true; box.focus(); this.told();
    try { await box.requestFullscreen({ navigationUI: 'hide' }); real = true; await (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.(c.width >= c.height ? 'landscape' : 'portrait'); } catch { /* The picture fills the page instead, and the phone is turned by hand. */ }
  }
  private dressed?: () => void;
  /** Whether the show is being looked at somewhere else, so that the screen must stay on and the page must not close by mistake. */
  get watched() { return this.busy || this.opened || !!this.alone; }
  get opened() { return !!this.window_ && !this.window_.closed; }

  /** Sends the show to an address that takes WHIP. The key is only ever kept here, while it runs. */
  async send(place: string, key: string) {
    let to: URL; try { to = new URL(place.trim()); } catch { toast('That is not a web address', 'bad'); return; } if (to.protocol !== 'https:' && to.hostname !== 'localhost') { toast('The address has to begin with https', 'bad'); return; }
    this.place = to.href; this.key = key.trim(); this.tries = 0; this.cast = { state: 'joining', since: 0, bits: 0, fps: 0, trip: 0, lost: 0, why: '' }; this.told(); await this.join();
  }
  private left?: string;
  private async join() {
    const pc = (this.pc = new RTCPeerConnection({ bundlePolicy: 'max-bundle' })), stream = this.feed(), v = stream.getVideoTracks()[0], a = stream.getAudioTracks()[0];
    try {
      const tv = pc.addTransceiver(v, { direction: 'sendonly', streams: [stream] }); pc.addTransceiver(a, { direction: 'sendonly', streams: [stream] }); v.contentHint = 'motion';
      // Services that pass a stream on want H.264.
      const all = RTCRtpSender.getCapabilities?.('video')?.codecs; if (all && tv.setCodecPreferences) tv.setCodecPreferences([...all.filter((c) => /h264/i.test(c.mimeType)), ...all.filter((c) => !/h264/i.test(c.mimeType))]);
      pc.onconnectionstatechange = () => { if (this.pc !== pc) return; if (pc.connectionState === 'connected' && this.cast) { this.cast = { ...this.cast, state: 'live', since: this.cast.since || performance.now() }; this.tries = 0; this.told(); } else if (pc.connectionState === 'failed') void this.again('The connection was lost'); };
      await pc.setLocalDescription(await pc.createOffer()); await new Promise<void>((ok) => { if (pc.iceGatheringState === 'complete') return ok(); pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && ok()); setTimeout(ok, 2500); });
      const r = await fetch(this.place, { method: 'POST', headers: { 'Content-Type': 'application/sdp', ...(this.key && { Authorization: `Bearer ${this.key}` }) }, body: pc.localDescription!.sdp }); if (this.pc !== pc) return; if (!r.ok) { this.end(false); toast(r.status === 401 || r.status === 403 ? 'The service did not take the key' : `The service answered with an error (${r.status})`, 'bad', 7000); return; }
      const where = r.headers.get('Location'); this.left = where ? new URL(where, this.place).href : undefined; await pc.setRemoteDescription({ type: 'answer', sdp: await r.text() });
      const p = tv.sender.getParameters(); if (p.encodings?.[0]) { p.encodings[0].maxBitrate = this.rate * 1e6; p.encodings[0].maxFramerate = this.d.aim; p.degradationPreference = 'maintain-framerate'; await tv.sender.setParameters(p).catch(() => undefined); }
      clearInterval(this.timer); let was = { t: 0, b: 0, lost: 0, sent: 0 }; this.timer = window.setInterval(() => void pc.getStats().then((l) => { const c = this.cast; if (!c || this.pc !== pc) return; let bits = c.bits, fps = c.fps, trip = c.trip, lost = c.lost, why = c.why; l.forEach((s) => { if (s.type === 'outbound-rtp' && s.kind === 'video') { if (was.t) bits = Math.max(0, ((s.bytesSent - was.b) * 8000) / (s.timestamp - was.t)); was = { ...was, t: s.timestamp, b: s.bytesSent }; fps = s.framesPerSecond ?? 0; why = s.qualityLimitationReason ?? ''; } if (s.type === 'remote-inbound-rtp' && s.kind === 'video') { trip = (s.roundTripTime ?? 0) * 1000; lost = (s.fractionLost ?? 0) * 100; } }); this.cast = { ...c, bits, fps, trip, lost, why }; this.told(); }), 1000);
    } catch (e) { if (this.pc !== pc) return; console.warn(e instanceof Error ? e.name : 'stream'); if (this.cast?.since) void this.again('The connection was lost'); else { this.end(false); toast('This service cannot be reached from a web page. Its address may be wrong, or it only takes programs such as OBS.', 'bad', 8000); } }
  }
  /** Tries to get back in, with more time between each try. */
  private async again(why: string) { if (!this.cast) return; this.pc?.close(); if (++this.tries > 6) { this.end(); toast(`${why} and could not be made again`, 'bad', 8000); return; } const mine = (this.cast = { ...this.cast, state: 'again', bits: 0, fps: 0 }); this.told(); await new Promise((r) => setTimeout(r, Math.min(15_000, 800 * 2 ** this.tries))); if (this.cast === mine || this.cast?.state === 'again') await this.join(); }
  end(polite = true) { clearInterval(this.timer); if (polite && this.left) void fetch(this.left, { method: 'DELETE', headers: this.key ? { Authorization: `Bearer ${this.key}` } : {} }).catch(() => undefined); this.left = undefined; this.pc?.close(); this.pc = undefined; this.cast = undefined; this.key = ''; this.told(); }
  /** Whether anybody else may be watching. */
  get busy() { return !!this.rec || !!this.cast; }
  quit() { this.dressed?.(); void this.cut(); this.recorder?.stop(); if (this.cast) this.end(); this.window_?.close(); this.window_ = undefined; this.pic?.getTracks().forEach((t) => t.stop()); this.pic = undefined; this.tap?.disconnect(); if (this.tap) try { this.sound().disconnect(this.tap); } catch { /* gone with the studio */ } this.tap = undefined; }
}
