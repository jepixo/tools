// Plays every preset of the audio studio's instruments, measures how loud it is, and writes down how much each has to be turned so that they are alike.
// It also says which ones are silent, go wrong or never stop. Run: node scripts/level-presets.mjs [--check]
import { buildSync } from 'esbuild';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../src/tools/audio/synth/', import.meta.url)), check = process.argv.includes('--check'), only = process.argv.find((a) => a.startsWith('--only='))?.slice(7), dir = mkdtempSync(join(tmpdir(), 'presets-')), SR = 48000;
writeFileSync(join(dir, 'in.ts'), ['presets', 'graph', 'instruments', 'tables', 'phrases', 'trims'].map((f) => `export * from '${root}${f}';`).join('\n'));
buildSync({ entryPoints: [join(dir, 'in.ts')], bundle: true, format: 'esm', platform: 'node', outfile: join(dir, 'out.mjs'), logLevel: 'error' });
const S = await import(join(dir, 'out.mjs'));
/** The audio thread's code, run here without a browser. */
function engine() { const kinds = {}, now = { t: 0 }, src = readFileSync(`${root}synth.worklet.js`, 'utf8').replace(/\bcurrentTime\b/g, 'NOW.t').replace('/* global sampleRate, NOW.t', '/*'); class Base { constructor() { this.port = { postMessage: (m) => { if (m?.bad) throw new Error(m.bad); } }; } } new Function('sampleRate', 'registerProcessor', 'AudioWorkletProcessor', 'NOW', src)(SR, (n, c) => { kinds[n] = c; }, Base, now); return { kinds, now }; }
const { kinds, now } = engine();
export function play(sound, list, secs) { const p = new kinds['jx-synth']({ processorOptions: { sound, list, bpm: 112, zero: 0, rolling: true } }), n = Math.ceil((secs * SR) / 128), L = new Float32Array(n * 128), R = new Float32Array(n * 128); for (let i = 0; i < n; i++) { now.t = (i * 128) / SR; p.process([[]], [[L.subarray(i * 128, i * 128 + 128), R.subarray(i * 128, i * 128 + 128)]]); } return { L, R, left: p.voices.filter((v) => v.on).length }; }
/** Loudness of the louder half of a sound, roughly as the ear weighs it. */
export function loud(L, R) { const win = SR * 0.4, vals = []; const hear = (x) => { const o = new Float32Array(x.length); let lp = 0, hp = 0, was = 0; for (let i = 0; i < x.length; i++) { hp = 0.995 * (hp + x[i] - was); was = x[i]; lp += (hp - lp) * 0.18; o[i] = hp + (hp - lp) * 0.58; } return o; }, a = hear(L), b = hear(R); for (let i = 0; i + win <= a.length; i += win / 2) { let s = 0; for (let j = i; j < i + win; j++) s += a[j] * a[j] + b[j] * b[j]; vals.push(s / win); } vals.sort((x, y) => y - x); const top = vals.slice(0, Math.max(2, Math.ceil(vals.length * 0.35))); return 10 * Math.log10(top.reduce((x, y) => x + y, 0) / top.length + 1e-12) - 0.7; }
const data = (own) => (b) => (b.k === 'wave' ? [S.tableOf(Math.round(b.p.table ?? 0))] : b.row ? [Float32Array.from(b.row)] : []);
const AIM = { Bass: -17, Drums: -17, Pad: -20, Texture: -22, 'Hit and riser': -18 }, trims = {}; let bad = 0;
for (const p of S.PRESETS) {
  const id = `${p.kind}/${p.name}`; if (only && !id.includes(only)) continue; const was = S.TRIMS[id] ?? 1, sound = S.build(S.INSTRUMENTS[p.kind].sound(S.instParams(p.kind, p.p), p.own), data(p.own)), list = S.phraseOf(p), end = Math.max(...list.flatMap((_, i) => (i % 5 === 0 ? [list[i] + list[i + 3]] : []))), t0 = performance.now(), { L, R, left } = play(sound, list, end + 1.5), cost = ((performance.now() - t0) / 1000 / (end + 1.5)) * 100;
  let peak = 0, dc = 0; for (let i = 0; i < L.length; i++) { peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); dc += L[i]; } dc /= L.length; const l = loud(L, R), aim = AIM[p.cat] ?? -18.5, by = Math.min(10 ** ((aim - l) / 20), 0.94 / (peak || 1)), trim = Math.min(was * by, 1.5 / ((p.p.level || 0.8) / was)); trims[id] = Number(trim.toPrecision(3));
  const wrong = [l < -60 && 'silent', !Number.isFinite(peak) && 'broken', peak > 1.6 && 'far too loud', Math.abs(dc) > 0.02 && 'leans to one side', check && Math.abs(l - aim) > 3 && peak < 0.8 && 'uneven', check && peak > 1 && 'over the top', cost > 30 && 'heavy'].filter(Boolean); if (wrong.length) bad++; if (wrong.length || only) console.log(`${id}: ${wrong.join(', ')} (${l.toFixed(1)} dB, peak ${peak.toFixed(2)}, dc ${dc.toFixed(3)}, ${cost.toFixed(0)}% of real time, ${left} left)`);
}
console.log(`${Object.keys(trims).length} presets, ${bad} to look at`);
if (!check && !only) { const file = `${root}trims.ts`, src = readFileSync(file, 'utf8'); writeFileSync(file, `${src.slice(0, src.indexOf('export const'))}export const TRIMS: Record<string, number> = {\n${Object.entries(trims).map(([k, v]) => `  ${JSON.stringify(k).replace(/"/g, "'")}: ${v},`).join('\n')}\n};\n`); }
if (check && bad) process.exitCode = 1;
