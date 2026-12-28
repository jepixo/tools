import { useCallback, useEffect, useRef, useState } from 'react';
import type { Hands } from './hands';
import { uid } from '../media/small';
import type { Band, Sheet } from './studio';
import { barOf, beatOf, type Note } from './time';
import type { Player, Project } from './mixer';

/* Playing by hand: the computer's keys, MIDI keyboards, and what is written down while the red button is on. */

/** Two rows, as trackers and pattern studios lay them out, or one row with the white keys in the middle. By place on the keyboard, whatever is printed there. */
const TWO: Record<string, number> = Object.fromEntries([...['KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG', 'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'Comma', 'KeyL', 'Period', 'Semicolon', 'Slash'].map((k, i) => [k, i] as const), ...['KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5', 'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI', 'Digit9', 'KeyO', 'Digit0', 'KeyP'].map((k, i) => [k, i + 12] as const)]);
const ONE: Record<string, number> = Object.fromEntries(['KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD', 'KeyF', 'KeyT', 'KeyG', 'KeyY', 'KeyH', 'KeyU', 'KeyJ', 'KeyK', 'KeyO', 'KeyL', 'KeyP', 'Semicolon'].map((k, i) => [k, i] as const));

export interface Midi { state: 'none' | 'off' | 'on' | 'no'; names: string[]; ask: () => Promise<void> }
type Typed = Pick<KeyboardEvent, 'code' | 'key' | 'repeat' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey' | 'preventDefault' | 'stopPropagation'>;
export function useLive(band: React.RefObject<Band | undefined>, hands: Hands) {
  const [typingOn, setOn] = useState(false), at = useRef({ oct: 60, v: 0.8, held: new Map<string, number>() }).current, rows = useRef(hands.rows); rows.current = hands.rows; const on = useRef(typingOn); on.current = typingOn;
  const setTyping = useCallback((v: boolean) => { at.held.forEach((p) => band.current?.release(p)); at.held.clear(); setOn(v); }, [at, band]);
  /** Plays a note with a key of the computer. Answers whether it was one. */
  const typing = useCallback((e: Typed) => {
    if (!on.current || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return false; const one = rows.current === 1, k = (one ? ONE : TWO)[e.code], stop = () => { e.preventDefault(); e.stopPropagation(); return true; };
    if (one && (e.code === 'KeyZ' || e.code === 'KeyX')) { at.oct = Math.max(0, Math.min(108, at.oct + (e.code === 'KeyX' ? 12 : -12))); return stop(); } if (one && (e.code === 'KeyC' || e.code === 'KeyV')) { at.v = Math.max(0.1, Math.min(1, at.v + (e.code === 'KeyV' ? 0.1 : -0.1))); return stop(); }
    if (k === undefined) return false; if (!e.repeat && !at.held.has(e.code)) { const p = at.oct - (one ? 0 : 12) + k; if (p < 128) { at.held.set(e.code, p); band.current?.strike(p, at.v, undefined, true); } } return stop();
  }, [at, band]);
  useEffect(() => { const up = (e: KeyboardEvent) => { const p = at.held.get(e.code); if (p !== undefined) { at.held.delete(e.code); band.current?.release(p); } }, gone = () => { at.held.forEach((p) => band.current?.release(p)); at.held.clear(); }; window.addEventListener('keyup', up); window.addEventListener('blur', gone); return () => { window.removeEventListener('keyup', up); window.removeEventListener('blur', gone); }; }, [at, band]);

  const can = typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator, [midi, setMidi] = useState<{ state: Midi['state']; names: string[] }>({ state: can ? 'off' : 'none', names: [] }), access = useRef<MIDIAccess | null>(null), pedal = useRef({ on: false, kept: new Set<number>() }).current;
  const hear = useCallback((e: MIDIMessageEvent) => {
    const [a, x, y] = e.data ?? [], b = band.current, kind = a & 0xf0; if (!b) return;
    if (kind === 0x90 && y) { pedal.kept.delete(x); b.strike(x, y / 127, undefined, true); } else if (kind === 0x80 || kind === 0x90) { if (pedal.on) pedal.kept.add(x); else b.release(x); }
    else if (kind === 0xe0) b.wheel({ bend: ((y << 7) + x - 8192) / 8192 }); else if (kind === 0xd0) b.wheel({ press: x / 127 });
    else if (kind === 0xb0) { if (x === 1) b.wheel({ mod: y / 127 }); else if (x === 64) { pedal.on = y > 63; if (!pedal.on) { pedal.kept.forEach((p) => b.release(p)); pedal.kept.clear(); } } else if (x === 123 || x === 120) [...b.down].forEach((p) => b.release(p)); }
  }, [band, pedal]);
  const ask = useCallback(async () => { if (!can) return; try { const m = access.current ?? (await navigator.requestMIDIAccess()); access.current = m; const list = () => { const names: string[] = []; m.inputs.forEach((i) => { i.onmidimessage = hear; if (i.state === 'connected') names.push(i.name ?? 'MIDI keyboard'); }); setMidi({ state: 'on', names }); }; m.onstatechange = list; list(); } catch { setMidi({ state: 'no', names: [] }); } }, [can, hear]);
  // Allowed before means that nothing has to be asked now.
  useEffect(() => { if (can) navigator.permissions?.query({ name: 'midi' as PermissionName }).then((p) => { if (p.state === 'granted') void ask(); }, () => undefined); return () => { access.current?.inputs.forEach((i) => { i.onmidimessage = null; }); }; }, [can, ask]);
  return { typing, typingOn, setTyping, midi: { ...midi, ask } as Midi };
}

/** Notes that are played while a take runs, by the clock of the song. */
export class Take {
  private open = new Map<number, { t: number; v: number }>(); private list: { p: number; t: number; d: number; v: number }[] = [];
  constructor(readonly track: string, readonly sheet: Sheet | undefined, readonly from: number) {}
  key(p: number, v: number, t: number) { const o = this.open.get(p); if (o) { this.list.push({ p, t: o.t, d: Math.max(0.03, t - o.t), v: o.v }); this.open.delete(p); } if (v > 0) this.open.set(p, { t, v }); }
  /** What was played, in beats from a moment on. `grid` pulls the beginnings of notes to it. */
  done(p: Project, t: number, zero: number, grid: number, round = 0): Note[] { [...this.open.keys()].forEach((k) => this.key(k, 0, t)); const beat = beatOf(p); return this.list.map((n) => { let at = (n.t - zero) / beat; if (grid) at = Math.round(at / grid) * grid; if (round) at = ((at % round) + round) % round; return { id: uid(), p: n.p, t: Math.max(0, at), d: Math.max(0.05, n.d / beat), v: Math.round(n.v * 100) / 100 }; }); }
  get empty() { return !this.list.length && !this.open.size; }
}
/** Puts what was played where it belongs: into the open pattern, round after round, or into a new clip. */
export function lay(take: Take, b: Band, player: Player, p: Project, t: number, grid: number) {
  if (take.empty) return false; const cue = player.stage.get(take.track), beat = beatOf(p), bar = barOf(p), sh = take.sheet;
  if (cue?.scene) { const span = p.tracks.find((k) => k.id === take.track)?.cells?.[cue.scene]?.span ?? bar, l = take.done(p, t, cue.start, grid, span); b.setNotes({ track: take.track, scene: cue.scene }, (o) => [...o, ...l]); return true; }
  if (sh?.clip && take.from >= sh.clip.start - 0.05 && take.from < sh.clip.start + sh.clip.to - sh.clip.from) { const l = take.done(p, t, sh.clip.start - sh.clip.from, grid, sh.span); b.setNotes(sh, (o) => [...o, ...l]); return true; }
  const zero = Math.floor(take.from / (bar * beat) + 0.02) * bar * beat, l = take.done(p, t, zero, grid), end = Math.max(...l.map((n) => n.t + 0.01)); b.write(take.track, p.tracks.find((k) => k.id === take.track)?.name ?? 'Notes', l, Math.max(1, Math.ceil(end / bar)) * bar, zero); return true;
}
