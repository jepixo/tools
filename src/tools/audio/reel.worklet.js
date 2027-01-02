/* Catches a mix while it is worked out ahead of time and hands it over in stretches. Plain JS: it is loaded as a file of its own. */
/* global registerProcessor, AudioWorkletProcessor */
const CELLS = 16;
class Reel extends AudioWorkletProcessor {
  constructor(o) { super(o); const p = o.processorOptions; this.size = p.size; this.skip = p.skip; this.ears = p.ears; this.i = 0; this.at = 0; this.cell = 0; this.fresh(); }
  fresh() { this.l = new Float32Array(this.size); this.r = new Float32Array(this.size); this.lv = new Float32Array(this.ears * CELLS); }
  process(ins) {
    const L = ins[0][0], R = ins[0][1] ?? L;
    for (let k = 0; k < this.ears; k++) { const a = ins[k + 1]; if (!a?.length) continue; let m = 0; for (const c of a) for (let i = 0; i < c.length; i += 2) { const v = c[i] < 0 ? -c[i] : c[i]; if (v > m) m = v; } const q = k * CELLS + Math.min(CELLS - 1, Math.floor((this.at / this.size) * CELLS)); if (m > this.lv[q]) this.lv[q] = m; }
    for (let i = 0; i < 128; i++) { if (this.skip > 0) { this.skip--; continue; } if (L) { this.l[this.at] = L[i]; this.r[this.at] = R[i]; } if (++this.at === this.size) { this.port.postMessage({ i: this.i++, l: this.l, r: this.r, lv: this.lv }, [this.l.buffer, this.r.buffer, this.lv.buffer]); this.at = 0; this.fresh(); } }
    return true;
  }
}
registerProcessor('jx-reel', Reel);
