// The instruments, played without a browser: every knob does something, and the graph that is shown is the one that is heard.
import { expect, test } from '@playwright/test';
import { INSTRUMENTS, FIRST, PADS, type Own } from '../../src/tools/audio/synth/instruments';
import { PRESETS } from '../../src/tools/audio/synth/presets';
import { SPOTS, before, missing, moot, played, quick, shown } from '../../src/tools/audio/synth/spots';
import { soundOf } from '../../src/tools/audio/synth/host';
import { apart, device, jump, pitch, render, rms, type Played } from './synth';

const LINE: Played = [[0, 60, 0.6, 0.3], [0.12, 64, 0.9, 0.3], [0.3, 67, 0.75, 0.25]], LONG = 0.95;
/** Everything an instrument can have, switched on, with every movement moving something. */
function full(kind: string) {
  const p: Record<string, number> = {}, reach = Object.keys(INSTRUMENTS[kind].reach ?? {}), from = Object.keys(INSTRUMENTS[kind].from ?? {}); for (const s of SPOTS[kind]) Object.assign(p, s.into); p.f1_freq = 500; p.eq_mid = 4; if (kind === 'fm') Object.assign(p, { o3_level: 0.6, o4_level: 0.5 }); if (kind === 'wave' || kind === 'fm') Object.assign(p, { a_fm: 0.2, b_fm: 0.2, m1: 0.5, m2: 0.5, m3: 0.5, m4: 0.5, f_env: 0.3, vib: 0.2 }); if (kind === 'sampler') p.f_env = 0.4;
  const own: Own = from.length ? { mods: from.map((f, i) => ({ id: `t${i}`, from: f, to: ['f1_freq', reach.includes('a_pos') ? 'a_pos' : 'bright', 'pan'][i % 3], amt: 0.3 })) } : {}; return device(kind, p, own);
}
/** What has to stand so that a knob can matter at all. */
const NEEDS: [RegExp, Record<string, number>][] = [[/^strum$/, { chord: 4 }], [/^glide$/, { mode: 2 }], [/^arp_(rate|gate|oct|swing)$/, { arp: 1 }], [/^echo_time$/, { echo_sync: 0 }], [/_amt$/, { a_warp: 3, b_warp: 3 }], [/_(det|wide)$/, { a_uni: 4, b_uni: 4 }], [/_hz$/, { o1_fixed: 1, o2_fixed: 1, o3_fixed: 1, o4_fixed: 1 }], [/^(pos|spray|size|rate|loose|wide|drift)$/, { how: 1 }], [/^nz_rate$/, { nz_type: 6 }], [/_fade$/, { l1_mode: 1, l2_mode: 1, l3_mode: 1 }], [/^loop$/, { start: 0.85 }], [/_d$/, { e1_s: 0.3 }], [/_shape$/, { f1_type: 12, f2_type: 12 }]];
const other = (q: { min: number; max: number; options?: readonly string[] }, v: number) => { const l = q.options ? [1, 2, 3].map((k) => (Math.round(v) + k) % (q.max - q.min + 1) + q.min) : [q.max, q.min, (q.min + q.max) / 2]; return l.filter((x) => Math.abs(x - v) > 1e-6); };

for (const kind of Object.keys(SPOTS)) test(`every knob of ${INSTRUMENTS[kind].name} is heard, or not shown`, () => {
  test.setTimeout(120_000); const d = full(kind), dead: string[] = [], base = new Map<string, ReturnType<typeof render>>(), line: Played = kind === 'drums' ? [[0, FIRST, 0.9, 0.2], [0.2, FIRST + 1, 0.9, 0.2]] : LINE, seen = new Set<string>();
  for (const s of SPOTS[kind].filter((x) => x.face !== 'pads' || x.id === 'p0')) for (const id of s.ids) {
    if (seen.has(id) || id === 'poly' || id === 'bend') continue; seen.add(id); const q = INSTRUMENTS[kind].params.find((x) => x.id === id)!; let heard = false, tried = 0;
    for (const more of [{}, ...NEEDS.filter(([r]) => r.test(id)).map(([, x]) => x)]) { const p = { ...d.p, ...Object.fromEntries(Object.entries(more).filter(([k]) => k in d.p)) }; if (moot(kind, id, p)) continue; const key = JSON.stringify(more); if (!base.has(key)) base.set(key, render({ ...d, p }, line, LONG)); for (const v of other(q, p[id])) { tried++; if (apart(base.get(key)!, render({ ...d, p: { ...p, [id]: v } }, line, LONG)) > 0.002) { heard = true; break; } } if (heard) break; }
    if (!heard) dead.push(`${id}${tried ? '' : ' (never shown)'}`);
  }
  expect(dead).toEqual([]);
});
test('how many notes sound at once, and how far the wheel bends', () => {
  const keys: Played = [0, 4, 7, 11].map((k, i) => [i * 0.05, 60 + k, 0.8, 0.6]); expect(apart(render(device('wave', { poly: 12 }), keys, 0.6), render(device('wave', { poly: 1 }), keys, 0.6))).toBeGreaterThan(0.1);
  const bent = (bend: number) => render(device('wave', { bend, a_table: 0, a_pos: 0 }), [[0, 60, 0.8, 1]], 0.8, [{ t: 0.05, say: { k: 'wheel', bend: 1 } }]); expect(pitch(bent(12), 0.4, 0.7) / pitch(bent(0), 0.4, 0.7)).toBeCloseTo(2, 1);
});

