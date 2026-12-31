/** What whoever plays does. Keys, mouse, touch and game pads all become the same few actions, so a game needs to know only those. The names are the ones scripts of Godot use. */
export const ACTIONS: Record<string, string[]> = {
  move_left: ['KeyA', 'ArrowLeft', 'pad14'], move_right: ['KeyD', 'ArrowRight', 'pad15'], move_forward: ['KeyW', 'ArrowUp', 'pad12'], move_back: ['KeyS', 'ArrowDown', 'pad13'], jump: ['Space', 'pad0'], run: ['ShiftLeft', 'ShiftRight', 'pad10', 'pad4'], act: ['KeyE', 'pad2'], fire: ['Mouse0', 'KeyF', 'pad7', 'pad5'], aim: ['Mouse2', 'pad6'], pause: ['Escape', 'KeyP', 'pad9'],
  ui_left: ['ArrowLeft', 'pad14'], ui_right: ['ArrowRight', 'pad15'], ui_up: ['ArrowUp', 'pad12'], ui_down: ['ArrowDown', 'pad13'], ui_accept: ['Space', 'Enter', 'pad0'], ui_select: ['Space', 'pad3'], ui_cancel: ['Escape', 'pad1'],
};
/** Other names that mean the same. */
const ALSO: Record<string, string> = { left: 'move_left', right: 'move_right', up: 'move_forward', down: 'move_back', forward: 'move_forward', back: 'move_back', backward: 'move_back', move_backward: 'move_back', move_up: 'move_forward', move_down: 'move_back', sprint: 'run', interact: 'act', use: 'act', action: 'act', shoot: 'fire', attack: 'fire', click: 'fire' };
export const AXES: Record<string, [string, number]> = { move_left: ['x', -1], move_right: ['x', 1], move_forward: ['y', -1], move_back: ['y', 1], ui_left: ['x', -1], ui_right: ['x', 1], ui_up: ['y', -1], ui_down: ['y', 1] };
/** A key by the letter or word on it, as the keyboard calls it. */
export const codeOf = (k: string): string => { const u = k.trim().toUpperCase(); return /^[A-Z]$/.test(u) ? `Key${u}` : /^\d$/.test(u) ? `Digit${u}` : ({ SPACE: 'Space', ENTER: 'Enter', SHIFT: 'ShiftLeft', CTRL: 'ControlLeft', CONTROL: 'ControlLeft', ALT: 'AltLeft', TAB: 'Tab', ESC: 'Escape', ESCAPE: 'Escape', LEFT: 'ArrowLeft', RIGHT: 'ArrowRight', UP: 'ArrowUp', DOWN: 'ArrowDown', MOUSE: 'Mouse0', CLICK: 'Mouse0', BACKSPACE: 'Backspace', DELETE: 'Delete' }[u] ?? k); };
export interface Tap { /** From 0 to 1 over the picture. */ x: number; y: number }
export class Pad {
  private down = new Set<string>(); private hit = new Set<string>(); private now = new Set<string>(); private was = new Set<string>(); private mine = new Map<string, string[]>(); /** A stick, by thumb or game pad: right and down count up. */ stick = { x: 0, y: 0 }; private turned = { x: 0, y: 0 }; private left = { round: 0, up: 0 }; private touched: Tap[] = []; taps: Tap[] = []; /** Where the mouse is, from 0 to 1. */ mouse: Tap = { x: 0.5, y: 0.5 }; /** Degrees turned in this step. */ look = { round: 0, up: 0 };
  press(code: string) { this.down.add(code); this.hit.add(code); } lift(code: string) { this.down.delete(code); } turn(round: number, up: number) { this.left.round += round; this.left.up += up; } tap(t: Tap) { this.touched.push(t); }
  /** Everything is let go, as when the window is left. */ clear() { this.down.clear(); this.stick = { x: 0, y: 0 }; }
  /** Once before every step. What was only pressed for a moment counts for one step. */
  step() { this.was = this.now; this.now = new Set([...this.down, ...this.hit]); this.hit.clear(); this.look = { round: this.left.round, up: this.left.up }; this.left = { round: 0, up: 0 }; if (this.turned.x || this.turned.y) this.look = { round: this.look.round + this.turned.x * 2.6, up: this.look.up + this.turned.y * 1.8 }; this.taps = this.touched; this.touched = []; }
  /** Reads the first game pad there is. */
  read() { const p = typeof navigator !== 'undefined' ? navigator.getGamepads?.().find((x) => x?.connected) : undefined; if (!p) return; const far = (x: number) => (Math.abs(x) < 0.16 ? 0 : (x - Math.sign(x) * 0.16) / 0.84); const s = { x: far(p.axes[0] ?? 0), y: far(p.axes[1] ?? 0) }; if (s.x || s.y || this.pads) { this.stick = s; this.pads = !!(s.x || s.y); } this.turned = { x: far(p.axes[2] ?? 0), y: far(p.axes[3] ?? 0) }; p.buttons.forEach((b, i) => { const k = `pad${i}`; if (b.pressed) { if (!this.down.has(k)) this.press(k); } else this.down.delete(k); }); }
  private pads = false;
  codes(a: string): string[] | undefined { return this.mine.get(a) ?? ACTIONS[a] ?? ACTIONS[ALSO[a] ?? ''] ?? (/^.$/.test(a) ? [codeOf(a)] : undefined); }
  add(a: string, codes: string[]) { this.mine.set(a, codes); } knows(a: string) { return !!this.codes(a); }
  key(code: string) { return this.now.has(code); } keyJust(code: string) { return this.now.has(code) && !this.was.has(code); }
  private any(l: Set<string>, a: string) { return !!this.codes(a)?.some((c) => l.has(c)); }
  strength(a: string): number { if (this.any(this.now, a)) return 1; const x = AXES[a] ?? AXES[ALSO[a] ?? '']; return x ? Math.max(0, this.stick[x[0] as 'x' | 'y'] * x[1]) : 0; }
  pressed(a: string) { return this.strength(a) > 0.3; } just(a: string) { return this.any(this.now, a) && !this.any(this.was, a); } let(a: string) { return this.any(this.was, a) && !this.any(this.now, a); }
  axis(neg: string, pos: string) { return this.strength(pos) - this.strength(neg); }
}
