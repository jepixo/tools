import { LEVEL, SCORES, TAKES, type Cue } from './scores';

/**
 * Sound for the animations. It is off until someone presses the button for it, and until then neither this file nor a single sound is loaded.
 * It never plays while a tool is open or anything else on the page is making a sound.
 */
const KEY = 'jpxo_pixels_sound', FILES = `${import.meta.env?.BASE_URL ?? '/'}pixel-sounds/`;
/** How loud all of it is, how long it takes to fall silent when an animation is cut short, and the silence an MP3 file always begins with. */
const LOUD = 1.1, OUT = .12, LEAD = .033;

export const wanted = (): boolean => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export const canHear = (id: string): boolean => id in SCORES;
let ctx: AudioContext | undefined, exit: AudioNode | undefined, from: (file: string) => Promise<ArrayBuffer> = async (file) => { const r = await fetch(`${FILES}${file}.mp3`); if (!r.ok) throw new Error(`${file}: ${r.status}`); return r.arrayBuffer(); };
const kept = new Map<string, Promise<AudioBuffer | undefined>>();

/** Has to be called while something is being pressed, as browsers stay silent otherwise. */
export function wake(): void {
  if (!ctx) {
    // Mixes with music from other apps instead of stopping it.
    const session = (navigator as { audioSession?: { type: string } }).audioSession; if (session) session.type = 'ambient';
    ctx = new AudioContext({ latencyHint: 'interactive' }); const calm = ctx.createDynamicsCompressor(); calm.threshold.value = -16; calm.ratio.value = 5; calm.attack.value = .004; calm.release.value = .18; calm.connect(ctx.destination); exit = calm;
  }
  if (ctx.state !== 'running') void ctx.resume();
}
export function turn(on: boolean): void { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* storage is off */ } if (on) wake(); else void ctx?.suspend(); }
/** One that shows well what there is to hear. */
export const first = (): string => ['cassette', 'typing', 'crop', 'film-strip'][Math.floor(Math.random() * 4)];
/** For a page that brings the sounds along itself. */
export const source = (f: typeof from): void => { from = f; };

const load = (file: string) => { let b = kept.get(file); if (!b) { b = from(file).then((a) => ctx!.decodeAudioData(a)).catch((e) => { console.warn('No sound', e); kept.delete(file); return undefined; }); kept.set(file, b); } return b; };
const near = (v: number, by: number) => v * (1 + (Math.random() - .5) * by);
/** A tool that is open has the sound for itself, and so does anything that is playing already. */
const taken = () => !!document.querySelector('.landing[data-phase=files]') || [...document.querySelectorAll<HTMLMediaElement>('audio, video')].some((m) => !m.paused && !m.muted && m.volume > 0);

/** Plays what belongs to an animation that began just now, `skipped` seconds in. Returns what ends it, or nothing if there is nothing to hear. */
export function perform(id: string, skipped = 0): (() => void) | undefined {
  const cues = SCORES[id]?.(); if (cues && !ctx && navigator.userActivation?.hasBeenActive) wake();
  if (!cues || !ctx || !exit || ctx.state === 'closed' || document.hidden || taken()) return undefined;
  if (ctx.state !== 'running') void ctx.resume();
  const began = performance.now(), out = ctx.createGain(), on: AudioBufferSourceNode[] = []; let over = false; const level = LOUD * (LEVEL[id] ?? 1); out.gain.value = level; out.connect(exit);
  const one = async (c: Cue) => {
    const buffer = await load(`${c.name}${1 + Math.floor(Math.random() * TAKES[c.name])}`); if (over || !buffer || !ctx || ctx.state !== 'running') return;
    // Loading took a moment. What is over by now stays silent, and what goes on for a while comes in later.
    const wait = c.at - skipped - (performance.now() - began) / 1000, late = Math.max(0, -wait); if (late > (c.last ? c.last - .2 : .08)) return;
    const s = ctx.createBufferSource(), v = ctx.createGain(), at = ctx.currentTime + Math.max(0, wait), speed = near(c.speed, .05), last = Math.min((c.last ?? 9), (buffer.duration - LEAD) / speed) - late, top = near(c.loud, .14);
    s.buffer = buffer; s.playbackRate.value = speed; let end: AudioNode = v; if (c.side && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = c.side * .7; v.connect(p); end = p; }
    if (c.last) { const soft = Math.min(.25, last / 4); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(top, at + Math.min(.05, soft)); v.gain.setValueAtTime(top, at + last - soft); v.gain.linearRampToValueAtTime(0, at + last); } else v.gain.value = top;
    s.connect(v); end.connect(out); s.start(at, LEAD + late * speed); s.stop(at + last + .02); on.push(s);
  };
  cues.forEach((c) => void one(c));
  return () => { if (over || !ctx) return; over = true; const t = ctx.currentTime; out.gain.setValueAtTime(level, t); out.gain.linearRampToValueAtTime(0, t + OUT); on.forEach((s) => { try { s.stop(t + OUT); } catch { /* has not begun */ } }); setTimeout(() => out.disconnect(), 400); };
}