test('the graph that is shown is the one that is heard', () => {
  for (const x of PRESETS.filter((y) => y.kind !== 'nodes')) {
    const d = device(x.kind, x.p, x.own), g = before(d).graph, { nodes, lines } = shown(d), has = (id: string) => nodes.filter((n) => (n.face === 'pads' ? id.startsWith(`${n.id}.`) : n.has.includes(id))).map((n) => n.id);
    for (const b of g.bricks) expect(has(b.id), `${x.name}: ${b.id}`).toHaveLength(1); for (const n of nodes) expect(g.bricks.some((b) => has(b.id).includes(n.id)), `${x.name}: ${n.name} is not there`).toBe(true);
    const want = new Set(g.cables.map((c) => [has(c.a)[0], has(c.b)[0]]).filter(([a, b]) => a !== b).map((c) => c.join('>'))); expect(new Set(lines.map((l) => `${l.a}>${l.b}`)), x.name).toEqual(want);
    expect(JSON.stringify(played(d).graph).replace(/#\d+/g, ''), x.name).toBe(JSON.stringify(g).replace(/#\d+/g, '')); expect(nodes.filter((n) => n.idle).map((n) => n.name), x.name).toEqual([]);
  }
});
for (const part of [0, 1, 2, 3]) test(`the main knobs of every preset are heard, ${part + 1} of 4`, () => {
  test.setTimeout(120_000); const dead: string[] = []; for (const x of PRESETS.filter((y, i) => y.kind !== 'nodes' && i % 4 === part)) { const d = device(x.kind, x.p, x.own), line: Played = x.kind === 'drums' ? [[0, FIRST, 0.9, 0.2], [0.15, FIRST + 2, 0.9, 0.2]] : [[0, 57, 0.8, 0.45], [0.2, 64, 0.7, 0.3]], a = render(d, line, 0.9);
    for (const id of quick(d)) { const q = INSTRUMENTS[x.kind].params.find((y) => y.id === id)!; if (![q.max, q.min].some((v) => Math.abs(v - d.p[id]) > 1e-6 && apart(a, render({ ...d, p: { ...d.p, [id]: v } }, line, 0.9)) > 0.004)) dead.push(`${x.name}: ${d.own?.names?.[id] ?? id}`); } }
  expect(dead).toEqual([]);
});
test('a part that is switched off is out of the sound, and comes back as it was', () => {
  const line: Played = [[0, 60, 0.8, 0.4]]; for (const kind of Object.keys(SPOTS)) { const d = full(kind), l: Played = kind === 'drums' ? [[0, FIRST, 0.9, 0.2]] : line, all = render(d, l, 0.6);
    for (const n of shown(d).nodes) { if (n.fixed || (n.face === 'pads' && n.id !== 'p0')) continue; const off = { ...d, own: { ...d.own, off: [n.id] } }, b = soundOf(off); expect(b.nodes.length, `${kind} ${n.name}`).toBeLessThan(soundOf(d).nodes.length); const x = render(off, l, 0.6); expect(x.L.every(Number.isFinite), `${kind} ${n.name}`).toBe(true); expect(apart(all, x), `${kind} ${n.name}`).toBeGreaterThan(1e-5); expect(shown(off).nodes.find((y) => y.id === n.id)?.off, `${kind} ${n.name}`).toBe(true); }
    expect(missing(d, shown(d).nodes).filter((x) => x.into).map((x) => x.name), kind).toEqual([]); }
  expect(PADS).toBe(16);
});
test('another preset in the middle of a note is heard at once, without a gap or a click', () => {
  const pick = (n: string) => { const x = PRESETS.find((y) => y.name === n)!; return device(x.kind, x.p, x.own); }, a = pick('Soft poly');
  for (const n of ['Rubber floor', 'Suitcase glow', 'Rain drops']) { const b = pick(n), line: Played = [[0, 60, 0.8, 2], [1.5, 64, 0.8, 0.4]], x = render(a, line, 2.6, [{ t: 0.8, say: { k: 'sound', sound: soundOf(b) } }]), old = render(a, line, 2.6), fresh = render(b, line, 2.6);
    expect(apart({ L: old.L.subarray(48000 * 0.9, 48000 * 1.1), R: old.R.subarray(48000 * 0.9, 48000 * 1.1) }, { L: x.L.subarray(48000 * 0.9, 48000 * 1.1), R: x.R.subarray(48000 * 0.9, 48000 * 1.1) }), n).toBeGreaterThan(0.3);
    expect(rms(x, 0.85, 1.05), `${n} is there`).toBeGreaterThan(0.004); expect(jump(x, 0.75, 0.95), `${n} clicks`).toBeLessThan(Math.max(0.12, 1.5 * Math.max(jump(old), jump(fresh)))); expect(rms(x, 1.55, 1.85), `${n} goes on`).toBeGreaterThan(rms(fresh, 1.55, 1.85) * 0.4); }
});
