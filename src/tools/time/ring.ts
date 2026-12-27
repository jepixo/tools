/**
 * The bell at the end of a stretch. It is set in the sound clock when the stretch starts: a browser slows the page's own timers down to one
 * look a minute in a tab nobody sees, but not that clock.
 */
export class Bell {
  private ctx?: AudioContext; private set: OscillatorNode[] = [];
  /** Rings in so many seconds, instead of what was set before; `more` lets a bell that is ringing now ring on. Must first be called from a press, or the browser keeps it quiet. */
  in(seconds: number, more = false) {
    if (!more) this.off(); try { this.ctx ??= new AudioContext(); void this.ctx.resume(); } catch { return; }
    const c = this.ctx, at = c.currentTime + Math.max(0.02, seconds);
    [[0, 880], [0.28, 1108.7], [0.56, 1318.5], [1.5, 880], [1.78, 1108.7], [2.06, 1318.5]].forEach(([after, hz]) => {
      const o = c.createOscillator(), g = c.createGain(), t = at + after; o.type = 'sine'; o.frequency.value = hz;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.32, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.1);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.15); this.set.push(o);
    });
  }
  off() { for (const o of this.set) { try { o.stop(); } catch { /* it has rung already */ } o.disconnect(); } this.set = []; }
  close() { this.off(); void this.ctx?.close(); this.ctx = undefined; }
}
