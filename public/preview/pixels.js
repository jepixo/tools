var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __esm = (fn, res, err) => function __init() {
  if (err) throw err[0];
  try {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  } catch (e) {
    throw err = [e], e;
  }
};
var __export = (target, all2) => {
  for (var name2 in all2)
    __defProp(target, name2, { get: all2[name2], enumerable: true });
};

// ../../../../../home/claude/tools/src/app/pixels/scores.ts
var TAKES, hit2, run, each2, from, LEVEL, SCORES;
var init_scores = __esm({
  "../../../../../home/claude/tools/src/app/pixels/scores.ts"() {
    TAKES = { snip: 4, pencil: 1, key: 5, ding: 1, zip: 1, lever: 2, latch: 1, clunk: 1, chain: 2, ratchet: 1, thunder: 1, rain: 1, crowd: 1, clapping: 1, crickets: 1, spark: 1, roar: 1, wave: 2, spring: 1, clang: 1, flap: 1, shutter: 1, tick: 2, unlock: 1, bang: 2, monkey: 1, gasp: 1, slide: 4, shove: 2, place: 3, shuffle: 1, shake: 1, throw: 2, thump: 2, creak: 3, cloth: 2, page: 1, punch: 2, plank: 3, glass: 2, metal: 3, plate: 3, soft: 2, wood: 3, step: 4, switch: 3 };
    hit2 = (at, name2, loud2 = 0.6, speed = 1, side = 0, last) => ({ at, name: name2, loud: loud2, speed, side, last });
    run = (at, last, name2, loud2 = 0.4, speed = 1, side = 0) => ({ at, name: name2, loud: loud2, speed, side, last });
    each2 = (n, f) => Array.from({ length: n }, (_, k) => f(k)).flat();
    from = (i) => (i - 2) * 0.3;
    LEVEL = { crop: 1.7, scanner: 1.35, signature: 1.35, whiteout: 1.35, "stack-up": 1.55, "film-strip": 1.75, "dice-roll": 1.9, checkmate: 1.2, "rain-song": 1.2, "one-punch": 1.25, fireworks: 1.3, "six-seven": 1.5, robot: 1.2, "first-show": 0.7, "almost-man": 0.7, "off-screen-man": 0.85, "awkward-monkey": 0.85, kraken: 0.85 };
    SCORES = {
      // Tools
      crop: () => [run(0.15, 0.6, "shove", 0.4), run(1.05, 0.8, "slide", 0.5, 0.75, 0.3), hit2(1.95, "switch", 0.55), run(3.3, 0.7, "slide", 0.5, 0.7, 0.1), hit2(4.15, "switch", 0.5, 0.9), hit2(4.65, "snip", 0.7)],
      scanner: () => [hit2(0.05, "clunk", 0.45, 1.1), run(0.25, 1.55, "zip", 0.3, 0.72, -0.3), hit2(1.9, "latch", 0.4), run(2.15, 1.5, "zip", 0.3, 0.8, 0.3), hit2(3.72, "clunk", 0.4)],
      cassette: () => [hit2(0.3, "clunk", 0.55, 1.15), hit2(0.95, "latch", 0.5), hit2(1.35, "lever", 0.75), run(1.5, 3.4, "rain", 0.05, 1.5), ...each2(9, (k) => hit2(1.6 + k * 0.37, "tick", 0.07, 1.5)), hit2(4.95, "lever", 0.8, 0.9), hit2(5.4, "clunk", 0.45)],
      typing: () => [...each2(5, (k) => hit2(0.75 + k * 0.19, "key", 0.5, 1.12, from(4 - k))), ...each2(5, (k) => hit2(1.97 + k * 0.3, "key", 0.7, 1, from(k))), hit2(3.55, "ding", 0.3, 1.25)],
      password: () => [...each2(5, (k) => hit2(0.17 + k * 0.2, "key", 0.45, 1.2, from(k))), hit2(1.5, "latch", 0.4), hit2(1.85, "chain", 0.6), hit2(2.1, "chain", 0.5, 1.1), hit2(2.75, "unlock", 0.7), ...each2(5, (k) => hit2(3.25 + k * 0.13, "wood", 0.25, 1.3, from(k)))],
      signature: () => [run(0.3, 1.25, "pencil", 0.6, 0.95, -0.3), run(1.5, 0.75, "pencil", 0.6, 1.1, 0.2), run(2.4, 0.5, "slide", 0.5, 0.8), hit2(2.95, "lever", 0.3, 1.3)],
      whiteout: () => [...each2(3, (k) => run(0.3 + k * 0.55, 0.5, "zip", 0.34, 1.35 + k * 0.08)), run(2.7, 1.2, "pencil", 0.5, 1, -0.3), run(3.8, 1.05, "pencil", 0.5, 1.08, 0.3)],
      redacted: () => [...each2(6, (k) => run(0.28 + k * 0.32, 0.3, "slide", 0.5, 0.85 + k % 3 * 0.06, [-0.3, 0.3, -0.3, 0.5, 0.5, -0.6][k])), hit2(2.88, "thump", 1, 0.85), hit2(2.9, "plank", 0.4, 0.8), run(4.6, 0.5, "shove", 0.4)],
      "press-down": () => [hit2(0.85, "metal", 0.3, 0.7), hit2(1.05, "creak", 0.4, 0.8), hit2(1.75, "creak", 0.5, 0.62), hit2(2.35, "creak", 0.55, 0.5), hit2(2.7, "plank", 0.5, 0.6), hit2(3.62, "clunk", 0.5), hit2(3.75, "spring", 0.6, 0.95)],
      claw: () => [run(0.2, 0.8, "ratchet", 0.25, 1.1, 0.3), hit2(1, "chain", 0.35), hit2(1.5, "latch", 0.5), hit2(1.95, "soft", 0.4), hit2(2.6, "chain", 0.35), hit2(3.1, "latch", 0.6, 0.9), run(3.3, 0.7, "ratchet", 0.3, 1.2), hit2(4.8, "latch", 0.4), hit2(5.05, "soft", 0.9), hit2(5.3, "soft", 0.4, 1.2)],
      "stack-up": () => [...each2(5, (k) => hit2(0.42 + k * 0.3, "place", 0.7, 1, from(k))), run(2.6, 0.7, "shuffle", 0.5), hit2(3.3, "thump", 0.6), hit2(3.5, "shutter", 0.3), run(4.4, 0.6, "shuffle", 0.4, 1.1)],
      "film-strip": () => [...each2(3, (k) => [run(1.2 + k * 1.2, 0.75, "ratchet", 0.28, 1.5), hit2(1.98 + k * 1.2, "shutter", 0.55)])],
      "dice-roll": () => [run(0.8, 1.2, "shake", 0.6), hit2(2.05, "throw", 0.8), ...each2(13, (k) => hit2(2.4 + 1.5 * (1 - (1 - (k + 1) / 14) ** (1 / 3)), "wood", 0.28, 1.15)), hit2(3.95, "ding", 0.35)],
      // Famous and popular
      press: () => [...each2(4, (k) => hit2(0.4 + k * 0.39, "cloth", 0.5, 0.9, -0.5 + k * 0.33)), hit2(2, "creak", 0.5, 0.8), hit2(2.38, "plank", 0.8, 0.7), hit2(2.42, "thump", 0.7), hit2(2.95, "creak", 0.4, 0.9), run(3.2, 0.5, "page", 0.5)],
      checkmate: () => [hit2(1.78, "wood", 0.7), hit2(3.28, "wood", 0.9, 0.9, 0.5), hit2(3.36, "gasp", 0.5), hit2(4.45, "wood", 0.7, 0.8, 0.5), hit2(4.62, "wood", 0.4, 1.05, 0.5), hit2(4.72, "wood", 0.2, 1.15, 0.5)],
      "rain-song": () => [run(0.2, 6.6, "rain", 0.32), hit2(0.85, "flap", 0.7, 0.9), run(1.5, 2.8, "thunder", 0.45), ...each2(3, (k) => run(2.2 + k * 1.2, 0.5, "step", 0.15, 0.8)), hit2(4.4, "flap", 0.7, 0.75), hit2(4.75, "flap", 0.5, 0.9, 0.4)],
      "first-show": () => [run(0.2, 1.7, "crowd", 0.22), hit2(1.7, "plank", 0.5, 0.7), run(1.7, 4.6, "clapping", 0.4), run(1.75, 4.5, "crowd", 0.5, 1.12)],
      "one-punch": () => [hit2(0.5, "cloth", 0.5, 0.8, -0.5), hit2(1.4, "punch", 1), hit2(1.43, "plank", 0.5, 0.7), hit2(1.5, "glass", 0.35, 0.9, 0.4), run(1.75, 3.2, "thunder", 0.5, 0.55), ...each2(4, (k) => hit2(5.75 + k * 0.2, "soft", 0.7 - k * 0.08, 1, from(k + 1))), hit2(6.6, "step", 0.2)],
      fireworks: () => each2(11, (k) => [hit2(0.3 + k * 0.42 + 0.4, "bang", 0.5 + k % 3 * 0.12, 0.85 + k % 4 * 0.11, [-0.6, 0.4, 0, 0.7, -0.3][k % 5])]),
      // Memes
      "six-seven": () => each2(11, (k) => hit2(0.88 + k * 0.37, "wood", 0.75, k % 2 ? 1.22 : 0.88, k % 2 ? 0.35 : -0.35)),
      "off-screen-man": () => [...each2(6, (k) => hit2(0.6 + k * 0.28, "step", 0.5, 1, -0.8 + k * 0.3)), hit2(2.25, "punch", 0.7, 1, 0.9), hit2(2.5, "glass", 0.6, 1, 0.9), hit2(2.72, "metal", 0.5, 0.8, 0.9), hit2(2.95, "punch", 0.8, 0.9, 0.9), hit2(3.2, "plank", 0.7, 0.7, 0.9), hit2(3.4, "clang", 0.3, 0.8, 0.9), hit2(3.62, "plank", 0.7, 0.6), run(3.75, 2.4, "crowd", 0.45, 1.08)],
      // Everybody already cheers for him, and then nobody does.
      "almost-man": () => [...each2(4, (k) => hit2(0.65 + k * 0.27, "step", 0.5, 0.9, -0.7 + k * 0.2)), hit2(1.95, "metal", 0.3, 0.9), run(2, 1.3, "thunder", 0.6, 1.25), run(1.9, 1.35, "crowd", 0.55, 1.15), hit2(3.25, "spark", 0.9, 1, 0.3, 0.5), hit2(3.27, "punch", 0.7, 0.8), hit2(3.87, "clang", 0.5, 1.05), run(4.35, 2.2, "crickets", 0.55)],
      "awkward-monkey": () => [run(1.5, 3, "crickets", 0.3), hit2(2.5, "wood", 0.2, 1.3), hit2(4.1, "plate", 0.12, 1.4), run(4.15, 1.4, "monkey", 0.75)],
      // Rare ones
      kraken: () => [run(0.1, 3.2, "wave", 0.5, 0.85), hit2(1, "soft", 0.6, 0.7), run(1.6, 2.4, "roar", 0.6, 0.72), ...each2(3, (k) => hit2(2.9 + k * 0.5, "creak", 0.5, 0.6 + k * 0.08)), hit2(3.9, "plank", 0.5, 0.6), run(4.5, 2, "roar", 0.35, 0.9), run(5.7, 2.2, "wave", 0.7, 1.05), hit2(5.8, "soft", 0.8, 0.8)],
      robot: () => {
        const n = 21, wait = (k) => k * 7 % n / n;
        return [
          hit2(0.25, "metal", 0.3, 0.7),
          hit2(0.45, "latch", 0.4),
          run(0.75, 1.6, "ratchet", 0.22, 0.9),
          run(1.7, 1.4, "ratchet", 0.2, 1.05),
          ...each2(n, (k) => k % 2 ? [] : [hit2(1.8 + wait(k) * 1.1, ["latch", "plate", "metal"][k % 3], 0.22 + k % 5 * 0.05, 0.8 + k % 4 * 0.1, (k % 5 - 2) * 0.2)]),
          hit2(3.05, "plate", 0.7, 0.6),
          hit2(3.32, "lever", 0.5),
          ...each2(4, (k) => hit2(5.07 + k * 0.35, "metal", 0.45, 0.55 + k % 2 * 0.06, k % 2 ? 0.25 : -0.25)),
          run(6.2, 0.8, "spark", 0.3, 0.6),
          run(6.95, 1.5, "ratchet", 0.22, 1.1),
          ...each2(n, (k) => k % 2 ? [hit2(7.95 + (1 - wait(k)) * 1.1, ["latch", "plate"][k % 4 > 1 ? 1 : 0], 0.2 + k % 5 * 0.05, 0.9 + k % 4 * 0.1, (k % 5 - 2) * 0.2)] : []),
          hit2(9.1, "clunk", 0.6, 0.8)
        ];
      }
    };
  }
});

// ../../../../../home/claude/tools/src/app/pixels/sound.ts
var sound_exports = {};
__export(sound_exports, {
  canHear: () => canHear,
  first: () => first,
  perform: () => perform,
  source: () => source,
  turn: () => turn,
  wake: () => wake,
  wanted: () => wanted
});
function wake() {
  if (!ctx) {
    const session = navigator.audioSession;
    if (session) session.type = "ambient";
    ctx = new AudioContext({ latencyHint: "interactive" });
    const calm2 = ctx.createDynamicsCompressor();
    calm2.threshold.value = -16;
    calm2.ratio.value = 5;
    calm2.attack.value = 4e-3;
    calm2.release.value = 0.18;
    calm2.connect(ctx.destination);
    exit = calm2;
  }
  if (ctx.state !== "running") void ctx.resume();
}
function turn(on2) {
  try {
    localStorage.setItem(KEY, on2 ? "1" : "0");
  } catch {
  }
  if (on2) wake();
  else void ctx?.suspend();
}
function perform(id, skipped = 0) {
  const cues = SCORES[id]?.();
  if (cues && !ctx && navigator.userActivation?.hasBeenActive) wake();
  if (!cues || !ctx || !exit || ctx.state === "closed" || document.hidden || taken()) return void 0;
  if (ctx.state !== "running") void ctx.resume();
  const began = performance.now(), out6 = ctx.createGain(), on2 = [];
  let over2 = false;
  const level = LOUD * (LEVEL[id] ?? 1);
  out6.gain.value = level;
  out6.connect(exit);
  const one2 = async (c) => {
    const buffer = await load(`${c.name}${1 + Math.floor(Math.random() * TAKES[c.name])}`);
    if (over2 || !buffer || !ctx || ctx.state !== "running") return;
    const wait = c.at - skipped - (performance.now() - began) / 1e3, late = Math.max(0, -wait);
    if (late > (c.last ? c.last - 0.2 : 0.08)) return;
    const s = ctx.createBufferSource(), v = ctx.createGain(), at = ctx.currentTime + Math.max(0, wait), speed = near(c.speed, 0.05), last = Math.min(c.last ?? 9, (buffer.duration - LEAD) / speed) - late, top = near(c.loud, 0.14);
    s.buffer = buffer;
    s.playbackRate.value = speed;
    let end = v;
    if (c.side && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = c.side * 0.7;
      v.connect(p);
      end = p;
    }
    if (c.last) {
      const soft = Math.min(0.25, last / 4);
      v.gain.setValueAtTime(0, at);
      v.gain.linearRampToValueAtTime(top, at + Math.min(0.05, soft));
      v.gain.setValueAtTime(top, at + last - soft);
      v.gain.linearRampToValueAtTime(0, at + last);
    } else v.gain.value = top;
    s.connect(v);
    end.connect(out6);
    s.start(at, LEAD + late * speed);
    s.stop(at + last + 0.02);
    on2.push(s);
  };
  cues.forEach((c) => void one2(c));
  return () => {
    if (over2 || !ctx) return;
    over2 = true;
    const t = ctx.currentTime;
    out6.gain.setValueAtTime(level, t);
    out6.gain.linearRampToValueAtTime(0, t + OUT);
    on2.forEach((s) => {
      try {
        s.stop(t + OUT);
      } catch {
      }
    });
    setTimeout(() => out6.disconnect(), 400);
  };
}
var KEY, FILES, LOUD, OUT, LEAD, wanted, canHear, ctx, exit, from2, kept, first, source, load, near, taken;
var init_sound = __esm({
  "../../../../../home/claude/tools/src/app/pixels/sound.ts"() {
    init_scores();
    KEY = "jpxo_pixels_sound";
    FILES = `${import.meta.env?.BASE_URL ?? "/"}pixel-sounds/`;
    LOUD = 1.1;
    OUT = 0.12;
    LEAD = 0.033;
    wanted = () => {
      try {
        return localStorage.getItem(KEY) === "1";
      } catch {
        return false;
      }
    };
    canHear = (id) => id in SCORES;
    from2 = async (file2) => {
      const r = await fetch(`${FILES}${file2}.mp3`);
      if (!r.ok) throw new Error(`${file2}: ${r.status}`);
      return r.arrayBuffer();
    };
    kept = /* @__PURE__ */ new Map();
    first = () => ["cassette", "typing", "crop", "film-strip"][Math.floor(Math.random() * 4)];
    source = (f) => {
      from2 = f;
    };
    load = (file2) => {
      let b = kept.get(file2);
      if (!b) {
        b = from2(file2).then((a) => ctx.decodeAudioData(a)).catch((e) => {
          console.warn("No sound", e);
          kept.delete(file2);
          return void 0;
        });
        kept.set(file2, b);
      }
      return b;
    };
    near = (v, by) => v * (1 + (Math.random() - 0.5) * by);
    taken = () => !!document.querySelector(".landing[data-phase=files]") || [...document.querySelectorAll("audio, video")].some((m) => !m.paused && !m.muted && m.volume > 0);
  }
});

// ../../../../../home/claude/tools/src/app/pixels/grid.ts
var W = 116;
var H = 40;
var FPS = 24;
var BOX = { width: 14.48 / 11, height: 5 / 11 };
var NONE = -1;
var C = {
  blue: 4180223,
  yellow: 15903232,
  red: 14692657,
  green: 4179287,
  deep: 1534402,
  orange: 15887133,
  pink: 16740270,
  violet: 10120191,
  gold: 16764723,
  brown: 9067051,
  tan: 14725242,
  skin: 15774858,
  leaf: 2068287,
  sky: 11068671,
  white: 16777215,
  black: 1381653,
  grey: 9211020,
  wine: 9379101
};
var LAMPS = [C.blue, C.red, C.green, C.yellow];
var WORD = [
  { x: 0, w: 24, rows: ["###", ".#.", ".#.", ".#.", ".#."] },
  { x: 25, w: 24, rows: ["###", "#.#", "#.#", "#.#", "###"] },
  { x: 50, w: 24, rows: ["###", "#.#", "#.#", "#.#", "###"] },
  { x: 75, w: 16, rows: ["#.", "#.", "#.", "#.", "##"] },
  { x: 92, w: 24, rows: ["...", "###", "#..", "..#", "###"] }
];
var FACES = {
  0: ["###", "#.#", "#.#", "#.#", "###"],
  1: ["##.", ".#.", ".#.", ".#.", "###"],
  2: ["###", "..#", "###", "#..", "###"],
  3: ["###", "..#", ".##", "..#", "###"],
  4: ["#.#", "#.#", "###", "..#", "..#"],
  5: ["###", "#..", "###", "..#", "###"],
  6: ["###", "#..", "###", "#.#", "###"],
  7: ["###", "..#", "..#", ".#.", ".#."],
  8: ["###", "#.#", "###", "#.#", "###"],
  9: ["###", "#.#", "###", "..#", "###"],
  "+": ["...", ".#.", "###", ".#.", "..."],
  "=": ["...", "###", "...", "###", "..."],
  "%": ["#.#", "..#", ".#.", "#..", "#.#"]
};
var face = (c) => ({ x: 0, w: 24, rows: FACES[c] });
var on = (l, x, y) => x >= 0 && y >= 0 && x < l.w && y < H && l.rows[y >> 3][x >> 3] === "#";
var AT = new Int8Array(W * H).fill(-1);
WORD.forEach((l, i) => {
  for (let y = 0; y < H; y++) for (let x = 0; x < l.w; x++) if (on(l, x, y)) AT[y * W + l.x + x] = i;
});
var letterAt = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : AT[y * W + x];
var clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
var span = (t, a, b) => clamp((t - a) / (b - a));
var ease = (p) => p * p * (3 - 2 * p);
var out = (p) => 1 - (1 - p) ** 3;
var into = (p) => p ** 3;
var back = (p) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
var bounce = (p) => {
  const n = 7.5625, d = 2.75;
  return p < 1 / d ? n * p * p : p < 2 / d ? n * (p -= 1.5 / d) * p + 0.75 : p < 2.5 / d ? n * (p -= 2.25 / d) * p + 0.9375 : n * (p -= 2.625 / d) * p + 0.984375;
};
var hold = (t, a, b, n = 0.4) => ease(Math.min(span(t, a, a + n), 1 - span(t, b - n, b)));
var mix = (a, b, p) => {
  const k = clamp(p), m = (s) => Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * k) << s;
  return m(16) | m(8) | m(0);
};
var hue = (h, s = 0.85, l = 0.56) => {
  const f = (n) => {
    const k = (n + h * 12) % 12;
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  h = (h % 1 + 1) % 1;
  return f(0) << 16 | f(8) << 8 | f(4);
};
var rnd = (a, b = 0) => {
  let n = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263);
  n = Math.imul(n ^ n >>> 13, 1274126177);
  return ((n ^ n >>> 16) >>> 0) / 4294967296;
};
var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
var dither = (x, y, p) => p >= 1 || p > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
var Grid = class {
  px = new Int32Array(W * H).fill(NONE);
  /** The colour of the word, a step towards the page from there, two steps, and a colour that stands out from the page for things like snow. */
  ink = 2039583;
  soft = 7829367;
  faint = 12566463;
  pale = C.sky;
  dark = false;
  theme(ink, dark) {
    const page2 = dark ? 2434341 : 16777215;
    this.ink = ink;
    this.dark = dark;
    this.soft = mix(ink, page2, 0.4);
    this.faint = mix(ink, page2, 0.7);
    this.pale = dark ? 16055295 : 10213877;
  }
  wipe() {
    this.px.fill(NONE);
  }
  dot(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < W && y < H) this.px[y * W + x] = typeof c === "number" ? c : c(x, y);
  }
  get(x, y) {
    return x >= 0 && y >= 0 && x < W && y < H ? this.px[y * W + x] : NONE;
  }
  rect(x, y, w, h, c) {
    x = Math.round(x);
    y = Math.round(y);
    w = Math.round(w);
    h = Math.round(h);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.dot(i, j, c);
  }
  frame(x, y, w, h, c) {
    this.rect(x, y, w, 1, c);
    this.rect(x, y + h - 1, w, 1, c);
    this.rect(x, y, 1, h, c);
    this.rect(x + w - 1, y, 1, h, c);
  }
  disc(cx, cy, r, c, hole = 0) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= r && d >= hole) this.dot(x, y, c);
    }
  }
  line(x0, y0, x1, y1, c, thick = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      if (thick > 1) this.rect(x - (thick - 1) / 2, y - (thick - 1) / 2, thick, thick, c);
      else this.dot(x, y, c);
    }
  }
  /** A sprite with its top left corner at x, y. `edge` clears the pixels around it, so that it stands out from the letters behind. */
  sprite(s, x, y, hues, { flip = false, edge: edge2 = false, scale = 1 } = {}) {
    x = Math.round(x);
    y = Math.round(y);
    const each3 = (f) => s.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = hues[row[i]];
        if (c !== void 0) for (let v = 0; v < scale; v++) for (let u = 0; u < scale; u++) f(x + (flip ? row.length - 1 - i : i) * scale + u, y + j * scale + v, c);
      }
    });
    if (edge2) each3((i, j) => {
      for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) this.dot(i + u, j + v, NONE);
    });
    each3((i, j, c) => this.dot(i, j, c));
  }
  /** One letter, moved and squashed. Without `put` it is where it belongs. */
  letter(l, c = this.ink, { dx = 0, dy = 0, sx = 1, sy = 1, foot: foot2 = 1 } = {}) {
    if (typeof l === "number") l = WORD[l];
    const w = l.w * Math.abs(sx), h = H * Math.abs(sy), x0 = l.x + dx + (l.w - w) / 2, y0 = dy + (H - h) * foot2;
    if (w < 0.5 || h < 0.5) return;
    for (let y = Math.round(y0); y < Math.round(y0 + h); y++) for (let x = Math.round(x0); x < Math.round(x0 + w); x++) {
      let u = Math.floor((x + 0.5 - Math.round(x0)) / Math.max(1, Math.round(x0 + w) - Math.round(x0)) * l.w), v = Math.floor((y + 0.5 - Math.round(y0)) / Math.max(1, Math.round(y0 + h) - Math.round(y0)) * H);
      if (sx < 0) u = l.w - 1 - u;
      if (sy < 0) v = H - 1 - v;
      if (on(l, u, v)) this.dot(x, y, c);
    }
  }
  /** The word where it belongs, or without some of its letters. */
  word(c = this.ink, not = []) {
    for (let i = 0; i < W * H; i++) if (AT[i] >= 0 && !not.includes(AT[i])) this.px[i] = typeof c === "number" ? c : c(i % W, i / W | 0);
  }
};

// ../../../../../home/claude/tools/src/app/pixels/kit.ts
var TAU = Math.PI * 2;
var mid = (i) => WORD[i].x + WORD[i].w / 2;
var frameOf = (t, n = 12) => Math.floor(t * n);
var GLYPHS = Object.fromEntries(`
A ###/#.#/###/#.#/#.#|B ##./#.#/##./#.#/##.|C ###/#../#../#../###|D ##./#.#/#.#/#.#/##.|E ###/#../##./#../###|F ###/#../##./#../#..|G ###/#../#.#/#.#/###|H #.#/#.#/###/#.#/#.#|I #/#/#/#/#|J ..#/..#/..#/#.#/###
K #.#/#.#/##./#.#/#.#|L #../#../#../#../###|M #...#/##.##/#.#.#/#...#/#...#|N #..#/##.#/#.##/#..#/#..#|O ###/#.#/#.#/#.#/###|P ###/#.#/###/#../#..|Q ###/#.#/#.#/###/..#|R ###/#.#/##./#.#/#.#|S ###/#../###/..#/###|T ###/.#./.#./.#./.#.
U #.#/#.#/#.#/#.#/###|V #.#/#.#/#.#/#.#/.#.|W #...#/#...#/#.#.#/##.##/#...#|X #.#/#.#/.#./#.#/#.#|Y #.#/#.#/.#./.#./.#.|Z ###/..#/.#./#../###
0 ###/#.#/#.#/#.#/###|1 ##./.#./.#./.#./###|2 ###/..#/###/#../###|3 ###/..#/.##/..#/###|4 #.#/#.#/###/..#/..#|5 ###/#../###/..#/###|6 ###/#../###/#.#/###|7 ###/..#/..#/.#./.#.|8 ###/#.#/###/#.#/###|9 ###/#.#/###/..#/###
. ././././#|, ././././#|: ./#/./#/.|- .../.../###/.../...|+ .../.#./###/.#./...|= .../###/.../###/...|% #.#/..#/.#./#../#.#|/ ..#/..#/.#./#../#..|# .#.#./#####/.#.#./#####/.#.#.|! #/#/#/./#|? ###/..#/.##/.../.#.|< ..#/.#./#../.#./..#|> #../.#./..#/.#./#..|" #.#/#.#/.../.../...|* #.#/.#./#.#/.../...|_ .../.../.../.../###|@ ####/#..#/#.##/#.../####|( .#/#./#./#./.#|) #./.#/.#/.#/#.|{ .##/.#./##./.#./.##|} ##./.#./.##/.#./##.|₹ ###/.##/###/.#./..#|$ .##/##./.#./.##/##.`.trim().split(/[|\n]/).map((s) => [s[0], s.slice(2).split("/")]));
var textWidth = (s, scale = 1) => ([...s].reduce((n, c) => n + (c === " " ? 3 : GLYPHS[c][0].length + 1), 0) - 1) * scale;
function text(g, s, x, y, c, scale = 1, edge2 = false) {
  x = Math.round(x);
  y = Math.round(y);
  for (const pass of edge2 ? [1, 0] : [0]) {
    let at = x;
    for (const ch of s) {
      if (ch === " ") {
        at += 3 * scale;
        continue;
      }
      const rows = GLYPHS[ch];
      rows.forEach((r, j) => [...r].forEach((p, i) => {
        if (p === "#") g.rect(at + i * scale - pass, y + j * scale - pass, scale + pass * 2, scale + pass * 2, pass ? NONE : c);
      }));
      at += (rows[0].length + 1) * scale;
    }
  }
}
function tag(g, s, cx, y, c, scale = 2, pop = 1) {
  if (pop <= 0.05) return;
  const w = textWidth(s, scale) + 4 * scale, h = 9 * scale, k = Math.min(1, pop), x = Math.round(cx - w / 2), top = Math.round(y + h * (1 - k) / 2);
  g.rect(x - 1, top - 1, w + 2, h * k + 2, NONE);
  g.rect(x, top, w, h * k, c);
  if (k === 1) text(g, s, x + 2 * scale, y + 2 * scale, bright(c) ? C.black : C.white, scale);
}
var bright = (c) => (c >> 16) * 0.3 + (c >> 8 & 255) * 0.59 + (c & 255) * 0.11 > 150;
var paper = (g) => g.dark ? 15921906 : 16777215;
function sheet(g, x, y, w, h, c = C.blue, lines = true, fold = true) {
  x = Math.round(x);
  y = Math.round(y);
  w = Math.round(w);
  h = Math.round(h);
  if (w < 3 || h < 3) return;
  g.rect(x - 1, y - 1, w + 2, h + 2, NONE);
  g.rect(x, y, w, h, paper(g));
  g.frame(x, y, w, h, g.dark ? 10132122 : 4868682);
  if (fold && w > 9) for (let k = 0; k < 4; k++) {
    g.rect(x + w - 4 + k, y, 4 - k, 1, NONE);
    for (let j = 0; j < 4 - k; j++) g.dot(x + w - 1 - j, y + k, NONE);
    g.dot(x + w - 4 + k, y + k, 9079434);
  }
  if (lines) for (let j = y + 5, k = 0; j < y + h - 3; j += 3, k++) g.rect(x + 3, j, Math.max(1, (w - 6) * [1, 0.8, 0.95, 0.6][k % 4]), 1, c);
}
function ring(g, cx, cy, [w, h, r], [iw, ih, ir], c) {
  const inside = (x, y, a, b, q) => {
    if (a <= 0 || b <= 0) return false;
    q = Math.min(q, a, b);
    const u = Math.abs(x) - (a - q), v = Math.abs(y) - (b - q);
    return u <= q && v <= q && (u <= 0 || v <= 0 || u * u + v * v <= q * q);
  };
  for (let y = Math.floor(cy - h); y <= cy + h; y++) for (let x = Math.floor(cx - w); x <= cx + w; x++) {
    const u = x + 0.5 - cx, v = y + 0.5 - cy;
    if (inside(u, v, w, h, r) && !inside(u, v, iw, ih, ir)) g.dot(x, y, c);
  }
}
var lerp = (a, b, p) => a + (b - a) * p;
function round(g, i, p, r, hole, c = g.ink, cy = 20) {
  ring(g, mid(i), lerp(20, cy, p), [lerp(12, r, p), lerp(20, r, p), lerp(0, r, p)], [lerp(4, hole, p), lerp(12, hole, p), lerp(0, hole, p)], c);
}
function turned(g, i, a, c = g.ink, { dx = 0, dy = 0, s = 1, sx = 1 } = {}) {
  const l = WORD[i], cx = mid(i) + dx, cy = 20 + dy, cos = Math.cos(a), sin2 = Math.sin(a), R2 = 24 * s;
  for (let y = Math.floor(cy - R2); y <= cy + R2; y++) for (let x = Math.floor(cx - R2); x <= cx + R2; x++) {
    const u = x + 0.5 - cx, v = y + 0.5 - cy, lx = (u * cos + v * sin2) / (s * sx) + l.w / 2, ly = (v * cos - u * sin2) / s + 20;
    if (has(l, lx, ly)) g.dot(x, y, c);
  }
}
var has = (l, x, y) => x >= 0 && y >= 0 && x < l.w && y < H && l.rows[Math.floor(y / 8)][Math.floor(x / 8)] === "#";
function small(g, x, y, w, h, c = g.ink) {
  for (let j = 0; j < Math.round(h); j++) for (let i = 0; i < Math.round(w); i++) {
    const u = (i + 0.5) / w * W, v = (j + 0.5) / h * H;
    if (WORD.some((l) => has(l, u - l.x, v))) g.dot(Math.round(x) + i, Math.round(y) + j, c);
  }
}
var POINTER = ["o......", "oo.....", "ooo....", "oooo...", "ooooo..", "oooooo.", "ooooooo", "oooo...", "oo.oo..", "o..oo..", "....oo."];
var pointer = (g, x, y, c = C.red) => g.sprite(POINTER, x, y, { o: c }, { edge: true });
var TICK = [".......o", "......oo", "o....oo.", "oo..oo..", ".oooo...", "..oo...."];
var CROSS = ["oo..oo", ".oooo.", "..oo..", "..oo..", ".oooo.", "oo..oo"];
var tick = (g, x, y, c = C.green, scale = 1) => g.sprite(TICK, x, y, { o: c }, { edge: true, scale });
var cross = (g, x, y, c = C.red, scale = 1) => g.sprite(CROSS, x, y, { o: c }, { edge: true, scale });
var coin = (g, x, y, turn2 = 0) => {
  const k = Math.abs(Math.cos(turn2)), w = Math.max(1, Math.round(4 * k));
  g.rect(x - w - 1, y - 5, w * 2 + 2, 10, NONE);
  for (let j = -4; j < 4; j++) {
    const r = Math.round(Math.sqrt(Math.max(0, 16 - (j + 0.5) ** 2)) * k);
    g.rect(x - r, y + j, Math.max(1, r * 2), 1, C.gold);
  }
  if (w > 1) g.rect(x - Math.max(1, w / 3), y - 2, Math.max(1, w / 1.6), 4, C.yellow);
};
var photo = (u, v, t = 0) => {
  if (Math.hypot((u - 0.72) * 2.4, v - 0.26) < 0.13) return C.gold;
  const far = 0.58 + Math.sin(u * 9 + 1) * 0.09, near2 = 0.78 + Math.sin(u * 7 + 4) * 0.07;
  return v > near2 ? v > near2 + 0.1 ? C.leaf : C.green : v > far ? v < far + 0.05 ? 14674677 : 6258616 : mix(4172277, 12576511, v * 1.5 + Math.sin(t) * 0.02);
};
var over = (t, a, b) => ease(clamp((t - a) / (b - a)));
var stay = (t, a, b, n = 0.35) => Math.min(over(t, a, a + n), 1 - over(t, b - n, b));

// ../../../../../home/claude/tools/src/app/pixels/tools-image.ts
var edgeOf = (x, y) => letterAt(x, y) >= 0 && (letterAt(x - 1, y) !== letterAt(x, y) || letterAt(x + 1, y) !== letterAt(x, y) || letterAt(x, y - 1) < 0 || letterAt(x, y + 1) < 0);
var clear = (g, x, y) => ((x >> 2) + (y >> 2)) % 2 ? g.dark ? 3947580 : 14474460 : NONE;
var picture = (x, y, t = 0) => photo(x / W, y / H, t);
var RUN = [
  ["...oo...", "...oo...", "..ooo...", ".o.ooo..", "o..oo.o.", "...oo...", "..o.oo..", ".o...o..", "o....o..", "......o."],
  ["...oo...", "...oo...", "..ooo...", "..oooo..", ".o.oo...", "...oo...", "...ooo..", "...o.o..", "..o.o...", "..o....."],
  ["...oo...", "...oo...", "..oooo..", ".o.oo.o.", "...oo...", "...oo...", "..oo.o..", "..o...o.", ".o....o.", "o......."],
  ["...oo...", "...oo...", "...oo...", "..oooo..", "...oo.o.", "...oo...", "...oo...", "..o.oo..", "..oo.o..", ".....o.."]
];
var IMAGE = [
  {
    id: "outlines",
    title: "Down to the outlines",
    tier: "common",
    tools: ["svg-editor"],
    about: ["vector"],
    seconds: 6,
    start: () => {
      const paths = WORD.map((_, i) => {
        const all2 = [];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) === i && edgeOf(x, y)) all2.push([x, y]);
        const path = [all2.shift()];
        while (all2.length) {
          const [a, b] = path.at(-1);
          let k = 0, d = 1e9;
          all2.forEach(([x, y], n) => {
            const q = (x - a) ** 2 + (y - b) ** 2;
            if (q < d) {
              d = q;
              k = n;
            }
          });
          path.push(all2.splice(k, 1)[0]);
        }
        return path;
      });
      return (g, t) => {
        const empty = over(t, 0.3, 0.9) * (1 - over(t, 4.6, 5.6)), p = span(t, 0.8, 3);
        g.word((x, y) => dither(x, y, empty) ? NONE : g.ink);
        paths.forEach((path, i) => {
          const n = path.length * p;
          for (let k = 0; k < n; k++) if (empty > 0) g.dot(path[k][0], path[k][1], dither(k, k >> 2, empty * 1.3) ? LAMPS[i % 4] : g.ink);
          if (p > 0 && p < 1) {
            const [x, y] = path[Math.floor(n)];
            g.rect(x - 2, y - 2, 5, 5, NONE);
            g.rect(x - 1, y - 1, 3, 3, g.ink);
          }
        });
        if (t > 3 && t < 4.6) {
          const f = Math.floor((t - 3) / 0.3);
          WORD.forEach((l, i) => {
            for (const y of [0, H - 1]) for (const x of [l.x, l.x + l.w - 1]) if (letterAt(x, y) === i) {
              g.rect(x - 2, y - 2, 5, 5, NONE);
              g.rect(x - 1, y - 1, 3, 3, f % 5 === i ? C.gold : g.ink);
            }
          });
        }
      };
    }
  },
  {
    id: "squeezed",
    title: "Fewer kilobytes",
    tier: "common",
    tools: ["compress-image"],
    about: ["image"],
    seconds: 5.8,
    start: () => (g, t) => {
      const on2 = stay(t, 0.1, 5.5, 0.6), q = over(t, 1.2, 3), n = [1, 2, 4, 8][Math.floor(q * 3.99)] || 1;
      g.word((x, y) => dither(x, y, on2) ? picture(Math.floor(x / n) * n + n / 2, Math.floor(y / n) * n + n / 2) : g.ink);
      const up = stay(t, 0.6, 5.1, 0.3), kb = Math.round(980 - 860 * out(q)), s = `${kb}KB`;
      tag(g, s, 58, 12, t > 3 ? C.green : C.black, 2, up);
      if (t > 3.1 && t < 4.8) tick(g, 84, 16, C.green, 1);
    }
  },
  {
    id: "handles",
    title: "Corner handles",
    tier: "common",
    tools: ["resize-image"],
    about: ["image"],
    seconds: 5.6,
    start: () => (g, t) => {
      const k = 1 - 0.52 * over(t, 0.8, 1.8) + 0.52 * over(t, 3.3, 4.6), on2 = stay(t, 0.2, 5.3, 0.3), w = W * k, h = H * k;
      small(g, 0, 0, w, h);
      if (on2 > 0.1) {
        for (let i = 0; i < w; i++) if ((i + frameOf(t, 10)) % 4 < 2) for (const y of [0, h - 1]) g.dot(i, y, C.blue);
        for (let j = 0; j < h; j++) if ((j + frameOf(t, 10)) % 4 < 2) for (const x of [0, w - 1]) g.dot(x, j, C.blue);
        for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) {
          g.rect(x - 3, y - 3, 7, 7, NONE);
          g.rect(x - 2, y - 2, 5, 5, C.blue);
          g.rect(x - 1, y - 1, 3, 3, C.white);
        }
      }
      if (k < 0.75) {
        const s = `${Math.round(1200 * k)}X${Math.round(414 * k)}`;
        text(g, s, w + 5, 6, g.ink);
        text(g, `${Math.round(k * 100)}%`, w + 5, 17, C.blue, 2);
      }
    }
  },
  {
    id: "mirror",
    title: "Mirror, mirror",
    tier: "common",
    tools: ["rotate-and-flip-image"],
    about: ["image"],
    seconds: 5.4,
    start: () => (g, t) => {
      const flip = (a) => Math.cos(over(t, a, a + 0.75) * Math.PI), x = flip(0.4) * flip(3.1), y = flip(1.7) * flip(4.2), thin = Math.min(Math.abs(x), Math.abs(y));
      const kx = Math.max(0.02, Math.abs(x)), ky = Math.max(0.03, Math.abs(y));
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        let u = (i + 0.5 - 58) / kx + 58, v = (j + 0.5 - 20) / ky + 20;
        if (x < 0) u = W - u;
        if (y < 0) v = H - v;
        const l = letterAt(Math.floor(u), Math.floor(v));
        if (l >= 0) g.dot(i, j, thin < 0.97 ? mix(g.ink, x < 0 !== y < 0 ? C.blue : C.red, (1 - thin) * 1.3) : g.ink);
      }
      if (thin < 0.97) for (let k = 0; k < (Math.abs(x) < Math.abs(y) ? H : W); k += 4) if (Math.abs(x) < Math.abs(y)) g.rect(58, k, 1, 2, C.gold);
      else g.rect(k, 20, 2, 1, C.gold);
    }
  },
  {
    id: "colour-drain",
    title: "The colour runs out",
    tier: "common",
    tools: ["black-and-white-image"],
    about: ["image"],
    seconds: 5.8,
    start: () => (g, t) => {
      const fill = over(t, 0.1, 1.1) * 1.05, level = over(t, 1.6, 3.6) * 46, back_2 = over(t, 4.6, 5.5);
      const wave = (x) => level + Math.sin(x * 0.16 + t * 5) * 2.5 * (level > 0 && level < 46 ? 1 : 0);
      const at = (x, y) => {
        const c = picture(x, y, t);
        if (y > wave(x)) return c;
        const v = (c >> 16) * 0.3 + (c >> 8 & 255) * 0.59 + (c & 255) * 0.11, n = dither(x, y, v / 255) ? 15329769 : 4868682;
        return mix(n, mix(0, 16777215, v / 255), 0.55);
      };
      g.word((x, y) => !dither(x, y, fill) ? g.ink : dither(x, y, back_2) ? g.ink : at(x, y));
      if (t > 1.7 && t < 4.4) for (let k = 0; k < 9; k++) {
        const f = (t * 0.9 + rnd(k)) % 1, x = 6 + rnd(k, 4) * 104;
        if (letterAt(Math.round(x), 38) >= 0) g.rect(x, 34 + f * 8, 2, 3, hue(k / 9));
      }
    }
  },
  {
    id: "copyright",
    title: "Copyright",
    tier: "common",
    tools: ["watermark-image"],
    about: ["image"],
    seconds: 5.6,
    start: () => (g, t) => {
      const gone = over(t, 4.6, 5.3);
      g.word();
      [12, 37, 62, 83, 104].forEach((x, i) => {
        const a = 0.4 + i * 0.5, p = t - a;
        if (p < 0) return;
        const land = clamp(p / 0.16), r = 8 + (1 - land) * 9, cy = i === 4 ? 24 : 20;
        if (gone < 1) {
          const c = LAMPS[i % 4];
          if (land === 1) g.disc(x, cy, 9, (u, v) => dither(u, v, gone) ? g.get(u, v) : NONE);
          for (let k = 0; k < 90; k++) {
            const d = k / 90 * TAU, u = Math.round(x + Math.cos(d) * r), v = Math.round(cy + Math.sin(d) * r);
            if (!dither(u, v, gone)) g.dot(u, v, c);
            if (Math.abs(d - Math.PI) < 2.2) {
              const e = Math.round(x + Math.cos(d) * r * 0.5), f = Math.round(cy + Math.sin(d) * r * 0.5);
              if (!dither(e, f, gone)) g.rect(e, f, 1, 1, c);
            }
          }
        }
      });
    }
  },
  {
    id: "tags-off",
    title: "Off with the tags",
    tier: "common",
    tools: ["strip-photo-metadata"],
    about: ["image"],
    seconds: 5.8,
    start: () => (g, t) => {
      g.word((x, y) => t > 4.2 && t < 5.4 && Math.abs(x + y - (t - 4.2) * 140) < 8 ? C.white : g.ink);
      ["GPS", "TIME", "F2.8", "ISO", "CAM"].forEach((s, i) => {
        const x = [15, 40, 65, 88, 101][i], y = [5, 23, 6, 29, 14][i], come = back(span(t, 0.2 + i * 0.16, 0.5 + i * 0.16)), go = Math.max(0, t - (1.8 + i * 0.45)), w = textWidth(s) + 6;
        if (come <= 0 || go > 1.1) return;
        const px = x - w / 2 + Math.sin(go * 7) * 5, py = y + go * go * 42 - (go > 0 ? Math.sin(Math.min(1, go * 3) * Math.PI) * 6 : 0), c = LAMPS[i % 4];
        if (come < 0.9) {
          g.rect(px + w / 2 - 2, py, 5, 9, c);
          return;
        }
        g.rect(px - 1, py - 1, w + 2, 11, NONE);
        g.rect(px, py, w, 9, c);
        g.dot(px + 1, py + 4, NONE);
        text(g, s, px + 4, py + 2, bright(c) ? C.black : C.white);
      });
    }
  },
  {
    id: "looping",
    title: "On a loop",
    tier: "common",
    tools: ["gif-maker"],
    about: ["image"],
    seconds: 5.6,
    start: () => (g, t) => {
      const n = Math.floor((t - 0.4) / 0.125), beat2 = t > 0.4 && t < 4.9 ? n % 8 : -1;
      WORD.forEach((_, i) => {
        if (beat2 < 0) {
          g.letter(i, g.ink);
          return;
        }
        const f = (beat2 + i) % 4, side = beat2 < 4 ? 1 : -1;
        turned(g, i, [0, 0.14, 0, -0.14][f] * side, f === 1 ? LAMPS[i % 4] : g.ink, { dy: [0, 2, 0, 2][f], s: [1, 0.9, 1, 0.9][f] });
      });
      const p = stay(t, 0.3, 5.1, 0.25);
      if (p > 0) {
        tag(g, "GIF", 58, 14, C.red, 1, p);
        const k = clamp((t - 0.4) % 1 / 1);
        g.rect(47, 23, 22, 3, NONE);
        g.rect(48, 24, 20 * k, 1, C.gold);
      }
    }
  },
  {
    id: "onion-skin",
    title: "Onion skin",
    tier: "common",
    tools: ["apng-maker"],
    about: ["image"],
    seconds: 5.6,
    start: () => (g, t) => {
      const go = span(t, 0.5, 4.6), at = (p) => {
        const q = clamp(p), hops = q * 4, f = hops % 1, x = q < 0.5 ? 62 + 42 * Math.sin(q * TAU) : 62 - 50 * Math.sin((q - 0.5) * TAU);
        const up = q >= 1 || q <= 0 ? 0 : Math.sin(f * Math.PI);
        return [x - 62, 0, up];
      };
      const fade = stay(t, 0.3, 5, 0.5);
      g.word(mix(g.ink, g.faint, fade), [2]);
      for (let k = 5; k >= 0; k--) {
        const p = Math.floor((go - k * 0.025) * 80) / 80, [dx, , up] = at(p);
        if (k && (go - k * 0.025 <= 0 || go >= 1)) continue;
        const c = k ? mix(k % 2 ? C.blue : C.green, g.faint, k / 7) : mix(g.ink, C.red, fade);
        g.letter(2, c, { dx: Math.round(dx), sy: 1 - up * 0.42, sx: 1 - up * 0.12, foot: 0 });
      }
    }
  },
  {
    id: "sprite-run",
    title: "Sprite sheet",
    tier: "common",
    tools: ["sprite-sheet-builder"],
    about: ["image"],
    seconds: 6,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 5.6, 0.4), play2 = t - 2.1;
      g.word((x, y) => dither(x, y, on2) ? g.faint : g.ink);
      if (on2 < 0.5) return;
      const f = play2 > 0 && t < 5 ? frameOf(play2, 10) % 4 : -1;
      [12, 37, 62, 104].forEach((x, i) => {
        if (t < 0.6 + i * 0.3 || t > 4.95 + i * 0.1) return;
        const lit = f === i;
        g.rect(x - 11, 5, 23, 32, NONE);
        g.frame(x - 11, 5, 23, 32, lit ? C.gold : g.soft);
        g.sprite(RUN[i], x - 7, 11, { o: lit ? C.red : C.blue }, { scale: 2 });
      });
      if (play2 > 0 && t < 5) {
        const x = -12 + play2 / 2.9 * 140;
        g.sprite(RUN[f < 0 ? 0 : f], x, 28 - 9, { o: g.ink }, { edge: true, scale: 2 });
      }
    }
  },
  {
    id: "film-strip",
    title: "Frame by frame",
    tier: "common",
    tools: ["extract-gif-frames"],
    about: ["image", "video"],
    seconds: 6,
    start: () => (g, t) => {
      const on2 = over(t, 0.2, 0.9) * (1 - over(t, 5, 5.8)), pull = over(t, 1.2, 2) * 30 + over(t, 2.4, 3.2) * 30 + over(t, 3.6, 4.4) * 30, y0 = 40 - 40 * on2;
      g.word((_x, y) => y >= y0 ? NONE : g.ink);
      g.rect(0, y0, W, 40, (x, y) => {
        const v = y - y0, u = ((x + pull) % 30 + 30) % 30, k = Math.floor((x + pull) / 30);
        if (v < 6 || v > 33) return v > 1 && v < 38 && (x + pull) % 6 < 3 && v !== 5 && v !== 34 ? g.dark ? 2434341 : C.white : C.black;
        if (u < 2) return C.black;
        const a = k * 0.7, d = Math.hypot(u - 16, v - 20 + Math.abs(Math.sin(a)) * 8 - 4);
        return d < 4.5 ? C.gold : v > 29 ? C.leaf : v > 27 - Math.sin(u * 0.3 + k) * 2 ? C.green : [C.sky, 16765608, 14991871, 12447944][(k % 4 + 4) % 4];
      });
      const lit = frameOf(t, 6) % 2;
      if (on2 === 1) g.frame(43 - 1, 5, 30, 30, lit ? C.red : C.white);
    }
  },
  {
    id: "colour-picker",
    title: "Five colours",
    tier: "common",
    tools: ["color-palette-from-image"],
    about: ["image"],
    seconds: 6,
    start: () => {
      const spots = [[13, 6], [37, 4], [84, 34], [62, 36], [104, 12]];
      return (g, t) => {
        const on2 = stay(t, 0.1, 2.9, 0.4), flat = (i) => over(t, 0.9 + i * 0.4, 1.15 + i * 0.4), gone = over(t, 4.9, 5.7);
        WORD.forEach((l, i) => {
          const c = picture(spots[i][0], spots[i][1]), up = flat(i) * H;
          g.letter(i, (x, y) => H - y <= up ? dither(x, y, gone) ? g.ink : c : dither(x, y, on2 * 1.4) ? picture(x, y) : g.ink);
          if (t > 1.4 + i * 0.4 && gone < 0.3) {
            const s = ["3F", "A9", "3F", "1F", "66"][i], cc = bright(c) ? C.black : C.white;
            void l;
            if (i !== 3 && t > 3.1) text(g, s, mid(i) - 3 - (i === 1 || i === 2 ? 0 : 0), i === 1 || i === 2 ? 34 : i === 4 ? 34 : 2, cc);
          }
        });
        const k = clamp(Math.floor((t - 0.5) / 0.4), 0, 4), p = over(t, 0.5 + k * 0.4, 0.8 + k * 0.4), a = spots[Math.max(0, k - 1)], b = spots[k];
        if (t > 0.4 && t < 3) {
          const x = a[0] + (b[0] - a[0]) * p, y = a[1] + (b[1] - a[1]) * p;
          g.sprite(["......bbb", ".....bbbb", "....bbbbb", "...wwbbb.", "..wwwbb..", ".wwwb....", ".ww......", "k........"], x, y - 8, { b: C.red, w: C.white, k: C.black }, { edge: true });
        }
      };
    }
  },
  {
    id: "browser-tab",
    title: "In a browser tab",
    tier: "common",
    tools: ["favicon-pack"],
    about: ["image"],
    seconds: 6,
    start: () => (g, t) => {
      const p = over(t, 0.3, 1.2) * (1 - over(t, 4.9, 5.7)), tabs = p > 0.2, k = 1 - p * 0.82;
      if (tabs) {
        const pg = g.dark ? 3815994 : 15132390, hi = g.dark ? 5658198 : C.white;
        g.rect(0, 2, W, 12, pg);
        g.rect(0, 13, W, 27, hi);
        g.rect(4, 3, 60, 11, hi);
        g.rect(3, 13, 1, 1, hi);
        for (const [i, c] of [C.red, C.yellow, C.green].entries()) g.rect(100 + i * 5, 6, 3, 3, c);
        g.rect(5, 18, 104, 9, pg);
        text(g, "JPXO", 25, 20, g.soft);
        ring(g, 11, 22.5, [2.5, 2.5, 1], [1, 1, 1], C.green);
        g.rect(5, 31, 70, 2, pg);
        g.rect(5, 35, 48, 2, pg);
        if (p < 0.7) g.rect(0, 0, W, H, (x2, y2) => dither(x2, y2, (p - 0.2) * 2) ? g.get(x2, y2) : NONE);
      }
      const x = 7 * p, y = 4.5 * p;
      if (k > 0.5) small(g, x, y, W * k, H * k);
      else {
        const n = Math.floor((t - 1.4) / 0.5), c = t > 1.4 && t < 4.6 ? LAMPS[n % 4] : g.ink, s = 7 + (t > 1.4 && t < 4.6 ? 2 * Math.abs(Math.sin((t - 1.4) / 0.5 * Math.PI)) : 0);
        if (tabs) {
          g.rect(7, 12 - s, s, s, c);
          const m = Math.max(1, Math.round(s / 5));
          g.rect(7 + m, 12 - s + m, s - m * 2, m, bright(c) ? C.black : C.white);
          g.rect(7 + (s - m) / 2, 12 - s + m, m, s - m * 2, bright(c) ? C.black : C.white);
          if (p === 1) small(g, 22, 5, 26, 7, g.dark ? C.white : C.black);
        }
      }
    }
  },
  {
    id: "passport-photo",
    title: "Look at the camera",
    tier: "common",
    tools: ["passport-photo-sheet"],
    about: ["image"],
    seconds: 6.4,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.1, 0.5), flash = t > 2.1 && t < 2.55 ? 1 - (t - 2.1) / 0.45 : 0, many = t > 2.3 && t < 5.2, blink = t > 1.2 && t < 1.32;
      const who = (x, y, s) => {
        g.rect(x - 7 * s, y - 9 * s, 14 * s, 18 * s, C.sky);
        ring(g, x, y - s, [4 * s, 5 * s, 0], [1.4 * s, 2 * s, 0], C.black);
        g.rect(x - 6 * s, y + 5 * s, 12 * s, 4 * s, C.deep);
        for (const d of [-1, 1]) g.rect(x + d * 2.7 * s - s * 0.4, y - 2.2 * s, Math.max(1, s * 0.8), Math.max(1, s * 0.8), C.white);
      };
      if (many && t < 5.2) {
        const gone = over(t, 4.7, 5.2);
        g.rect(0, 0, W, H, (x, y) => dither(x, y, 1 - gone) ? paper(g) : letterAt(x, y) >= 0 ? g.ink : NONE);
        for (let k = 0; k < 12; k++) if (t > 2.5 + k * 0.07 && t < 4.1 + k * 0.05) who(12 + k % 6 * 18.4, 10 + Math.floor(k / 6) * 20, 1);
      } else {
        g.word(g.ink, on2 > 0.4 && t < 2.6 ? [2] : []);
        if (on2 > 0.4 && t < 2.6) {
          g.rect(49, 0, 26, 40, C.sky);
          g.letter(2, C.black, { sy: 0.8, sx: 0.85, foot: 1, dy: -2 });
          g.rect(51, 35, 22, 5, C.deep);
          for (const x of [55, 66]) g.rect(x, blink ? 18 : 16, 3, blink ? 1 : 4, C.white);
          g.rect(58, 27 + (t > 1.5 ? 1 : 0), 8, 1, C.white);
          if (t > 1.5) {
            g.dot(57, 27, C.white);
            g.dot(66, 27, C.white);
          }
          for (const [x, y, a, b] of [[47, 0, 1, 1], [76, 0, -1, 1], [47, 39, 1, -1], [76, 39, -1, -1]]) {
            g.rect(Math.min(x, x + a * 6), y, 7, 1, C.red);
            g.rect(x, Math.min(y, y + b * 6), 1, 7, C.red);
          }
        }
      }
      if (flash > 0) g.rect(0, 0, W, H, (x, y) => dither(x, y, flash * 1.2) ? g.dark ? C.white : C.gold : g.get(x, y));
    }
  },
  // Audio.
  {
    id: "snip",
    title: "Snipped to length",
    tier: "common",
    tools: ["trim-audio"],
    about: ["audio"],
    seconds: 6,
    start: () => {
      const loud2 = (x) => 3 + Math.abs(Math.sin(x * 0.21) * 8 + Math.sin(x * 0.57 + 1) * 6 + Math.sin(x * 0.09) * 5);
      return (g, t) => {
        const wave = over(t, 0.2, 1) * (1 - over(t, 4.8, 5.7)), a = 26 * over(t, 1.3, 2.1), b = W - 30 * over(t, 1.8, 2.6), cut = over(t, 2.9, 3.4), play2 = t > 3.4 ? a + (t - 3.4) * 52 : -9;
        for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
          const l = letterAt(x, y) >= 0, inside = x >= a && x < b, h = loud2(x) * (inside ? Math.min(1, (x - a) / 12 + 0.15, (b - x) / 12 + 0.15) : 1), w = x % 3 < 2 && Math.abs(y - 19.5) < h;
          if (dither(x, y, 1 - wave)) {
            if (l) g.dot(x, y, g.ink);
          } else if (w && (inside || !dither(x, y, cut))) g.dot(x, y, !inside ? g.faint : x < play2 ? C.red : C.green);
        }
        if (wave > 0.9 && t > 1.1 && t < 4.7) for (const [x, s] of [[a, 1], [b - 1, -1]]) {
          g.rect(x - 1, 0, 3, H, NONE);
          g.rect(x, 0, 1, H, C.gold);
          g.rect(s > 0 ? x : x - 4, 0, 5, 6, C.gold);
          g.rect(s > 0 ? x : x - 4, 34, 5, 6, C.gold);
        }
      };
    }
  },
  {
    id: "crossfade",
    title: "Crossfade",
    tier: "common",
    tools: ["merge-audio"],
    about: ["audio"],
    seconds: 5.8,
    start: () => (g, t) => {
      const wave = over(t, 0.2, 1) * (1 - over(t, 4.7, 5.5)), gap = 40 * (1 - over(t, 1.1, 2.3)), x0 = 40, x1 = 76;
      for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
        if (dither(x, y, 1 - wave)) {
          if (letterAt(x, y) >= 0) g.dot(x, y, g.ink);
          continue;
        }
        const A = x + gap, B2 = x - gap, fa = 1 - clamp((A - x0) / (x1 - x0)), fb = clamp((B2 - x0) / (x1 - x0)), a = fa * (6 + Math.abs(Math.sin(A * 0.5 - t * 7)) * 12), b = fb * (6 + Math.abs(Math.sin(B2 * 0.33 + t * 6)) * 12), d = Math.abs(y - 19.5);
        if (x % 3 === 2) continue;
        if (d < a && d < b) g.dot(x, y, C.violet);
        else if (d < a) g.dot(x, y, C.blue);
        else if (d < b) g.dot(x, y, C.red);
      }
      if (wave === 1 && t > 2.3) for (let x = x0; x < x1; x++) {
        const p = (x - x0) / (x1 - x0);
        for (const y of [2 + p * 35, 37 - p * 35]) {
          g.rect(x, y - 1, 1, 3, NONE);
          g.dot(x, y, C.gold);
        }
      }
    }
  },
  {
    id: "voices",
    title: "Funny voices",
    tier: "common",
    tools: ["voice-changer"],
    about: ["audio"],
    seconds: 6.2,
    start: () => (g, t) => {
      const n = t < 0.4 || t > 5.2 ? -1 : Math.floor((t - 0.4) / 1.6), p = n < 0 ? 0 : Math.min(1, (t - 0.4) % 1.6 / 0.25, (1.6 - (t - 0.4) % 1.6) / 0.25), beat2 = Math.abs(Math.sin(t * 16));
      WORD.forEach((_, i) => {
        const wob = Math.sin(t * (n === 1 ? 7 : 22) + i * 1.3);
        if (n === 0) g.letter(i, mix(g.ink, C.pink, p), { sy: 1 - p * (0.55 + 0.1 * wob), sx: 1 - p * 0.4 });
        else if (n === 1) g.letter(i, mix(g.ink, C.deep, p * 0.9), { sx: 1 + p * 0.04, sy: 1 - p * 0.12 * (1 + wob), dy: 0 });
        else if (n === 2) g.letter(i, (x, y) => p > 0.5 && (y + frameOf(t, 14)) % 4 === 0 ? C.green : mix(g.ink, C.green, p * 0.35), { dx: Math.round(p * 2 * Math.sign(wob)) * (i % 2 ? 1 : -1) });
        else g.letter(i, g.ink);
      });
      if (n === 0 && p === 1) for (let k = 0; k < 5; k++) text(g, "!", mid(k) - 1, 8 + beat2 * 3 - k % 2 * 3, k % 2 ? C.gold : C.pink);
      if (n === 1) for (let k = 0; k < 3; k++) {
        const r = (t * 1.2 + k / 3) % 1;
        g.rect(0, 38 - r * 38, W, 1, (x, y) => dither(x, y, 0.5) ? C.gold : g.get(x, y));
      }
      if (n === 2 && p === 1) for (const i of [1, 2]) {
        g.rect(mid(i) - 3, 14, 7, 3, C.red);
        g.rect(mid(i) - 3, 23, 7, 5, (_x, y) => (y + frameOf(t, 14)) % 2 ? C.gold : NONE);
      }
    }
  },
  {
    id: "staircase",
    title: "From wave to steps",
    tier: "common",
    tools: ["convert-audio"],
    about: ["audio"],
    seconds: 5.8,
    start: () => (g, t) => {
      const on2 = over(t, 0.2, 0.9) * (1 - over(t, 4.8, 5.6)), turn2 = over(t, 1.5, 3) * 132 - 6;
      g.word((x, y) => dither(x, y, on2) ? g.faint : g.ink);
      if (on2 < 0.3) return;
      let last = 20;
      for (let x = 0; x < W; x++) {
        const step = x < turn2, u = step ? Math.floor(x / 5) * 5 + 2 : x;
        let y = 20 - Math.sin(u * 0.11 + t * 2.4) * 12 - Math.sin(u * 0.27 + t) * 4;
        if (step) y = Math.round(y / 4) * 4;
        if (!x) last = y;
        g.rect(x, Math.min(y, last) - 2, 1, Math.abs(y - last) + 5, NONE);
        g.rect(x, Math.min(y, last) - 1, 1, Math.abs(y - last) + 3, step ? C.green : C.red);
        last = y;
      }
      const names = ["MP3", "WAV", "OGG", "FLAC"];
      if (on2 === 1) tag(g, names[Math.floor(t * 2.2) % 4], 100, 3, C.black, 1);
      if (turn2 > 0 && turn2 < W) {
        g.rect(turn2 - 1, 0, 3, H, NONE);
        g.rect(turn2, 0, 1, H, C.gold);
      }
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/edit-image.ts
var inWord = (x, y) => letterAt(Math.round(x), Math.round(y)) >= 0;
var BRUSH = [".....rr", "....rrr", "...rrr.", "..grr..", ".kgg...", "kkkg...", "kkk....", "kk....."];
var brush = (g, x, y, c) => g.sprite(BRUSH, x, y - 7, { r: 13210972, g: C.grey, k: c }, { edge: true, scale: 1 });
var grey = (c) => ((c >> 16) * 0.3 + (c >> 8 & 255) * 0.59 + (c & 255) * 0.11) / 255;
var each = (f) => Math.round(clamp(f(16)) * 255) << 16 | Math.round(clamp(f(8)) * 255) << 8 | Math.round(clamp(f(0)) * 255);
var part = (c) => (s) => (c >> s & 255) / 255;
var edgeOf2 = (x, y) => inWord(x, y) && (!inWord(x - 1, y) || !inWord(x + 1, y) || !inWord(x, y - 1) || !inWord(x, y + 1));
var STUDIO = [
  {
    id: "paintbrush",
    title: "Wet paint",
    tier: "common",
    tools: ["image-studio", "studio"],
    about: ["image"],
    seconds: 7.2,
    best: 0.42,
    start: (seed) => {
      const tint = rnd(seed), row = (y) => Math.min(3, Math.floor(y / 10)), at = (t, r) => {
        const p = ease(clamp((t - 0.4 - r * 0.75) / 0.7));
        return r % 2 ? W + 8 - p * (W + 18) : -8 + p * (W + 18);
      }, done = (t, x, r) => r % 2 ? x > at(t, r) : x < at(t, r);
      return (g, t) => {
        const wash2 = span(t, 5, 6.7);
        g.word((x, y) => {
          const r = row(y);
          let q = r, run2 = false;
          if (!done(t, x, r)) {
            if (r && rnd(x, 9) > 0.72 && y % 10 < (t - 0.8 - r * 0.75) * 7 * rnd(x, 4) && done(t, x, r - 1)) {
              q = r - 1;
              run2 = true;
            } else return g.ink;
          }
          if (wash2 * 1.25 > 1 - y / H * 0.3 + rnd(x >> 1, y >> 1) * 0.25 - 0.2 * (1 - x / W)) return g.ink;
          const c = hue(tint + q * 0.13 + x / 700, 0.85, 0.56), streak = rnd(y, r * 7 + 3);
          return run2 ? mix(c, C.black, 0.12) : mix(c, streak > 0.6 ? C.white : C.black, streak > 0.6 ? 0.22 : streak < 0.25 ? 0.16 : 0);
        });
        for (let r = 0; r < 4; r++) {
          const x = at(t, r);
          if (x > -7 && x < W + 7 && t > 0.4 + r * 0.75 && t < 1.15 + r * 0.75) {
            const c = hue(tint + r * 0.13, 0.85, 0.56);
            g.rect(x - 2, r * 10 - 1, 5, 11, NONE);
            for (let y = 0; y < 9; y++) g.rect(x - 1 + (rnd(y, frameOf(t)) > 0.5 ? 1 : 0), r * 10 + y, 3, 1, mix(c, C.black, y % 2 * 0.2));
            brush(g, x + 1, r * 10 + 7, c);
          }
        }
      };
    }
  },
  {
    id: "brush-tips",
    title: "Two hundred brushes",
    tier: "common",
    tools: ["image-studio", "studio"],
    about: ["image"],
    seconds: 7.6,
    best: 0.62,
    start: () => {
      const HEART2 = [".#.#.", "#####", "#####", ".###.", "..#.."], ink = (i, x, y, t, g) => {
        const l = WORD[i];
        if (i === 0) return edgeOf2(x, y) ? 16770043 : mix(16722902, 7999375, 0.5 + 0.4 * Math.sin(t * 7 + y * 0.2));
        if (i === 1) {
          const f = y / H + (rnd(x >> 1, y + frameOf(t, 14) * 2 >> 1) - 0.5) * 0.4;
          return f > 0.78 ? 16774048 : f > 0.55 ? C.gold : f > 0.3 ? 16742938 : f > 0.12 ? C.red : 8000544;
        }
        if (i === 2) return rnd(x + frameOf(t, 7), y) > 0.93 ? C.white : mix(12155162, 16767078, (Math.sin((x + y) * 0.28 - t * 4) + 1) / 2);
        if (i === 3) {
          const v2 = rnd(x >> 2, y >> 2) * 0.25 + Math.sin(x * 0.3) * 0.1 + y / H * 0.7;
          return mix(mix(9427199, 3108830, v2), g.dark ? 2434341 : 16777215, edgeOf2(x, y) ? 0 : 0.22 * (1 - y / H));
        }
        const u = (x - l.x) % 6, v = (y + Math.floor((x - l.x) / 6) % 2 * 3) % 6;
        return HEART2[v]?.[u] === "#" ? C.red : 16766692;
      };
      return (g, t) => {
        const wipe = over(t, 6.1, 7.2);
        WORD.forEach((l, i) => {
          const p = span(t, 0.4 + i * 0.82, 1.3 + i * 0.82), tip = p * (H + 10) - 5;
          g.letter(i, (x, y) => {
            const reached = y + Math.sin(x * 0.8) * 3 < tip;
            return reached && !dither(x, y, wipe) ? ink(i, x, y, t, g) : g.ink;
          });
          if (p > 0 && p < 1) brush(g, mid(i) + Math.sin(p * 26) * l.w * 0.36, tip, [16722902, 16742938, C.gold, C.blue, C.red][i]);
          if (i === 0 && p === 1 && wipe === 0) for (let k = 0; k < 3; k++) {
            const x = rnd(k, frameOf(t, 5)) * 24, y = rnd(frameOf(t, 5), k) * H;
            if (letterAt(Math.round(x), Math.round(y)) < 0) g.dot(x, y, 16722902);
          }
          if (i === 1 && p === 1 && wipe === 0) for (let k = 0; k < 5; k++) {
            const f = (t * 0.9 + rnd(k)) % 1;
            g.dot(l.x + 8 + rnd(k, 5) * 8 + Math.sin(t * 5 + k) * 1.5, 31 - f * 24, f < 0.5 ? C.gold : C.red);
          }
        });
      };
    }
  },
  {
    id: "smudge",
    title: "Smudge",
    tier: "common",
    tools: ["image-studio", "studio"],
    about: ["image"],
    seconds: 7.2,
    best: 0.6,
    start: () => {
      const cols = [C.red, 16749099, C.gold, C.green, C.blue, C.violet, C.pink], pulls = [[1.1, 6, 1], [1.9, 17, -1], [2.7, 28, 1], [3.5, 36, -1]];
      return (g, t) => {
        const on2 = stay(t, 0.2, 7, 0.7), heal = over(t, 4.9, 6), shift = (x, y) => {
          let s = 0;
          for (const [a, r, d] of pulls) {
            const p = ease(clamp((t - a) / 0.7)) * W, X = d > 0 ? x : W - x, near2 = Math.exp(-(((y - r) / 4.6) ** 2));
            if (X < p) s += d * near2 * Math.min(22, p - X, 22) * (0.8 + 0.2 * Math.sin(X * 0.35));
          }
          return s * (1 - heal);
        };
        g.word((x, y) => {
          if (!dither(x, y, on2)) return g.ink;
          const u = (x - shift(x, y) + W * 2) / 8.3 % cols.length, k = Math.floor(u), f = u - k;
          return f > 0.8 ? mix(cols[k], cols[(k + 1) % cols.length], (f - 0.8) * 5) : cols[k];
        });
        for (const [a, r, d] of pulls) if (t > a && t < a + 0.75) {
          const p = ease(clamp((t - a) / 0.7)) * W, x = d > 0 ? p : W - p;
          g.sprite(["..kk....", ".kffk...", ".kffk...", ".kffkkk.", ".kffkffk", "kkffffff", "kfffffff", ".kffffff"], x - 3, r - 1, { k: C.black, f: 15774858 }, { edge: true, flip: d < 0 });
        }
      };
    }
  },
  {
    id: "clone-stamp",
    title: "Clone stamp",
    tier: "common",
    tools: ["image-studio", "studio"],
    about: ["image"],
    seconds: 7,
    best: 0.52,
    start: () => {
      const way = (p) => [62.5 + Math.sin(p * Math.PI * 7) * 9.5, 1 + p * 38];
      return (g, t) => {
        const show4 = stay(t, 0.2, 6.6, 0.5), end = over(t, 5.9, 6.6), p = span(t, 2, 4.6), look = (x, y) => {
          const u = x - 37, v = y - 20;
          return Math.abs(Math.hypot(u, v * 0.62) - 9) < 1.6 ? hue(Math.atan2(v, u) / TAU + t * 0.15, 0.9, 0.58) : (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? C.gold : 16742938;
        };
        for (const i of [0, 3, 4]) g.letter(i);
        g.letter(1, (x, y) => dither(x, y, show4) ? look(x, y) : g.ink);
        const painted = (x, y) => {
          for (let k = 0; k <= p * 60; k++) {
            const [a, b] = way(k / 60);
            if (Math.hypot(x - a, y - b) < 4.6) return true;
          }
          return false;
        };
        g.letter(2, (x, y) => end > 0 ? dither(x, y, 1 - end) ? look(x - 25, y) : g.ink : p > 0 && painted(x, y) ? look(x - 25, y) : mix(g.ink, g.faint, over(t, 0.6, 1.2)));
        if (t > 0.8 && t < 5) {
          const [x, y] = p > 0 ? way(p) : [62 - 25 * (1 - over(t, 1.6, 2)), 20 - 19 * over(t, 1.6, 2)], sx = p > 0 ? x - 25 : 37, sy = p > 0 ? y : 20, c = g.dark ? C.white : C.black;
          const aim = (a, b) => {
            g.rect(a - 5, b - 1, 11, 3, NONE);
            g.rect(a - 1, b - 5, 3, 11, NONE);
            g.rect(a - 4, b, 9, 1, c);
            g.rect(a, b - 4, 1, 9, c);
          };
          aim(sx, sy);
          if (t > 1.5) {
            ring(g, x + 0.5, y + 0.5, [6, 6, 6], [5, 5, 5], NONE);
            ring(g, x + 0.5, y + 0.5, [5, 5, 5], [4, 4, 4], C.red);
          }
        }
      };
    }
  },
  {
    id: "blend-modes",
    title: "Multiply, screen, difference",
    tier: "common",
    tools: ["image-studio", "studio", "vector-studio"],
    about: ["image", "vector"],
    seconds: 7.4,
    best: 0.5,
    start: () => {
      const modes = [["MULTIPLY", (a, b) => a * b], ["SCREEN", (a, b) => 1 - (1 - a) * (1 - b)], ["DIFFERENCE", (a, b) => Math.abs(a - b)]], spots = [[47083, 16723346, 16770560], [16724016, 3211082, 3494143], [16766011, 3073737, 16736162]];
      return (g, t) => {
        const k = clamp(Math.floor((t - 0.5) / 2.05), 0, 2), f = clamp((t - 0.5 - k * 2.05) / 2.05), size = Math.min(1, stay(t, 0.3, 6.9, 0.6) * 1.02) * 18 * ease(Math.min(1, Math.sin(f * Math.PI) * 2.6)), pos = [0, 1, 2].map((i) => [58 + Math.cos(t * 0.9 + i * TAU / 3) * 24, 20 + Math.sin(t * 1.3 + i * TAU / 3) * 9]);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const l = letterAt(x, y) >= 0;
          let c = 0, n = 0;
          pos.forEach(([a, b], i) => {
            if (Math.hypot(x - a, y - b) < size) {
              const s = part(spots[k][i]);
              c = n ? each((q) => modes[k][1](part(c)(q), s(q))) : spots[k][i];
              n++;
            }
          });
          if (n === 0) {
            if (l) g.dot(x, y, g.ink);
            continue;
          }
          g.dot(x, y, l ? c : mix(c, g.dark ? 2434341 : 16777215, 0.68));
        }
        if (t > 0.8 && t < 6.6 && f > 0.12 && f < 0.92) tag(g, modes[k][0], 58, 30, C.black, 1);
      };
    }
  },
  {
    id: "mirror-guides",
    title: "Eight at once",
    tier: "common",
    tools: ["image-studio", "studio", "vector-studio"],
    about: ["image", "vector"],
    seconds: 7.4,
    best: 0.62,
    start: (seed) => {
      const a = 2 + Math.floor(rnd(seed) * 3), pt = (q) => {
        const r = 5 + 34 * Math.abs(Math.sin(q * a * Math.PI * 0.5 + 0.3)) * (0.45 + 0.55 * q), th = q * 2.6 + Math.sin(q * 14) * 0.28;
        return [r, th];
      };
      return (g, t) => {
        const on2 = stay(t, 0.2, 7.1, 0.5), p = span(t, 0.9, 5), gone = over(t, 5.7, 6.7);
        g.word(mix(g.ink, g.faint, on2));
        if (on2 > 0.6) for (let k = 0; k < 8; k++) {
          const th = k * TAU / 8;
          for (let r = 3; r < 62; r += 3) g.dot(58 + Math.cos(th) * r, 20 + Math.sin(th) * r, g.soft);
        }
        const n = 420;
        for (let i = 0; i < n * p; i++) {
          const q = i / n;
          if (q < gone) continue;
          const [r, th] = pt(q);
          for (let k = 0; k < 4; k++) for (const m of [-1, 1]) {
            const A = k * TAU / 4 + m * th, x = 58 + Math.cos(A) * r * 1.35, y = 20 + Math.sin(A) * r * 0.62;
            g.rect(x, y, 2, 2, hue(q * 0.8 + 0.5, 0.9, 0.56));
          }
        }
        if (p > 0 && p < 1) {
          const [r, th] = pt(p);
          brush(g, 58 + Math.cos(th) * r * 1.35, 20 + Math.sin(th) * r * 0.62, C.red);
        }
      };
    }
  },
  {
    id: "adjustments",
    title: "Adjustment layers",
    tier: "common",
    tools: ["image-studio", "studio"],
    about: ["image"],
    seconds: 7.4,
    best: 0.3,
    start: () => {
      const sets = [["POSTERISE", (c) => each((s) => Math.round(part(c)(s) * 2) / 2)], ["THRESHOLD", (c) => grey(c) > 0.56 ? 16119285 : 1052688], ["GRADIENT MAP", (c) => {
        const v = clamp((grey(c) - 0.25) * 1.7);
        return v < 0.5 ? mix(2820702, 16723592, v * 2) : mix(16723592, 16770669, v * 2 - 1);
      }], ["INVERT", (c) => 16777215 - c]];
      return (g, t) => {
        const on2 = stay(t, 0.1, 7.2, 0.6), k = clamp(Math.floor((t - 0.9) / 1.4), 0, 3), f = (t - 0.9 - k * 1.4) / 1.4, inn = t < 0.9 ? 0 : ease(clamp(f / 0.4)), off = k === 3 ? ease(clamp((f - 0.9) / 0.3)) : 0;
        g.word((x, y) => {
          if (!dither(x, y, on2)) return g.ink;
          const c = picture(x, y, t), v = H - y;
          return v < inn * (H + 2) && !(v < off * (H + 2)) ? sets[k][1](c) : k && v >= inn * (H + 2) ? sets[k - 1][1](c) : c;
        });
        if (inn > 0 && inn < 1) {
          const y = H - inn * (H + 2);
          g.rect(0, y - 1, W, 3, NONE);
          g.rect(0, y, W, 1, C.blue);
        }
        if (t > 1.2 && t < 6.3) tag(g, sets[k][0], 58, 1, C.black, 1);
      };
    }
  },
  {
    id: "layer-styles",
    title: "Outline, shadow, glow",
    tier: "common",
    tools: ["image-studio", "studio", "vector-studio"],
    about: ["image", "vector"],
    seconds: 7.4,
    best: 0.7,
    start: () => {
      const s = 0.82, near2 = (x, y, r, f) => {
        for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1 && f(x + i, y + j)) return true;
        return false;
      };
      return (g, t) => {
        const z = 1 - (1 - s) * stay(t, 0.2, 7.2, 0.6), f = (x, y) => inWord(Math.floor((x + 0.5 - 58) / z + 58), Math.floor((y + 0.5 - 19) / z + 20 - (z < 1 ? 0 : 1) * 0 - (1 - z) * 5)), at = z === 1 ? inWord : f, out6 = 1 - over(t, 6, 6.7), stroke = over(t, 0.9, 1.2) * out6, shade = over(t, 1.9, 2.4) * out6, grad = over(t, 2.9, 3.6) * out6, bevel = over(t, 3.9, 4.3) * out6, glow = over(t, 4.8, 5.2) * out6;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          if (at(x, y)) {
            const base = mix(g.ink, mix(16770140, 16731438, clamp(y / 34)), dither(x, y, grad) ? 1 : 0), top = !at(x, y - 1) || !at(x - 1, y), low2 = !at(x, y + 1) || !at(x + 1, y);
            g.dot(x, y, bevel > 0 && top ? mix(base, C.white, 0.75 * bevel) : bevel > 0 && low2 ? mix(base, 5902080, 0.6 * bevel) : base);
            continue;
          }
          if (stroke > 0.5 && near2(x, y, 1, at)) {
            g.dot(x, y, 2757734);
            continue;
          }
          if (shade > 0.2) {
            const d = Math.round(3 * shade);
            let hit3 = false;
            for (let k = 1; k <= d + 1; k++) if (near2(x - k, y - k, stroke > 0.5 ? 1 : 0, at)) hit3 = true;
            if (hit3) {
              g.dot(x, y, 7023577);
              continue;
            }
          }
          if (glow > 0.2 && near2(x, y, 4, at) && dither(x, y, glow * (0.45 + 0.2 * Math.sin(t * 9)))) g.dot(x, y, 4186367);
        }
        if (bevel > 0.9) {
          const q = t * 0.9 % 1.6 * 130 - 10;
          for (let y = 0; y < H; y++) for (let k = 0; k < 4; k++) {
            const x = Math.round(q + k - y * 0.5);
            if (at(x, y)) g.dot(x, y, C.white);
          }
        }
      };
    }
  },
  {
    id: "isometric",
    title: "On the isometric grid",
    tier: "common",
    tools: ["vector-studio", "studio", "image-studio"],
    about: ["vector", "image"],
    seconds: 7.2,
    best: 0.5,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 7, 0.6), z = 1 - 0.22 * on2;
      if (on2 > 0.5) for (let k = -10; k < 34; k++) for (let x = 0; x < W; x += 2) {
        const y = k * 6 + x * 0.5, w = k * 6 + 58 - x * 0.5;
        g.dot(x, y, g.faint);
        g.dot(x, w, g.faint);
      }
      const tall = (i) => Math.round((back(clamp((t - 0.8 - i * 0.3) / 0.5)) * (t > 0.8 + i * 0.3 ? 1 : 0) + 0.12 * Math.sin(t * 4 - i) * (t > 2.6 && t < 5.4 ? 1 : 0)) * 8 * (1 - over(t, 5.3 + i * 0.12, 5.8 + i * 0.12)));
      const at = (x, y) => letterAt(Math.floor((x + 0.5 - 54 * on2 - 58 * (1 - on2)) / z + 58), Math.floor((y + 0.5 - 24 * on2 - 20 * (1 - on2)) / z + 20));
      for (let y = 0; y < H + 10; y++) for (let x = 0; x < W; x++) {
        const i = at(x, y);
        if (i < 0) continue;
        const h = tall(i), c = LAMPS[i % 4], right = at(x + 1, y) !== i, low2 = at(x, y + 1) !== i;
        if (on2 > 0.5) {
          for (const [u, v] of [[-1, 0], [0, 1], [1, 0]]) if (at(x + u, y + v) !== i) g.dot(x + u, y + v, NONE);
        }
        for (let k = 0; k < h; k++) if (right || low2) g.dot(x + k, y - Math.round(k * 0.5), right ? mix(c, C.black, 0.45) : mix(c, C.black, 0.18));
      }
      for (let y = 0; y < H + 10; y++) for (let x = 0; x < W; x++) {
        const i = at(x, y);
        if (i < 0) continue;
        const h = tall(i);
        g.dot(x + h, y - Math.round(h * 0.5), h > 0 && (at(x - 1, y) !== i || at(x, y - 1) !== i) ? mix(LAMPS[i % 4], C.white, 0.55) : g.ink);
      }
    }
  },
  {
    id: "combine-shapes",
    title: "Unite, subtract, intersect",
    tier: "common",
    tools: ["vector-studio", "studio", "svg-editor"],
    about: ["vector"],
    seconds: 7.6,
    best: 0.5,
    start: () => {
      const ways = [["UNITE", C.blue, (a, b) => a || b], ["SUBTRACT", C.red, (a, b) => a && !b], ["INTERSECT", C.gold, (a, b) => a && b], ["EXCLUDE", C.violet, (a, b) => a !== b]];
      return (g, t) => {
        const p = over(t, 0.3, 1) * (1 - over(t, 6.5, 7.3)), s = t - 1.1, k = clamp(Math.floor(s / 1.35), 0, 3), f = s < 0 ? 0 : clamp(s / 1.35 - k), meet = s < 0 || s > 5.4 ? 0 : Math.min(1, Math.sin(f * Math.PI) * 1.5), cut = s < 0 || s > 5.4 ? 0 : span(meet, 0.7, 1);
        for (const i of [0, 3, 4]) g.letter(i, mix(g.ink, g.faint, p));
        const w = 12 + 5 * p, r = 12 * 0 + 17 * p, h = 20 - 3 * p, hole = 1 - p, inside = (x, y, cx) => {
          const u = Math.abs(x + 0.5 - cx), v = Math.abs(y + 0.5 - 20), q = Math.min(r, w, h), a = u - (w - q), b = v - (h - q);
          if (!(a <= q && b <= q && (a <= 0 || b <= 0 || a * a + b * b <= q * q))) return false;
          return !(u < 4 * hole && v < 12 * hole);
        }, gap = 12.5 + 8 * p - meet * 11;
        const [name2, c, fn] = ways[k];
        for (let y = 0; y < H; y++) for (let x = 8; x < 100; x++) {
          const a = inside(x, y, 49.5 - gap), b = inside(x, y, 49.5 + gap);
          if (!a && !b) continue;
          if (p > 0 && p < 1 || meet > 0 || p === 1) g.dot(x, y, NONE);
          const hit3 = fn(a, b);
          if (p < 1) {
            g.dot(x, y, g.ink);
            continue;
          }
          const base = mix(g.ink, c, a && b ? 0.85 : meet * 0.5);
          if (hit3) g.dot(x, y, mix(base, c, cut));
          else if ((x + y) % 3 === 0) g.dot(x, y, mix(base, g.soft, cut));
          else if (!dither(x, y, cut)) g.dot(x, y, base);
        }
        if (cut > 0.6) tag(g, name2, 49.5, 30, C.black, 1);
      };
    }
  },
  {
    id: "smart-guides",
    title: "Lined up",
    tier: "common",
    tools: ["studio", "vector-studio", "image-studio", "pdf-studio"],
    about: ["vector", "image"],
    seconds: 7,
    best: 0.52,
    start: (seed) => {
      const off = WORD.map((_, i) => [(rnd(seed % 99, i) - 0.5) * 16, (rnd(i, seed % 99) - 0.5) * 14, (rnd(i + 5, seed % 99) - 0.5) * 0.7]);
      return (g, t) => {
        const mess = over(t, 0.2, 0.9), lit = [];
        let hand = null;
        WORD.forEach((_, i) => {
          const a = 1.3 + i * 0.85, p = over(t, a, a + 0.5), k = mess * (1 - p), [dx, dy, r] = off[i];
          if (k < 4e-3) g.letter(i, t > a && t < a + 0.75 ? mix(g.ink, C.blue, 1 - span(t, a + 0.5, a + 0.75)) : g.ink);
          else turned(g, i, r * k, p > 0 ? C.blue : g.ink, { dx: dx * k, dy: dy * k, s: 1 - 0.16 * k });
          if (p > 0.85 && t < a + 0.8) lit.push(i);
          if (t > a - 0.15 && t < a + 0.7) hand = [mid(i) + dx * k + 2, 20 + dy * k + 2];
        });
        for (const i of lit) {
          const l = WORD[i];
          for (let x = 0; x < W; x++) if (x % 4 < 3) for (const y of [i === 4 ? 8 : 0, 39]) g.dot(x, y, C.pink);
          for (let y = 0; y < H; y++) if (y % 4 < 3) for (const x of [l.x - 1, l.x + l.w]) g.dot(x, y, C.pink);
        }
        if (hand) pointer(g, hand[0], hand[1], C.red);
        if (t > 5.6 && t < 6.5) {
          const q = span(t, 5.6, 6.4);
          g.word((x, y) => Math.abs(x + y * 0.4 - q * 140) < 4 ? mix(g.ink, C.blue, 0.8) : g.ink);
        }
      };
    }
  },
  {
    id: "gradient-stops",
    title: "Pull a gradient",
    tier: "common",
    tools: ["vector-studio", "studio", "image-studio"],
    about: ["vector", "image"],
    seconds: 7,
    best: 0.5,
    start: (seed) => {
      const h = rnd(seed), cs = [hue(h, 0.9, 0.55), hue(h + 0.18, 0.95, 0.6), hue(h + 0.45, 0.85, 0.5)];
      return (g, t) => {
        const pull = over(t, 0.6, 1.5), turn2 = over(t, 1.9, 4.6) * Math.PI, end = over(t, 5.6, 6.5), a = turn2 - 0.25, len = 46 - 14 * Math.abs(Math.sin(a)), m = 0.5 + 0.28 * Math.sin(t * 1.6) * span(t, 1.9, 2.6) * (1 - span(t, 4.4, 5)), ux = Math.cos(a), uy = Math.sin(a), ax = 58 - ux * len, ay = 20 - uy * len * 0.36, bx = ax + ux * len * 2 * pull, by = ay + uy * len * 0.72 * pull;
        g.word((x, y) => {
          if (t < 0.6 || !dither(x, y, Math.min(over(t, 0.6, 1.3), 1 - end))) return g.ink;
          const X = bx - ax, Y = by - ay, L2 = X * X + Y * Y || 1, v = clamp(((x - ax) * X + (y - ay) * Y) / L2);
          return v < m ? mix(cs[0], cs[1], v / m) : mix(cs[1], cs[2], (v - m) / (1 - m));
        });
        if (t < 0.55 || t > 6.1) return;
        g.line(ax, ay, bx, by, C.black, 3);
        g.line(ax, ay, bx, by, C.white);
        const dot = (x, y, c) => {
          g.disc(x, y, 4, C.black);
          g.disc(x, y, 3, C.white);
          g.disc(x, y, 2, c);
        };
        dot(ax, ay, cs[0]);
        if (pull > 0.6) dot(ax + (bx - ax) * m, ay + (by - ay) * m, cs[1]);
        dot(bx, by, cs[2]);
      };
    }
  },
  {
    id: "fields",
    title: "Fill in the name",
    tier: "common",
    tools: ["studio", "pdf-studio"],
    about: ["pdf", "text"],
    seconds: 7.2,
    best: 0.62,
    start: (seed) => {
      const all2 = ["MIRA", "JONAS", "ZOYA", "ARJUN", "LENA", "OMAR", "PRIYA", "THEO"], from3 = seed % all2.length, names = [0, 1, 2, 3].map((k) => all2[(from3 + k * 3) % all2.length]), brace = (g, x, y, c, d) => {
        g.rect(x, y, 1, 4, c);
        g.rect(x, y + 6, 1, 4, c);
        g.rect(x - d, y + 4, 1, 2, c);
        g.rect(x + (d > 0 ? 1 : -1), y - 1, 1, 1, c);
        g.rect(x + (d > 0 ? 1 : -1), y + 10, 1, 1, c);
      };
      return (g, t) => {
        const on2 = stay(t, 0.2, 7, 0.5), k = Math.floor((t - 2) / 1.05), f = clamp((t - 2 - k * 1.05) / 1.05), ink = g.dark ? C.white : C.black;
        g.word(mix(g.ink, g.faint, on2));
        if (on2 < 0.3) return;
        const h = 36 * ease(clamp((on2 - 0.3) / 0.7));
        g.rect(9, 20 - h / 2 - 1, 98, h + 2, NONE);
        g.rect(10, 20 - h / 2, 96, h, g.dark ? 3422013 : 15856629);
        if (on2 < 1) return;
        g.rect(10, 2, 96, 3, C.violet);
        text(g, "HI", 16, 15, ink, 2);
        const name2 = t < 2 || k > 3 ? "NAME" : names[k], token = t < 2 || k > 3, flip = token ? 1 : f < 0.16 ? f / 0.16 : f > 0.88 ? (1 - f) / 0.12 : 1, w = textWidth(name2, 2), c = token ? C.violet : LAMPS[k % 4], x0 = 36;
        if (token) {
          for (const e of [0, 4]) {
            brace(g, x0 + e, 15, c, 1);
            brace(g, x0 + w + 12 + e, 15, c, -1);
          }
          text(g, name2, x0 + 8, 15, c, 2);
        } else {
          const y = 15 + (1 - ease(flip)) * (f < 0.5 ? 7 : -7);
          if (flip > 0.25) {
            text(g, name2, x0, y, c, 2);
            g.rect(x0, 27, w * ease(flip), 1, c);
            text(g, ",", x0 + w + 2, y, ink, 2);
          }
        }
        if (!token) for (let q = 0; q <= k; q++) {
          g.rect(70 + q * 8, 30, 6, 6, C.white);
          g.frame(70 + q * 8, 30, 6, 6, 9080728);
          g.rect(71 + q * 8, 32, 4, 1, LAMPS[q % 4]);
          g.rect(71 + q * 8, 34, 3, 1, C.grey);
        }
      };
    }
  },
  {
    id: "sum-of-it",
    title: "A sum in a table",
    tier: "common",
    tools: ["studio", "pdf-studio", "image-studio"],
    about: ["number", "pdf"],
    seconds: 7,
    best: 0.72,
    start: (seed) => {
      const a = 10 + seed % 30, b = 12 + (seed >> 3) % 40, c = 11 + (seed >> 6) % 30, d = c + 25;
      return (g, t) => {
        const on2 = stay(t, 0.2, 6.8, 0.5), ink = g.dark ? C.white : C.black;
        g.word(mix(g.ink, g.faint, on2));
        if (on2 < 0.2) return;
        const w = 100 * ease(clamp((on2 - 0.2) / 0.8));
        g.rect(57 - w / 2, 0, w + 2, H, NONE);
        g.rect(58 - w / 2, 0, w, H, g.dark ? 2829875 : 16777215);
        if (on2 < 1) return;
        for (let k = 0; k <= 4; k++) g.rect(8, k * 10 - (k === 4 ? 1 : 0), 100, 1, g.soft);
        for (const x of [8, 20, 62, 107]) g.rect(x, 0, 1, H, g.soft);
        g.rect(9, 1, 11, 38, (x, y) => y % 10 === 0 ? g.soft : g.dark ? 3817029 : 15330543);
        for (let k = 0; k < 4; k++) text(g, String(k + 1), 13, 3 + k * 10, g.soft);
        const third = t < 4 ? c : t < 4.5 ? Math.floor(t * 8) % 2 ? d : c : d, vals = [a, b, third];
        vals.forEach((v, k) => {
          const p = t > 0.9 + k * 0.3;
          g.rect(24, 4 + k * 10, 20 + k * 7 % 11, 3, LAMPS[k]);
          if (p) text(g, String(v), 90, 3 + k * 10, k === 2 && t > 4 ? C.red : ink);
        });
        const box = t > 4 && t < 4.6 ? 2 : 3;
        g.frame(62, box * 10, 46, 10, C.green);
        g.frame(63, box * 10 + 1, 44, 8, C.green);
        const f = "=SUM(B1:B3)".slice(0, Math.max(0, Math.floor((t - 2) * 13)));
        text(g, "SUM", 24, 33, ink);
        if (t < 3.1) {
          let x = 66;
          for (const ch of f) {
            if (ch === "(" || ch === ")") {
              g.rect(x + (ch === "(" ? 0 : 1), 33, 1, 5, C.green);
              g.dot(x + (ch === "(" ? 1 : 0), 32, C.green);
              g.dot(x + (ch === "(" ? 1 : 0), 38, C.green);
              x += 3;
            } else {
              text(g, ch, x, 33, C.green);
              x += textWidth(ch) + (ch === ":" ? 0 : 1);
            }
          }
        } else {
          const goal = a + b + third, p = t < 4.5 ? span(t, 3.1, 3.7) : 1, prev = a + b + c;
          const v = t < 4 ? goal * p : prev + (goal - prev) * span(t, 4.5, 5);
          text(g, String(Math.round(v)), 90, 33, C.green);
          if (t < 4 || t > 4.5 && t < 5) for (let k = 0; k < 3; k++) {
            const q = (t * 2.4 + k / 3) % 1;
            g.dot(104, 5 + k * 10 + (28 - k * 10) * q, C.gold);
          }
        }
      };
    }
  },
  {
    id: "code-and-picture",
    title: "Code on the left, picture on the right",
    tier: "common",
    tools: ["svg-editor"],
    about: ["vector", "dev"],
    seconds: 7.4,
    best: 0.66,
    start: () => {
      const lines = [['<SUN R="6"/>', C.gold], ["<HILL/>", C.green], ["<HOUSE/>", C.red], ['<TREE X="9"/>', C.leaf]];
      return (g, t) => {
        const on2 = stay(t, 0.2, 7.2, 0.5), ink = g.dark ? C.white : C.black;
        g.word(mix(g.ink, g.faint, on2));
        if (on2 < 0.2) return;
        const h = H * ease(clamp((on2 - 0.2) / 0.8));
        g.rect(0, 20 - h / 2, W, h, NONE);
        g.rect(0, 20 - h / 2, 60, h, 1842982);
        g.rect(62, 20 - h / 2, 54, h, mix(10214655, 15268095, 0.3));
        if (on2 < 1) return;
        lines.forEach(([s, c], k) => {
          const n = Math.floor((t - 0.9 - k * 1.05) * 18);
          if (n <= 0) return;
          const z = s.slice(0, n);
          let x = 4;
          for (const ch of z) {
            const w = textWidth(ch);
            text(g, ch, x, 3 + k * 9, '<>/="'.includes(ch) ? C.grey : c);
            x += w + (ch === " " ? 0 : 1);
          }
          if (n < s.length + 3 && frameOf(t, 5) % 2) g.rect(x, 3 + k * 9, 1, 5, C.white);
        });
        const pop = (k) => {
          const a = 1.55 + k * 1.05;
          return t > a ? back(span(t, a, a + 0.3)) : 0;
        };
        const clip = (x, y, c) => {
          if (x >= 62) g.dot(x, y, c);
        };
        const s0 = pop(0), s1 = pop(1), s2 = pop(2), s3 = pop(3);
        if (s0) {
          g.disc(102, 10, 6 * s0, C.gold);
          for (let k = 0; k < 8; k++) {
            const a = k * TAU / 8 + t;
            g.line(102 + Math.cos(a) * 8, 10 + Math.sin(a) * 8, 102 + Math.cos(a) * 9.5, 10 + Math.sin(a) * 9.5, C.gold);
          }
        }
        if (s1) for (let x = 62; x < W; x++) {
          const y = 40 - (12 + Math.sin(x * 0.09) * 3) * s1;
          for (let j = Math.round(y); j < H; j++) clip(x, j, j < y + 1.5 ? C.leaf : C.green);
        }
        if (s2) {
          const w = 14 * s2, b = 31;
          g.rect(82 - w / 2, b - 11 * s2, w, 11 * s2, 16773590);
          for (let j = 0; j < 7 * s2; j++) g.rect(82 - j * 1.35 - 1, b - 11 * s2 - 7 * s2 + j, j * 2.7 + 2, 1, C.red);
          if (s2 === 1) {
            g.rect(80, b - 6, 4, 6, 8014379);
            g.rect(76, b - 9, 3, 3, C.blue);
            g.rect(85, b - 9, 3, 3, C.blue);
          }
        }
        if (s3) {
          g.rect(69, 32 - 7 * s3, 2, 7 * s3, 8014379);
          for (let j = 0; j < 13 * s3; j++) g.rect(70 - j * 0.4 - 0.5, 27 - 13 * s3 + j, j * 0.8 + 1.5, 1, C.leaf);
        }
        void ink;
      };
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/edit-audio.ts
var HEAT = [[0, 1182250], [0.3, 5970571], [0.55, 14037868], [0.78, 16749099], [1, 16774079]];
var heat = (v) => {
  let k = 0;
  while (k < HEAT.length - 2 && v > HEAT[k + 1][0]) k++;
  return mix(HEAT[k][1], HEAT[k + 1][1], (v - HEAT[k][0]) / (HEAT[k + 1][0] - HEAT[k][0]));
};
var beat = (t, i) => {
  const f = (t * 2 + [0, 0.5, 0.25, 0.75, 0][i % 5]) % 1;
  return (1 - f) ** 1.6 * (0.7 + 0.3 * rnd(Math.floor(t * 2 + i * 0.37), i));
};
var led = (k) => k > 0.82 ? C.red : k > 0.6 ? C.gold : C.green;
var AUDIO = [
  {
    id: "mixing-desk",
    title: "Mixing desk",
    tier: "common",
    tools: ["audio-studio"],
    about: ["audio"],
    seconds: 7.4,
    best: 0.5,
    start: () => (g, t) => {
      const p = over(t, 0.2, 1) * (1 - over(t, 6.4, 7.2)), run2 = stay(t, 1, 6.3, 0.5);
      WORD.forEach((_, i) => {
        const x = Math.round(mid(i)), at = clamp(0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * (1.1 + i * 0.23) + i * 1.9)) * run2 + 0.15 * run2);
        if (p > 0.9) {
          const c = i === 4 ? C.red : LAMPS[(i + 1) % 4];
          g.rect(x - 5, 1, 3, 25, g.faint);
          g.rect(x - 4, 1, 1, 25, g.dark ? 1118481 : 7829367);
          for (let k = 0; k < 5; k++) g.rect(x - 8, 1 + k * 6, 2, 1, g.soft);
          const lvl = run2 * (i === 4 ? 0.35 + 0.55 * Math.max(beat(t, 0), beat(t, 1)) : beat(t, i) * (0.55 + at * 0.6));
          for (let k = 0; k < 9; k++) for (const e of i === 4 ? [2, 6] : [3]) g.rect(x + e, 24 - k * 2.9, 3, 2, lvl * 9 > k + 0.3 ? led(k / 8) : g.faint);
          const y = 22 - at * 20;
          g.rect(x - 8, y - 1, 9, 6, NONE);
          g.rect(x - 7, y, 7, 4, c);
          g.rect(x - 7, y + 1.6, 7, 1, C.white);
        }
        g.letter(i, g.ink, { sx: 1 - 0.55 * p, sy: 1 - 0.72 * p, foot: 1 });
      });
    }
  },
  {
    id: "bus-lines",
    title: "Four tracks, one bus",
    tier: "common",
    tools: ["audio-studio"],
    about: ["audio"],
    seconds: 7.4,
    best: 0.55,
    start: () => {
      const cs = [C.blue, C.red, C.green, C.gold], ys = [5, 15, 25, 35];
      return (g, t) => {
        const p = over(t, 0.3, 1.1) * (1 - over(t, 6.3, 7.1)), go = span(t, 1.2, 2.1), end = span(t, 5.5, 6.2), bang = t > 2 && t < 5.8 ? Math.max(beat(t, 0), beat(t, 1) * 0.7) : 0;
        if (p === 1) {
          for (let k = 0; k < 4; k++) for (let x = 12; x < 12 + go * 76; x++) {
            if (x < 12 + end * 76) continue;
            const q = ease(clamp((x - 40) / 26)), y0 = ys[k], y1 = 17 + k * 2, y = y0 + (y1 - y0) * q, w = Math.sin(x * [0.9, 0.5, 1.3, 0.7][k] - t * [16, 11, 21, 13][k]) * beat(t - x * 4e-3, k) * 4.4 * (1 - q);
            if (q < 1) {
              const v = Math.round(w);
              g.rect(x, y + Math.min(0, v), 1, Math.abs(v) + 1 + (q > 0.2 ? 1 : 0), cs[k]);
            } else {
              const h = Math.round(1 + beat(t - x * 4e-3, k) * 1.4);
              g.rect(x, y, 1, h + 1, cs[k]);
            }
          }
          if (go === 1 && end === 0) for (let k = 0; k < 3; k++) {
            const x = 66 + (t * 26 + k * 8) % 22;
            g.rect(x, 15, 1, 12, (_, y) => y > 15 && y < 26 ? C.white : NONE);
          }
        }
        WORD.forEach((_, i) => {
          if (i === 4) {
            g.letter(4, (x, y) => mix(g.ink, cs[Math.floor(clamp((y + x % 2 * 0.5) / H * 4, 0, 3))], bang), { dy: 0, sy: 1 - 0.18 * p + bang * 0.18, sx: 1 + bang * 0.06, foot: 0.6 });
            return;
          }
          const s = 1 - 0.74 * p, b = p === 1 && t > 1.2 && t < 6 ? beat(t, i) * 0.5 : 0;
          g.letter(i, mix(g.ink, cs[i], p), { sx: s + b * 0.1, sy: s + b * 0.1 - 0.04 * p, dx: (6 - mid(i)) * p, dy: (ys[i] + 1 - 20) * p, foot: 0.5 });
        });
      };
    }
  },
  {
    id: "automation",
    title: "Volume on a curve",
    tier: "common",
    tools: ["audio-studio", "video-studio"],
    about: ["audio"],
    seconds: 7.4,
    best: 0.5,
    start: () => {
      const pts = [[4, 1, 0], [30, 24, 1], [56, 6, 1.6], [82, 28, 2.2], [112, 1, 0]];
      return (g, t) => {
        const home = over(t, 5.9, 6.7), at = pts.map(([x, y, s]) => [x, 1 + (y - 1) * (s ? over(t, s, s + 0.45) : 0) * (1 - home)]), line = (x) => {
          let k2 = 0;
          while (k2 < 3 && x > at[k2 + 1][0]) k2++;
          return at[k2][1] + (at[k2 + 1][1] - at[k2][1]) * ease(clamp((x - at[k2][0]) / (at[k2 + 1][0] - at[k2][0])));
        }, on2 = stay(t, 0.3, 7, 0.4), head = span(t, 3, 5.6) * (W + 6) - 3, playing = t > 3 && t < 5.7;
        for (let x = 0; x < W; x++) {
          const top = Math.max(0, line(x) - 1), h = H - top, k2 = playing && x < head ? Math.max(0, 1 - (head - x) / 34) : 0;
          for (let y = Math.round(top); y < H; y++) if (letterAt(x, Math.floor((y + 0.5 - top) / h * H)) >= 0) g.dot(x, y, k2 > 0 ? mix(g.ink, hue(0.32 - (1 - top / 30) * 0.3, 0.85, 0.55), k2) : g.ink);
        }
        if (on2 > 0.3) {
          for (let x = 0; x < W * on2; x++) {
            const y = line(x);
            g.rect(x, y - 1, 1, 4, NONE);
            g.rect(x, y, 1, 2, C.violet);
          }
          at.forEach(([x, y], k2) => {
            if (on2 < 1 && k2) return;
            g.disc(x, y + 0.5, 4, NONE);
            g.disc(x, y + 0.5, 3, C.violet);
            g.disc(x, y + 0.5, 1.2, C.white);
          });
          if (playing) {
            g.rect(head - 1, 0, 3, H, NONE);
            g.rect(head, 0, 1, H, C.red);
          }
        }
        const k = pts.findIndex(([, , s]) => s > 0 && t > s - 0.2 && t < s + 0.5);
        if (k >= 0) g.sprite(["..k..", ".kwk.", ".kwk.", ".kwkk", "kkwwk", "kwwwk", ".kwwk", ".kkkk"], at[k][0] - 1, at[k][1] + 1, { k: C.black, w: C.white }, { edge: true });
      };
    }
  },
  {
    id: "waterfall",
    title: "Cut out the whistle",
    tier: "common",
    tools: ["audio-studio"],
    about: ["audio"],
    seconds: 7.4,
    best: 0.42,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 7.1, 0.7), mark = over(t, 2.4, 3.2), gone = over(t, 3.9, 4.6), sound2 = (x, y) => {
        const X = x + t * 16, n = Math.floor(X / 9), f = 1 - X / 9 % 1, root = 5 + Math.floor(rnd(n, 2) * 5), up = 39 - y, near2 = Math.abs((up + root / 2) % root - root / 2);
        let v = (near2 < 1 ? 0.95 : 0.25) * f * clamp(1.15 - up / 34) + rnd(Math.floor(X), y) * 0.16;
        if (y === 11 || y === 12) v = Math.max(v, (1 - gone) * (0.88 + 0.12 * Math.sin(X)));
        else if (y === 10 || y === 13) v = Math.max(v, (1 - gone) * 0.5);
        return clamp(v);
      };
      g.word((x, y) => {
        if (!dither(x, y, on2)) return g.ink;
        return heat(sound2(x, y));
      });
      if (t > 2.3 && t < 4.7) {
        const w = W * mark, y0 = 7, h = 9, c = g.dark ? C.white : C.black;
        for (let x = 0; x < w; x++) for (const y of [y0, y0 + h]) g.dot(x, y, (x + frameOf(t, 14)) % 6 < 3 ? c : C.gold);
        for (let y = y0; y <= y0 + h; y++) {
          g.dot(0, y, c);
          g.dot(w - 1, y, c);
        }
        if (gone > 0 && gone < 1) {
          const x = gone * W;
          g.rect(x - 1, y0, 3, h + 1, C.white);
          for (let k = 0; k < 7; k++) g.dot(x - rnd(k, frameOf(t)) * 9, y0 + rnd(frameOf(t), k) * h, C.gold);
        }
      }
      if (t > 4.8 && t < 6.6) tick(g, 95, 1, C.green);
    }
  },
  {
    id: "compressor",
    title: "Compressor",
    tier: "common",
    tools: ["audio-studio"],
    about: ["audio"],
    seconds: 7.4,
    best: 0.47,
    start: () => {
      const loud2 = [0.95, 0.45, 1, 0.35, 0.8];
      return (g, t) => {
        const wild = stay(t, 0.2, 6.9, 0.5), press = over(t, 2.3, 3), lift = over(t, 4, 4.9), plate2 = 40 - 40 * (1.12 - 0.62 * press + 0.5 * lift);
        if (t > 1.3 && t < 5.4) {
          for (let x = 0; x < W; x++) if ((x + 2) % 6 < 4) g.dot(x, 19, g.soft);
        }
        WORD.forEach((_, i) => {
          const raw = clamp(loud2[i] * (0.72 + 0.28 * beat(t * 0.8, i)) + 0.06 * Math.sin(t * 9 + i)), limit = 1.12 - 0.62 * press, pressed = Math.min(raw, limit * 0.96), even = pressed + (0.48 - pressed) * press * 0.75, k = even * (1 - lift) + 1 * lift, s = 1 + (k - 1) * wild, hit3 = t > 1.2 && press < 1 && raw > 0.9 && lift === 0;
          const squash = press > 0.3 && raw > limit && lift < 0.4 ? 1.1 : 1;
          g.letter(i, hit3 ? mix(g.ink, C.red, wild) : lift > 0 && t < 5.6 ? mix(g.ink, C.green, (1 - span(t, 4.9, 5.5)) * lift) : g.ink, { sy: s, sx: squash, foot: 1 });
        });
        if (t > 1.7 && t < 4.5 && plate2 > -6) {
          g.rect(0, plate2 - 7, W, 8, NONE);
          g.rect(0, plate2 - 6, W, 6, (x, y) => y === Math.round(plate2) - 1 ? C.grey : (x + y) % 12 < 6 ? C.gold : C.black);
          for (const x of [30, 58, 86]) g.rect(x - 2, 0, 5, Math.max(0, plate2 - 6), 9278620);
          if (press > 0.5 && press < 1) for (let k = 0; k < 14; k++) g.dot(rnd(k, frameOf(t)) * W, plate2 + 1 + rnd(frameOf(t), k) * 4, k % 2 ? C.gold : C.white);
        }
        if (t > 5 && t < 6.4) tag(g, "EVEN", 58, 15, C.green, 1, back(span(t, 5, 5.3)));
      };
    }
  },
  {
    id: "plugin-rack",
    title: "Down the rack",
    tier: "common",
    tools: ["audio-studio"],
    about: ["audio"],
    seconds: 7.6,
    best: 0.16,
    start: () => {
      const names = ["DELAY", "CHORUS", "STUTTER", "TAPE STOP"], hues = [C.blue, C.violet, C.red, C.gold], T = 1.7;
      return (g, t) => {
        const s = t - 0.4, k = Math.floor(s / T), f = clamp((s - k * T) / T), on2 = s < 0 || k > 3 ? 0 : Math.sin(clamp(f) * Math.PI) ** 0.7;
        const put2 = (dx, dy, c, from3 = 0, to = W) => {
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x >= from3 && x < to && letterAt(x, y) >= 0) g.dot(x + dx, y + dy, c);
        };
        const page2 = g.dark ? 2434341 : 16777215;
        if (on2 === 0) g.word();
        else if (k === 0) {
          for (let n = 4; n > 0; n--) put2(Math.round(n * 7 * on2), 0, mix(hue(0.58 + n * 0.05), page2, n * 0.19));
          g.word();
        } else if (k === 1) {
          put2(Math.sin(t * 5) * 5 * on2, Math.cos(t * 4) * 1.6 * on2, C.sky);
          put2(-Math.sin(t * 5 + 0.6) * 5 * on2, -Math.cos(t * 4) * 1.6 * on2, C.pink);
          g.word();
        } else if (k === 2) {
          const l = Math.min(4, Math.floor(f * 5)), n = Math.floor(f * 30) % 3;
          WORD.forEach((_, i) => {
            if (i > l || f > 0.84) {
              g.letter(i, f > 0.84 ? g.ink : mix(g.ink, g.faint, clamp(on2 * 1.5 - 0.1)));
              return;
            }
            g.letter(i, i === l && n === 1 ? C.red : g.ink, i === l ? { dx: (n - 1) * 2.4, sy: 1 - n * 0.07 } : {});
          });
        } else {
          const slow = f < 0.75 ? ease(f / 0.75) : 1 - ease((f - 0.75) / 0.25);
          for (let y = 0; y < H; y++) {
            const q = (1 - y / H) * slow;
            for (let x = 0; x < W; x++) if (letterAt(Math.round(x - q * 17), Math.round(y - slow * 9 * Math.sin(x / W * Math.PI))) >= 0) g.dot(x, y, mix(g.ink, C.gold, slow * 0.75 * (y % 2)));
          }
        }
        if (on2 > 0.35) tag(g, names[k], 58, 30, hues[k], 1);
      };
    }
  },
  {
    id: "panning",
    title: "Left ear, right ear",
    tier: "common",
    tools: ["audio-studio"],
    about: ["audio"],
    seconds: 7.2,
    best: 0.42,
    start: () => (g, t) => {
      const p = over(t, 0.3, 1) * (1 - over(t, 6, 6.8)), pan = Math.sin((t - 1) * 1.9) * stay(t, 1, 6, 0.5), kick = p === 1 ? beat(t * 1.3, 0) : 0;
      WORD.forEach((_, i) => {
        if (i === 1 || i === 2) return;
        const side = i === 0 ? clamp(-pan) : clamp(pan);
        g.letter(i, mix(g.ink, i === 0 ? C.blue : C.red, side * 0.9 * p), { dx: (i === 0 ? -1 : 1) * side * kick * 2.4 });
      });
      for (const i of [1, 2]) {
        const v = clamp(0.5 + (i === 1 ? -pan : pan) * 0.5), c = i === 1 ? C.blue : C.red, k = kick * v;
        if (p === 0) {
          g.letter(i);
          continue;
        }
        round(g, i, p, 12.6, 4 * (1 - p), g.ink);
        if (p < 1) continue;
        const cx = mid(i);
        g.disc(cx - 0.5, 19.5, 10.4, g.dark ? 1382428 : 15001322);
        g.disc(cx - 0.5, 19.5, 8 + k * 2, mix(g.soft, c, v));
        g.disc(cx - 0.5, 19.5, 5.6 + k * 1.6, g.dark ? 2895926 : 3817286);
        g.disc(cx - 0.5, 19.5, 2.4 + k * 1.4, mix(g.soft, c, v));
        for (let r = 0; r < 3; r++) {
          const f = (t * 1.3 + r / 3) % 1, R2 = 14 + f * 10;
          if (v > 0.55) for (let a = -5; a <= 5; a++) {
            const A = a * 0.09 + (i === 1 ? Math.PI : 0), x = cx + Math.cos(A) * R2, y = 19.5 + Math.sin(A) * R2;
            if (f < (v - 0.5) * 2) g.dot(x, y, c);
          }
        }
      }
      if (p > 0.9 && t > 1 && t < 6) {
        g.rect(33, 35, 51, 5, NONE);
        g.rect(36, 37, 45, 1, g.soft);
        text(g, "L", 31, 35, C.blue, 1, true);
        text(g, "R", 83, 35, C.red, 1, true);
        g.disc(58 + pan * 20, 37, 2.6, C.gold);
      }
    }
  },
  {
    id: "grain-cloud",
    title: "Grain cloud",
    tier: "common",
    tools: ["audio-studio"],
    about: ["audio"],
    seconds: 7.2,
    best: 0.45,
    start: (seed) => (g, t) => {
      const p = (d) => over(t, 0.3 + d * 0.7, 1.7 + d * 0.7) * (1 - over(t, 4.9 + d * 0.6, 6.3 + d * 0.6));
      const grains = [];
      for (const l of WORD) for (let y = 0; y < H; y += 2) for (let x = l.x; x < l.x + l.w; x += 2) {
        if (letterAt(x, y) < 0) continue;
        const d = rnd(x + seed % 97, y), q = p(d), a = rnd(y, x) * TAU + t * (0.5 + d), r = 5 + 15 * rnd(x, y + 5), cx = 58 + (x - 58) * 0.82 + Math.sin(t * 1.1 + d * 5) * 7, cy = 20 + (y - 20) * 0.5 + Math.cos(t * 1.4 + d * 4) * 4;
        grains.push([x + (cx + Math.cos(a) * r - x) * q, y + (cy + Math.sin(a) * r * 0.75 - y) * q, q, mix(g.ink, hue(0.55 + (cx + Math.cos(a) * r) / W * 0.45, 0.85, g.dark ? 0.64 : 0.5), q)]);
      }
      for (const [x, y, q, c] of grains) {
        const s = q > 0.5 && rnd(Math.round(x), Math.round(y)) < 0.45 ? 1 : 2;
        for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
          const X = Math.round(x) + i, Y = Math.round(y) + j;
          if (q > 0 || letterAt(X, Y) >= 0) g.dot(X, Y, c);
        }
      }
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/small.ts
var bent = (g, look) => {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const at = look(x, y);
    if (at && letterAt(Math.round(at[0]), Math.round(at[1])) >= 0) g.dot(x, y, at[2] ?? g.ink);
  }
};
var over_ = (g, dx, dy, c, p = 1) => {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x - Math.round(dx), y - Math.round(dy)) >= 0 && (p >= 1 || dither(x, y, p))) g.dot(x, y, c);
};
var SECONDS = 6;
var actsAbout = (...about) => (id, title, tool, best, paint) => ({ id, title, tier: "common", tools: [tool], about, seconds: SECONDS, best, start: (seed) => (g, t) => {
  const k = stay(t, 0.3, 5.7, 0.8);
  if (k <= 0) g.word();
  else paint(g, t, k, seed);
} });
var page = (g) => g.dark ? 2434341 : 16777215;
var hit = (t, n = 1.6) => (1 - t * n % 1) ** 1.8;
var sin = Math.sin;
var low = (g, k, s = 0.58, c = g.ink, dy = () => 0) => WORD.forEach((_, i) => g.letter(i, c, { sy: 1 - (1 - s) * k, foot: 1, dy: dy(i) }));
var back_ = (g, k, q = 0.8) => g.word(mix(g.ink, g.faint, k * q));
var away = (g, k, x, y, w, c) => small(g, x * k, y * k, W + (w - W) * k, H + (w / W * H - H) * k, c ?? g.ink);
var during = (t, a, b, n = 0.3) => stay(t, a, b, n);

// ../../../../../home/claude/tools/src/app/pixels/edit-video.ts
var films = actsAbout("video");
var grey2 = (c) => (c >> 16) * 0.3 + (c >> 8 & 255) * 0.59 + (c & 255) * 0.11;
var wash = (c, by) => {
  const v = grey2(c) / 255;
  return v < 0.5 ? mix(657938, by, v * 2) : mix(by, 16777215, v * 2 - 1);
};
var night = (g) => g.dark ? 3356221 : 15330287;
var LOOKS = [["NOIR", (c) => {
  const v = clamp((grey2(c) / 255 - 0.5) * 1.7 + 0.5);
  return mix(526346, 16053492, v);
}], ["SEPIA", (c) => wash(c, 11897430)], ["SUNSET", (c) => mix(c, wash(c, 16742973), 0.7)], ["NIGHT", (c) => mix(mix(c, wash(c, 2840265), 0.8), 330272, 0.3)], ["VIVID", (c) => {
  const v = grey2(c), f = (s) => clamp(((c >> s & 255) - v) * 1.9 + v, 0, 255) << s;
  return (f(16) | f(8) | f(0)) & 16777215;
}]];
var wire = (g, x0, y0, x1, y1, p, c, f) => {
  for (let k = 0; k <= 60 * p; k++) {
    const q = k / 60, e = ease(q);
    const x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * e;
    g.rect(x - 1, y - 1, 3, 4, NONE);
  }
  for (let k = 0; k <= 60 * p; k++) {
    const q = k / 60, e = ease(q);
    g.rect(x0 + (x1 - x0) * q, y0 + (y1 - y0) * e, 2, 2, f ? f(q) : c);
  }
};
var VIDEO = [
  {
    id: "timeline",
    title: "On the timeline",
    tier: "common",
    tools: ["video-studio"],
    about: ["video"],
    seconds: 7.4,
    best: 0.62,
    start: () => {
      const from3 = [[-40, 0], [0, -46], [30, 44], [-10, -46], [44, 0]];
      return (g, t) => {
        const lane = stay(t, 0.2, 7, 0.4), head = -6 + span(t, 2.7, 6) * 130;
        if (lane > 0.1) for (let x = 0; x < W * lane; x++) {
          if (x % 4 === 0) g.rect(x, 0, 1, x % 20 === 0 ? 4 : 2, g.soft);
        }
        WORD.forEach((l, i) => {
          const a = 0.5 + i * 0.36, go = over(t, 0.25, 0.45) * (1 - (t > a ? back(span(t, a, a + 0.3)) : 0)), dx = from3[i][0] * go, dy = from3[i][1] * go + 5 * lane, snap = t > a + 0.22 && t < a + 0.42, k = 1 - 0.13 * lane, c = LAMPS[i % 4], done = head > l.x + l.w, now = head >= l.x && head < l.x + l.w;
          if (lane > 0.1) {
            g.rect(l.x + dx, 5 * lane + dy - 5 * lane + 0, l.w, H * k, (x, y) => y < dy + 5 * (1 - 0) - 5 * lane + 4 ? c : mix(c, g.dark ? 2434341 : 16777215, 0.72));
          }
          g.letter(i, (x) => lane < 0.5 ? g.ink : now && x > head ? mix(g.ink, c, 0.3) : now || done ? g.dark ? C.white : C.black : mix(g.ink, c, 0.3), { dx, dy: dy * 1, sy: k * (lane > 0.1 ? 0.86 : 1), sx: lane > 0.1 ? 0.86 : 1, foot: 0 });
          if (snap && i) {
            g.rect(l.x - 1, 0, 1, H, C.gold);
            for (const y of [8, 20, 32]) g.rect(l.x - 3, y, 5, 1, C.gold);
          }
        });
        if (head > -5 && head < W + 3) {
          g.rect(head - 1, 0, 3, H, NONE);
          g.rect(head, 0, 1, H, C.red);
          g.rect(head - 3, 0, 7, 3, C.red);
          g.rect(head - 2, 3, 5, 1, C.red);
          g.rect(head - 1, 4, 3, 1, C.red);
        }
      };
    }
  },
  {
    id: "node-graph",
    title: "Node graph",
    tier: "common",
    tools: ["video-studio", "studio"],
    about: ["video", "image"],
    seconds: 7.4,
    best: 0.62,
    start: () => {
      const at = [[13, 20], [40, 10], [40, 30], [72, 20], [103, 20]], wires = [[0, 1, 1.3], [0, 2, 1.7], [1, 3, 2.1], [2, 3, 2.5], [3, 4, 2.9]], hues = [C.grey, C.red, C.blue, C.violet, C.green];
      return (g, t) => {
        const p = over(t, 0.3, 1.2) * (1 - over(t, 6.2, 7.1)), flow = t > 3.3 && t < 6.2;
        if (p === 0) {
          g.word();
          return;
        }
        if (p === 1 || t > 1.2 && t < 6.2) for (const [a, b, s] of wires) {
          const q = over(t, s, s + 0.35);
          if (q > 0) wire(g, at[a][0] + 9, at[a][1], at[b][0] - 10, at[b][1], q, g.soft, (k2) => flow && ((k2 * 3 - t * 2.4) % 1 + 1) % 1 < 0.3 ? C.gold : g.soft);
        }
        WORD.forEach((l, i) => {
          const x = mid(i) + (at[i][0] - mid(i)) * p, y = 20 + (at[i][1] - 20) * p, w = l.w + (20 - l.w) * p, h = 40 + ((i === 0 || i === 4 ? 26 : 16) - 40) * p, lit = flow && t > 3.3 + i * 0.22;
          if (p > 0.15) {
            g.rect(x - w / 2 - 1, y - h / 2 - 1, w + 2, h + 2, NONE);
            g.rect(x - w / 2, y - h / 2, w, h, (u, v) => v < y - h / 2 + 3 ? hues[i] : (i === 0 || i === 4) && t > 1 && t < 6.3 ? i === 0 ? mix(1118481, 16777215, grey2(photo((u - x + w / 2) / w, (v - y + h / 2) / h)) / 255) : lit ? photo((u - x + w / 2) / w, (v - y + h / 2) / h, t) : night(g) : night(g));
          }
          const s = 1 - p * (i === 0 || i === 4 ? 0.72 : 0.72);
          if (!((i === 0 || i === 4) && t > 1.1 && t < 6.2)) g.letter(i, mix(g.ink, g.dark ? C.white : C.black, p), { sx: s, sy: s, dx: x - mid(i), dy: y - 20 + 1 * p, foot: 0.5 });
          if (p > 0.9) for (const d of i === 0 ? [1] : i === 4 ? [-1] : [-1, 1]) g.rect(x + d * 10 - 1 + (d < 0 ? 0 : -1), y - 1, 3, 3, flow ? C.gold : g.ink);
        });
        const k = wires.findIndex(([, , s]) => t >= s - 0.05 && t < s + 0.35);
        if (k >= 0) {
          const [a, b, s] = wires[k], q = over(t, s, s + 0.35);
          pointer(g, at[a][0] + 9 + (at[b][0] - at[a][0] - 19) * q, at[a][1] + (at[b][1] - at[a][1]) * ease(q), C.red);
        }
      };
    }
  },
  {
    id: "colour-wheels",
    title: "Lift, gamma, gain",
    tier: "common",
    tools: ["video-studio"],
    about: ["video", "image"],
    seconds: 7.2,
    best: 0.55,
    start: () => (g, t) => {
      const p = over(t, 0.3, 1.1) * (1 - over(t, 6, 6.9)), a = [t * 1.5, 2.4 - t * 1.15], pull = stay(t, 1.4, 5.9, 0.6), hold2 = [hue(a[0] / TAU + 0.02, 0.95, 0.55), hue(a[1] / TAU + 0.02, 0.95, 0.5)];
      g.word((x, y) => {
        const v = 1 - y / H;
        return mix(g.ink, mix(hold2[0], hold2[1], v), pull * 0.85);
      }, [1, 2]);
      for (const i of [1, 2]) {
        if (p === 0) {
          g.letter(i);
          continue;
        }
        const cx = mid(i) + (i === 1 ? -1.5 : 1.5) * p;
        round(g, i, p, 13, 0, (x, y) => {
          const d = Math.hypot(x - cx + 0.5, y - 19.5), h = Math.atan2(y - 19.5, x - cx + 0.5);
          return mix(g.ink, d > 10.4 ? hue(h / TAU, 0.95, 0.56) : mix(g.dark ? 3815994 : 13948116, hue(h / TAU, 0.9, 0.6), clamp(d / 15) * 0.75), p);
        });
        if (p === 1) {
          const r = 7.4 * pull, x = cx + Math.cos(a[i - 1]) * r, y = 20 + Math.sin(a[i - 1]) * r;
          g.line(cx, 20, x, y, C.white);
          g.disc(x, y, 2.6, C.black);
          g.disc(x, y, 1.6, C.white);
          const v = 0.5 + 0.45 * Math.sin(t * 1.7 + i * 2);
          g.rect(cx - 12, 36, 25, 4, NONE);
          g.rect(cx - 12, 37, 25, 2, g.faint);
          g.rect(cx - 12, 37, 25 * v, 2, hold2[i - 1]);
        }
      }
    }
  },
  {
    id: "tone-curve",
    title: "The S curve",
    tier: "common",
    tools: ["video-studio", "image-studio", "studio"],
    about: ["image", "video"],
    seconds: 7,
    best: 0.6,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.7, 0.6), k = (over(t, 1.6, 2.8) - over(t, 3.6, 4.6) * 1.7 + over(t, 5, 5.8) * 0.7) * 0.2, f = (v) => clamp(v + k * Math.sin((v - 0.5) * TAU));
      g.word((x, y) => {
        if (!dither(x, y, on2)) return g.ink;
        const c = picture(x, y, t), m = (s) => Math.round(f((c >> s & 255) / 255) * 255) << s;
        return m(16) | m(8) | m(0);
      });
      if (on2 < 0.9) return;
      const X = 40, Y = 2, S = 36;
      g.rect(X - 1, Y - 1, S + 2, S + 2, NONE);
      g.rect(X, Y, S, S, (x, y) => (x - X) % 9 === 0 || (y - Y) % 9 === 0 ? 4869976 : 2303532);
      for (let i = 0; i < S; i++) g.dot(X + i, Y + S - 1 - i, 6975610);
      let last = 0;
      for (let i = 0; i < S; i++) {
        const v = f(i / (S - 1)) * (S - 1);
        const a = Math.min(v, i ? last : v), b = Math.max(v, i ? last : v);
        g.rect(X + i, Y + S - 1 - b, 1, b - a + 2, C.white);
        last = v;
      }
      for (const q2 of [0.25, 0.75]) {
        const x = X + q2 * (S - 1), y = Y + S - 1 - f(q2) * (S - 1);
        g.rect(x - 2, y - 2, 5, 5, C.black);
        g.rect(x - 1, y - 1, 3, 3, q2 < 0.5 ? C.blue : C.gold);
      }
      const q = t < 3.6 ? 0.75 : 0.25;
      if (t > 1.2 && t < 6) pointer(g, X + q * (S - 1) + 1, Y + S - 1 - f(q) * (S - 1), C.red);
    }
  },
  {
    id: "looks",
    title: "One look after the other",
    tier: "common",
    tools: ["video-studio", "image-studio", "studio"],
    about: ["video", "image"],
    seconds: 7.4,
    best: 0.5,
    start: () => (g, t) => {
      const on2 = stay(t, 0.1, 7.1, 0.5), q = clamp((t - 1) / 1.1, 0, 4.99), n = Math.floor(q), p = ease(clamp((q - n) / 0.55)), edge2 = p * (W + 4);
      g.word((x, y) => {
        if (!dither(x, y, on2)) return g.ink;
        const c = picture(x, y, t);
        if (t < 1) return c;
        const a = LOOKS[n][1](c), b = n ? LOOKS[n - 1][1](c) : c;
        return Math.abs(x - edge2) < 1.5 && p < 1 ? C.white : x < edge2 ? a : b;
      });
      if (t > 1 && t < 6.6 && on2 === 1) {
        if (p < 1) {
          g.rect(edge2 - 1, 0, 3, H, NONE);
          g.rect(edge2, 0, 1, H, C.white);
        }
        tag(g, LOOKS[n][0], 58, 28, C.black, 1);
        for (let k = 0; k < 5; k++) g.rect(48 + k * 5, 38, 2, 1, k === n ? C.gold : g.soft);
      }
    }
  },
  {
    id: "scopes",
    title: "On the scopes",
    tier: "common",
    tools: ["video-studio", "image-studio"],
    about: ["video", "image"],
    seconds: 7,
    best: 0.5,
    start: () => (g, t) => {
      const p = over(t, 0.3, 1.3) * (1 - over(t, 5.8, 6.7)), swell = 1 + 0.2 * Math.sin(t * 2.1);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) {
        const q = clamp(p * 1.6 - rnd(x, y) * 0.6);
        if (q === 0) {
          g.dot(x, y, g.ink);
          continue;
        }
        const c = picture(x, y, t), i = Math.floor(rnd(y, x) * 4);
        let X, Y, k;
        if (i < 3) {
          const v = clamp((c >> [16, 8, 0][i] & 255) / 255 * swell);
          X = 2 + i * 26 + x / W * 23;
          Y = 38 - v * 35 + (rnd(x, y + frameOf(t, 9)) - 0.5) * 2;
          k = [16734810, 5956474, 5941759][i];
        } else {
          const r = c >> 16 & 255, gg = c >> 8 & 255, b = c & 255, V = grey2(c);
          const e = rnd(x + 311, y) * TAU, z = Math.sqrt(rnd(y, x + 97)) * 4;
          X = 98 + (b - V) * 0.2 * swell + Math.cos(e) * z;
          Y = 20 - (r - V) * 0.24 * swell + Math.sin(e) * z;
          k = mix(c, C.white, 0.25);
          void gg;
        }
        g.dot(x + (X - x) * ease(q), y + (Y - y) * ease(q), q > 0.5 ? k : g.ink);
      }
      if (p > 0.95) {
        for (let i = 0; i < 3; i++) g.frame(1 + i * 26, 1, 25, 38, g.faint);
        for (let k = 0; k < 72; k++) {
          const a = k / 72 * TAU;
          g.dot(98 + Math.cos(a) * 17, 20 + Math.sin(a) * 17, k % 12 === 0 ? g.ink : g.faint);
        }
        for (const [d, c] of [[0, C.red], [1, C.yellow], [2, C.green], [3, C.blue], [4, 3890175], [5, C.pink]]) {
          const a = -d * TAU / 6 - 1.8;
          g.rect(98 + Math.cos(a) * 14 - 1, 20 + Math.sin(a) * 14 - 1, 2, 2, c);
        }
      }
    }
  },
  {
    id: "green-screen",
    title: "Green screen",
    tier: "common",
    tools: ["video-studio"],
    about: ["video"],
    seconds: 7,
    best: 0.72,
    start: () => (g, t) => {
      const roll = over(t, 0.3, 1.1) * 41, key = span(t, 2.2, 3), off = over(t, 6, 6.8), k = t < 3.9 ? 0 : t < 4.9 ? 1 : 2, cut = t < 3.9 ? 9 : t < 4.9 ? t - 3.9 : t - 4.9;
      const scene = (n, x, y) => n === 0 ? picture(x, y, t) : n === 1 ? rnd(x >> 1, y + Math.floor(t * 14) >> 1) > 0.985 ? C.white : mix(3520214, 735860, y / H + Math.sin(x * 0.15 + t * 3) * 0.06) : rnd(x, y) > 0.97 ? rnd(y, x + frameOf(t, 4)) > 0.3 ? C.white : C.gold : Math.hypot(x - 92, y - 34) < 15 ? mix(14255195, 8010559, (Math.sin(y * 0.9) + 1) / 2) : 854818;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        if (letterAt(x, y) >= 0) {
          const rim = key > 0 && key < 1 && rnd(x, y) < 0.08;
          g.dot(x, y, rim ? 3458905 : off < 1 && roll > 40 ? g.dark ? 15921906 : 1447446 : g.ink);
          continue;
        }
        if (y >= roll || dither(x, y, off)) continue;
        const d = Math.hypot(x - 37, y - 20) / 82, hit3 = key > d;
        const s = dither(x, y, clamp(cut / 0.3)) ? scene(k, x, y) : scene(Math.max(0, k - 1), x, y);
        g.dot(x, y, hit3 ? s : ((x >> 3) + Math.floor(y / 14)) % 9 === 0 ? 2863182 : 3458905);
      }
      if (roll > 0 && roll < 41) g.rect(0, roll, W, 2, C.grey);
      if (t > 1.3 && t < 2.8) {
        const q = over(t, 1.3, 2);
        g.sprite(["......kk", ".....kkk", "....kkk.", "...wkk..", "..www...", ".www....", "ww......"], 96 - 60 * q, 28 - 15 * q, { k: C.black, w: C.white }, { edge: true });
      }
      if (off > 0.6) g.word((x, y) => dither(x, y, (off - 0.6) * 2.5) ? g.ink : g.get(x, y));
    }
  },
  {
    id: "tracker",
    title: "Tracked",
    tier: "common",
    tools: ["video-studio"],
    about: ["video"],
    seconds: 7,
    best: 0.5,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.7, 0.7), dx = (Math.sin(t * 2.1) * 6 + Math.sin(t * 3.7) * 2.5) * on2, dy = (Math.cos(t * 1.7) * 3 + 2) * on2, s = 1 - (0.16 + 0.05 * Math.sin(t * 1.3)) * on2, a = Math.sin(t * 1.5) * 0.06 * on2, place = (x, y) => {
        const u = (x - 58) * s, v = (y - 20) * s;
        return [58 + u * Math.cos(a) - v * Math.sin(a) + dx, 20 + u * Math.sin(a) + v * Math.cos(a) + dy];
      };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const u = x + 0.5 - 58 - dx, v = y + 0.5 - 20 - dy, U = (u * Math.cos(a) + v * Math.sin(a)) / s + 58, V = (v * Math.cos(a) - u * Math.sin(a)) / s + 20;
        if (letterAt(Math.floor(U), Math.floor(V)) >= 0) g.dot(x, y, g.ink);
      }
      if (on2 < 0.3) return;
      const pts = [[0, 0], [23, 8], [8, 39], [25, 0], [48, 39], [50, 39], [73, 0], [75, 0], [91, 39], [92, 8], [115, 8], [115, 39]];
      pts.forEach(([x, y], k) => {
        if (t < 0.7 + k * 0.09 || t > 6.1) return;
        const c = LAMPS[k % 4];
        for (let q = 1; q < 7; q++) {
          const T = t - q * 0.05, o = stay(T, 0.2, 6.7, 0.7), ex = (Math.sin(T * 2.1) * 6 + Math.sin(T * 3.7) * 2.5) * o - dx, ey = (Math.cos(T * 1.7) * 3 + 2) * o - dy, [X2, Y2] = place(x, y);
          g.dot(X2 + ex, Y2 + ey, c);
        }
        const [X, Y] = place(x, y);
        g.rect(X - 3, Y - 3, 7, 7, (u, v) => Math.round(X) === u || Math.round(Y) === v ? c : g.get(u, v));
        g.rect(X - 1, Y - 1, 3, 3, NONE);
        g.dot(X, Y, c);
      });
      if (t > 2.2 && t < 6.2) {
        const [X, Y] = place(37, 20), z = 13 + Math.sin(t * 5);
        for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          g.rect(X + i * z - (i > 0 ? 5 : 0), Y + j * z * 1.35, 6, 1, C.gold);
          g.rect(X + i * z, Y + j * z * 1.35 - (j > 0 ? 5 : 0), 1, 6, C.gold);
        }
        const [m, n] = place(104, 2);
        tag(g, "HI!", m, n - 2, C.red, 1, back(span(t, 2.6, 2.9)));
      }
    }
  },
  {
    id: "magic-mask",
    title: "Magic mask",
    tier: "common",
    tools: ["video-studio", "image-studio", "studio"],
    about: ["video", "image"],
    seconds: 7,
    best: 0.52,
    start: () => (g, t) => {
      const stroke = span(t, 0.7, 1.4), find = over(t, 1.5, 2.3), end = over(t, 5.9, 6.7), pop = over(t, 2.9, 3.5) * (1 - end), i0 = 1;
      WORD.forEach((l, i) => {
        if (i === i0) return;
        g.letter(i, mix(g.ink, g.faint, pop));
        void l;
      });
      const s = 1 + 0 * pop;
      g.letter(i0, (x, y) => {
        const d = Math.hypot(x - 37, (y - 20) * 0.7) / 17;
        if (pop > 0) return mix(g.ink, hue((x + y) / 70 + t * 0.25, 0.85, 0.58), pop);
        return find > d && t < 2.9 ? mix(g.ink, C.red, 0.6) : g.ink;
      }, { sx: s });
      if (t > 1.5 && end < 0.5) for (let y = 0; y < H; y++) for (let x = 23; x < 51; x++) {
        const l = letterAt(x, y) === 1;
        if (l) continue;
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => letterAt(x + u, y + v) === 1) && find > Math.hypot(x - 37, (y - 20) * 0.7) / 17) g.dot(x, y, (x + y + frameOf(t, 14)) % 6 < 3 ? g.dark ? C.white : C.black : C.gold);
      }
      if (stroke > 0 && t < 1.9) {
        for (let k = 0; k < 30 * stroke; k++) {
          const q = k / 30;
          g.disc(28 + q * 18, 34 - q * 26 + Math.sin(q * 9) * 4, 1.8, C.blue);
        }
        g.disc(28 + stroke * 18, 34 - stroke * 26 + Math.sin(stroke * 9) * 4, 4.5, C.white, 3.4);
      }
      if (pop === 1) for (let k = 0; k < 7; k++) {
        const f = (t * 0.8 + rnd(k)) % 1, a = rnd(k, 3) * TAU, r = 16 + f * 9, q = Math.sin(f * Math.PI) * 2;
        const x = 37 + Math.cos(a) * r, y = 20 + Math.sin(a) * r;
        g.rect(x - q, y, q * 2 + 1, 1, C.gold);
        g.rect(x, y - q, 1, q * 2 + 1, C.gold);
      }
    }
  },
  {
    id: "keyframes",
    title: "Keyframes",
    tier: "common",
    tools: ["video-studio", "studio"],
    about: ["video", "vector"],
    seconds: 7.2,
    best: 0.45,
    start: () => {
      const keys = [[8, 26], [36, 6], [64, 30], [92, 12]], y = (x) => {
        let k = 0;
        while (k < 2 && x > keys[k + 1][0]) k++;
        const p = ease(clamp((x - keys[k][0]) / (keys[k + 1][0] - keys[k][0])));
        return keys[k][1] + (keys[k + 1][1] - keys[k][1]) * p;
      };
      return (g, t) => {
        const on2 = stay(t, 0.2, 6.9, 0.5), x = 8 + span(t, 2.2, 5.7) * 84, v = t > 2.2 && t < 5.9 ? y(x) - 26 : 0, home = over(t, 5.8, 6.4), draw2 = span(t, 0.7, 2) * 86;
        WORD.forEach((_, i) => {
          if (i < 4) g.letter(i, mix(g.ink, g.faint, on2));
        });
        g.letter(4, mix(g.ink, C.gold, on2), { dy: (t > 2.2 ? (t < 5.7 ? v : -14) * (1 - home) : 0) * 0.7, sy: 1 - 0.3 * on2, foot: 1 });
        if (on2 < 0.9) return;
        let last = y(8);
        for (let u = 8; u < 8 + draw2 && u < 92; u++) {
          const w = y(u);
          g.rect(u, Math.min(w, last) - 1, 1, Math.abs(w - last) + 4, NONE);
          g.rect(u, Math.min(w, last), 1, Math.abs(w - last) + 2, u < x && t > 2.2 ? C.gold : C.blue);
          last = w;
        }
        keys.forEach(([a, b], k) => {
          const p = back(span(t, 0.6 + k * 0.4, 0.85 + k * 0.4));
          if (p < 0.1) return;
          if (t > 1.5 && t < 6.2) {
            g.line(a - 9, b + (k % 2 ? 0 : 0), a + 9, b, g.soft);
            for (const d of [-9, 9]) g.disc(a + d, b, 1.4, g.ink);
          }
          for (let j = -4; j <= 4; j++) {
            const w = (5 - Math.abs(j)) * p;
            g.rect(a - w, b + j, w * 2 + 1, 1, NONE);
          }
          for (let j = -3; j <= 3; j++) {
            const w = (3 - Math.abs(j)) * p;
            g.rect(a - w, b + j, w * 2 + 1, 1, Math.abs(x - a) < 5 && t > 2.2 ? C.white : C.red);
          }
        });
        if (t > 2.2 && t < 5.8) {
          g.rect(x, 0, 1, H, g.soft);
        }
      };
    }
  },
  {
    id: "transitions",
    title: "From one clip to the next",
    tier: "common",
    tools: ["video-studio"],
    about: ["video"],
    seconds: 7.4,
    best: 0.42,
    start: () => {
      const c = [C.blue, C.red, C.gold, C.violet, C.green], names = ["DISSOLVE", "WIPE", "SLIDE", "PUSH", "ZOOM", "DISSOLVE"], at = (k) => 0.5 + k * 1.12;
      return (g, t) => {
        const k = clamp(Math.floor((t - 0.5) / 1.12), 0, 5), p = t < 0.5 ? 0 : ease(clamp((t - at(k)) / 0.62)), A = k ? c[k - 1] : g.ink, B2 = k < 5 ? c[k] : g.ink, L2 = (x, y) => letterAt(Math.round(x), Math.round(y)) >= 0;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          let v = NONE;
          const l = L2(x, y);
          if (k === 0 || k === 5) v = l ? dither(x, y, p) ? B2 : A : NONE;
          else if (k === 1) v = l ? x + y * 0.4 < p * 136 ? B2 : A : NONE;
          else if (k === 2) {
            const e = (1 - p) * W;
            v = x >= e ? L2(x - e, y) ? B2 : NONE : l ? A : NONE;
          } else if (k === 3) {
            const e = Math.round((1 - p) * (H + 4));
            v = y >= e ? L2(x, y - e) ? B2 : NONE : L2(x, y + (H + 4 - e)) ? A : NONE;
          } else {
            const s = Math.max(0.02, p), u = (x - 57.5) / s + 57.5, w = (y - 19.5) / s + 19.5, inn = u >= 0 && w >= 0 && u < W && w < H;
            const z = 1 + p * 1.6, a = (x - 57.5) / z + 57.5, b = (y - 19.5) / z + 19.5;
            v = inn && L2(u, w) && u < W - 0.5 && w < H - 0.5 ? B2 : L2(a, b) && !(inn && p > 0.3) ? A : NONE;
          }
          if (v !== NONE) g.dot(x, y, v);
        }
        if (t > at(k) && t < at(k) + 0.95 && t < 6.5) tag(g, names[k], 58, 16, C.black, 1);
      };
    }
  },
  {
    id: "colour-warper",
    title: "Colour warper",
    tier: "common",
    tools: ["video-studio"],
    about: ["video", "image"],
    seconds: 7,
    best: 0.55,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.7, 0.7), pull = stay(t, 1.7, 5.7, 0.8), hx = 40 + Math.sin(t * 1.4) * 5, hy = 20, tx = hx + Math.sin(t * 1.9) * 24 * pull, ty = hy + Math.cos(t * 2.4) * 11 * pull, bend = (x, y) => {
        const d = Math.hypot(x - hx, (y - hy) * 1.4), k = Math.exp(-d * d / 420);
        return [x + (tx - hx) * k, y + (ty - hy) * k];
      };
      g.word((x, y) => {
        const d = Math.hypot(x - tx, (y - ty) * 1.4), k = Math.exp(-d * d / 420), c = hue(x / W + k * (tx - hx) / 90, 0.85, 0.38 + (1 - y / H) * 0.36);
        return dither(x, y, on2) ? c : g.ink;
      });
      if (on2 < 0.7) return;
      const line = g.dark ? 15921906 : 2105376;
      for (let j = 2; j < H; j += 9) for (let x = 0; x < W; x += 1) {
        const [u, v] = bend(x, j);
        g.dot(u, v, line);
      }
      for (let i = 4; i < W; i += 12) for (let y = 0; y < H; y++) {
        const [u, v] = bend(i, y);
        g.dot(u, v, line);
      }
      g.disc(tx, ty, 3.6, C.black);
      g.disc(tx, ty, 2.4, hue(hx / W + (tx - hx) / 90, 0.9, 0.6));
      if (t > 1.2 && t < 6) pointer(g, tx + 1, ty + 1, C.red);
    }
  },
  {
    id: "captions",
    title: "Word by word",
    tier: "common",
    tools: ["video-studio"],
    about: ["video", "text"],
    seconds: 6.8,
    best: 0.5,
    start: () => (g, t) => {
      const words4 = [["THIS", C.white], ["WORD", C.white], ["IS", C.white], ["SO", C.gold], ["COOL", C.green]], k = Math.floor((t - 0.7) / 0.98), on2 = stay(t, 0.2, 6.4, 0.4), f = (t - 0.7) % 0.98 / 0.98;
      g.word(mix(g.ink, g.faint, on2 * 0.85));
      if (on2 > 0.5) {
        for (let x = 0; x < W; x += 3) {
          const h = 1 + Math.abs(Math.sin(x * 0.5 + t * 9) * Math.sin(x * 0.21 - t * 5)) * 4 * (f < 0.6 ? 1 : 0.3);
          g.rect(x, 39 - h, 2, h, x / W < (t - 0.7) / 4.9 ? C.blue : g.soft);
        }
      }
      if (t < 0.7 || k > 4) return;
      const [s, c] = words4[k], pop = back(clamp(f / 0.22)), sc = s.length > 3 ? 4 : 5, w = textWidth(s, sc), tilt = (k % 2 ? 1 : -1) * 0.06;
      const fake = [];
      text({ rect: (x, y, u, v) => fake.push([x, y, u, v]) }, s, 0, 0, 0, sc);
      for (const pass of [2, 0]) for (const [x, y, u, v] of fake) for (let j = -pass; j < v + pass; j++) for (let i = -pass; i < u + pass; i++) {
        const X = (x + i - w / 2) * pop, Y = (y + j - sc * 2.5) * pop;
        g.rect(58 + X * Math.cos(tilt) - Y * Math.sin(tilt), 17 + X * Math.sin(tilt) + Y * Math.cos(tilt), 1.6, 1.6, pass ? C.black : c);
      }
    }
  },
  {
    id: "speed-ramp",
    title: "Slow, slower, fast",
    tier: "common",
    tools: ["video-studio"],
    about: ["video"],
    seconds: 7,
    best: 0.5,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.8, 0.4), slow = t < 4, T = t < 1 ? 0 : slow ? (t - 1) * 0.33 : 1 + (t - 4) * 1.6, f = T % 1, hops = f * 2 % 1, x = 6 + f * 104, y = 31 - Math.sin(hops * Math.PI) * 22, k = slow ? 1 : 0.38;
      g.word(mix(g.ink, g.faint, on2 * 0.7));
      if (on2 < 0.8) return;
      if (t > 1 && t < 6.6) {
        for (let q = 6; q > 0; q--) {
          const F = f - q * (slow ? 9e-3 : 0.035);
          if (F < 0) continue;
          const h = F * 2 % 1;
          g.disc(6 + F * 104, 31 - Math.sin(h * Math.PI) * 22, 4 - q * 0.45, mix(C.red, g.dark ? 2434341 : 16777215, q / 7));
        }
        g.disc(x, y, 5, NONE);
        g.disc(x, y, 4, C.red);
        g.rect(x - 2, y - 2, 2, 2, C.white);
      }
      const w = 112 * (k + (1 - k) * (t < 4 ? 1 : 1 - over(t, 4, 4.3)));
      g.rect(1, 35, 114, 5, NONE);
      g.rect(2, 36, w, 3, slow ? C.blue : C.gold);
      for (let u = 5; u < w; u += slow ? 9 : 4) g.rect(2 + u, 36, 1, 3, C.black);
      if (t > 1) tag(g, slow ? "25%" : "400%", 100, 1, slow ? C.blue : C.gold, 1);
    }
  },
  films("campfire", "Campfire", "video-studio", 0.55, (g, t, k) => {
    const up = k * Math.min(1, clamp((t - 0.8) / 0.6)) * (1 - over(t, 4.8, 5.5)), heat2 = (x, y) => {
      const n = sin(x * 0.21 + t * 5) + sin(x * 0.37 - t * 7.3) * 0.7 + sin(x * 0.11 + t * 3.1) * 0.9 + sin(x * 0.83 + t * 11) * 0.35, h = (15 + n * 4.6) * up * (0.72 + 0.28 * sin(clamp(x / W) * Math.PI));
      return h > 0.5 ? 1 - (22 - y) / h : -1;
    };
    low(g, k, 0.52, (x, y) => mix(g.ink, mix(2758418, rnd(x >> 1, (y >> 1) + frameOf(t, 5)) > 0.72 ? C.orange : 9316880, clamp(1.1 - (y - 19) / 13) * up), k));
    if (up < 0.05) return;
    for (let x = 0; x < W; x++) for (let y = 0; y < 22; y++) {
      const v = heat2(x + sin(y * 0.5 + t * 9) * 1.6, y);
      if (v <= 0) continue;
      g.dot(x, y, v > 0.78 ? 16774064 : v > 0.52 ? C.gold : v > 0.26 ? C.orange : C.red);
    }
    for (let q = 0; q < 22; q++) {
      const f = (t * (0.7 + rnd(q) * 0.7) + rnd(q, 3)) % 1, x = rnd(q, Math.floor(t * (0.7 + rnd(q) * 0.7) + rnd(q, 3)) + 1) * W + sin(f * 9 + q) * 4;
      if (up > 0.5) g.rect(x, 20 - f * 22, 1 + +(f < 0.3), 1 + +(f < 0.3), f < 0.4 ? C.gold : f < 0.75 ? C.orange : C.red);
    }
  }),
  films("fire-tornado", "The tornado", "video-studio", 0.5, (g, t, k) => {
    const p = clamp((t - 0.6) / 4.4), cx = -26 + p * 168;
    WORD.forEach((_, i) => {
      const m = mid(i), d = cx - m, near2 = Math.exp(-((d / 17) ** 2)), gone = clamp((d + 6) / 24) * (1 - over(t, 4.9 + i * 0.06, 5.5 + i * 0.06)) * +(t < 5.8);
      if (near2 > 0.05 && d < 10) {
        turned(g, i, sin(t * 14 + i) * 0.5 * near2, mix(g.ink, C.orange, near2 * 0.8), { dx: d * near2 * 0.3, dy: -near2 * 14 });
      } else {
        const land = clamp((d - 10) / 22);
        g.letter(i, mix(mix(g.ink, C.red, gone * 0.75), g.ink, over(t, 4.6, 5.6)), { dy: land < 1 && d > 0 ? -(1 - land) * 9 * near2 * 2 : 0 });
      }
    });
    if (k < 0.2) return;
    for (let y = 0; y < H; y++) {
      const u = 1 - y / H, w = 2.5 + u * u * 20, X = cx + sin(t * 4 + u * 4) * 5 * (1 - u * 0.4);
      for (let x = Math.floor(X - w); x <= X + w; x++) {
        const a = (x - X) / w, s = (Math.asin(clamp(a, -1, 1)) / TAU * 5 + u * 3.2 - t * 3.4) % 1, q = (s % 1 + 1) % 1;
        if (q > 0.72 && !dither(x, y, 0.5)) continue;
        if (Math.abs(a) > 0.86 && dither(x, y, 0.4)) continue;
        g.dot(x, y, q < 0.2 ? 16774064 : q < 0.42 ? C.gold : q < 0.62 ? C.orange : q < 0.72 ? C.red : 4857880);
      }
    }
    for (let q = 0; q < 16; q++) {
      const a = t * (5 + rnd(q) * 4) + q * 2, u = rnd(q, 2), r = 6 + u * 24;
      g.rect(cx + Math.cos(a) * r, 38 - u * 36 + sin(a) * 3, 2, 1 + q % 2, q % 3 ? C.orange : g.dark ? 9279392 : 4870746);
    }
  }),
  films("nailed-to-the-road", "It stays on the road", "video-studio", 0.55, (g, t, k) => {
    const hz = 13, go = Math.max(0, t - 0.8) * 1.15;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!dither(x, y, k)) {
        if (letterAt(x, y) >= 0) g.dot(x, y, g.ink);
        continue;
      }
      if (y < hz) {
        const hill = hz - 3 - sin(x * 0.07 + 1) * 3 - sin(x * 0.17) * 1.4;
        g.dot(x, y, y > hill ? 5078876 : mix(9425138, 15267583, y / hz));
        continue;
      }
      const z = 9 / (y - hz + 0.6), u = (x - 58) * z / 9, side = Math.abs(u), v = z + go * 1.6;
      const c = side > 5.4 ? Math.floor(v * 2.2) % 2 ? 4165455 : 4694104 : side > 5 ? C.white : side < 0.2 && Math.floor(v * 2) % 2 ? C.white : 4869975;
      g.dot(x, y, c);
    }
    if (k < 0.95) return;
    for (let q = 0; q < 34; q++) {
      const v0 = q * 0.19, z = ((v0 - go * 1.6) % 6.4 + 6.4) % 6.4, u = (rnd(q) - 0.5) * 15;
      if (z < 0.32 || z > 5) continue;
      const y = hz - 0.6 + 9 / z, x = 58 + u * 9 / z;
      if (y > H || Math.abs(u) < 2.6) continue;
      const c = q % 5 ? C.leaf : C.gold;
      g.rect(x - 1, y, 3, 1, c);
      g.rect(x, y - 1, 1, 3, c);
    }
    const T = (t - 1) % 2.3, n = Math.floor((t - 1) / 2.3);
    if (t > 1 && n < 2 && T < 2.15) {
      const z = Math.max(0.24, 3.5 - T * 1.15 * 1.6 * 0.92), s = 9 / z, w = 7.4 * s / 1.5, h = w * 0.345, foot2 = hz - 0.6 + s;
      for (const [d, c] of [[1.5, 1118481], [0, n ? C.gold : C.red]]) for (let y = Math.floor(foot2 - h); y <= foot2; y++) for (let x = Math.floor(58 - w / 2); x < 58 + w / 2; x++) if (letterAt(Math.floor((x - 58 + w / 2) / w * W), Math.floor((y - foot2 + h) / h * H)) >= 0) g.dot(x + d, y + d * 0.6, c);
    }
  }),
  films("boom-then-smoke", "A flash, then smoke", "video-studio", 0.5, (g, t, k) => {
    const T = t - 1.9, back2 = over(t, 4.3, 5.4);
    if (T < 0) {
      g.word();
      if (k < 0.3) return;
      const f = clamp((t - 0.4) / 1.5);
      g.disc(58, 26, 11, NONE);
      g.disc(58, 26, 10, 1776418);
      g.disc(54, 22, 2.4, C.white);
      g.rect(54, 13, 8, 5, NONE);
      g.rect(55, 14, 6, 4, 4869975);
      for (let q = 0; q < 1 - f; q += 0.015) g.rect(58 + 34 * q, 14 - 12 * q ** 2, 2, 2, C.tan);
      const ex = 58 + 34 * (1 - f), ey = 14 - 12 * (1 - f) ** 2;
      for (let q = 0; q < 7; q++) {
        const a = rnd(q, frameOf(t, 20)) * TAU, r = 1 + rnd(frameOf(t, 20), q) * 4;
        g.rect(ex + Math.cos(a) * r, ey + sin(a) * r, 1, 1, q % 2 ? C.gold : C.white);
      }
      g.rect(ex, ey, 2, 2, C.orange);
      return;
    }
    if (T < 0.1) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) g.dot(x, y, 16776168);
      return;
    }
    g.word((x, y) => {
      const d = Math.hypot(x - 58, y - 20), hot = clamp(1.4 - T * 0.9 - d / 90);
      return mix(mix(g.ink, 3351068, clamp(1 - T * 0.3) * (1 - back2)), C.orange, hot * (1 - back2));
    });
    for (let q = 0; q < 30; q++) {
      const a = q / 30 * TAU + rnd(q), sp = 14 + rnd(q, 2) * 44, e = 1 - Math.exp(-T * 2.6), x = 58 + Math.cos(a) * sp * e * 1.15, y = 22 + sin(a) * sp * 0.42 * e - T * T * 1.4 - T * 2, r = (4 + rnd(q, 3) * 5) * Math.min(1, T * 6) * clamp(1.25 - T / 3), h = T * 1.1 + rnd(q, 5) * 0.5;
      if (r < 0.6) continue;
      const c = h < 0.35 ? 16774064 : h < 0.6 ? C.gold : h < 0.9 ? C.orange : h < 1.2 ? C.red : mix(3814454, g.dark ? 7038568 : 9407116, clamp(h - 1.2));
      g.disc(x, y, r, (u, v) => T > 1.5 && dither(Math.floor(u), Math.floor(v), clamp((T - 1.5) / 1.2)) ? g.get(Math.floor(u), Math.floor(v)) : u - x + (v - y) < -r * 0.5 ? mix(c, C.white, 0.22) : c);
    }
    for (let q = 0; q < 18; q++) {
      const a = rnd(q, 8) * TAU, x = 58 + Math.cos(a) * T * 70, y = 20 + sin(a) * T * 34 + T * T * 26;
      if (T < 1.2) g.rect(x, y, 2, 2, q % 2 ? 1776418 : C.orange);
    }
  })
];

// ../../../../../home/claude/look/preview.ts
init_sound();

// ../../../../../home/claude/tools/src/app/pixels/edit-office.ts
var words = actsAbout("text", "pdf");
var sheet3 = actsAbout("number");
var decks = actsAbout("text", "image");
var OFFICE = [
  words("the-heading-stands-up", "The heading stands up", "document-studio", 0.75, (g, t, k) => {
    back_(g, k, 0.84);
    const p = back(clamp((t - 0.35) / 0.45)) * (1 - over(t, 5.1, 5.6)), y0 = (1 - p) * 44;
    if (p < 0.03) return;
    g.rect(17, y0, 82, 40, NONE);
    g.rect(18, y0 + 1, 80, 39, C.white);
    g.frame(18, y0 + 1, 80, 40, 13226456);
    const sel = clamp((t - 1.1) / 0.8), z = back(clamp((t - 2.5) / 0.4)), big = t > 2.5;
    for (let r = 0; r < 6; r++) g.rect(24, y0 + 20 + r * 3 - (1 - (big ? Math.min(1, z) : 0)) * 6, [66, 60, 68, 54, 64, 30][r], 1, 11910854);
    if (!big) {
      if (t < 2.5) g.rect(23, y0 + 6, sel * 23, 7, 12575743);
      text(g, "TOOLS", 24, y0 + 7, 3355443);
    } else {
      const w = textWidth("TOOLS", 2) * z;
      small(g, 24, y0 + 4, w, 13 * z, C.blue);
      g.rect(24, y0 + 18, w, 1, C.sky);
    }
    if (t > 0.9 && t < 2.6) pointer(g, 22 + sel * 24, y0 + 9 - Math.abs(sin(t * 2)) * 0, C.red);
    if (t > 2.1 && t < 3) {
      const q = back(clamp((t - 2.1) / 0.25)) * (1 - over(t, 2.7, 3));
      if (q > 0.1) {
        g.rect(56, y0 + 1, 22 * q, 12, NONE);
        g.rect(57, y0 + 2, 20 * q, 10, t > 2.45 ? C.orange : 3818059);
        if (q > 0.8) text(g, "H1", 63, y0 + 4, C.white);
      }
    }
  }),
  words("over-the-page", "Over the page", "document-studio", 0.7, (g, t, k) => {
    back_(g, k, 0.84);
    const p = back(clamp((t - 0.3) / 0.4)) * (1 - over(t, 5.1, 5.6)), y0 = (1 - p) * 44, two = back(clamp((t - 2.5) / 0.4));
    if (p < 0.03) return;
    const n = clamp((t - 0.8) / 3.6) * 22, L2 = (r) => 24 + Math.floor(rnd(r, 7) * 8);
    const pg = (x, y) => {
      g.rect(x - 1, y - 1, 42, 42, NONE);
      g.rect(x, y, 40, 40, C.white);
      g.frame(x, y, 40, 41, 13226456);
    };
    const x1 = 38 - two * 20;
    if (two > 0.02) {
      pg(x1 + 44, y0 + (1 - Math.min(1, two)) * 42);
    }
    pg(x1, y0);
    const paint = (r, x, y) => {
      const f = clamp(n - r);
      if (f <= 0) return;
      const w = L2(r) * f;
      for (let u = 0; u < w; u += 1) if (rnd(Math.floor(u / 1), r) > 0.16) g.dot(x + 4 + u, y, r === 0 ? C.blue : 5923949);
      if (f < 1) g.rect(x + 5 + w, y - 2, 1, 5, C.red);
    };
    for (let r = 0; r < 22; r++) {
      const on1 = r < 11;
      if (on1) paint(r, x1, y0 + 5 + r * 3);
      else if (two > 0.9) paint(r, x1 + 44, y0 + 5 + (r - 11) * 3);
    }
    if (n > 11 && n < 13.5) {
      const f = (n - 11) / 2.5;
      for (let q = 0; q < 6; q++) {
        const u = clamp(f * 1.4 - q * 0.07);
        if (u > 0 && u < 1) g.rect(x1 + 20 + u * 36, y0 + 34 - sin(u * Math.PI) * 12 - u * 28, 3, 2, C.orange);
      }
    }
  }),
  words("chapter-three", "Straight to chapter three", "document-studio", 0.3, (g, t, k) => {
    back_(g, k, 0.84);
    const p = back(clamp((t - 0.3) / 0.4)) * (1 - over(t, 5.1, 5.6)), y0 = (1 - p) * 44;
    if (p < 0.03) return;
    const go = over(t, 2.3, 3.3), cs = [C.orange, C.green, C.violet];
    g.rect(12, y0, 30, 40, NONE);
    g.rect(13, y0 + 1, 28, 38, g.dark ? 14936300 : 15856886);
    [0, 1, 2].forEach((n) => {
      const y = y0 + 6 + n * 11, on2 = n === 2 && t > 2.1;
      if (on2) g.rect(14, y - 2, 26, 8, C.sky);
      text(g, String(n + 1), 16, y - 1, cs[n]);
      g.rect(22, y, 15, 2, on2 ? 2236962 : 8029583);
      g.rect(22, y + 4, 9, 1, 11910854);
    });
    g.rect(46, y0, 58, 40, NONE);
    g.rect(47, y0 + 1, 56, 38, C.white);
    g.frame(47, y0 + 1, 56, 38, 13226456);
    const off = go * 80;
    for (let v = 0; v < 38; v++) {
      const Y = v + off, n = Math.floor(Y / 40), q = Math.floor(Y % 40), blur = go > 0.05 && go < 0.95;
      for (let u = 0; u < 56; u++) {
        let c = NONE;
        if (q > 3 && q < 9 && u > 4 && u < 30) c = cs[n];
        else if (q > 12 && q % 4 === 0 && u > 4 && u < 48 - rnd(q, n) * 14) c = 11121855;
        if (c !== NONE && (!blur || (u + v) % 2)) g.dot(47 + u, y0 + 1 + v, c);
      }
    }
    if (t > 3.3) text(g, "3", 82, y0 + 4, C.violet, 1);
    if (t > 1 && t < 2.9) {
      const m = over(t, 1.1, 1.9);
      pointer(g, 66 - m * 38, 8 + m * 21 + y0, C.red);
      if (t > 2 && t < 2.25) for (const [a, b] of [[22, 26], [38, 25], [40, 36]]) g.rect(a, b, 2, 2, C.gold);
    }
  }),
  sheet3("drag-the-corner", "Drag the corner", "sheet-studio", 0.7, (g, t, k) => {
    back_(g, k, 0.84);
    if (k < 0.5) return;
    const n = clamp((t - 1.5) / 2.2) * 7, end = into(clamp((t - 5) / 0.45)) * 46, cw = 13;
    const X = (c) => 6 + c * cw;
    g.rect(5, 7 + end, cw * 8 + 2, 26, NONE);
    g.rect(6, 8 + end, cw * 8, 24, C.white);
    for (let c = 0; c <= 8; c++) g.rect(X(c), 8 + end, 1, 24, 13226456);
    for (const y of [8, 16, 31]) g.rect(6, y + end, cw * 8, 1, 13226456);
    g.rect(6, 8 + end, cw * 8, 8, 14939368);
    for (let c = 0; c < 8; c++) {
      text(g, "ABCDEFGH"[c], X(c) + 5, 10 + end, 5016162);
      if (c === 0 || c <= n) {
        const f = c === 0 ? 1 : back(clamp((n - c) * 2.5));
        if (f > 0.2) text(g, String((c + 1) ** 2), X(c) + 7 - textWidth(String((c + 1) ** 2)) / 2, 21 + end - (1 - f) * 6, c ? C.green : 2236962);
      }
    }
    const w = cw + (t > 1.5 ? n * cw : 0);
    g.frame(6, 16, w + 1, 16, C.green);
    g.frame(7, 17, w - 1, 14, C.green);
    g.rect(6 + w - 3, 29, 6, 6, C.white);
    g.rect(6 + w - 2, 30, 4, 4, C.green);
    if (t > 0.8 && t < 4.6) {
      const m = over(t, 0.8, 1.4), off = over(t, 4, 4.6);
      pointer(g, 6 + w + (1 - m) * 40, 31 - (1 - m) * 20 + off * 14, C.red);
    }
  }),
  sheet3("in-order-of-height", "In order of height", "sheet-studio", 0.85, (g, t, k) => {
    back_(g, k, 0.84);
    if (k < 0.5) return;
    const hs = [20, 9, 27, 14, 32, 23], cs = [C.red, C.gold, C.green, C.blue, C.violet, C.orange], order = [0, 1, 2, 3, 4, 5], pos = [...order], T = clamp((t - 1.3) / 2.5);
    const swaps = [], a = [...order];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5 - i; j++) if (hs[a[j]] > hs[a[j + 1]]) {
      swaps.push([a[j], a[j + 1]]);
      [a[j], a[j + 1]] = [a[j + 1], a[j]];
    }
    const s = T * swaps.length, jump = [0, 0, 0, 0, 0, 0];
    swaps.forEach(([p, q], i) => {
      const f = ease(clamp(s - i));
      if (f <= 0) return;
      pos[p] += f;
      pos[q] -= f;
      if (f < 1) {
        jump[p] = sin(f * Math.PI) * 5;
      }
    });
    const out_ = into(clamp((t - 5) / 0.5)) * 46;
    order.forEach((n) => {
      const up = back(clamp((t - 0.35 - n * 0.07) / 0.35)), x = 14 + pos[n] * 17.6, h = hs[n], y = 40 - h * up - jump[n] + out_ - (T === 1 && t < 4.9 ? Math.abs(sin((t - 3.8) * 8 - pos[n] * 0.7)) * 3 * Math.exp(-(t - 3.8)) : 0);
      g.rect(x - 7, y - 1, 15, h + 2, NONE);
      g.rect(x - 6, y, 13, h, cs[n]);
      for (const q of [-3, 3]) {
        g.rect(x + q - 1, y + 2, 4, 4, C.white);
        g.rect(x + q - 1 + (jump[n] ? 2 : 1), y + 3, 2, 2, 2236962);
      }
      if (T === 1) g.rect(x - 2, y + 7, 5, 1, 2236962);
    });
  }),
  sheet3("only-the-red-ones", "Only the red ones", "sheet-studio", 0.6, (g, t, k) => {
    back_(g, k, 0.84);
    if (k < 0.5) return;
    const end = into(clamp((t - 5.1) / 0.4)) * 46, red = (n) => n % 3 === 1;
    for (let n = 0; n < 24; n++) {
      const T = t - 0.5 - n * 0.13;
      if (T < 0) continue;
      const x0 = 24 + n * 37 % 68, land = 17 - n % 2 * 0, f = clamp(T / 0.35), r = red(n);
      let x = x0, y = -4 + f * f * (land + 1);
      if (f === 1) {
        const q = T - 0.35;
        if (r) {
          x = x0 + (58 - x0) * clamp(q / 0.6) * 0.35;
          y = land + (q > 0.1 ? (q - 0.1) ** 2 * 90 : 0);
          const fl = 36 - Math.floor(n / 3 / 5) * 5;
          if (y > fl) {
            y = fl;
            x = 38 + Math.floor(n / 3) % 5 * 10 + Math.floor(n / 3 / 5) % 2 * 5;
          }
        } else {
          const d = x0 < 58 ? -1 : 1;
          x = x0 + d * (q * 46 + sin(t * 20 + n) * 0.6);
          y = land - Math.abs(sin(q * 7)) * 5 + (Math.abs(x - 58) > 42 ? (Math.abs(x - 58) - 42) ** 1.5 * 0.6 : 0);
        }
      }
      if (x < -4 || x > W + 4 || y > 46) continue;
      g.disc(x, y + end, 4, NONE);
      g.disc(x, y + end, 3, r ? C.red : [C.blue, C.leaf][n % 2]);
      g.dot(x - 1, y - 1 + end, C.white);
    }
    const sh = sin(t * 18) * (t < 4.4 ? 1.4 : 0);
    g.rect(15 + sh, 20 + end, 86, 5, NONE);
    for (let x = 16; x < 100; x++) if (x % 9 > 3) g.rect(x + sh, 21 + end, 1, 3, C.gold);
    g.rect(16 + sh, 21 + end, 84, 1, C.gold);
    g.rect(28, 38 + end, 60, 2, NONE);
    g.rect(29, 39 + end, 58, 1, C.brown);
  }),
  sheet3("frozen-row", "The top row is frozen", "sheet-studio", 0.6, (g, t, k) => {
    const roll = Math.max(0, over(t, 1.8, 4.6)) * 64, ice = over(t, 0.8, 1.5) * (1 - over(t, 5, 5.5));
    g.word((x, y) => {
      if (y < 13) return mix(g.ink, mix(C.sky, C.white, (x + y) % 11 < 2 ? 0.7 : 0.15), ice);
      const r = Math.floor((y - 13 + roll) / 7), l = (y - 13 + roll) % 7 < 1 || x % 13 === 12;
      return mix(g.ink, l ? page(g) : mix(hue((r * 0.13 + 0.02) % 1), g.ink, 0.2), k);
    });
    if (ice > 0.5) {
      for (let x = 0; x < W; x++) {
        const h = letterAt(x, 12) >= 0 ? 1 + Math.max(0, sin(x * 0.9) * 2.4 + sin(x * 0.37) * 2.6) : 0;
        if (h) g.rect(x, 12, 1, h * clamp(ice * 2 - 1), x % 3 ? C.sky : C.white);
      }
      for (let q = 0; q < 5; q++) if ((t * 1.3 + q * 0.2) % 1 < 0.3) {
        const x = 10 + q * 24, y = 4 + q % 2 * 3;
        g.rect(x - 1, y, 3, 1, C.white);
        g.rect(x, y - 1, 1, 3, C.white);
      }
      g.sprite(["..kkkk..", ".kkkkkk.", ".kwkkwk.", ".kwoowk.", "kkwwwwkk", "kwwwwwwk", ".wwwwww.", "..o..o.."], 54, 3 - +(sin(t * 7) > 0.3) * 2, { k: 2106923, w: C.white, o: C.orange }, { edge: true, scale: 1 });
    }
  }),
  sheet3("hot-ones-light-up", "The hot ones light up", "sheet-studio", 0.7, (g, t, k) => {
    const V = (c, r) => rnd(c * 3 + 1, r * 5 + 2), n = clamp((t - 1) / 2.4) * 15;
    bent(g, (x, y) => {
      const c = Math.floor(x / 9), r = Math.floor(y / 8);
      if (k > 0.4 && (x % 9 === 8 || y % 8 === 7)) return null;
      const v = V(c, r), on2 = c + r < n, glow = v > 0.72 ? 0.5 + 0.5 * sin(t * 6 + c) : 0;
      return [x, y, mix(g.ink, on2 ? v > 0.72 ? mix(C.red, C.gold, glow * 0.6) : v > 0.45 ? C.orange : v > 0.25 ? 16767392 : C.sky : g.faint, k)];
    });
    if (k < 0.9) return;
    for (let c = 0; c < 13; c++) for (let r = 0; r < 5; r++) if (V(c, r) > 0.72 && c + r < n && letterAt(c * 9 + 4, r * 8 + 3) >= 0) for (let q = 0; q < 3; q++) {
      const f = (t * 1.5 + q / 3 + c * 0.17) % 1;
      g.rect(c * 9 + 3 + sin(f * 6 + c) * 2, r * 8 + 1 - f * 8, 2 - +(f > 0.6), 2 - +(f > 0.6), f < 0.4 ? C.gold : f < 0.75 ? C.orange : C.red);
    }
  }),
  decks("cat-and-the-dot", "The red dot", "slides-studio", 0.55, (g, t, k) => {
    low(g, k, 0.52);
    if (k < 0.9) return;
    const spot = (T) => {
      const s2 = [[20, 12], [88, 8], [52, 15], [104, 13], [30, 6], [70, 14], [70, 14]], u = Math.max(0, (T - 0.8) / 0.75), i = Math.min(5, Math.floor(u)), f = ease(clamp((u - i) * 2.4));
      return [s2[i][0] + (s2[i + 1][0] - s2[i][0]) * f + sin(T * 9) * 1.5, s2[i][1] + (s2[i + 1][1] - s2[i][1]) * f];
    };
    const [dx, dy] = spot(t), [ax] = spot(t - 0.28), [bx] = spot(t - 0.24), v = bx - ax, dir = v < -0.4 ? -1 : v > 0.4 ? 1 : dx < ax ? -1 : 1, run2 = Math.abs(v) > 0.5, x = ax - dir * 8, y = run2 ? 9 - Math.abs(sin(t * 16)) * 3 : 10, s = run2 ? frameOf(t, 12) % 2 ? ["..........o.o.", "oo........ooo.", "..oooooooooko.", "..ooowwoooooo.", ".o.........oo.", "o............o"] : [".o........o.o.", ".o........ooo.", "..ooooooooooko", "..ooowwooooooo", "...o.o..oo....", "...o.o..o.o..."] : [`${frameOf(t, 5) % 2 ? "o." : ".o"}........o.o.`, ".o........ooo.", ".o......ookoko", "..oooooooooooo", "..ooowwooooo..", "..oo.oo.oo.oo."];
    const flip = dir < 0 ? s.map((r) => [...r].reverse().join("")) : s;
    g.sprite(flip, x - 11, y - 3, { o: g.dark ? 10134443 : 5923949, w: C.white, k: C.leaf }, { edge: true, scale: 1.7 });
    g.disc(dx, dy, 3.4, NONE);
    g.disc(dx, dy, 2.4, mix(C.red, page(g), 0.45));
    g.disc(dx, dy, 1.4, C.red);
    g.dot(dx, dy, C.white);
  }),
  decks("every-which-way", "Every which way", "slides-studio", 0.3, (g, t, k) => {
    const cs = [C.orange, C.blue, C.violet, C.green, C.orange], u = Math.max(0, (t - 0.8) / 1.1), n = Math.min(4, Math.floor(u)), f = n >= 4 ? 0 : ease(clamp((u - n) / 0.7));
    g.word((x, y) => {
      let b = false;
      if (n === 0) b = x < f * (W + 2);
      else if (n === 1) b = Math.hypot(x - 58, y - 20) < f * 64;
      else if (n === 2) b = x % 12 < f * 12.5;
      else if (n === 3) b = ((x >> 3) + (y >> 3)) % 2 ? f > (1 - y / H) * 0.5 : f > 0.4 + x / W * 0.5;
      const c = cs[b ? Math.min(4, n + 1) : n], pic = Math.hypot(x % 24 - 12, y - 20) < 4;
      return mix(g.ink, mix(c, C.white, pic ? 0.5 : (x + y) % 16 < 1 ? 0.2 : 0), k);
    });
    if (k > 0.8 && f > 0 && f < 1) {
      if (n === 0) {
        g.rect(f * (W + 2) - 1, 0, 3, H, NONE);
        g.rect(f * (W + 2), 0, 1, H, C.white);
      }
      if (n === 1) for (let a = 0; a < 90; a++) {
        const r = f * 64;
        g.rect(58 + Math.cos(a / 90 * TAU) * r, 20 + sin(a / 90 * TAU) * r, 2, 2, C.white);
      }
    }
  }),
  decks("making-an-entrance", "Making an entrance", "slides-studio", 0.55, (g, t, k) => {
    if (k <= 0) return g.word();
    const gone = clamp((t - 0.3) / 0.45);
    WORD.forEach((w, i) => {
      const cs = [C.red, C.gold, C.blue, C.green, C.violet], T = t - 1 - i * 0.42, f = clamp(T / 0.5), done = over(t, 4.6, 5.6), c = mix(cs[i], g.ink, done);
      if (T < 0) {
        if (gone < 1) g.letter(i, mix(g.ink, g.faint, gone), { dy: into(gone) * 46, dx: 0 });
        return;
      }
      if (i === 0) g.letter(i, c, { dx: (1 - back(f)) * -40 });
      else if (i === 1) {
        const b = f < 0.5 ? -46 * (1 - (f * 2) ** 2) : -Math.abs(sin((f - 0.5) * 2 * Math.PI)) * 7;
        g.letter(i, c, { dy: b });
      } else if (i === 2) turned(g, i, (1 - ease(f)) * TAU, c, { s: Math.max(0.05, ease(f)) });
      else if (i === 3) g.letter(i, c, { sy: Math.max(0.05, back(f)), foot: 1 });
      else g.letter(i, c, { sx: Math.max(0.06, Math.abs(Math.cos((1 - ease(f)) * Math.PI * 1.5))) });
      if (f < 1 && f > 0.4) for (let q = 0; q < 5; q++) g.rect(w.x + rnd(q, i) * w.w, 36 - rnd(q, frameOf(t)) * 10, 2, 2, C.white);
    });
  })
];

// ../../../../../home/claude/tools/src/app/pixels/everyday.ts
var MARKER = [".......bbb", "......bbbb", ".....bbbbb", "....bbbbb.", "...kbbbb..", "..kkkbb...", "..kkkk....", ".yykk.....", "yyyy......", "yy........"];
var SCISSORS = [
  [".......rrr..", "......r...r.", "kk....r...r.", ".kkkk..rrr..", "...kkkkk....", "....kkkk....", "...kkkkk....", ".kkkk..rrr..", "kk....r...r.", "......r...r.", ".......rrr.."],
  ["............", ".......rrr..", "......r...r.", "......r...r.", "kkkkkk.rrr..", "....kkkk....", "kkkkkk.rrr..", "......r...r.", "......r...r.", ".......rrr..", "............"]
];
var BRACE = ["...ooo", "..oooo", ".ooo..", ".oo...", ".oo...", ".oo...", ".oo...", ".ooo..", "..oo..", "oooo..", "ooo...", "oooo..", "..oo..", ".ooo..", ".oo...", ".oo...", ".oo...", ".oo...", ".ooo..", "..oooo", "...ooo"];
var NOTE = ["..ooo", "..o.o", "..o..", "..o..", "ooo..", "ooo.."];
var NOTES = ["..ooooo", "..o...o", "..o...o", "..o...o", "ooo.ooo", "ooo.ooo"];
var LOCK = ["...kkkk...", "..k....k..", "..k....k..", "..k....k..", "oooooooooo", "oooooooooo", "oooo..oooo", "oooo..oooo", "ooooo.oooo", "oooooooooo", "oooooooooo"];
var TOMATO = ["....gg.gg....", ".....ggg.....", "...rrgggrr...", "..rrrrgrrrr..", ".rwwrrrrrrrr.", ".rwrrrrrrrrr.", ".rrrrrrrrrrr.", ".rrrrrrrrrrr.", "..rrrrrrrrd..", "...rrrrrdd...", ".....ddd....."];
var turned2 = (s, q) => {
  const n = Math.max(s.length, s[0].length), at = (x, y) => s[y]?.[x] ?? ".";
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_2, x) => q === 0 ? at(x, y) : q === 1 ? at(y, n - 1 - x) : q === 2 ? at(n - 1 - x, n - 1 - y) : at(n - 1 - y, x)).join(""));
};
var MORSE = (() => {
  const beats = [];
  let at = 0;
  ["-", "---", "---", ".-..", "..."].forEach((code, i) => {
    for (const c of code) {
      const n = c === "-" ? 3 : 1;
      beats.push([i, at, at + n]);
      at += n + 1;
    }
    at += 2;
  });
  return beats;
})();
var EVERYDAY = [
  {
    id: "highlighter",
    title: "Highlighter",
    tier: "common",
    tools: ["highlight-pdf"],
    about: ["pdf", "text"],
    seconds: 4.6,
    start: () => (g, t) => {
      const lines = [[2, 0.3, 1.2], [21, 1.5, 2.4]], gone = span(t, 3.4, 4.3), ends = lines.map(([, a, b]) => ease(span(t, a, b)) * (W + 8) - 4);
      const under = (x, y) => lines.some(([top], k) => y >= top && y < top + 17 && x <= ends[k] - (y & 1)) && !dither(x, y, gone);
      g.rect(0, 0, W, 40, (x, y) => under(x, y) ? C.gold : NONE);
      g.word((x, y) => under(x, y) ? C.black : g.ink);
      lines.forEach(([top, a, b], k) => {
        if (t > a - 0.15 && t < b + 0.15) g.sprite(MARKER, ends[k] - 1, top + 5, { b: C.blue, k: g.soft, y: C.yellow }, { edge: true });
      });
    }
  },
  {
    id: "scanner",
    title: "Scanner",
    tier: "common",
    tools: ["scan-to-pdf"],
    about: ["pdf", "image", "text"],
    seconds: 4,
    start: () => (g, t) => {
      const there = ease(span(t, 0.2, 1.8)) * (W + 40) - 20, again = ease(span(t, 2.1, 3.7)) * (W + 40) - 20, bar = t < 1.95 ? there : W - again;
      g.word((x, y) => {
        const near2 = 1 - Math.abs(x - bar) / 16;
        return near2 > 0 && dither(x, y, near2) ? C.blue : x < bar && y % 4 > 1 ? mix(g.ink, C.blue, 0.75) : g.ink;
      });
      g.rect(bar - 1, 0, 3, 40, C.blue);
      g.rect(bar, 0, 1, 40, C.white);
    }
  },
  {
    id: "equalizer",
    title: "Equalizer",
    tier: "common",
    tools: ["audio-effects"],
    about: ["audio"],
    seconds: 5,
    start: (seed) => (g, t) => {
      const loud2 = hold(t, 0, 5, 0.6), level = (k) => {
        const wave = 0.66 + 0.24 * Math.sin(t * (5 + rnd(k, seed) * 5) + k * 1.7) + 0.16 * Math.sin(t * 11 + k * 2.9);
        return 40 * (1 - loud2 * (1 - clamp(wave, 0.3)));
      };
      g.word((x, y) => {
        const h = level(x >> 2), up = 40 - y;
        if (up > h) return loud2 > 0.3 && up < h + 4 && up > h + 2 ? C.white * +g.dark || C.blue : NONE;
        return loud2 > 0.05 && up > h - 3 ? up > 28 ? C.red : up > 15 ? C.yellow : C.green : g.ink;
      });
    }
  },
  {
    id: "cassette",
    title: "Mixtape",
    tier: "common",
    tools: ["audio-studio"],
    about: ["audio"],
    seconds: 6.4,
    start: () => (g, t) => {
      const reel = Math.min(over(t, 0.25, 1.05), 1 - over(t, 5.35, 6.15)), wound = Math.min(over(t, 0.9, 1.5), 1 - over(t, 4.9, 5.45)), spin = Math.min(t, 5.6) * 4 - 2 * Math.exp(-t * 2), run2 = clamp((t - 1.5) / 3.4);
      g.word(g.ink, [1, 2]);
      [1, 2].forEach((i, k) => {
        const cx = mid(i), hub = 4.8;
        round(g, i, reel, 12, hub);
        if (wound > 0) {
          const r = hub + 0.6 + (k ? 1.2 + run2 * 4.2 : 5.4 - run2 * 4.2) * wound;
          ring(g, cx, 20, [r, r, r], [hub, hub, hub], C.orange);
        }
        if (reel > 0.55) {
          const arm = hub * over(reel, 0.55, 1);
          for (let s = 0; s < 3; s++) {
            const a = -spin + s * TAU / 3;
            for (let q = 1.2; q < arm; q += 0.5) g.rect(cx - 1 + Math.cos(a) * q, 19 + Math.sin(a) * q, 2, 2, k ? C.blue : C.gold);
          }
        }
      });
      if (wound > 0) g.rect(38, 32, 24 * wound, 1, C.orange);
      [0, 1, 2].forEach((k) => {
        const p = ((t - 1.4) * 0.5 + 1 - k / 3) % 1, on2 = stay(t, 1.4, 5.1, 0.3);
        if (on2 > 0.5 && t - 1.4 > k * 0.66 - 0.01) g.sprite(k === 1 ? NOTES : NOTE, 85 + p * 32, 12 - p * 19 + Math.sin(p * 9) * 2, { o: LAMPS[k] }, { edge: true });
      });
    }
  },
  {
    id: "crop",
    title: "Crop",
    tier: "common",
    tools: ["crop-image"],
    about: ["image"],
    seconds: 5.4,
    start: () => (g, t) => {
      const open = over(t, 0.15, 0.75), at = over(t, 1.05, 2) * (1 - over(t, 3.3, 4.2)), shut = over(t, 4.6, 5.15), x = Math.round(24 * at), w = Math.round((W - 66 * at) * open), h = Math.round(40 * open), dim = mix(g.ink, g.faint, at);
      g.word((i) => i >= x && i < x + Math.max(w, W * (1 - Math.min(1, at * 9))) ? g.ink : dim);
      if (open <= 0 || shut >= 1) return;
      const ant = (i, j) => (i + j - Math.floor(t * 12) & 7) < 4;
      g.frame(x, 0, w, h, (i, j) => dither(i, j, 1 - shut) ? ant(i, j) ? C.blue : g.dark ? C.black : C.white : g.get(i, j));
      const s = 4 * (1 - shut);
      if (open === 1 && s > 1) for (const [i, j] of [[x + 2, 2], [x + w - 2, 2], [x + 2, h - 2], [x + w - 2, h - 2], [x + w / 2, 2], [x + w / 2, h - 2]]) {
        g.rect(i - s / 2 - 1, j - s / 2 - 1, s + 2, s + 2, NONE);
        g.rect(i - s / 2, j - s / 2, s, s, C.blue);
      }
      pointer(g, x + w - 3 + shut * 9, h - 8 - over(t, 1, 1.4) * 8 * (1 - over(t, 4.2, 4.6)) + shut * 14);
    }
  },
  {
    id: "bezier",
    title: "Pen tool",
    tier: "common",
    tools: ["vector-studio"],
    about: ["vector"],
    seconds: 5.2,
    start: () => (g, t) => {
      const pull = ease(span(t, 1.5, 2.3)), let_go = t > 2.9 ? Math.exp(-(t - 2.9) * 3.2) * Math.cos((t - 2.9) * 13) : 1, sy = 1 + 0.25 * pull * let_go;
      const nodes = [[0, 0], [23, 0], [23, 7], [15, 39], [8, 39], [0, 7], [25, 0], [48, 0], [48, 39], [25, 39], [50, 0], [73, 0], [73, 39], [50, 39], [75, 0], [82, 0], [90, 32], [90, 39], [75, 39], [92, 8], [115, 8], [115, 39], [92, 39]];
      g.word(g.ink, [4]);
      g.letter(4, g.ink, { sy });
      nodes.forEach(([x, y], k) => {
        const a = 0.2 + k * 0.035, b = 4.1 + k * 0.035;
        if (t < a || t > b) return;
        if (x > 91) y = 40 - (40 - y) * sy;
        g.rect(x - 2, y - 2, 5, 5, NONE);
        g.rect(x - 1, y - 1, 3, 3, k % 5 ? C.blue : C.red);
      });
      const top = 40 - 32 * sy;
      if (t > 1.1 && t < 3.4) {
        g.line(94, top + 5, 112, top - 5 + 6 * (1 - pull), C.blue);
        g.rect(93, top + 4, 3, 3, C.blue);
      }
      if (t > 0.9 && t < 3.9) {
        const p = ease(span(t, 0.9, 1.5)), q = ease(span(t, 3.3, 3.9));
        g.sprite(POINTER, 119 - 16 * p + 20 * q, 26 - 18 * p + (t < 2.9 ? -8 * pull : 0) + 14 * q, { o: C.yellow }, { edge: true });
      }
    }
  },
  {
    id: "braces",
    title: "Minify",
    tier: "common",
    tools: ["json-formatter"],
    about: ["dev"],
    seconds: 4.4,
    start: () => (g, t) => {
      const squeeze = [1, 1.55, 2.1].reduce((s, a, k2) => s + back(span(t, a, a + 0.3)) * [0.1, 0.1, 0.12][k2], 0) * (1 - back(span(t, 2.9, 3.3))), k = 1 - squeeze, come = out(span(t, 0.2, 0.8)) * (1 - ease(span(t, 3.4, 3.9)));
      for (let i = 0; i < 5; i++) g.letter(i, g.ink, { dx: (mid(i) - 58) * (k - 1), sx: k });
      const edge2 = 58 * k;
      if (come > 0) {
        g.sprite(BRACE, 58 - edge2 - 14 + 1 * come * 13, -1, { o: C.yellow }, { edge: true, scale: 2 });
        g.sprite(BRACE, 58 + edge2 + 2 - come * 13, -1, { o: C.blue }, { edge: true, scale: 2, flip: true });
      }
    }
  },
  {
    id: "typing",
    title: "Typed again",
    tier: "common",
    tools: ["type-on-pdf"],
    about: ["text", "dev", "pdf"],
    seconds: 4.6,
    start: () => (g, t) => {
      const gone = (i) => over(t, 0.75 + (4 - i) * 0.19, 0.87 + (4 - i) * 0.19), back_2 = (i) => over(t, 1.95 + i * 0.3, 2.09 + i * 0.3), typing = t > 1.8;
      let left = 0;
      WORD.forEach((l, i) => {
        const k = typing ? back_2(i) : 1 - gone(i);
        if (k <= 0) return;
        left = l.x + l.w * k;
        const fresh = typing ? 1 - over(t, 2.05 + i * 0.3, 2.45 + i * 0.3) : 0;
        g.letter(i, mix(g.ink, LAMPS[i % 4], fresh), { sx: k, dx: -l.w * (1 - k) / 2, sy: 0.6 + 0.4 * k });
      });
      const x = Math.min(113, left ? left + 1 : 0), blink = t < 0.7 || t > 3.7 ? Math.floor(t * 3.2) % 2 === 0 : true;
      if (t > 0.12 && t < 4.4 && blink) {
        g.rect(x - 1, 0, 1, 40, NONE);
        g.rect(x, 0, 3, 40, C.blue);
      }
    }
  },
  {
    id: "odometer",
    title: "Odometer",
    tier: "common",
    tools: ["word-counter"],
    about: ["number"],
    seconds: 4.6,
    start: (seed) => {
      const reels = WORD.map((_, i) => Array.from({ length: 7 + i * 2 }, (_2, k) => Math.floor(rnd(i * 31 + k, seed) * 10)));
      return (g, t) => reels.forEach((digits, i) => {
        const n = digits.length + 1, p = span(t, 0.15, 2.3 + i * 0.45), at = (p < 1 ? ease(p) ** 0.9 + 0.02 * Math.sin(p * Math.PI) : 1) * n;
        [Math.floor(at), Math.floor(at) + 1].forEach((k) => {
          const dy = (k - at) * 44;
          if (Math.abs(dy) > 43) return;
          if (k <= 0 || k >= n) {
            if (k <= n) g.letter(i, g.ink, { dy });
            return;
          }
          const l = face(`${digits[k - 1]}`), sx = WORD[i].w / 24;
          g.letter({ ...l, x: WORD[i].x - (24 - WORD[i].w) / 2 }, k % 3 ? g.ink : LAMPS[(k + i) % 4], { dy, sx });
        });
      });
    }
  },
  {
    id: "countdown",
    title: "Film leader",
    tier: "common",
    tools: ["video-studio"],
    about: ["video"],
    seconds: 4.4,
    start: () => (g, t) => {
      const on2 = Math.min(over(t, 0.1, 0.5), 1 - over(t, 3.8, 4.25)), at = clamp((t - 0.5) / 1.08, 0, 3), n = Math.min(2, Math.floor(at)), p = at - n, hues = [C.blue, C.yellow, C.red], grey5 = mix(g.ink, g.soft, on2);
      const turn2 = (x, y) => (Math.atan2(x - 57.5, 19.5 - y) + TAU) % TAU / TAU < p;
      g.word((x, y) => {
        const c = turn2(x, y) ? hues[n] : n ? hues[n - 1] : -1;
        return c < 0 ? grey5 : mix(g.ink, c, 0.85 * on2);
      });
      if (on2 < 0.05) return;
      const a = p * TAU, r = 70 * on2;
      g.line(58, 20, 58 + Math.sin(a) * r, 20 - Math.cos(a) * r, hues[n]);
      g.disc(57.5, 19.5, 23 * on2, NONE);
      g.disc(57.5, 19.5, 21 * on2, hues[n], 19.6 * on2);
      const slip = over(p, 0.88, 1) * (n < 2 ? 1 : 0), s = 0.7 * on2;
      for (const [k, q] of [[n, 1 - slip], [n + 1, slip]]) if (q > 0.05 && k < 3) g.letter({ ...face(`${3 - k}`), x: 46 }, g.ink, { sx: s * q, sy: s, foot: 0.5 });
    }
  },
  {
    id: "pomodoro",
    title: "Pomodoro",
    tier: "common",
    tools: ["pomodoro-timer"],
    about: ["number"],
    seconds: 4.8,
    start: () => {
      const turns = [0, 1, 2, 3].map((q) => turned2(TOMATO, q));
      return (g, t) => {
        const x = -14 + span(t, 0.1, 4.5) * 132, hop = Math.abs(Math.sin(span(t, 0.1, 4.5) * Math.PI * 6)) * 5;
        for (let i = 0; i < 5; i++) {
          const d = clamp(1 - Math.abs(x + 6 - mid(i)) / 15);
          g.letter(i, g.ink, { sy: 1 - 0.32 * ease(d) });
        }
        g.sprite(turns[Math.floor(x / 5 + 40) % 4], x, 27 - hop, { r: C.red, d: C.wine, g: C.green, w: 16752015 }, { edge: true });
      };
    }
  },
  {
    id: "snake",
    title: "Snake",
    tier: "uncommon",
    about: ["dev"],
    seconds: 6.4,
    start: () => {
      const way = [[-44, 4], [45, 4], [45, 20], [36, 20], [36, 36], [54, 36], [54, 12], [62, 12], [62, 28], [79, 28], [79, 4], [87, 4], [87, 20], [104, 20], [104, 36], [170, 36]], food = [[20, 4], [36, 28], [62, 20], [87, 12], [112, 36]];
      const at = (d) => {
        for (let k = 1; k < way.length; k++) {
          const [a, b] = way[k - 1], [x, y] = way[k], n = Math.abs(x - a) + Math.abs(y - b);
          if (d <= n) return [a + (x - a) * d / n, b + (y - b) * d / n];
          d -= n;
        }
        return [999, 0];
      };
      const total = way.reduce((s, [x, y], k) => k ? s + Math.abs(x - way[k - 1][0]) + Math.abs(y - way[k - 1][1]) : 0, 0);
      const met = food.map(([x, y]) => {
        for (let d = 0; d < total; d++) {
          const [a, b] = at(d);
          if (Math.hypot(a - x, b - y) < 3) return d;
        }
        return 0;
      });
      return (g, t) => {
        const head = Math.floor(span(t, 0, 6.3) * (total + 10) / 2) * 2, ate = met.filter((d) => d <= head).length;
        g.word();
        food.forEach(([x2, y2], k) => {
          if (head < met[k] && t > 0.2) {
            g.rect(x2 - 3, y2 - 3, 7, 7, NONE);
            g.rect(x2 - 2, y2 - 2, 5, 5, C.red);
            g.rect(x2, y2 - 3, 2, 2, C.green);
          }
        });
        const long = 26 + ate * 5;
        for (let pass = 0; pass < 2; pass++) for (let d = 0; d < long; d += 1) {
          const [x2, y2] = at(head - d);
          if (head - d >= 0) g.rect(x2 - (pass ? 2 : 3), y2 - (pass ? 2 : 3), pass ? 5 : 7, pass ? 5 : 7, pass ? Math.floor((head - d) / 5) % 2 ? C.green : C.leaf : NONE);
        }
        const [x, y] = at(head);
        g.rect(x - 2, y - 2, 5, 5, C.green);
        g.rect(x - 1, y - 1, 1, 1, C.black);
        g.rect(x + 1, y - 1, 1, 1, C.black);
      };
    }
  },
  {
    id: "pages",
    title: "Turning pages",
    tier: "common",
    tools: ["pdf-viewer"],
    about: ["pdf"],
    seconds: 4.2,
    start: () => (g, t) => WORD.forEach((_, i) => {
      const a = ease(span(t, 0.2 + i * 0.22, 2.9 + i * 0.22)) * TAU, c = Math.cos(a);
      const lift = Math.abs(Math.sin(a));
      g.letter(i, c < 0 ? LAMPS[i % 4] : (x) => lift > 0.3 && (x & 3) === 0 ? g.soft : g.ink, { sx: Math.abs(c) < 0.07 ? 0.07 : c, sy: 1 - lift * 0.08, foot: 0.5 });
    })
  },
  {
    id: "glitch",
    title: "Bad signal",
    tier: "uncommon",
    about: ["video"],
    seconds: 3.6,
    start: (seed) => (g, t) => {
      const f = Math.floor(t * 15), burst = t > 0.3 && t < 0.9 || t > 1.3 && t < 1.55 || t > 2 && t < 3.1, wild = burst ? 1 : 0;
      if (!wild) {
        g.word();
        return;
      }
      const slip = (y) => {
        const r = rnd(Math.floor(y / 4), f >> 1 ^ seed);
        return r > 0.62 ? Math.round((rnd(y >> 2, f + seed) - 0.5) * 22) : 0;
      };
      for (const [dx, c] of [[-3, C.red], [3, C.blue], [0, g.ink]]) for (let y = 0; y < 40; y++) {
        const s = slip(y) + dx;
        for (let x = 0; x < W; x++) if (letterAt(x - s, y) >= 0) g.dot(x, y, c);
      }
      const line = f * 7 % 40;
      g.rect(0, line, W, 1, C.green);
    }
  },
  {
    id: "cmyk",
    title: "Print layers",
    tier: "common",
    tools: ["image-to-tiff"],
    about: ["image", "pdf"],
    seconds: 4.4,
    start: () => (g, t) => {
      const apart = hold(t, 0.1, 4.2, 1), move = (a) => [Math.round(Math.cos(a + t * 1.6) * 9 * apart), Math.round(Math.sin(a + t * 1.6) * 4 * apart)];
      const plates = [[0, 4], [TAU / 3, 2], [TAU * 2 / 3, 1]].map(([a, bit]) => [...move(a), bit]);
      if (apart < 0.06) {
        g.word();
        return;
      }
      const inks = { 4: C.blue, 2: C.pink, 1: C.gold, 6: C.violet, 5: C.green, 3: C.red, 7: g.ink };
      for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) {
        const has4 = plates.reduce((s, [dx, dy, bit]) => s | (letterAt(x - dx, y - dy) >= 0 ? bit : 0), 0);
        if (has4) g.dot(x, y, inks[has4]);
      }
    }
  },
  {
    id: "fill",
    title: "Paint bucket",
    tier: "common",
    tools: ["image-studio"],
    about: ["image", "vector"],
    seconds: 5,
    start: (seed) => {
      const hue2 = LAMPS[seed % 4];
      return (g, t) => {
        const level = ease(span(t, 0.2, 2.1)) * 48 - ease(span(t, 2.8, 4.7)) * 48, deep = mix(hue2, C.black, 0.3);
        g.word((x, y) => {
          const top = 42 - level + Math.sin(x * 0.16 + t * 6) * 1.8 + Math.sin(x * 0.07 - t * 4) * 1.5;
          if (y < top || level < 0.5) return g.ink;
          if (y < top + 2) return mix(hue2, C.white, 0.6);
          const b = rnd(x * 3, seed), up = 40 - (t * 14 + b * 60) % 40;
          return b > 0.9 && Math.abs(y - up) < 1 ? mix(hue2, C.white, 0.6) : dither(x, y, (y - top) / 60) ? deep : hue2;
        });
      };
    }
  },
  {
    id: "morse",
    title: "Morse code",
    tier: "uncommon",
    about: ["text"],
    seconds: 5.2,
    start: () => (g, t) => {
      const u = (t - 0.25) / 0.088, now = MORSE.find(([, a, b]) => u >= a && u < b);
      g.word(g.ink, now ? [now[0]] : []);
      if (now) {
        g.letter(now[0], C.yellow, { sy: now[2] - now[1] > 1 ? 0.86 : 0.94 });
      }
      MORSE.forEach(([i, a, b]) => {
        const x = 60 + (a - u) * 4;
        if (u < a || x < -14 || t > 4.9) return;
        g.rect(x - 1, 17, (b - a) * 4 + 1, 6, NONE);
        g.rect(x, 18, (b - a) * 4 - 1, 4, LAMPS[i % 4]);
      });
    }
  },
  {
    id: "password",
    title: "Password",
    tier: "common",
    tools: ["password-generator"],
    about: ["pdf", "dev"],
    seconds: 4.8,
    start: () => (g, t) => {
      const shake = t > 1.8 && t < 2.4 ? Math.round(Math.sin(t * 38) * 2) : 0, wrong = t > 1.8 && t < 2.5, right = t > 3.05, hue2 = wrong ? C.red : right ? C.green : C.blue, lock = stay(t, 1.35, 3.65, 0.2);
      WORD.forEach((_, i) => {
        const a = 0.15 + i * 0.2, b = 3.2 + i * 0.13, shut = Math.min(over(t, a, a + 0.32), 1 - over(t, b, b + 0.35));
        g.letter(i, shut > 0.02 ? dither(i, i * 2, shut) ? hue2 : g.ink : g.ink, { sx: 1 - 0.72 * shut, sy: 1 - 0.8 * shut, foot: 0.5 });
        if (shut > 0.3) g.disc(mid(i) - 0.5 + shake, 19.5, 6 * over(shut, 0.3, 1), hue2);
      });
      if (lock > 0) {
        const up = 4 * over(t, 2.85, 3.05), y = 24 - 14 * lock + (1 - lock) * 20;
        g.rect(54, y - 3, 16, 40, NONE);
        g.sprite(LOCK.slice(0, 4), 57 + shake, y - up, { k: g.soft });
        if (up > 1) g.rect(60, y + 4 - up, 1, up, g.soft);
        g.sprite(LOCK.slice(4), 57 + shake, y + 4, { o: wrong ? C.red : right ? C.green : C.yellow });
      }
    }
  },
  {
    id: "signature",
    title: "Signature",
    tier: "common",
    tools: ["sign-pdf"],
    about: ["pdf"],
    seconds: 4.8,
    start: () => {
      const at = (p) => p < 0.8 ? [12 + p / 0.8 * 84 + Math.sin(p * 47) * 6, 20 + Math.cos(p * 47) * (13 - p * 9) + Math.sin(p * 9) * 2] : [98 - (p - 0.8) / 0.2 * 80, 35 - Math.sin((p - 0.8) / 0.2 * Math.PI) * 3];
      return (g, t) => {
        const p = span(t, 0.3, 2.9), gone = span(t, 3.6, 4.5);
        g.word();
        const n = Math.floor(p * 420);
        for (const pass of [0, 1]) for (let k = 0; k < n; k++) {
          const [x, y] = at(k / 420);
          if (pass) {
            if (!dither(Math.round(x), Math.round(y), gone)) g.rect(x, y, 2, 2, C.blue);
          } else for (let v = -1; v < 3; v++) for (let u = -1; u < 3; u++) if (!dither(Math.round(x) + u, Math.round(y) + v, gone)) g.dot(x + u, y + v, NONE);
        }
        if (p > 0 && t < 3.2) {
          const [x, y] = at(p);
          g.sprite(["......yy", ".....yyy", "....yyy.", "...yyy..", "..yyy...", ".kyy....", ".kk.....", "k......."], x, y - 7, { y: C.yellow, k: g.dark ? C.white : C.black }, { edge: true });
        }
      };
    }
  },
  {
    id: "split",
    title: "Split and merge",
    tier: "common",
    tools: ["split-pdf-by-ranges"],
    about: ["pdf"],
    seconds: 5,
    start: () => (g, t) => {
      const cut = -14 + span(t, 0.1, 1.7) * (W + 28), apart = Math.round(6 * ease(span(t, 1.8, 2.2)) * (1 - bounce(span(t, 3.3, 4.1)))), slide = Math.round(12 * ease(span(t, 2.3, 2.8)) * (1 - ease(span(t, 2.9, 3.3))));
      for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) {
        const low2 = y >= 20;
        g.dot(x + (low2 ? slide : -slide), y + (low2 ? apart : -apart), g.ink);
      }
      if (t < 1.75) {
        for (let x = 0; x < W; x++) if (x < cut && letterAt(x, 20) >= 0) g.dot(x, 20, NONE);
        for (let x = 0; x < W; x++) if (x > cut + 12 && t > 0.1 && x % 6 < 3) g.rect(x, 19, 1, 2, C.blue);
        g.sprite(SCISSORS[Math.floor(t * 8) % 2].map((r) => [...r].reverse().join("")), cut, 15, { r: C.red, k: g.dark ? C.white : g.soft }, { edge: true });
      }
      if (t > 4.05 && t < 4.4) g.word((x, y) => Math.abs(y - 20) < (t - 4.05) * 70 && Math.abs(y - 20) > (t - 4.05) * 70 - 5 ? C.green : g.ink);
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/famous.ts
var MOON = { m: 15983539, d: 13481594, s: 11046741, k: 2826520 };
var RABBIT = [
  ["...ww...ww...", "...wp..wp....", "...wp.wp.....", "...wwwww.....", "..wwwwwww....", "..wwkwwkw....", "..wwwwpww....", "...wwwww.....", "..rrrrrr.....", ".rrryrrrww...", "wwrrrrrr.gg..", "wwrryrr..gg..", "..wwwwww.....", "..www.www....", ".www...www..."],
  [".ww..ww......", ".wpw..wp.....", "..wpw.wp.....", "...wwwww.....", "..wwwwwww....", "..wwkwwkw....", "..wwwwpww....", "...wwwww.....", "..rrrrrr.....", ".rrryrrrww...", "wwrrrrrr.gg..", "wwrryrr..gg..", "..wwwwww.....", "...wwww......", "...ww.ww....."]
];
var HAT = [".......bb.......", ".....bbttbb.....", "...bbttbbttbb...", "..bttbbttbbttb..", "..btbbttbbttbb..", ".bbbbbbbbbbbbbb.", "bbbb........bbbb", "bb............bb"];
var APPLE = ["...b...", "..rbgg.", ".rrrrr.", "rwrrrrr", "rrrrrrr", ".rrrrd.", "..rrd.."];
var SWORD = ["...yy...", "...yy...", "...bb...", "...bb...", "...bb...", "yyyyyyyy", "yyyyyyyy", "..swws..", ...Array(20).fill("..swws.."), "..swws..", "...ww..."];
var SAUCER = [".........cccccc.........", ".......ccwccccccc.......", "......cccccccccccc......", "...ssssssssssssssssss...", ".sssssssssssssssssssssss", "ssrsssysssgsssysssrsssss", ".ddddddddddddddddddddddd", ".....dddddddddddddd....."];
var LANDER = ["....ssss....", "...swwwws...", "...swkkws...", "..ssssssss..", ".yyyyyyyyyy.", ".yoyyoyyoyy.", ".yyyyyyyyyy.", "..y..yy..y..", ".s...oo...s.", ".s........s.", "sss......sss"];
var WALKER = [".www.", "wbbbw", "wbbbw", ".www.", "wwwww", ".www.", ".w.w.", "ww.ww"];
var CARVED = [
  ["............", "..oooooooo..", "oo........oo", "............", "..oooooooo..", ".oo..oo..oo.", "oo..oooo..oo", "o...oooo...o", "oo..oooo..oo", ".oo..oo..oo.", "..oooooooo..", "....oo..oo..", "....oo...oo.", "...oo.....oo", "...oo..oo..o", "...oo..oo..o", "...oo...oooo", "...o........", "............", "............"],
  ["............", "............", "....oooo....", "..oooooooo..", ".oo......oo.", ".o........o.", "oo...oo...oo", "oo..oooo..oo", "oo..oooo..oo", "oo...oo...oo", ".o........o.", ".oo......oo.", "..oooooooo..", "....oooo....", "............", "..o..oo..o..", ".o...oo...o.", "o....oo....o", "............", "............"],
  ["............", "...oooo.....", "..oooooo....", "..oo.ooooo..", "..oooooo.o..", "...oooo.....", "..ooooooo...", "..oooooooo..", "..ooooooooo.", "..o.ooooooo.", "..o..ooooooo", "..oo..oooooo", "...oo..ooooo", "....ooooo.oo", ".....oo.o..o", ".....o..o...", ".....o..o...", "....oo.oo...", "...ooooooo..", "............"],
  ["....o...", "...ooo..", "..ooooo.", "..ooooo.", ".oo.ooo.", ".ooooo..", ".oo.oo..", ".ooooo..", "..oooo..", "..ooo...", "...o....", "...o....", "...o....", "...o....", "...o....", "...o....", "...o....", "..ooo...", "........", "........"],
  ["............", "............", ".o....o....o", "ooo..ooo..oo", "o.oooo.oooo.", "............", ".o....o....o", "ooo..ooo..oo", "o.oooo.oooo.", "............", ".o....o....o", "ooo..ooo..oo", "o.oooo.oooo.", "............", ".....oo.....", "....oooo....", "....oooo....", ".....oo.....", "............", "............"]
];
var GREEK = [["###", ".#.", ".#.", ".#.", ".#."], ["###", "#.#", "#.#", "#.#", "###"], ["###", "#.#", "#.#", "#.#", "###"], [".#.", ".#.", "#.#", "#.#", "#.#"], ["###", "#..", ".#.", "#..", "###"]].map((rows, i) => ({ x: WORD[i].x - (24 - WORD[i].w) / 2, w: 24, rows }));
var MONA = [
  "aaaaaaabbbaaaaaaaa",
  "aaaaahhhhhhhaaaaaa",
  "aaaahhhhhhhhhaaaaa",
  "aaahhhffffffhhaaaa",
  "aaahhfffffffhhaaaa",
  "cachhffffffffhhcaa",
  "cachhffffffffhhccc",
  "cchhfeeffeeffhhccc",
  "cchhfwkffwkffhhccc",
  "cchhfffffffffhhccc",
  "cchhffffgffffhhccc",
  "ddhhffffgffffhhddd",
  "ddhhfffffffffhhddd",
  "ddhhffmmmmmffhhddd",
  "ddhhfffffffffhhhdd",
  "ddhhhfffffffhhhhdd",
  "dhhhhhfffffhhhhhdd",
  "dhhhhhgffffhhhhhdd",
  "dhhhhgffffffhhhhdd",
  "dhhvvfffffffffvhhd",
  "dhvvvfffffffffvvhd",
  "hvvvvvfffffffvvvvh",
  "hvvvvvvvvvvvvvvvvh",
  "vvvvvvvvvvvvvvvvvv",
  "vvvuuvvvvvvvvuuvvv",
  "vvuuuuvvvvvvuuuuvv",
  "vvuuuufffffguuuuvv",
  "vvuuufffffffffuuvv",
  "vvvuffffffffffvvvv",
  "vvvvvffffffvvvvvvv",
  "vvvvvvvvvvvvvvvvvv",
  "vvvvvvvvvvvvvvvvvv"
];
var ADAM = ["..................sss.........", "sssssssss......ssssssss.......", "sssssssssssssssssssssssss.....", "sssssssssssssssssssssssssss...", "sssssssssssssssssssddsssssss..", "ddsssssssssssssssssssdd..ssss.", "..dddddddssssssssssssss....ss.", ".........dddddssss.ssss.......", "..............ddss..sss.......", "................sss..ss.......", ".................ss..........."];
var GIVER = ["...........ssss...............", "........sssssssss......sssssss", ".....sssssssssssssssssssssssss", "ssssssssssssssssssssssssssssss", "sssssssssddssssssssssssssssssr", "......sssssssssssssssssssssrrr", "......sssddssssssssssssssrrrrr", ".......ssssssssssssdddddrrrrrr", "........ddssssdddd.......rrrrr", "...........................rrr"];
function horse(g, x, y, p, c, dark) {
  const parts = (grow, body, far) => {
    const leg = (hx, phase, fore, k) => {
      const a = (p + phase) * TAU, swing3 = Math.sin(a) * 0.95, lift = Math.max(0, Math.cos(a)), hipY = y + 13;
      const kx = x + hx + Math.sin(swing3) * 6, ky = hipY + Math.cos(swing3) * 6, bend = fore ? swing3 - lift * 1.5 : swing3 + lift * 0.4 - 0.5;
      g.line(x + hx, hipY, kx, ky, k, 3 + grow);
      g.line(kx, ky, kx + Math.sin(bend) * 7, ky + Math.cos(bend) * 7, k, 2 + grow);
    };
    leg(8, 0.55, false, far);
    leg(25, 0.05, true, far);
    for (let i = 0; i <= 18; i++) g.disc(x + 8 + i, y + 9.5 + Math.sin(i / 18 * Math.PI) * 0.8, 4.4 - Math.sin(i / 18 * Math.PI) * 0.7 + grow * 0.7, body);
    g.line(x + 25, y + 8, x + 32, y + 1, body, 5 + grow);
    g.line(x + 32, y + 1, x + 38, y + 5, body, 3 + grow);
    g.rect(x + 31, y - 2, 2, 3, body);
    g.line(x + 5, y + 8, x - 3, y + 6 + Math.sin(p * TAU) * 3, far, 2 + grow);
    g.line(x + 24, y + 4, x + 30, y - 1, far, 1 + grow);
    leg(9, 0.4, false, body);
    leg(26, 0.9, true, body);
  };
  parts(2, NONE, NONE);
  parts(0, c, dark);
  g.dot(x + 33, y + 1, C.white);
}
var FAMOUS = [
  {
    id: "wave",
    title: "The Great Wave",
    tier: "uncommon",
    about: ["image"],
    seconds: 6.4,
    start: (seed) => (g, t) => {
      const p = span(t, 0.3, 5.9), cx = 150 - p * 230, sea = 9 * hold(t, 0, 6.4, 0.9);
      const height = (x) => {
        const u = x - cx;
        return sea + Math.sin(x * 0.13 + t * 4) * 1.6 * Math.min(1, sea / 4) + 32 * (u < 0 ? Math.exp(-((u / 11) ** 2)) : Math.exp(-((u / 34) ** 2)));
      };
      for (let i = 0; i < 5; i++) {
        const up = clamp((height(mid(i)) - 14) / 26);
        g.letter(i, g.ink, { dy: -Math.round(up * 5 * Math.sin(t * 5 + i)) });
      }
      if (t > 0.5 && t < 5.8) {
        const f = Math.min(1, span(t, 0.5, 1), 1 - span(t, 5.4, 5.8));
        for (let j = 0; j < 9 * f; j++) g.rect(Math.max(33, 37 - j), 32 - 9 * f + j, Math.min(8, 1 + j * 2), 1, () => j < 3 ? C.white * +g.dark || C.sky : 5996437);
      }
      const deep = 2050938, light = 8238291, foam = g.dark ? 16183778 : 14216437;
      for (let x = 0; x < W; x++) {
        const h = height(x), top = Math.round(40 - h);
        if (h < 0.6) continue;
        g.dot(x, top - 1, NONE);
        for (let y = Math.max(0, top); y < 40; y++) {
          const d = y - top;
          g.dot(x, y, d < 2 ? foam : Math.floor((d + Math.abs(x - cx) * 0.35) / 4) % 2 ? deep : light);
        }
      }
      const tip = 40 - 32 - sea;
      if (cx > -30 && cx < W + 20) for (let k = 0; k < 26; k++) {
        const a = k / 26, r = 11 + rnd(k, seed) * 4, x = cx - 1 - Math.sin(a * 2.6) * r, y = tip + 7 - Math.cos(a * 2.6) * 8;
        g.disc(x, y, 2.6 - a * 1.5, NONE);
        g.disc(x, y, 2 - a * 1.2, foam);
        if (k % 3 === 0) g.rect(x - 4 - rnd(k, 3) * 6, y + 4 + (t * 20 + k * 3) % 9, 1, 1, foam);
      }
    }
  },
  {
    id: "moon",
    title: "A Trip to the Moon",
    tier: "uncommon",
    about: ["video"],
    seconds: 6.4,
    start: () => (g, t) => {
      const roll = Math.min(over(t, 0.2, 0.9), 1 - over(t, 5.5, 6.25)), grow = Math.min(over(t, 0.7, 1.3), 1 - over(t, 5.1, 5.75)), hit3 = t > 2.6, ouch = hit3 ? Math.exp(-(t - 2.6) * 5) * Math.sin(t * 60) * 2 : 0;
      g.word(g.ink, [2]);
      if (grow < 1) round(g, 2, roll, 12, 4 * (1 - grow), (x, y) => dither(x, y, grow) ? MOON.m : g.ink);
      if (grow > 0) {
        const cx = 61.5 + ouch, cy = 19.5, r = 12 + 6.5 * grow;
        if (grow > 0.5) g.disc(cx, cy, r + 1.5, NONE);
        g.disc(cx, cy, r, (x, y) => !dither(x, y, grow * 1.3) ? g.get(x, y) : Math.hypot(x - cx + 4, y - cy + 3) > r * 0.98 ? MOON.d : MOON.m);
        if (grow > 0.6) for (const [x, y, q] of [[-10, 8, 2], [9, 11, 2.2], [-3, -14, 1.8], [11, -9, 1.6]]) g.disc(cx + x * grow, cy + y * grow, q * grow, MOON.d);
        if (grow > 0.7) {
          const shut = t > 1.7 && t < 1.85 || hit3 && t < 4.8;
          g.rect(cx - 9, cy - 6, 6, 1, MOON.s);
          g.rect(cx + 3, cy - 6, 6, 1, MOON.s);
          if (shut) g.rect(cx - 8, cy - 2, 5, 1, MOON.k);
          else {
            g.rect(cx - 8, cy - 3, 4, 3, C.white);
            g.rect(cx - 6, cy - 3, 2, 3, MOON.k);
          }
          if (!hit3) {
            g.rect(cx + 4, cy - 3, 4, 3, shut ? MOON.m : C.white);
            g.rect(cx + 4, cy - 3, 2, 3, MOON.k);
            if (shut) g.rect(cx + 4, cy - 2, 5, 1, MOON.k);
          }
          g.rect(cx - 1, cy - 1, 2, 5, MOON.d);
          g.rect(cx - 2, cy + 4, 4, 1, MOON.s);
          if (hit3 && t < 4.8) {
            g.disc(cx, cy + 9.5, 2.6, MOON.k);
            g.rect(cx - 1, cy + 11, 3, 1, C.red);
          } else {
            g.rect(cx - 5, cy + 8, 10, 1, MOON.k);
            g.dot(cx - 6, cy + 7, MOON.k);
            g.dot(cx + 5, cy + 7, MOON.k);
          }
        }
        if (hit3 && grow > 0.7) {
          g.sprite(["..ggggggy", ".gggggggg", "ggggggggg", ".gggggggg", "..ggggggy"].map((r2) => [...r2].reverse().join("")), cx + 4, cy - 5, { g: 7307148, y: C.gold });
          g.rect(cx + 4, cy + 1, 1, 4 + t * 3 % 3, C.red);
        }
      }
      if (t > 1.6 && !hit3) {
        const p = span(t, 1.6, 2.6), x = 126 - p * 59, y = 8 + Math.sin(p * Math.PI) * -8 + p * 7;
        g.sprite(["..gggggg.", ".ggggggwg", "ggggggggg", ".gggggggg", "..gggggg."], x, y, { g: 7307148, w: C.gold }, { edge: true });
        for (let k = 0; k < 5; k++) g.rect(x + 10 + k * 3, y + 2 + rnd(k, t * 15 | 0) * 2 - 1, 2, 1, k % 2 ? C.orange : C.gold);
      }
    }
  },
  {
    id: "horse",
    title: "The Horse in Motion",
    tier: "uncommon",
    about: ["video"],
    seconds: 5,
    start: () => (g, t) => {
      const p = span(t, 0.2, 4.8), x = -58 + p * 212, stride = Math.floor(t * 12) / 12 * 1.7;
      g.word((i) => Math.abs(i - x - 18) < 34 ? mix(g.ink, g.faint, 0.55 * (1 - Math.abs(i - x - 18) / 34)) : g.ink);
      for (let k = 0; k < 9; k++) {
        const at = 6 + k * 13;
        if (t > 0.15 && t < 4.7 && at > x + 38) g.rect(at, 0, 1, 40, (_, y) => y % 3 ? C.red : NONE);
      }
      horse(g, x, 12 - Math.abs(Math.sin(stride * Math.PI)) * 3, stride, C.brown, 6175258);
    }
  },
  {
    id: "fifth",
    title: "Beethoven's Fifth",
    tier: "uncommon",
    about: ["audio"],
    seconds: 6,
    start: () => {
      const beats = [[0.4, 0, false], [0.62, 1, false], [0.84, 2, false], [1.06, 3, true], [2.8, 0, false], [3.02, 1, false], [3.24, 2, false], [3.46, 4, true]];
      return (g, t) => {
        const boom = beats.filter(([a, , long]) => long && t >= a && t < a + 0.3)[0], shake = boom ? Math.round(Math.sin((t - boom[0]) * 45) * 2) : 0, lines = hold(t, 0.1, 5.7, 0.4);
        for (let k = 0; k < 5; k++) for (let x = 0; x < W * lines; x++) g.dot(x, 4 + k * 8, g.faint);
        for (let i = 0; i < 5; i++) {
          const hit3 = beats.filter(([a, n]) => n === i && t >= a).pop(), age = hit3 ? t - hit3[0] : 9, long = hit3?.[2];
          const sy = age < 0.16 ? 1 - (long ? 0.55 : 0.28) * Math.sin(age / 0.16 * Math.PI) : long && age < 0.5 ? 1 + 0.1 * Math.sin((age - 0.16) * 20) * (1 - age * 2) : 1;
          g.letter(i, age < (long ? 1.3 : 0.2) ? long ? C.red : C.blue : g.ink, { sy: Math.min(1, sy), dx: shake * +(i !== hit3?.[1]), dy: boom && !long ? -Math.round(Math.sin(span(t, boom[0], boom[0] + 0.3) * Math.PI) * 6) : 0 });
        }
        beats.forEach(([a, i, long], k) => {
          const p = span(t, a, a + (long ? 1.9 : 1.1));
          if (p > 0 && p < 1) g.sprite(long ? NOTES : NOTE, mid(i) - 3 + Math.sin(p * 7) * 3, 26 - p * 34, { o: long ? C.yellow : LAMPS[(k + 2) % 4] }, { edge: true });
        });
      };
    }
  },
  {
    id: "rabbit",
    title: "Down the rabbit hole",
    tier: "uncommon",
    about: ["number"],
    seconds: 6.2,
    start: () => (g, t) => {
      const hole = hold(t, 1, 5.7, 0.4), n = 5, run2 = span(t, 0.2, 2.4), x = -14 + run2 * 67, jump = span(t, 2.4, 2.95);
      g.word();
      if (hole > 0) for (let y = 8; y < 32; y++) for (let i = 58; i < 66; i++) {
        const r = Math.max(Math.abs(i - 61.5) * 2.6, Math.abs(y - 19.5));
        if (r < 13 * hole) g.dot(i, y, Math.floor(r / 3 - t * 5 + 60) % 3 ? 2363967 : C.violet);
      }
      const hues = { w: g.dark ? 16777215 : 16052458, p: C.pink, k: C.black, r: C.red, y: C.gold, g: C.gold };
      if (t > 0.2 && t < 2.4) g.sprite(RABBIT[Math.floor(run2 * n * 2) % 2], x, 25 - Math.abs(Math.sin(run2 * n * Math.PI)) * 9, hues, { edge: true });
      if (jump > 0 && jump < 1) {
        const s = RABBIT[1], keep = Math.ceil(s.length * (1 - into(jump)));
        g.sprite(s.slice(0, keep), 53 + jump * 4, 20 - Math.sin(jump * Math.PI) * 14, hues, { edge: true });
      }
      if (t > 3.2 && t < 5.6) {
        const up = out(span(t, 3.2, 3.7)) * (1 - into(span(t, 5.2, 5.6))), sway = Math.sin(t * 5) * 3 * up, y = 32 - 14 * up, cx = 61.5 + sway;
        g.line(62, 40, cx, y + 7, C.gold);
        g.disc(cx, y, 9, NONE);
        g.disc(cx, y, 8, C.gold);
        g.disc(cx, y, 6, C.white);
        g.rect(cx - 1, y - 10, 3, 2, C.gold);
        const a = t * 9;
        g.line(cx, y, cx + Math.sin(a) * 5, y - Math.cos(a) * 5, C.black);
        g.line(cx, y, cx + Math.sin(a / 12) * 3, y - Math.cos(a / 12) * 3, C.red);
      }
    }
  },
  {
    id: "detective",
    title: "The detective",
    tier: "uncommon",
    about: ["text", "image"],
    seconds: 6.4,
    start: () => (g, t) => {
      const hat = bounce(span(t, 0.2, 1)) - ease(span(t, 5.6, 6.1)) * 1.2, p = ease(span(t, 1, 5.2)), cx = -16 + p * 152, cy = 17 + Math.sin(p * 11) * 5, r = 11.5;
      g.word();
      if (t > 0.2) g.sprite(HAT, 96, -9 + hat * 9, { b: 7031339, t: 12159573 }, { edge: true });
      if (t < 1 || t > 5.3) return;
      const seen = new Int32Array(29 * 29).fill(NONE);
      for (let y = -14; y < 15; y++) for (let x = -14; x < 15; x++) seen[(y + 14) * 29 + x + 14] = g.get(Math.round(cx + x / 2), Math.round(cy + y / 2));
      const print = (x, y) => {
        const u = cx + x / 2 - 53, v = (cy + y / 2 - 20) * 0.8, d = Math.hypot(u, v);
        return d < 7 && Math.floor(d * 1.6 + Math.sin(Math.atan2(v, u) * 2) * 0.8) % 2 === 0;
      };
      for (let y = -14; y < 15; y++) for (let x = -14; x < 15; x++) {
        const d = Math.hypot(x, y);
        if (d > r + 2.5) continue;
        const c = seen[(y + 14) * 29 + x + 14];
        g.dot(cx + x, cy + y, d > r + 1.6 ? NONE : d > r - 0.7 ? C.gold : c !== NONE && print(x, y) ? C.red : c !== NONE ? mix(c, C.blue, 0.28) : x + y < -8 && x + y > -12 ? C.white : g.dark ? 3362908 : 14677245);
      }
      g.line(cx + 9, cy + 10, cx + 17, cy + 20, NONE, 5);
      g.line(cx + 9, cy + 10, cx + 16, cy + 19, 8014370, 3);
    }
  },
  {
    id: "apple",
    title: "Newton's apple",
    tier: "uncommon",
    about: ["number"],
    seconds: 6,
    start: (seed) => (g, t) => {
      const grow = hold(t, 0.1, 5.7, 0.8), fall = t - 1.6, down = clamp(fall / 0.75), y = -1 + bounce(down) * 34 * +(fall > 0), roll = span(t, 2.5, 4.3), x = 17 + roll * 104;
      WORD.forEach((_, i) => {
        const at = 2.5 + (mid(i) - 17) / 104 * 1.8, d = i ? clamp(1 - Math.abs(t - at) / 0.22) : 0;
        g.letter(i, g.ink, { dy: -Math.round(ease(d) * 7) });
      });
      if (grow > 0) for (let j = 0; j < 13; j++) for (let i = 0; i < 26; i++) {
        const r = Math.hypot((i - 12) / 13, (j - 4) / 8.5) + (rnd(i, j) - 0.5) * 0.3;
        if (r < 1.05 * grow) g.dot(i, j, rnd(i >> 1, j >> 1) > 0.62 ? C.leaf : C.green);
      }
      if (grow > 0.5) {
        g.rect(8, 13, 8, 27, (i) => i % 3 === seed % 3 ? 7029795 : C.brown);
        g.rect(4, 5, 3, 3, C.red);
        g.rect(11, 9, 3, 3, C.red);
      }
      if (t > 0.7 && t < 4.4) g.sprite(roll > 0 && roll * 12 % 2 > 1 ? APPLE.map((r) => [...r].reverse().join("")) : APPLE, x, y, { r: C.red, d: C.wine, g: C.leaf, b: 6175258, w: 16757672 }, { edge: true });
      if (t > 2.35 && t < 3.3) {
        g.rect(25, 2 + Math.sin(t * 20), 4, 12, NONE);
        g.rect(26, 3, 2, 6, C.gold);
        g.rect(26, 11, 2, 2, C.gold);
      }
    }
  },
  {
    id: "excalibur",
    title: "The sword in the stone",
    tier: "uncommon",
    about: ["pdf", "dev"],
    seconds: 6.4,
    start: (seed) => (g, t) => {
      const come = out(span(t, 0.3, 1)) * (1 - into(span(t, 5.6, 6.1))), tug = t > 1.5 && t < 2.6 ? Math.round(Math.sin(t * 40)) : 0, up = into(span(t, 2.7, 3.2)) * (1 - ease(span(t, 4.9, 5.4))), light = hold(t, 2.8, 5.2, 0.5);
      const ray = (x, y2) => {
        const a = Math.atan2(y2 - 12, x - 50);
        return Math.sin(a * 9 + t * 1.5) > 0.35 && dither(x, y2, light * (1 - Math.hypot(x - 50, (y2 - 12) * 1.4) / 75));
      };
      if (light > 0) g.rect(0, 0, W, H, (x, y2) => ray(x, y2) ? C.gold : NONE);
      g.word((x, y2) => light > 0 && Math.hypot(x - 50, y2 - 12) < 70 * light && ray(x, y2) ? C.gold : g.ink);
      const y = 4 + (1 - come) * 40 - up * 16;
      g.sprite(SWORD.slice(0, Math.max(0, Math.round(27 - y + (1 - come) * 40))), 46 + tug, y, { y: C.yellow, b: C.wine, s: 9413552, w: g.dark ? C.white : 14280430 }, { edge: true });
      const top = 26 + (1 - come) * 16;
      for (let j = 0; j < 15; j++) {
        const w = 10 + j * 1.1 + rnd(j, seed) * 3;
        g.rect(50 - w - 1, top + j, w * 2 + 2, 1, NONE);
        g.rect(50 - w, top + j, w * 2, 1, (x) => rnd(x >> 1, j >> 1) > 0.7 ? 10132122 : rnd(x, j) > 0.8 ? 5658198 : 7829367);
      }
      if (light > 0.5) for (let k = 0; k < 7; k++) {
        const p = (t * 0.9 + rnd(k)) % 1;
        g.dot(50 + (rnd(k, 2) - 0.5) * 40, 26 - p * 26, C.white * +g.dark || C.orange);
      }
    }
  },
  {
    id: "press",
    title: "Gutenberg's press",
    tier: "uncommon",
    about: ["pdf", "text"],
    seconds: 5.6,
    start: () => (g, t) => {
      const ball = span(t, 0.3, 1.8), bx = -8 + ball * 132, down = t < 2.7 ? into(span(t, 2, 2.4)) : 1 - ease(span(t, 2.9, 3.7)), dry = span(t, 3.6, 5.2), flat = 1 - 0.5 * down, plate2 = 40 * 0.5 * down - 20 * (1 - down);
      WORD.forEach((_, i) => g.letter(i, (x, y) => t < 1.9 && x > bx ? g.ink : t < 0.3 ? g.ink : dither(x, y, dry) ? g.ink : t > 2.5 && rnd(x, y) > 0.93 ? g.ink : C.blue, { sy: flat }));
      if (ball > 0 && ball < 1) {
        g.disc(bx, 19 + Math.sin(t * 16) * 9, 9, NONE);
        g.disc(bx, 19 + Math.sin(t * 16) * 9, 8, (x, y) => (x + y) % 5 ? C.brown : 7029795);
        g.rect(bx - 1, 0, 3, 10 + Math.sin(t * 16) * 9, 7029795);
      }
      if (down > 0) {
        const y = Math.round(plate2);
        g.rect(0, y + 1, W, 1, NONE);
        g.rect(0, y - 8, W, 8, (x, j) => j - y === -1 ? 5131854 : (x + (j & 1) * 5) % 11 ? C.brown : 7029795);
        g.rect(52, 0, 12, Math.max(0, y - 8), (_, j) => (j + y) % 4 < 2 ? 9211020 : 6052956);
      }
    }
  },
  {
    id: "life",
    title: "Game of Life",
    tier: "uncommon",
    about: ["dev"],
    seconds: 7.4,
    start: (seed) => {
      const w = W >> 1, h = H >> 1, days = [new Uint8Array(w * h).map((_, i) => +(letterAt(i % w * 2, (i / w | 0) * 2) >= 0))], DAYS = 26, STEP = 0.2;
      for (let n = 0; n < DAYS; n++) {
        const was = days[n], now = new Uint8Array(w * h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          let c = 0;
          for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) if (u || v) c += was[(y + v + h) % h * w + (x + u + w) % w];
          now[y * w + x] = +(c === 3 || c === 2 && !!was[y * w + x]);
        }
        if (n < 3) for (let k = 0; k < 34; k++) now[Math.floor(rnd(k + n * 50, seed) * w * h)] = 1;
        days.push(now);
      }
      return (g, t) => {
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = y * w + x, own = rnd(x, y), starts = 0.3 + x / w * 1.5 + own * 0.55, ends = 5 + x / w * 1.4 + own * 0.5;
          if (t < starts || t >= ends) {
            const fresh = t - ends;
            for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (letterAt(x * 2 + a, y * 2 + b) >= 0) g.dot(x * 2 + a, y * 2 + b, fresh >= 0 && fresh < 0.4 ? mix(C.blue, g.ink, fresh / 0.4) : g.ink);
            continue;
          }
          const at = Math.max(0, (t - 0.9) / STEP + own), n = Math.min(DAYS, Math.floor(at)), age = (at - n) * STEP, on2 = days[n][i], before = n ? days[n - 1][i] : on2;
          if (on2 && !before) {
            if (age < 0.06) g.dot(x * 2, y * 2, C.green);
            else g.rect(x * 2, y * 2, 2, 2, mix(C.green, g.ink, age / STEP * 0.5));
          } else if (on2) g.rect(x * 2, y * 2, 2, 2, n > 1 && !days[n - 2][i] ? mix(C.green, g.ink, 0.5 + age / STEP * 0.5) : g.ink);
          else if (before && age < 0.12) g.dot(x * 2, y * 2, g.soft);
        }
      };
    }
  },
  {
    id: "rosetta",
    title: "The Rosetta Stone",
    tier: "uncommon",
    about: ["text"],
    seconds: 6.4,
    start: () => (g, t) => WORD.forEach((l, i) => {
      const at = i * 0.14, turns = [0.3, 2.5, 4.4].map((a) => a + at), k = turns.filter((a) => t >= a).length, last = turns[k - 1] ?? -9, p = span(t, last, last + 0.28), next2 = turns[k] ?? 99, q = span(t, next2 - 0.2, next2), dy = q > 0 ? Math.round(q * 42) : Math.round((1 - out(p)) * -42);
      if (k === 0 || k === 3) g.letter(i, k === 3 && t - last < 0.5 ? C.gold : g.ink, { dy: k === 0 && q === 0 ? 0 : dy });
      else if (k === 1) {
        const s = CARVED[i], w = s[0].length * 2;
        g.sprite(s, l.x + (l.w - w) / 2, dy, { o: i % 2 ? C.gold : C.yellow }, { scale: 2 });
      } else g.letter(GREEK[i], C.blue, { dy, sx: i === 3 ? 0.8 : 1 });
    })
  },
  {
    id: "mona",
    title: "Mona Lisa",
    tier: "uncommon",
    about: ["image"],
    seconds: 6.2,
    start: () => (g, t) => {
      const turn2 = t < 3 ? span(t, 0.3, 1.1) : 1 - span(t, 5.2, 5.9), sx = Math.abs(Math.cos(ease(turn2) * Math.PI)), art = turn2 > 0.5;
      g.word(g.ink, [2]);
      if (!art) {
        g.letter(2, g.ink, { sx: Math.max(0.05, sx) });
        return;
      }
      const hues = { a: 9414522, b: 11123082, c: 8166022, d: 7174733, h: 3022100, f: 15253629, e: 10253120, g: 12883802, m: 10769722, w: 16774364, k: 1905164, v: 3881506, u: 7035436 }, look = Math.round(Math.sin(t * 2.2));
      for (let y = 0; y < 40; y++) for (let x = 0; x < 24 * sx; x++) {
        const u = Math.floor(x / sx), at = 62 - 12 * sx + x;
        g.dot(at, y, u < 3 || u > 20 || y < 4 || y > 35 ? (u + y) % 4 === 0 ? 12155408 : u === 2 || u === 21 || y === 3 || y === 36 ? 9067024 : C.gold : hues[MONA[y - 4][u - 3]]);
      }
      if (sx > 0.95) {
        for (const x of [58, 63]) {
          g.rect(x, 12, 3, 1, hues.w);
          g.dot(x + 1 + look, 12, hues.k);
        }
        if (t > 3.2 && t < 3.4) for (const x of [58, 63]) g.rect(x, 12, 3, 1, hues.g);
        if (t > 3.6) {
          g.dot(58, 16, hues.m);
          g.dot(65, 16, hues.m);
        }
        const p = (t * 30 - 40) % 80;
        g.rect(50, 0, 24, 40, (x, y) => {
          const c = g.get(x, y);
          return Math.abs(x - 50 + y - p) < 2 && c === C.gold ? C.white : c;
        });
      }
    }
  },
  {
    id: "adam",
    title: "The Creation of Adam",
    tier: "uncommon",
    about: ["image", "vector"],
    seconds: 5.8,
    start: (seed) => (g, t) => {
      const near2 = ease(span(t, 0.3, 2.1)) * (1 - ease(span(t, 4.3, 5.4))), spark = t - 2.3, wave = spark > 0 ? spark * 46 : -9;
      g.word((x) => {
        const d = Math.abs(Math.abs(x - 58) - wave);
        return d < 6 && wave > 0 ? LAMPS[Math.floor((Math.abs(x - 58) + seed) / 7) % 4] : g.ink;
      });
      const skin = { s: C.skin, d: 13206101, r: 11880522 }, bob = Math.sin(t * 3);
      g.sprite(ADAM, -32 + near2 * 58.6, 15 + bob, skin, { edge: true });
      g.sprite(GIVER, 118 - near2 * 59.4, 12 - bob, skin, { edge: true });
      if (spark > 0 && spark < 1.7) for (let k = 0; k < 9; k++) {
        const a = k / 9 * TAU + (t * 15 | 0), r = 2 + rnd(k, t * 15 | 0) * 7 * (1 - spark / 1.7);
        g.line(57, 16, 57 + Math.cos(a) * r, 16 + Math.sin(a) * r, k % 2 ? C.gold : C.blue);
      }
    }
  },
  {
    id: "saucer",
    title: "Abducted",
    tier: "uncommon",
    about: ["pdf"],
    seconds: 6.4,
    start: () => (g, t) => {
      const x = t < 4.7 ? -30 + back(span(t, 0.2, 1.3)) * 67.5 : 37.5 + into(span(t, 5.2, 6)) * 100, y = Math.sin(t * 4) * 1, beam = hold(t, 1.5, 5.1, 0.25), up = ease(span(t, 1.9, 2.9)) * (1 - ease(span(t, 3.9, 4.7))), gone = up > 0.97;
      g.word(g.ink, [1]);
      if (beam > 0) for (let j = 8; j < 40; j++) {
        const w = 5 + (j - 8) * 0.3;
        for (let i = -w; i < w; i++) if (dither(Math.round(37 + i), j + (t * 12 | 0), 0.42 * beam)) g.dot(37 + i, j, C.gold);
      }
      if (!gone) g.letter(1, up > 0.05 ? C.green : g.ink, { sy: 1 - up * 0.85, sx: 1 - up * 0.8, foot: 1 - up * 0.8, dx: Math.sin(t * 22) * 1.5 * +(up > 0.02) });
      const hue2 = LAMPS[Math.floor(t * 8) % 4];
      g.sprite(SAUCER, x - 12, y, { c: C.green, w: C.white, s: 11121853, d: 6713980, r: hue2, y: LAMPS[(Math.floor(t * 8) + 1) % 4], g: LAMPS[(Math.floor(t * 8) + 2) % 4] }, { edge: true });
      if (gone) g.rect(x - 2, y + 1, 1, 1, C.black);
    }
  },
  {
    id: "landing",
    title: "One small step",
    tier: "uncommon",
    about: ["number"],
    seconds: 7,
    start: (seed) => (g, t) => {
      const low2 = ease(span(t, 0.2, 1.1)) * (1 - ease(span(t, 6, 6.7))), land = out(span(t, 0.9, 2.5)), away2 = into(span(t, 5.6, 6.3)), y = -13 + land * 21.5 - away2 * 24;
      g.word(g.ink, [3, 4]);
      g.letter(3, g.ink, { sy: 1 - 0.5 * low2 });
      g.letter(4, g.ink, { sy: 1 - 0.5 * low2 });
      if (low2 > 0.6) {
        for (let k = 0; k < 7; k++) g.dot(75 + rnd(k, seed) * 41, rnd(k, 9) * 15, (Math.floor(t * 4) + k) % 5 ? g.faint : C.gold);
        const e = hold(t, 1, 6, 0.8);
        g.disc(83, 19 - e * 12, 3.6, (x, j) => rnd(x >> 1, j >> 1) > 0.55 ? C.green : C.blue);
      }
      if (t > 0.9 && t < 6.3) {
        g.sprite(LANDER, 97, y, { s: 11121853, w: g.dark ? C.white : 14673900, k: C.black, y: C.gold, o: C.yellow }, { edge: true });
        if (land > 0.05 && land < 0.97 || away2 > 0) for (let k = 0; k < 4; k++) g.rect(102 + (k & 1), y + 10 + k, 2, 1, t * 15 + k & 1 ? C.orange : C.gold);
      }
      const flag = span(t, 3.3, 3.6) * (1 - span(t, 5.4, 5.6)), hop = t > 2.8 && t < 5.4 ? Math.abs(Math.sin((t - 2.8) * 4)) * 5 : 0, wx = 97 - span(t, 2.8, 3.9) * 10 + span(t, 4.4, 5.4) * 10;
      if (flag > 0) {
        g.rect(77, 20 - 11 * flag, 1, 11 * flag, C.white * +g.dark || g.soft);
        g.rect(78, 20 - 11 * flag, 6, 4 * flag, C.red);
      }
      if (t > 2.8 && t < 5.4) g.sprite(WALKER, wx, 14 - hop, { w: g.dark ? C.white : 12174540, b: C.yellow }, { edge: true });
    }
  },
  {
    id: "tennis",
    title: "Tennis for Two",
    tier: "uncommon",
    about: ["dev", "number"],
    seconds: 6.4,
    start: () => (g, t) => {
      const on2 = hold(t, 0.1, 6.1, 0.4), rally = (t - 0.7) / 0.82, n = Math.floor(rally), p = rally - n, play2 = rally >= 0 && n < 6, right = n % 2 === 0, x = play2 ? right ? 20 + p * 74 : 94 - p * 74 : -9, y = 24 - Math.sin(p * Math.PI) * 21;
      g.word((i, j) => {
        const k = letterAt(i, j);
        return k === 1 || k === 2 || k === 3 ? dither(i, j, 1 - on2 * 0.8) ? g.ink : g.faint : g.ink;
      });
      if (play2) {
        const hit3 = Math.max(0, 1 - p * 3);
        g.letter(right ? 0 : 4, mix(g.ink, C.green, hit3), {});
      }
      if (on2 > 0.4) {
        g.rect(57, 24, 3, 16, NONE);
        g.rect(58, 25, 1, 15, C.green);
        g.rect(0, 39, W * on2, 1, C.green);
      }
      if (play2) {
        for (let k = 5; k >= 0; k--) {
          const q = p - k * 0.045;
          if (q < 0) continue;
          const i = right ? 20 + q * 74 : 94 - q * 74, j = 24 - Math.sin(q * Math.PI) * 21;
          if (k) g.rect(i, j, 2, 2, mix(C.green, g.dark ? 2434341 : C.white, k / 6));
          else {
            g.rect(x - 1, y - 1, 6, 6, NONE);
            g.rect(x, y, 4, 4, C.green);
          }
        }
      }
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/memes.ts
var eyes = (g, x, y, look, c = C.white) => {
  for (const d of [-5, 3]) {
    g.rect(x + d - 1, y - 1, 5, 6, NONE);
    g.rect(x + d, y, 3, 4, c);
    g.rect(x + d + 1 + look, y + 1, 1, 2, C.black);
  }
};
var CAT = ["k.....k.....", "kk...kk.....", "kkkkkkk.....", "kykkkyk.....", "kkkpkkk.....", ".kkkkk......", ".kkkkkkkkk..", ".kkkkkkkkkk.", ".kkkkkkkkkkk", ".k.k..k.k..k"];
var typed = (s, t, a, v = 14) => s.slice(0, clamp(Math.floor((t - a) * v), 0, s.length));
var caption = (g, s, y = 33, c = C.white) => {
  const w = textWidth(s);
  g.rect(58 - w / 2 - 3, y - 2, w + 6, 9, C.black);
  text(g, s, 58 - w / 2, y, c);
};
var HERO = (f) => ["..mmm..", ".mmmmm.", ".mkskm.", "..sss..", ".ccccc.", "cclllcc", "c.ccc.c", "s.ccc.s", "..p.p..", ...f % 2 ? [".pp.pp."] : ["..ppp.."]];
var axe = (g, x, y, a, size = 1, around = NONE) => {
  for (const pass of [1, 0]) for (let v = -2; v < 25 * size; v += 0.5) for (let u = -9 * size; u <= 9 * size; u += 0.5) {
    const q = v / size, e = Math.abs(u) / size, blade = q > 13 && q < 24 && e > 0.9 && e < 7.6 && Math.abs(q - 18.5) < 1.6 + e * 0.52, shaft = e < 0.9 && q > -1 && q < 23;
    if (!blade && !shaft) continue;
    const c = shaft ? q < 4 ? C.red : 4868682 : e > 6.3 ? C.white : u < 0 ? 13884386 : 11121853, X = x + Math.sin(a) * v + Math.cos(a) * u, Y = y - Math.cos(a) * v + Math.sin(a) * u;
    if (pass) g.rect(X - 1, Y - 1, 3, 3, around);
    else g.dot(X, Y, c);
  }
};
var name = (g, s, y, scale, c) => {
  const x = 58 - textWidth(s, scale) / 2;
  text(g, s, x + 1, y + 1, C.black, scale);
  text(g, s, x, y, c, scale);
};
var MEMES = [
  {
    id: "six-seven",
    title: "Six, seven",
    tier: "meme",
    until: "2027-07-01",
    about: ["number"],
    seconds: 5.6,
    best: 0.45,
    start: () => (g, t) => {
      const p = over(t, 0.3, 0.7) * (1 - over(t, 4.8, 5.3)), s = Math.sin((t - 0.7) * 8.5) * 5.5 * p, six = { x: 25, w: 24, rows: ["###", "#..", "###", "#.#", "###"] }, seven = { x: 50, w: 24, rows: ["###", "..#", "..#", "..#", "..#"] }, sq = Math.abs(1 - over(t, 0.3, 0.7) * 2), sz = t < 4.8 ? sq : Math.abs(1 - over(t, 4.8, 5.3) * 2), num = t > 0.5 && t < 5.05;
      WORD.forEach((_, i) => {
        if (i !== 1 && i !== 2) g.letter(i, g.ink, { sy: 1 - 0.12 * Math.abs(s / 7) * (i % 2 ? 1 : 0.6) });
      });
      const k = Math.max(0.05, sz) * (1 - 0.26 * p);
      for (const [l, i, d] of [[six, 1, 1], [seven, 2, -1]]) {
        g.letter(num ? l : i, num ? i === 1 ? C.blue : C.red : g.ink, { sx: Math.max(0.05, sz), sy: k + 0.26 * p * 0 + (sz < 1 ? 0 : 0), dy: -3 * p + d * s * 0.8, foot: 0.4 });
        if (p === 1) {
          const y = 32 + d * s * 0.8, x = mid(i);
          g.rect(x - 9, y - 1, 19, 7, NONE);
          g.rect(x - 8, y, 17, 4, C.skin);
          g.rect(x - 8 + (i === 1 ? -1 : 15), y - 2, 3, 4, C.skin);
          for (let n = 0; n < 3; n++) g.rect(x - 5 + n * 5, y + 1, 1, 3, C.tan);
        }
      }
    }
  },
  {
    id: "awkward-monkey",
    title: "Awkward monkey",
    tier: "meme",
    about: ["image"],
    seconds: 6.4,
    best: 0.7,
    start: () => (g, t) => {
      const p = over(t, 0.2, 0.9) * (1 - over(t, 5.5, 6.2)), look = t < 1.6 ? 0 : t < 2.5 ? -2 : t < 3.1 ? 0 : t < 4 ? 2 : 0, teeth = t > 4.1 && t < 5.6 ? back(span(t, 4.1, 4.3)) : 0, dark = 7030055, face2 = 15055242, x = 62, y = 20 + (teeth ? Math.sin(t * 40) * 0.5 : 0);
      g.word(g.ink, [2]);
      if (p < 0.5) {
        ring(g, 62, 20, [12 + 4 * p, 20 - 2 * p, 14 * p], [4 * (1 - p * 2), 12 * (1 - p * 2), 0], mix(g.ink, dark, p * 2));
        return;
      }
      g.disc(x, y, 19, (u, v) => Math.abs(v - 20) < 21 && Math.hypot((u - x) / 1.04, v - y) < 18.5 ? NONE : g.get(u, v));
      for (const d of [-1, 1]) {
        g.disc(x + d * 17, y - 1, 5.6, NONE);
        g.disc(x + d * 17, y - 1, 4.8, dark);
        g.disc(x + d * 17, y - 1, 2.6, face2);
      }
      g.disc(x, y, 16.5 * Math.min(1, p * 1.1), (u, v) => (u * 7 + v * 3) % 11 ? dark : 8213553);
      for (const d of [-1, 1]) g.disc(x + d * 5, y - 4, 6.4, face2);
      g.disc(x, y + 6, 9, face2);
      for (const d of [-1, 1]) {
        g.disc(x + d * 5, y - 4, 4.4, C.white);
        g.rect(x + d * 5 - 1 + look, y - 5, 3, 3, C.black);
        if (teeth) g.rect(x + d * 5 - 4, y - 10, 8, 1, dark);
      }
      g.rect(x - 1, y + 2, 1, 1, dark);
      g.rect(x + 1, y + 2, 1, 1, dark);
      if (teeth) {
        const w = 15 * Math.min(1, teeth);
        g.rect(x - w / 2 - 1, y + 5, w + 2, 7, C.wine);
        g.rect(x - w / 2, y + 6, w, 5, C.white);
        for (let k = 2; k < w; k += 3) g.rect(x - w / 2 + k, y + 6, 1, 5, 13224393);
        g.rect(x - w / 2, y + 8, w, 1, 13224393);
      } else g.rect(x - 4, y + 8, 9, 1, dark);
    }
  },
  {
    id: "off-screen-man",
    title: "Off Screen Man",
    tier: "meme",
    until: "2027-12-31",
    about: ["video"],
    seconds: 7,
    best: 0.72,
    start: () => (g, t) => {
      const on2 = over(t, 0.2, 0.7) * (1 - over(t, 6.3, 6.9)), x = -18 + span(t, 0.5, 2.2) * 140, fight = t > 2.2 && t < 3.6, shake = fight ? Math.round((rnd(frameOf(t, 14)) - 0.5) * 3) : 0, card = over(t, 3.6, 3.9) * (1 - over(t, 5.9, 6.3)), deep = 1006122;
      WORD.forEach((_, i) => g.letter(i, mix(g.ink, C.green, on2), { dx: shake }));
      if (t > 0.5 && x < W) g.sprite(HERO(frameOf(t, 8)), x, 19, { m: deep, s: C.skin, k: C.black, c: C.leaf, l: 10285230, p: deep }, { edge: true, scale: 2 });
      if (fight) {
        const k = frameOf(t, 10);
        for (let y = 0; y < H; y++) {
          const w = 5 + rnd(y >> 1, k) * 17;
          for (let u = W - Math.ceil(w); u < W; u++) if (dither(u, y, (u - W + w) / w * 1.3)) g.dot(u, y, k % 2 ? 10285230 : deep);
        }
        for (let n = 0; n < 9; n++) {
          const f = (t * 2.4 + rnd(n)) % 1;
          g.rect(W - f * 44, rnd(n, 3) * 30 + f * f * 10, 3, 2, n % 2 ? C.leaf : 10285230);
        }
      }
      if (card > 0) {
        const h = Math.round(H * card), y0 = 20 - h / 2;
        g.rect(0, y0, W, h, (u, y) => (u + y + Math.floor(t * 20)) % 12 < 6 ? deep : 805667);
        g.rect(0, y0, W, 1, 10285230);
        g.rect(0, y0 + h - 1, W, 1, 10285230);
        if (card > 0.95) {
          name(g, "OFF SCREEN", 5, 2, 10285230);
          name(g, "MAN", 19, 3, C.white);
        }
      }
    }
  },
  {
    id: "almost-man",
    title: "Almost Man",
    tier: "meme",
    until: "2027-12-31",
    about: ["number"],
    seconds: 7.4,
    best: 0.7,
    start: () => {
      const bolt = (g, x, seed, to, c, around = NONE) => {
        let u = x, y = 0;
        while (y < to) {
          const n = x + (rnd(y, seed) - 0.5) * 18, m = Math.min(to, y + 6);
          g.line(u, y, n, m, around, 5);
          g.line(u, y, n, m, c, 3);
          g.line(u, y, n, m, C.white);
          u = n;
          y = m;
        }
      };
      const puff = new Grid(), GREEN = 10285230;
      return (g, t) => {
        const on2 = over(t, 0.2, 0.7) * (1 - over(t, 6.7, 7.3)), x = -16 + out(span(t, 0.6, 1.7)) * 62, lift = over(t, 1.7, 2.1), power = span(t, 1.9, 3.2), shot = t - 3.25, beam = shot > 0 ? Math.min(clamp(shot / 0.08), 1 - over(shot, 0.45, 0.65)) : 0, gone = clamp(shot / 0.75), card = over(t, 4.2, 4.5) * (1 - over(t, 6.3, 6.7)), strikes = [2, 2.35, 2.65, 2.9, 3.08, 4.6, 5.3, 5.9], hit3 = strikes.findIndex((s) => t >= s && t < s + 0.13), a = 0.5 - 0.5 * lift + (shot < 0 ? Math.sin(t * 11) * 0.08 * (1 - lift) : 0), hero = { m: C.black, s: C.skin, k: C.white, c: 5921370, l: C.red, p: C.black };
        WORD.forEach((_, i) => g.letter(i, mix(g.ink, mix(i % 2 ? 7171437 : 10132122, C.gold, shot < 0 ? power * 0.35 * (0.6 + 0.4 * Math.sin(t * 30)) : 0), on2)));
        if (t > 0.6 && shot < 0.04) {
          const hx = x + 13, hy = 33 - lift * 5;
          if (hit3 >= 0 && hit3 < 5) bolt(g, hx + (hit3 % 2 ? 7 : -7), hit3 + 3, 15, C.gold);
          g.sprite(HERO(t < 1.7 ? frameOf(t, 11) : 0), x, 19, hero, { edge: true, scale: 2 });
          axe(g, hx + lift, hy, a, 0.8);
          for (let k = 0; k < 16 * power; k++) {
            const d = rnd(k, frameOf(t, 14)) * TAU, r = 9 + rnd(k, frameOf(t, 14) + 5) * 12;
            g.rect(hx + Math.cos(d) * r, 13 + Math.sin(d) * r * 0.8, 2, 1, k % 2 ? C.gold : C.white);
          }
        }
        if (shot >= 0.04 && gone < 1) {
          puff.wipe();
          puff.sprite(HERO(0), x, 19, hero, { scale: 2 });
          for (let i = 0; i < W * H; i++) if (puff.px[i] >= 0 && rnd(i) > gone) {
            const f = gone * (0.3 + rnd(i, 2));
            g.dot(i % W - f * 46, (i / W | 0) + (rnd(i, 3) - 0.5) * f * 34, gone < 0.7 ? mix(puff.px[i], GREEN, 0.35 + gone) : GREEN);
          }
        }
        if (shot >= 0.04 && t < 4.5) {
          const q = clamp(shot / 0.6);
          axe(g, x + 14 + q * 8, 28 - q * 11 - Math.sin(q * Math.PI) * 12, q < 1 ? q * 9.1 : 9.1 + Math.sin(shot * 40) * 0.14 * Math.exp(-(shot - 0.6) * 5), 0.8);
        }
        if (beam > 0) {
          const h = 8 * beam + Math.sin(t * 60) * 1.2, x0 = shot < 0.08 ? W - (W - x) * clamp(shot / 0.08) : -2;
          for (let u = Math.max(0, Math.floor(x0)); u < W; u++) for (let v = -h; v <= h; v++) {
            const e = Math.abs(v) / h;
            g.dot(u, 27 + v, e < 0.35 ? C.white : e < 0.7 ? GREEN : (u + frameOf(t, 30) * 3) % 7 < 5 ? C.green : NONE);
          }
        }
        if (t > 1.7 && shot < 0.5) {
          const v = Math.min(99, Math.round(power * 99)), up = stay(t, 1.7, 3.75, 0.15);
          if (up > 0.9) {
            g.rect(68, 1, 47, 11, NONE);
            g.rect(69, 2, 45, 9, C.black);
            text(g, `${v}% WON`, 73, 4, shot > 0 ? C.red : C.gold);
          }
        }
        if (card > 0) {
          const h = Math.round(H * card), y0 = 20 - h / 2;
          g.rect(0, y0, W, h, C.black);
          g.rect(0, y0, W, 1, C.red);
          g.rect(0, y0 + h - 1, W, 1, C.red);
          if (card > 0.95) {
            const flash = hit3 >= 5;
            if (flash) {
              bolt(g, 9, hit3, 40, C.gold, C.black);
              bolt(g, 108, hit3 + 5, 40, C.gold, C.black);
            } else for (const [u, k] of [[9, 3], [108, 8]]) {
              let a2 = u, y = 0;
              while (y < 38) {
                const n = u + (rnd(y, k) - 0.5) * 12;
                g.line(a2, y + 1, n, y + 7, C.yellow, 2);
                a2 = n;
                y += 6;
              }
            }
            name(g, "ALMOST", 3, 3, flash ? C.white : 12895428);
            name(g, "MAN", 22, 3, C.red);
            axe(g, 86, 38, 0.5, 0.78, C.black);
          }
        }
      };
    }
  },
  {
    id: "power-up",
    title: "Power level",
    tier: "meme",
    about: ["number"],
    seconds: 6.6,
    best: 0.55,
    start: (seed) => (g, t) => {
      const p = over(t, 0.4, 2.8) * (1 - over(t, 5.6, 6.3)), burst = t > 2.8 && t < 5.6, hot = stay(t, 2.5, 5.9, 0.5), shake = p > 0.15 && p < 1 || burst ? Math.round(Math.sin(t * 70) * p * 1.4) : 0;
      if (p > 0) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let d = 99;
        for (const l of WORD) d = Math.min(d, Math.hypot(Math.max(l.x - x, 0, x - l.x - l.w + 1), 0));
        const lick = Math.sin(x * 0.35 + t * 9) * 3 + Math.sin(x * 0.8 - t * 13) * 2 + (H - y) * 0.12, h = p * 46 + lick;
        if (H - y < h && dither(x, y + frameOf(t, 16), 0.45 + 0.3 * p) && d < 20) g.dot(x, y, mix(C.blue, rnd(x, y + frameOf(t, 14)) > 0.5 ? C.gold : C.yellow, hot));
      }
      for (let k = 0; k < 9; k++) {
        const f = clamp((t - 0.7 - rnd(k) * 1.2) / 2.4);
        if (f > 0 && f < 1 && t < 5) g.rect(rnd(k, seed) * W, 38 - f * 42, 3, 3, C.grey);
      }
      WORD.forEach((_, i) => {
        g.letter(i, mix(mix(g.ink, C.blue, p * 0.3), C.white, hot), { dx: shake, sy: 1 - 0.16 * p });
        if (burst) {
          const l = WORD[i];
          for (let k = 0; k < 4; k++) {
            const x = l.x + 2 + k * (l.w - 4) / 3.4, h = 7 + k % 2 * 3 + Math.sin(t * 20 + k + i) * 1;
            for (let j = 0; j < h; j++) g.rect(x - (h - j) * 0.22 + 1 + shake, 14 - j - (i === 4 ? -7 : 7), Math.max(1, (h - j) * 0.45), 1, C.gold);
          }
        }
      });
      if (burst) {
        const n = Math.floor(out(span(t, 2.8, 4.6)) * 9999);
        tag(g, `${n}`, 58, 29, C.red, 1);
      }
    }
  },
  {
    id: "face-off",
    title: "The stare before the fight",
    tier: "meme",
    about: ["video"],
    seconds: 6.2,
    best: 0.45,
    start: () => (g, t) => {
      const on2 = stay(t, 0.3, 3.1, 0.25), slash = span(t, 3.1, 3.3), split = over(t, 4, 4.6) * (1 - over(t, 5.3, 6));
      g.word((_x, _y) => g.ink);
      if (on2 > 0) {
        const h = 18 * on2;
        for (const [y0, c, dir] of [[1, C.red, 1], [21, C.blue, -1]]) {
          g.rect(0, y0 - 1 + 9 - h / 2, W, h + 1, NONE);
          g.rect(0, y0 + 9 - h / 2, W, h - 1, (x, y) => rnd(y, Math.floor((x * dir * -1 + t * 260) / 26)) > 0.62 ? C.white : c);
          if (on2 === 1) {
            const x = 58 + dir * (t - 1.6) * 8;
            g.rect(x - 27, y0 + 3, 54, 12, C.skin);
            for (const d of [-1, 1]) {
              g.rect(x + d * 14 - 8, y0 + 7, 16, 5, C.white);
              g.rect(x + d * 14 - 3 + dir * 2, y0 + 7, 5, 5, c);
              g.rect(x + d * 14 - 2 + dir * 2, y0 + 8, 2, 3, C.black);
              for (let k = 0; k < 18; k++) g.rect(x + d * (5 + k), y0 + 7 - k * 0.22, 1, 2, C.black);
            }
          }
        }
      }
      if (slash > 0 && t < 3.6) {
        g.line(118, -2, 118 - 122 * slash, 42 * slash, NONE, 5);
        g.line(118, -2, 118 - 122 * slash, 42 * slash, C.white, 3);
        g.line(118, -2, 118 - 122 * slash, 42 * slash, C.blue);
      }
      if (split > 0) {
        for (let i = 0; i < W * H; i++) g.px[i] = NONE;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) {
          const low2 = y > 40 - x * 0.345;
          g.dot(x + (low2 ? 1 : -1) * Math.round(split * 5), y + (low2 ? 1 : -1) * Math.round(split * 2.4), g.ink);
        }
      }
    }
  },
  {
    id: "sweat-drop",
    title: "Sweat drop",
    tier: "meme",
    about: ["text"],
    seconds: 5.8,
    best: 0.5,
    start: () => (g, t) => {
      const on2 = stay(t, 0.3, 5.4, 0.3), slide = over(t, 1.6, 3.6), n = Math.floor((t - 0.8) / 0.35);
      g.word(mix(g.ink, g.soft, on2));
      if (on2 > 0.8) {
        for (const i of [1, 2]) {
          g.rect(mid(i) - 3, 11, 2, 1, C.white);
          g.rect(mid(i) + 1, 11, 2, 1, C.white);
        }
        for (let k = 0; k < Math.min(3, n); k++) g.rect(46 + k * 9, 2, 4, 4, g.dark ? C.white : C.black);
      }
      for (const [x, y, s] of [[48, 9, 1], [73, 5, 1.25], [114, 10, 0.9]]) {
        const d = y + slide * 9;
        if (on2 < 0.5) continue;
        const c = 7327999;
        g.disc(x - 2, d + 5 * s, 5.4 * s, NONE);
        g.disc(x - 2, d + 5 * s, 4.2 * s, c);
        for (let k = 0; k < 8 * s; k++) g.rect(x - 2 - k * 0.42, d - 5 * s + k, k * 0.85 + 1, 1, c);
        g.rect(x - 4, d + 4 * s, 1, 3, C.white);
      }
      const cx = 124 - (t - 1.4) * 42;
      if (t > 1.4) g.sprite(frameOf(t, 6) % 2 ? ["k...k", ".k.k.", "..k.."] : [".....", "kkkkk", "..k.."], cx, 14 + Math.sin(t * 5) * 2, { k: g.dark ? C.white : C.black }, { edge: true });
    }
  },
  {
    id: "blossoms",
    title: "Cherry blossom moment",
    tier: "meme",
    about: ["image"],
    seconds: 6.4,
    best: 0.55,
    start: (seed) => (g, t) => {
      const on2 = stay(t, 0.3, 6, 0.6), look = over(t, 1.4, 2.2) * (1 - over(t, 5.2, 5.9));
      g.word((x, y) => dither(x, y, on2 * 0.9) ? mix(g.ink, C.pink, 0.28 * on2) : g.ink, [3, 4]);
      g.letter(3, mix(g.ink, C.pink, 0.5 * on2), { dx: 1 * look, sy: 1 - 0.04 * look });
      g.letter(4, mix(g.ink, C.pink, 0.5 * on2), { dx: -1 * look, sy: 1 });
      for (let k = 0; k < 34; k++) {
        const x = (rnd(k, seed) * 150 + t * (14 + rnd(k, 2) * 16)) % 150 - 16, y = (rnd(k, 3) * 60 + t * (5 + rnd(k, 4) * 8)) % 60 - 10 + Math.sin(t * 2 + k) * 3;
        if (rnd(k, 9) < on2) {
          g.rect(x, y, 2, 2, k % 3 ? C.pink : 16765411);
          g.dot(x + 2, y + 1, C.pink);
        }
      }
      if (look > 0.8) {
        for (const [x, d] of [[80, 1], [106, -1]]) {
          g.rect(x - 1, 12, 5, 6, NONE);
          g.rect(x, 13, 3, 4, C.white);
          g.rect(x + (d > 0 ? 2 : 0), 14, 1, 2, C.black);
          g.rect(x - 1, 19, 4, 1, C.red);
        }
        const b = 1 + Math.abs(Math.sin(t * 5)) * 0.5;
        g.sprite([".rr.rr.", "rrrrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."], 88, 1 - b, { r: C.red }, { edge: true });
      }
    }
  },
  {
    id: "glow-up",
    title: "Loading, 0 to 100",
    tier: "meme",
    until: "2027-07-01",
    about: ["image"],
    seconds: 6.4,
    best: 0.8,
    start: () => (g, t) => {
      const p = span(t, 0.8, 3.8), v = Math.round(p < 0.7 ? p / 0.7 * 68 : 68 + (p - 0.7) / 0.3 * 32), done = t > 3.9, end = over(t, 5.4, 6.2), on2 = stay(t, 0.3, 4, 0.3), q = Math.max(1, Math.round(6 - v / 20));
      g.word((x, y) => {
        if (done) {
          if (t < 4.15 && !dither(x, y, (t - 3.9) * 4)) return g.soft;
          const c = hue(x / W * 0.8 + t * 0.35, 0.9, 0.6), sh = Math.abs((t - 3.9) * 90 - x - y * 0.6) < 6;
          return dither(x, y, end) ? g.ink : sh ? C.white : c;
        }
        const X = Math.floor(x / q) * q + (q >> 1), Y = Math.floor(y / q) * q + (q >> 1);
        return on2 > 0.5 && p < 1 && letterAt(X, Y) < 0 ? NONE : mix(g.ink, x < W * v / 100 ? g.soft : g.faint, Math.max(on2, t > 3.6 && !done ? 1 : 0));
      });
      if (on2 > 0.3) tag(g, `${v}%`, 58, 11, C.black, 2, on2);
      if (done && t < 5.4) for (let k = 0; k < 16; k++) {
        const f = (t * 0.9 + rnd(k)) % 1, x = rnd(k, 3) * W, y = rnd(k, 4) * H, s = Math.sin(f * Math.PI) * 3;
        g.rect(x - s, y, s * 2 + 1, 1, C.white);
        g.rect(x, y - s, 1, s * 2 + 1, C.white);
      }
    }
  },
  {
    id: "my-year",
    title: "Definitely my year",
    tier: "meme",
    until: "2027-02-15",
    about: ["number"],
    seconds: 6.8,
    best: 0.45,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.4, 0.4), up = bounce(span(t, 0.6, 1.4)), slip = over(t, 3.2, 3.5), fall = into(span(t, 4.2, 5));
      g.word(mix(g.ink, g.faint, on2));
      if (t < 0.6 || fall >= 1) {
        if (t > 4.9 && t < 6.2) caption(g, "OK, NEXT YEAR");
        return;
      }
      const y0 = -34 + 38 * up + fall * 50, a = slip * 0.32;
      const pts = [];
      let k = 0;
      const fake = { rect: (x2, y, w, h) => pts.push([x2, y, w, h, k]) };
      let x = 58 - textWidth("2027", 5) / 2;
      for (const c of "2027") {
        text(fake, c, x, 0, 0, 5);
        x += 20;
        k++;
      }
      for (const pass of [1, 0]) for (const [u, v, w, h, n] of pts) for (let j = -pass; j < h + pass; j++) for (let i = -pass; i < w + pass; i++) {
        const X = u + i - 20, Y = v + j;
        g.dot(20 + X * Math.cos(a) - Y * Math.sin(a), y0 + X * Math.sin(a) + Y * Math.cos(a), pass ? NONE : frameOf(t, 6) % 2 ? LAMPS[n] : C.gold);
      }
      if (t > 1.6 && t < 3.2) for (let n = 0; n < 26; n++) {
        const f = t - 1.6;
        g.rect(rnd(n) * W, -4 + f * 30 * (0.5 + rnd(n, 2)), 2, 2, LAMPS[n % 4]);
      }
    }
  },
  {
    id: "thrown-hands",
    title: "Throwing hands",
    tier: "meme",
    until: "2027-06-01",
    about: ["video"],
    seconds: 6,
    best: 0.5,
    start: () => (g, t) => {
      const on2 = stay(t, 0.3, 5.6, 0.3), k = frameOf(t, 7), fight = t > 1.2 && t < 4.8, ko = over(t, 4.2, 4.5) * (1 - over(t, 5.3, 5.8));
      WORD.forEach((_, i) => {
        if (i !== 1 && i !== 2) g.letter(i, mix(g.ink, g.soft, on2));
      });
      for (const [i, d, c] of [[1, 1, C.red], [2, -1, C.blue]]) {
        const hit3 = fight && (k + i) % 2 ? 1 : 0, lean = fight ? (hit3 ? 0.1 : -0.12) * d : 0;
        turned(g, i, i === 2 ? lean + ko * 1.4 : lean, g.ink, { dx: -d * 5 * on2 + (i === 2 ? ko * 4 : 0), dy: i === 2 ? ko * 6 : fight ? -Math.abs(Math.sin(t * 11 + i)) * 2 : 0, s: 1 - 0.12 * on2 });
        if (on2 < 0.6 || i === 2 && ko > 0.3) continue;
        const x = mid(i) - d * 5;
        eyes(g, x + d * 2, 5, d > 0 ? 1 : -1);
        for (const s of [0, 1]) {
          const out_ = fight && (k + i + s) % 2 ? 9 : 0, gx = x + d * (9 + out_ * 0.9), gy = 18 + s * 8 + (out_ ? -3 : 0);
          g.disc(gx, gy, 4.6, NONE);
          g.disc(gx, gy, 3.8, c);
          g.rect(gx - d * 5, gy - 1, 2, 3, C.white);
        }
      }
      if (fight && t < 4.2) {
        const n = frameOf(t, 7);
        if (n % 2) {
          for (let a = 0; a < 6; a++) {
            const q = a / 6 * TAU + n;
            g.line(50 + Math.cos(q) * 3, 14 + Math.sin(q) * 3, 50 + Math.cos(q) * 7, 14 + Math.sin(q) * 7, C.gold);
          }
        }
      }
      if (ko > 0.5) tag(g, "KO", 50, 2, C.gold, 1);
    }
  },
  {
    id: "wizard-cat",
    title: "Wizard at the keyboard",
    tier: "meme",
    until: "2027-07-01",
    about: ["text", "dev"],
    seconds: 6.4,
    best: 0.55,
    start: (seed) => (g, t) => {
      const on2 = stay(t, 0.2, 6.1, 0.5), y = 44 - 42 * on2, k = frameOf(t, 13), S = "ABRACADABRA";
      g.word(mix(g.ink, g.faint, on2));
      if (on2 <= 0) return;
      g.rect(35, y + 12, 46, 30, NONE);
      g.sprite(["....p....", "...ppp...", "...pgp...", "..ppppp..", ".ppppgpp.", "ppppppppp"], 45, y - 2, { p: C.violet, g: C.gold }, { edge: true, scale: 2 });
      g.sprite(["k.....k", "kk...kk", "kkkkkkk", "kykkkyk", "kkkpkkk", ".kkkkk."], 47, y + 10 + k % 2, { k: 3816004, y: C.green, p: C.pink }, { edge: true, scale: 2 });
      g.rect(34, y + 28, 48, 10, NONE);
      g.rect(35, y + 29, 46, 8, g.dark ? 14342874 : 5921370);
      for (let a = 0; a < 11; a++) for (let b = 0; b < 2; b++) g.rect(37 + a * 4, y + 30 + b * 3, 3, 2, (a + b * 3 + k * 5) % 7 === 0 ? C.gold : g.dark ? 9079434 : 12434877);
      for (const d of [0, 1]) g.rect(45 + d * 20, y + 25 + (k + d) % 2 * 3, 6, 5, 3816004);
      if (on2 === 1) for (let n = 0; n < 12; n++) {
        const f = (t * 0.8 + rnd(n, seed)) % 1, s = n % 2 ? 1 : -1;
        text(g, S[n % S.length], 58 + s * (24 + rnd(n, 2) * 28), 34 - f * 36, [C.violet, C.gold, C.blue][n % 3], 1, true);
      }
    }
  },
  {
    id: "fill-the-gaps",
    title: "We will fill the gaps",
    tier: "meme",
    until: "2027-07-01",
    about: ["image"],
    seconds: 6.6,
    best: 0.55,
    start: () => (g, t) => {
      const gaps = [24, 49, 74, 91], at = (k2) => 0.7 + k2 * 0.85, gone = over(t, 5.3, 6.2);
      g.word();
      gaps.forEach((x2, k2) => {
        const p = span(t, at(k2), at(k2) + 0.5) * H;
        for (let y2 = 0; y2 < p; y2++) for (const u of [x2]) if (!dither(u, y2, gone)) g.dot(u, y2, C.gold);
        if (gone < 0.5 && p > 0) g.rect(x2 - 1, Math.max(0, p - 4), 3, Math.min(4, p), C.gold);
      });
      const k = clamp(Math.floor((t - 0.3) / 0.85), 0, 3), f = t - at(k), y = f < 0 ? 0 : span(f, 0, 0.5) * 38, x = gaps[k] - (f < -0.1 && k ? 0 : 0);
      if (t > 0.4 && t < 4.4) {
        g.sprite(["......bb", ".....bb.", "..iibb..", ".iiii...", "iiii....", "iii....."], x - 1, y - 7 + Math.sin(t * 24) * 1, { i: 12174540, b: C.brown }, { edge: true, scale: 2 });
        g.rect(x - 1, y + 2, 4, 2, C.gold);
      }
      if (t > 4.3 && t < 5.6) {
        for (let n = 0; n < 5; n++) {
          const a = rnd(n) * W, b = rnd(n, 2) * 30, s = Math.sin((t * 1.4 + rnd(n)) % 1 * Math.PI) * 4;
          g.rect(a - s, b, s * 2 + 1, 1, C.gold);
          g.rect(a, b - s, 1, s * 2 + 1, C.gold);
        }
        caption(g, "LIKE NEW", 32);
      }
    }
  },
  {
    id: "two-doors",
    title: "Easy choice",
    tier: "meme",
    until: "2027-07-01",
    about: ["dev"],
    seconds: 6.4,
    best: 0.6,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.1, 0.4), x = 104 - over(t, 1.2, 2) * 40, pick = over(t, 2.6, 3.3), inn = over(t, 3.3, 3.7), shut = t > 3.8 && t < 5.6;
      WORD.forEach((_, i) => {
        if (i === 0 || i === 3) g.letter(i, mix(g.ink, g.faint, on2));
      });
      for (const [i, s, c] of [[1, "SLEEP", C.green], [2, "REELS", C.red]]) {
        const cut = 40 * on2;
        if (on2 < 1) {
          g.letter(i, (_x, y) => y >= cut ? g.ink : NONE);
          if (on2 < 0.05) continue;
        }
        const X = WORD[i].x + (i === 1 ? -9 : 9) * on2;
        if (on2 < 1) {
          g.rect(X, 0, 24, cut, c);
          continue;
        }
        g.rect(X - 1, 0, 26, 40, NONE);
        g.rect(X, 0, 24, 40, c);
        g.rect(X + 2, 9, 20, 31, i === 2 && t > 2.9 && t < 3.8 ? C.black : mix(c, C.black, 0.35));
        g.rect(X + 18, 24, 2, 2, C.gold);
        text(g, s, X + 12 - textWidth(s) / 2, 2, i === 1 ? C.black : C.white);
        if (i === 2 && shut) {
          for (let y = 11; y < 40; y++) for (let u = X + 2; u < X + 22; u++) if (rnd(u >> 1, (y >> 1) + frameOf(t, 7)) > 0.72) g.dot(u, y, LAMPS[(u + y) % 4]);
        }
      }
      const px = on2 < 1 ? 0 : x - 104 + pick * 8, sc = 1 - 0.5 * over(t, 0.8, 1.3) * (1 - over(t, 5.2, 5.8));
      if (inn < 1 && t < 5.2) g.letter(4, g.ink, { dx: px * (t < 5 ? 1 : 0), sx: sc * (1 - inn * 0.5), sy: sc * (1 - inn * 0.5), foot: 1, dy: -Math.abs(Math.sin(t * 13)) * 3 * (t > 1.2 && t < 3.3 ? 1 : 0) });
      else g.letter(4, g.ink, { sy: back(span(t, 5.2, 5.8)), foot: 1 });
    }
  },
  {
    id: "made-up-study",
    title: "According to a study I made up",
    tier: "meme",
    until: "2027-07-01",
    about: ["number"],
    seconds: 6.6,
    best: 0.7,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.3, 0.5), a = over(t, 1, 2.6) * TAU * 0.97;
      g.word((x, y) => dither(x, y, on2) ? NONE : g.ink);
      if (on2 < 1) return;
      const r = 16;
      g.disc(24, 20, r + 1, (x, y) => {
        const d = (Math.atan2(y - 20, x - 24) + TAU + 1.57) % TAU;
        return Math.hypot(x - 24, y - 20) > r ? NONE : d < a ? C.gold : t > 2.6 && d >= TAU * 0.97 ? C.blue : g.faint;
      });
      const s = `${Math.round(a / TAU * 100)}%`;
      text(g, s, 47, 5, C.gold, 3);
      if (t > 2.6) {
        text(g, typed("SHOULD NAP MORE.", t, 2.6, 26), 47, 24, g.ink);
      }
      if (t > 4 && t < 6) text(g, "*SOURCE: ME", 47, 33, C.red);
    }
  },
  {
    id: "heart-eyes",
    title: "My eyes when I see it",
    tier: "meme",
    until: "2027-07-01",
    about: ["image"],
    seconds: 6,
    best: 0.55,
    start: () => (g, t) => {
      const on2 = stay(t, 0.3, 5.6, 0.4), x = 128 - (t - 1) * 46, love = t > 1.9 && t < 5, look = clamp((x - 50) / 30, -1, 1) * 2;
      g.word();
      if (on2 > 0.3) for (const i of [1, 2]) {
        g.rect(mid(i) - 9, 8, 18, 24, (u, v) => Math.hypot((u - mid(i) + 0.5) / 9, (v - 19.5) / 12) < on2 ? C.white : g.ink);
        if (love) {
          const b = 1 + (Math.sin(t * 11) > 0 ? 1 : 0);
          g.sprite([".rr.rr.", "rrrrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."], mid(i) - 3.5 * b, 20 - 3 * b, { r: C.red }, { scale: b });
        } else {
          g.disc(mid(i) + look, 20, 4, C.black);
          g.rect(mid(i) + look - 2, 17, 2, 2, C.white);
        }
      }
      if (t > 1 && x > -16) g.sprite(["...ggg...", "..gpppg..", ".gppwppg.", ".pppppppp", ".bbbbbbb.", ".bdbdbdb.", "..bdbdb..", "..bbbbb.."], x, 31 - Math.abs(Math.sin(t * 6)) * 4 - 4, { g: C.red, p: C.pink, w: C.white, b: C.tan, d: C.brown }, { edge: true });
    }
  },
  {
    id: "tiny-knight",
    title: "Me against Monday",
    tier: "meme",
    until: "2027-07-01",
    about: ["image"],
    seconds: 6.4,
    best: 0.5,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.1, 0.4), x = 70 - over(t, 0.7, 1.4) * 8, sw = t > 2 && t < 4.2 ? Math.sin((t - 2) * 6) : 0, down = over(t, 3.6, 4) * (1 - over(t, 5.4, 5.9));
      WORD.forEach((_, i) => {
        if (i === 3 && on2 > 0.5) return;
        if (i === 0) {
          turned(g, 0, -down * 0.3, mix(g.ink, C.red, 0.6 * on2), { dx: -down * 2, s: 1 });
          return;
        }
        g.letter(i, mix(g.ink, g.faint, on2));
      });
      if (on2 <= 0.5) return;
      if (!down) text(g, "MON", 6, 1.5, C.white);
      const cx = 48 + (x - 62) * 1, y = 21 - (sw > 0 ? sw * 6 : 0), h = { k: 5922667, y: C.green, p: C.pink };
      g.sprite(CAT, cx + 10, y - 2, h, { edge: true, scale: 2 });
      g.rect(cx + 8, y - 5, 18, 6, NONE);
      g.rect(cx + 9, y - 4, 16, 5, 12174540);
      g.rect(cx + 16, y - 9, 2, 5, C.red);
      const a = -2.5 + sw * 0.75, hx = cx + 9, hy = y + 11;
      for (const [c, w] of [[NONE, 5], [14674158, 3], [C.white, 1]]) g.line(hx, hy, hx + Math.cos(a) * 30, hy + Math.sin(a) * 26, c, w);
      g.line(hx - 3, hy + 3, hx + 3, hy - 3, C.gold, 2);
      if (sw > 0.6 && t < 4) for (let k = 0; k < 6; k++) g.dot(22 + rnd(k, frameOf(t, 12)) * 12, 4 + rnd(k, 3) * 24, C.gold);
    }
  },
  {
    id: "home-alone-s",
    title: "Everybody is out",
    tier: "meme",
    until: "2027-07-01",
    about: ["audio"],
    seconds: 6.8,
    best: 0.5,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.4, 0.5), n = Math.floor(t * 3.2), f = t * 3.2 - n;
      for (let y = 0; y < H; y++) for (let x = 0; x < 91; x++) if (letterAt(x, y) < 0 && dither(x, y, on2 * 0.28)) g.dot(x, y, LAMPS[(Math.floor(x / 14 + y / 20) + n) % 4]);
      for (let i = 0; i < 4; i++) turned(g, i, on2 * Math.sin(f * Math.PI) * 0.16 * ((n + i) % 2 ? 1 : -1), mix(g.ink, LAMPS[(i + n) % 4], on2), { dy: on2 * 2 - on2 * Math.sin(f * Math.PI) * 4, s: 1 - 0.12 * on2 });
      if (on2 > 0.3) {
        g.disc(49, 2, 4, (x, y) => (x + y + n) % 3 ? 14674158 : C.white);
      }
      g.letter(4, mix(g.ink, g.faint, on2), { sy: 1 - 0.28 * on2, foot: 1 });
      if (on2 === 1) {
        for (let y = 0; y < 34; y++) if (rnd(y, frameOf(t, 12)) > 0.6) g.dot(93 + rnd(y, frameOf(t, 11)) * 22, (y + t * 26) % 38, C.blue);
        eyes(g, 104, 24, t % 3 < 1.6 ? -1 : 0);
        g.rect(102, 31, 5, 1, C.black);
        if (t > 3 && t < 5.8) text(g, "FINE.", 95, 3, C.white, 1, true);
      }
    }
  },
  {
    id: "talking-to-camera",
    title: "As seen in a documentary",
    tier: "meme",
    until: "2027-07-01",
    about: ["video"],
    seconds: 6.8,
    best: 0.6,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.4, 0.5), z = 1 + over(t, 3.4, 3.7) * 0.28 * (1 - over(t, 5.6, 6.1)), look = t > 1.6 && t < 2.5 ? -1 : t > 3.4 ? 0 : 1, talk = t > 0.9 && t < 5.4 && frameOf(t, 8) % 2;
      for (let y2 = 0; y2 < H; y2++) for (let x = 0; x < W; x++) {
        const l = letterAt(x, y2);
        if (dither(x, y2, on2)) {
          if (y2 > 33) g.dot(x, y2, 5521452);
          else g.dot(x, y2, x < 24 && x > 6 && y2 > 6 && y2 < 26 ? x === 7 || y2 === 7 || x === 23 || y2 === 25 || x === 15 ? 9073488 : 10470360 : x > 92 && x < 110 && (y2 === 12 || y2 === 23) ? 9073488 : 3885642);
        } else if (l >= 0) g.dot(x, y2, g.ink);
      }
      if (on2 < 0.6) return;
      for (const [x, y2, c] of [[94, 6, C.red], [97, 5, C.gold], [100, 7, C.blue], [104, 17, C.green], [96, 18, C.gold]]) g.rect(x, y2, 2, y2 < 12 ? 12 - y2 : 23 - y2, c);
      const s = 0.72 * z;
      turned(g, 1, 0, 14277081, { dx: 21, dy: 6 * (2 - z), s });
      g.rect(58 - 8 * z, 36 - 2, 16 * z, 6, C.wine);
      const y = 26 - 16 * s + 3;
      eyes(g, 59, y + 3, look);
      g.rect(56, y + 11, 5, talk ? 4 : 1, C.black);
      if (on2 === 1) {
        g.rect(3, 2, 14, 7, C.black);
        g.disc(6, 5, 1.4, frameOf(t, 2) % 2 ? C.red : C.wine);
        text(g, "REC", 9, 3, C.white);
        caption(g, t < 2.4 ? "IT WAS FINE." : t < 3.4 ? "I WAS CALM." : "I DELETED IT ALL.", 32);
      }
    }
  },
  {
    id: "aura-points",
    title: "Minus a thousand aura",
    tier: "meme",
    until: "2027-06-01",
    about: ["number"],
    seconds: 6.6,
    best: 0.75,
    start: () => (g, t) => {
      const walk = over(t, 0.5, 2.8), x = 26 * (1 - walk) * (t > 0.5 ? 1 : 0) + (t <= 0.5 ? over(t, 0.1, 0.5) * 26 : 0), cool = t > 0.6 && t < 2.9, trip = over(t, 2.9, 3.2) * (1 - over(t, 5.2, 5.9)), n = cool ? Math.floor(walk * 900) : Math.round(900 - 1900 * out(span(t, 3.1, 4)));
      for (let i = 0; i < 4; i++) g.letter(i, g.ink);
      if (cool) for (let k = 0; k < 14; k++) {
        const a = rnd(k, frameOf(t, 9)) * 24;
        g.rect(92 + x + a, 38 - rnd(k, frameOf(t, 7)) * 40, 1, 3, C.violet);
      }
      turned(g, 4, trip * 1.6, cool ? mix(g.ink, C.violet, 0.5) : g.ink, { dx: x - trip * 3, dy: trip * 7 - (cool ? Math.abs(Math.sin(t * 7)) * 2 : 0), s: 1 - trip * 0.08 });
      if (cool && x < 14) {
        g.rect(95 + x, 14, 18, 2, C.black);
        g.rect(96 + x, 15, 7, 4, C.black);
        g.rect(105 + x, 15, 7, 4, C.black);
        g.dot(97 + x, 16, C.white);
        g.dot(106 + x, 16, C.white);
      }
      if (t > 0.9 && t < 5.3) {
        const s = `${n >= 0 ? "+" : ""}${n} AURA`;
        tag(g, s, 46, 14, n >= 0 ? C.violet : C.red, 1, stay(t, 0.9, 5.3, 0.2));
      }
    }
  },
  {
    id: "half-drawn-horse",
    title: "Drawn until Friday",
    tier: "meme",
    about: ["vector", "image"],
    seconds: 6.8,
    best: 0.75,
    start: () => (g, t) => {
      const p = over(t, 0.3, 3.4) * 128 - 6, gone = over(t, 5.6, 6.6);
      g.word((x, y) => x < p && !dither(x, y, gone) ? NONE : g.ink);
      const keep = (x, y) => x < p && !dither(x, y, gone);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = letterAt(x, y);
        if (i < 0 || !keep(x, y)) continue;
        const e = letterAt(x - 1, y) !== i || letterAt(x + 1, y) !== i || letterAt(x, y - 1) !== i || letterAt(x, y + 1) !== i;
        if (i === 0) {
          const v = (x + y) / 50 + Math.sin(x * 0.6) * 0.05;
          g.dot(x, y, e ? C.brown : dither(x, y, v) ? 12156991 : 15780234);
        } else if (i === 1) g.dot(x, y, e ? C.brown : (x + y) % 5 === 0 ? 12156991 : 15780234);
        else if (i === 2 && e) g.dot(x, y, C.brown);
      }
      if (p > 76) for (let k = 0; k < 40; k++) {
        const x = 78 + Math.sin(k * 0.5) * 1.4, y = k * 0.92;
        if (keep(x, y)) g.rect(x, y, 2, 1, g.ink);
      }
      for (let k = 0; k < 16; k++) if (keep(78 + k, 37)) g.rect(78 + k, 37 + Math.sin(k) * 1, 1, 2, g.ink);
      const s = [[113, 11], [103, 9], [95, 14], [99, 21], [109, 24], [112, 31], [103, 36], [94, 34]];
      for (let k = 1; k < s.length; k++) if (keep(s[k][0], s[k][1])) g.line(s[k - 1][0], s[k - 1][1], s[k][0], s[k][1], g.ink, 2);
      if (p < W && t > 0.4 && t < 3.5) g.sprite([".....oo", "....ooo", "...ooo.", "..ooo..", ".too...", "kt....."], p, 14 + Math.sin(t * (6 + p * 0.2)) * 12, { o: C.yellow, t: C.tan, k: g.ink }, { edge: true });
    }
  },
  // Older ones, from the time when they came by e-mail.
  {
    id: "deal-with-it",
    title: "Deal with it",
    tier: "meme",
    about: ["image"],
    seconds: 5.8,
    best: 0.6,
    start: () => (g, t) => {
      const y = -14 + 25 * over(t, 0.6, 2.4) - into(span(t, 4.7, 5.4)) * 26, on2 = t > 2.4 && t < 4.7;
      g.word((x, v) => on2 && Math.abs(x + v - (t - 2.5) * 110) < 5 ? C.white : g.ink);
      const px = (x, v, w, h, c) => g.rect(x, y + v, w, h, c);
      if (y > -12) {
        px(23, -1, 54, 5, NONE);
        for (const x of [25, 50]) px(x, 0, 24, 13, NONE);
        px(24, 0, 52, 3, C.black);
        for (const x of [26, 51]) {
          px(x, 0, 22, 9, C.black);
          px(x + 3, 9, 16, 3, C.black);
          px(x + 3, 3, 3, 3, C.white);
          px(x + 6, 6, 3, 3, C.white);
          px(x + 9, 3, 3, 3, C.white);
        }
        g.rect(23, y - 1, 54, 1, g.ink);
      }
      if (on2) caption(g, "DEAL WITH IT", 32);
    }
  },
  {
    id: "buffering",
    title: "Buffering",
    tier: "meme",
    about: ["video"],
    seconds: 6.4,
    best: 0.5,
    start: () => (g, t) => {
      const stop = t > 0.5 && t < 3 || t > 3.7 && t < 5.3, s = stay(t, 0.2, 6, 0.3), pos = t < 0.5 ? 0.2 : t < 3 ? 0.3 : t < 3.7 ? 0.3 + (t - 3) * 0.1 : t < 5.3 ? 0.37 : 0.37 + (t - 5.3) * 0.8;
      g.word(stop ? g.soft : g.ink);
      if (stop) {
        g.disc(58, 18, 13, NONE);
        for (let k = 0; k < 8; k++) {
          const a = k / 8 * TAU, n = (8 + k - frameOf(t, 10) % 8) % 8;
          g.disc(58 + Math.cos(a) * 9, 18 + Math.sin(a) * 9, 2, mix(g.ink, g.dark ? 2434341 : 16777215, n / 8));
        }
      }
      if (s > 0.5) {
        g.rect(0, 35, W, 5, NONE);
        g.rect(0, 36, W, 3, g.faint);
        g.rect(0, 36, W * (pos + 0.06 + Math.sin(t) * 0.01), 3, g.soft);
        g.rect(0, 36, W * pos, 3, C.red);
        g.disc(W * pos, 37, 2, C.red);
      }
    }
  },
  {
    id: "blue-screen",
    title: "It ran into a problem",
    tier: "meme",
    about: ["dev"],
    seconds: 6.4,
    best: 0.55,
    start: (seed) => (g, t) => {
      const on2 = t > 1 && t < 5.4, frozen = t > 0.4 && t <= 1;
      if (!on2) {
        for (let y = 0; y < H; y++) {
          const d = frozen || t > 5.4 && t < 5.6 ? Math.round((rnd(y >> 2, frameOf(t, 8) + seed) - 0.5) * 14) : 0;
          for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) g.dot(x + d, y, g.ink);
        }
        return;
      }
      g.rect(0, 0, W, H, C.deep);
      text(g, ":(", 6, 5, C.white, 4);
      text(g, "YOUR TOOLS", 34, 6, C.white);
      text(g, typed("HAD A PROBLEM", t, 1.4), 34, 14, C.white);
      const v = Math.min(100, Math.floor(span(t, 1.8, 5) ** 2 * 100));
      text(g, `${v}% DONE`, 34, 23, C.white);
      g.rect(34, 32, 74, 2, 5017560);
      g.rect(34, 32, 74 * v / 100, 2, C.white);
    }
  },
  {
    id: "stick-fight",
    title: "After school, 2006",
    tier: "meme",
    about: ["video", "vector"],
    seconds: 7,
    best: 0.5,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.6, 0.4), k = 1 - 0.5 * on2;
      WORD.forEach((_, i) => g.letter(i, g.ink, { sy: k, foot: 1 }));
      if (on2 < 1) return;
      const f = Math.floor(t * 5), stick = (x, y, d, c, pose) => {
        g.disc(x + d, y - 15, 2.4, c);
        g.line(x, y - 12, x, y - 6, c, 1);
        const legs = [[-3, 3], [-4, 2], [-2, 6], [-3, 3]][pose];
        g.line(x, y - 6, x + legs[0], y, c);
        g.line(x, y - 6, x + legs[1] * d, pose === 2 ? y - 6 : y, c);
        const arm = [[4, -9], [7, -11], [3, -13], [6, -8]][pose];
        g.line(x, y - 11, x + arm[0] * d, y + arm[1], c);
        g.line(x, y - 11, x - 3 * d, y - 8, c);
        if (pose !== 2) g.line(x + arm[0] * d, y + arm[1], x + (arm[0] + 7) * d, y + arm[1] - 5, C.grey);
      };
      const meet = over(t, 0.7, 1.6), push = Math.sin(t * 2.2) * 9, end = t > 5, ax = 12 + meet * 38 + push, bx = 104 - meet * 34 + push, by = bx > 91 ? 24 : 20;
      stick(ax, 20 - (f % 5 === 2 ? 4 : 0), 1, C.blue, end ? 2 : f % 4);
      if (!end) {
        stick(bx, by - (f % 6 === 4 ? 4 : 0), -1, C.red, (f + 2) % 4);
        if (meet === 1 && f % 2) for (let n = 0; n < 5; n++) g.dot((ax + bx) / 2 + (rnd(n, f) - 0.5) * 9, 9 + (rnd(n, f + 1) - 0.5) * 7, C.gold);
      } else {
        const q = (t - 5) / 1.2;
        if (q < 1) {
          const x = bx + q * 44, y = by - 9 - Math.sin(q * 3) * 8;
          g.line(x, y, x + Math.cos(q * 14) * 7, y + Math.sin(q * 14) * 7, C.red);
          g.disc(x - Math.cos(q * 14) * 3, y - Math.sin(q * 14) * 3, 2.4, C.red);
        }
      }
    }
  },
  {
    id: "dial-up",
    title: "Get off the phone",
    tier: "meme",
    about: ["dev", "audio"],
    seconds: 6.6,
    best: 0.5,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.2, 0.4), n = clamp(Math.floor((t - 0.8) / 0.9), 0, 3), lost = t > 4.6;
      g.word((x, y) => {
        const p = (t * 60 + x) % 34 / 34, i = letterAt(x, y);
        return mix(g.ink, lost ? g.faint : i <= n + 0 || y > 40 - (t - 0.8) * 14 ? Math.sin(x * (0.4 + p) + t * 30) > 0.3 ? C.green : g.soft : g.faint, on2);
      });
      if (on2 < 0.9) return;
      const s = lost ? "NO CARRIER" : ["DIALING...", "BEEP BOOP", "KSHHHHH", "56K ONLINE!"][n];
      caption(g, s, 17, lost ? C.red : C.green);
      if (!lost) for (let k = 0; k < 9; k++) {
        const h = 1 + Math.abs(Math.sin(t * 17 + k * 1.7)) * 5;
        g.rect(34 + k * 6, 11 - h, 3, h, LAMPS[k % 4]);
      }
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/pop.ts
var DIRT = ["gGgggGgg", "GgdGgdgG", "dgdddgdd", "dDddddDd", "ddddDddd", "dDdddddd", "ddddddDd", "dddDdddd"];
var STONE = ["ssssSsss", "sSssssss", "ssssssSs", "ssSSssss", "ssssssss", "Ssssssss", "ssssSSss", "ssSsssss"];
var ORE = ["ssssSsss", "sSbbssss", "ssbbssSs", "ssSSssbs", "ssssssbb", "Ssbbssss", "ssbbSSss", "ssSsssss"];
var BLOCK = { g: 6073148, G: 4689708, d: 8806461, D: 7162927, s: 9079434, S: 7303023, b: 11561983 };
var CROW = ["....kk......", "...kwkk.....", ".yykkkk.....", "...kkkkkk...", "...kkkkkkkk.", "....kkkkkkkk", ".....kkkk.kk", "......k.k...", "......k.k..."];
var DINO = ["..............ddd...", ".............ddwdd..", ".............ddddddd", ".............dddddd.", "............ddd.....", "...........ddd......", "....ddddddddd.......", "..ddddddddddd.......", ".dddddddddddd.......", "dddddddddddd........", "d.dd.dd.dd.dd.......", "..dd.dd.dd.dd......."];
var man = (f, hat = ".hhhhh.") => [hat, "..sss..", "..sss..", ".ccccc.", "c.ccc.c", "c.ccc.c", "..ppp..", "..p.p..", f % 2 ? ".p...p." : "..p.p..", f % 2 ? ".p...p." : "..p.p.."];
var POP = [
  // Games.
  {
    id: "block-world",
    title: "Mine and build",
    tier: "uncommon",
    about: ["image"],
    seconds: 7.2,
    best: 0.5,
    start: (seed) => {
      const cells = [];
      for (let i = 0; i < 5; i++) for (let v = 0; v < 5; v++) for (let u = 0; u < WORD[i].w / 8; u++) if (WORD[i].rows[v][u] === "#") cells.push([WORD[i].x + u * 8, v * 8, i]);
      const dig = cells.filter(([, y, i]) => i > 0 && i < 4 && y > 0 && y < 32).sort((a, b) => rnd(a[0] + a[1], seed) - rnd(b[0] + b[1], seed)).slice(0, 7);
      return (g, t) => {
        const on2 = (n) => t > 0.2 + n * 0.025 && t < 6.2 + n * 0.022, night2 = stay(t, 3.4, 5.2, 0.5);
        g.word((x, y) => {
          const n = cells.findIndex(([a, b]) => x >= a && x < a + 8 && y >= b && y < b + 8);
          return on2(n) ? NONE : g.ink;
        });
        cells.forEach(([x, y, i], n) => {
          if (!on2(n)) return;
          const d = dig.findIndex(([a, b]) => a === x && b === y), gone = d >= 0 && t > 1.7 + d * 0.28 && t < 4.3 + d * 0.2;
          if (gone) {
            const f = t - 1.7 - d * 0.28;
            if (f < 0.4) for (let k2 = 0; k2 < 7; k2++) g.rect(x + 4 + (rnd(k2, d) - 0.5) * 14 * (f * 3), y + 4 - f * 10 + f * f * 80 + rnd(k2) * 3, 2, 2, BLOCK.s);
            return;
          }
          const art = y === 0 || i === 4 && y === 8 || letterAt(x + 3, y - 3) < 0 ? DIRT : y > 16 && rnd(x, y + seed) > 0.7 ? ORE : STONE;
          art.forEach((row, v) => [...row].forEach((c, u) => g.dot(x + u, y + v, mix(BLOCK[c], 725040, night2 * 0.55))));
        });
        const k = t < 3.8 ? clamp(Math.floor((t - 1.5) / 0.28), 0, 6) : 0;
        if (t > 1.4 && t < 3.6) {
          const [x, y] = dig[k], s = Math.sin(t * 22) * 3;
          g.frame(x, y, 8, 8, C.white);
          g.sprite([".iii...", "i..wi..", "...w.i.", "..w..i.", ".w...i.", "w......"], x + 5, y - 4 + s, { i: 14674158, w: C.brown }, { edge: true });
        }
        if (night2 > 0.5) for (const [x, y] of [[29, 3], [82, 3], [104, 3]]) {
          if (letterAt(x, y) >= 0 || true) {
            g.rect(x, y, 1, 4, C.brown);
            g.rect(x - 0, y - 2, 1, 2, frameOf(t, 8) % 2 ? C.gold : C.orange);
          }
        }
      };
    }
  },
  {
    id: "tiles-2048",
    title: "Join the tiles",
    tier: "uncommon",
    about: ["number"],
    seconds: 6.4,
    best: 0.6,
    start: () => {
      const hues = { 2: 15656154, 4: 15589576, 8: 15905145, 16: 16094563, 32: 16153695, 64: 16145979, 256: 15584353, 512: 15583312, 1024: 15582527, 2048: 15581742 }, rows = [[256, 256, 512, 1024], [512, 512, 1024], [1024, 1024], [2048]];
      return (g, t) => {
        const on2 = stay(t, 0.2, 6.1, 0.4);
        g.word(mix(g.ink, g.faint, on2));
        if (on2 < 0.5) return;
        const k = clamp(Math.floor((t - 1) / 0.85), 0, 3), f = t - 1 - k * 0.85, tiles = rows[k], w = 26;
        tiles.forEach((n, i) => {
          const slide = k ? (1 - out(span(f, 0, 0.22))) * (i > 0 ? 29 : 0) : 0, pop = i === 0 && k && f < 0.3 ? 1 + Math.sin(span(f, 0.05, 0.3) * Math.PI) * 0.14 : 1, big = n === 2048 ? 1 + 0.35 * over(f, 0.3, 0.7) : 1, cw = w * pop * big * Math.min(1, on2 * 1.2), x = 2 + i * 28.5 + slide + (n === 2048 ? 43 * over(f, 0.3, 0.7) : 0) + w / 2, h = Math.min(38, 30 * pop * big);
          g.rect(x - cw / 2 - 1, 20 - h / 2 - 1, cw + 2, h + 2, NONE);
          g.rect(x - cw / 2, 20 - h / 2, cw, h, hues[n]);
          const s = `${n}`, sc = 1 + (n === 2048 && big > 1.2 ? 1 : 0);
          text(g, s, x - textWidth(s, sc) / 2, 20 - 2.5 * sc, n < 8 ? 7827045 : C.white, sc);
        });
        if (k === 3 && f > 0.8) for (let n = 0; n < 24; n++) {
          const a = n / 24 * TAU, r = (f - 0.8) * 60 + 20;
          g.rect(58 + Math.cos(a) * r, 20 + Math.sin(a) * r * 0.6, 2, 2, LAMPS[n % 4]);
        }
      };
    }
  },
  {
    id: "snakes-ladders",
    title: "Snakes and ladders",
    tier: "uncommon",
    about: ["number"],
    seconds: 7,
    best: 0.55,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.7, 0.5);
      g.word((x2, y2) => dither(x2, y2, on2) ? mix(((x2 >> 3) + (y2 >> 3)) % 2 ? C.gold : 16248016, C.orange, ((x2 >> 3) * 3 + (y2 >> 3)) % 7 === 0 ? 0.5 : 0) : g.ink);
      if (on2 < 0.9) return;
      const lad = (x0, y0, x1, y1) => {
        for (const d of [-2, 3]) {
          g.line(x0 + d, y0, x1 + d, y1, NONE, 4);
        }
        for (const d of [-2, 3]) g.line(x0 + d, y0, x1 + d, y1, C.brown, 2);
        for (let k = 1; k < 8; k++) g.line(x0 - 2 + (x1 - x0) * k / 8, y0 + (y1 - y0) * k / 8, x0 + 4 + (x1 - x0) * k / 8, y0 + (y1 - y0) * k / 8, C.brown);
      };
      lad(30, 38, 42, 1);
      lad(66, 38, 56, 8);
      const snake = (p) => [84 + p * 22 + Math.sin(p * 11 + t * 2) * 4, 3 + p * 33];
      for (const [c, r] of [[NONE, 3], [C.green, 2]]) for (let k = 0; k <= 60; k++) {
        const [x2, y2] = snake(k / 60);
        g.disc(x2, y2, r * (1 - k / 60 * 0.5), c === NONE ? NONE : k % 8 < 4 ? C.green : C.leaf);
      }
      const [hx, hy] = snake(0);
      g.disc(hx, hy, 3, C.green);
      g.rect(hx - 2, hy - 1, 1, 1, C.black);
      g.rect(hx + 2, hy - 1, 1, 1, C.black);
      if (frameOf(t, 5) % 3 === 0) g.rect(hx, hy + 3, 1, 3, C.red);
      const path = [[0.8, 6, 36], [1.3, 18, 36], [1.8, 30, 36], [2.8, 42, 3], [3.2, 54, 3], [3.6, 68, 3], [4, 84, 3]];
      let x = 6, y = 36;
      if (t < 4.2) {
        for (let k = 1; k < path.length; k++) if (t >= path[k - 1][0]) {
          const [a, u, v] = path[k - 1], [b, m, n] = path[k], p = over(t, a, b);
          x = u + (m - u) * p;
          y = v + (n - v) * p - (Math.abs(v - n) < 9 ? Math.sin(p * Math.PI) * 7 : 0);
        }
      } else {
        const [a, b] = snake(ease(span(t, 4.2, 5.4)));
        x = a;
        y = b;
      }
      g.disc(x, y - 2, 4, NONE);
      g.disc(x, y - 2, 3, C.red);
      g.rect(x - 1, y - 4, 1, 1, C.white);
    }
  },
  {
    id: "checkmate",
    title: "Checkmate",
    tier: "uncommon",
    about: ["dev"],
    seconds: 6.2,
    best: 0.75,
    start: () => {
      const R2 = [".......", "o.o.o.o", "ooooooo", ".ooooo.", ".ooooo.", ".ooooo.", "ooooooo"], Q = ["o.o.o.o", "ooooooo", ".ooooo.", "..ooo..", "..ooo..", ".ooooo.", "ooooooo"], K = ["...o...", "..ooo..", "...o...", ".ooooo.", "..ooo..", ".ooooo.", "ooooooo"], P = [".......", "...o...", "..ooo..", "...o...", "..ooo..", ".ooooo.", "......."];
      return (g, t) => {
        const on2 = stay(t, 0.2, 5.9, 0.6), light = g.dark ? 10197915 : 14869218, deep = g.dark ? 5000268 : 10132122;
        g.word((x, y) => dither(x, y, on2) ? NONE : g.ink);
        if (on2 <= 0) return;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dither(x, y, on2)) {
          const l = letterAt(x, y) >= 0;
          g.dot(x, y, mix(((x / 8 | 0) + (y >> 3)) % 2 ? light : deep, g.ink, l ? 0.28 : 0));
        }
        if (on2 < 1) return;
        const put2 = (s, x, y, c) => g.sprite(s, x, y, { o: c }, { edge: false });
        const [w, b] = [C.white, C.black], fall = over(t, 4.2, 4.7);
        for (const [x, y] of [[80, 8], [88, 8], [104, 8]]) put2(P, x + 0.5, y + 0.5, b);
        for (const [x, y] of [[24, 24], [32, 16], [40, 24]]) put2(P, x + 0.5, y + 0.5, w);
        put2(R2, 96.5, 32.5, w);
        const qx = 16 + 56 * ease(span(t, 1.2, 1.8)) + 24 * ease(span(t, 2.8, 3.3)), qy = 32 - 24 * ease(span(t, 2.8, 3.3));
        if (t > 3.3) {
          g.rect(96, 0, 8, 8, frameOf(t, 5) % 2 ? C.red : C.orange);
        }
        if (fall < 0.5) put2(K, 96.5, 0.5, b);
        else g.sprite([".......", "o...o.o", "oo.o.oo", "ooooooo", "oo.o.oo", "o...o.o", "......."], 96, 1, { o: b });
        put2(Q, qx + 0.5, qy + 0.5, C.gold);
        if (t > 4.1 && t < 5.8) tag(g, "MATE", 48, 12, C.red, 2, back(span(t, 4.1, 4.4)));
      };
    }
  },
  {
    id: "carrom",
    title: "Carrom",
    tier: "uncommon",
    about: ["number"],
    seconds: 6.2,
    best: 0.4,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 5.9, 0.5), hit3 = t - 1.8, slow = (v) => hit3 < 0 ? 0 : v * (1 - Math.exp(-hit3 * 1.9));
      g.word((x, y) => dither(x, y, on2) ? mix(15186039, 13867605, Math.abs(Math.sin(y * 0.5 + Math.sin(x * 0.08) * 2))) : g.ink);
      if (on2 < 0.8) return;
      for (const i of [1, 2]) {
        g.rect(mid(i) - 4, 8, 8, 24, C.black);
      }
      const men = Array.from({ length: 9 }, (_, k) => {
        const a = k ? (k - 1) / 8 * TAU : 0, r = k ? 5.6 : 0;
        return { x: 90 + Math.cos(a) * r, y: 20 + Math.sin(a) * r, vx: k ? Math.cos(a) * 20 + 3 : -28, vy: k ? Math.sin(a) * 26 : 0, c: k === 0 ? C.red : k % 2 ? C.white : C.black };
      });
      for (const m of men.reverse()) {
        let x = m.x + slow(m.vx), y = m.y + slow(m.vy);
        if (y < 3) y = 6 - y;
        if (y > 37) y = 74 - y;
        if (x > 113) x = 226 - x;
        if (m.c === C.red && x < 66.5) {
          const f = clamp((66.5 - x) / 4);
          if (f < 1) g.disc(66.5 - f * 4, 20, 3 * (1 - f), C.red);
          continue;
        }
        g.disc(x, y, 3.4, NONE);
        g.disc(x, y, 2.8, m.c);
        g.dot(x, y, m.c === C.white ? 12303291 : m.c === C.red ? C.wine : 6710886);
      }
      const sx = hit3 < 0 ? 4 + (t > 1.4 ? -2 * over(t, 1.4, 1.7) : 0) + into(span(t, 1.66, 1.8)) * 76 : 80 - slow(18);
      g.disc(sx, 20, 4.6, NONE);
      g.disc(sx, 20, 4, C.blue);
      g.disc(sx, 20, 2, C.white);
      if (hit3 > 1.4 && t < 5.4) tag(g, "+3", 62, 14, C.red, 1, back(span(hit3, 1.4, 1.7)));
    }
  },
  {
    id: "spacewar",
    title: "Spacewar!",
    tier: "uncommon",
    about: ["dev"],
    seconds: 6.8,
    best: 0.45,
    start: (seed) => (g, t) => {
      const on2 = stay(t, 0.2, 6.4, 0.6), c = g.dark ? 8257456 : 1015621, end = t > 4.6;
      g.word((x, y) => dither(x, y, on2) ? letterAt(x - 1, y) < 0 || letterAt(x + 1, y) < 0 || letterAt(x, y - 1) < 0 || letterAt(x, y + 1) < 0 ? mix(c, g.dark ? 2434341 : 16777215, 0.65) : NONE : g.ink);
      if (on2 < 0.6) return;
      for (let k = 0; k < 26; k++) if (rnd(k, frameOf(t, 3)) > 0.2) g.dot(rnd(k, seed) * W, rnd(k, 8) * H, c);
      for (let k = 0; k < 4; k++) {
        const a = rnd(frameOf(t, 20), k) * TAU, r = 1 + rnd(k, frameOf(t, 20)) * 4;
        g.line(58 - Math.cos(a) * r, 20 - Math.sin(a) * r, 58 + Math.cos(a) * r, 20 + Math.sin(a) * r, c);
      }
      const ship = (a, s, fat) => {
        const x = 58 + Math.cos(a) * 42, y = 20 + Math.sin(a) * 14, h = Math.atan2(Math.cos(a) * 14 * s, -Math.sin(a) * 42 * s);
        for (let q = -5; q <= 5; q++) for (let e = -2; e <= 2; e++) if (Math.abs(e) <= (fat ? (5 - q) * 0.3 : q > 3 ? 0 : 0.9)) g.dot(x + Math.cos(h) * q - Math.sin(h) * e, y + Math.sin(h) * q + Math.cos(h) * e, c);
        if (frameOf(t, 14) % 2) g.dot(x - Math.cos(h) * 7, y - Math.sin(h) * 7, C.orange);
        return [x, y, h];
      };
      const A = ship(t * 1.1, 1, false);
      if (!end) {
        const B2 = ship(t * 1.1 + 2.6, 1, true);
        if (t > 3.8) {
          const f = (t - 3.8) / 0.8;
          g.rect(A[0] + (B2[0] - A[0]) * f, A[1] + (B2[1] - A[1]) * f, 2, 2, C.gold);
        }
      } else if (t < 5.6) {
        const a = 4.6 * 1.1 + 2.6, x = 58 + Math.cos(a) * 42, y = 20 + Math.sin(a) * 14, f = t - 4.6;
        for (let k = 0; k < 26; k++) {
          const d = rnd(k) * TAU, r = out(f) * 16 * rnd(k, 2);
          g.dot(x + Math.cos(d) * r, y + Math.sin(d) * r, k % 3 ? c : C.gold);
        }
      }
    }
  },
  {
    id: "brick-by-brick",
    title: "Brick by brick",
    tier: "uncommon",
    about: ["dev"],
    seconds: 7.4,
    best: 0.5,
    start: () => {
      const bricks = [];
      for (let y = 0; y < 24; y += 4) for (let x = 0; x < W; x += 8) if ([0, 3, 7].some((d) => letterAt(x + d, y + 1) >= 0)) bricks.push({ x, y, at: 99 });
      const way = [[1.2, 58, 35]];
      let now = 1.2;
      for (let k = 0; k < 9; k++) {
        const left = bricks.filter((b2) => b2.at === 99), low2 = left.filter((b2) => !left.some((c) => c.x === b2.x && c.y > b2.y)), b = low2[Math.floor(rnd(k, 5) * low2.length)];
        now += 0.27;
        b.at = now;
        for (const c of left) if (Math.abs(c.x - b.x) < 9 && c.y === b.y && k % 2) c.at = now;
        way.push([now, b.x + 4, b.y + 5]);
        now += 0.27;
        way.push([now, 14 + rnd(k, 6) * 88, 35]);
      }
      return (g, t) => {
        const on2 = over(t, 0.2, 0.8), again = (x, y) => t > 6.2 + ((x >> 3) + (y >> 2)) * 0.035;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) {
          if (again(x, y)) {
            g.dot(x, y, g.ink);
            continue;
          }
          if (y >= 24) {
            if (!dither(x, y, on2)) g.dot(x, y, g.ink);
            continue;
          }
          const b = bricks.find((c) => c.x === x - x % 8 && c.y === y - y % 4);
          if (t < b.at) g.dot(x, y, on2 > 0.5 ? (x & 7) === 7 || (y & 3) === 3 ? NONE : LAMPS[(y >> 2) % 4] : g.ink);
          else if (t < b.at + 0.12) g.dot(x, y, C.white);
        }
        if (t < 0.8 || t > 6.2) return;
        let bx = 58, by = 35;
        for (let k = 1; k < way.length; k++) if (t >= way[k - 1][0]) {
          const [a, u, v] = way[k - 1], [b, m, n2] = way[k], p = clamp((t - a) / (b - a));
          bx = u + (m - u) * p;
          by = v + (n2 - v) * p;
        }
        const n = way.findIndex((w, k) => k % 2 === 0 && w[0] > t), next2 = way[n < 0 ? way.length - 1 : n], was = way[Math.max(0, (n < 0 ? way.length - 1 : n) - 2)], px = was[1] + (next2[1] - was[1]) * ease(span(t, was[0], next2[0]));
        g.rect(px - 9, 36, 18, 3, C.blue);
        g.rect(bx - 1.5, by - 1.5, 3, 3, g.ink);
      };
    }
  },
  {
    id: "dungeon",
    title: "Down in the dungeon",
    tier: "uncommon",
    about: ["dev", "text"],
    seconds: 7,
    best: 0.55,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.6, 0.5), way = [[4, 3], [11, 3], [11, 36], [28, 36], [28, 4], [45, 4], [45, 36], [70, 36], [70, 20], [82, 20], [82, 36], [104, 36], [104, 14]], len = way.slice(1).map(([x, y], k) => Math.abs(x - way[k][0]) + Math.abs(y - way[k][1])), all2 = len.reduce((a, b) => a + b), at = (d2) => {
        let k = 0;
        while (k < len.length - 1 && d2 > len[k]) d2 -= len[k++];
        const p = clamp(d2 / len[k]);
        return [way[k][0] + (way[k + 1][0] - way[k][0]) * p, way[k][1] + (way[k + 1][1] - way[k][1]) * p];
      };
      const d = span(t, 0.9, 5.4) * all2, [px, py] = at(d);
      g.word((x, y) => !dither(x, y, on2) ? g.ink : Math.hypot(x - px, (y - py) * 1.2) < 19 ? x % 4 === 1 && y % 5 === 2 ? g.soft : NONE : (x + y) % 3 === 0 ? g.faint : NONE);
      if (on2 < 0.8) return;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) < 0 && Math.hypot(x - px, (y - py) * 1.2) < 19 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => letterAt(x + u, y + v) >= 0)) g.dot(x, y, C.brown);
      const foes = [[0.24, "G", C.green], [0.5, "$", C.gold], [0.74, "D", C.red], [0.98, ">", C.blue]];
      for (const [p, s, c] of foes) {
        const [x, y] = at(p * all2);
        if (d < p * all2 - 3 && Math.hypot(x - px, y - py) < 30) text(g, s, x - 1, y - 2, c, 1, true);
        else if (d >= p * all2 - 3 && d < p * all2 + 9) text(g, "*", x - 1, y - 2, C.white, 1, true);
      }
      text(g, "@", px - 2, py - 2, C.gold, 1, true);
    }
  },
  {
    id: "jump-and-run",
    title: "Jump and run",
    tier: "uncommon",
    about: ["video"],
    seconds: 6.6,
    best: 0.5,
    start: () => (g, t) => {
      const down = over(t, 0.2, 0.8) * (1 - over(t, 5.8, 6.4));
      WORD.forEach((_, i) => g.letter(i, (_x, y2) => down > 0.5 && y2 < 21 + 2 * down + (i === 4 ? 4 : 0) ? C.green : down > 0.5 ? mix(g.ink, C.brown, 0.5) : g.ink, { sy: 1 - 0.5 * down }));
      if (down < 0.9) return;
      const x = -8 + (t - 0.8) * 27, stops = [-8, 12, 37, 62, 83, 104, 126], k = clamp(stops.findIndex((s) => s > x) - 1, 0, 5), p = clamp((x - stops[k]) / (stops[k + 1] - stops[k])), top = (i) => i === 5 ? 24 : 20, y0 = top(k) + (top(k + 1) - top(k)) * p, y = y0 - Math.sin(p * Math.PI) * 9;
      stops.slice(1, 6).forEach((s, i) => {
        if (i < 4 && x < s + 9) {
          const w = Math.abs(Math.cos(t * 6 + i));
          g.rect(s + 12 - 2.5 * w, 4, Math.max(1, 5 * w), 6, C.gold);
        }
      });
      const f = frameOf(t, 12);
      g.sprite([".rrrr.", "rrrrrr", ".sksk.", ".ssss.", "bbbbbb", ".bbbb.", f % 2 || p > 0.1 && p < 0.9 ? "b...b." : ".b.b.."], x - 3, y - 8, { r: C.violet, s: C.tan, k: C.black, b: C.orange }, { edge: true });
    }
  },
  // Films, books and comics from Hollywood and around it.
  {
    id: "the-general",
    title: "Runaway train",
    tier: "uncommon",
    about: ["video"],
    seconds: 6.6,
    best: 0.5,
    start: () => (g, t) => {
      const x = 128 - span(t, 0.4, 6.1) * 215, on2 = stay(t, 0.2, 6.4, 0.4), turn2 = -t * 7, sepia = (v) => mix(2760728, 15785920, v);
      g.word(mix(g.ink, g.faint, on2 * 0.7));
      if (on2 > 0.5) {
        g.rect(0, 38, W, 2, sepia(0.35));
        for (let k = 0; k < W; k += 6) g.rect(k, 37, 3, 1, sepia(0.5));
      }
      if (x > W + 6 || x < -84) return;
      for (let k = 0; k < 9; k++) {
        const f = (t * 1.3 + k / 9) % 1;
        g.disc(x + 11 + f * 46, 4 - f * 5 + Math.sin(k) * 2, 2 + f * 4, mix(sepia(0.95), g.dark ? 5592405 : 13421772, f));
      }
      g.rect(x - 1, 9, 54, 26, NONE);
      g.rect(x + 6, 14, 32, 10, sepia(0.1));
      for (const q of [12, 22, 31]) g.rect(x + q, 14, 1, 10, C.gold);
      g.rect(x + 8, 7, 6, 8, sepia(0.1));
      g.rect(x + 6, 5, 10, 3, sepia(0.25));
      g.rect(x + 20, 11, 5, 3, C.gold);
      g.rect(x + 36, 8, 15, 18, C.wine);
      g.rect(x + 34, 6, 19, 3, sepia(0.1));
      g.rect(x + 40, 11, 7, 7, sepia(0.8));
      g.rect(x + 3, 24, 48, 3, C.wine);
      for (let k = 0; k < 6; k++) g.rect(x - 4 + k * 1.2, 28 + k * 1.5, 8 - k, 1, C.gold);
      for (const [q, r] of [[10, 4], [24, 6.5], [40, 6.5]]) {
        g.disc(x + q, 38 - r, r, sepia(0.05), r - 2);
        for (let k = 0; k < 4; k++) g.line(x + q, 38 - r, x + q + Math.cos(turn2 + k * TAU / 4) * r, 38 - r + Math.sin(turn2 + k * TAU / 4) * r, C.red);
      }
      const ry = 31.5 + Math.sin(turn2) * 4, rx = x + 24 + Math.cos(turn2) * 4;
      g.rect(rx, ry, 17, 2, sepia(0.6));
      g.sprite(["hhhhhh", ".ssss.", ".sksk.", ".ssss.", ".wwww.", "dddddd", "dd.ddd"], rx + 5, ry - 7, { h: sepia(0.55), s: 15980216, k: C.black, w: C.white, d: 4868682 }, { edge: true });
    }
  },
  {
    id: "shadow-on-the-stairs",
    title: "The shadow on the stairs",
    tier: "uncommon",
    about: ["video", "image"],
    seconds: 6.8,
    best: 0.55,
    start: () => (g, t) => {
      const lit = stay(t, 0.2, 6.3, 0.8), x = -26 + over(t, 0.8, 3.6) * 78, reach = over(t, 3, 4.2), dawn = over(t, 4.7, 5.5), glow = g.dark ? 14209712 : 15854288;
      for (let y = 0; y < H; y++) for (let u = 0; u < W; u++) {
        const l = letterAt(u, y) >= 0;
        if (!dither(u, y, lit)) {
          if (l) g.dot(u, y, g.ink);
          continue;
        }
        g.dot(u, y, l ? mix(glow, 8026730, 0.72) : glow);
      }
      if (lit < 0.5 || dawn >= 1) return;
      const dark_ = 1315855, put2 = (a, b, w, h) => g.rect(a, b, w, h, (u, v) => dither(u, v, dawn) ? g.get(u, v) : dark_);
      const bob = Math.sin(t * 5) * (reach > 0 ? 0 : 1);
      const Y = 6 + bob;
      put2(x + 3, Y, 8, 2);
      put2(x + 2, Y + 2, 10, 6);
      put2(x + 3, Y + 8, 7, 3);
      for (const d of [0, 1]) {
        put2(x + (d ? 12 : 0), Y + 1, 2, 4);
        put2(x + (d ? 13 : 0), Y - 1, 1, 2);
      }
      put2(x + 12, Y + 4, 3, 2);
      put2(x + 4, Y + 11, 5, 2);
      for (let j = 0; j < 24; j++) put2(x + 3 - j * 0.28, Y + 13 + j, 9 + j * 0.5, 1);
      const hx = x + 14 + reach * 30, hy = 19 - reach * 5;
      for (let k = 0; k < hx - x - 8; k++) put2(x + 9 + k, 21 - k * 0.18 * reach, 1, 3);
      put2(hx - 1, hy - 1, 6, 6);
      for (let f = 0; f < 5; f++) for (let k = 0; k < 9 + reach * 5; k++) put2(hx + 4 + k, hy - 2 + f * 2 + Math.sin(k * 0.3 + f + t * 2) * 1.2 + (f - 2) * k * 0.16, 1, 1);
      if (dawn > 0) g.disc(110, 34 - dawn * 26, 6, C.gold);
    }
  },
  {
    id: "twister",
    title: "Not in Kansas",
    tier: "uncommon",
    about: ["image"],
    seconds: 7,
    best: 0.45,
    start: (seed) => (g, t) => {
      const x = 172 - span(t, 0.2, 3.6) * 250, after = over(t, 2.4, 3.6) * (1 - over(t, 5.8, 6.6)), hit3 = (i) => clamp((mid(i) - x) / 30 + 0.1) * (t < 4.6 ? 1 : 1 - over(t, 5.6, 6.3));
      if (after > 0) for (let y = 0; y < H; y++) {
        const w = 6 + y * 2.1 * after;
        for (let u = Math.round(58 - w + Math.sin(y * 0.16) * 6); u < 58 + w + Math.sin(y * 0.16) * 6; u++) if (dither(u, y, after)) g.dot(u, y, y % 5 === 0 || (u + Math.floor(y / 5) % 2 * 5) % 10 === 0 ? 13211148 : C.gold);
      }
      WORD.forEach((_, i) => {
        const p = hit3(i), land = over(t, 4.6 + i * 0.15, 5.4 + i * 0.15), q = p * (1 - land);
        if (q <= 0.02) {
          g.letter(i, g.ink);
          return;
        }
        if (q > 0.97 && land === 0 && t > 3.9) return;
        const a = t * 7 + i * 1.3;
        turned(g, i, q * a * (1 - land), g.ink, { dx: (x + 8 - mid(i)) * q * 0.7 + Math.cos(a) * 14 * q, dy: -q * 46 + Math.sin(a) * 3 * q, s: 1 - q * 0.55 });
      });
      if (x > -70) for (let y = 0; y < H; y++) {
        const w = 3 + (H - y) * 0.62, cx = x + Math.sin(y * 0.2 + t * 9) * 3 + (H - y) * 0.15;
        for (let u = Math.round(cx - w); u < cx + w; u++) if ((Math.floor(u * 0.5 + y * 1.4 - t * 40) % 5 + 5) % 5 < 3 && dither(u, y, 0.8)) g.dot(u, y, mix(7306118, 12174540, rnd(u >> 1, y + frameOf(t, 14))));
      }
      if (t > 0.8 && t < 3) {
        const a = t * 6, hx = x + 14 + Math.cos(a) * 22, hy = 10 + Math.sin(a) * 6;
        g.sprite(["...rr...", "..rrrr..", ".rrrrrr.", ".wwwwww.", ".wbwdww.", ".wwwdww."], hx, hy, { r: C.red, w: C.white, b: C.blue, d: C.brown }, { edge: true });
      }
      void seed;
    }
  },
  {
    id: "tripods",
    title: "The war of the worlds",
    tier: "uncommon",
    about: ["video"],
    seconds: 7,
    best: 0.5,
    start: () => (g, t) => {
      const x = -24 + over(t, 0.4, 2.6) * 66, fall = into(span(t, 5, 5.7)), up = 1 - over(t, 5.9, 6.4), ray = t > 2.8 && t < 4.7 ? span(t, 2.8, 4.4) : -1, burn = (u) => ray >= 0 && u < x + 14 + ray * 62 && u > x + 14, cool = over(t, 5.3, 6.6);
      g.word((u, y) => burn(u) || t >= 4.7 && u > x + 14 && !dither(u, y, cool) ? y < 4 + Math.sin(u * 0.5 + t * 14) * 3 ? NONE : mix(C.orange, C.red, rnd(u >> 1, (y >> 1) + frameOf(t, 12))) : g.ink);
      if (up <= 0) return;
      const hy = 5 + fall * 26, tilt = fall * 9;
      for (let k = 0; k < 3; k++) {
        const s = Math.sin(t * 4 + k * 2.1) * (t < 2.6 ? 6 : 1), fx = x + (k - 1) * 15 + s, ky = 15 + fall * 14;
        for (const [c, w] of [[NONE, 4], [8359319, 2]]) {
          g.line(x + tilt, hy + 3, (x + fx) / 2 + (k - 1) * 5 + tilt, ky, c, w);
          g.line((x + fx) / 2 + (k - 1) * 5 + tilt, ky, fx, 40, c, w);
        }
      }
      g.disc(x + tilt, hy, 8.4, (u, v) => v < hy + 4 ? NONE : g.get(u, v));
      g.disc(x + tilt, hy, 7.4, (u, v) => v < hy - 1 ? 11122624 : v < hy + 3 ? 6714237 : g.get(u, v));
      g.rect(x + tilt + 2, hy - 1, 4, 3, fall > 0.5 ? 4473924 : C.green);
      if (ray >= 0) {
        const tx = x + 14 + ray * 62, ty = 10 + Math.sin(t * 9) * 6;
        g.line(x + 6, hy, tx, ty, C.green, 2);
        g.line(x + 6, hy, tx, ty, C.white);
        g.disc(tx, ty, 3, C.white);
      }
      if (t > 4.7 && t < 5.2) text(g, "ACHOO!", x + 13, 3, C.green, 1, true);
    }
  },
  {
    id: "split-arrow",
    title: "The arrow of Robin Hood",
    tier: "uncommon",
    about: ["pdf"],
    seconds: 6,
    best: 0.75,
    start: () => (g, t) => {
      const p = over(t, 0.2, 1) * (1 - over(t, 5, 5.8)), quake = (a) => t > a ? Math.sin((t - a) * 50) * 2 * Math.exp(-(t - a) * 7) : 0;
      g.word(g.ink, [2]);
      if (p === 0) {
        g.letter(2);
        return;
      }
      const dx = quake(1.9) + quake(3.4);
      round(g, 2, p, 17, 0, (x, y) => {
        const d = Math.hypot(x - 62 - dx, y - 20);
        return mix(g.ink, d < 4 ? C.gold : d < 8 ? C.red : d < 12 ? C.blue : C.white, p);
      }, 20);
      if (p === 1) g.disc(62 + dx, 20, 17.5, (x, y) => Math.hypot(x - 62 - dx, y - 20) > 16.6 ? g.ink : g.get(x, y));
      const arrow = (tip, y, c, len = 30) => {
        g.rect(tip - len - 1, y - 2, len, 5, NONE);
        g.rect(tip - len, y, len, 1, C.brown);
        for (const d of [-1, 1]) for (let k = 0; k < 3; k++) g.rect(tip - len + k * 2, y + d * (1 + (k < 2 ? 1 : 0)), 3, 1, c);
      };
      const one2 = into(span(t, 1.6, 1.9)), two = into(span(t, 3.1, 3.4));
      if (t > 1.6 && t < 5) {
        if (two < 1) arrow(-6 + 68 * one2, 20 + dx * 0.3, C.green);
        else {
          const s = 1 + 8 * out(span(t, 3.4, 3.7));
          for (let k = 0; k < 28; k++) for (const d of [-1, 1]) g.dot(61 - k, 20 + d * s * k / 28, C.brown);
          arrow(62, 20 + dx * 0.3, C.red);
        }
      }
      if (t > 3.1 && two < 1) arrow(-6 + 46 * two, 20, C.red);
      if (t > 3.8 && t < 4.9) text(g, "BULLSEYE!", 80, 2, C.gold, 1, true);
    }
  },
  {
    id: "its-alive",
    title: "It is alive",
    tier: "uncommon",
    about: ["dev"],
    seconds: 6.8,
    best: 0.7,
    start: (seed) => (g, t) => {
      const dark_ = stay(t, 0.2, 6.3, 0.5), bolts = [1, 1.6, 2.2], flash = bolts.some((b) => t > b && t < b + 0.09), alive = t > 2.7 && t < 6, sit = alive ? back(span(t, 2.7, 3.2)) * (1 - over(t, 5.6, 6)) : 0;
      g.word(flash ? C.white : mix(g.ink, g.faint, dark_ * 0.5), [1]);
      for (const [k, b] of bolts.entries()) if (t > b && t < b + 0.2) {
        let x = 37 + (rnd(k, seed) - 0.5) * 30, y = 0;
        while (y < 9) {
          const nx = x + (37 - x) * 0.5 + (rnd(y, k) - 0.5) * 9, ny = y + 3;
          g.line(x, y, nx, ny, C.gold, 2);
          g.line(x, y, nx, ny, C.white);
          x = nx;
          y = ny;
        }
      }
      const wob = alive ? Math.sin(t * 5) * 0.06 : t > 1 && t < 2.6 ? Math.sin(t * 60) * 0.03 : 0;
      turned(g, 1, wob, (x, y) => alive ? y < 7 + Math.sin(x * 1.1) * 2 || x < 27 + Math.sin(y * 0.5 + t * 3) || x > 46 - Math.sin(y * 0.5 + t * 3) ? C.black : 14271594 : flash ? C.white : mix(g.ink, 14271594, over(t, 1, 2.6) * 0.5 * (1 - over(t, 6, 6.6))));
      if (sit > 0.2) {
        g.rect(33, 9, 8, 22, 14271594);
        const open = t > 3.3 ? 1 : 0, look = Math.round(Math.sin(t * 2) * 1);
        for (const x of [30, 39]) {
          g.rect(x, 13, 5, open ? 5 : 1, open ? C.white : C.black);
          if (open) g.rect(x + 2 + look, 15, 2, 2, C.black);
        }
        g.rect(33, 28, 9, 2, C.black);
        g.rect(34, 28, 7, 1, C.white);
        g.rect(31, 21, 1, 4, 11047487);
        g.rect(43, 20, 1, 5, 11047487);
      }
      if (t > 3.7 && t < 5.5) text(g, "ALIVE!", 78, 1, C.gold, 1, true);
    }
  },
  {
    id: "jungle-eyes",
    title: "Eyes in the jungle",
    tier: "uncommon",
    about: ["image"],
    seconds: 6.6,
    best: 0.55,
    start: () => (g, t) => {
      const grow = stay(t, 0.2, 6.2, 1.1), leaf = (k) => {
        const x = rnd(k, 3) * 124 - 4, top = k % 2 === 0, y = top ? -2 : 42, len = (9 + rnd(k, 4) * 17) * grow, a = (top ? 1 : -1) * (1.57 + (rnd(k, 5) - 0.5) * 1.1) + Math.sin(t * 1.6 + k) * 0.06;
        for (let r = 0; r < len; r++) {
          const w = Math.sin(r / len * Math.PI) * 3.6;
          for (let e = -w; e <= w; e++) g.dot(x + Math.cos(a) * r - Math.sin(a) * e, y + Math.sin(a) * r + Math.cos(a) * e, Math.abs(e) < 0.5 ? 940586 : k % 3 ? C.leaf : 1535283);
        }
      };
      g.word(mix(g.ink, 1194530, grow * 0.7));
      for (let k = 0; k < 34; k++) leaf(k);
      const eyes2 = [[1.3, 16, 20, C.gold, 5], [2, 52, 25, C.green, 4], [2.6, 80, 16, C.red, 3], [3.1, 102, 24, C.gold, 6]];
      for (const [a, x, y, c, d] of eyes2) {
        const p = stay(t, a, 5.5, 0.2), wink = (t * 1.3 + x) % 2.4 < 0.12;
        if (p < 0.3) continue;
        for (const s of [-1, 1]) {
          const u = x + s * d;
          g.rect(u - 4, y - 3, 8, 7, 660493);
          if (wink) {
            g.rect(u - 2, y, 5, 1, c);
            continue;
          }
          g.rect(u - 2, y - 1, 5, 3, c);
          g.rect(u - 1, y - 2, 3, 5, c);
          g.rect(u + Math.round(Math.sin(t * 1.4) * 1), y - 2, 1, 5, C.black);
        }
      }
    }
  },
  {
    id: "gertie",
    title: "Hungry dinosaur",
    tier: "uncommon",
    about: ["video"],
    seconds: 7,
    best: 0.5,
    start: () => (g, t) => {
      const x = 128 - over(t, 0.3, 1.8) * 38 - 0 + into(span(t, 5.4, 6.4)) * 48, eat = span(t, 2.4, 3.6), back_2 = back(span(t, 4.7, 5.2)), bow = t > 3.9 && t < 4.7 ? Math.sin((t - 3.9) / 0.8 * Math.PI) * 5 : 0;
      WORD.forEach((l, i) => {
        if (i !== 3) {
          g.letter(i, g.ink, i === 4 ? { dx: 0, sy: 1 - 0 } : {});
          return;
        }
        if (eat >= 1 && t < 4.7) return;
        const y0 = eat * 40;
        g.letter(3, (u, y) => t < 4 && y < y0 + Math.floor((u - l.x) / 4) % 2 * 3 && eat > 0 ? NONE : g.ink, t > 4.7 ? { sy: back_2 } : {});
      });
      const chew = t > 2.4 && t < 3.8 && frameOf(t, 7) % 2, c = mix(C.green, C.leaf, 0.35);
      if (x < 126) {
        const Y = 15 + bow + (t < 1.8 || t > 5.4 ? Math.abs(Math.sin(t * 9)) * -1.5 : 0);
        g.sprite(DINO, x - 10, Y - (eat > 0 && eat < 1 ? 5 - eat * 6 : 0), { d: c, w: C.white }, { flip: true, edge: true, scale: 2 });
        if (chew) g.rect(x - 9, Y + 3 - (eat < 1 ? 5 - eat * 6 : 0), 7, 2, C.wine);
        if (t > 3.8 && t < 4.8) for (let k = 0; k < 2; k++) {
          const f = (t * 1.6 + k * 0.5) % 1;
          g.rect(x - 1, Y + 6 + f * 22, 2, 2, C.blue);
        }
      }
    }
  },
  {
    id: "walking-bed",
    title: "The bed that walks",
    tier: "uncommon",
    about: ["image"],
    seconds: 6.8,
    best: 0.45,
    start: () => (g, t) => {
      const night2 = stay(t, 0.2, 6.2, 0.7), x = -34 + span(t, 0.5, 5) * 158, hop = Math.sin(t * 9), fall = t > 5;
      for (let y = 0; y < H; y++) for (let u = 0; u < W; u++) {
        const l = letterAt(u, y) >= 0;
        if (!dither(u, y, night2)) {
          if (l) g.dot(u, y, g.ink);
          continue;
        }
        if (l) {
          const w = y > 18 && u % 6 > 2 && y % 7 > 3 && rnd(Math.floor(u / 6), Math.floor(y / 7)) > 0.5;
          if (y > 14) g.dot(u, y, w ? C.gold : 3358827);
        }
      }
      if (night2 < 0.5) return;
      g.disc(98, 7, 5, 16052440);
      for (let k = 0; k < 8; k++) g.dot(rnd(k) * W, rnd(k, 3) * 10, rnd(k, frameOf(t, 3)) > 0.3 ? C.gold : C.white);
      if (x < W + 6) for (const [q, p] of [[2, 0], [9, 2], [24, 1], [31, 3]]) {
        const s = Math.sin(t * 7 + p * 1.6), kx = x + q + s * 4, ky = 20 - Math.abs(s) * 2;
        for (const [c, w] of [[NONE, 4], [C.brown, 2]]) {
          g.line(x + q, 13, kx + 2, ky, c, w);
          g.line(kx + 2, ky, x + q + s * 7, 27 - Math.max(0, s) * 4, c, w);
        }
      }
      g.rect(x - 2, 3 + hop, 38, 12, NONE);
      g.rect(x - 1, 2 + hop, 3, 13, C.gold);
      g.rect(x + 33, 6 + hop, 3, 9, C.gold);
      g.rect(x + 2, 9 + hop, 31, 5, C.white);
      g.rect(x + 11, 7 + hop, 22, 6, (u, v) => (u + v) % 6 < 2 ? C.white : C.red);
      g.rect(x + 3, 6 + hop, 7, 3, C.white);
      g.rect(x + 5, 2 + hop, 5, 5, C.skin);
      g.rect(x + 4, 1 + hop, 6, 2, C.black);
      g.rect(x + 9, 4 + hop, 1, 1, C.black);
      void fall;
    }
  },
  {
    id: "pow",
    title: "Pow!",
    tier: "uncommon",
    about: ["image"],
    seconds: 5.6,
    best: 0.4,
    start: () => {
      const hits = [[0.6, 28, 20, "POW!", C.red, C.gold], [1.7, 84, 18, "ZAP!", C.blue, C.white], [2.8, 54, 21, "BOOM!", C.gold, C.red]];
      return (g, t) => {
        const on2 = stay(t, 0.2, 5.3, 0.5), k = hits.filter(([a2]) => t >= a2).length - 1, f = k < 0 ? 9 : t - hits[k][0], shake = f < 0.25 ? Math.round(Math.sin(t * 90) * 2) : 0;
        WORD.forEach((_, i) => g.letter(i, (x, y) => {
          if (!dither(x, y, on2)) return g.ink;
          const r = 2.6 * (1 - y / H) + 0.3, d = Math.hypot(x % 5 - 2, y % 5 - 2);
          return d < r ? C.red : C.gold;
        }, { dx: shake * (i % 2 ? 1 : -1) }));
        if (k < 0 || (k < 2 ? f > 1.02 : f > 2)) return;
        const [, cx, cy, s, a, b] = hits[k], p = back(span(f, 0, 0.16)) * (1 - into(span(f, k < 2 ? 0.85 : 1.7, k < 2 ? 1.02 : 2)));
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const u = (x - cx) / 1.7, v = y - cy, n = Math.atan2(v, u), R2 = (13 + 6 * Math.abs((n / TAU * 11 + 11) % 1 * 2 - 1)) * p, d = Math.hypot(u, v);
          if (d < R2 + 1.6) g.dot(x, y, d < R2 - 3 ? a : d < R2 ? b : C.black);
        }
        if (p > 0.8) {
          const sc = 2, w = textWidth(s, sc);
          for (const [u, v] of [[1, 1], [2, 1], [1, 2]]) text(g, s, cx - w / 2 + u, cy - 5 + v, C.black, sc);
          text(g, s, cx - w / 2, cy - 5, C.white, sc);
        }
      };
    }
  },
  // Films and tales from India.
  {
    id: "dance-number",
    title: "And now they all dance",
    tier: "uncommon",
    about: ["audio", "video"],
    seconds: 7.4,
    best: 0.45,
    start: (seed) => {
      const suits = [C.pink, C.orange, C.gold, C.green, C.violet];
      return (g, t) => {
        const on2 = stay(t, 0.2, 7, 0.5), beat2 = (t - 0.7) * 2.4, n = Math.floor(beat2), f = beat2 - n, dance = t > 0.7 && t < 6.6;
        for (let k = 0; k < 40 * on2; k++) {
          const x = rnd(k, seed) * W, y = (rnd(k, 2) + t * 0.25) % 1 * H;
          if (dance) g.rect(x, y, 2, 1, suits[k % 5]);
        }
        WORD.forEach((_, i) => {
          const c = mix(g.ink, suits[(i + (clamp(n, 0, 14) >> 2)) % 5], on2);
          if (!dance) {
            g.letter(i, c);
            return;
          }
          const step = (n >> 2) % 4, s = n % 2 ? 1 : -1, sw = Math.sin(f * Math.PI);
          if (step === 0) turned(g, i, s * sw * 0.2, c, { dy: 3 - sw * 5, s: 0.84 });
          else if (step === 1) g.letter(i, c, { sy: 0.84 - 0.22 * ((i + n) % 2 ? sw : 0), foot: 1 });
          else if (step === 2) g.letter(i, c, { sx: Math.cos(over(f + (n % 4 < 3 ? 0 : 0), 0, 1) * Math.PI * 2) || 0.01, sy: 0.84, foot: 1 });
          else g.letter(i, c, { dx: s * sw * 5, sy: 0.84 - 0.1 * sw, foot: 1 });
        });
        const y0 = -8 + 8 * on2;
        for (let x = 0; x < W; x += 3) {
          const y = y0 + Math.sin(x % 29 / 29 * Math.PI) * 6;
          g.disc(x, y, 1.7, x % 2 ? C.orange : C.gold);
        }
        if (dance && f < 0.5) for (let k = 0; k < 14; k++) {
          const q = n % 5, a = rnd(k, n) * TAU, r = f * 34 * rnd(k, 3);
          g.rect(mid(q) + Math.cos(a) * r, 14 + Math.sin(a) * r * 0.7, 2, 2, suits[(k + n) % 5]);
        }
      };
    }
  },
  {
    id: "hero-entry",
    title: "The hero makes an entrance",
    tier: "uncommon",
    about: ["video"],
    seconds: 7,
    best: 0.62,
    start: () => (g, t) => {
      const zoom = over(t, 0.3, 1) * (1 - over(t, 6.1, 6.8)), blast = t - 2, boom = blast > 0 && t < 6 ? 1 : 0, gone = over(t, 5.7, 6.6), slide = t < 4 ? over(t, 2.6, 3.4) : 1 - over(t, 5.6, 6);
      if (boom) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const h = 34 * out(span(blast, 0, 0.5)) * (0.62 + 0.38 * Math.sin(x * 0.13 + t * 3) * Math.sin(x * 0.31 - t * 5)), v = H - y;
        if (v < h && !dither(x, y, gone)) {
          const p = v / h + (rnd(x >> 1, (y >> 1) + frameOf(t, 10)) - 0.5) * 0.35;
          g.dot(x, y, p < 0.35 ? C.gold : p < 0.7 ? C.orange : p < 0.95 ? C.red : 5904912);
        }
      }
      const walk = t > 0.8 && t < 6 ? Math.sin(t * 3.2) : 0;
      WORD.forEach((_, i) => {
        const c = boom ? mix(C.black, g.ink, gone) : g.ink, k = i === 0 ? 1 : 1 - 0.16 * zoom;
        if (boom && gone < 0.5) {
          g.letter(i, C.gold, { dy: (i ? Math.abs(walk) * -1 : -Math.abs(walk) * 2) - 1, sx: k, sy: k });
        }
        g.letter(i, c, { dy: i ? Math.abs(walk) * -1 : -Math.abs(walk) * 2, sx: k, sy: k });
      });
      if (slide > 0) {
        const y = 0 - (1 - slide) * 12 - Math.abs(walk) * 2;
        g.rect(1, y + 1, 22, 2, C.black);
        g.rect(1, y, 22, 2, C.gold);
        for (const x of [2, 13]) {
          g.rect(x, y, 9, 7, C.gold);
          g.rect(x + 1, y + 1, 7, 5, C.deep);
          g.rect(x + 2, y + 2, 2, 1, C.white);
          g.rect(x + 4, y + 3, 1, 1, C.white);
        }
        if (t > 3.4 && t < 3.9) {
          const s = Math.sin((t - 3.4) / 0.5 * Math.PI) * 5;
          g.rect(19 - s, y + 2, s * 2 + 1, 1, C.white);
          g.rect(19, y + 2 - s, 1, s * 2 + 1, C.white);
        }
      }
      for (let k = 0; k < (boom ? 12 : 0); k++) {
        const f = (blast * 0.5 + rnd(k)) % 1;
        if (gone < 0.6) g.rect(rnd(k, 4) * W, 36 - f * 40, 1, 2, C.gold);
      }
    }
  },
  {
    id: "rain-song",
    title: "The song in the rain",
    tier: "uncommon",
    about: ["audio", "video"],
    seconds: 7.2,
    best: 0.5,
    start: (seed) => (g, t) => {
      const on2 = stay(t, 0.2, 6.9, 0.5), sway = Math.sin(t * 2.6) * 0.13 * on2, fly = into(span(t, 4.4, 5.6)), wet = mix(g.ink, C.blue, 0.35 * on2), night2 = g.dark ? 10474751 : 4165584;
      for (let k = 0; k < 70 * on2; k++) {
        const f = (t * (1.5 + rnd(k, 2)) + rnd(k, seed)) % 1, x = rnd(k, 5) * 134 - f * 14;
        g.line(x, f * 46 - 6, x - 1.6, f * 46 - 1, night2);
      }
      WORD.forEach((_, i) => turned(g, i, sway * (i % 2 ? 1 : -1), i === 1 ? mix(g.ink, C.red, 0.75 * on2) : i === 2 ? mix(g.ink, C.gold, 0.75 * on2) : wet, { s: 1 - 0.18 * on2, dy: 3.6 * on2 - Math.abs(Math.sin(t * 2.6)) * 1.5 * on2 }));
      for (let k = 0; k < 10 * on2; k++) {
        const f = (t * 2.4 + rnd(k, 7)) % 1, x = rnd(k + Math.floor(t * 2.4 + rnd(k, 7)) * 11, 8) * W;
        g.dot(x - f * 3, 39 - Math.sin(f * 3) * 3, night2);
        g.dot(x + f * 3, 39 - Math.sin(f * 3) * 3, night2);
      }
      const drop = back(span(t, 0.8, 1.4));
      if (t > 0.8 && fly < 1) {
        const cx = 50 + fly * 60 + Math.sin(t * 2.6) * 2, cy = 12 - (1 - drop) * 26 - fly * 34, a = fly * 2.6, R2 = 21;
        for (let y = -R2; y <= 16; y++) for (let x = -R2 - 1; x <= R2 + 1; x++) {
          const u = x * Math.cos(a) + y * Math.sin(a), v = y * Math.cos(a) - x * Math.sin(a), d = Math.hypot(u, v * 1.9), lip = Math.abs(Math.sin(u * 0.45)) * 2;
          if (d < R2 + 1.4 && v < 1.4 - lip * 0.5) g.dot(cx + x, cy + y, d > R2 || v > 0.6 - lip ? NONE : Math.floor((u + R2) / 7) % 2 ? C.pink : C.violet);
          else if (Math.abs(u) < 1 && v >= 0 && v < 15) g.dot(cx + x, cy + y, C.brown);
        }
      }
      if (t > 1.4 && t < 6.3) for (let k = 0; k < 4; k++) {
        const f = (t * 0.5 + k / 4) % 1;
        g.sprite([".oo", ".o.", ".o.", "oo.", "oo."], 8 + k * 30 + Math.sin(f * 9) * 3, 30 - f * 36, { o: LAMPS[k] }, { edge: true });
      }
    }
  },
  {
    id: "interval",
    title: "Interval",
    tier: "uncommon",
    about: ["video"],
    seconds: 7.2,
    best: 0.5,
    start: () => (g, t) => {
      const shut = over(t, 0.4, 1.5) * (1 - over(t, 5.6, 6.8)), edge2 = 59 * shut, card = t > 1.6 && t < 5.5;
      g.word();
      for (let y2 = 0; y2 < H; y2++) for (let x = 0; x < W; x++) {
        const d = Math.min(x, W - 1 - x), hem = edge2 + (shut < 1 ? Math.sin(y2 * 0.16) * 3 * shut : 0);
        if (d < hem) {
          const f = Math.sin(d / Math.max(0.25, shut) * 0.85);
          g.dot(x, y2, y2 > 37 ? C.gold : f > 0.55 ? 14827567 : f > -0.3 ? 12001058 : 8327702);
        }
      }
      if (shut > 0.1) for (let x = 0; x < W; x++) {
        const h2 = 4 + Math.abs(Math.sin(x * 0.16)) * 3 - (1 - shut) * 8;
        for (let y2 = 0; y2 < h2; y2++) g.dot(x, y2, y2 > h2 - 1.6 ? C.gold : 9246234);
      }
      if (!card) return;
      const pop = back(span(t, 1.6, 1.9)) * (1 - into(span(t, 5.2, 5.5)));
      const w = 92 * Math.min(1, pop), h = 17 * Math.min(1, pop);
      g.rect(58 - w / 2 - 1, 16 - h / 2 - 1 + 0, w + 2, h + 2, C.gold);
      g.rect(58 - w / 2, 16 - h / 2, w, h, 2755856);
      if (pop < 0.95) return;
      text(g, "INTERVAL", 58 - textWidth("INTERVAL", 2) / 2, 11, C.gold, 2);
      for (let k = 0; k < 24; k++) {
        const top = k % 2 === 0;
        g.rect(14 + Math.floor(k / 2) * 8, top ? 7 : 24, 2, 1, (k + frameOf(t, 5)) % 3 ? C.gold : C.white);
      }
      const y = 41 - 12 * over(t, 2, 2.4) * (1 - over(t, 4.9, 5.2));
      g.sprite(["..o..", ".ooo.", ".oro.", "ooooo"], 30, y, { o: 14719550, r: 12087338 }, { scale: 2 });
      g.sprite(["wwwww..", "wtttwww", "wtttw.w", "wtttwww", ".www..."], 53, y, { w: C.white, t: 11891002 }, { scale: 2 });
      g.sprite(["w.w.w", "wwwww", "rwrwr", "rwrwr", "rwrwr"], 78, y, { w: C.white, r: C.red }, { scale: 2 });
      for (let k = 0; k < 3; k++) {
        const f = (t + k / 3) % 1;
        g.dot(57 + k * 2 + Math.sin(f * 8), y - 1 - f * 4, C.white);
      }
    }
  },
  {
    id: "first-show",
    title: "First day, first show",
    tier: "uncommon",
    about: ["video"],
    seconds: 7.2,
    best: 0.6,
    start: (seed) => (g, t) => {
      const on2 = stay(t, 0.2, 6.9, 0.6), hit3 = t > 1.7 && t < 6.2, zoom = hit3 ? 1 - 0.3 * on2 + 0.06 * Math.max(0, Math.sin((t - 1.7) * 6)) : 1 - 0.3 * on2, w = W * zoom, h = H * zoom, x0 = 58 - w / 2, y0 = (H - h) * 0.12;
      const c = (x) => hit3 ? Math.abs((x + t * 70) % 90 - 45) < 5 ? C.white : mix(g.ink, C.gold, on2) : mix(g.ink, g.faint, on2 * (t < 1.7 ? 1 : 0));
      small(g, x0, y0, w, h, c);
      if (on2 < 0.1) return;
      const jump = (k) => hit3 ? Math.abs(Math.sin(t * (7 + rnd(k) * 3) + k)) * 5 : 0, dark_ = g.dark ? 8028050 : 2830141;
      for (let k = 0; k < 13; k++) {
        const x = k * 9.4 + 1, y = 47 - 13 * on2 - jump(k) + k % 2 * 2;
        g.disc(x, y, 3.6, NONE);
        g.rect(x - 5, y + 2, 11, 14, NONE);
        g.disc(x, y, 2.8, dark_);
        g.rect(x - 4, y + 3, 9, 14, dark_);
        if (hit3 && k % 3 !== 1) for (const d of [-1, 1]) {
          const up = Math.sin(t * 12 + k + d) * 2;
          g.line(x + d * 4, y + 4, x + d * 5, y - 5 + up, NONE, 4);
          g.line(x + d * 4, y + 4, x + d * 5, y - 5 + up, dark_, 2);
        }
      }
      if (hit3) for (let k = 0; k < 64; k++) {
        const f = t - 1.7 - rnd(k) * 1.6;
        if (f < 0) continue;
        const x = rnd(k, seed) * W + Math.sin(f * 4 + k) * 4, y = 34 - Math.sin(Math.min(1.57, f * 3)) * (22 + rnd(k, 2) * 18) + Math.max(0, f - 0.5) * 13;
        g.rect(x, y, (frameOf(t, 9) + k) % 2 ? 2 : 1, 2, [C.red, C.gold, C.green, C.blue, C.pink][k % 5]);
      }
      if (t > 2.2 && t < 5.6) for (const [x, a] of [[12, 0], [104, 0.5]]) {
        const f = (t * 1.2 + a) % 1;
        if (f < 0.6) text(g, "WHEE", x - 7, 20 - f * 12, C.red, 1, true);
      }
    }
  },
  {
    id: "painted-poster",
    title: "Hand-painted poster",
    tier: "uncommon",
    about: ["image"],
    seconds: 7,
    best: 0.6,
    start: () => (g, t) => {
      const p = span(t, 0.4, 3.4) * 136 - 8, off = over(t, 5.8, 6.8), wob = (y) => Math.sin(y * 0.7) * 3 + Math.sin(y * 0.23) * 3, done = (x, y) => x < p + wob(y) && !dither(x, y, off);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const l = letterAt(x, y) >= 0;
        if (!done(x, y)) {
          if (l) g.dot(x, y, g.ink);
          continue;
        }
        const a = Math.atan2(y - 46, x - 58), ray = Math.floor(a / TAU * 34 + t * 0.5 + 100) % 2, grain = rnd(x >> 1, y) * 0.16;
        let c = ray ? mix(15889451, 13054751, grain * 3) : mix(16234291, 15240991, grain * 3);
        if (l) {
          const v = y / H;
          c = v < 0.34 ? mix(16774064, 16765503, v * 3) : v < 0.66 ? mix(3130569, 1802160, (v - 0.34) * 3) : mix(1789852, 3874158, (v - 0.66) * 3);
          c = mix(c, C.white, grain);
          if (letterAt(x - 1, y) < 0 || letterAt(x, y - 1) < 0) c = C.white;
        } else if (letterAt(x - 1, y - 1) >= 0 || letterAt(x - 2, y - 2) >= 0 || letterAt(x - 3, y - 3) >= 0) c = 5902108;
        g.dot(x, y, c);
      }
      if (p > 0 && t < 3.45) {
        const y = 20 + Math.sin(t * 13) * 15, x = Math.min(W - 6, p);
        g.sprite([".......b", "......bb", ".....bb.", "....bb..", "..ii....", ".rri....", "rrr.....", "rr......"], x, y - 8, { b: C.brown, i: 12174540, r: C.red }, { edge: true, scale: 1 });
      }
      if (t > 3.6 && t < 5.8) {
        for (const [x, y, d] of [[4, 34, 0], [40, 4, 1], [84, 4, 2], [112, 6, 3]]) {
          const s = 1 + Math.abs(Math.sin(t * 4 + d)) * 3;
          g.rect(x - s, y, s * 2 + 1, 1, C.white);
          g.rect(x, y - s, 1, s * 2 + 1, C.white);
        }
      }
    }
  },
  {
    id: "one-punch",
    title: "One punch, four go flying",
    tier: "uncommon",
    about: ["video"],
    seconds: 7.2,
    best: 0.48,
    start: () => (g, t) => {
      const wind = over(t, 0.4, 1), hit3 = 1.4, f = t - hit3, land = over(t, 5.6, 6.7);
      const punch = f > 0 ? out(clamp(f / 0.15)) * (1 - over(t, 2, 2.6)) : 0;
      for (let i = 4; i > 0; i--) {
        if (f < 0) {
          g.letter(i, g.ink);
          continue;
        }
        const slow = f < 0.25 ? f * 2.2 : 0.55 + (f - 0.25) * 0.17, q = clamp(slow / 1.3), up = Math.sin(q * Math.PI * 0.8), k = 1 - land, spin = (i % 2 ? 1 : -1) * q * 9 * k;
        if (k < 1e-3) {
          g.letter(i, g.ink);
          continue;
        }
        turned(g, i, spin, g.ink, { dx: (6 + i * 5) * q * k * 0.9, dy: (-(8 + i * 5 % 9) * up + (i % 2 ? 7 : 1)) * k, s: 1 - 0.42 * Math.min(1, f * 5) * k });
      }
      g.letter(0, mix(g.ink, C.red, f > 0 ? 0.75 * (1 - over(t, 5.4, 6.4)) : wind * 0.75), { dx: f < 0 ? 0 : 0, sy: 1 - (f < 0 ? wind * 0.1 : 0) });
      if (t > 0.4 && t < 2.6) {
        const x = f < 0 ? 16 - wind * 11 : 5 + punch * 27;
        g.rect(8, 17, Math.max(0, x - 8), 6, NONE);
        g.rect(8, 18, Math.max(0, x - 8), 4, C.red);
        g.rect(x - 1, 14, 11, 12, NONE);
        g.rect(x, 15, 9, 10, C.skin);
        for (let n = 0; n < 3; n++) g.rect(x + 6, 17 + n * 3, 3, 1, C.tan);
      }
      if (f > 0 && f < 0.45) {
        const r = f * 90;
        for (let k = 0; k < 14; k++) {
          const a = k / 14 * TAU;
          g.line(38 + Math.cos(a) * r * 0.5, 20 + Math.sin(a) * r * 0.5, 38 + Math.cos(a) * r, 20 + Math.sin(a) * r, k % 2 ? C.gold : C.orange, 2);
        }
      }
      if (f > 0.1 && t < 5.6) for (let k = 0; k < 26; k++) {
        const q = Math.min(1, f * 1.4), x = 30 + rnd(k) * 90 * q, y = 39 - rnd(k, 2) * 12 * q * (1 - over(t, 3.6, 5.6));
        g.rect(x, y, 2 + k % 2, 2, k % 2 ? C.tan : 13214323);
      }
    }
  },
  {
    id: "city-hero",
    title: "A hero for the city",
    tier: "uncommon",
    about: ["video", "image"],
    seconds: 7.2,
    best: 0.52,
    start: () => {
      const RIDE = [".yyyyyyyyy..", "yyyyyyyyyyy.", "k..k....k.y.", "k..k....k.yy", "gggggggggggg", "ggggggggggww", "gggggggggggg", ".kk.....kk..", ".kk.....kk.."], FLY = ["..........oo..", "...tttt..osso.", "bbttttttttss..", "...tttt.......", "...........s..", "...........s.."];
      return (g, t) => {
        const on2 = stay(t, 0.2, 6.9, 0.6), x = -34 + span(t, 0.7, 6.2) * 172, y = 4 + Math.sin(t * 2.6) * 2.5;
        for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
          const l = letterAt(u, v) >= 0, town = l || v > 31 + Math.floor(u / 7) % 3 * 2;
          if (!dither(u, v, on2)) {
            if (l) g.dot(u, v, g.ink);
            continue;
          }
          if (town) g.dot(u, v, u % 4 === 1 && v % 5 === 2 && rnd(u >> 2, v / 5 | 0) > 0.42 ? C.gold : 2502735);
          else g.dot(u, v, mix(3877475, 15764058, clamp(v / 26)));
        }
        if (on2 < 0.5) return;
        g.disc(94, 11, 6, 16767392);
        if (x > -34 && x < W + 6) {
          for (let k = 0; k < 15; k++) {
            const w = 4 + Math.sin(t * 16 - k * 0.7) * 1.6;
            g.rect(x + 2 - k, y + 3 + Math.sin(t * 14 - k * 0.6) * 1.4, 1, w, k % 5 === 4 ? C.gold : C.orange);
          }
          g.sprite(FLY, x, y, { t: 1281421, b: 876390, o: C.orange, s: C.skin }, { scale: 2 });
          g.sprite(RIDE, x + 12, y + 10, { y: C.gold, g: 2068287, k: C.black, w: C.white }, { scale: 1 });
          if (frameOf(t, 6) % 4 < 2 && t > 1.6 && t < 5.6) text(g, "BEEP", x + 26, y + 12, C.white);
        }
      };
    }
  },
  {
    id: "thirsty-crow",
    title: "The thirsty crow",
    tier: "uncommon",
    about: ["number"],
    seconds: 7.4,
    best: 0.6,
    start: () => (g, t) => {
      const n = clamp(Math.floor((t - 1.6) / 0.45), 0, 7), level = 8 + n * 2.1 - 9 * over(t, 5.2, 6), wet = stay(t, 0.3, 7, 0.5), come = over(t, 0.5, 1.3), go = into(span(t, 6.2, 7));
      g.word((_x, _y) => g.ink);
      if (wet > 0.2) {
        g.rect(58, 8, 8, 24, (_x, y2) => y2 > 32 - level * wet ? y2 < 33.2 - level * wet ? C.white : C.blue : NONE);
        for (let k = 0; k < n * wet; k++) {
          g.rect(58 + k * 3 % 7, 31 - Math.floor(k / 2.4) * 2, 2, 2, k % 2 ? 10129280 : 7300956);
        }
      }
      const f = (t - 1.6) % 0.45 / 0.45, dropping = t > 1.4 && t < 4.9, drink = t > 5.1 && t < 6.1, x = 118 - 48 * come + go * 50, y = 2 + (1 - come) * -6 - go * 16 + (drink ? 3 + Math.sin(t * 12) * 1.5 : 0);
      const fly = come < 1 || go > 0;
      if (dropping && t > 1.6) g.rect(61, 6 + f * f * (26 - level), 2, 2, 10129280);
      if (t > 0.5 && go < 1) {
        g.sprite(CROW, x - 4 - (dropping && f < 0.3 ? 1 : 0), y - 2 + 0, { k: g.dark ? 1052688 : C.black, w: C.white, y: C.yellow }, { edge: true });
        if (g.dark) g.sprite(CROW, x - 4 - (dropping && f < 0.3 ? 1 : 0), y - 2, { k: 6253450, w: C.white, y: C.yellow });
        if (fly && frameOf(t, 9) % 2) for (let k = 0; k < 6; k++) g.rect(x + 1 + k, y - k * 0.8, 2, 3, g.dark ? 6253450 : C.black);
      }
      if (t > 5.9 && t < 6.6) text(g, "AAH", 40, 2, C.blue, 1, true);
    }
  },
  {
    id: "betaal",
    title: "Vikram and Betaal",
    tier: "uncommon",
    about: ["text"],
    seconds: 7,
    best: 0.5,
    start: () => (g, t) => {
      const night2 = stay(t, 0.2, 6.7, 0.5), x = 8 + over(t, 0.8, 3.4) * 48, away2 = over(t, 4.6, 5.8), ask = t > 2 && t < 3.6, say = t > 3.7 && t < 4.6;
      for (let y = 0; y < H; y++) for (let u = 0; u < W; u++) {
        const l = letterAt(u, y) >= 0;
        if (l) g.dot(u, y, dither(u, y, night2) ? mix(g.ink, g.dark ? 2304330 : 11186390, 0.82) : g.ink);
      }
      if (night2 < 0.8) return;
      g.disc(100, 8, 5, 16052440);
      g.rect(6, 14, 3, 26, C.brown);
      for (const [a, b] of [[-4, 8], [3, 3], [12, 7], [6, 10]]) g.disc(a + 4, b, 5, 2902570);
      const f = frameOf(t, 7), walk = t < 3.4;
      g.sprite(man(walk ? f : 0, "gggggg.").map((r) => r), x, 20, { g: C.gold, s: C.skin, c: C.red, p: C.white }, { edge: true, scale: 2 });
      const bx = x - 6 + (6 - x) * away2, by = 15 - Math.sin(away2 * Math.PI) * 14 - away2 * 8, wisp = Math.sin(t * 6);
      g.sprite(["..www..", ".wwwww.", ".wkwkw.", ".wwwww.", ".wwwwww", "wwwwww.", ".www.w.", "w.w...."], bx + 1, by - 6 + wisp, { w: g.dark ? 13625599 : 10274024, k: C.red }, { edge: true, scale: 2 });
      if (ask) tag(g, "?", x + 30, 3, C.violet, 2, back(span(t, 2, 2.3)));
      if (say) tag(g, "!", x + 30, 3, C.gold, 2, back(span(t, 3.7, 3.9)));
    }
  },
  {
    id: "flying-carpet",
    title: "The flying carpet",
    tier: "uncommon",
    about: ["image"],
    seconds: 6.8,
    best: 0.5,
    start: (seed) => (g, t) => {
      const lift = over(t, 1.2, 2), land = over(t, 5.2, 6), p = span(t, 1.7, 5.4), a = p * TAU, dx = -46 * (1 - Math.cos(a)) * 1, dy = -Math.sin(a) * 4 - 6 * lift * (1 - land), roll = over(t, 0.3, 1.1) * (1 - over(t, 6, 6.5)), s = 1 - 0.45 * lift * (1 - land);
      g.word((x, y) => (rnd(x >> 1, seed) > 2 ? NONE : g.ink) + 0 * y, [4]);
      const cx = 104 + dx, cy = 36 + dy * 1.6 - 4 * lift * (1 - land), w = 26 * roll;
      if (w > 1) for (let k = -w / 2 - 2; k <= w / 2 + 2; k++) {
        const y = cy + Math.sin(k * 0.3 + t * 8) * 1.8 * lift * (1 - land), e = Math.abs(k) > w / 2;
        g.rect(cx + k, y - 1, 1, 6, NONE);
        if (!e) g.rect(cx + k, y, 1, 4, (_x, v) => Math.abs(Math.abs(k) - w / 2) < 2 ? C.gold : v === Math.round(y) || v === Math.round(y) + 3 ? C.gold : Math.floor(k + 40) % 6 < 3 ? C.red : C.wine);
        else if (frameOf(t, 6) % 2) g.rect(cx + k, y + 1, 1, 2, C.gold);
      }
      const c = lift > 0 && land < 1 ? C.blue : g.ink;
      g.letter(4, NONE, { dx, dy: dy * 1.6 - 5 * lift * (1 - land) - 1, sx: s + 0.08 * lift * (1 - land), sy: s + 0.05 * lift * (1 - land), foot: 1 });
      g.letter(4, c, { dx, dy: dy * 1.6 - 5 * lift * (1 - land) - 1 * roll * lift * (1 - land), sx: s, sy: s, foot: 1 });
      if (lift === 1 && land === 0) for (let k = 0; k < 7; k++) {
        const q = clamp(p - 0.02 - k * 0.02), b = q * TAU, sx = 104 - 46 * (1 - Math.cos(b)), sy = 34 - Math.sin(b) * 6;
        g.dot(sx + (rnd(k, frameOf(t, 9)) - 0.5) * 8, sy + rnd(k, 5) * 8 - 8, k % 2 ? C.gold : C.white);
      }
    }
  },
  {
    id: "kite-fight",
    title: "Kite fight",
    tier: "uncommon",
    about: ["vector"],
    seconds: 6.8,
    best: 0.5,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.4, 0.5), cut = 3.6, drift = Math.max(0, t - cut), A = [40 + Math.sin(t * 1.7) * 14 * on2, 9 + Math.cos(t * 2.3) * 5 + (1 - on2) * -26], B2 = [78 - Math.sin(t * 1.5) * 16 + drift * 16, 10 + Math.cos(t * 1.9 + 1) * 5 + (1 - on2) * -26 + drift * drift * 7];
      WORD.forEach((_, i) => g.letter(i, g.ink, { sy: 1 - 0.42 * on2 }));
      const string = (x0, y0, x1, y1, c) => {
        for (let k = 0; k <= 40; k++) {
          const p = k / 40;
          g.dot(x0 + (x1 - x0) * p, y0 + (y1 - y0) * p + Math.sin(p * Math.PI) * 4, c);
        }
      };
      const kite = ([x, y], c, d, a) => {
        for (let v = -8; v <= 8; v++) for (let u = -8; u <= 8; u++) {
          const r = u * Math.cos(a) + v * Math.sin(a), q = v * Math.cos(a) - u * Math.sin(a), n = Math.abs(r) + Math.abs(q);
          if (n < 8.6) g.dot(x + u, y + v, n > 7.4 ? NONE : r > 0 === q > 0 ? c : d);
        }
        for (let k = 1; k < 5; k++) g.rect(x + Math.sin(t * 9 + k) * 1.5, y + 7 + k * 1.6, 2, 1, k % 2 ? c : d);
      };
      if (on2 > 0.1) {
        string(12, 20, A[0], A[1], g.soft);
        if (t < cut) string(104, 24, B2[0], B2[1], g.soft);
        else string(104, 24, 104 - 14 * (1 - span(drift, 0, 0.8)), 24 - 10 * (1 - span(drift, 0, 0.8)), g.soft);
        kite(A, C.red, C.gold, Math.sin(t * 2) * 0.3);
        if (B2[1] < 52) kite(B2, C.blue, C.white, t < cut ? Math.sin(t * 2.4) * 0.3 : drift * 3);
      }
      if (t > cut - 0.05 && t < cut + 0.15) for (let k = 0; k < 8; k++) {
        const d = k / 8 * TAU;
        g.line(59 + Math.cos(d) * 3, 14 + Math.sin(d) * 3, 59 + Math.cos(d) * 8, 14 + Math.sin(d) * 8, C.gold);
      }
      if (t > 3.9 && t < 5.7) text(g, "KAI PO CHE!", 58 - textWidth("KAI PO CHE!") / 2, 33, C.red, 1, true);
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/season.ts
var TOPS = Array.from({ length: W }, (_, x) => {
  for (let y = 0; y < H; y++) if (letterAt(x, y) >= 0) return y;
  return H;
});
var LEDGES = [[8, 57, 32], [58, 66, 32], [33, 41, 32], [83, 91, 32], [92, 116, 8]];
var REINDEER = [
  [".........b.b.", ".........bbb.", "b........bb..", ".bbbbbbbbbbbr", ".bbbbbbbbbb..", ".bbbbbbbb....", ".b.b...b.b...", "b...b.b...b.."],
  [".........b.b.", ".........bbb.", "b........bb..", ".bbbbbbbbbbbr", ".bbbbbbbbbb..", ".bbbbbbbb....", "..bb....bb...", "..b.b..b.b..."]
];
var SLEIGH = ["......rr........", ".....rrrr.......", "....wwwwww......", ".....sskk.......", ".g..wwwwww......", "ggg.rrwwrr......", "yggrrrrrrrr....y", "yyyyyyyyyyyyyyyy", "rrrrrrrrrrrrrrr.", ".rrrrrrrrrrrrr..", "...y......y.....", "yyyyyyyyyyyyyyy."];
var GIFT = [".y.y.", "..y..", "rryrr", "yyyyy", "rryrr", "rryrr"];
var SNOWMAN = ["..kkk..", ".kkkkk.", "..www..", "..kwk..", "..woo..", ".rrrrr.", "bwwkwwb", ".wwwww.", "wwwkwww", "wwwwwww", ".wwwww."];
var HEART = [".oo.oo.", "ooooooo", "owooooo", "ooooooo", ".ooooo.", "..ooo..", "...o..."];
var BAT = [["o.........o", "oo..o.o..oo", "ooo.ooo.ooo", "ooooooooooo", ".o.ooooo.o.", "....o.o...."], ["....o.o....", "....ooo....", "..ooooooo..", ".ooooooooo.", "ooo.ooo.ooo", "oo.......oo"]];
var GHOST = ["...wwwww...", "..wwwwwww..", ".wwwwwwwww.", ".wwkkwkkww.", ".wwkkwkkww.", ".wwwwwwwww.", ".wwwwkwwww.", ".wwwwkwwww.", ".wwwwwwwww.", ".wwwwwwwww.", ".ww.www.ww.", "..w..w..w.."];
var DIYA = ["oooooooooooo", ".oyooyooyoo.", "..oooooooo..", "...oooooo..."];
var snowing = (g, t, seed, amount, c = g.pale) => {
  for (let k = 0; k < Math.floor(46 * amount); k++) {
    const v = 7 + rnd(k, seed) * 9, y = (rnd(k, 1) * 46 + t * v) % 46 - 3, x = rnd(k, 2) * W + Math.sin(t * 1.4 + k) * 3;
    if (letterAt(Math.round(x), Math.round(y)) < 0 || k % 3 === 0) g.dot(x, y, letterAt(Math.round(x), Math.round(y)) >= 0 ? C.sky : c);
  }
};
var covered = (g, deep) => {
  const c = g.dark ? C.white : 12576503;
  for (let x = 0; x < W; x++) {
    const d = Math.round(deep * (0.7 + 0.5 * Math.sin(x * 0.9) * Math.sin(x * 0.37) + 0.3 * rnd(x >> 1)));
    for (let k = 0; k < d; k++) if (TOPS[x] + k < H) g.dot(x, TOPS[x] + k, c);
  }
  for (const [a, b, y] of LEDGES) for (let x = Math.max(a, 33); x < b; x++) for (let k = 1; k <= deep * 0.8 * (1 - Math.abs((x - (a + b - 1) / 2) / (b - a)) * 0.8); k++) if (letterAt(x, y - k) < 0 && letterAt(x, y) >= 0) g.dot(x, y - k, c);
};
var flame = (g, x, y, t, k, size = 1) => {
  const f = Math.floor(t * 12) + k, lean = Math.round((rnd(f, k) - 0.5) * 1.6);
  for (let j = 0; j < 6 * size; j++) {
    const w = [1.4, 2, 1.8, 1.3, 0.8, 0.4][Math.floor(j / size)] * size;
    g.rect(x - w / 2 + lean * j / 6, y - j, Math.max(1, w), 1, j < 2 * size ? g.dark ? C.white : C.gold : j < 4 * size ? g.dark ? C.gold : C.yellow : C.orange);
  }
};
var SEASONS = [
  {
    id: "fairy-lights",
    title: "Fairy lights",
    tier: "common",
    season: "christmas",
    seconds: 6,
    start: () => (g, t) => {
      const p = ease(span(t, 0.1, 1.2)) - into(span(t, 5.2, 5.8)), snow = hold(t, 0.3, 5.8, 1.2);
      g.word();
      covered(g, 3.2 * snow);
      const string = (x) => 9 + Math.abs(Math.sin(x / 116 * Math.PI * 4)) * 11, all2 = Math.round(W * p);
      for (let x = 0; x < all2; x++) {
        const y = string(x);
        g.rect(x, y - 1, 1, 3, (i, j) => letterAt(i, j) >= 0 ? NONE : g.get(i, j));
        g.dot(x, y, C.leaf);
      }
      for (let k = 0; k < 13; k++) {
        const x = 4 + k * 9;
        if (x + 4 > all2) continue;
        const y = string(x), on2 = t < 2.6 ? (k + Math.floor(t * 4)) % 4 < 2 : t < 4 ? (k + Math.floor(t * 10)) % 3 === 0 : Math.floor(t * 5) % 2 === 0, c = LAMPS[k % 4];
        g.rect(x - 2, y, 5, 7, NONE);
        g.rect(x, y + 1, 1, 1, C.grey);
        g.rect(x - 1, y + 2, 3, 3, on2 ? c : mix(c, C.black, 0.55));
        g.dot(x, y + 5, on2 ? c : mix(c, C.black, 0.55));
        if (on2) g.dot(x - 1, y + 2, C.white);
      }
    }
  },
  {
    id: "snowfall",
    title: "Snowed in",
    tier: "common",
    season: "christmas",
    seconds: 7,
    start: (seed) => (g, t) => {
      const lie = ease(span(t, 0.8, 3.6)) * (1 - ease(span(t, 5.6, 6.8)));
      g.word();
      covered(g, 7 * lie);
      snowing(g, t, seed, hold(t, 0.1, 6, 1));
      if (t > 3 && t < 6) {
        const up = back(span(t, 3, 3.5)) - into(span(t, 5.5, 6));
        g.sprite(SNOWMAN.slice(0, Math.round(11 * clamp(up))), 72, 40 - Math.round(11 * clamp(up)), { k: C.black, w: C.white, o: C.orange, r: C.red, b: C.brown }, { edge: true });
      }
    }
  },
  {
    id: "sleigh",
    title: "Special delivery",
    tier: "uncommon",
    season: "christmas",
    seconds: 6.6,
    start: (seed) => (g, t) => {
      const p = span(t, 0.3, 4.4), x = -62 + p * 190, y = 5 + Math.sin(t * 2.6) * 4, drops = [[1.75, 37], [2.3, 62], [3.05, 87]];
      g.word();
      snowing(g, t, seed, hold(t, 0, 6.6, 0.8) * 0.6);
      drops.forEach(([at, cx], k) => {
        const f = t - at;
        if (f < 0) return;
        const land = 26, fy = 14 + bounce(clamp(f / 0.6)) * (land - 14), shut = into(span(t, 5.7, 6.3));
        if (shut < 1) g.sprite(GIFT.slice(0, Math.ceil(6 * (1 - shut))), cx - 2, fy + 6 * shut, { r: LAMPS[(k + 1) % 4], y: k === 2 ? C.red : C.gold }, { edge: true });
      });
      if (p > 0 && p < 1) {
        g.line(x + 15, y + 6, x + 56, y + 5 + Math.sin(t * 9), C.gold);
        for (const k of [0, 1]) g.sprite(REINDEER[Math.floor(t * 8 + k) % 2], x + 24 + k * 17, y + 1 + Math.sin(t * 9 + k) * 1, { b: C.brown, r: k ? C.red : C.black }, { edge: true });
        g.sprite(SLEIGH, x, y, { r: C.red, w: C.white, s: C.skin, k: C.black, y: C.gold, g: C.green }, { edge: true });
        for (let k = 0; k < 14; k++) g.dot(x - k * 2.5, y + 9 + Math.sin(k + t * 8) * 3, k % 2 ? C.gold : C.white * +g.dark || C.yellow);
      }
    }
  },
  {
    id: "tree",
    title: "Oh Christmas tree",
    tier: "uncommon",
    season: "christmas",
    seconds: 6.6,
    start: (seed) => (g, t) => {
      const grown = Math.min(over(t, 0.2, 1.2), 1 - over(t, 5.6, 6.4)), line = 40 * (1 - grown), grow = 1, lit = t > 1.4 && t < 5.7;
      g.word(g.ink, [0]);
      g.letter(0, (_, y) => y < line ? g.ink : NONE);
      snowing(g, t, seed, hold(t, 0, 6.6, 1) * 0.5);
      if (grown <= 0) return;
      const top = 5, row = (y) => {
        const k = y - top;
        return k < 0 ? 0 : k < 9 ? 1 + k * 0.85 : k < 19 ? 4 + (k - 9) * 0.75 : k < 30 ? 6 + (k - 19) * 0.55 : 0;
      };
      g.rect(10, Math.max(34, line), 4, 40, C.brown);
      for (let y = Math.ceil(line); y < 36; y++) {
        const w = Math.round(row(y) * clamp(grow, 0, 1.15));
        for (let x = -w; x < w; x++) g.dot(12 + x, y, x > w - 3 || rnd(x + 40, y) > 0.82 ? C.leaf : C.green);
      }
      if (lit) {
        for (let k = 0; k < 30; k++) {
          const y = 10 + k, x = Math.sin(k * 0.8) * row(y) * 0.85;
          if (y < 34 && k < (t - 1.4) * 40) g.dot(12 + x, y, C.gold);
        }
        [[9, 13], [14, 18], [7, 22], [15, 26], [6, 31], [12, 29], [18, 32], [11, 23]].forEach(([x, y], k) => {
          if (t > 1.5 + k * 0.13) g.rect(x, y, 2, 2, (k + Math.floor(t * 4)) % 3 ? LAMPS[k % 4] : C.white);
        });
      }
      if (t > 1.2 && t < 5.7) {
        const s = back(span(t, 1.2, 1.6)) - 1.6 * into(span(t, 5.4, 5.7)), r = 2 + s * 2 + Math.sin(t * 8) * 0.4;
        for (let y = -5; y < 6; y++) for (let x = -5; x < 6; x++) if (Math.abs(x) + Math.abs(y) < r || Math.abs(x) < 1 && Math.abs(y) <= r || Math.abs(y) < 1 && Math.abs(x) <= r) g.dot(12 + x, 4 + y, C.gold);
      }
    }
  },
  {
    id: "fireworks",
    title: "Fireworks",
    tier: "common",
    season: "newyear",
    seconds: 6.4,
    start: (seed) => {
      const shots3 = Array.from({ length: 11 }, (_, k) => ({ at: 0.3 + k * 0.42, x: 8 + rnd(k, seed) * 100, y: 7 + rnd(k, seed + 1) * 15, c: LAMPS[k % 4], d: k % 3 ? C.gold : C.pink }));
      return (g, t) => {
        const glow = shots3.map((s) => ({ ...s, on: t > s.at + 0.4 ? Math.exp(-(t - s.at - 0.4) * 2.6) : 0 })).filter((s) => s.on > 0.05);
        g.word((x, y) => {
          let c = g.ink;
          for (const s of glow) {
            const k = s.on * (1 - Math.hypot(x - s.x, y - s.y) / 30);
            if (k > 0 && dither(x, y, k * 1.3)) c = s.c;
          }
          return c;
        });
        for (const s of shots3) {
          const age = t - s.at;
          if (age < 0 || age > 1.7) continue;
          if (age < 0.4) {
            const y = 42 - out(age / 0.4) * (42 - s.y);
            g.rect(s.x - 1, y - 1, 3, 6, NONE);
            g.rect(s.x, y, 1, 4, C.gold);
            continue;
          }
          const p = (age - 0.4) / 1.3, r = out(p) * 15;
          for (let k = 0; k < 20; k++) {
            const a = k / 20 * TAU, q = k % 2 ? 1 : 0.6;
            if (p > 0.55 && (k + Math.floor(t * 15)) % 3 === 0) continue;
            const x = s.x + Math.cos(a) * r * q, y = s.y + Math.sin(a) * r * q * 0.9 + p * p * 7;
            g.rect(x - 1, y - 1, 3, 3, NONE);
            g.rect(x, y, p < 0.5 ? 2 : 1, p < 0.5 ? 2 : 1, k % 2 ? s.c : s.d);
          }
        }
      };
    }
  },
  {
    id: "hearts",
    title: "Hearts",
    tier: "common",
    season: "valentine",
    seconds: 5.4,
    start: (seed) => (g, t) => {
      const beat2 = (b) => Math.max(0, Math.sin(t * 7 + b)) ** 4, on2 = hold(t, 0.2, 5.2, 0.5);
      WORD.forEach((_, i) => g.letter(i, (x, y) => (i === 1 || i === 2) && dither(x, y, on2 * 1.2) ? C.red : g.ink, { sy: 1 - 0.1 * beat2(i) * on2 }));
      for (let k = 0; k < 13; k++) {
        const p = (t * 0.42 + rnd(k, seed)) % 1, x = rnd(k, 5) * 110, y = 44 - p * 56;
        if (t < 0.3 + rnd(k) || t > 4.4 + rnd(k) * 0.7) continue;
        g.sprite(HEART, x + Math.sin(t * 3 + k) * 3, y, { o: k % 3 ? C.pink : C.red, w: C.white }, { edge: true });
      }
    }
  },
  {
    id: "holi",
    title: "Holi colours",
    tier: "common",
    season: "holi",
    seconds: 6,
    start: (seed) => {
      const inks = [C.pink, C.gold, C.green, C.blue, C.violet, C.orange], throws = Array.from({ length: 12 }, (_, k) => ({ at: 0.3 + k * 0.24, x: 6 + rnd(k, seed) * 104, y: 5 + rnd(k, seed + 3) * 30, r: 12 + rnd(k, 4) * 9, c: inks[k % 6] }));
      return (g, t) => {
        const wash2 = span(t, 4.3, 5.7);
        g.word((x, y) => {
          let c = g.ink;
          for (const s of throws) {
            const p = out(span(t, s.at, s.at + 0.4));
            if (p > 0 && Math.hypot(x - s.x, y - s.y) + (rnd(x, y) - 0.5) * 7 < s.r * p) c = s.c;
          }
          return dither(x, y, wash2 * 1.4 - x / W * 0.4) ? g.ink : c;
        });
        for (const s of throws) {
          const age = t - s.at;
          if (age < 0 || age > 1.3) continue;
          for (let k = 0; k < 26; k++) {
            const a = rnd(k, s.x) * TAU, d = s.r * (0.5 + rnd(k, 2)) * out(age / 1.3) * 1.2;
            if (!dither(k, k >> 2, 1.1 - age)) continue;
            g.dot(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.8 + age * age * 6, s.c);
          }
        }
      };
    }
  },
  {
    id: "pumpkins",
    title: "Trick or treat",
    tier: "common",
    season: "halloween",
    seconds: 6.4,
    start: () => (g, t) => {
      const swell = Math.min(over(t, 0.2, 1), 1 - over(t, 5.4, 6.2)), on2 = Math.min(over(t, 0.7, 1.2), 1 - over(t, 5.1, 5.6)), lit = on2 > 0.9;
      g.word(g.ink, [1, 2]);
      for (const i of [1, 2]) {
        const p = swell;
        if (on2 < 1) ring(g, mid(i), 20 + 3 * p, [12 - 0.5 * p, 20 - 7 * p, 11 * p], [4 * (1 - on2), 12 - 6 * p - 6 * on2, 4 * p], (x, y) => dither(x, y, on2) ? C.orange : g.ink);
      }
      if (on2 > 0) [1, 2].forEach((i) => {
        const cx = mid(i) - 0.5, r = 11.5, glow = Math.floor(t * 9 + i * 3) % 4 ? C.gold : C.yellow;
        if (lit) {
          g.rect(cx - 1, 5, 3, 6, C.leaf);
          g.rect(cx + 1, 4, 3, 2, C.leaf);
        }
        for (let y = -14; y < 15; y++) for (let x = -12; x < 13; x++) {
          if ((x / r) ** 2 + (y / 13) ** 2 > 1 || !dither(cx + x + 0.5, 23 + y, on2 * 1.2)) continue;
          const rib = Math.abs(Math.sin(x * 0.52)) < 0.28 && Math.abs(x) > 1;
          g.dot(cx + x, 23 + y, rib ? 12077069 : C.orange);
        }
        if (lit) {
          for (const s of [-1, 1]) for (let k = 0; k < 5; k++) g.rect(cx + s * 5 - k / 2, 16 + k, k + 1, 1, glow);
          g.rect(cx, 22, 1, 2, glow);
          for (let x = -7; x < 8; x++) {
            const y = 27 + Math.round(Math.sqrt(49 - x * x) * 0.55);
            g.rect(cx + x, 27, 1, (x + 8) % 4 < 2 && Math.abs(x) < 6 ? y - 28 : y - 26, glow);
          }
        }
      });
      for (const k of [0, 1, 2]) {
        const p = span(t, 0.8 + k * 1.1, 3.4 + k * 1.1);
        if (p > 0 && p < 1) g.sprite(BAT[Math.floor(t * 9 + k) % 2], -12 + p * 130, 6 + k * 4 + Math.sin(p * 15 + k) * 7, { o: g.dark ? C.violet : 4861821 }, { edge: true });
      }
      const peek = hold(t, 3, 5.6, 0.5);
      if (peek > 0) g.sprite(GHOST, 99, 40 - peek * 36 + Math.sin(t * 5) * 1.5, { w: g.dark ? C.white : 14673650, k: C.black }, { edge: true });
    }
  },
  {
    id: "diyas",
    title: "Diwali lamps",
    tier: "common",
    season: "diwali",
    seconds: 6.6,
    start: (seed) => (g, t) => {
      const lamps = [[12, 0], [37, 1], [62, 2], [83, 3], [104, 4]], on2 = (k) => span(t, 0.9 + k * 0.3, 1.2 + k * 0.3) * (1 - span(t, 5.5 + k * 0.1, 5.7 + k * 0.1)), rise = ease(span(t, 0.1, 0.8)) * (1 - ease(span(t, 5.9, 6.5)));
      g.word((x, y) => {
        let c = g.ink;
        lamps.forEach(([cx], k) => {
          const d = 1 - Math.hypot(x - cx, (y - 28) * 0.9) / (24 + Math.sin(t * 11 + k) * 1.5);
          if (d > 0 && dither(x, y, d * 1.1 * on2(k))) c = d > 0.55 ? C.gold : C.orange;
        });
        return c;
      });
      if (rise > 0.1) lamps.forEach(([cx], k) => {
        const y = 40 - rise * 5;
        g.sprite(DIYA, cx - 6, y, { o: 11883306, y: C.gold }, { edge: true });
        if (on2(k) > 0.5) {
          g.rect(cx - 2, y - 7, 4, 7, NONE);
          flame(g, cx, y - 1, t, k);
        }
      });
      for (const cx of [37, 62]) if (t > 2.4 && t < 5.4) for (let k = 0; k < 12; k++) {
        const f = Math.floor(t * 15), a = rnd(k, f + cx) * TAU, r = 2 + rnd(k, f) * 7;
        g.dot(cx + Math.cos(a) * r * 0.8, 17 + Math.sin(a) * r, k % 3 ? C.gold : [C.pink, C.blue, C.green][(k + seed) % 3]);
      }
    }
  },
  {
    id: "rangoli",
    title: "Rangoli",
    tier: "uncommon",
    season: "diwali",
    seconds: 6.2,
    start: (seed) => (g, t) => {
      const r = out(span(t, 0.2, 3)) * 70, gone = span(t, 4.6, 5.9), turn2 = t * 0.25;
      g.word((x, y) => {
        const u = x - 57.5, v = y - 19.5, d = Math.hypot(u, v);
        if (d > r || dither(x, y, gone)) return g.ink;
        const a = Math.atan2(v, u) + turn2, petal = Math.cos(a * 8) * 4, band = Math.floor((d + petal) / 6);
        return (d + petal) % 6 < 1 ? C.white : hue((band * 0.17 + seed * 0.1) % 1, 0.85, 0.55);
      });
    }
  }
];
var DAY = 864e5;
var MONTH = 29.530588853;
var NEW = Date.UTC(2e3, 0, 6, 18, 14);
var fromMoon = (at, full = false) => {
  const days = (at - NEW) / DAY - (full ? MONTH / 2 : 0);
  return days - Math.round(days / MONTH) * MONTH;
};
function seasonsAt(d) {
  const m = d.getMonth() + 1, day2 = d.getDate(), at = d.getTime(), md = m * 100 + day2, all2 = [];
  if (md >= 1201 || md <= 102) all2.push("christmas");
  if (md >= 1229 || md <= 105) all2.push("newyear");
  if (md >= 210 && md <= 214) all2.push("valentine");
  if (md >= 1022 && md <= 1101) all2.push("halloween");
  const moon = (full, from3, to, before, after) => {
    const off = fromMoon(at, full), feast = new Date(at - off * DAY), f = (feast.getMonth() + 1) * 100 + feast.getDate();
    return off >= -before && off <= after && f >= from3 && f <= to;
  };
  if (moon(false, 1017, 1115, 6, 2.5)) all2.push("diwali");
  if (moon(true, 227, 328, 3, 2.5)) all2.push("holi");
  return all2;
}

// ../../../../../home/claude/tools/src/app/pixels/small-audio.ts
var act = actsAbout("audio");
var NOTE2 = ["..oo.", "..o.o", "..o..", "ooo..", "ooo.."];
var note = (g, x, y, c) => g.sprite(NOTE2, x, y, { o: c }, { edge: true });
var HAND = ["..kk....", ".kffk...", ".kffk...", ".kffkkk.", ".kffkffk", "kkffffff", "kfffffff", ".kffffff"];
var HANDS = { k: C.black, f: C.skin };
var record = (g, i, p, a, label) => {
  round(g, i, p, 14, 0, (x, y) => {
    const u = x - mid(i) + 0.5, v = y - 19.5, d = Math.hypot(u, v), shine = Math.abs(((Math.atan2(v, u) - a) % Math.PI + Math.PI) % Math.PI - 0.5) < 0.22;
    return p < 1 ? mix(g.ink, C.black, p) : d < 1.2 ? C.white : d < 5 ? (Math.atan2(v, u) - a + 99) % TAU < 1 ? C.white : label : Math.floor(d) % 3 === 0 ? 3815994 : shine ? 6974058 : C.black;
  });
};
var cone = (g, i, p, b, c) => {
  round(g, i, p, 13, 4 * (1 - p));
  if (p < 1) return;
  const x = mid(i) - 0.5;
  g.disc(x, 19.5, 11, g.dark ? 1382428 : 15001322);
  g.disc(x, 19.5, 8.4 + b * 2, mix(g.soft, c, b));
  g.disc(x, 19.5, 5.6 + b * 1.8, g.dark ? 2895926 : 3817286);
  g.disc(x, 19.5, 2.4 + b * 1.6, c);
};
var SMALL_AUDIO = [
  act("cathedral", "In the cathedral", "reverb", 0.5, (g, t, k) => {
    const at = Math.abs(t * 0.9 % 2 - 1) * 5;
    for (let n = 0; n < 5; n++) {
      const w = 57 * 0.77 ** n, h = 39 * 0.84 ** n, c = mix(mix(page(g), g.soft, k), C.gold, clamp(1 - Math.abs(at - n)) * k), y0 = 39 - h * 0.45;
      if (k < 0.3 + n * 0.1) continue;
      for (let y = y0; y < H; y++) for (const s of [-1, 1]) g.rect(58 + s * w - (s > 0 ? 1 : 0), y, n < 2 ? 2 : 1, 1, c);
      for (let a = 0; a <= 80; a++) {
        const q = a / 80 * Math.PI;
        g.rect(58 - Math.cos(q) * w, y0 - sin(q) * h * 0.53, n < 2 ? 2 : 1, 2, c);
      }
    }
    away(g, k, 36, 25, 44);
  }),
  act("hey-mountain", "Hey, mountain!", "echo-and-delay", 0.42, (g, t, k) => {
    low(g, k, 0.56, (x, y) => k > 0.5 && letterAt(x, 0) !== -2 && y < 23 + sin(x * 0.9) * 1.6 && y > 10 ? mix(g.ink, C.white, k) : g.ink);
    const go = (a, b, x0, x1, s, z, c) => {
      const p = (t - a) / (b - a);
      if (p > 0 && p < 1) text(g, s, x0 + (x1 - x0) * p, 6 - sin(p * Math.PI) * 5, c, z, true);
    };
    go(0.9, 2, 2, 88, "HEY!", 2, C.red);
    go(2, 3.2, 92, 26, "HEY!", 2, mix(C.red, page(g), 0.3));
    go(3.1, 4.1, 34, 84, "HEY", 1, mix(C.red, page(g), 0.45));
    go(4.1, 5.1, 84, 44, "HEY", 1, mix(C.red, page(g), 0.65));
    if (t > 1.95 && t < 2.15) for (let n = 0; n < 6; n++) g.dot(104 + (rnd(n) - 0.5) * 14, 4 + rnd(n, 2) * 10, C.white);
  }),
  act("jet-overhead", "A jet goes over", "flanger", 0.5, (g, t, k) => {
    const at = (t - 0.7) / 4.2 * 160 - 22;
    bent(g, (x, y) => {
      const d = (x - at + 6) / 15, p = Math.exp(-d * d) * k, s = 1 - 0.42 * k, v = H - (H - y) / s;
      return v < 0 ? null : [x + sin(y * 0.5 - t * 16) * 4 * p, v];
    });
    for (let n = 1; n < 12; n++) g.rect(at - n * 5, 7 + n % 2, 3, 1, mix(C.sky, page(g), n / 13));
    g.sprite(["bb............", ".bb...........", ".wwb..ww......", ".wwwwwwwwwwww.", "..wwwwwwwwwwwk", "......bww.....", ".....bww......", "....bb........"], at, 3, { w: g.dark ? C.white : 10134702, b: C.red, k: C.black }, { edge: true });
  }),
  act("choir-of-three", "The choir", "chorus-effect", 0.5, (g, t, k) => {
    low(g, k, 0.56, g.ink, (i) => i === 0 || i === 2 || i === 4 ? -hit(t + i * 0.06, 1.2) * 1.5 * k : 0);
    if (k < 0.95) return;
    [0, 2, 4].forEach((i, n) => {
      const x = [9, 62, 104][n], y = 11 + sin(t * 3 + n) * 1.2 - hit(t + n * 0.06, 1.2) * 1.5, o = 1 + 1.8 * Math.abs(sin(t * 3.8 + n * 0.15));
      g.disc(x, y, 7.4, NONE);
      g.disc(x, y, 6.4, C.skin);
      for (let u = -6; u <= 6; u++) g.rect(x + u, y - 7 + Math.abs(u) * 0.35, 1, 3, [C.brown, C.black, C.orange][n]);
      g.rect(x - 3, y - 2, 1, 2, C.black);
      g.rect(x + 3, y - 2, 1, 2, C.black);
      g.disc(x, y + 3, o, C.wine);
      void i;
    });
    for (let n = 0; n < 5; n++) {
      const f = (t * 0.55 + n / 5) % 1;
      note(g, 20 + n * 17 + sin(f * 8 + n) * 2, 17 - f * 18, LAMPS[n % 4]);
    }
  }),
  act("hollow-swirl", "Round and round", "phaser", 0.5, (g, t, k) => {
    bent(g, (x, y) => {
      const a = Math.atan2(y - 20, (x - 58) * 0.5), r = Math.hypot((x - 58) * 0.5, y - 20), w = sin(a * 2 + r * 0.35 - t * 5);
      return [x + w * 2.4 * k, y + Math.cos(a * 2 + r * 0.35 - t * 5) * 1.6 * k, mix(g.ink, C.violet, clamp(w * 1.6 - 0.6) * k)];
    });
  }),
  act("round-your-head", "Round your head", "tremolo-and-8d-audio", 0.4, (g, t, k) => {
    const a = t * 2.7, bx = 62 + Math.cos(a) * 48, by = 21 + sin(a) * 11, z = 4 + sin(a) * 1.6, ball = () => {
      for (let n = 5; n > 0; n--) {
        const b = a - n * 0.13;
        g.disc(62 + Math.cos(b) * 48, 21 + sin(b) * 11, (z - n * 0.5) * k, mix(C.red, page(g), n / 7));
      }
      g.disc(bx, by, (z + 1) * k, NONE);
      g.disc(bx, by, z * k, C.red);
      g.rect(bx - 1, by - 2, 2, 1, C.white);
    };
    back_(g, k, 0.75);
    if (sin(a) < 0) ball();
    round(g, 2, k, 12, 4 * (1 - k), mix(g.ink, C.skin, k));
    if (k > 0.9) {
      for (let q = 0; q <= 40; q++) {
        const b = Math.PI + q / 40 * Math.PI;
        g.rect(62 + Math.cos(b) * 13.5, 19 + sin(b) * 13.5, 2, 2, C.black);
      }
      for (const s of [-1, 1]) {
        g.rect(61 + s * 14 - 2, 15, 6, 11, NONE);
        g.rect(62 + s * 14 - 2, 16, 4, 9, C.blue);
      }
      const look = Math.cos(a) * 1.8;
      g.rect(57 + look, 17, 2, 3, C.black);
      g.rect(65 + look, 17, 2, 3, C.black);
      g.rect(58, 25, 7, 1, C.wine);
      g.rect(57, 24, 1, 1, C.wine);
      g.rect(65, 24, 1, 1, C.wine);
    }
    if (sin(a) >= 0) ball();
  }),
  act("on-the-note", "Onto the right note", "auto-tune", 0.6, (g, t, k) => {
    const snap = over(t, 2.3, 2.7), pop = snap * (1 - over(t, 3.2, 4));
    for (let n = 0; n < 5; n++) g.rect(0, n * 9 + 1, W, 1, mix(page(g), g.soft, k));
    WORD.forEach((_, i) => {
      const off = ([7, -5, 9, -8, 4][i] + sin(t * 11 + i * 2) * 2.4) * k * (1 - snap);
      g.letter(i, mix(g.ink, snap > 0 ? C.green : C.red, snap > 0 ? pop : k * 0.55), { dy: off, sy: 1 - 0.2 * k });
    });
  }),
  act("one-note-three", "A third and a fifth", "vocal-harmonizer", 0.6, (g, t, k) => {
    back_(g, k, 0.85);
    if (k < 0.6) return;
    for (let n = 0; n < 5; n++) g.rect(0, 5 + n * 7, W, 1, g.soft);
    [0, 1, 2, 3].forEach((i) => {
      const x = 14 + i * 27, y = [29, 22, 29, 15][i], a = 0.9 + i * 0.75;
      [[0, g.dark ? C.white : C.black, 0], [-7, C.blue, 0.22], [-14, C.gold, 0.44]].forEach(([dy, c, d]) => {
        const p = back(clamp((t - a - d) / 0.2));
        if (t < a + d) return;
        const Y = y + dy;
        g.disc(x, Y, 4.4 * p, NONE);
        g.disc(x, Y, 3.4 * p, c);
        g.disc(x + 1, Y, 2.8 * p, c);
      });
      if (t > a + 0.1) {
        g.rect(x + 3, y - 27 + (t > a + 0.5 ? 0 : 8), 2, 27 - (t > a + 0.5 ? 0 : 8), g.dark ? C.white : C.black);
      }
    });
  }),
  act("talking-keys", "Talking keys", "vocoder", 0.5, (g, t, k) => {
    const f = frameOf(t, 5), key = Math.floor(rnd(f, 3) * 14), say = Math.floor(key / 14 * 5);
    WORD.forEach((_, i) => {
      const b = i === say && k === 1 ? 1 : 0;
      g.letter(i, b ? mix(g.ink, C.blue, 0.8) : g.ink, { sy: 1 - 0.5 * k, foot: 0, dy: b * -1 + (b ? sin(t * 60) : 0) });
    });
    const y0 = H - 19 * k;
    if (k > 0) for (let n = 0; n < 14; n++) {
      const x = n * 8.3, down = n === key && k === 1;
      g.rect(x, y0 + (down ? 2 : 0), 7.4, 20, down ? C.blue : C.white);
      g.rect(x, y0 + (down ? 2 : 0), 1, 20, 10132122);
      if (![2, 6, 9, 13].includes(n)) g.rect(x + 6, y0, 4, 11, C.black);
    }
  }),
  act("seven-sliders", "Seven sliders", "equalizer", 0.5, (g, t, k) => {
    const at = (b) => 0.5 + 0.42 * sin(t * 1.9 + b * 1.1) * during(t, 0.9, 5.1, 0.7);
    bent(g, (x, y) => {
      const b = Math.min(6, Math.floor(x / 16.6)), s = 1 - k * (1 - at(b)) * 0.72, v = H - (H - y) / s;
      return v < 0 ? null : [x, v];
    });
    for (let b = 0; b < 7; b++) {
      const x = b * 16.6 + 7, y = 33 - at(b) * 27;
      if (k < 0.5) continue;
      g.rect(x - 1, 2, 4, 36, NONE);
      g.rect(x, 3, 2, 34, g.faint);
      g.rect(x, y, 2, 37 - y, hue(b / 8));
      g.rect(x - 5, y - 2, 12, 6, NONE);
      g.rect(x - 4, y - 1, 10, 4, hue(b / 8));
      g.rect(x - 4, y + 0.6, 10, 1, C.white);
    }
  }),
  act("woofer", "The cones move", "bass-booster", 0.5, (g, t, k) => {
    const b = k === 1 ? hit(t, 1.5) : 0;
    WORD.forEach((_, i) => {
      if (i === 1 || i === 2) return;
      g.letter(i, g.ink, { dy: -Math.max(0, b - 0.35) * 9 * (i === 4 ? 1.2 : 1), sy: 1 - 0.1 * b * k, foot: 1 });
    });
    for (const i of [1, 2]) cone(g, i, k, b, C.red);
    if (b > 0.3) for (let n = 0; n < 10; n++) {
      const f = 1 - b;
      g.dot(mid(n % 2 ? 1 : 2) + (rnd(n, frameOf(t, 1.5)) - 0.5) * 60 * f, 36 - rnd(n, 7) * 26 * f, C.gold);
    }
  }),
  act("up-to-eleven", "Up to eleven", "volume-booster", 0.6, (g, t, k) => {
    const p = over(t, 1, 3.4) * k, n = Math.round(p * 11), full = p > 0.97, a = -2.3 + p * 4.6 + Math.PI * 1.5;
    WORD.forEach((_, i) => {
      if (i === 1 || i === 2) return;
      const s = 1 - 0.5 * k + 0.5 * p;
      g.letter(i, full ? mix(g.ink, C.red, 0.7 * k) : g.ink, { sx: s, sy: s, foot: 0.5, dx: full && t < 4.9 ? sin(t * 60 + i) * 1.4 : 0, dy: full && t < 4.9 ? Math.cos(t * 53 + i) : 0 });
    });
    round(g, 2, k, 11, 4 * (1 - k));
    if (k > 0.9) {
      for (let q = 0; q <= 11; q++) {
        const b = -2.3 + q / 11 * 4.6 + Math.PI * 1.5;
        g.rect(62 + Math.cos(b) * 15 - 0.5, 20 + sin(b) * 15 - 0.5, 2, 2, q <= n ? q > 9 ? C.red : C.gold : g.faint);
      }
      g.line(62, 20, 62 + Math.cos(a) * 9, 20 + sin(a) * 9, C.red, 3);
    }
    if (k < 0.9) g.letter(1, mix(g.ink, page(g), k));
    else {
      const s = String(n);
      text(g, s, 36 - s.length * 5.5, 12, full ? C.red : g.ink, 3);
    }
  }),
  act("all-as-loud", "All as loud", "normalize-loudness", 0.7, (g, t, k) => {
    const size = [0.95, 0.32, 0.7, 0.45, 1];
    WORD.forEach((_, i) => {
      const a = 1.7 + i * 0.42, p = back(clamp((t - a) / 0.3)), q = t > a ? p : 0, pop = t > a ? Math.max(0, 1 - (t - a) / 0.6) : 0;
      g.letter(i, mix(g.ink, C.green, pop * k), { sy: 1 + k * (size[i] + (0.7 - size[i]) * q - 1) });
    });
    if (k > 0.8) {
      for (let x = 0; x < W; x++) if ((x + frameOf(t, 10)) % 6 < 4) g.rect(x, 11, 1, 1, C.red);
      g.sprite(["r....", "rr...", "rrr..", "rr...", "r...."], 0, 9, { r: C.red });
    }
  }),
  act("needle-in-the-red", "Into the red", "loudness-meter", 0.5, (g, t, k) => {
    back_(g, k, 0.85);
    if (k < 0.4) return;
    const v = clamp(0.42 + 0.3 * sin(t * 2.1) + 0.34 * hit(t, 1.7)), h = 38 * k;
    g.rect(17, H - h - 1, 83, h + 1, NONE);
    g.rect(18, H - h, 81, h, 15984580);
    g.rect(18, H - h, 81, 1, C.brown);
    if (k < 1) return;
    for (let q = 0; q <= 60; q++) {
      const a2 = Math.PI * (1.16 + q / 60 * 0.68), c = q > 45 ? C.red : C.black;
      for (let r = 28; r < (q % 10 === 0 ? 33 : 30); r++) g.dot(58 + Math.cos(a2) * r * 1.12, 39 + sin(a2) * r, c);
    }
    const a = Math.PI * (1.16 + v * 0.68);
    g.line(58, 39, 58 + Math.cos(a) * 30, 39 + sin(a) * 27, C.black, 2);
    g.disc(58, 39, 4, C.black);
    g.disc(91, 9, 2.6, v > 0.78 ? C.red : 9067082);
    text(g, "LUFS", 51, 23, 9075285);
  }),
  act("swept-clean", "Swept clean", "remove-background-noise", 0.42, (g, t, k) => {
    const at = clamp((t - 1) / 3.4) * (W + 16) - 8, sw = sin(t * 11) * 3;
    g.word();
    for (let n = 0; n < 260 * k; n++) {
      const x = rnd(n) * W, y = rnd(n, 5) * H;
      if (x > at + 6) {
        g.dot(x + (rnd(n, frameOf(t, 8)) - 0.5) * 2, y, letterAt(Math.round(x), Math.round(y)) >= 0 ? g.faint : g.soft);
      }
    }
    if (t > 0.9 && at < W + 6) {
      for (let n = 0; n < 26; n++) g.dot(at + 5 + rnd(n) * 8, 39 - rnd(n, 2) * 6 * Math.min(1, at / 50), g.soft);
      g.line(at - 6 + sw, -2, at + sw * 0.3, 27, NONE, 5);
      g.line(at - 6 + sw, -2, at + sw * 0.3, 27, C.brown, 2);
      for (let y = 0; y < 11; y++) g.rect(at - 4 - y * 0.4 + sw * 0.3, 28 + y, 9 + y * 0.8, 1, y < 2 ? C.red : (y + 1) % 3 ? C.gold : C.tan);
    }
  }),
  act("bee-in-a-jar", "The hum is caught", "remove-hum", 0.7, (g, t, k) => {
    const free = t < 2.7, shut = over(t, 2.5, 2.9), gone = over(t, 4.6, 5.3), bx = free ? 58 + sin(t * 2.3) * 44 * (1 - over(t, 2.2, 2.7)) : 58 + sin(t * 9) * 3, by = free ? 7 + sin(t * 5.1) * 5 : 8 + sin(t * 13) * 2;
    low(g, k, 0.54, g.ink, () => free ? sin(t * 70) * 0.9 * k : 0);
    if (k < 0.7) return;
    const y = by - gone * 30;
    g.sprite(frameOf(t, 24) % 2 ? ["..ww.ww..", "..wwww...", ".ykykyk..", "yykykykk.", ".ykykyk.."] : [".........", ".wwww....", ".ykykyk..", "yykykykk.", ".ykykyk.."], bx - 9, y - 4, { w: g.dark ? C.sky : 8176872, y: C.gold, k: C.black }, { edge: true, scale: 2 });
    if (shut > 0) {
      const j = -26 + 26 * shut - gone * 30;
      g.frame(44, j, 29, 18, C.blue);
      g.rect(45, j + 1, 2, 12, C.sky);
      g.rect(42, j + 17, 33, 1, C.blue);
    }
    if (free) for (const s of [-1, 1]) for (let n = 1; n < 4; n++) g.rect(bx + s * (10 + n * 3), y + 1 + n % 2, 2, 1, mix(C.gold, page(g), n / 5));
  }),
  act("hush-snake", "Less of the sss", "de-esser", 0.32, (g, t, k) => {
    const calm2 = over(t, 2.6, 3.2), ss = k * (1 - calm2);
    g.word(g.ink, [4]);
    g.letter(4, (x, y2) => mix(g.ink, (x + y2) % 7 < 2 ? C.leaf : C.green, k), { dx: sin(t * 40) * 0.8 * ss, dy: 2 * calm2 * k });
    if (k < 0.6) return;
    const y = 8 + 2 * calm2;
    g.rect(109, y + 1, 5, 5, C.white);
    g.rect(calm2 > 0.5 ? 109 : 111, y + (calm2 > 0.5 ? 3 : 2), calm2 > 0.5 ? 5 : 2, calm2 > 0.5 ? 1 : 3, C.black);
    if (calm2 < 0.5) {
      const f = 3 + 3 * Math.abs(sin(t * 13));
      g.rect(105, y - f, 1, f, C.red);
      g.rect(104, y - f - 1, 1, 1, C.red);
      g.rect(106, y - f - 1, 1, 1, C.red);
      const n = Math.floor(t * 9) % 5;
      for (let q = 0; q <= n; q++) text(g, "S", 84 - q * 13, 3 + q % 2 * 5 + sin(t * 20 + q), C.green, 2, true);
    } else for (let q = 0; q < 2; q++) {
      const f = (t * 0.7 + q * 0.5) % 1;
      text(g, "Z", 100 + f * 8, 5 - f * 6, g.soft, 1);
    }
  }),
  act("gate-down", "The gate comes down", "noise-gate", 0.55, (g, t, k) => {
    const open = during(t, 2.5, 3.9, 0.45), y0 = -H * (1 - k) - 34 * open;
    g.word();
    for (let n = 0; n < 6; n++) {
      const f = (t * 0.5 + n / 6) % 1, x = f * 22 - 4, y = 6 + n * 13 % 30 + sin(t * 9 + n) * 2;
      if (open > 0.1 || k < 0.9) continue;
      g.sprite([".pp.", "pkkp", "pppp", "p.p."], x, y, { p: C.pink, k: C.black }, { edge: true });
    }
    if (open > 0.6) {
      const x = -10 + (t - 2.7) / 1 * 130;
      note(g, x, 14 + sin(t * 9) * 3, C.gold);
      g.rect(x - 8, 19, 6, 1, C.gold);
      g.rect(x - 11, 16, 7, 1, C.gold);
    }
    for (let x = 24; x < W; x += 9) {
      g.rect(x - 1, y0 - 1, 5, H, NONE);
      g.rect(x, y0, 3, H - 3, 7033144);
      g.rect(x, y0, 1, H - 3, C.tan);
      g.rect(x + 1, y0 + H - 3, 1, 3, C.grey);
    }
    for (const y of [5, 18, 31]) {
      g.rect(22, y0 + y, W, 3, 5718059);
      for (let x = 24; x < W; x += 9) g.dot(x + 1, y0 + y + 1, C.grey);
    }
  }),
  act("steamroller", "Pressed level", "audio-compressor", 0.5, (g, t, k) => {
    const at = over(t, 0.7, 3.7) * (W + 44) - 22, up = over(t, 4.3, 5.5);
    bent(g, (x, y) => {
      const tall = 1 - 0.22 * k * Math.abs(sin(Math.max(0, letterAt(x, 39)) * 2.1 + x * 0.02)), s = x < at ? 0.52 + (1 - 0.52) * up : 1 + (tall - 1) * (1 - up), v = H - (H - y) / s;
      return v < 0 ? null : [x, v];
    });
    if (at < W + 20 && k > 0.3) {
      g.rect(at - 24, 3, 30, 16, NONE);
      g.rect(at - 23, 12, 24, 8, C.gold);
      g.rect(at - 20, 3, 13, 2, C.gold);
      g.rect(at - 19, 5, 1, 7, C.black);
      g.rect(at - 9, 5, 1, 7, C.black);
      g.disc(at - 14, 8, 2, C.skin);
      g.disc(at - 17, 16, 5, NONE);
      g.disc(at - 17, 16, 4.2, C.black);
      g.disc(at - 17, 16, 1.6, C.grey);
      g.disc(at + 5, 13, 8, NONE);
      g.disc(at + 5, 13, 7, (x, y) => {
        const a = Math.atan2(y - 13, x - at - 5) + t * 5;
        return Math.abs(sin(a * 1.5)) < 0.16 ? 6252141 : C.grey;
      });
    }
  }),
  act("polished-up", "One last polish", "quick-mastering", 0.5, (g, t, k) => {
    const at = clamp((t - 0.7) / 3.4), x0 = at * (W + 20) - 10, y0 = 20 + sin(t * 13) * 14, glint = (t - 4) * 150 % 400;
    bent(g, (x, y) => {
      const done = x < x0 - 3 + sin(y) * 2, g0 = Math.abs(x + y * 0.6 - glint) < 5 && t > 4 ? 1 : 0;
      return [x, y, done ? mix(mix(g.ink, C.gold, 0.8 * k), C.white, Math.max(g0, (x * 3 + y * 5) % 41 === 0 ? 1 : 0) * k) : g.ink];
    });
    if (at > 0 && at < 1) {
      g.disc(x0, y0, 9, NONE);
      g.disc(x0, y0, 8, (x, y) => (x + y) % 6 < 3 ? C.red : 16032675);
      g.sprite(HAND, x0 - 4, y0 - 5, HANDS);
    }
    if (at === 1 && k > 0.4) for (let n = 0; n < 6; n++) {
      const p = (t * 1.1 + rnd(n)) % 1, r = Math.round(sin(p * Math.PI) * 4), x = 6 + rnd(n, 3) * 104, y = 4 + rnd(n, 8) * 32;
      g.rect(x - r, y, r * 2 + 1, 1, C.white);
      g.rect(x, y - r, 1, r * 2 + 1, C.white);
    }
  }),
  act("helium", "Helium", "pitch-changer", 0.32, (g, t, k) => {
    const up = during(t, 0.9, 3, 0.6), deep = during(t, 3.4, 5.1, 0.5);
    WORD.forEach((_, i) => {
      const w = sin(t * 3 + i) * 1.5 * up, y = -7 * up + w;
      g.letter(i, mix(g.ink, C.deep, deep * 0.8), { sx: 1 - 0.42 * up + 0.05 * deep, sy: 1 - 0.5 * up - 0.4 * deep, dy: y, foot: 0.4 + 0.3 * up + 0.3 * deep, dx: sin(t * 45 + i) * 0.7 * deep });
      if (up > 0.05) {
        const x = mid(i), Y = 5 - 26 * (1 - up) + w;
        g.rect(x, Y + 4, 1, 8, g.soft);
        g.disc(x, Y, 5.6, NONE);
        g.disc(x, Y, 4.6, LAMPS[i % 4]);
        g.rect(x - 2, Y - 3, 2, 2, C.white);
      }
    });
    void k;
  }),
  act("hare-and-tortoise", "Hare and tortoise", "change-audio-speed", 0.55, (g, t, k) => {
    low(g, k, 0.55);
    if (k < 0.7) return;
    const slow = -22 + t * 14, f = t * 0.95 % 1.9, fast = f * 150 - 30;
    g.sprite(frameOf(t, 4) % 2 ? ["...lll....", "..lglgl...", ".lglglgl..", "llllllllgg", ".g.g..g.gk", ".g....g..."] : ["...lll....", "..lglgl...", ".lglglgl..", "llllllllgg", "..g..g..gk", "..g..g...."], slow, 6, { l: C.leaf, g: C.green, k: C.black }, { edge: true, scale: 2 });
    if (fast < W + 30) {
      for (let n = 1; n < 7; n++) g.rect(fast - n * 6, 12 + n % 3 * 2 - (n > 3 ? 2 : 0), 4, 1, mix(C.tan, page(g), n / 8));
      g.sprite(frameOf(t, 14) % 2 ? [".......b.b..", ".......bwb..", "......bbbb..", "w.bbbbbbbkb.", ".bbbbbbbbbb.", "bb.....bb...", "b........bb."] : ["......b.b...", "......bwb...", "......bbbb..", "w.bbbbbbbkb.", ".bbbbbbbbbb.", "..bb..bb....", "...bbbb....."], fast, 3, { b: C.brown, w: 16178368, k: C.black }, { edge: true, scale: 2 });
    }
  }),
  act("sdrawkcab", "Sdrawkcab", "reverse-audio", 0.5, (g, t, k) => {
    const sx = t > 4 ? -Math.cos(over(t, 4, 5.2) * Math.PI) : Math.cos(over(t, 0.8, 2) * Math.PI), q = Math.abs(sx) < 0.03 ? 0.03 : sx, on2 = during(t, 1.6, 4.4, 0.2);
    bent(g, (x, y) => [(x - 57.5) / q + 57.5, y, mix(g.ink, C.violet, on2 * 0.5 * +(y % 4 < 1))]);
    if (on2 > 0.5) for (let n = 0; n < 3; n++) {
      const x = 116 - (t * 60 + n * 46) % 140;
      for (let u = 0; u < 7; u++) for (const s of [0, 8]) {
        g.rect(x + u + s, 20 - u - 1, 1, u * 2 + 3, NONE);
        g.rect(x + u + s, 20 - u, 1, u * 2 + 1, C.red);
      }
    }
    void k;
  }),
  act("under-the-sea", "Under the sea", "muffled-and-underwater-audio", 0.5, (g, t, k) => {
    const level = H - k * 38;
    bent(g, (x, y) => {
      const s = level + sin(x * 0.12 + t * 3) * 2;
      return y < s ? [x, y] : [x + sin(y * 0.35 + t * 4) * 2 * k, y, mix(g.ink, C.deep, 0.55)];
    });
    for (let x = 0; x < W; x++) {
      const s = Math.round(level + sin(x * 0.12 + t * 3) * 2);
      if (s < H) g.rect(x, s, 1, 2, C.sky);
    }
    for (let n = 0; n < 9; n++) {
      const p = (t * 0.35 + rnd(n)) % 1, y = H - p * 44;
      if (y > level + 4) g.disc(rnd(n, 2) * W + sin(p * 12) * 2, y, 1.4 + rnd(n, 5) * 1.6, C.sky, 0.9);
    }
    if (k > 0.7) for (const [y, v, c] of [[17, 23, C.orange], [30, -17, C.gold]]) {
      const x = v > 0 ? t * v % 150 - 16 : 130 + t * v % 150;
      g.sprite(frameOf(t, 6) % 2 ? ["o...oo..", "oo.ooooo", ".oooooko", "oo.ooooo", "o...oo.."] : ["....oo..", "oo.ooooo", "oooooow.".replace("w", "k"), "oo.ooooo", "....oo.."], x, y + sin(t * 3) * 2, { o: c, k: C.black }, { edge: true, flip: v < 0 });
    }
  }),
  act("stomp-box", "Foot on the pedal", "distortion", 0.5, (g, t, k) => {
    const on2 = during(t, 2.1, 4.8, 0.12), stomp = during(t, 1.7, 2.5, 0.35);
    low(g, k, 0.5, g.ink, (i) => on2 > 0.5 ? (rnd(i, frameOf(t, 20)) - 0.5) * 3 : 0);
    if (k < 0.8) return;
    let was = 9;
    for (let x = 0; x < 86; x++) {
      const v = sin(x * 0.22 - t * 9) * 5, y2 = 9 - (on2 > 0.5 ? clamp(v * 4, -7, 7) + (rnd(x, frameOf(t, 18)) - 0.5) * 2 : v), a = Math.min(was, y2), b = Math.max(was, y2);
      g.rect(x, a, 1, b - a + 2, on2 > 0.5 ? C.orange : C.blue);
      was = y2;
    }
    g.rect(89, 9 + on2, 25, 11 - on2, NONE);
    g.rect(90, 10 + on2, 23, 9 - on2, C.red);
    g.rect(92, 12 + on2, 8, 4, C.wine);
    g.disc(108, 13 + on2, 1.6, on2 > 0.5 ? C.gold : C.wine);
    g.disc(103, 13 + on2, 1.2, C.white);
    const y = -22 + 21 * stomp;
    if (stomp > 0) {
      g.rect(95, y - 10, 8, 14, NONE);
      g.rect(96, y - 10, 6, 13, C.deep);
      g.rect(95, y + 3, 15, 6, NONE);
      g.rect(96, y + 3, 13, 4, C.black);
      g.rect(96, y + 7, 13, 1, C.white);
    }
  }),
  act("level-one", "Level one", "8-bit-audio", 0.5, (g, t, k, seed) => {
    const f = frameOf(t, 2.6), step = Math.abs(f % 8 - 4) * 3;
    low(g, k, 0.46, g.ink, (i) => (f + i) % 2 * -1.5 * k);
    if (k < 0.9) return;
    for (let n = 0; n < 7; n++) for (let v = 0; v < 6; v++) for (let u = 0; u < 4; u++) {
      const s = seed % 991 + n % 3 * 17, legs = v === 5 ? (u + f) % 2 === 0 : rnd(u + s, v) > (v === 0 ? 0.72 : 0.36), eye = v === 2 && u === 2;
      if ((legs || eye) && n * 0.22 < t - 0.9) for (const m of [u, 7 - u]) g.rect(4 + n * 14 + step + m, 3 + v * 2 + n % 2 * 2, 1, 2, eye ? C.white : [C.green, C.pink, C.blue][n % 3]);
    }
    const sx = 58 + sin(t * 1.7) * 40, q = t * 2 % 1;
    if (t > 1.5) g.rect(sx, 20 - q * 22, 1, 4, C.gold);
  }),
  act("needle-down", "Rain on the window, a record on", "lo-fi-and-vinyl", 0.5, (g, t, k) => {
    WORD.forEach((_, i) => {
      if (i !== 1) g.letter(i, g.ink, { dy: sin(t * 2.4 + i * 0.5) * 1.2 * k });
    });
    record(g, 1, k, t * 2.6, C.orange);
    if (k > 0.8) {
      const down = over(t, 0.9, 1.5) * (1 - over(t, 4.9, 5.4)), a = 2.5 - 0.55 * down;
      g.line(56, 4, 56 + Math.cos(a) * 21, 4 + sin(a) * 18, NONE, 4);
      g.line(56, 4, 56 + Math.cos(a) * 21, 4 + sin(a) * 18, C.grey, 2);
      g.disc(56, 4, 2.6, C.grey);
      g.rect(56 + Math.cos(a) * 21 - 2, 4 + sin(a) * 18 - 1, 4, 4, C.red);
    }
    for (let n = 0; n < 22 * k; n++) {
      const f = (t * (0.5 + rnd(n)) + rnd(n, 2)) % 1, x = rnd(n, 4) * W;
      if (Math.abs(x - 37) > 17) g.rect(x, f * 44 - 3, 1, 3, C.blue);
    }
  }),
  act("hand-on-the-record", "Hand on the record", "tape-stop-and-stutter", 0.42, (g, t, k) => {
    const stop = during(t, 2, 4.4, 0.7), turn2 = t < 2 ? t * 6 : 12 + (t < 4.4 ? sin((t - 2) * 7) * 1.1 * during(t, 2.4, 3.9, 0.3) + Math.min(0.7, t - 2) * 2 : (t - 4.4) * 6 + 1.4);
    WORD.forEach((_, i) => {
      if (i === 2) return;
      g.letter(i, g.ink, { sy: 1 - 0.34 * stop * (0.6 + 0.4 * sin(i * 2 + 1)), dx: sin(turn2 * 3) * 1.4 * during(t, 2.4, 3.9, 0.3) });
    });
    record(g, 2, k, turn2, C.blue);
    if (stop > 0.05) g.sprite(HAND, 66 + sin(turn2 * 3) * 2, 32 - 14 * stop, HANDS, { edge: true, flip: false, scale: stop > 0.1 ? 2 : 1 });
  }),
  act("plugged-in", "Plugged in", "guitar-amp", 0.6, (g, t, k) => {
    const inn = over(t, 0.7, 1.6) * (1 - over(t, 4.8, 5.4)), live = t > 1.65 && t < 4.8, b = live ? hit(t - 1.65, 1.6) : 0;
    WORD.forEach((_, i) => g.letter(i, mix(g.ink, C.orange, b * 0.8), { dx: sin(t * 70 + i * 2) * 1.6 * b, dy: Math.cos(t * 61 + i) * 1.4 * b }));
    if (inn > 0) {
      const y = 46 - 24 * inn;
      for (let q = 0; q <= 50; q++) {
        const u = q / 50, x = 37 + u * 84, Y = y + 12 + sin(u * 7 + t * 2) * 4 * u * (1 - u) * 4 - u * 2;
        g.rect(x - 1, Y - 1, 4, 5, NONE);
      }
      for (let q = 0; q <= 50; q++) {
        const u = q / 50;
        g.rect(37 + u * 84, y + 12 + sin(u * 7 + t * 2) * 4 * u * (1 - u) * 4 - u * 2, 2, 2, C.red);
      }
      g.rect(34, y - 4, 6, 18, NONE);
      g.rect(36, y - 6, 2, 7, C.gold);
      g.rect(35, y + 1, 4, 10, C.black);
      g.rect(35, y + 3, 4, 1, C.grey);
    }
    if (live) {
      const f = frameOf(t, 14);
      for (let n = 0; n < 4; n++) {
        let x = 37, y = 16;
        const a = rnd(n, f) * TAU;
        for (let q = 0; q < 4; q++) {
          const u = x + Math.cos(a + (rnd(q, f + n) - 0.5) * 2) * 8 * b, v = y + sin(a + (rnd(q, f + n) - 0.5) * 2) * 6 * b;
          g.line(x, y, u, v, n % 2 ? C.white : C.gold);
          x = u;
          y = v;
        }
      }
    }
  }),
  act("wide-open", "Wide open", "stereo-widener", 0.5, (g, t, k) => {
    const p = k * (0.62 + 0.38 * sin(t * 2.4));
    WORD.forEach((l, i) => {
      const s = 1 - 0.26 * p, d = (mid(i) - 58) * 0.13 * p + (i < 2 ? -3.5 : i > 2 ? 3.5 : 0) * p;
      g.letter(i, g.ink, { sx: s, dx: clamp(d, -l.x, W - l.x - l.w + l.w * (1 - s) / 2) });
    });
    if (k > 0.7) for (const s of [-1, 1]) {
      const x = 58 + s * (19 + p * 14);
      for (const e of [1, 0]) for (let u = 0; u < 7; u++) g.rect(x + s * (6 - u) - e, 20 - u - e, 1 + e * 2, u * 2 + 1 + e * 2, e ? NONE : s < 0 ? C.blue : C.red);
      g.rect(s < 0 ? x : 60, 19, Math.abs(x - 58) - 2, 3, s < 0 ? C.blue : C.red);
    }
  }),
  act("two-into-one", "Two into one", "mono-stereo-converter", 0.5, (g, t, k) => {
    back_(g, k, 0.85);
    if (k < 0.4) return;
    const q = (k - 0.4) / 0.6, y1 = (x) => 9 + 11 * ease(clamp((x - 34) / 26)), y2 = (x) => 31 - 11 * ease(clamp((x - 34) / 26)), wob = (x, n) => sin(x * 0.35 - t * 12 + n) * 4 * clamp((34 - x) / 16 + 0.1);
    for (const pass of [1, 0]) for (let x = 0; x < W * q; x++) {
      if (x < 60) {
        g.rect(x, y1(x) + wob(x, 0) - pass, 1, 3 + pass * 2, pass ? NONE : C.blue);
        g.rect(x, y2(x) + wob(x * 1.4, 2) - pass, 1, 3 + pass * 2, pass ? NONE : C.red);
      } else g.rect(x, 18 + sin(x * 0.3 - t * 12) * 5 * clamp((x - 62) / 12) - pass, 1, 5 + pass * 2, pass ? NONE : mix(C.violet, C.pink, (sin(x * 0.3 - t * 12) + 1) / 2));
    }
    g.disc(60, 20, 6.4, NONE);
    g.disc(60, 20, 5.4, g.ink);
    text(g, t % 2 < 1 ? "2" : "1", 59, 18, page(g));
  }),
  act("in-wav-out-mp3", "In one end, out the other", "audio-converter", 0.55, (g, t, k) => {
    back_(g, k, 0.85);
    if (k < 0.9) return;
    const n = Math.floor((t - 0.9) / 1.45), f = (t - 0.9) / 1.45 % 1, from3 = ["WAV", "M4A", "FLAC", "OGG"][n % 4], to = ["MP3", "OPUS", "WAV", "MP3"][n % 4];
    g.rect(0, 32, W, 3, C.grey);
    for (let x = -(t * 20 % 8); x < W; x += 8) g.rect(x, 33, 4, 1, C.black);
    if (f < 0.5) tag(g, from3, -12 + f * 2 * 66, 21, g.dark ? 14277081 : 5921370, 1);
    else tag(g, to, 62 + (f - 0.5) * 2 * 66, 21, [C.red, C.violet, C.blue, C.red][n % 4], 1);
    const sh = f > 0.3 && f < 0.6 ? sin(t * 60) : 0;
    g.rect(42 + sh, 6, 34, 27, NONE);
    g.rect(43 + sh, 7, 32, 25, C.deep);
    g.rect(43 + sh, 7, 32, 3, C.blue);
    g.rect(47 + sh, 13, 24, 7, C.black);
    for (let x = 0; x < 22; x++) {
      const h = 1 + Math.abs(sin(x * 0.7 + t * 8)) * 2.4;
      g.rect(48 + x + sh, 16.5 - h, 1, h * 2, C.green);
    }
    g.disc(50 + sh, 26, 2, f > 0.3 && f < 0.6 ? C.red : C.wine);
    for (let q = 0; q < 3; q++) g.rect(57 + q * 5 + sh, 25, 3, 2, C.gold);
    if (sh) for (let q = 0; q < 3; q++) g.disc(52 + q * 6, 4 - (t * 9 + q * 2) % 5, 1.4, g.soft);
  }),
  act("peel-the-film-off", "Only the sound", "extract-audio-from-video", 0.5, (g, t, k) => {
    const on2 = over(t, 0.4, 1.1), off = into(clamp((t - 2.1) / 0.8)), snd = over(t, 1.2, 1.6) * (1 - over(t, 4.7, 5.6));
    bent(g, (x, y) => {
      const h = clamp(0.15 + 0.85 * Math.abs(sin(Math.floor(x / 3) * 1.7) * sin(Math.floor(x / 3) * 0.31 + t * 5))), s = 1 - snd * (1 - h);
      return snd > 0.3 && x % 3 === 2 ? null : [x, 20 + (y - 20) / Math.max(0.05, s), mix(g.ink, C.green, snd)];
    });
    const y0 = -44 + 44 * on2 - 48 * off;
    if (y0 > -42 && t < 3.2) g.rect(0, y0, W, H, (x, y) => {
      const v = y - y0, u = (x + t * 26) % 29;
      return v < 5 || v > 34 ? (v > 1 && v < 4 || v > 35 && v < 38) && (x + Math.floor(t * 26)) % 6 < 3 ? C.white : C.black : u < 2 ? C.black : photo(u / 29, (v - 5) / 30, t);
    });
    void k;
  }),
  act("test-tubes", "In the sound lab", "sound-design-lab", 0.55, (g, t, k, seed) => {
    g.word();
    const h = rnd(seed), boom = t > 3.3 && t < 4.6;
    for (const i of [1, 2]) {
      const x0 = i === 1 ? 33 : 58, lv = 22 * k * (i === 1 ? 1 - over(t, 2.2, 3.1) * 0.7 : 0.45 + over(t, 2.4, 3.2) * 0.55), c = hue(h + (i === 1 ? 0 : over(t, 2.4, 3.4) * 0.3 + 0.4), 0.9, 0.55);
      g.rect(x0, 32 - lv, 8, lv, (x, y) => y < 33 - lv + sin(x * 1.1 + t * 7) ? NONE : rnd(x, y + Math.floor(t * 12)) > 0.9 ? C.white : c);
      for (let n = 0; n < 4; n++) {
        const f = (t * 1.2 + n / 4) % 1;
        if (lv > 6) g.disc(x0 + 1 + rnd(n) * 6, 32 - lv - f * 9, 1, c);
      }
    }
    if (t > 2.2 && t < 3.1) {
      const p = (t - 2.2) / 0.9;
      for (let q = 0; q < 24; q++) {
        const u = q / 24;
        if (Math.abs(u - p) < 0.5) g.rect(39 + u * 22, 6 - sin(u * Math.PI) * 5, 2, 2, hue(h, 0.9, 0.55));
      }
    }
    if (boom) {
      const p = out((t - 3.3) / 1.3);
      for (let n = 0; n < 9; n++) {
        const a = n / 9 * TAU + 0.3, x = 62 + Math.cos(a) * p * 52, y = 16 + sin(a) * p * 18;
        if (n % 2) note(g, x - 2, y - 2, hue(h + n * 0.1, 0.9, 0.58));
        else g.sprite(["..w..", ".www.", "wwwww", ".www.", "..w.."], x - 2, y - 2, { w: hue(h + n * 0.1, 0.9, 0.58) }, { edge: true });
      }
    }
  }),
  act("on-air", "On air", "voice-recorder", 0.55, (g, t, k) => {
    bent(g, (x, y) => {
      const X = x + t * 22, loud2 = clamp(0.12 + Math.abs(sin(X * 0.19) * sin(X * 0.061)) * 1.1), s = 1 - k * (1 - loud2) * 0.88, top = H - H * s;
      return y < top * 0.5 || y >= H - top * 0.5 || k > 0.5 && x % 4 === 3 ? null : [x, 20 + (y - 20) / s, x > 58 ? g.ink : mix(g.ink, C.red, k)];
    });
    if (k > 0.3) {
      const y = -34 * (1 - k);
      g.rect(50, y - 1, 17, 38, NONE);
      g.rect(57, y + 26, 3, 9, C.grey);
      g.rect(52, y + 35, 13, 2, C.grey);
      g.disc(58, y + 9, 7.5, NONE);
      g.disc(58, y + 9, 6.8, C.grey);
      g.rect(51.6, y + 9, 13, 10, C.grey);
      g.disc(58, y + 19, 6.6, C.grey);
      for (let v = 3; v < 17; v += 2) for (let u = 53; u < 64; u += 2) g.dot(u + (v % 4 ? 0 : 1), y + v, C.black);
      g.rect(52, y + 18, 13, 2, C.black);
      if (t % 1 < 0.6) {
        g.disc(8, 5, 4.4, NONE);
        g.disc(8, 5, 3.2, C.red);
        text(g, "REC", 14, 3, C.red, 1, true);
      }
    }
  }),
  act("all-the-pitches", "All the pitches", "spectrogram-viewer", 0.5, (g, t, k) => {
    bent(g, (x, y) => {
      const X = x + t * 14, v = clamp(Math.exp(-(((y - 20 - sin(X * 0.1) * 9) / 2.4) ** 2)) + 0.6 * Math.exp(-(((y - 9 - sin(X * 0.1) * 5) / 2) ** 2)) + 0.5 * Math.exp(-(((y - 33 - sin(X * 0.1) * 4) / 2) ** 2)) + rnd(Math.floor(X) >> 1, y >> 1) * 0.22);
      return [x, y, mix(g.ink, mix(mix(1707836, C.red, clamp(v * 1.7)), C.gold, clamp(v * 2 - 1)), k)];
    });
    if (k > 0.6) {
      const x = 58 + sin(t * 1.3) * 45, y = 20 + sin((x + t * 14) * 0.1) * 9;
      for (let u = 0; u < W; u += 3) g.dot(u, y, C.white);
      for (let v = 0; v < H; v += 3) g.dot(x, v, C.white);
      g.disc(x, y, 2.4, C.white, 1.2);
      tag(g, `${Math.round(800 - y * 14)}`, clamp(x + 14, 10, 104), clamp(y - 12, 0, 30), C.black, 1);
    }
  }),
  act("just-that-one", "Just that one", "remove-one-sound", 0.5, (g, t, k) => {
    const lift = over(t, 2.2, 3) * (1 - over(t, 4.6, 5.3)), grab = over(t, 1.4, 1.9), y = -30 + 28 * grab * (1 - over(t, 5.3, 5.7)) - lift * 26;
    WORD.forEach((_, i) => {
      if (i === 2) return;
      const b = hit(t + i * 0.125, 2) * k;
      g.letter(i, g.ink, { dy: -b * 3, sy: 1 - 0.06 * b });
    });
    g.letter(2, mix(g.ink, C.red, k * during(t, 1.4, 5.4, 0.3)), { dy: -lift * 34 - (t < 1.6 ? hit(t + 0.25, 2) * 3 * k : 0), sx: 1 - 0.2 * lift, sy: 1 - 0.2 * lift, foot: 0.5 });
    if (t > 1.2 && t < 5.7) {
      g.rect(61, y - 14, 3, 18, NONE);
      g.rect(62, y - 14, 1, 18, C.grey);
      for (const s of [-1, 1]) {
        g.line(62, y + 2, 62 + s * 11, y + 6, NONE, 4);
        g.line(62 + s * 11, y + 6, 62 + s * 9, y + 14, NONE, 4);
        g.line(62, y + 2, 62 + s * 11, y + 6, C.grey, 2);
        g.line(62 + s * 11, y + 6, 62 + s * 9, y + 14, C.grey, 2);
      }
    }
    for (let n = 0; n < 4; n++) {
      const f = (t * 0.8 + n / 4) % 1;
      if (k === 1 && !(n === 2 && lift > 0.3)) note(g, [10, 34, 60, 104][n], 6 - f * 9, [C.blue, C.gold, C.red, C.green][n]);
    }
  })
];

// ../../../../../home/claude/tools/src/app/pixels/small-docs.ts
var pdf = actsAbout("pdf");
var words2 = actsAbout("text");
var sheet4 = actsAbout("number");
var draws = actsAbout("vector", "image");
var SMALL_DOCS = [
  words2("bookworm", "The bookworm", "word-viewer", 0.5, (g, t, k) => {
    low(g, k, 0.5);
    if (k < 0.9) return;
    const f = t * 0.75 % 1, turn2 = clamp((f - 0.7) / 0.3), y = 1;
    g.rect(33, y, 50, 19, NONE);
    g.rect(34, y + 1, 48, 17, C.blue);
    g.rect(35, y + 1, 22, 15, C.white);
    g.rect(59, y + 1, 22, 15, C.white);
    for (let r = 0; r < 6; r++) {
      g.rect(37, y + 3 + r * 2, r % 3 === 2 ? 12 : 18, 1, 11121855);
      g.rect(61, y + 3 + r * 2, r % 3 === 1 ? 10 : 18, 1, 11121855);
    }
    if (turn2 > 0) {
      const w = Math.cos(turn2 * Math.PI) * 22;
      g.rect(w > 0 ? 58 : 58 + w, y - sin(turn2 * Math.PI) * 1, Math.abs(w), 16, 14936558);
    }
    g.rect(57, y + 1, 2, 16, 2781104);
    const wx = 30 + sin(t * 1.5) * 3;
    for (let n = 5; n >= 0; n--) g.disc(20 + (wx - 24) + n * 4 - 4, y + 13 - (n === 5 ? 8 : n === 4 ? 4 : 0) + sin(t * 5 - n) * 0.8, 3.6, NONE);
    for (let n = 0; n < 6; n++) g.disc(20 + (wx - 24) + n * 4 - 4, y + 13 - (n === 5 ? 8 : n === 4 ? 4 : 0) + sin(t * 5 - n) * 0.8, 2.8, n % 2 ? C.leaf : C.green);
    const hx = wx + 12, hy = y + 5 + sin(t * 5 - 5) * 0.8;
    for (const s of [-1, 2]) {
      g.rect(hx + s - 1, hy - 2, 3, 3, 2236962);
      g.dot(hx + s, hy - 1, C.white);
    }
  }),
  pdf("laminator", "Laminated", "word-to-pdf", 0.62, (g, t, k) => {
    back_(g, k, 0.82);
    if (k < 0.5) return;
    const p = clamp((t - 0.8) / 3.6), x = -34 + p * 116;
    for (let v = 0; v < 30; v++) for (let u = 0; u < 30; u++) {
      const X = Math.floor(x + u), Y = 5 + v;
      if (X > 49 && X < 67) continue;
      const L2 = X < 58, ed = u === 0 || v === 0 || u === 29 || v === 29;
      g.dot(X, Y, ed ? NONE : L2 ? u < 28 && u > 1 && v > 1 && v < 28 && v % 4 === 1 && u < 24 - v % 3 * 4 ? C.blue : C.white : v > 9 && v < 20 ? C.red : (u + v + Math.floor(t * 30)) % 34 < 3 ? C.white : 16771558);
    }
    if (x > 68) small(g, x + 4, 16, 22, 7, C.white);
    g.rect(48, 0, 20, H, NONE);
    g.rect(49, 1, 18, 38, 4870746);
    g.rect(49, 1, 18, 3, 8226705);
    for (const y of [9, 27]) {
      g.disc(58, y, 5, 2106923);
      for (let q = 0; q < 3; q++) {
        const a = (y < 20 ? 1 : -1) * t * 5 + q * 2.1;
        g.disc(58 + Math.cos(a) * 3, y + sin(a) * 3, 1, C.grey);
      }
    }
    g.rect(53, 35, 3, 2, p > 0 && p < 1 ? C.green : C.red);
  }),
  words2("shaken-plain", "Shaken plain", "word-to-text-html-and-markdown", 0.3, (g, t, k) => {
    const sh = t > 2.2 && t < 3.5 ? sin(t * 45) * 2.5 : 0, off = into(clamp((t - 2.7) / 0.9)), on2 = (n) => back(clamp((t - 0.5 - n * 0.22) / 0.3));
    bent(g, (x, y) => [x - sh, y, t > 3.5 ? g.ink : mix(g.ink, [C.violet, C.sky, C.pink, C.gold, C.leaf][Math.max(0, letterAt(Math.round(x - sh), y))], Math.min(k, 1 - over(t, 3, 3.5)))]);
    const bits = [[["..kkkk..", "..kkkk..", "..rrrr..", "kkkkkkkk"], 4, 0, { k: 2763317, r: C.red }], [["kkk.kkk", "kwkkkwk", "kkk.kkk"], 30, 12, { k: 2763317, w: C.white }], [["r...r", "rrkrr", "rrkrr", "r...r"], 57, 33, { r: C.red, k: C.wine }], [["..y..", ".yyy.", "yyyyy", ".yyy.", ".y.y."], 76, 3, { y: C.gold }], [[".p.p.", "ppypp", ".ypy.", "ppypp", ".p.p."], 104, 26, { p: C.pink, y: C.gold }]];
    bits.forEach(([s, x, y, c], n) => {
      const p = on2(n);
      if (p > 0.1 && off < 1) g.sprite(s, x + sh + (rnd(n) - 0.5) * 24 * off, y - (1 - p) * 34 + off * off * 52 - sin(off * Math.PI) * 5, c, { edge: true, scale: 2 });
    });
  }),
  words2("instant-camera", "A picture of every page", "word-to-pictures", 0.7, (g, t, k) => {
    back_(g, k, 0.82);
    if (k < 0.5) return;
    const n = Math.floor((t - 0.8) / 1.35), f = t - 0.8 - n * 1.35, y0 = (1 - back(clamp((t - 0.4) / 0.4))) * -34;
    for (let q = 0; q <= Math.min(2, n); q++) {
      const p = q < n ? 1 : clamp((f - 0.2) / 0.6), y = 20 + p * 19 - 19, dx = q < n ? [-36, 36, 0][q] * back(clamp((t - 0.8 - (q + 1) * 1.35) / 0.4)) : 0;
      if (t < 0.8 || p <= 0) continue;
      const x = 48 + dx, yy = 13 + p * 8 + 0 * y - (q < n ? 6 : 0);
      g.rect(x - 1, yy - 1, 22, 21, NONE);
      g.rect(x, yy, 20, 19, C.white);
      const dev = q < n ? 1 : clamp((f - 0.6) / 0.5);
      g.rect(x + 2, yy + 2, 16, 12, mix(3817285, [14019839, 16770005, 14481372][q], dev));
      for (let r = 0; r < 4; r++) if (dev > 0.5) g.rect(x + 4, yy + 4 + r * 2.5, r === 3 ? 6 : 12, 1, [C.blue, C.orange, C.green][q]);
    }
    g.rect(40, y0, 37, 22, NONE);
    g.rect(41, y0 + 1, 35, 19, C.white);
    g.rect(41, y0 + 12, 35, 8, 14080477);
    for (let q = 0; q < 4; q++) g.rect(47, y0 + 13 + q, 23, 1, [C.red, C.gold, C.green, C.blue][q]);
    g.disc(58, y0 + 8, 6, 2106923);
    g.disc(58, y0 + 8, 3.6, 3493995);
    g.rect(56, y0 + 6, 2, 2, C.white);
    g.rect(67, y0 + 3, 7, 4, f > 0 && f < 0.15 && t < 4.9 ? C.white : 10134443);
    g.rect(43, y0 + 3, 4, 4, C.red);
    g.rect(45, y0 + 19, 26, 2, 2106923);
    if (f > 0 && f < 0.1 && t < 4.6) g.disc(70, y0 + 4, 9, 16774857);
  }),
  words2("hash-makes-it-big", "A hash makes it big", "markdown-viewer-and-converter", 0.3, (g, t, k) => {
    const p = back(clamp((t - 2.9) / 0.4)), type = Math.floor(clamp((t - 0.7) / 1.3) * 7), key = t > 2.4 && t < 2.8;
    const gone = t < 2.9 ? k : 0;
    if (gone > 0 && gone < 1) {
      g.word((x, y) => dither(x, y, gone) ? NONE : g.ink);
      return;
    }
    if (gone === 1) {
      const s = "TOOLS".slice(0, Math.max(0, type - 2));
      for (const [a, b, w, h] of [[24, 10, 2, 14], [30, 10, 2, 14], [21, 13, 14, 2], [21, 19, 14, 2]]) if (type > 0) g.rect(a, b - +key * 2, w, h, C.violet);
      text(g, s, 42, 13, g.ink, 2);
      const cx = 42 + (s ? textWidth(s, 2) + 2 : 0);
      if (frameOf(t, 4) % 2) g.rect(cx, 11, 2, 13, C.violet);
      return;
    }
    if (t >= 2.9 && p < 1.3 && t < 3.35) {
      const z = 0.5 + 0.5 * p;
      small(g, 58 - 58 * z, 20 - 20 * z, W * z, H * z, C.violet);
      return;
    }
    g.word(() => mix(g.ink, C.violet, t > 3.3 ? 1 - over(t, 3.9, 5.4) : 0));
  }),
  pdf("out-of-the-web", "Out of the web", "html-to-pdf-and-word", 0.72, (g, t, k) => {
    back_(g, k, 0.82);
    if (k < 0.5) return;
    const web = clamp((t - 0.4) / 1), c = g.dark ? 13620956 : 5858156;
    for (let n = 0; n < 9; n++) {
      const a = n / 8 * Math.PI, r = 62 * web;
      g.line(58, 0, 58 + Math.cos(a) * r, sin(a) * r * 0.62, c);
    }
    for (const r of [14, 26, 38, 52]) if (web > r / 60) for (let n = 0; n < 8; n++) {
      const a = n / 8 * Math.PI, b = (n + 1) / 8 * Math.PI, m = (a + b) / 2, q = r * 0.84;
      g.line(58 + Math.cos(a) * r, sin(a) * r * 0.62, 58 + Math.cos(m) * q, sin(m) * q * 0.62, c);
      g.line(58 + Math.cos(m) * q, sin(m) * q * 0.62, 58 + Math.cos(b) * r, sin(b) * r * 0.62, c);
    }
    const d = over(t, 1.5, 2.9) * 15 - over(t, 4.4, 5) * 26, y = 4 + d;
    g.rect(57, 0, 3, Math.max(0, y), NONE);
    g.rect(58, 0, 1, Math.max(0, y), C.white);
    if (t > 1.2 && t < 5) {
      const ly = y + 9;
      g.rect(48, ly, 21, 20, NONE);
      g.rect(49, ly + 1, 19, 18, C.white);
      g.rect(49, ly + 5, 19, 8, C.red);
      text(g, "PDF", 53, ly + 6, C.white);
    }
    for (const s of [-1, 1]) for (let q = 0; q < 4; q++) {
      const w = sin(t * 9 + q * 2) * 1;
      g.line(58 + s * 4, y + 3 + q, 58 + s * 9, y - 1 + q * 3 + w, NONE, 3);
    }
    for (const s of [-1, 1]) for (let q = 0; q < 4; q++) {
      const w = sin(t * 9 + q * 2) * 1;
      g.line(58 + s * 4, y + 3 + q, 58 + s * 9, y - 1 + q * 3 + w, 1381658);
      g.line(58 + s * 9, y - 1 + q * 3 + w, 58 + s * 11, y + 3 + q * 3 + w, 1381658);
    }
    g.disc(58, y + 4, 6, NONE);
    g.disc(58, y + 4, 5, 2825018);
    for (const s of [-2, 2]) {
      g.rect(57 + s, y + 3, 2, 2, C.white);
    }
  }),
  pdf("off-the-roll", "Off the roll", "text-to-pdf-and-word", 0.7, (g, t, k) => {
    back_(g, k, 0.82);
    if (k < 0.5) return;
    const n = Math.floor(clamp((t - 0.8) / 3.2) * 11), jit = t > 0.8 && t < 4 ? frameOf(t, 16) % 2 : 0, cut = into(clamp((t - 4.3) / 0.5));
    const h = n * 3 + 2;
    for (let r = 0; r < h; r++) {
      const y2 = 28 - h + r - cut * 44;
      const saw = r === 0;
      for (let u = 0; u < 34; u++) if (!saw || u % 4 < 2) g.dot(41 + u, y2, C.white);
      g.dot(40, y2, NONE);
      g.dot(75, y2, NONE);
      const l = n - Math.floor(r / 3);
      if (r % 3 === 1 && l > 0) {
        const w = [26, 20, 28, 12, 24, 22][l % 6];
        g.rect(45, y2, w, 1, l === n - 1 ? C.red : 3817543);
      }
    }
    const y = 27 + jit;
    g.rect(34, y, 48, 13, NONE);
    g.rect(35, y + 1, 46, 12, 3818059);
    g.rect(35, y + 1, 46, 2, 6845310);
    g.rect(39, y + 1, 38, 2, 1316892);
    g.rect(70, y + 6, 7, 3, C.green);
    g.rect(39, y + 6, 4, 3, C.red);
    g.rect(45, y + 6, 4, 3, C.gold);
    const hx = 41 + t * 40 % 32;
    if (t > 0.8 && t < 4) {
      g.rect(hx, y - 2, 5, 4, NONE);
      g.rect(hx + 1, y - 2, 3, 3, C.orange);
    }
  }),
  words2("wax-seal", "An old letter, opened", "rtf-viewer-and-converter", 0.72, (g, t, k) => {
    back_(g, k, 0.82);
    const p = back(clamp((t - 0.4) / 0.45)) * (1 - over(t, 5.1, 5.6)), op = over(t, 1.5, 2.1), up = over(t, 2.2, 3.2) * 13, y0 = 7 + (1 - p) * 36;
    if (p < 0.03) return;
    const x0 = 30, w = 56, h = 30;
    g.rect(x0 - 1, y0 - 1, w + 2, h + 2, NONE);
    g.rect(x0, y0, w, h, 12160338);
    if (op > 0.5) {
      for (let v = 0; v < 14 * (op * 2 - 1); v++) {
        const q = v * 1.9;
        g.rect(x0 + q - 1, y0 - v - 1, w - q * 2 + 2, 2, NONE);
        g.rect(x0 + q, y0 - v - 1, w - q * 2, 1, 13212252);
      }
    }
    if (up > 0) {
      const ly = y0 + 5 - up;
      g.rect(x0 + 5, ly, w - 10, 26, NONE);
      g.rect(x0 + 6, ly, w - 12, 26, 16774102);
      g.rect(x0 + 9, ly + 2, 12, 2, C.blue);
      for (let r = 0; r < 6; r++) g.rect(x0 + 9, ly + 6 + r * 2.4, r === 5 ? 16 : 36, 1, 10191968);
    }
    for (let v = 0; v < h; v++) {
      const q = Math.min(w / 2, v * 1.9);
      if (y0 + v > y0 + 8) {
        g.rect(x0, y0 + v, Math.min(w / 2, Math.abs(v - 8) * 1.4 + 4), 1, 14265194);
        g.rect(x0 + w - Math.min(w / 2, Math.abs(v - 8) * 1.4 + 4), y0 + v, Math.min(w / 2, Math.abs(v - 8) * 1.4 + 4), 1, 14265194);
      }
      if (v > 16) g.rect(x0 + (h - v) * 1.9, y0 + v, w - (h - v) * 3.8, 1, 15252860);
      void q;
    }
    if (op < 0.5) for (let v = 0; v < 15 * (1 - op * 2); v++) {
      const q = v * 1.8;
      g.rect(x0 + q, y0 + v, w - q * 2, 1, v % 15 === 0 ? 15912078 : 15252860);
    }
    const crack = clamp((t - 1.1) / 0.4);
    if (t < 2.4) for (const s of [-1, 1]) {
      const dx = s * crack * 7, dy = crack * crack * 14;
      for (let v = -6; v <= 6; v++) for (let u = -6; u <= 6; u++) if (Math.hypot(u, v) < 5.5 + (rnd(u + 9, v + 9) > 0.7 ? 0.6 : 0) && (u + sin(v) * 1.2) * s >= 0) g.dot(58 + u + dx, y0 + 14 + v + dy, Math.hypot(u, v) < 3 ? 9311264 : C.red);
    }
  }),
  words2("on-the-abacus", "On the abacus", "word-file-word-count", 0.75, (g, t, k) => {
    back_(g, k, 0.84);
    if (k < 0.5) return;
    const p = back(clamp((t - 0.35) / 0.45)) * (1 - over(t, 5.1, 5.6)), y0 = (1 - p) * 44, n = Math.floor(clamp((t - 1) / 3) * 348), dg = [n % 10, Math.floor(n / 10) % 10, Math.floor(n / 100)];
    g.rect(5, y0, 74, 38, NONE);
    g.rect(6, y0 + 1, 72, 3, C.brown);
    g.rect(6, y0 + 34, 72, 3, C.brown);
    g.rect(6, y0 + 1, 3, 36, C.brown);
    g.rect(75, y0 + 1, 3, 36, C.brown);
    [2, 1, 0].forEach((q, r) => {
      const y = y0 + 10 + r * 9;
      g.rect(9, y, 66, 1, 10134443);
      for (let b = 0; b < 10; b++) {
        const on2 = b < dg[q], x = on2 ? 12 + b * 4 : 72 - (9 - b) * 4;
        g.rect(x - 2, y - 3, 5, 7, NONE);
        g.rect(x - 1, y - 3, 3, 7, [C.red, C.gold, C.blue][r]);
        g.rect(x - 1, y - 3, 1, 3, 16777215);
      }
    });
    const s = String(n);
    g.rect(83, 11, 33, 17, NONE);
    text(g, s, 100 - textWidth(s, 2) / 2, 14 + (1 - p) * 40, C.green, 2, true);
  }),
  draws("layer-cake", "Layer cake", "psd-ai-and-figma-viewer", 0.72, (g, t, k) => {
    back_(g, k, 0.82);
    if (k < 0.4) return;
    const L2 = [[9065008, 40, 6], [C.pink, 40, 4], [16043910, 40, 6], [16774368, 40, 4], [9065008, 40, 6], [C.pink, 44, 5]];
    let y = 37;
    const slide = into(clamp((t - 5) / 0.5)) * 44;
    g.rect(30, 37 + slide, 56, 3, NONE);
    g.rect(31, 38 + slide, 54, 2, 13620956);
    L2.forEach(([c2, w, h], n) => {
      const f = into(clamp((t - 0.6 - n * 0.36) / 0.24)), sq = clamp((t - 0.84 - n * 0.36) / 0.2), b = sq > 0 && sq < 1 ? sin(sq * Math.PI) * 1.4 : 0;
      y -= h;
      if (f <= 0) return;
      const Y = y - (1 - f) * 44 + slide + b;
      g.rect(58 - w / 2 - 1 - b, Y - 1, w + 2 + b * 2, h + 1, NONE);
      g.rect(58 - w / 2 - b, Y, w + b * 2, h, (u, v) => n === 0 || n === 4 ? rnd(u, v) > 0.9 ? 6173721 : c2 : n === 2 ? rnd(u, v) > 0.92 ? C.orange : c2 : c2);
      if (n === 5) for (let q = 0; q < 8; q++) g.rect(37 + q * 5.6, Y + h - 1, 3, 2 + q * 7 % 4, c2);
    });
    const c = back(clamp((t - 3) / 0.3));
    if (c > 0) {
      const Y = y - 4 - (1 - c) * 20 + slide;
      g.disc(58, Y, 3.6, NONE);
      g.disc(58, Y, 2.8, C.red);
      g.dot(57, Y - 1, C.white);
      g.line(59, Y - 3, 62, Y - 6, C.green);
    }
  }),
  draws("toasted", "All in one sandwich", "design-file-to-png-and-pdf", 0.3, (g, t, k) => {
    back_(g, k, 0.82);
    if (k < 0.4) return;
    const press_ = over(t, 2.6, 3) * (1 - over(t, 3.7, 4)), done = t > 3, gap = done ? 0 : 1, slide = into(clamp((t - 5) / 0.5)) * 44;
    const L2 = [[14920542, 6, 0], [C.leaf, 2, 1], [C.red, 3, 2], [C.gold, 2, 3], [14920542, 7, 4]];
    let y = 36;
    L2.forEach(([c, h, n]) => {
      const hh = done ? Math.max(1, h * (n === 0 || n === 4 ? 0.7 : 0.6)) : h, f = into(clamp((t - 0.6 - n * 0.32) / 0.25));
      y -= hh + gap * 1.5;
      if (f <= 0) return;
      const Y = y - (1 - f) * 40 + slide, w = n === 0 || n === 4 ? 44 : 48;
      g.rect(58 - w / 2 - 1, Y - 1, w + 2, hh + 2, NONE);
      g.rect(58 - w / 2, Y, w, hh, (u, v) => done && (n === 4 || n === 0) && (u + v * 2) % 8 < 2 ? 9067044 : n === 1 ? (u + v) % 5 ? c : C.green : v < Y + 1 && n === 4 ? 15910532 : c);
      if (n === 3 && f === 1) for (const q of [40, 55, 71]) g.rect(q, Y + 1, 3, done ? 5 : 3, c);
    });
    if (t > 2.3 && t < 4.4) {
      const top = -14 + press_ * (done ? 33 : 26) + (t < 2.6 ? 0 : 0);
      g.rect(28, top, 60, 9, NONE);
      g.rect(29, top + 1, 58, 7, 4870746);
      g.rect(29, top + 7, 58, 1, C.orange);
      g.rect(48, top - 6, 20, 5, 2106923);
    }
    if (done && t < 4.8) for (let q = 0; q < 5; q++) {
      const f = (t * 0.8 + rnd(q)) % 1;
      g.rect(40 + q * 9 + sin(f * 8 + q) * 2, 16 - f * 16, 1, 3, mix(C.white, page(g), f * 0.8));
    }
  }),
  words2("down-the-slide", "Down the slide", "powerpoint-viewer", 0.5, (g, t, k) => {
    low(g, k, 0.3);
    if (k < 0.85) return;
    const X = (u) => 34 + u * 56, Y = (u) => 4 + (u < 0.82 ? (u / 0.82) ** 1.35 * 21 : 21 + sin((u - 0.82) / 0.18 * 1.6) * 0.6);
    for (const e of [1, 0]) {
      const c = (q) => e ? NONE : q;
      for (const x of [24, 32]) g.rect(x - e, 3 - e, 2 + e * 2, 26, c(C.blue));
      for (let q = 0; q < 6; q++) g.rect(26 - e, 7 + q * 4 - e, 6 + e * 2, 1 + e * 2, c(C.sky));
      for (let u = 0; u <= 1; u += 8e-3) g.rect(X(u) - e, Y(u) + 1 - e, 2 + e * 2, 3 + e * 2, c(C.red));
      g.rect(60 - e, 17, 2 + e * 2, 11, c(C.blue));
    }
    for (let n = 0; n < 4; n++) {
      const T = t - 0.8 - n * 1.05;
      if (T < 0 || T > 2) continue;
      const cl = T < 0.5, u = into(clamp((T - 0.6) / 0.75)), fly = clamp((T - 1.35) / 0.5), x = cl ? 29 : fly > 0 ? 90 + fly * 26 : X(u) + 1, y = cl ? 26 - T * 2 * 24 : fly > 0 ? Y(1) - sin(fly * Math.PI) * 6 + fly * 4 : Y(u), c = [C.gold, C.leaf, C.violet, C.orange][n];
      for (const e of [1, 0]) {
        const q = (z) => e ? NONE : z;
        g.rect(x - 2 - e, y - 5 - e, 5 + e * 2, 5 + e * 2, q(c));
        g.disc(x + 0.5, y - 7, 2.6 + e, q(C.skin));
        if (!cl) {
          g.line(x - 2, y - 5, x - 4, y - 9, q(C.skin), 1 + e * 2);
          g.line(x + 3, y - 5, x + 5, y - 9, q(C.skin), 1 + e * 2);
        }
      }
    }
  }),
  pdf("clipped-together", "Clipped together", "powerpoint-to-pdf", 0.75, (g, t, k) => {
    back_(g, k, 0.82);
    if (k < 0.4) return;
    const out_ = into(clamp((t - 5) / 0.5)) * 46;
    [0, 1, 2, 3].forEach((n) => {
      const f = back(clamp((t - 0.6 - n * 0.42) / 0.35));
      if (t < 0.6 + n * 0.42) return;
      const sq = over(t, 2.6, 2.9), x = 32 + n * 2 + (n % 2 ? 1 : -1) * (1 - f) * 90 + (1 - sq) * [-6, 5, -2, 3][n], y = 6 + n * 1.5 + (1 - sq) * [3, -3, 2, 0][n] + out_, c = [C.orange, C.blue, C.green, C.red][n];
      g.rect(x - 1, y - 1, 48, 30, NONE);
      g.rect(x, y, 46, 28, C.white);
      g.rect(x, y, 46, 7, c);
      if (n === 3) {
        text(g, "PDF", x + 19, y + 1, C.white);
        for (let q = 0; q < 5; q++) g.rect(x + 4, y + 11 + q * 3, [34, 28, 36, 30, 16][q], 1, 11187131);
      } else g.disc(x + 23, y + 18, 6, c);
    });
    const cl = back(clamp((t - 3) / 0.3));
    if (t > 3) {
      const y = -22 + cl * 22 + out_;
      for (const [w, c] of [[4, NONE], [2, g.dark ? 15330800 : 7042430]]) {
        g.line(44, y + 14, 44, y + 3, c, w);
        g.line(44, y + 2, 50, y + 2, c, w);
        g.line(51, y + 3, 51, y + 18, c, w);
        g.line(50, y + 19, 47, y + 19, c, w);
        g.line(47, y + 18, 47, y + 7, c, w);
      }
    }
  }),
  draws("washing-line", "Hung out to dry", "powerpoint-to-pictures", 0.7, (g, t, k) => {
    back_(g, k, 0.82);
    if (k < 0.4) return;
    const p = clamp((t - 0.3) / 0.4), pull = into(clamp((t - 4.9) / 0.6)) * 130, Y = (x) => 4 + sin(clamp(x / W) * Math.PI) * 4;
    for (let x = 0; x < W * p; x++) g.rect(x, Y(x) - 1, 1, 3, NONE);
    for (let x = 0; x < W * p; x++) g.dot(x, Y(x), g.dark ? 14673386 : 5858156);
    for (let n = 0; n < 4; n++) {
      const T = t - 0.8 - n * 0.4;
      if (T < 0) continue;
      const x0 = 15 + n * 28 + pull, y0 = Y(clamp(x0, 0, W)), a = sin(T * 6) * Math.exp(-T * 1.1) * 0.4 + sin(t * 2 + n) * 0.05 - pull * 2e-3, c = [C.orange, C.blue, C.green, C.violet][n];
      for (let v = 0; v < 27; v++) for (let u = -12; u <= 12; u++) {
        const X = x0 + u - a * v, yy = y0 + v + Math.abs(a) * u * 0.2;
        const e = v === 26 || Math.abs(u) === 12;
        g.dot(X, yy, e ? NONE : v < 2 || v > 23 || Math.abs(u) > 10 ? C.white : v < 7 ? c : n % 2 ? Math.hypot(u, v - 15) < 5.5 ? c : 15331058 : (u + 12) % 5 < 3 && v > 22 - (u + 12) * 7 % 13 ? c : 15331058);
      }
      g.rect(x0 - 2, y0 - 3, 4, 6, NONE);
      g.rect(x0 - 1, y0 - 2, 2, 5, C.tan);
    }
  }),
  words2("the-prompter", "Under their breath", "powerpoint-speaker-notes", 0.65, (g, t, k) => {
    back_(g, k, 0.84);
    if (k < 0.5) return;
    const um = t < 2.6, fig = (x, y, shirt, hair, look, open) => {
      for (const e of [1, 0]) {
        const q = (z) => e ? NONE : z;
        g.rect(x - 6 - e, y + 11 - e, 13 + e * 2, 24, q(shirt));
        g.disc(x, y + 4, 7 + e, q(C.skin));
        g.rect(x - 7 - e, y - 3 - e, 14 + e * 2, 4 + e, q(hair));
      }
      g.rect(x - 3 + look, y + 2, 2, 2, 2236962);
      g.rect(x + 2 + look, y + 2, 2, 2, 2236962);
      g.rect(x - 1 + look, y + 7, 3, 1 + open, C.wine);
    }, talk = um ? 0 : 1 + 1.6 * Math.abs(sin(t * 12)), rise = (1 - back(clamp((t - 0.35) / 0.4))) * 40;
    fig(34, 12 + rise, C.red, C.brown, um ? sin(t * 7) > 0 ? 1 : -1 : 0, talk);
    if (um && t > 0.9) for (let q = 0; q < 2; q++) {
      const f = (t * 1.2 + q * 0.5) % 1;
      g.rect(24 - f * 3, 12 + f * 7, 2, 3, C.sky);
    }
    const s = um ? "UM..." : "HELLO!";
    if (t > 0.9 && t < 5) {
      const w = textWidth(s) + 8, z = back(clamp((um ? t - 0.9 : t - 2.6) / 0.25));
      if (z > 0.5) {
        g.rect(46, 4, w + 2, 13, NONE);
        g.rect(47, 5, w, 11, C.white);
        g.rect(44, 12, 4, 3, C.white);
        text(g, s, 51, 8, um ? 8029583 : C.red);
      }
    }
    const c = back(clamp((t - 1.5) / 0.4)) * (1 - over(t, 4.6, 5.1));
    fig(100, 26 + (1 - c) * 20 + rise, C.blue, 2236962, -1, 0);
    if (c > 0.05) {
      const y = 40 - 20 * c;
      g.rect(70, y, 26, 17, NONE);
      g.rect(71, y + 1, 24, 14, 16774084);
      text(g, "HELLO", 74, y + 5, 3355443);
      g.rect(82, y + 15, 3, 10, C.brown);
    }
  }),
  sheet4("b4-a-hit", "B4, a hit", "excel-viewer", 0.72, (g, t, k) => {
    const S = 8, ox = 2, shots_ = [[2, 1], [9, 3], [5, 2], [6, 2], [7, 2]], n = Math.floor((t - 0.9) / 0.78), f = t - 0.9 - n * 0.78;
    g.word((x, y) => mix(g.ink, (Math.floor(x / S) + Math.floor(y / S)) % 2 ? 2060208 : 2851785, k));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) < 0 && dither(x, y, k)) g.dot(x, y, x % S === 7 || y % S === 7 ? g.dark ? 1915990 : 11127782 : g.dark ? 1192009 : 13887736);
    if (k < 0.9) return;
    const cell = (c, r) => [ox + c * S + 1.5, r * S + 3.5];
    if (t > 2.4) {
      const a = t > 4 ? 1 : 0;
      for (const e of [1, 0]) {
        g.rect(41 - e, 17 - e, 23 + e * 2, 5 + e * 2, e ? NONE : 7174016);
        g.rect(47 - e, 14 - e, 8 + e, 4 + e, e ? NONE : 9279392);
      }
      if (a) for (let q = 0; q < 3; q++) g.disc(45 + q * 8, 17 - (t - 4) * 8 - rnd(q, frameOf(t, 9)) * 3, 2.6, 5595242);
    }
    for (let i = 0; i <= Math.min(4, n); i++) {
      if (i === n && f < 0.4) continue;
      const [x, y] = cell(...shots_[i]);
      if (i < 2) {
        g.disc(x, y, 3, NONE);
        g.disc(x, y, 2, C.white);
      } else {
        g.disc(x, y, 3.4, C.orange);
        g.disc(x, y - 0.5 - frameOf(t, 9) % 2, 2, C.gold);
        g.dot(x, y, C.red);
      }
    }
    if (n >= 0 && n < 5 && f < 0.4) {
      const [x, y] = cell(...shots_[n]), p = f / 0.4;
      g.rect(0, y, W, 1, C.gold);
      g.rect(x, 0, 1, H, C.gold);
      g.disc(x, y - (1 - p) * 26, 2.6, NONE);
      g.disc(x, y - (1 - p) * 26, 1.8, C.red);
    }
    if (n > 3 && t < 5.1) tag(g, "HIT!", 96, 14, C.red, 2, back(clamp((t - 4) / 0.3)));
  }),
  sheet4("ducks-in-a-row", "Ducks in a row", "csv-viewer", 0.72, (g, t, k) => {
    low(g, k, 0.5, (x, y) => mix(g.ink, C.blue, k * (y < 22 ? 0.85 : 0.55)));
    if (k < 0.9) return;
    const p = over(t, 1.6, 2.9), duck = (x, y, big, n) => g.sprite(["..yyy...", "..yky...", "ooyyy...", "..yy..y.", ".yyyyyyy", ".yyyyyy.", "..yyyy.."], x, y + sin(t * 5 + n) * 0.7, { y: big ? g.dark ? C.white : 12831956 : C.gold, k: 2236962, o: C.orange }, { edge: true, scale: big ? 2 : 1 });
    const go = Math.max(0, t - 3) * 14;
    duck(14 - go, 5, true, 0);
    for (let n = 0; n < 5; n++) {
      const rx = 36 + rnd(n, 4) * 66, ry = 1 + rnd(n, 9) * 12, x = rx + (38 + n * 13 - rx) * p - go, y = ry + (12 - ry) * p;
      duck(x, y, false, n + 1);
      if (n < 4 && p > 0.95 && t < 5) {
        g.rect(x + 10, 17, 1, 2, C.white);
        g.dot(x + 9, 19, C.white);
      }
    }
  }),
  sheet4("nailed-down", "The zeros stay", "csv-to-excel", 0.75, (g, t, k) => {
    back_(g, k, 0.84);
    if (k < 0.5) return;
    const s = "00421", wind = during(t, 2.9, 4.4, 0.25), x0 = 58 - textWidth(s, 4) / 2;
    let x = x0;
    [...s].forEach((q, n) => {
      const w = textWidth(q, 4), z = n < 2, f = back(clamp((t - 0.5 - n * 0.1) / 0.3)) * (1 - over(t, 4.9 + n * 0.06, 5.3 + n * 0.06)), sh = wind * sin(t * 22 + n) * (z ? 1.4 : 0.5);
      if (t > 0.5 + n * 0.1) {
        text(g, q, x + sh, 11 + (1 - f) * 34, z ? C.green : g.dark ? C.white : 3355443, 4, true);
        if (z && t > 1.35 + n * 0.7 && f > 0.8) {
          g.disc(x + w / 2, 9, 3, NONE);
          g.disc(x + w / 2, 9, 2, C.grey);
          g.dot(x + w / 2 - 1, 8, C.white);
        }
      }
      if (z) {
        const T = t - 0.95 - n * 0.7;
        if (T > 0 && T < 0.62) {
          const a = Math.abs(sin(T * 10)) * 1.1, hx = x + w / 2, hy = 7;
          const px = hx + 17, py = hy - 1, bx = px - Math.cos(a) * 17, by = py - sin(a) * 15;
          g.line(px, py, bx, by, NONE, 4);
          g.line(px, py, bx, by, C.brown, 2);
          g.disc(bx, by, 4, NONE);
          g.rect(bx - 3, by - 3, 6, 5, 9279392);
        }
      }
      x += w + 4;
    });
    if (wind > 0) for (let q = 0; q < 7; q++) {
      const X = (t * 90 + q * 37) % 150 - 20;
      g.rect(X, 3 + q * 5.4, 14, 1, C.sky);
    }
    if (wind > 0.2) {
      const p = clamp((t - 2.9) / 1.5);
      g.sprite(["..tttt..", "..tttt..", "..rrrr..", "tttttttt"], p * 140 - 12, 4 + sin(p * 9) * 5, { t: C.tan, r: C.red }, { edge: true });
    }
  }),
  sheet4("tadpoles", "Only the commas", "excel-to-csv", 0.6, (g, t, k) => {
    const p = clamp((t - 0.9) / 1.6), swim = clamp((t - 2.2) / 2.4);
    bent(g, (x, y) => {
      const c = Math.floor(x / 11), r = Math.floor(y / 8), wall = x % 11 === 10 || y % 8 === 7, f = clamp(p * 2 - c / 11);
      return wall && k > 0.4 ? f < 0.4 ? [x, y, C.green] : null : [x, y, mix(g.ink, mix(C.green, C.blue, f), k * 0.8)];
    });
    if (k < 0.8) return;
    for (let c = 0; c < 10; c++) for (let r = 0; r < 5; r += 2) {
      const x0 = c * 11 + 10, y0 = r * 8 + 5;
      if (letterAt(x0 - 4, y0) < 0 || clamp(p * 2 - c / 11) < 0.4) continue;
      const m = into(clamp(swim * 1.6 - rnd(c, r) * 0.6)), x = x0 + m * 130, y = y0 + sin(m * 14 + c) * 4 * m, w = sin(t * 14 + c + r) * 1.6 * (m > 0 ? 1 : 0.2);
      g.disc(x, y, 3, NONE);
      g.disc(x, y, 2.2, 1842210);
      g.line(x - (m > 0 ? 1 : 0), y + (m > 0 ? 0 : 1), x - (m > 0 ? 6 : 2), y + (m > 0 ? w : 5), 1842210, 2);
      g.dot(x + 1, y - 1, C.white);
    }
  }),
  pdf("sit-on-the-suitcase", "Every column fits", "excel-to-pdf", 0.8, (g, t, k) => {
    back_(g, k, 0.82);
    if (k < 0.4) return;
    const sit = t > 2.3 ? Math.abs(sin((t - 2.3) * 7)) * Math.exp(-(t - 2.3) * 1.3) : 0, shut = t < 2 ? 0 : t < 2.3 ? (t - 2) / 0.3 * 0.7 : 1 - sit * 0.3, lid = 14 - shut * 10, out_ = over(t, 4.8, 5.5) * 80, X = 29 + out_, closed = t > 3.7;
    for (let n = 0; n < 6; n++) {
      const f = into(clamp((t - 0.6 - n * 0.16) / 0.25));
      if (t > 0.6 + n * 0.16 && !closed) {
        const h = 17 - shut * 11;
        g.rect(X + 5 + n * 8, 27 - h - (1 - f) * 30, 7, h + 4, (_, y) => y % 3 === 0 ? C.white : [C.green, C.leaf][n % 2]);
      }
    }
    g.rect(X - 1, 25, 60, 15, NONE);
    g.rect(X, 26, 58, 13, C.red);
    g.rect(X + 8, 26, 3, 13, C.wine);
    g.rect(X + 47, 26, 3, 13, C.wine);
    const ly = closed ? 20 : 24 - lid;
    g.rect(X - 1, ly - 1, 60, 7, NONE);
    g.rect(X, ly, 58, 6, 15747658);
    g.rect(X + 8, ly, 3, 6, C.wine);
    g.rect(X + 47, ly, 3, 6, C.wine);
    if (closed) {
      g.rect(X + 23, 28, 13, 8, C.white);
      text(g, "PDF", X + 24, 30, C.red);
      g.rect(X + 24, ly - 4, 10, 2, 3355443);
      g.rect(X + 24, ly - 3, 2, 3, 3355443);
      g.rect(X + 32, ly - 3, 2, 3, 3355443);
    }
    if (t > 1.9 && t < 3.8) {
      const y = t < 2.3 ? ly - 21 - (2.3 - t) * 40 : ly - 12 - sit * 5;
      for (const e of [1, 0]) {
        const q = (z) => e ? NONE : z;
        g.rect(X + 24 - e, y - e, 11 + e * 2, 9 + e * 2, q(C.blue));
        g.rect(X + 21 - e, y + 8 - e, 17 + e * 2, 4 + e, q(2767445));
        g.disc(X + 29, y - 4, 4.5 + e, q(C.skin));
        g.rect(X + 25 - e, y - 10 - e, 9 + e * 2, 4 + e, q(C.brown));
      }
      g.rect(X + 27, y - 5, 1, 2, 2236962);
      g.rect(X + 31, y - 5, 1, 2, 2236962);
    }
  }),
  sheet4("dug-up", "Dug up, good as new", "xls-and-ods-to-excel", 0.8, (g, t, k) => {
    const lift = over(t, 2.2, 3), dig = clamp((t - 0.8) / 1.2), clean = over(t, 3.2, 3.9);
    low(g, k, 0.5, (x, y) => k > 0.6 && Math.abs(x - 58) < 17 && y < 22 + dig * 13 && t < 5 ? NONE : mix(g.ink, y < 22 ? C.green : rnd(x, y) > 0.88 ? 4073235 : 7030052, k));
    if (k < 0.9) return;
    for (let q = 0; q < 14; q++) {
      const T = (t * 1.6 + rnd(q)) % 1;
      if (dig > 0 && dig < 1) g.rect(58 + (rnd(q, 2) - 0.5) * 70 * T, 24 - sin(T * Math.PI) * 18, 2, 2, 7030052);
    }
    if (dig > 0 && t < 2.1) {
      const a = sin(t * 9), x = 62 + a * 6, y = 20 + a * 4 + dig * 6;
      g.line(x, y, x + 9, y - 22, NONE, 4);
      g.line(x, y, x + 9, y - 22, C.brown, 2);
      g.rect(x - 5, y - 1, 9, 9, NONE);
      g.rect(x - 4, y, 7, 7, 10134443);
    }
    if (dig > 0.6) {
      const y = 24 - lift * 21;
      g.rect(41, y, 34, 19, NONE);
      g.rect(42, y + 1, 32, 17, (u, v) => {
        const wall = (u - 42) % 8 === 7 || (v - Math.floor(y) - 1) % 5 === 4, dirt = rnd(Math.floor(u), Math.floor(v - y)) > clean;
        return dirt ? rnd(u, Math.floor(v - y) + 3) > 0.5 ? 8017458 : 6176544 : wall ? 1006124 : v < y + 5 ? 13234387 : C.green;
      });
      if (clean === 1 && t < 5.1) for (let q = 0; q < 3; q++) {
        const f = (t * 1.3 + q / 3) % 1, X = [38, 77, 62][q], Y = [5, 8, 0][q];
        g.rect(X - 1, Y, 3, 1, f < 0.5 ? C.gold : NONE);
        g.rect(X, Y - 1, 1, 3, f < 0.5 ? C.gold : NONE);
      }
    }
    if (clean > 0 && clean < 1) {
      const x = 42 + clean * 30, y = 6 + sin(t * 24) * 4;
      g.rect(x - 1, y - 9, 7, 16, NONE);
      g.rect(x, y - 8, 5, 8, C.tan);
      g.rect(x, y, 5, 5, C.white);
    }
  }),
  draws("hedgehog", "Sharp at any size", "svg-to-pdf", 0.72, (g, t, k) => {
    back_(g, k, 0.84);
    if (k < 0.5) return;
    const n = Math.floor((t - 0.7) / 0.85), f = clamp((t - 0.7) % 0.85 / 0.25), R2 = [5, 9, 13, 17, 17][Math.max(0, Math.min(4, n))], R0 = [0, 5, 9, 13, 17][Math.max(0, Math.min(4, n))], r = (R0 + (R2 - R0) * back(f)) * (1 - over(t, 5, 5.5)), cx = 58, cy = 39 - r * 0.72;
    if (r < 1 || t < 0.7) return;
    for (const e of [1.5, 0]) for (let a = 0; a <= 14; a++) {
      const b = Math.PI * (0.02 + a / 14 * 0.86), q = r * (1.32 + 0.06 * sin(t * 8 + a));
      const x = cx + Math.cos(b) * q, y = cy - sin(b) * q * 1.02;
      g.line(cx + Math.cos(b) * r * 0.6, cy - sin(b) * r * 0.6, x, y, e ? NONE : a % 2 ? 6176544 : C.brown, Math.max(1, r * 0.16) + e * 2);
    }
    g.disc(cx, cy, r, C.brown);
    g.disc(cx - r * 0.55, cy + r * 0.2, r * 0.62, 15781792);
    g.disc(cx - r * 1.2, cy + r * 0.3, Math.max(1, r * 0.15), 2236962);
    g.disc(cx - r * 0.75, cy, Math.max(0.8, r * 0.1), 2236962);
    for (const s of [-0.5, 0.4]) g.rect(cx + s * r, cy + r * 0.75, r * 0.35, Math.max(1, r * 0.2), 14264426);
    tag(g, n > 3 ? "PDF" : `${[100, 200, 300, 400][Math.max(0, Math.min(3, n))]}%`, 100, 1, n > 3 ? C.red : 5923949, 1);
  }),
  draws("under-the-glass", "Under the glass", "svg-viewer-and-svg-to-png", 0.4, (g, t, k) => {
    g.word((x, y) => {
      const X = Math.floor(x / 4) * 4 + 2, Y = Math.floor(y / 4) * 4 + 2;
      return mix(g.ink, (X + Y >> 2) % 2 ? g.soft : g.faint, k * 0.8);
    });
    const cx = 58 + sin(t * 1.4) * 40, cy = 18 + sin(t * 2.3) * 4, R2 = 15 * back(clamp((t - 0.3) / 0.4)) * (1 - over(t, 5.2, 5.7));
    if (R2 < 2) return;
    g.line(cx + R2 * 0.75, cy + R2 * 0.75, cx + R2 + 9, cy + R2 + 9, NONE, 6);
    g.line(cx + R2 * 0.75, cy + R2 * 0.75, cx + R2 + 8, cy + R2 + 8, C.brown, 4);
    g.disc(cx, cy, R2 + 3, NONE);
    g.disc(cx, cy, R2 + 2, C.gold);
    for (let y = -Math.floor(R2); y <= R2; y++) for (let x = -Math.floor(R2); x <= R2; x++) if (Math.hypot(x, y) < R2) {
      const u = cx + x / 2.2, v = cy + y / 2.2, L2 = (a, b) => letterAt(Math.round(u + a), Math.round(v + b)) >= 0, on2 = L2(0, 0), e = on2 && !(L2(0.8, 0) && L2(-0.8, 0) && L2(0, 0.8) && L2(0, -0.8));
      g.dot(cx + x, cy + y, e ? C.blue : on2 ? 13625855 : (x + y) % 6 === 0 ? g.dark ? 3817800 : 15133679 : page(g));
    }
    g.disc(cx - R2 * 0.45, cy - R2 * 0.5, R2 * 0.16, C.white);
  }),
  draws("join-the-dots", "Dot to dot", "ai-to-svg", 0.75, (g, t, k) => {
    back_(g, k, 0.84);
    if (k < 0.5) return;
    const P = [[24, 22], [30, 11], [46, 6], [64, 10], [78, 20], [88, 20], [95, 9], [102, 15], [97, 25], [84, 32], [64, 35], [40, 34], [28, 30], [24, 22]], n = clamp((t - 0.9) / 2.6) * (P.length - 1), fill = over(t, 3.6, 4) * (1 - over(t, 5, 5.5)), end = over(t, 5, 5.5);
    if (end > 0.5) return;
    if (fill > 0) for (let y = 0; y < H; y++) {
      const xs = [];
      for (let i = 1; i < P.length; i++) {
        const [a, b] = P[i - 1], [c, d] = P[i];
        if (b <= y && d > y || d <= y && b > y) xs.push(a + (y - b) / (d - b) * (c - a));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.ceil(xs[i]); x < xs[i + 1]; x++) if (dither(x, y, fill)) g.dot(x, y, y > 27 && x < 76 ? 13626111 : C.blue);
    }
    for (const [w, c] of [[4, NONE], [2, C.orange]]) for (let i = 1; i <= Math.ceil(n) && i < P.length; i++) {
      const f = Math.min(1, n - i + 1), [a, b] = P[i - 1], [x, y] = P[i];
      g.line(a, b, a + (x - a) * f, b + (y - b) * f, c, w);
    }
    P.slice(0, -1).forEach(([x, y], i) => {
      if (t < 0.45 + i * 0.03 || fill > 0.4) return;
      if (i <= n) return g.disc(x, y, 2, C.orange);
      g.disc(x, y, 2.6, NONE);
      g.disc(x, y, 1.6, g.dark ? 14673386 : 4475988);
    });
    if (fill > 0.5) {
      g.disc(36, 20, 2, C.white);
      g.dot(36, 20, 2236962);
      g.line(27, 26, 34, 28, 1858714);
      for (let q = 0; q < 3; q++) {
        const a = t * 3 + q;
        g.disc(44 + (q - 1) * 5, 3 - Math.abs(sin(a)) * 3, 1.6, C.sky);
      }
    }
  }),
  draws("welded", "Welded together", "combine-svg-shapes", 0.45, (g, t, k) => {
    const p = over(t, 0.7, 1.4) * (1 - over(t, 4.6, 5.4)), weld = clamp((t - 1.5) / 2.3), y = weld * H, hot = t > 1.5 && t < 3.8;
    WORD.forEach((_, i) => g.letter(i, mix(g.ink, i === 1 ? C.blue : i === 2 ? C.sky : g.faint, k * (i === 1 || i === 2 ? 1 : 0.6)), { dx: i === 1 ? 0.5 * p : i === 2 ? -0.5 * p : 0 }));
    if (p > 0.5) for (let v = 0; v < Math.min(H, y); v++) {
      const age = hot || t < 4.4 ? clamp((y - v) / 16 + Math.max(0, t - 3.8) * 1.5) : 1;
      g.rect(48, v, 3, 1, mix(C.gold, mix(C.orange, 8226705, clamp(age * 2 - 1)), clamp(age * 2)));
    }
    if (hot) {
      for (let q = 0; q < 26; q++) {
        const f = (t * 2.4 + rnd(q)) % 1, a = rnd(q, Math.floor(t * 2.4 + rnd(q))) * TAU;
        g.rect(49 + Math.cos(a) * f * 24, y + sin(a) * f * 14 + f * f * 12, 1 + +(f < 0.4), 1, f < 0.4 ? C.white : f < 0.7 ? C.gold : C.orange);
      }
      g.disc(49, y, 3 + rnd(frameOf(t, 24)) * 2, C.white);
      g.line(52, y - 2, 74, y - 16, NONE, 5);
      g.line(52, y - 2, 74, y - 16, 5923949, 3);
      g.line(66, y - 11, 74, y - 16, C.red, 3);
    }
  }),
  draws("loop-the-loop", "One long stroke", "draw-with-the-pen-tool", 0.72, (g, t, k) => {
    back_(g, k, 0.84);
    if (k < 0.5) return;
    const P = (u) => {
      if (u < 0.3) return [-6 + u / 0.3 * 58, 30 - sin(u / 0.3 * Math.PI) * 5];
      if (u < 0.7) {
        const a = Math.PI / 2 - (u - 0.3) / 0.4 * TAU;
        return [52 + (u - 0.3) / 0.4 * 12 + Math.cos(a) * 15, 17 + sin(a) * 13];
      }
      return [64 + (u - 0.7) / 0.3 * 58, 30 - ((u - 0.7) / 0.3) ** 1.6 * 22];
    }, n = clamp((t - 0.6) / 3.4), end = over(t, 4.7, 5.5);
    for (const [w, c] of [[5, NONE], [2, C.sky]]) for (let u = 0; u < n; u += 6e-3) {
      const [x, y] = P(u);
      if (rnd(Math.floor(u * 170)) > end) g.rect(x - w / 2, y - w / 2 + end * 4, w, w, c);
    }
    for (const [u, h] of [[0.3, 13], [0.5, 13], [0.7, 13]]) if (n > u && end < 0.3) {
      const [x, y] = P(u), s = u === 0.5 ? -1 : 1;
      g.line(x - h, y, x + h * s * s, y, NONE, 3);
      g.line(x - h, y, x + h, y, C.orange);
      for (const q of [-h, h]) {
        g.disc(x + q, y, 2.4, NONE);
        g.disc(x + q, y, 1.6, C.orange);
      }
      g.rect(x - 2, y - 2, 5, 5, NONE);
      g.rect(x - 1, y - 1, 3, 3, C.white);
    }
    if (n < 1) {
      const [x, y] = P(n), [a, b] = P(Math.min(1, n + 0.01)), z = Math.atan2(b - y, a - x), c = Math.cos(z), s = sin(z);
      for (const e of [1.4, 0]) for (let v = -11; v <= 11; v++) for (let u = -11; u <= 11; u++) {
        const X = u * c + v * s, Y = v * c - u * s;
        if (X > -7 - e && X < 9 + e && Math.abs(Y) < (9 - X) * 0.42 + e && !(X < -3 - e && Math.abs(Y) < 1.6 - e)) g.dot(x + u, y + v, e ? NONE : Math.abs(Y) < 1 ? C.wine : Y < 0 ? C.red : 16743034);
      }
    }
  }),
  pdf("ironed-flat", "Ironed flat", "flatten-pdf", 0.55, (g, t, k) => {
    const at = t < 1 ? -22 : -22 + clamp((t - 1) / 3.2) * 162, cr = Math.min(1, clamp((t - 0.3) / 0.5));
    bent(g, (x, y) => {
      const w = x > at ? cr : 0;
      return [x + sin(y * 0.7 + x * 0.15) * 2.6 * w, y + sin(x * 0.55) * 2.4 * w, mix(g.ink, w > 0 ? sin(x * 0.55 + y * 0.35) > 0.3 ? mix(g.ink, page(g), 0.45) : g.ink : t > 1 ? C.red : g.ink, t > 1 && x <= at ? k : 1)];
    });
    if (t > 0.7 && t < 4.4) {
      const y = 38;
      for (const e of [1, 0]) {
        const c = (q) => e ? NONE : q;
        for (let v = 0; v < 13; v++) {
          const l = -4 + (12 - v) * 0.4, r = 28 - (12 - v) * (12 - v) * 0.11;
          g.rect(at + l - e, y - 13 + v - e, r - l + e * 2, 1 + e * 2, c(v > 9 ? 14673386 : C.blue));
        }
        g.rect(at + 1 - e, y - 21 - e, 18 + e * 2, 4 + e * 2, c(2106923));
        g.rect(at + 1 - e, y - 20 - e, 4 + e * 2, 8, c(2106923));
        g.rect(at + 14 - e, y - 18, 3 + e * 2, 6, c(2106923));
      }
      g.disc(at + 10, y - 8, 2, C.red);
      for (let q = 0; q < 5; q++) {
        const f = (t * 1.4 + q / 5) % 1;
        g.disc(at - 5 - f * 10, y - 3 - f * 16 + sin(q + t * 4) * 2, 2.4 * (1 - f) + 0.5, C.white);
      }
    }
  }),
  pdf("tick-all-that-apply", "Tick all that apply", "make-a-fillable-pdf", 0.72, (g, t, k) => {
    back_(g, k, 0.82);
    const p = back(clamp((t - 0.35) / 0.45)) * (1 - over(t, 5.1, 5.6)), y0 = (1 - p) * 44;
    if (p < 0.03) return;
    g.rect(15, y0, 86, 40, NONE);
    g.rect(16, y0 + 1, 84, 38, C.white);
    g.rect(16, y0 + 1, 84, 3, C.red);
    const n = (t - 1) / 0.6;
    for (let q2 = 0; q2 < 4; q2++) {
      const x = 21 + q2 % 2 * 39, y = y0 + 8 + Math.floor(q2 / 2) * 11;
      g.rect(x, y, 9, 9, C.blue);
      g.rect(x + 1, y + 1, 7, 7, 15398143);
      g.rect(x + 12, y + 2, [22, 17, 19, 23][q2], 2, 5923949);
      g.rect(x + 12, y + 5, [14, 20, 12, 15][q2], 1, 11910854);
      const f2 = clamp(n - q2);
      if (f2 > 0) {
        g.line(x + 2, y + 4, x + 2 + Math.min(1, f2 * 3) * 2, y + 4 + Math.min(1, f2 * 3) * 2, C.green, 2);
        if (f2 > 0.33) g.line(x + 4, y + 6, x + 4 + (f2 - 0.33) * 9, y + 6 - (f2 - 0.33) * 11, C.green, 2);
      }
    }
    const s = clamp((t - 3.5) / 1);
    g.rect(21, y0 + 34, 46, 1, 2236962);
    for (let u = 0; u < s * 40; u++) {
      g.rect(24 + u, y0 + 31 + sin(u * 0.75) * 2.6 * (1 - u / 60) - (u % 13 < 3 ? 2 : 0), 1, 2, C.blue);
    }
    const q = Math.min(3, Math.floor(Math.max(0, n))), f = clamp(n - q), px = t > 3.4 ? 24 + s * 40 : 21 + q % 2 * 39 + 3 + f * 6, py = t > 3.4 ? y0 + 31 + sin(s * 30) * 2 : y0 + 8 + Math.floor(q / 2) * 11 + (f < 0.33 ? 4 + f * 6 : 6 - (f - 0.33) * 11);
    if (t > 0.9 && t < 4.8) {
      g.line(px + 2, py - 2, px + 12, py - 14, NONE, 5);
      g.line(px + 1, py - 1, px + 12, py - 14, C.orange, 3);
      g.rect(px, py - 1, 2, 2, 2236962);
    }
  })
];

// ../../../../../home/claude/tools/src/app/pixels/small-image.ts
var shots = actsAbout("image");
var draws2 = actsAbout("image", "vector");
var R = (c) => c >> 16 & 255;
var G = (c) => c >> 8 & 255;
var B = (c) => c & 255;
var put = (r, g, b) => clamp(r / 255) * 255 << 16 | clamp(g / 255) * 255 << 8 | clamp(b / 255) * 255;
var lum = (c) => (R(c) * 0.3 + G(c) * 0.59 + B(c) * 0.11) / 255;
var grey3 = (v) => put(v * 255, v * 255, v * 255);
var times = (c, q, plus = 0) => put(R(c) * q + plus, G(c) * q + plus, B(c) * q + plus);
var show = (g, k, f) => g.word((x, y) => dither(x, y, k) ? f(x, y) ?? NONE : g.ink);
var SMILE = (() => {
  const path = [];
  for (let a = 0; a <= 24; a++) path.push([58 + Math.cos(a / 24 * TAU - 1.5) * 15, 20 + sin(a / 24 * TAU - 1.5) * 15]);
  path.push([-1, -1]);
  path.push([52, 14], [52, 18], [-1, -1], [64, 14], [64, 18], [-1, -1]);
  for (let a = 0; a <= 10; a++) path.push([58 + Math.cos(Math.PI - a / 10 * Math.PI) * 8, 23 + sin(a / 10 * Math.PI) * 6]);
  return path;
})();
var passed;
var wiped = () => {
  if (passed) return passed;
  passed = new Float32Array(W * H).fill(Infinity);
  for (let i = SMILE.length - 1; i > 0; i--) {
    const [a, b] = SMILE[i - 1], [c, d] = SMILE[i];
    if (a < 0 || c < 0) continue;
    const L2 = Math.hypot(c - a, d - b) || 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = clamp(((x - a) * (c - a) + (y - b) * (d - b)) / (L2 * L2));
      if (Math.hypot(x - a - (c - a) * u, y - b - (d - b) * u) < 1.9) passed[y * W + x] = i;
    }
  }
  return passed;
};
var SMALL_IMAGE = [
  shots("golden-hour", "Golden hour", "color-grade-photo", 0.5, (g, t, k) => {
    const p = clamp((t - 0.6) / 4.6), sy = 5 + p * 30, lo = mix(16761963, 16734780, p), hi = mix(7190760, 1323087, p);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) < 0 && dither(x, y, k)) {
      const d = Math.hypot(x - 58, y - sy);
      g.dot(x, y, d < 11 ? 16771496 : mix(mix(hi, lo, (y / H) ** 1.2), 16765562, clamp(1 - (d - 11) / 14) * 0.6));
    }
    g.word((x, y) => {
      const rim = letterAt(x + Math.sign(58 - x), y) < 0 || letterAt(x, y - 1) < 0;
      return mix(g.ink, rim ? mix(16757596, 940646, clamp(Math.abs(x - 58) / 58)) : mix(1915460, 728102, p), k);
    });
    if (k > 0.9) for (let n = 0; n < 4; n++) {
      const x = (t * 9 + n * 9) % 130 - 6, y = 6 + n % 2 * 3;
      g.dot(x - 1, y - +(frameOf(t, 5) % 2), 1052688);
      g.dot(x, y, 1052688);
      g.dot(x + 1, y - +(frameOf(t, 5) % 2), 1052688);
    }
  }),
  shots("chameleon", "The chameleon", "apply-lut-to-photo", 0.5, (g, t, k) => {
    const cols = [C.red, C.orange, C.gold, C.blue, C.violet];
    low(g, k, 0.56, (x2) => {
      const l2 = WORD.findIndex((w) => x2 < w.x + w.w + 1);
      return mix(g.ink, cols[Math.max(0, l2)], k);
    });
    if (k < 0.9) return;
    const p = (t - 0.8) / 4.4, x = -20 + p * 134, l = Math.max(0, WORD.findIndex((w) => x + 10 < w.x + w.w + 1)), c = x + 10 > W ? C.violet : cols[l], y = x + 10 > 92 ? 14 : 5, s = frameOf(t, 5) % 2;
    g.sprite([".......cccc...", "..ccccccccccc.", ".ccccccccckwc.", "cc.cccccccccc.", "c...cccccccc..", "cc..c...c.....", ".c.cc..cc....."], x, y + s * 0.5, { c, k: C.white, w: C.black }, { edge: true, scale: 1.5 });
    if (Math.sin(t * 3) > 0.75) g.rect(x + 19, y + 4, 9, 1, C.pink);
  }),
  shots("photo-booth", "Four from the booth", "photo-filters", 0.5, (g, t, k) => {
    back_(g, k, 0.82);
    [0, 1, 2, 3].forEach((n) => {
      const p = back(clamp((t - 0.7 - n * 0.45) / 0.35)) * (1 - over(t, 4.9, 5.4));
      if (p < 0.04) return;
      const x = 3 + n * 28, y = 4 + (1 - p) * -44, tint = [null, "g", C.orange, C.blue][n];
      g.rect(x - 1, y - 1, 28, 34, NONE);
      g.rect(x, y, 26, 32, C.white);
      const f = (c) => tint === null ? c : tint === "g" ? grey3(lum(c)) : mix(c, tint, 0.5);
      g.rect(x + 2, y + 2, 22, 28, (u, v) => f(mix([16767464, 13232383][(u + v >> 2) % 2], 16777215, 0.2)));
      const cx = x + 13, cy = y + 15, h = [0, 1, -1, 0][n];
      g.disc(cx, cy + 14, 8, f(C.red));
      g.disc(cx, cy, 7, f(C.skin));
      g.rect(cx - 7, cy - 8, 14, 4, f(C.brown));
      for (const s of [-1, 1]) {
        if (n === 1 && s < 0) g.rect(cx - 5, cy - 1, 4, 1, 1118481);
        else if (n === 3) g.rect(cx + s * 3 - 2, cy - 3, 4, 4, 1118481);
        else g.rect(cx + s * 3 - 1, cy - 2 + h, 2, 2, 1118481);
      }
      if (n === 2) {
        g.rect(cx - 2, cy + 3, 5, 2, 1118481);
        g.rect(cx - 1, cy + 5, 3, 3, f(C.pink));
      } else if (n === 0) g.rect(cx - 3, cy + 3, 6, 1, 1118481);
      else g.disc(cx, cy + 4, 1.8, 1118481);
    });
  }),
  shots("dimmer-switch", "The dimmer", "brightness-and-contrast", 0.3, (g, t, k) => {
    const q = sin((t - 0.3) * 2.3), v = 1 + 0.72 * q;
    g.word((x, y2) => mix(g.ink, times(picture(x, y2), v), k));
    if (k < 0.8) return;
    const y = 19 - q * 10;
    g.rect(94, 0, 18, 40, NONE);
    g.rect(95, 0, 16, 40, 14606046);
    g.rect(102, 5, 2, 30, 5592405);
    for (let n = 0; n < 7; n++) g.rect(107, 6 + n * 4.5, 2, 1, 6 + n * 4.5 > y ? C.orange : 11184810);
    g.rect(98, y - 2, 10, 5, 3355443);
    g.rect(98, y - 2, 10, 1, 8947848);
    g.rect(108, y - 2, 8, 5, NONE);
    g.rect(107, y - 1, 9, 4, C.skin);
    g.rect(106, y - 1, 2, 2, C.pink);
  }),
  shots("who-is-there", "Who is there?", "fix-dark-photo", 0.5, (g, t, k) => {
    const lit = t > 3.7 ? 1 : 0, x0 = t < 2.4 ? 20 + sin((t - 0.5) * 2.6) * 26 + (t - 0.5) * 22 : 62, y0 = t < 2.4 ? 19 + Math.cos(t * 3) * 7 : 25;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) < 0 && dither(x, y, k)) {
      const d = Math.hypot(x - x0, y - y0);
      g.dot(x, y, lit || d < 12 ? mix(7031416, 5519455, +((x >> 3) % 2)) : 526348);
    }
    g.word((x, y) => {
      const d = Math.hypot(x - x0, y - y0);
      return mix(g.ink, lit ? 16771504 : d < 12 ? 16773828 : d < 14 ? 6971466 : 1381661, k);
    });
    if (k < 0.8) return;
    const see = lit || t > 2.2, j = lit ? Math.max(0, sin((t - 3.7) * 9)) * 6 * (t < 4.05 ? 1 : 0) : 0;
    if (see) g.sprite(["o......o", "oo....oo", "oooooooo", "ogoooogo", "oookkooo", ".oooooo.", ".oooooo.", "oooooooo", "oo.oo.oo"], 54, 21 - j, { o: lit ? C.orange : 10246692, g: C.leaf, k: C.pink }, { edge: true, scale: 2 });
    else for (const s of [56, 66]) if (frameOf(t, 3) % 5) g.rect(s, 27, 3, 2, C.leaf);
    if (lit && t < 4.3) for (const [x, y] of [[48, 16], [76, 16], [62, 12]]) g.rect(x, y, 2, 4, C.gold);
  }),
  shots("white-as-snow", "White as snow", "white-balance", 0.8, (g, t, k) => {
    const ok = over(t, 3.3, 3.9), p = sin((t - 0.7) * 2.4) * (1 - ok), cast = p > 0 ? 16754720 : 3837183, c = mix(C.white, cast, Math.abs(p) * 0.75), d = mix(12897492, cast, Math.abs(p) * 0.75);
    low(g, k, 0.5, (x, y) => mix(g.ink, mix(y < 22 + sin(x * 0.3) * 1.4 ? C.white : 13624562, cast, Math.abs(p) * 0.6), k));
    if (k < 0.9) return;
    const n = frameOf(t, 3) % 2;
    g.sprite(["...........w.w..", "..wwwwwwwwwwwww.", ".wwwwwwwwwwwkwww", "wwwwwwwwwwwwwwwk", "wwwwwwwwwwwwwwd.", "wwwwwwwwwwwww...", "www.dww..wwd....", "ww...ww..ww....."], 34, 3 + n, { w: c, d, k: C.black }, { edge: true, scale: 2 });
    for (let q = 0; q < 14; q++) {
      const f = (t * 0.35 + rnd(q)) % 1;
      g.dot(rnd(q, 2) * W + sin(f * 6 + q) * 3, f * 20, c);
    }
    if (ok > 0.9) tick(g, 78, 3);
  }),
  shots("grey-parrot", "The grey parrot", "saturation-and-vibrance", 0.75, (g, t, k) => {
    const q = over(t, 1.4, 3.4), m = (c) => mix(grey3(lum(c)), c, q);
    low(g, k, 0.52);
    if (k < 0.9) return;
    const b = Math.abs(sin(t * 6)) * 2 * q, f = q > 0.9 && frameOf(t, 9) % 2;
    for (const x of [42]) g.sprite(["...rrrr....", "..rrrwrr...", "..rrwkwyy..", "..rrrwwyyy.", "..rrrrr.y..", ".rrggrrr...", ".rbggrrr...", ".bbbgrrr...", ".bbbrrr....", "..bbrr.....", "..bb.y....."].map((r) => r), x + 6, -b, { r: m(C.red), b: m(C.blue), g: m(C.gold), y: m(C.orange), w: C.white, k: C.black }, { edge: true, scale: 1.7 });
    if (f) for (const s of [-1, 1]) for (let n = 0; n < 3; n++) g.rect(57 + s * (14 + n * 4), 9 + n * 2 - b, 5, 3, m([C.blue, C.gold, C.red][n]));
    if (q > 0.3) for (let n = 0; n < 5; n++) {
      const x = 57 + sin(n * 2.4 + t) * 34 * q, y = 4 + (n * 7 + t * 8) % 14;
      g.rect(x, y, 2, 3, m([C.red, C.blue, C.gold, C.green, C.violet][n]));
    }
  }),
  shots("new-paint-job", "A new paint job", "change-color-in-photo", 0.45, (g, t, k) => {
    low(g, k, 0.52);
    if (k < 0.9) return;
    const cols = [C.red, C.blue, C.gold, C.violet], x = -26 + (t - 0.8) / 4.4 * 160;
    for (const [n, a] of [30, 58, 86].entries()) {
      g.rect(a - 1, 0, 6, 19, NONE);
      g.rect(a, 0, 4, 19, n % 2 ? 9080726 : 7238522);
      for (let q = 0; q < 5; q++) if (Math.abs(x + 13 - a) < 20) g.dot(a - 3 + rnd(q, frameOf(t)) * 10, 4 + rnd(frameOf(t), q) * 13, cols[n + 1]);
    }
    const at = (u) => cols[x + u < 32 ? 0 : x + u < 60 ? 1 : x + u < 88 ? 2 : 3];
    const car = ["......bbbbbbb......", ".....bwwbbwwwb.....", "....bwwwbbwwwwb....", ".bbbbbbbbbbbbbbbbb.", "bbbbbbbbbbbbbbbbbby", "bbbbbbbbbbbbbbbbbbb", ".bkkkbbbbbbbbbkkkb.", "..kgk.........kgk..", "...k...........k..."];
    car.forEach((r, j) => [...r].forEach((q, i) => {
      if (q !== ".") g.rect(x + i * 1.5 - 1, 5 + j * 1.5 - 1, 4, 4, NONE);
    }));
    car.forEach((r, j) => [...r].forEach((q, i) => {
      if (q !== ".") g.rect(x + i * 1.5, 5 + j * 1.5, 2, 2, q === "b" ? at(i * 1.5) : q === "w" ? C.sky : q === "k" ? 1118481 : q === "g" ? C.grey : C.white);
    }));
  }),
  shots("ride-the-curve", "Ride the curve", "curves-and-levels", 0.5, (g, t, k) => {
    const b = sin(t * 1.7) * 0.75, f = (u2) => 35 - (u2 + b * u2 * (1 - u2) * 2.2) * 25;
    show(g, k, (x2, y2) => {
      const c = picture(x2, y2);
      return times(c, (1 + b * (1 - lum(c)) * 1.3) * (y2 > f(x2 / W) ? 0.8 : 1.1));
    });
    if (k < 0.6) return;
    for (let x2 = 0; x2 < W; x2++) {
      g.rect(x2, f(x2 / W) - 2, 1, 5, NONE);
      g.rect(x2, f(x2 / W) - 1, 1, 2, C.orange);
    }
    for (const u2 of [0, 0.5, 1]) {
      g.disc(u2 * W, f(u2), 3, NONE);
      g.disc(u2 * W, f(u2), 2, C.white);
    }
    const u = t * 0.34 % 1, x = u * W, y = f(u) - 2, s = (f(u + 0.02) - f(u - 0.02)) / 4.6;
    for (const e of [1, 0]) {
      const c = (q) => e ? NONE : q;
      for (let n = -5; n <= 5; n++) g.rect(x + n - e, y - 1 + n * s - e, 1 + e * 2, 2 + e, c(C.red));
      g.rect(x - 2 - e, y - 6 - e, 2 + e * 2, 5 + e, c(C.blue));
      g.rect(x + 1 - e, y - 5 - e, 2 + e * 2, 4 + e, c(C.blue));
      g.rect(x - 2 - e, y - 10 - e, 5 + e * 2, 5 + e, c(C.leaf));
      g.rect(x - 5 - e, y - 10 - e, 11 + e * 2, 1 + e * 2, c(C.skin));
      g.disc(x + 1, y - 12, 2.2 + e, c(C.skin));
    }
  }),
  shots("one-red-balloon", "One red balloon", "color-splash", 0.5, (g, t, k) => {
    show(g, k, (x2, y2) => grey3(lum(picture(x2, y2))));
    if (k < 0.7) return;
    const p = clamp((t - 0.7) / 4.5), x = 24 + p * 66 + sin(t * 2.2) * 5, y = 46 - p * 66;
    for (let n = 0; n < 18; n++) g.rect(x + sin(t * 3 + n * 0.4) * 1.6 - 1, y + 11 + n, 3, 1, NONE);
    for (let n = 0; n < 18; n++) g.dot(x + sin(t * 3 + n * 0.4) * 1.6, y + 11 + n, C.white);
    g.disc(x, y, 10, NONE);
    g.disc(x, y + 2, 9, NONE);
    g.disc(x, y, 9, C.red);
    g.disc(x, y + 2, 8, C.red);
    g.rect(x - 2, y + 10, 4, 2, C.wine);
    g.disc(x - 3.5, y - 3.5, 2, 16757683);
  }),
  shots("howl", "Howl in two inks", "duotone-image", 0.5, (g, t, k) => {
    const h = Math.floor((t - 0.4) / 1.4), [a, b] = [[2759262, 16752717], [736591, 16748464], [4853546, 16769126], [1194527, 10216447]][(h % 4 + 4) % 4], up = 34 - back(clamp((t - 0.5) / 1)) * 20;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) < 0 && dither(x, y, k)) g.dot(x, y, Math.hypot(x - 58, y - up) < 15 ? b : rnd(x, y) > 0.985 ? b : a);
    g.word((x, y) => mix(g.ink, Math.hypot(x - 58, y - up) < 15 ? mix(b, a, 0.18) : mix(a, b, 0.14), k));
    if (k < 0.9) return;
    const n = t > 1.9 && sin(t * 5) > -0.3;
    const wolf = n ? [".............aa.", "............aaa.", "....a......aaa..", "....aa...aaaa...", "....aaaaaaaa....", ".....aaaaaa.....", "....aaaaaaa.....", "...aaaaaaaa.....", "..aaaaaaaaa.....", ".aaaaaaaaaa.....", ".aaaaaaa.aa.....", "aaaaaaaa.aa.....", "aaa.aaaa.aaa...."] : ["................", ".......a..a.....", ".......aaaa.....", ".......aabaaa...", ".......aaaaaaa..", "......aaaaaa....", "....aaaaaaa.....", "...aaaaaaaa.....", "..aaaaaaaaa.....", ".aaaaaaaaaa.....", ".aaaaaaa.aa.....", "aaaaaaaa.aa.....", "aaa.aaaa.aaa...."];
    for (const [u, v] of [[-1, 0], [1, 0], [0, -1]]) g.sprite(wolf, 44 + u, 14 + v, { a: b, b }, { scale: 2 });
    g.sprite(wolf, 44, 14, { a, b }, { scale: 2 });
    if (n) for (let r = 0; r < 3; r++) {
      const q = (t * 1.4 + r / 3) % 1 * 12;
      g.rect(76 + q, 12 - q * 0.8, 2, 2, b);
    }
  }),
  shots("fish-bones", "Fish bones", "invert-image-colors", 0.5, (g, t, k) => {
    const at = (0.5 - 0.5 * Math.cos(clamp((t - 0.9) / 4) * TAU)) * (W + 6) - 3;
    back_(g, k, 0.85);
    if (k < 0.6) return;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x - 56) / 33, v = (y - 20) / 13, tl = x > 84 && x < 104 && Math.abs(y - 20) < (x - 84) * 0.75 + 1 - (x > 97 && Math.abs(y - 20) < (x - 97) * 1.2 ? 99 : 0), body = u * u + v * v < 1;
      if (!body && !tl) continue;
      const eye = Math.hypot(x - 34, y - 16), xr = x < at;
      let c;
      if (xr) {
        const spine = Math.abs(y - 20) < 1 && x > 40 && x < 98, rib = body && x > 44 && x < 84 && (x + Math.floor(Math.abs(y - 20) * 0.5)) % 6 < 2 && Math.abs(v) < 0.72, skull = Math.hypot(x - 35, (y - 20) * 1.1) < 10 && eye > 2.6, fan = tl && Math.abs(Math.abs(y - 20) - (x - 84) * 0.5) < 1;
        c = spine || rib || skull || fan ? 15137791 : 798533;
      } else c = eye < 1.4 ? 1118481 : eye < 3 ? C.white : (x + (y % 6 < 3 ? 3 : 0)) % 6 < 1 && x > 42 ? mix(C.orange, 8006912, 0.35) : y > 25 ? mix(C.orange, C.gold, 0.6) : C.orange;
      g.dot(x, y, c);
    }
    if (at > 0 && at < W) {
      g.rect(at - 1, 0, 4, H, NONE);
      g.rect(at, 0, 2, H, C.leaf);
    }
  }),
  shots("stencil", "A stencil and a spray can", "posterize-and-threshold", 0.62, (g, t, k) => {
    const lay = [C.gold, C.red, 1710618], n = clamp((t - 0.7) / 1.25) + clamp((t - 1.95) / 1.05) + clamp((t - 3) / 1.05), i = Math.min(2, Math.floor(n)), f = n - i, end = over(t, 4.9, 5.6), x0 = (i % 2 ? 1 - f : f) * (W + 14) - 7;
    g.word((x, y) => {
      const l = lum(picture(x, y));
      let c = g.ink;
      for (let q = 0; q <= i; q++) {
        const done = q < i || (i % 2 ? x > x0 : x < x0) || n >= 3;
        if (done && (q === 0 || q === 1 && l < 0.62 || q === 2 && l < 0.5 && (x + y) % 3)) c = lay[q];
      }
      return dither(x, y, end) ? g.ink : c;
    });
    if (t > 0.7 && n < 3) {
      const y = 13 + sin(t * 11) * 9;
      for (let q = 0; q < 26; q++) {
        const r = rnd(q, frameOf(t));
        g.dot(x0 + 2 + (rnd(frameOf(t), q) - 0.5) * 14 * r, y - 1 + (rnd(q, frameOf(t) + 7) - 0.5) * 14 * r, lay[i]);
      }
      g.sprite(["..kk..", "..kk..", ".gggg.", "cccccc", "cwcccc", "cwcccc", "cwcccc", "cccccc", "cccccc"], x0 + 6, y - 1, { k: C.grey, g: C.white, c: i === 2 ? 4473924 : lay[i], w: C.white }, { edge: true, scale: 1.6 });
    }
  }),
  shots("hold-still", "Hold still", "sepia-and-vintage-photo", 0.7, (g, t, k) => {
    const f = t - 2.3, old = f > 0 ? 1 - over(t, 4.9, 5.7) : 0;
    g.word((x, y) => dither(x, y, old) ? mix(3875858, 15784366, lum(picture(x, y))) : g.ink);
    if (t > 0.4 && t < 5.4) {
      const y = 44 * (1 - back(clamp((t - 0.4) / 0.5))) + over(t, 4.7, 5.3) * 46;
      for (const s of [-1, 1]) {
        g.line(97, y + 20, 97 + s * 9, y + 42, NONE, 4);
        g.line(97, y + 20, 97 + s * 9, y + 42, C.brown, 2);
      }
      g.rect(85, y + 5, 27, 17, NONE);
      g.rect(92, y + 6, 19, 14, 7028509);
      g.rect(92, y + 6, 19, 1, C.tan);
      for (let q = 0; q < 3; q++) g.rect(89 + q, y + 8, 1, 10, q % 2 ? 1118481 : 4473924);
      g.disc(88, y + 13, 3.6, C.gold);
      g.disc(88, y + 13, 2.2, f > 0 && f < 0.2 ? C.white : 1845818);
      g.rect(105, y - 2, 2, 8, C.grey);
      g.rect(99, y - 4, 14, 3, C.grey);
      if (f > 0 && f < 1.2) for (let q = 0; q < 6; q++) {
        const r = 3 + f * 5 + rnd(q) * 2;
        if (!dither(q * 3, q, f - 0.5)) g.disc(100 + q * 2.2 + sin(q * 3) * 4, y - 4 - f * 14 - rnd(q, 2) * 5, r * (1 - f * 0.4), mix(C.white, page(g), clamp(f * 0.7)));
      }
    }
    if (f > 0 && f < 0.22) {
      g.word(C.white);
      g.disc(106, 2, 16, 16774857);
    }
    if (old > 0.5) for (let i = 0; i < 4; i++) {
      const q = frameOf(t, 7) + i * 31;
      g.rect(rnd(q, 1) * 80, rnd(q, 2) * H, 1, 1 + rnd(q, 3) * 4, 16774365);
    }
  }),
  shots("binoculars", "Eyes to the middle", "vignette-photo", 0.5, (g, t, k) => {
    const x = 58 + sin((t - 0.6) * 1.25) * 34 * k, y = 20 + sin(t * 2.6) * 2.5, r = 17;
    for (let v = 0; v < H; v++) for (let u = 0; u < W; u++) {
      const d = Math.min(Math.hypot(u - x + 13, v - y), Math.hypot(u - x - 13, v - y));
      if (d < r && dither(u, v, k)) {
        g.dot(u, v, d > r - 1.5 ? 1118481 : mix(picture(u, v), 0, clamp((d - 9) / 12) * 0.8));
      } else if (letterAt(u, v) >= 0) g.dot(u, v, mix(g.ink, 1776411, k * (g.dark ? 0.75 : 0)));
    }
    if (k > 0.9) {
      const bx = 60, by = 11;
      if (Math.abs(bx - x) < 30) {
        const n = frameOf(t, 6) % 2;
        for (const [i, j] of [[-3, n ? -2 : 1], [-2, n ? -1 : 0], [-1, 0], [0, 0], [1, 0], [2, n ? -1 : 0], [3, n ? -2 : 1]]) g.rect(bx + i, by + j, 1, 2, 1118481);
      }
    }
  }),
  shots("breath-on-the-glass", "Breath on the glass", "blur-photo", 0.75, (g, t, k) => {
    const path = SMILE, n = clamp((t - 1) / 2.6) * (path.length - 1), when = wiped(), clean = (x, y) => when[y * W + x] <= n;
    const fog = k * (1 - over(t, 4.6, 5.3));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const l = letterAt(x, y) >= 0, wipe = clean(x, y), f = fog * (0.9 - 0.2 * rnd(x >> 1, y >> 1));
      if (l) g.dot(x, y, mix(g.ink, wipe ? picture(x, y) : mix(picture(x, y), 14674158, f * 0.8), k));
      else if (dither(x, y, fog)) g.dot(x, y, wipe ? picture(x, y) : 13227742);
    }
    const i = Math.min(path.length - 1, Math.ceil(n)), [a, b] = path[i];
    if (n > 0 && n < path.length - 1 && a >= 0) {
      g.rect(a - 2, b, 7, 14, NONE);
      g.rect(a - 1, b, 4, 14, C.skin);
      g.rect(a, b, 2, 2, C.pink);
    }
    for (let q = 0; q < 5; q++) {
      const y = (t * 0.25 + rnd(q)) % 1 * 50;
      if (fog > 0.7) g.rect(12 + q * 23, y, 1, 3, C.white);
    }
  }),
  shots("toy-town", "Toy town", "tilt-shift-photo", 0.55, (g, t, k) => {
    low(g, k, 0.52, (x, y) => mix(g.ink, y < 22 ? C.leaf : 5916210, k));
    if (k < 0.9) return;
    for (const [x, c, h] of [[6, C.red, 7], [19, C.gold, 9], [35, C.blue, 6]]) {
      g.rect(x - 1, 18 - h - 4, 12, h + 5, NONE);
      g.rect(x, 19 - h, 10, h, C.white);
      for (let q = 0; q < 4; q++) g.rect(x + q, 18 - h - q, 10 - q * 2, 1, c);
      g.rect(x + 2, 21 - h, 2, 2, C.sky);
      g.rect(x + 6, 15, 2, 4, c);
    }
    const grab = over(t, 1.6, 2.3), lift = over(t, 2.5, 3.1) * (1 - over(t, 4.2, 4.8)), hx = 66 + over(t, 3.1, 4.1) * 13, up = lift * 9 + (1 - grab) * 26 + over(t, 4.9, 5.4) * 26, held = t > 2.5 && t < 4.8, cx = held ? hx : t < 2.5 ? 66 : 79, cy = held ? 14 - lift * 9 : 14;
    g.sprite(["..rrrr...", ".rwwrwr..", "rrrrrrrr.", "rrrrrrrry", ".k....k.."], cx - 5, cy, { r: C.red, w: C.sky, k: 1118481, y: C.gold }, { edge: true });
    g.rect(hx - 4, 9 - up - 20, 14, 20, NONE);
    g.rect(hx - 6, 1 - up, 6, 15, NONE);
    g.rect(hx + 3, 1 - up, 7, 15, NONE);
    g.rect(hx - 3, 9 - up - 24, 12, 20, C.skin);
    g.rect(hx - 3, -16 - up, 12, 14, C.blue);
    g.rect(hx - 5, 2 - up, 4, 13, C.skin);
    g.rect(hx + 4, 2 - up, 5, 13, C.skin);
    g.rect(hx - 4, 12 - up, 2, 2, C.pink);
  }),
  shots("block-by-block", "Block by block", "pixelate-image", 0.75, (g, t, k) => {
    if (k <= 0) return g.word();
    const col = (x, y) => mix(picture((x >> 3) * 8 + 4, y * 8 + 4), 16777215, ((x >> 3) + y) % 2 ? 0.1 : 0);
    for (let r = 0; r < 5; r++) WORD.forEach((w, i) => {
      for (let c = 0; c < w.w / 8; c++) {
        if (!(w.rows[r][c] === "#")) continue;
        const n = (4 - r) * 0.5 + i * 0.09 + c * 0.03, off = into(clamp((t - 0.35 - (4 - r) * 0.05 - c * 0.03) / 0.5)), f = clamp((t - 1.25 - n * 0.8) / 0.3), y = f < 1 ? off < 1 && t < 1.2 ? r * 8 + off * 46 : r * 8 - 46 * (1 - f * f) : r * 8 - Math.abs(sin(clamp((t - 1.55 - n * 0.8) / 0.25) * Math.PI)) * 1.5;
        if (y > H || y < -8) continue;
        const x = w.x + c * 8, z = 1 - over(t, 5, 5.7), cc = col(x, r);
        g.rect(x, y, 8, 8, (u, v) => {
          const e = u === Math.floor(x) || v === Math.floor(y), s = u === Math.floor(x) + 7 || v === Math.floor(y) + 7;
          return dither(u, v, t < 1.2 ? k : z) ? mix(cc, e ? 16777215 : 0, e || s ? 0.28 : 0) : g.ink;
        });
      }
    });
  }),
  shots("sharpened", "Sharpened", "sharpen-photo", 0.5, (g, t, k) => {
    back_(g, k, 0.82);
    if (k < 0.6) return;
    const go = during(t, 1.3, 4.1, 0.2), len = 74 - clamp((t - 1.3) / 2.8) * 22, tip = 40 + (go ? sin(t * 20) * 0.8 : 0) + over(t, 4.3, 4.8) * 16, y = 20, come = (1 - back(clamp((t - 0.4) / 0.5))) * 80 + into(clamp((t - 5) / 0.4)) * 90;
    const px = tip + come, roll = Math.floor(t * 14 * go);
    g.rect(px + 9, y - 6, len - 8, 12, NONE);
    for (let v = -5; v < 5; v++) {
      const b = (v + roll + 50) % 5;
      g.rect(px + 10, y + v, len - 18, 1, b < 1 ? 14260736 : b < 3 ? C.gold : 16769146);
    }
    g.rect(px + len - 8, y - 5, 4, 10, C.grey);
    g.rect(px + len - 4, y - 5, 6, 10, C.pink);
    for (let u = 0; u < 11; u++) {
      const h = u * 0.5;
      g.rect(px + u - 1, y - h - 1, 1, h * 2 + 2, NONE);
      g.rect(px + u, y - h, 1, Math.max(1, h * 2), u < 4 ? 2236962 : 15779990);
    }
    if (t < 4.4) {
      const sx = 38 - into(clamp((t - 4.2) / 0.2)) * 0;
      g.rect(sx - 4, y - 10, 22, 20, NONE);
      g.rect(sx - 3, y - 9, 20, 18, C.red);
      g.rect(sx - 3, y - 9, 20, 2, 16743034);
      g.line(sx + 1, y - 5, sx + 13, y + 3, C.grey, 3);
      g.disc(sx + 7, y - 1, 1.4, 3355443);
    }
    if (go) for (let n = 0; n < 7; n++) {
      const f = (t * 0.9 + n / 7) % 1, x = 34 - f * 26 + sin(n * 5) * 4, Y = 10 + f * f * 32 - sin(f * 3) * 6;
      for (let a = 0; a < 7; a++) g.dot(x + Math.cos(a * 0.8 + t * 8 + n) * 2.6, Y + sin(a * 0.8 + t * 8 + n) * 2, a % 3 ? 15779990 : C.gold);
    }
    if (t > 4.4 && t < 5) for (const [a, b] of [[-5, -5], [-7, 0], [-5, 5]]) g.rect(tip + a, y + b, 2, 1, C.white);
  }),
  shots("hoovered-up", "The grain is hoovered up", "remove-grain-from-photo", 0.5, (g, t, k) => {
    const at = clamp((t - 0.9) / 3.7) * (W + 30) - 8 + sin(t * 9) * 3, f = frameOf(t, 9);
    g.word((x, y) => mix(g.ink, picture(x, y), k));
    for (let n = 0; n < 420; n++) {
      let x = rnd(n) * W, y = rnd(n, 2) * H;
      if (letterAt(x, y) < 0) continue;
      const d = x - at;
      if (d < 0) continue;
      if (d < 16) {
        const p = 1 - d / 16;
        x -= d * p;
        y += (33 - y) * p;
      }
      if (dither(n, n >> 3, k)) g.rect(x, y, 1, 1, [2236962, 15658734, C.brown][(n + f) % 3]);
    }
    if (t > 0.8 && k > 0.5) {
      g.line(at - 2, 32, at - 20, -4, NONE, 6);
      g.line(at - 2, 32, at - 20, -4, 10133670, 3);
      g.rect(at - 10, 30, 17, 9, NONE);
      g.rect(at - 9, 31, 15, 7, C.violet);
      g.rect(at - 9, 31, 15, 2, 12166399);
      g.rect(at - 9, 37, 15, 1, 2236962);
    }
  }),
  shots("the-fog-lifts", "The fog lifts", "remove-haze-from-photo", 0.7, (g, t, k) => {
    const p = over(t, 1.2, 3.6), by = 24 - over(t, 1.4, 5) * 14 + sin(t * 2), bx = 62 + sin(t) * 3;
    g.word((x, y) => mix(g.ink, picture(x, y), k));
    if (k > 0.5) {
      g.disc(bx, by - 4, 10, NONE);
      g.rect(bx - 4, by + 5, 8, 11, NONE);
      for (let v = -13; v < 7; v++) {
        const w = v < 0 ? Math.sqrt(Math.max(0, 81 - (v + 4) ** 2)) : 8 - v;
        for (let u = -Math.floor(w); u <= w; u++) g.dot(bx + u, by + v, Math.floor((u / Math.max(1, w) + 1) * 2.5) % 2 ? C.gold : C.red);
      }
      g.dot(bx - 2, by + 8, C.brown);
      g.dot(bx + 2, by + 8, C.brown);
      g.rect(bx - 3, by + 10, 6, 5, C.brown);
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const f = k * (1.15 - p * 1.5 + 0.25 * sin(x * 0.09 + t * 1.8 + y * 0.15) + (y / H - 0.5) * p * 0.5);
      if (dither(x, y, clamp(f))) g.dot(x, y, letterAt(x, y) >= 0 ? 15002350 : g.dark ? 4870230 : 15659764);
    }
  }),
  shots("spa-day", "Spa day", "smooth-skin", 0.75, (g, t, k) => {
    back_(g, k, 0.75);
    const p = back(clamp((t - 0.4) / 0.5)) * (1 - over(t, 5, 5.5)), x = 58, y = 20 + (1 - p) * 40, gone = over(t, 2.3, 3.2);
    if (p < 0.02) return;
    g.disc(x, y, 20, NONE);
    g.disc(x, y, 19, C.pink);
    g.disc(x, y + 1, 16, C.skin);
    for (let v = -18; v < -9; v++) g.rect(x - 15 + Math.max(0, -v - 13) * 2, y + v, 30 - Math.max(0, -v - 13) * 4, 1, v & 3 ? C.white : 14279404);
    for (const [a, b] of [[-9, 6], [-4, -5], [8, 7], [5, -6], [0, 4], [11, 0], [-12, 0]]) if (gone < 0.99) g.disc(x + a, y + b, 1.5 * (1 - gone), C.red);
    for (const [n, s] of [[0, -1], [1, 1]]) {
      const f = into(clamp((t - 1.3 - n * 0.3) / 0.3));
      if (t > 1.3 + n * 0.3) {
        const cy = y - 1 - (1 - f) * 28;
        g.disc(x + s * 6.5, cy, 5, C.green);
        g.disc(x + s * 6.5, cy, 3.9, 14218680);
        for (let a = 0; a < 5; a++) g.dot(x + s * 6.5 + Math.cos(a * 1.26) * 2, cy + sin(a * 1.26) * 2, C.leaf);
      } else g.rect(x + s * 6.5 - 1, y - 2, 2, 3, 1118481);
    }
    const sm = gone > 0.5;
    g.rect(x - 4, y + 9, 8, 1, C.wine);
    if (sm) {
      g.dot(x - 5, y + 8, C.wine);
      g.dot(x + 4, y + 8, C.wine);
      for (let n = 0; n < 4; n++) {
        const f = (t * 0.8 + n / 4) % 1;
        const a = n * 1.7 + 0.5;
        g.rect(x + Math.cos(a) * 25, y + sin(a) * 14, f < 0.5 ? 3 : 1, 1, C.gold);
        g.rect(x + Math.cos(a) * 25 + 1, y + sin(a) * 14 - 1, 1, f < 0.5 ? 3 : 1, C.gold);
      }
    }
  }),
  shots("at-the-pictures", "At the pictures", "film-grain-and-old-film", 0.5, (g, t, k) => {
    const f = frameOf(t, 10), on2 = t > 1 && t < 5.2, fl = on2 ? 0.8 + rnd(f) * 0.25 : 0.22;
    for (let y = 0; y < H; y++) for (let x = 24; x < W; x++) if (letterAt(x, y) < 0 && on2 && Math.abs(y - 20) < (x - 20) * 0.32 && dither(x, y, 0.4 + rnd(f, 3) * 0.1)) g.dot(x, y, g.dark ? 5919808 : 16246702);
    g.word((x, y) => {
      const lit = on2 && x > 42;
      const jump = rnd(f, 5) < 0.12 ? 3 : 0;
      return mix(g.ink, lit ? times(mix(2759696, 16049085, lum(picture(x, clamp((y + jump) / H) * H))), fl * (rnd(x + f, y) < 0.06 ? 0.6 : 1.05)) : mix(g.ink, g.faint, 0.8), k);
    });
    if (on2) for (let i = 0; i < 3; i++) g.rect(46 + rnd(f, i) * 68, rnd(i, f) * H, 1, 3 + rnd(f + 9, i) * 6, 16774365);
    if (k < 0.7) return;
    g.rect(0, 13, 24, 27, NONE);
    for (const [x, y, d] of [[7, 7, 1], [18, 8, -1]]) {
      g.disc(x, y, 7, NONE);
      g.disc(x, y, 6, 9278619);
      for (let q = 0; q < 3; q++) {
        const a = t * 5 * d + q * TAU / 3;
        g.disc(x + Math.cos(a) * 3.2, y + sin(a) * 3.2, 1.4, 2237994);
      }
    }
    g.rect(1, 15, 18, 12, 3883078);
    g.rect(1, 15, 18, 1, 8028295);
    g.rect(19, 17, 5, 7, on2 ? C.gold : 7172728);
    g.rect(4, 19, 5, 4, C.red);
    g.rect(8, 27, 3, 12, 3883078);
    g.rect(3, 38, 13, 2, 3883078);
  }),
  shots("thump-the-telly", "Thump the telly", "glitch-photo", 0.75, (g, t, k) => {
    back_(g, k, 0.8);
    const hitAt = 3, j = t > hitAt && t < 3.4 ? sin((t - hitAt) * 40) * 2 : 0, p = back(clamp((t - 0.35) / 0.5)) * (1 - over(t, 5.1, 5.6)), y0 = (1 - p) * 44 + j, bad = t < hitAt, f = frameOf(t, 12);
    if (p < 0.03) return;
    for (const s of [-1, 1]) {
      g.line(58, y0 + 8, 58 + s * 13, y0 - 2, NONE, 4);
      g.line(58, y0 + 8, 58 + s * 13, y0 - 2, C.grey);
    }
    g.rect(27, y0 + 6, 63, 33, NONE);
    g.rect(28, y0 + 7, 61, 29, 8014374);
    g.rect(28, y0 + 7, 61, 2, C.tan);
    g.rect(32, y0 + 36, 4, 4, C.brown);
    g.rect(81, y0 + 36, 4, 4, C.brown);
    g.rect(32, y0 + 10, 42, 23, (x, y) => {
      const u = (x - 32) / 42, v = (y - y0 - 10) / 23, r = Math.floor(v * 7);
      if (!bad) return photo(u, v, t);
      return rnd(r, f) < 0.4 ? grey3(rnd(x + f * 7, Math.floor(y))) : photo((u + rnd(f, r) * 0.6) % 1, v, t);
    });
    g.disc(81, y0 + 15, 3, 2236962);
    g.rect(81, y0 + 13, 1, 3, C.white);
    g.disc(81, y0 + 23, 3, 2236962);
    for (let q = 0; q < 3; q++) g.rect(78, y0 + 28 + q * 2, 7, 1, 3810322);
    if (t > 2.2 && t < 3.6) {
      const h = t < hitAt ? -10 - sin(clamp((t - 2.2) / 0.8) * Math.PI) * 8 + into(clamp((t - 2.75) / 0.25)) * 14 : 4 - over(t, 3.1, 3.6) * 30;
      g.sprite(["bbb.....", "bbbffff.", "bbffffff", "bbffffff", "bbbfffff", "..ffffff"], 74, h - 3, { b: C.blue, f: C.skin }, { edge: true, scale: 1.7 });
      if (t > hitAt && t < 3.25) for (const [a, b] of [[70, 2], [96, 2], [98, 10]]) g.rect(a, b, 3, 3, C.gold);
    }
  }),
  shots("pencilled-in", "Pencilled in", "photo-to-sketch", 0.4, (g, t, k) => {
    const at = clamp((t - 0.5) / 3.8) * (W + 30);
    show(g, k, (x, y) => {
      const edge2 = letterAt(x - 1, y) < 0 || letterAt(x + 1, y) < 0 || letterAt(x, y - 1) < 0 || letterAt(x, y + 1) < 0, on2 = x + y * 0.6 < at;
      return !on2 ? picture(x, y) : edge2 ? 3355443 : (x + y) % 4 === 0 && lum(picture(x, y)) < 0.6 ? 7829367 : 16448250;
    });
  }),
  shots("saturday-morning", "Saturday morning", "cartoonize-photo", 0.5, (g, t, k) => {
    const beat2 = t * 7, cols = [C.red, C.gold, C.sky, C.leaf, C.pink];
    WORD.forEach((w, i) => {
      const b = Math.abs(sin(beat2 / 2 + i * 0.8)) * 5 * k, s = 1 - 0.32 * k, foot2 = 33 - b + (1 - k) * 7, x = w.x + w.w / 2, y = foot2 - H * s, c = mix(g.ink, cols[i], k);
      if (k > 0.9) for (const q of [-1, 1]) {
        const X = x + q * 4, F = 38 - Math.max(0, sin(beat2 + i + (q > 0 ? Math.PI : 0))) * 3;
        g.line(X, foot2 - 1, X + q * sin(beat2 + i) * 1.5, F, g.ink);
        g.rect(X - 2 + q, F, 5, 2, i % 2 ? C.orange : C.violet);
      }
      g.letter(i, c, { sy: s, dy: foot2 - H * 1 - 0, foot: 1 });
      if (k < 0.9) return;
      const top = Math.max(0, y) + (i === 3 ? 13 : i === 4 ? 8 : 5);
      for (const q of [-1, 1]) {
        const X = x + q * (i === 3 ? 3 : 4);
        g.disc(X, top, 4.2, 1118481);
        g.disc(X, top, 3.2, C.white);
        const blink = (t * 0.7 + i * 0.37) % 1 > 0.93;
        if (blink) g.rect(X - 3, top - 1, 6, 2, 1118481);
        else g.disc(X + sin(t * 2.4) * 1.4, top + 0.5, 1.6, 1118481);
      }
    });
  }),
  shots("sunflowers", "Broad strokes", "photo-to-oil-painting", 0.8, (g, t, k) => {
    const p = clamp((t - 0.5) / 3.4);
    for (let n = 0; n < 420 * Math.min(1, p * 1.4); n++) {
      const x = rnd(n, 1) * W, y = rnd(n, 2) * H, c = y > 30 ? mix(12092939, 9067024, rnd(n, 4)) : mix(8370352, 6134938, rnd(n, 4));
      if (!dither(n, n >> 3, k)) continue;
      for (let q = 0; q < 7; q++) for (let w = 0; w < 2; w++) if (letterAt(x + q, y + w + (q >> 2)) >= 0) g.dot(x + q, y + w + (q >> 2), c);
    }
    const f = p * 1.4;
    {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) {
        const cx = Math.floor((x + y * 0.5) / 7), cy = Math.floor(y / 3), on2 = rnd(cx, cy) < f && dither(x, y, k);
        g.dot(x, y, on2 ? times(y > 30 ? 12092939 : 7647402, 0.8 + rnd(cy, cx) * 0.4) : g.ink);
      }
    }
    const vase = back(clamp((t - 1.3) / 0.4)) * k;
    if (vase > 0.1) {
      g.rect(47, 40 - 15 * vase, 22, 16, NONE);
      g.rect(48, 41 - 15 * vase, 20, 14, C.orange);
      g.rect(48, 41 - 15 * vase, 20, 5, 16769696);
      g.rect(50, 43 - 15 * vase, 3, 9, 16757865);
    }
    [[58, 9, 7], [44, 15, 6], [72, 15, 6], [50, 5, 5], [67, 5, 5]].forEach(([x, y, r], n) => {
      const q = back(clamp((t - 1.8 - n * 0.35) / 0.35)) * (1 - over(t, 5, 5.5));
      if (q < 0.1) return;
      g.line(x, y, 58 + (x - 58) * 0.3, 27, 4160812, 2);
      for (let a = 0; a < 10; a++) {
        const b = a / 10 * TAU + n;
        g.disc(x + Math.cos(b) * r * q * 0.75, y + sin(b) * r * q * 0.75, 2 * q, a % 2 ? C.gold : 16756736);
      }
      g.disc(x, y, r * 0.5 * q, 7027218);
      g.dot(x - 1, y - 1, 11036718);
    });
  }),
  shots("extra-extra", "Extra, extra!", "halftone-and-dither", 0.65, (g, t, k) => {
    back_(g, k, 0.8);
    const p = clamp((t - 0.4) / 1.3), out6 = into(clamp((t - 5) / 0.5)), z = p * (1 - out6);
    if (z < 0.05) return;
    const a = (1 - ease(p)) * -14 - 0.06, c = Math.cos(a), s = sin(a), y0 = 20 + out6 * 20;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = ((x - 58) * c + (y - y0) * s) / z, v = ((y - y0) * c - (x - 58) * s) / z;
      if (Math.abs(u) > 32 || Math.abs(v) > 21) continue;
      if (Math.abs(u) > 31 || Math.abs(v) > 20) {
        g.dot(x, y, NONE);
        continue;
      }
      const X = Math.floor(u + 31), Y = Math.floor(v + 20);
      let q = 15985880;
      const L2 = letterAt(Math.floor((X - 4) * 116 / 54), Math.floor((Y - 3) * 40 / 15));
      if (Y > 2 && Y < 18 && X > 3 && X < 58 && L2 >= 0) q = 1710618;
      else if (Y === 19) q = 1710618;
      else if (Y > 20 && X > 3 && X < 27 && Y < 38) {
        const l = lum(photo((X - 3) / 24, (Y - 21) / 17));
        q = Math.hypot(X % 3 - 1, Y % 3 - 1) < (1 - l) * 2.4 ? 1710618 : 15985880;
      } else if (Y > 21 && X > 30 && X < 58 && Y % 3 === 0 && !(X === 43 || X === 44)) q = 9078132;
      g.dot(x, y, q);
    }
  }),
  shots("fireflies", "Fireflies", "glow-and-light-leaks", 0.6, (g, t, k) => {
    const B2 = Array.from({ length: 9 }, (_, n) => [58 + sin(t * (0.5 + rnd(n) * 0.5) + n * 2) * 52, 20 + sin(t * (0.8 + rnd(n, 2) * 0.6) + n * 3.1) * 17, clamp(0.55 + 0.6 * sin(t * 3 + n * 1.9))]);
    const lit = (x, y) => B2.reduce((s, [a, b, q]) => s + q * clamp(1 - Math.hypot(x - a, y - b) / 13), 0);
    g.word((x, y) => mix(g.ink, mix(1451066, 16769643, clamp(lit(x, y))), k));
    if (k < 0.5) return;
    for (let x = 0; x < W; x += 2) {
      const h = 4 + rnd(x) * 6;
      g.line(x, H, x + sin(t * 1.5 + x * 0.2) * 1.6, H - h * k, x % 4 ? 2059061 : 2918984);
    }
    for (const [x, y, q] of B2) {
      g.rect(x - 1, y - 1, 4, 4, NONE);
      g.rect(x, y, 2, 2, q > 0.4 ? C.gold : 7035418);
      if (frameOf(t, 16) % 2) {
        g.dot(x - 1, y - 1, C.white);
        g.dot(x + 2, y - 1, C.white);
      }
    }
  }),
  shots("round-and-round", "Down the plughole", "warp-photo", 0.5, (g, t, k) => {
    const a = 1.6 * sin(clamp((t - 0.4) / 5) * TAU) * k;
    bent(g, (x, y) => {
      const dx = x - 58, dy = y - 20, d = Math.hypot(dx, dy), q = a * Math.max(0, 1 - d / 46);
      return [58 + dx * Math.cos(q) - dy * sin(q), 20 + dx * sin(q) + dy * Math.cos(q), mix(g.ink, picture(x, y), k)];
    });
  }),
  shots("ink-butterfly", "Fold it, open it", "mirror-and-kaleidoscope", 0.8, (g, t, k) => {
    back_(g, k, 0.82);
    const come = (1 - back(clamp((t - 0.35) / 0.45))) * 44;
    if (t < 0.35) return;
    const fold = t > 2 && t < 3.6 ? Math.abs(Math.cos(clamp((t - 2) / 1.6) * Math.PI)) : 1, open = t > 2.8, fl = t > 3.7 ? 0.72 + 0.28 * Math.cos((t - 3.7) * 9) : 1, wing = (u, v) => {
      const a = Math.hypot((u - 14) / 14, (v + 7) / 10.5), b = Math.hypot((u - 11) / 10, (v - 9) / 8.5);
      if (a > 1 && b > 1) return null;
      const m = Math.min(a, b);
      return m > 0.84 ? 1710618 : Math.hypot(u - 18, v + 9) < 3 ? C.white : Math.hypot(u - 12, v - 10) < 2.4 ? C.gold : a < 1 ? Math.floor(Math.hypot(u, v) / 4) % 2 ? C.orange : C.pink : C.violet;
    };
    const drops = clamp((t - 0.6) / 1.2);
    for (let y = 0; y < H; y++) for (let x = 20; x < 96; x++) {
      const u = x - 58, v = y - 20 - come;
      if (v < -20) continue;
      const s = u >= 0 ? fold * fl : fl, U = Math.abs(u) / Math.max(0.08, s);
      if (U > 32) continue;
      const paper_ = t < 3.7;
      if (paper_) g.dot(x, y, U > 31 || Math.floor(v) === -20 || y === H - 1 ? 12171705 : u >= 0 ? mix(C.white, 11579568, 1 - s) : C.white);
      const c = wing(U, v);
      if (c !== null && (u < 0 ? rnd(Math.floor(U / 5), Math.floor(v / 5)) < drops : open) && (t < 5.3 || dither(x, y, k * 1.6))) g.dot(x, y, c);
    }
    if (t > 3.7) {
      g.rect(56, 8, 4, 24, NONE);
      g.rect(57, 9, 2, 22, 1710618);
      for (const s of [-1, 1]) {
        g.line(58, 9, 58 + s * 6, 2, g.dark ? C.white : 1710618);
      }
    } else g.rect(58, come, 1, H, 12895428);
  }),
  shots("somewhere-else", "Somewhere else", "remove-green-screen-from-photo", 0.55, (g, t, k) => {
    const n = Math.floor((t - 1.2) / 1.25), at = clamp((t - 1.2) % 1.25 / 0.3) * (W + 4), sc = (m, x2, y2) => {
      if (m < 0) return 3066962;
      if (m === 0) return y2 > 30 ? 15783322 : y2 > 22 ? mix(2072260, C.white, +((x2 + frameOf(t, 4)) % 13 < 3 && y2 % 4 === 0)) : Math.hypot(x2 - 80, y2 - 10) < 5 ? C.gold : 9428223;
      if (m === 1) return y2 > 31 + sin(x2 * 0.2) * 2 ? rnd(x2 >> 2, y2 >> 1) > 0.85 ? 9145232 : 12171712 : Math.hypot(x2 - 78, y2 - 10) < 7 ? (x2 + y2) % 7 < 3 ? C.leaf : C.blue : rnd(x2, y2) > 0.97 ? C.white : 657944;
      return y2 > 33 ? 3816004 : y2 > 38 - 6 - rnd(x2 >> 3, 5) * 26 ? rnd(x2 >> 1, y2 >> 1) > 0.62 ? C.gold : 2761552 : mix(5975418, 16748395, y2 / 34);
    };
    for (let y2 = 0; y2 < H; y2++) for (let x2 = 0; x2 < W; x2++) if (letterAt(x2, y2) < 0 && dither(x2, y2, k)) g.dot(x2, y2, sc(Math.min(2, x2 < at ? n : n - 1), x2, y2));
    g.word();
    if (k < 0.8) return;
    const x = 58, y = 40 - 31 * back(clamp((t - 0.5) / 0.4)) * (1 - over(t, 5.2, 5.5)), w = sin(t * 9) * 2;
    for (const e of [1, 0]) {
      const c = (q) => e ? NONE : q;
      g.rect(x - 5 - e, y + 9 - e, 10 + e * 2, 24, c([C.red, C.white, C.violet][Math.max(0, Math.min(2, n))]));
      g.line(x + 4, y + 11, x + 11, y + 4 + w, c(C.skin), 2 + e * 2);
      g.disc(x, y + 4, 5 + e, c(C.skin));
    }
    if (n === 1) {
      g.disc(x, y + 4, 7, 15265524);
      g.disc(x + 1, y + 4, 5, C.sky);
      g.disc(x + 1, y + 5, 4, C.skin);
    } else g.rect(x - 5, y - 1, 10, 4, C.brown);
    g.rect(x - 2, y + 4, 1, 2, 1118481);
    g.rect(x + 2, y + 4, 1, 2, 1118481);
    if (n === 0) g.rect(x - 4, y + 3, 9, 3, 1118481);
  }),
  shots("raw-then-done", "Raw, then done", "raw-to-jpg", 0.8, (g, t, k) => {
    back_(g, k, 0.82);
    if (k < 0.5) return;
    const cook = over(t, 2.2, 3.8), y = 24, toss = t > 4 && t < 4.7 ? sin((t - 4) / 0.7 * Math.PI) * 14 : 0;
    g.rect(76, y - 3, 40, 7, NONE);
    g.rect(76, y - 2, 40, 5, 5911064);
    for (const [r, c] of [[21, NONE], [20, 2829102], [17, 4473930]]) for (let v = -14; v <= 14; v++) {
      const w = r * Math.sqrt(Math.max(0, 1 - (v / (r * 0.68)) ** 2));
      if (Math.abs(v) < r * 0.68) g.rect(58 - w, y + v, w * 2, 1, c);
    }
    const drop = into(clamp((t - 1.3) / 0.3));
    if (t > 1.3) {
      const Y = y - (1 - drop) * 18 - toss, sq = drop < 1 ? 0.4 : back(clamp((t - 1.6) / 0.3));
      for (let v = -9; v <= 9; v++) for (let u = -16; u <= 16; u++) {
        const a = Math.atan2(v * 1.5, u), r = Math.hypot(u, v * 1.5) / Math.max(0.1, sq), e = 12 + sin(a * 3 + 1) * 1.8 + sin(a * 5) * 1;
        if (r < e) g.dot(58 + u, Y + v, r > e - 1.3 && cook > 0.7 ? C.tan : dither(u + 30, v + 30, 0.35 + cook * 0.65) ? C.white : 13621458);
      }
      g.disc(57, Y - 1, 5 * Math.min(1, sq), mix(16761856, C.orange, cook * 0.4));
      g.rect(54, Y - 4, 2, 2, C.white);
    } else {
      const cr = t > 1;
      for (const s of [-1, 1]) for (let v = -6; v <= 6; v++) {
        const w = 5 * Math.sqrt(1 - (v / 7) ** 2);
        g.rect(58 + (s < 0 ? -w : 0) + s * +cr * (t - 1) * 14, 7 + v, w, 1, 16047296);
      }
    }
    if (cook > 0.1 && toss === 0) for (let q = 0; q < 6; q++) {
      const f = (t * 2 + rnd(q)) % 1;
      g.dot(44 + q * 5 + sin(q) * 2, y - 8 - f * 8, C.gold);
    }
    const jpg = t > 3.8;
    tag(g, jpg ? "JPG" : "RAW", 16, 15, jpg ? C.green : C.red, 1, jpg ? back(clamp((t - 3.8) / 0.3)) : 1);
  }),
  draws2("crayons", "Crayons on the wall", "online-drawing-board", 0.75, (g, t, k) => {
    back_(g, k, 0.84);
    const L2 = [[C.red, [[38, 36], [38, 20], [50, 9], [62, 20], [62, 36], [38, 36]]], [C.brown, [[47, 36], [47, 27], [53, 27], [53, 36]]], [C.gold, Array.from({ length: 13 }, (_, i) => [84 + Math.cos(i / 12 * TAU) * 6, 10 + sin(i / 12 * TAU) * 6])], [C.green, [[4, 37], [14, 34], [28, 37], [70, 37], [84, 33], [100, 37], [112, 35]]], [C.pink, [[22, 36], [22, 24], [18, 20], [22, 17], [26, 20], [22, 24]]], [C.blue, [[92, 34], [92, 24], [88, 28], [92, 24], [96, 28]]]], sum = L2.reduce((s, [, p]) => s + p.length - 1, 0);
    let left = clamp((t - 0.6) / 3.7) * sum;
    const end = over(t, 4.9, 5.6);
    const done = [];
    let pen = null, pc = C.red;
    if (end > 0.6) return;
    for (const [c, p] of L2) for (let i = 1; i < p.length; i++) {
      if (left <= 0) break;
      const f = Math.min(1, left), [a, b] = p[i - 1], [x, y] = [a + (p[i][0] - a) * f, b + (p[i][1] - b) * f];
      done.push([a, b, x, y, c]);
      left -= 1;
      pen = [x, y];
      pc = c;
    }
    for (const w of [4, 2]) for (const [a, b, x, y, c] of done) g.line(a, b, x, y, w === 4 ? NONE : c, w);
    if (left <= 0 && pen && t < 4.4) {
      const [x, y] = pen;
      g.sprite([".....cc", "....ccc", "...ccc.", "..www..", ".ccc...", "ccc....", "cc....."], x, y - 13, { c: pc, w: C.white }, { edge: true, scale: 2 });
    }
  }),
  draws2("photobomber", "It was never there", "retouch-photo", 0.4, (g, t, k) => {
    const x0 = 78, rub = clamp((t - 2.7) / 1.5), end = over(t, 4.9, 5.5);
    g.word((x, y) => mix(g.ink, picture(x, y), k));
    if (k < 0.8) return;
    const man2 = (x, y, c, hair) => {
      for (const e of [1, 0]) {
        const q = (z) => e ? NONE : z;
        g.rect(x - 6 - e, y + 10 - e, 12 + e * 2, 30, q(c));
        g.disc(x, y + 4, 6 + e, q(C.skin));
        g.rect(x - 6 - e, y - 3 - e, 12 + e * 2, 4 + e, q(hair));
      }
    };
    if (end < 0.5) {
      const up = back(clamp((t - 1.3) / 0.3));
      if (up > 0 && rub < 1) {
        const m = /* @__PURE__ */ new Set();
        void m;
        const y = 40 - 34 * up;
        for (let v = 0; v < H; v++) for (let u = -17; u < 18; u++) {
          const X = x0 + u, gone = v / H * 0.85 + rnd(X >> 1, v >> 1) * 0.15 < rub;
          if (gone) continue;
          const Y = v - y, head = Math.hypot(u, Y - 6) < 7, body = Y > 13 && Math.abs(u) < 8, arm = Math.abs(Math.abs(u) - 13) < 2 && Y < 16 && Y > 1, sh = Y > 13 && Y < 17 && Math.abs(u) < 15;
          if (!(head || body || arm || sh)) continue;
          const eye = Math.hypot(Math.abs(u) - 3, Y - 4) < 1.6, mouth = Math.abs(u) < 4 && Y > 8 && Y < 11;
          g.dot(X, v, head ? Y < 1 ? C.orange : eye ? 1118481 : mouth ? Y > 9 ? C.pink : 1118481 : C.skin : arm ? C.skin : C.leaf);
        }
        if (rub > 0) {
          const y1 = rub * H;
          const x1 = x0 + sin(t * 22) * 12;
          g.disc(x1, y1, 5, C.white);
          g.disc(x1, y1, 4, C.sky);
          g.disc(x1, y1, 3, C.white);
        }
      }
      man2(36, 9, C.blue, C.brown);
      g.rect(33, 12, 1, 2, 1118481);
      g.rect(38, 12, 1, 2, 1118481);
      g.rect(34, 16, 4, 1, C.wine);
      if (t > 1.9 && t < 2.2) g.word((x, y) => mix(picture(x, y), C.white, 0.8));
    }
  }),
  shots("three-hills", "Three hills of light", "photo-histogram-and-scopes", 0.5, (g, t, k) => {
    const top = (c, x2) => 0.7 * Math.exp(-(((x2 - c - 8 * sin(t * 1.3 + c)) / 17) ** 2));
    bent(g, (x2, y2) => {
      const at = (c2) => y2 > H * (1 - top(c2, x2)), l = [at(24), at(58), at(92)], c = put(l[0] ? 235 : 40, l[1] ? 200 : 40, l[2] ? 230 : 40);
      return [x2, y2, mix(g.ink, l.some(Boolean) ? c : g.faint, k)];
    });
    if (k < 0.9) return;
    const x = 6 + (t - 0.8) / 4.4 * 104, y = H * (1 - Math.max(top(24, x), top(58, x), top(92, x), 0.08));
    for (const e of [1, 0]) {
      const q = (z) => e ? NONE : z;
      g.line(x - 7, y - 1, x + 7, y - 1, q(C.white), 1 + e * 2);
      g.rect(x - 2 - e, y - 8 - e, 4 + e * 2, 7 + e, q(C.red));
      g.disc(x + 1, y - 10, 2 + e, q(C.gold));
      g.line(x + 2, y - 6, x + 6, y, q(g.dark ? C.white : 2236962), 1 + e * 2);
    }
  }),
  shots("fridge-magnets", "Fridge magnets", "add-text-to-photo", 0.7, (g, t, k) => {
    show(g, k, (x2, y) => mix(picture(x2, y), page(g), 0.3));
    if (k < 0.8) return;
    const s = "HELLO!", cols = [C.red, C.gold, C.blue, C.green, C.pink, C.orange];
    let x = 58 - textWidth(s, 3) / 2;
    [...s].forEach((q, i) => {
      const w = textWidth(q, 3), f = into(clamp((t - 0.8 - i * 0.28) / 0.22)), b = clamp((t - 1.02 - i * 0.28) / 0.2), out6 = into(clamp((t - 4.8 - i * 0.05) / 0.4));
      if (f > 0) text(g, q, x, 12 + [0, 3, -1, 2, -2, 1][i] - (1 - f) * 40 - sin(b * Math.PI) * 2 + out6 * 46, cols[i], 3, true);
      x += w + 3;
    });
  }),
  draws2("petal-by-petal", "Petal by petal", "mandala-drawing", 0.5, (g, t, k) => {
    g.word(() => mix(g.ink, g.faint, k * 0.85));
    const q = clamp((t - 0.5) / 3.6), n = 8;
    for (let i = 0; i < n; i++) for (let j = 0; j < 40 * q; j++) {
      const u = j / 40, a = i / n * TAU + t * 0.25, r = u * 19, s = sin(u * Math.PI) * 5;
      for (const m of [-1, 1]) if (k > 0.35) g.rect(58 + Math.cos(a) * r - sin(a) * s * m, 20 + sin(a) * r + Math.cos(a) * s * m, 1.6, 1.6, hue(u * 0.5 + 0.75));
    }
  }),
  draws2("flip-the-pages", "The flip book", "frame-by-frame-animation", 0.5, (g, t, k) => {
    back_(g, k, 0.82);
    const p = back(clamp((t - 0.3) / 0.5)) * (1 - over(t, 5, 5.5)), y0 = (1 - p) * 42;
    if (p < 0.03) return;
    const f = frameOf(t, 9), a = f / 9 * 4;
    for (let n = 3; n >= 0; n--) {
      g.rect(33 + n * 2, y0 + 1 + n, 50, 35, NONE);
      g.rect(34 + n * 2, y0 + 1 + n, 48, 34, n ? 13224393 : C.white);
    }
    const curl = t * 9 % 1;
    for (let v = 0; v < 34; v++) {
      const w = curl * 26 * (v / 34);
      g.rect(82 - w, y0 + 1 + v, w, 1, NONE);
      g.rect(82 - w - 2, y0 + 1 + v, 3, 1, 11053224);
    }
    const jump = Math.max(0, sin(a)) * 11, x = 44 + f * 1.2 % 26, y = y0 + 27 - jump, sp = sin(a) > 0 ? 1 : 0.3, K = 2236962;
    g.disc(x, y - 13, 3, K);
    g.disc(x, y - 13, 1.8, C.white);
    g.line(x, y - 10, x, y - 3, K);
    g.line(x, y - 8, x - 5 * sp, y - 11 * sp, K);
    g.line(x, y - 8, x + 5 * sp, y - 11 * sp, K);
    g.line(x, y - 3, x - 3 - sp * 2, y + 3, K);
    g.line(x, y - 3, x + 3 + sp * 2, y + 3, K);
    g.rect(37, y0 + 31, 38, 1, K);
    g.disc(41, y0 + 7, 3, C.orange);
    g.rect(80, y0 + 28, 12, 9, NONE);
    g.rect(81, y0 + 29, 11, 7, C.skin);
    g.rect(80, y0 + 30, 3, 3, C.pink);
  })
];

// ../../../../../home/claude/tools/src/app/pixels/small-last.ts
var shots2 = actsAbout("image");
var words3 = actsAbout("text");
var draws3 = actsAbout("image", "vector");
var sheet5 = actsAbout("number");
var decks2 = actsAbout("text", "pdf");
var show2 = (g, k, f) => g.word((x, y) => dither(x, y, k) ? f(x, y) ?? NONE : g.ink);
var edge = (x, y) => letterAt(x - 1, y) < 0 || letterAt(x + 1, y) < 0 || letterAt(x, y - 1) < 0 || letterAt(x, y + 1) < 0;
var swing = (t) => over(t, 0.7, 2) * (1 - over(t, 4, 5.2));
var SMALL_LAST = [
  shots2("cookie-cutter", "The cookie cutter", "remove-image-background", 0.85, (g, t, k) => {
    back_(g, k, 0.84);
    if (k < 0.5) return;
    const M = (u, v, e = 0) => Math.hypot(u, v + 9) < 5.5 + e || Math.abs(u) < 5 + e && v > -6 - e && v < 6 + e || Math.abs(v + 1.5) < 2.6 + e && Math.abs(u) < 11 + e || Math.hypot(Math.abs(u) - 11, v + 1.5) < 2.6 + e || Math.abs(Math.abs(u) - 4) < 2.8 + e && v > 3 && v < 14 + e;
    const down = into(clamp((t - 1.2) / 0.35)), up = over(t, 1.9, 2.4), lift = back(clamp((t - 2.6) / 0.4)), out_ = into(clamp((t - 5) / 0.5)) * 46, dough = back(clamp((t - 0.4) / 0.4)) * (1 - into(clamp((t - 2.7) / 0.4)));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x - 58, v = y - 21, e = Math.hypot(u / 1.9, v) + sin(Math.atan2(v, u) * 5) * 0.8;
      if (dough > 0.05 && e < 18 * dough + 1) g.dot(x, y, e > 18 * dough ? NONE : t > 1.55 && M(u, v) ? M(u, v, -1) ? rnd(x, y) > 0.93 ? 13208901 : 15252860 : 9067044 : rnd(x, y) > 0.93 ? 13208901 : 15252860);
    }
    if (t > 2.6) for (let v = -17; v < 17; v++) for (let u = -16; u <= 16; u++) {
      const Y = v + 21 - lift * 1 + out_, z = t > 3.2 ? Math.round(sin(t * 8) * 1.4) : 0, U = u - (v < -3 ? z : 0);
      if (!M(U, v, 1)) continue;
      const b = back(clamp((t - 3) / 0.3));
      let c = M(U, v) ? 12876341 : NONE;
      if (b > 0.5 && c !== NONE) {
        if (Math.abs(Math.abs(U) - 2) < 0.9 && Math.abs(v + 10) < 0.9) c = 2236962;
        else if (v === -7 && Math.abs(U) < 3) c = C.white;
        else if (U === 0 && (v === -3 || v === 1)) c = C.red;
        else if (!M(U, v, -1.1) && v > 9) c = C.white;
        else if (Math.abs(U) === 9 && v > -5 && v < 2) c = C.white;
      }
      g.dot(58 + u, Y, c);
    }
    if (t < 2.5) {
      for (let v = -17; v < 17; v++) for (let u = -16; u <= 16; u++) if (M(u, v, 1) && !M(u, v, -0.8)) g.dot(58 + u, v + 21 - (1 - down) * 36 - up * 40, 12174283);
    }
  }),
  shots2("abracadabra", "Abracadabra", "remove-object-from-photo", 0.5, (g, t, k) => {
    show2(g, k, (x, y) => picture(x, y));
    if (k < 0.8) return;
    const cover = over(t, 1.3, 1.8), tap = t - 2.4, gone = t > 2.75, whisk = into(clamp((t - 3) / 0.35));
    if (!gone && t > 0.5) {
      const y = 0;
      g.sprite(["...oo...", "...oo...", "..wwww..", "..oooo..", ".oooooo.", ".wwwwww.", ".oooooo.", "oooooooo", "kkkkkkkk"], 48, 12 + y, { o: C.orange, w: C.white, k: 3355443 }, { edge: true, scale: 2.4 });
    }
    if (cover > 0 && whisk < 1) {
      const flat = gone ? over(t, 2.75, 2.95) * 17 : 0, x = 58 + whisk * 70, top = 8 - (1 - cover) * 44 + flat - whisk * 14;
      for (let v = 0; v < 32 - flat; v++) {
        const w = 6 + Math.min(12, v * 0.9) + sin(v * 0.5 + t * 4) * 0.8 + flat * 0.3;
        g.rect(x - w - 1, top + v, w * 2 + 2, 1, NONE);
        g.rect(x - w, top + v, w * 2, 1, (u) => Math.floor((u - x) / 3) % 2 ? C.violet : 8015840);
        if (v % 9 === 4) g.sprite([".y.", "yyy", ".y."], x - 4 + v % 2 * 6, top + v, { y: C.gold });
      }
    }
    if (tap > -0.4 && tap < 0.6) {
      const a = tap < 0 ? -tap * 10 : tap < 0.15 ? 0 : (tap - 0.15) * 14;
      g.line(80, 4 + a * -1, 66, 9 - a * 3, NONE, 4);
      g.line(80, 4 - a, 66, 9 - a * 3, 2236962, 2);
      g.rect(65, 8 - a * 3, 3, 3, C.white);
    }
    if (t > 2.4 && t < 3) for (let q = 0; q < 14; q++) {
      const f = (t - 2.4) / 0.6, a = q / 14 * TAU;
      g.rect(60 + Math.cos(a) * f * 26, 16 + sin(a) * f * 18, 2, 2, [C.gold, C.white, C.pink][q % 3]);
    }
    if (t > 3.4 && t < 5.2) {
      for (const [x, y, o] of [[48, 28, 0], [66, 32, 0.4], [58, 20, 0.7]]) if ((t * 1.6 + o) % 1 < 0.5) {
        g.rect(x - 1, y, 3, 1, C.white);
        g.rect(x, y - 1, 1, 3, C.white);
      }
    }
  }),
  shots2("nobody-you-know", "Nobody you know", "blur-part-of-photo", 0.75, (g, t, k) => {
    back_(g, k, 0.8);
    if (k < 0.5) return;
    [[24, C.red, C.brown], [58, C.blue, 2236962], [92, C.leaf, C.orange]].forEach(([x, s, h], n) => {
      const up = back(clamp((t - 0.4 - n * 0.15) / 0.35)) * (1 - over(t, 5 + n * 0.08, 5.4 + n * 0.08)), y = 17 + (1 - up) * 40, hidden = t > 1.7 + n * 0.8;
      g.disc(x, y + 21, 15, NONE);
      g.disc(x, y + 21, 14, s);
      g.disc(x, y, 13, NONE);
      g.disc(x, y, 12, C.skin);
      for (let v = -12; v < -4; v++) {
        const w = Math.sqrt(144 - v * v);
        g.rect(x - w, y + v, w * 2, 1, h);
      }
      for (const q of [-4, 4]) g.rect(x + q - 1, y - 1, 3, 3, 2236962);
      g.rect(x - 4, y + 5, 8, 2, C.wine);
      g.rect(x - 1, y + 1, 2, 3, 14260844);
      const T = t - 1.7 - n * 0.8;
      if (hidden) {
        const z = T < 0.15 ? 1 + (1 - T / 0.15) * 0.4 : 1;
        for (let v = 0; v < 5; v++) for (let u = 0; u < 5; u++) {
          const c = [C.skin, 14260844, 16239011, C.tan, h][Math.floor(rnd(u + n * 9, v + frameOf(t, 4) % 2 * 0) * 5)];
          g.rect(x + (u - 2.5) * 5 * z, y + (v - 2.5) * 5 * z, 5 * z + 0.5, 5 * z + 0.5, v < 1 ? h : c);
        }
      }
    });
  }),
  shots2("hung-on-the-wall", "Hung on the wall", "round-corners-border-and-shadow", 0.75, (g, t, k) => {
    back_(g, k, 0.84);
    if (k < 0.5) return;
    const T = t - 1.9, hit_ = t > 0.7 && t < 1.7 ? Math.abs(sin((t - 0.7) * 9.5)) : 0;
    g.disc(58, 3, 2.5, NONE);
    g.disc(58, 3, 1.6, C.grey);
    if (t > 0.5 && t < 1.8) {
      const bx = 63 + hit_ * 10, by = 1 - hit_ * 3;
      g.line(bx + 3, by + 2, bx + 14, by + 20, NONE, 5);
      g.line(bx + 3, by + 2, bx + 14, by + 20, C.brown, 3);
      g.rect(bx - 3, by - 2, 11, 8, NONE);
      g.rect(bx - 2, by - 1, 9, 6, 9279392);
    }
    if (T < 0) return;
    const drop = back(clamp(T / 0.35)), a = 0.22 * Math.exp(-Math.max(0, T - 0.4) * 1.1) * Math.cos(Math.max(0, T - 0.4) * 5) * (T > 3.3 ? 1 : 1), out_ = into(clamp((t - 5.1) / 0.45)) * 48, c = Math.cos(a), s = sin(a), oy = 3 - (1 - drop) * 44 + out_;
    for (let v = 0; v < 42; v++) for (let u = -34; u <= 34; u++) {
      const X = u * c + v * s, Y = v * c - u * s;
      const Q = (dx, dy) => {
        const U = Math.abs(X - dx), V = Math.abs(Y - 20 - dy), rx = Math.max(0, U - 20), ry = Math.max(0, V - 7);
        return Math.hypot(rx, ry);
      };
      const d = Q(0, 0), sh = Q(2, 3);
      const str = Y >= 0 && Y < 8 && Math.abs(Math.abs(X) - Y * 1.8) < 1.2;
      if (d < 5) g.dot(58 + u, oy + v, photo(clamp((X + 24) / 48), clamp((Y - 9) / 23), 0));
      else if (d < 6) g.dot(58 + u, oy + v, C.white);
      else if (d < 9) g.dot(58 + u, oy + v, d < 7 ? 12092939 : C.gold);
      else if (d < 10) g.dot(58 + u, oy + v, NONE);
      else if (str) g.dot(58 + u, oy + v, C.tan);
      else if (sh < 9 && dither(Math.floor(58 + u), Math.floor(oy + v), 0.55)) g.dot(58 + u, oy + v, 1118481);
    }
  }),
  words3("dressed-up", "All dressed up", "text-effect-maker", 0.5, (g, t, k) => {
    const n = Math.floor(t * 1.1) % 4;
    if (n === 1) for (let d = 5; d > 0; d--) over_(g, d * k, d * 0.7 * k, 9054982);
    if (n === 0) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) over_(g, x * 2, y * 2, C.pink, 0.5 * k);
    if (n === 3) {
      over_(g, -2 * k, 0, C.sky);
      over_(g, 2 * k, 0, C.red);
    }
    bent(g, (x, y) => [x, y, mix(g.ink, [16766958, C.orange, mix(16773800, 10117632, Math.abs((y / H + t * 0.3) % 1 * 2 - 1)), g.dark ? 16777215 : 2236962][n], k)]);
  }),
  draws3("stairs-to-slopes", "From stairs to slopes", "picture-to-vector", 0.45, (g, t, k) => {
    const p = over(t, 2.5, 3.2) * (1 - over(t, 5, 5.5));
    low(g, k, 0.3);
    if (k < 0.9) return;
    const T = (x2) => {
      const u = clamp((x2 - 8) / 100), st = Math.floor(u * 7) / 7, sm = u - sin(u * TAU) / TAU * 0.75;
      return 5 + (st + (sm - st) * p) * 22;
    };
    for (let x2 = 6; x2 < 112; x2++) {
      const y2 = T(x2);
      g.rect(x2, y2 - 1, 1, 30 - y2, NONE);
    }
    for (let x2 = 7; x2 < 111; x2++) {
      const y2 = Math.round(T(x2)), y1 = 28;
      g.rect(x2, y2, 1, Math.max(1, y1 - y2), (u, v) => v < y2 + 2 ? C.blue : p < 0.5 && (u % 15 === 0 || v % 3 === 0) ? 12115189 : 14282492);
    }
    const run2 = t < 2.6 ? clamp((t - 0.8) / 1.8) : (t - 3.1) / 1.7;
    if (run2 < 0 || run2 > 1.1 || t > 2.55 && t < 3.1) return;
    const n = 7;
    let x, y;
    if (t < 2.6) {
      const s = run2 * n, i = Math.floor(s), f = s - i;
      x = 11 + s * 14.3;
      y = T(8 + (i + 0.5) * 14.3) - 4 - sin(f * Math.PI) * 7;
    } else {
      x = 9 + into(clamp(run2)) * 112;
      y = T(Math.min(108, x)) - 4;
    }
    g.disc(x, y, 4.4, NONE);
    g.disc(x, y, 3.5, C.red);
    g.rect(x + Math.cos(t * 12) * 2, y + sin(t * 12) * 2, 1, 1, C.white);
    g.rect(x - Math.cos(t * 12) * 2, y - sin(t * 12) * 2, 1, 1, C.gold);
    if (t > 3.2) for (let q = 1; q < 4; q++) g.rect(x - 5 - q * 5, y - 2 + q, 4, 1, C.sky);
  }),
  draws3("just-the-outline", "Just the outline", "text-to-svg", 0.5, (g, t, k) => {
    const p = swing(t);
    bent(g, (x, y) => edge(x, y) || !dither(x, y, p * k) ? [x, y, mix(g.ink, C.violet, k)] : null);
    if (p > 0.5) WORD.forEach((l, i) => {
      const a = (t * 0.8 + i * 0.2) % 1;
      g.rect(l.x - 1 + a * (l.w - 2), -1 + 1, 4, 4, C.yellow);
      g.rect(l.x + (1 - a) * (l.w - 3), H - 4, 4, 4, C.yellow);
    });
  }),
  draws3("car-wash", "Through the wash", "clean-up-svg", 0.5, (g, t, k) => {
    const at = clamp((t - 0.6) / 3.7) * (W + 44) - 22;
    g.word((x, y) => {
      const dirty = x > at && rnd(x >> 1, y >> 1) > 0.45;
      return mix(g.ink, dirty ? rnd(x >> 1, y >> 1) > 0.75 ? 6176544 : C.brown : x < at - 8 && Math.abs((x + y - t * 60) % 60) < 3 ? C.white : x <= at ? C.sky : g.ink, x <= at ? k * (1 - over(t, 4.6, 5.5)) : k);
    });
    if (k < 0.7) return;
    for (let q = 0; q < 34; q++) {
      const f = (t * 0.9 + rnd(q)) % 1, x = at + (rnd(q, 2) - 0.5) * 40 - f * 8, y = rnd(q, 3) * H + f * 8;
      g.disc(x, y, 1 + rnd(q, 4) * 2.2, q % 3 ? C.white : 13626111);
    }
    for (const s of [-8, 8]) {
      const x = at + s;
      g.rect(x - 7, 0, 14, H, NONE);
      for (let y = 0; y < H; y++) {
        const w = 5.5 + sin(y * 1.1 + t * 26 * Math.sign(s)) * 1.2;
        g.rect(x - w, y, w * 2, 1, (u) => ((Math.floor(u - x) + y + Math.floor(t * 26) * Math.sign(s)) % 6 + 6) % 6 < 2 ? C.white : s < 0 ? C.red : C.blue);
      }
    }
  }),
  decks2("house-lights-down", "House lights down", "play-slides-full-screen", 0.5, (g, t, k) => {
    const big = back(clamp((t - 1.2) / 0.6)) * (1 - over(t, 4.7, 5.3)), n = Math.floor(Math.max(0, t - 1.9) / 0.95);
    g.word(mix(g.ink, 1513244, k));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) < 0 && dither(x, y, k)) g.dot(x, y, 723728);
    if (k < 0.8) return;
    const w = 26 + 62 * big, h = 12 + 18 * big, x0 = 58 - w / 2, c = [C.orange, C.blue, C.leaf, C.violet][n % 4];
    g.rect(x0, 1, w, h, C.white);
    g.rect(x0, 1, w, Math.max(2, h * 0.22), c);
    if (big > 0.8) {
      if (n % 2) g.disc(58, 20, 7, (x, y) => Math.atan2(y - 20, x - 58) < 0.8 ? c : mix(c, C.white, 0.55));
      else for (let q = 0; q < 6; q++) g.rect(30 + q * 10, 28 - (5 + (q * 7 + n * 5) % 13), 6, 5 + (q * 7 + n * 5) % 13, c);
    }
    for (let q = 0; q < 8; q++) {
      const x = 7 + q * 14.5 + q % 2, y = 35 + q % 3 - (q === 5 ? Math.abs(sin(t * 5)) : 0);
      g.disc(x, y, 5.4, mix(723728, c, 0.35));
      g.disc(x, y + 0.7, 5, 328968);
      g.rect(x - 7, y + 5, 14, 5, 328968);
      if (q === 2) {
        g.rect(x + 7, y - 1, 6, 8, C.red);
        g.rect(x + 9, y - 1, 2, 8, C.white);
        g.rect(x + 7, y - 3, 6, 2, 16773312);
      }
    }
  }),
  sheet5("stand-up-lie-down", "Stand up, lie down", "flip-rows-and-columns", 0.7, (g, t, k) => {
    back_(g, k, 0.84);
    if (k < 0.5) return;
    const p = back(clamp((t - 2) / 0.55)), cs = [C.red, C.gold, C.green, C.blue, C.violet], ws = [30, 26, 32, 24, 28], end = into(clamp((t - 5) / 0.5)) * 46;
    g.rect(26, 37 + end, 64, 3, NONE);
    g.rect(27, 38 + end, 62, 2, C.brown);
    cs.forEach((c, n) => {
      const f = back(clamp((t - 0.4 - n * 0.14) / 0.3));
      if (t < 0.4 + n * 0.14) return;
      const a = clamp(p * 1 - 0) * Math.PI / 2, L2 = ws[n], x1 = 36 + n * 11, y1 = 37 - L2 / 2, x2 = 58, y2 = 34.5 - n * 7, x = x1 + (x2 - x1) * p, y = y1 + (y2 - y1) * p - sin(clamp(p) * Math.PI) * 3 - (1 - f) * 40 + end, ca = Math.cos(a), sa = sin(a);
      for (const e of [1, 0]) for (let v = -20; v <= 20; v++) for (let u = -20; u <= 20; u++) {
        const X = u * ca + v * sa, Y = v * ca - u * sa;
        if (Math.abs(X) > 3.4 + e || Math.abs(Y) > L2 / 2 + e) continue;
        g.dot(x + u, y + v, e ? NONE : Math.abs(Math.abs(Y) - L2 / 2 + 5) < 1 ? C.white : X < -2.4 ? mix(c, 0, 0.25) : c);
      }
    });
  }),
  sheet5("does-it-add-up", "Does it add up?", "excel-formula-tester", 0.85, (g, t, k) => {
    back_(g, k, 0.84);
    if (k < 0.5) return;
    const add = [back(clamp((t - 0.8) / 0.35)), back(clamp((t - 1.5) / 0.35)), back(clamp((t - 2.6) / 0.35))], tilt = t < 0.8 ? 0 : t < 2.85 ? -(over(t, 1, 1.4) * 0.16 + over(t, 1.75, 2.1) * 0.1) : -0.26 * (1 - clamp((t - 2.85) / 0.2)) + sin((t - 2.85) * 8) * 0.1 * Math.exp(-(t - 2.85) * 1.8), end = into(clamp((t - 5.1) / 0.45)) * 48, ox = 58, oy = 9 + end, L2 = 34;
    g.rect(56, oy, 5, 32, NONE);
    g.rect(57, oy, 3, 30, C.gold);
    g.rect(46, 37 + end, 25, 3, NONE);
    g.rect(47, 38 + end, 23, 2, C.gold);
    const A = [ox - L2 * Math.cos(tilt), oy - L2 * sin(tilt)], B2 = [ox + L2 * Math.cos(tilt), oy + L2 * sin(tilt)];
    g.line(A[0], A[1], B2[0], B2[1], NONE, 5);
    g.line(A[0], A[1], B2[0], B2[1], C.gold, 2);
    g.disc(ox, oy, 3, C.gold);
    for (const [x, y] of [A, B2]) {
      for (const s of [-1, 1]) {
        g.line(x, y, x + s * 13, y + 17, NONE, 3);
        g.line(x, y, x + s * 13, y + 17, g.dark ? 13620956 : 7042430);
      }
      g.rect(x - 16, y + 16, 32, 5, NONE);
      g.rect(x - 15, y + 17, 30, 2, C.gold);
      g.rect(x - 11, y + 19, 22, 1, 12092939);
    }
    const box = (x, y, s, c, f) => {
      if (f <= 0) return;
      const Y = y - (1 - f) * 34;
      g.rect(x - 6, Y - 11, 13, 12, NONE);
      g.rect(x - 5, Y - 10, 11, 10, c);
      text(g, s, x + 0.5 - textWidth(s) / 2, Y - 8, C.white);
    };
    box(A[0] - 7, A[1] + 17, "2", C.blue, t > 0.8 ? add[0] : 0);
    box(A[0] + 6, A[1] + 17, "2", C.red, t > 1.5 ? add[1] : 0);
    box(B2[0], B2[1] + 17, "4", C.green, t > 2.6 ? add[2] : 0);
    if (t > 3.6 && t < 5.1) tick(g, 53, 18, C.green, 1);
  })
];

// ../../../../../home/claude/tools/src/app/pixels/small-video.ts
var film = actsAbout("video");
var view = (x, y, t = 0) => photo(((x / W + t * 0.05) % 1 + 1) % 1, y / H, t);
var show3 = (g, k, t, change = (c) => c) => g.word((x, y) => mix(g.ink, change(view(x, y, t), x, y), k));
var grey4 = (c) => {
  const v = Math.round((c >> 16) * 0.3 + (c >> 8 & 255) * 0.59 + (c & 255) * 0.11);
  return v << 16 | v << 8 | v;
};
var swing2 = (t) => over(t, 1, 2.6) * (1 - over(t, 4.2, 5.4));
var CAT2 = [["..........o.o.", "o.........ooo.", "o........okoko", ".oooooooooooo.", "..ooowwoooooo.", "..o.o...o.o..."], ["..........o.o.", "oo........ooo.", "..oooooooooko.", "..ooowwoooooo.", ".o.........oo.", "o............o"], [".o........o.o.", ".o........ooo.", "..ooooooooooko", "..ooowwooooooo", "...o.o..oo....", "...o.o..o.o..."]];
var CATS = { o: C.orange, w: C.white, k: C.black };
var PENCIL = ["......yr", ".....yyy", "....yyy.", "...yyy..", "..yyy...", ".kyy....", "kk......"];
var SMALL_VIDEO = [
  film("snip-both-ends", "Snip at both ends", "trim-video", 0.5, (g, t, k) => {
    const p = swing2(t), a = 25 * p, b = W - 25 * p;
    bent(g, (x, y) => [x, y, x < a || x >= b ? mix(g.ink, g.faint, k) : mix(g.ink, view(x, y, t), k)]);
    for (const x of [a - 1, b]) g.rect(x, 0, 2, H, k > 0.3 ? C.red : NONE);
  }),
  film("five-parts", "In five parts", "split-video", 0.5, (g, t, k) => {
    const p = swing2(t);
    WORD.forEach((_, i) => g.letter(i, (x, y) => mix(g.ink, view(x + i * 9, y, t), k), { dx: 0, dy: (i % 2 ? 1 : -1) * 5 * p, sx: 1 - 0.22 * p, sy: 1 - 0.25 * p }));
  }),
  film("end-to-end", "End to end", "merge-videos", 0.55, (g, t, k) => {
    const d = (1 - over(t, 1, 2.4)) * k;
    bent(g, (x, y) => {
      const left = x < 58, u = left ? x + 14 * d : x - 14 * d;
      return (left ? u < 50 : u >= 50) || d < 0.02 ? [u, y, mix(g.ink, left ? view(x, y, t) : hue(0.02 + y / 160), k)] : null;
    });
    if (t > 2.3 && t < 2.6) g.rect(49, 0, 2, H, C.white);
  }),
  film("inside-the-frame", "What is inside the frame", "crop-video", 0.55, (g, t, k) => {
    const p = swing2(t), l = 22 * p, r = W - 26 * p, u = 6 * p, d = H - 5 * p;
    g.word((x, y) => x >= l && x < r && y >= u && y < d ? mix(g.ink, view(x, y, t), k) : mix(g.ink, g.faint, k));
    if (p > 0.05) g.frame(l, u, r - l, d - u, C.red);
  }),
  film("tall-now", "Tall, wide, square", "resize-video-for-social", 0.5, (g, t, k) => {
    const wide = [1, 0.32, 0.62, 0.45, 1][Math.min(4, Math.floor(t / 1.2))], was = [1, 1, 0.32, 0.62, 0.45][Math.min(4, Math.floor(t / 1.2))], s = was + (wide - was) * over(t % 1.2, 0, 0.45), q = 1 + (s - 1) * k;
    bent(g, (x, y) => [58 + (x - 58) / q, y, mix(g.ink, view(x, y, t), k)]);
  }),
  film("phone-in-the-middle", "Upright in a wide world", "blurred-sides-video", 0.55, (g, t, k) => {
    bent(g, (x, y) => {
      const n = 7, u = Math.floor((x + frameOf(t, 3)) / n) * n, v = Math.floor(y / n) * n;
      return [x, y, mix(g.ink, mix(view(u, v, t), g.dark ? C.black : C.white, 0.3), k)];
    });
    const w = 26 * back(clamp((t - 0.7) / 0.5)) * (1 - over(t, 4.8, 5.4));
    if (w > 3) {
      g.rect(58 - w / 2 - 2, 0, w + 4, H, NONE);
      g.rect(58 - w / 2 - 1, 0, w + 2, H, C.black);
      g.rect(58 - w / 2, 2, w, H - 4, (x, y) => photo(clamp((x - 45) / 26 * 0.4 + 0.4), y / H, t));
      const j = Math.abs(sin(t * 4)) * 5;
      g.disc(58, 23 - j, 2.4, C.skin);
      g.rect(56, 26 - j, 5, 6, C.red);
      g.rect(56, 32 - j, 2, 4 + j * 0.4, C.deep);
      g.rect(59, 32 - j, 2, 4 + j * 0.4, C.deep);
      for (const s of [-1, 1]) g.line(58 + s * 2, 27 - j, 58 + s * 6, 22 - j, C.skin);
    }
  }),
  film("the-right-way-up", "The right way up", "rotate-and-flip-video", 0.35, (g, t, k) => {
    const a = (1 - over(t, 0.5, 2.2)) * Math.PI / 2 * k + over(t, 3, 4.6) * TAU;
    WORD.forEach((_, i) => turned(g, i, a, (x, y) => mix(g.ink, view(x, y, t), k), { s: 1 - 0.22 * Math.abs(sin(a)) }));
  }),
  film("one-drop", "One drop, very slowly", "video-speed-and-slow-motion", 0.52, (g, t, k) => {
    const slow = t < 4.1, f = slow ? (t - 0.8) / 3.3 : (t - 4.1) * 1.9 % 1, sea = 7 * k;
    low(g, k, 0.52);
    if (k < 0.9 || f < 0) return;
    void sea;
    const y0 = 17, fall = clamp(f / 0.3), hitT = clamp((f - 0.3) / 0.7);
    if (hitT <= 0) {
      const y = -4 + into(fall) * 20;
      g.sprite(["..b..", "..b..", ".bbb.", "bwbbb", "bbbbb", ".bbb."], 60, y - 3, { b: C.blue, w: C.white }, { edge: true });
    } else {
      const h = sin(hitT * Math.PI) * 13;
      for (let n = 0; n < 9; n++) {
        const a = (n / 8 - 0.5) * 2, x = 62 + a * (6 + hitT * 22), y = y0 - h * (1 - a * a * 0.35) + hitT * hitT * 3;
        g.line(62 + a * 8, y0, x, y, C.blue);
        g.disc(x, y - 1, 2 - hitT, C.sky);
      }
      g.rect(62 - hitT * 34, y0, hitT * 68, 1, C.sky);
      g.rect(62 - 9, y0 - 1, 18, 2, C.blue);
    }
    tag(g, slow ? "1/8" : "2X", 14, 1, slow ? C.blue : C.red, 1);
  }),
  film("hush", "Not a sound", "mute-video", 0.62, (g, t, k) => {
    const off = over(t, 2.5, 2.7), b = hit(t, 2) * (1 - off) * k;
    WORD.forEach((_, i) => g.letter(i, mix(g.ink, g.faint, k * 0.75), { dy: -b * 4 * (i % 2 ? 0.5 : 1), foot: 1 }));
    if (k < 0.6) return;
    const s = 1 + b * 0.12;
    for (const e of [1.6, 0]) {
      const c = e ? NONE : g.dark ? C.white : C.black;
      g.rect(41 - e, 15 - e, 8 + e * 2, 10 + e * 2, c);
      for (let u = 0; u < 10; u++) {
        const h = (5 + u * 0.95) * s;
        g.rect(48 + u - e, 20 - h - e, 1 + e * 2, h * 2 + e * 2, c);
      }
    }
    if (off < 0.5) {
      for (let r = 0; r < 3; r++) if (hit(t, 2) > 0.25 + r * 0.16) for (let a = -7; a <= 7; a++) g.rect(60 + Math.cos(a * 0.1) * (5 + r * 6), 20 + sin(a * 0.1) * (7 + r * 6) * 1.3, 2, 2, C.blue);
    }
    if (off > 0) {
      const p = back(off);
      for (const d of [-1, 1]) {
        g.line(72 - 7 * p, 20 - 7 * p * d, 72 + 7 * p, 20 + 7 * p * d, NONE, 6);
      }
      for (const d of [-1, 1]) g.line(72 - 7 * p, 20 - 7 * p * d, 72 + 7 * p, 20 + 7 * p * d, C.red, 4);
    }
  }),
  film("track-underneath", "A tune under it", "add-music-to-video", 0.6, (g, t, k) => {
    const come = back(clamp((t - 1.3) / 0.7)) * (1 - over(t, 4.7, 5.4)), s = 1 - 0.42 * k, head = t > 2.2 && t < 4.8 ? (t - 2.2) / 2.6 * W : -9;
    WORD.forEach((_, i) => g.letter(i, (x, y) => mix(g.ink, view(x, y / s, t), k), { sy: s, foot: 0 }));
    if (t > 1.3 && come > 0.02) {
      const x0 = W - W * come;
      g.rect(x0, 25, W, 15, NONE);
      g.rect(x0, 26, W, 13, mix(C.green, page(g), 0.72));
      for (let x = 0; x < W; x += 2) {
        const h = 1 + Math.abs(sin(x * 0.37) * sin(x * 0.11 + 1)) * 5;
        g.rect(x0 + x, 32.5 - h, 1, h * 2, x0 + x < head ? C.gold : C.green);
      }
      g.rect(x0, 26, 2, 13, C.leaf);
    }
    if (head > 0) {
      g.rect(head - 1, 0, 3, H, NONE);
      g.rect(head, 0, 1, H, C.red);
    }
  }),
  film("under-the-limit", "Under the limit", "compress-video", 0.55, (g, t, k) => {
    const p = swing2(t);
    if (p < 0.02) show3(g, k, t);
    else small(g, 58 * 0.6 * p, 20 * 0.6 * p, W * (1 - 0.6 * p), H * (1 - 0.6 * p), (x, y) => mix(g.ink, view((x - 34.8 * p) / (1 - 0.6 * p), (y - 12 * p) / (1 - 0.6 * p), t), k));
    if (p > 0.3) tag(g, `${Math.round(64 - 56 * p)} MB`, 58, 29, C.red, 1, p);
  }),
  film("reel-to-file", "MOV in, MP4 out", "convert-video", 0.55, (g, t, k) => {
    WORD.forEach((_, i) => {
      if (i !== 1 && i !== 2) g.letter(i);
    });
    const run2 = over(t, 1, 4.4), a = t * 5;
    for (const i of [1, 2]) {
      const full = i === 1 ? 1 - run2 : run2, r = 5 + 6.4 * full;
      round(g, i, k, 13, 4 - 1.4 * k, (x, y) => {
        if (k < 0.95) return g.ink;
        const u = x - mid(i) + 0.5, v = y - 19.5, d = Math.hypot(u, v);
        if (d > 11.6) return g.ink;
        if (d < r && d > 4) return Math.floor(d + a) % 3 ? 5978658 : C.brown;
        const q = ((Math.atan2(v, u) + a) / TAU * 3 + 30) % 1;
        return d < 4 ? C.grey : q < 0.3 ? g.ink : g.dark ? 1842204 : 15132390;
      });
    }
    if (k < 0.95) return;
    for (let x = 37; x < 63; x++) g.rect(x, 34 + sin((x - 37) / 25 * Math.PI) * 3, 1, 3, (_, y) => (x + Math.floor(t * 30)) % 4 < 2 && y % 2 ? C.white : C.black);
    tag(g, "MOV", 12, 30, 7829367, 1, during(t, 0.9, 5, 0.2));
    tag(g, "MP4", 104, 0, C.red, 1, back(clamp((t - 3.6) / 0.3)) * during(t, 3.6, 5.3, 0.1));
  }),
  film("blow-the-dust-off", "From the attic", "avi-and-prores-to-mp4", 0.3, (g, t, k) => {
    const blow = clamp((t - 2) / 0.9), clean = over(t, 2.1, 3), up = 40 * (1 - back(clamp((t - 0.5) / 0.6))) * +(t < 1.2) - 0, out_ = over(t, 4.7, 5.4) * 44;
    back_(g, k, 0.85);
    if (t < 0.5) return;
    const y = 4 + up + out_;
    g.rect(28, y - 1, 60, 33, NONE);
    g.rect(29, y, 58, 31, 2829102);
    g.rect(29, y, 58, 2, 4868687);
    g.rect(36, y + 4, 44, 9, clean > 0.5 ? C.white : 13352862);
    text(g, clean > 0.5 ? "MP4" : "AVI 1998", clean > 0.5 ? 53 : 43, y + 6, clean > 0.5 ? C.red : 8022602);
    g.rect(42, y + 16, 32, 11, 1118483);
    for (const s of [0, 1]) {
      g.disc(48 + s * 20, y + 21.5, 4.4, C.grey);
      g.disc(48 + s * 20, y + 21.5, 2, 1118483);
      for (let q = 0; q < 3; q++) {
        const a = q * TAU / 3 + t * (clean > 0.5 ? 7 : 0);
        g.dot(48 + s * 20 + Math.cos(a) * 3, y + 21.5 + sin(a) * 3, C.black);
      }
    }
    for (let n = 0; n < 130; n++) {
      const x = 29 + rnd(n) * 58, Y = y + rnd(n, 3) * 31, f = clamp(blow * 1.7 - rnd(n, 5) * 0.7);
      if (f < 1) g.rect(x + f * f * 60, Y - f * 14 * rnd(n, 8), 2, 1, mix(C.tan, page(g), f * 0.8));
    }
    if (blow > 0 && blow < 1) for (let q = 0; q < 4; q++) {
      const x = 2 + blow * 20 + q % 2 * 6;
      g.rect(x, 10 + q * 5, 12, 1, C.sky);
      g.rect(x + 12, 9 + q * 5, 2, 1, C.sky);
    }
  }),
  film("three-frame-cat", "Three pictures, over and over", "video-to-gif", 0.5, (g, t, k) => {
    const n = frameOf(t, 5) % 3;
    low(g, k, 0.52);
    if (k < 0.9) return;
    const y = [6, 0, 3][n];
    g.sprite(CAT2[n], 45, y, CATS, { edge: true, scale: 2 });
    tag(g, "GIF", 106, 1, C.red, 1);
    for (let q = 0; q < 3; q++) g.rect(4 + q * 7, 3, 5, 5, q === n ? C.gold : g.faint);
  }),
  film("smooth-cat", "Smooth at last", "gif-to-video", 0.7, (g, t, k) => {
    low(g, k, 0.52);
    if (k < 0.9) return;
    const jerky = t < 2.7, u = jerky ? Math.floor(t * 4) / 4 : t, p = u * 0.8 % 1, x = -14 + p * 130, y = 8 - Math.abs(sin(p * Math.PI * 3)) * 9;
    if (!jerky) for (let q = 1; q < 6; q++) {
      const P = p - q * 0.025;
      if (P > 0) g.rect(-14 + P * 130 + 6, 16 - Math.abs(sin(P * Math.PI * 3)) * 9, 3, 2, mix(C.orange, page(g), q / 7));
    }
    g.sprite(CAT2[jerky ? Math.floor(t * 4) % 3 : frameOf(t, 12) % 3], x, y, CATS, { edge: true, scale: 2 });
    tag(g, jerky ? "GIF" : "MP4", 106, 1, jerky ? 7829367 : C.red, 1);
  }),
  film("one-by-one", "One picture after another", "video-to-pictures", 0.5, (g, t, k) => {
    const p = swing2(t);
    for (let n = 3; n > 0; n--) over_(g, n * 5 * p, -n * 3 * p, mix(hue(0.55 + n * 0.12), page(g), 0.25));
    show3(g, k, t);
  }),
  film("hold-it-there", "Hold it there", "grab-a-frame", 0.55, (g, t, k) => {
    const stop = Math.min(t, 2.4);
    show3(g, k, stop * 4);
    if (t > 2.4 && t < 2.9) {
      const f = 1 - (t - 2.4) * 2;
      g.word((x, y) => mix(view(x, y, stop * 4), C.white, f));
    }
    if (t > 2.4 && t < 5.2) {
      for (const [x, y, w, h] of [[36, 2, 8, 2], [36, 2, 2, 8], [72, 2, 8, 2], [78, 2, 2, 8], [36, 36, 8, 2], [36, 30, 2, 8], [72, 36, 8, 2], [78, 30, 2, 8]]) g.rect(x, y, w, h, C.red);
    }
  }),
  film("hamster-wheel", "Round and round again", "loop-video", 0.5, (g, t, k) => {
    WORD.forEach((_, i) => {
      if (i !== 2) g.letter(i, g.ink, { dx: (i < 2 ? -1 : 1) * 2.4 * k * +(i !== 0 && i !== 4) });
    });
    const x = 62, a = -t * 5;
    ring(g, x, 20, [12 + 6 * k, 20 - 1 * k, 19 * k], [4 + 11.4 * k, 12 + 4 * k, 16 * k], g.ink);
    if (k < 0.95) return;
    for (let q = 0; q < 14; q++) {
      const b = a + q * TAU / 14;
      g.line(x + Math.cos(b) * 15.4, 20 + sin(b) * 16, x + Math.cos(b) * 13, 20 + sin(b) * 13.4, g.soft);
    }
    const run2 = frameOf(t, 12) % 2;
    g.sprite(run2 ? ["........bb..", "...ttttttb..", "..tttttttkt.", ".ttttttttttp", ".tttwwwwwtt.", "..twwwwwww..", ".pp.....pp.."] : ["........bb..", "...ttttttb..", "..tttttttkt.", ".ttttttttttp", ".tttwwwwwtt.", "..twwwwwww..", "...pp.pp...."], x - 6, 25 + (run2 ? 0 : -1), { t: C.tan, b: C.brown, k: C.black, p: C.pink, w: C.white }, { edge: false });
  }),
  film("warmer-warmer", "A little warmer", "color-grade-video", 0.5, (g, t, k) => {
    const v = 0.5 - 0.48 * Math.cos(clamp((t - 0.6) / 4.6) * TAU), cold = 1 - v;
    show3(g, k, t, (c) => mix(c, v > 0.5 ? 16747050 : 3111935, Math.abs(v - 0.5) * 1.15));
    if (k < 0.7) return;
    for (let n = 0; n < 18 * clamp(cold * 2 - 1); n++) {
      const f = (t * 0.4 + rnd(n)) % 1;
      g.dot(rnd(n, 3) * W + sin(f * 7 + n) * 3, f * H, C.white);
    }
    g.rect(16, 29, 84, 9, NONE);
    g.rect(18, 32, 80, 3, (x) => mix(3111935, 16747050, (x - 18) / 80));
    g.disc(20 + v * 76, 33, 4.6, NONE);
    g.disc(20 + v * 76, 33, 3.6, C.white);
    g.disc(20 + v * 76, 33, 1.8, mix(3111935, 16747050, v));
  }),
  film("colour-cube", "The colour cube", "apply-lut-to-video", 0.5, (g, t, k) => {
    const on2 = during(t, 1.4, 5, 0.5);
    show3(g, k, t, (c) => mix(c, mix(C.deep, C.orange, clamp((c >> 8 & 255) / 255 * 1.2 - 0.1)), on2 * 0.75));
    if (k < 0.8) return;
    const a = t * 1.1, S = 9.5 * back(clamp((t - 0.6) / 0.5)), P = (x, y, z) => {
      const u = x * Math.cos(a) - z * sin(a), w = x * sin(a) + z * Math.cos(a);
      return [58 + u * S, 20 + (y * 0.86 + w * 0.42) * S, w * 0.86 - y * 0.42];
    }, dots = [];
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) for (let z = 0; z < 4; z++) {
      const p = P(x / 1.5 - 1, y / 1.5 - 1, z / 1.5 - 1);
      dots.push([...p, x * 85 << 16 | (3 - y) * 85 << 8 | z * 85]);
    }
    g.disc(58, 20, 18 * Math.min(1, S / 9), page(g));
    dots.sort((p, q) => p[2] - q[2]).forEach(([x, y, , c]) => {
      g.disc(x, y, 1.9, c);
    });
  }),
  film("cool-shades", "Through coloured glasses", "video-filters", 0.5, (g, t, k) => {
    const n = Math.floor((t - 0.6) / 1.25), f = clamp((t - 0.6) % 1.25 / 0.3), tints = [16732058, 3134146, 16756736, 8019199], c = tints[(n % 4 + 4) % 4], y = -34 * (1 - back(f)), on2 = t > 0.6 && t < 5.4;
    g.word((x, y0) => mix(g.ink, view(x, y0, t), k));
    if (!on2) return;
    const Y = y + (t > 5.1 ? -(t - 5.1) * 120 : 0);
    for (const e of [1.4, 0]) {
      g.rect(20 - e, 9 + Y - e, 62 + e * 2, 4 + e * 2, e ? NONE : C.black);
      for (const x of [37, 65]) for (let v = 0; v < 21; v++) {
        const w = v < 14 ? 12.5 : 12.5 - (v - 13) * 1.15;
        g.rect(x - w - e, 10 + v + Y - (e ? e : 0), w * 2 + e * 2, 1 + e * 2, e ? NONE : C.black);
      }
    }
    for (const x of [37, 65]) for (let v = 2; v < 18; v++) {
      const w = v < 14 ? 10.5 : 10.5 - (v - 13) * 1.1;
      g.rect(x - w, 10 + v + Y, w * 2, 1, (u, q) => mix(mix(view(u, q, t), c, 0.62), C.white, Math.abs(u + q - 58 - x + 30) < 2 ? 0.7 : 0));
    }
  }),
  film("pull-the-cord", "Somebody finds the light", "brighten-video", 0.6, (g, t, k) => {
    const pull = during(t, 1.7, 2.3, 0.22), on2 = t > 2 ? t < 2.25 && frameOf(t, 24) % 2 ? 0.3 : 1 : 0;
    show3(g, k, t, (c, x, y) => {
      const d = Math.hypot(x - 58, (y - 7) * 1.3) / 62;
      return mix(mix(460815, c, 0.22), mix(c, 16773296, clamp(0.65 - d)), on2 * clamp(1.6 - d));
    });
    if (k < 0.5) return;
    g.rect(57, 0, 3, 5, NONE);
    g.rect(58, 0, 1, 4, g.soft);
    g.disc(58, 9, 6.6, NONE);
    g.rect(56, 3, 5, 3, C.grey);
    g.disc(58, 9, 5.4, on2 ? C.gold : 7172728);
    g.rect(56, 6, 2, 2, on2 ? C.white : 10133670);
    g.rect(65, 0, 3, 19 + pull * 6, NONE);
    g.rect(66, 0, 1, 17 + pull * 6, C.tan);
    g.disc(66, 18 + pull * 6, 1.6, C.red);
    if (pull > 0) g.sprite([".kk.....", "kffk....", "kfffkkk.", ".kfffffk", "..kffffk"], 65, 18 + pull * 6, { k: C.black, f: C.skin }, { edge: true });
    if (on2 === 1) for (let q = 0; q < 9; q++) {
      const a = q / 9 * TAU + t * 0.4;
      g.line(58 + Math.cos(a) * 8, 9 + sin(a) * 8, 58 + Math.cos(a) * 11, 9 + sin(a) * 11, C.gold);
    }
  }),
  film("colour-runs-out", "Washed out", "black-and-white-video", 0.5, (g, t, k) => {
    const p = clamp((t - 0.9) / 2.6), back2 = over(t, 4.3, 5.2), edge2 = (x) => p * 54 - 8 - rnd(x >> 1) * 9 * (1 - p);
    show3(g, k, 0, (c, x, y) => y < edge2(x) && !dither(x, y, back2) ? grey4(c) : c);
    if (p > 0.1 && back2 < 1) {
      const h = 7 * Math.min(1, p * 1.2) * (1 - back2);
      for (let x = 0; x < W; x++) {
        const y = H - h - sin(x * 0.16 + t * 4) * 0.9;
        for (let v = Math.round(y); v < H; v++) g.dot(x, v, hue(x / W * 0.9 + sin(v + t * 2) * 0.03, 0.8, 0.55));
      }
      if (p < 1) for (let n = 0; n < 12; n++) {
        const x = rnd(n, 3) * W, y0 = Math.max(0, edge2(Math.round(x))), f = (t * 1.6 + rnd(n)) % 1;
        g.rect(x, y0 + f * (H - y0), 1, 4, hue(x / W * 0.9, 0.8, 0.55));
      }
    }
  }),
  film("bigger-blocks", "Bigger and bigger blocks", "blur-or-pixelate-video", 0.5, (g, t, k) => {
    const n = [1, 2, 4, 8, 4, 2, 1][Math.min(6, Math.floor(t / 0.86))];
    bent(g, (x, y) => {
      const u = Math.floor(x / n) * n + n / 2, v = Math.floor(y / n) * n + n / 2;
      return [n > 2 ? u : x, n > 2 ? v : y, mix(g.ink, view(u, v, 1), k)];
    });
  }),
  film("into-focus", "Into focus", "sharpen-and-denoise-video", 0.3, (g, t, k) => {
    const wob = 0.5 + 0.5 * Math.cos((t - 0.5) * 3.4), b = (t < 3.2 ? wob * (1 - over(t, 2.4, 3.2) * 0.9) : 0) * k;
    bent(g, (x, y) => [x + (rnd(x, y + frameOf(t)) - 0.5) * 9 * b, y + (rnd(y, x + frameOf(t)) - 0.5) * 9 * b, mix(g.ink, view(x, y), k)]);
    if (k < 0.8) return;
    const ok = t > 3.2, c = ok ? C.green : C.white, w = 21 + b * 9, h = 13 + b * 4;
    for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (const e of [1, 0]) {
      g.rect(58 + i * w - (i > 0 ? 6 : 0) - e, 20 + j * h - e, 7 + e * 2, 1 + e * 2, e ? NONE : c);
      g.rect(58 + i * w - e, 20 + j * h - (j > 0 ? 6 : 0) - e, 1 + e * 2, 7 + e * 2, e ? NONE : c);
    }
    if (ok && t < 3.5) g.word((x, y) => mix(view(x, y), C.white, 1 - (t - 3.2) / 0.3));
  }),
  film("worn-tape", "A worn tape", "old-film-and-vhs-effect", 0.5, (g, t, k) => {
    const n = frameOf(t, 10), band = t * 13 % (H + 12) - 6;
    bent(g, (x, y) => {
      const off = (Math.abs(y - band) < 4 ? (rnd(y, n) - 0.5) * 14 : sin(y * 0.6 + t * 6) * 0.8) * k;
      return [x + off, y, y % 3 === 2 ? mix(mix(g.ink, view(x, y, t), k), page(g), 0.3 * k) : mix(g.ink, mix(view(x, y, t), C.tan, 0.25), k)];
    });
    if (k > 0.5) {
      for (let x = 0; x < W; x++) if (rnd(x, n) > 0.6) g.rect(x, band + rnd(n, x) * 4, 2, 1, C.white);
      text(g, "PLAY", 2, 2, C.white, 1, true);
      g.sprite(["w..", "ww.", "www", "ww.", "w.."], 20, 2, { w: C.white }, { edge: true });
      text(g, `0:0${Math.floor(t)}`, 100, 33, C.white, 1, true);
    }
  }),
  film("torn-to-strips", "Torn to strips", "glitch-video", 0.5, (g, t, k) => {
    const n = frameOf(t, 9), on2 = k > 0.4 && rnd(n, 3) > 0.35 ? k : 0;
    if (on2) {
      over_(g, -3, 0, C.red, 0.8);
      over_(g, 3, 0, C.blue, 0.8);
    }
    bent(g, (x, y) => {
      const s = Math.floor(y / 5), off = rnd(s, n) > 0.6 ? (rnd(n, s) - 0.5) * 30 * on2 : 0;
      return [x + off, y];
    });
  }),
  film("pencil-then-ink", "Pencil, then ink", "cartoon-and-sketch-video", 0.55, (g, t, k) => {
    const draw2 = clamp((t - 0.6) / 2), fill = clamp((t - 2.7) / 1.4), px = draw2 * (W + 6), end = over(t, 4.9, 5.7), edge2 = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => letterAt(x + a, y + b) < 0);
    g.word((x, y) => {
      if (dither(x, y, end)) return g.ink;
      if (x < fill * (W + 20) - y % 7) {
        const c = photo(x / W, y / H, 0);
        return edge2(x, y) ? C.black : (c >> 22) * 85 << 16 | (c >> 14 & 3) * 85 << 8 | (c >> 6 & 3) * 85;
      }
      if (x < px) return edge2(x, y) ? g.ink : (x + y) % 5 === 0 && rnd(x, y) > 0.3 ? g.soft : mix(page(g), g.faint, 0.35);
      return g.ink;
    });
    if (draw2 > 0 && draw2 < 1) g.sprite(PENCIL, px, 12 + sin(t * 24) * 13, { y: C.gold, r: C.pink, k: g.dark ? C.white : C.black }, { edge: true });
    if (fill > 0 && fill < 1) g.sprite([".....bb", "....bbb", "...bbb.", "..gbb..", ".kgg...", "kkk....", "kk....."], fill * (W + 20) - 6, 14 + sin(t * 19) * 12, { b: C.red, g: C.grey, k: C.black }, { edge: true });
    void k;
  }),
  film("light-gets-in", "Light gets in", "video-glow-and-light-leaks", 0.5, (g, t, k) => {
    const x0 = 58 + sin(t * 0.9) * 60;
    for (let n = 3; n > 0; n--) for (const [a, b] of [[n, 0], [-n, 0], [0, n], [0, -n]]) over_(g, a * k, b * k, mix(C.orange, page(g), n * 0.25), 0.5);
    show3(g, k, t, (c, x, y) => mix(c, C.gold, clamp(1 - Math.abs(x - x0 + (y - 20) * 0.6) / 26) * 0.9));
  }),
  film("mirrors", "All done with mirrors", "video-effects", 0.5, (g, t, k) => {
    show3(g, k, t, (c, x, y) => {
      const a = Math.atan2(y - 20, x - 58), r = Math.hypot(y - 20, x - 58), q = Math.abs((a / TAU * 8 + 100) % 2 - 1);
      return hue(q * 0.35 + r * 0.012 - t * 0.18);
    });
  }),
  film("weather-report", "And now the weather", "green-screen-remover", 0.65, (g, t, k) => {
    const key = clamp((t - 1.7) / 0.9), roll = H * k;
    for (let y = 0; y < roll; y++) for (let x2 = 0; x2 < W; x2++) {
      if (letterAt(x2, y) >= 0) continue;
      const on2 = key * 1.2 > rnd(x2 >> 1, y >> 1) * 0.4 + x2 / W * 0.8;
      const land = Math.hypot((x2 - 44) / 34, (y - 21) / 15) + sin(x2 * 0.4) * 0.07 + sin(y * 0.7) * 0.06 < 1;
      g.dot(x2, y, !on2 ? 3458905 : land ? (x2 + y) % 9 ? C.leaf : 2794320 : (x2 + frameOf(t, 3)) % 11 === 0 && y % 6 === 2 ? C.sky : 3108804);
    }
    g.word();
    if (k < 0.9) return;
    if (key === 1) {
      const p = back(clamp((t - 2.7) / 0.3));
      for (const [x2, y, s] of [[37, 14, 0], [62, 26, 1]]) {
        if (!s) {
          g.disc(x2, y, 4.6 * p, NONE);
          g.disc(x2, y, 3.6 * p, C.gold);
        } else {
          g.disc(x2 - 2, y, 3.4 * p, C.white);
          g.disc(x2 + 2, y - 1, 4 * p, C.white);
          for (let q = 0; q < 3; q++) g.rect(x2 - 3 + q * 3, y + 4 + (frameOf(t, 7) + q) % 4, 1, 2, C.blue);
        }
      }
    }
    const x = 100, arm = sin(t * 3) * 2;
    g.disc(x, 11, 5, NONE);
    g.rect(x - 6, 15, 13, 26, NONE);
    g.disc(x, 11, 4, C.skin);
    g.rect(x - 4, 6, 8, 3, C.brown);
    g.rect(x - 5, 16, 11, 24, C.deep);
    g.rect(x - 1, 16, 3, 8, C.white);
    g.rect(x, 17, 1, 7, C.red);
    g.rect(x - 2, 11, 1, 1, C.black);
    g.line(x - 5, 19, x - 16, 16 + arm, NONE, 5);
    g.line(x - 5, 19, x - 16, 16 + arm, C.deep, 3);
    g.disc(x - 17, 16 + arm, 2, C.skin);
  }),
  film("peeled-away", "Peeled away", "transparent-video", 0.5, (g, t, k) => {
    const p = over(t, 1, 2.6) * (1 - over(t, 4.2, 5.3)), fold = p * (W + 30);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (letterAt(x, y) >= 0) continue;
      const d = x + (H - y) * 0.5;
      if (d < fold - 12) {
        if (dither(x, y, k)) g.dot(x, y, ((x >> 2) + (y >> 2)) % 2 ? g.dark ? 4934475 : 13816530 : g.dark ? 3552822 : 16053492);
      } else if (dither(x, y, k)) g.dot(x, y, view(x, y, t));
    }
    g.word();
    if (p > 0.02 && p < 0.98) for (let y = 0; y < H; y++) {
      const x = fold - (H - y) * 0.5;
      for (let u = -12; u < 4; u++) g.dot(x + u, y - 2 + sin((u + 12) / 16 * Math.PI) * -2, mix(15329769, 10197915, Math.abs(u + 4) / 9));
    }
  }),
  film("said-and-written", "Said and written", "burn-in-subtitles", 0.5, (g, t, k) => {
    const n = Math.floor((t - 0.7) / 1.25), f = t - 0.7 - n * 1.25, s = ["HELLO!", "IS THIS ON?", "IT IS NOW", "GOOD"][n], who = n % 2;
    WORD.forEach((_, i) => {
      if (i !== 1 && i !== 2) g.letter(i, mix(g.ink, g.faint, k * 0.7));
    });
    for (const i of [1, 2]) {
      const talk = i - 1 === who && f < 0.9 && s;
      round(g, i, k, 11.6, 4 * (1 - k), mix(g.ink, i === 1 ? C.skin : 10118468, k), 20 - 5 * k);
      if (k < 0.95) continue;
      const x = mid(i) - 0.5, y = 14.5;
      for (let u = -10; u <= 10; u++) g.rect(x + u, y - 11 + Math.abs(u) * 0.45, 1, i === 1 ? 4 : 6 - Math.abs(u) * 0.3, i === 1 ? C.orange : C.black);
      const o = talk ? 1 + 2.2 * Math.abs(sin(t * 13)) : 0.4;
      for (const d of [-4, 4]) g.rect(x + d - (i === 1 ? -1 : 1), y - 2, 2, 3, C.black);
      g.rect(x - 3, y + 4 - o / 2, 6, Math.max(1, o * 1.6), C.wine);
    }
    if (s && k > 0.9) {
      const w = textWidth(s) + 8;
      g.rect(58 - w / 2 - 1, 29, w + 2, 11, NONE);
      g.rect(58 - w / 2, 30, w, 9, C.black);
      text(g, s.slice(0, Math.ceil(f * 16)), 58 - w / 2 + 4, 32, who ? C.gold : C.white);
    }
  }),
  film("typed-over", "Typed over it", "text-on-video", 0.6, (g, t, k) => {
    show3(g, k, t, (c) => mix(c, page(g), 0.35));
    const n = Math.min(10, Math.floor((t - 0.7) * 6)) - Math.max(0, Math.floor((t - 4.4) * 14)), s = "MY HOLIDAY".slice(0, Math.max(0, n));
    if (k < 0.8) return;
    const drop = t > 2.6 ? sin(clamp((t - 2.6) / 0.5) * Math.PI) * -4 : 0;
    if (s.trim()) text(g, s, 19, 15 + drop, t > 2.6 ? C.orange : g.ink, 2, true);
    if (frameOf(t, 4) % 2 && t < 2.6) {
      const x = 20 + (s ? textWidth(s.trimEnd() || "I", 2) : 0) + 2;
      g.rect(x - 1, 13, 4, 14, NONE);
      g.rect(x, 14, 2, 12, C.red);
    }
  }),
  film("stamped", "Stamped in the corner", "watermark-video", 0.55, (g, t, k) => {
    show3(g, k, t);
    const hitAt = 1.7, down = t < hitAt ? into(clamp((t - 1.2) / 0.5)) : 1 - over(t, 1.9, 2.4), y = -34 + 32 * down;
    if (t > hitAt && t < 5.3) {
      const fade = over(t, 4.8, 5.3);
      for (let v = 0; v < 15; v++) for (let u = 0; u < 34; u++) {
        const e = u < 1 || v < 1 || u > 32 || v > 13;
        if (e && !dither(u, v, fade)) g.dot(81 + u, 24 + v, C.red);
        else if (!e && !dither(u, v, fade + 0.1)) g.dot(81 + u, 24 + v, NONE);
      }
      if (fade < 0.5) small(g, 84, 27, 28, 9, C.red);
    }
    if (down > 0 && t > 1.2 && t < 2.5) {
      g.rect(80, y + 14, 36, 13, NONE);
      g.rect(81, y + 18, 34, 8, 8014379);
      g.rect(81, y + 24, 34, 2, C.red);
      g.rect(94, y + 6, 8, 12, C.brown);
      g.disc(98, y + 4, 5.6, C.brown);
      g.rect(95, y + 1, 2, 3, C.tan);
    }
  }),
  film("one-in-the-other", "One inside the other", "picture-in-picture", 0.55, (g, t, k) => {
    show3(g, k, t);
    const p = over(t, 0.9, 1.9) * (1 - over(t, 4.4, 5.2)), w = 46 * p, h = 18 * p;
    if (p > 0.05) {
      const x = 68 + 46 - w, y = 21 + 18 - h;
      g.rect(x - 1, y - 1, w + 2, h + 2, NONE);
      g.rect(x, y, w, h, C.red);
      small(g, x + 3 * p, y + 3 * p, w - 6 * p, h - 6 * p, C.white);
    }
  }),
  film("dropped-on-the-table", "Last summer", "photo-slideshow", 0.6, (g, t, k) => {
    back_(g, k, 0.8);
    const at = [[16, 21, -0.18], [44, 19, 0.12], [72, 21, -0.08], [99, 19, 0.2]];
    at.forEach(([x, y, a], n) => {
      const f = clamp((t - 0.7 - n * 0.62) / 0.35), gone = into(clamp((t - 4.6 - n * 0.1) / 0.45));
      if (f <= 0 || gone >= 1) return;
      const z = 1 + (1 - f) * 0.8, Y = y - (1 - f) * 30 + gone * 46, A = a + (1 - f) * 0.9, c = Math.cos(A), s = sin(A);
      for (let v = -24; v <= 24; v++) for (let u = -22; u <= 22; u++) {
        const p = (u * c + v * s) / z, q = (v * c - u * s) / z;
        if (Math.abs(p) > 13 || q < -14 || q > 17) continue;
        const inn = Math.abs(p) < 11 && q > -12 && q < 9, edge2 = Math.abs(p) > 12 || q < -13 || q > 16;
        g.dot(x + u, Y + v, edge2 ? 9408399 : inn ? mix(photo((p + 11) / 22 * 0.6 + n * 0.1, (q + 12) / 21, n), hue(n * 0.27 + 0.05), 0.28) : C.white);
      }
    });
  }),
  film("cover-and-song", "A face for the song", "picture-and-sound-to-video", 0.55, (g, t, k) => {
    const p = k, play2 = clamp((t - 1.3) / 3.4), bx = 0;
    WORD.forEach((_, i) => {
      if (i < 2) return;
    });
    bent(g, (x, y) => {
      if (x < 42) return [x, y, mix(g.ink, page(g), p)];
      const h = 0.12 + 0.88 * Math.abs(sin(x * 0.31) * sin(x * 0.13 + 2)) * (k === 1 ? 0.75 + 0.25 * sin(t * 12 + x) : 1), s = 1 - p * (1 - h);
      return p > 0.5 && x % 4 === 3 ? null : [x, 20 + (y - 20) / Math.max(0.05, s), mix(g.ink, C.blue, x < 44 + play2 * 72 && t > 1.3 && t < 5 ? p : 0)];
    });
    if (p > 0.1) {
      const y = 40 - 40 * back(p);
      g.rect(bx, y, 40, 40, NONE);
      g.rect(bx + 1, y + 1, 37, 38, 2825564);
      g.disc(bx + 19, y + 15, 9, C.orange);
      for (let q = 0; q < 6; q++) g.rect(bx + 9, y + 12 + q * 3, 21, 1, 2825564);
      for (let q = 0; q < 5; q++) g.rect(bx + 1, y + 27 + q * 3, 37, 1, C.pink);
      for (let q = -4; q <= 4; q++) g.line(bx + 19 + q * 2, y + 26, bx + 19 + q * 9, y + 39, C.pink);
      g.rect(bx, y, 1, 40, page(g));
      g.rect(bx + 38, y, 3, 40, NONE);
    }
  }),
  film("curtain-up", "Curtain up", "fade-video", 0.5, (g, t, k) => {
    const open = over(t, 1.2, 2.5) * (1 - over(t, 3.7, 4.8)), w = 60 * (1 - open * 0.86), come = -44 * (1 - k);
    show3(g, k, t);
    for (const s of [0, 1]) for (let u = 0; u < w; u++) {
      const fold = sin(u / w * 26 + t * 1.5 * open), x = s ? W - 1 - u : u, hem = H - 1 + sin(u * 0.6) * 1;
      g.rect(x, come, 1, hem, mix(11542062, 5900822, (fold + 1) / 2));
      g.rect(x, come + hem - 3, 1, 2, C.gold);
    }
    g.rect(0, come, W, 5, C.wine);
    for (let x = 0; x < W; x += 8) {
      g.disc(x + 4, come + 5, 3.4, C.wine);
      g.rect(x + 2, come + 7, 4, 1, C.gold);
    }
  }),
  film("nobody-saw-me", "Blocks go along with it", "blur-part-of-a-video", 0.5, (g, t, k) => {
    back_(g, k, 0.75);
    if (k < 0.7) return;
    const x = -10 + (t - 0.7) / 4.6 * (W + 16), n = frameOf(t, 7) % 2, j = n;
    g.rect(x - 5, 17 - j, 11, 23, NONE);
    g.disc(x, 12 - j, 7, NONE);
    g.rect(x - 4, 18 - j, 9, 12, C.red);
    g.rect(x - 4, 30 - j, 3, 9 + j - (n ? 2 : 0), C.deep);
    g.rect(x + 2, 30 - j, 3, 9 + j - (n ? 0 : 2), C.deep);
    g.line(x - 4, 20 - j, x - 7, 27 - (n ? 4 : 0), C.red, 2);
    g.line(x + 4, 20 - j, x + 7, 27 - (n ? 0 : 4), C.red, 2);
    for (let v = 0; v < 5; v++) for (let u = 0; u < 5; u++) g.rect(x - 10 + u * 4, 2 - j + v * 4, 4, 4, [C.skin, C.tan, C.brown, 14260844, 16239011][Math.floor(rnd(u + frameOf(t, 6) * 3, v) * 5)]);
    for (const e of [[-11, 1], [10, 1]]) g.rect(x + e[0], e[1] - j, 1, 22, C.white);
    g.rect(x - 11, 1 - j, 22, 1, C.white);
    g.rect(x - 11, 22 - j, 22, 1, C.white);
  }),
  film("hands-off", "Steady hands", "stabilize-video", 0.5, (g, t, k) => {
    const wild = (1 - over(t, 2, 3)) * k, f = frameOf(t, 14), dx = (rnd(f, 1) - 0.5) * 9 * wild, dy = (rnd(f, 2) - 0.5) * 7 * wild;
    bent(g, (x, y) => [x - dx, y - dy, mix(g.ink, view(x, y), k)]);
    if (k > 0.8) {
      const c = wild > 0.5 ? C.red : C.green, b = dx * 2.4;
      g.rect(41, 31, 35, 8, NONE);
      g.rect(42, 32, 33, 6, mix(c, page(g), 0.5));
      g.disc(58 + b, 34.5, 2.6, c);
      for (const x of [53, 63]) g.rect(x, 32, 1, 6, g.dark ? C.white : C.black);
    }
  }),
  film("scope-lines", "On the scope", "video-scopes", 0.5, (g, t, k) => {
    g.word((x, y) => mix(g.ink, g.faint, k * 0.7 * +(letterAt(x, y) >= 0)));
    if (k < 0.4) return;
    for (const y of [2, 11, 20, 29, 38]) for (let x = 0; x < W; x += 3) g.dot(x, y, g.soft);
    for (const [c, o] of [[C.red, 0], [C.green, 2], [C.blue, 4]]) for (let x = 0; x < W * clamp((k - 0.4) * 2); x++) {
      const v = view(x, 14 + o * 4, t), q = (v >> [16, 8, 0][o / 2] & 255) / 255, y = 37 - q * 33 + sin(x * 0.5 + t * 9) * 0.8;
      g.rect(x, y - 1, 1, 3, mix(c, page(g), 0.55));
      g.dot(x, y, c);
    }
  }),
  film("slides-that-run", "Slides that run", "slides-to-video", 0.5, (g, t, k) => {
    back_(g, k, 0.8);
    if (k < 0.5) return;
    const roll = Math.max(0, t - 2) * 34, film_ = over(t, 1.4, 2.1) * (1 - over(t, 4.9, 5.5));
    if (film_ > 0) for (const y of [0, 34]) g.rect(0, y + (y ? 6 : -6) * (1 - film_), W, 6, (x) => (x + Math.floor(roll)) % 7 < 3 ? C.white : C.black);
    for (let n = -1; n < 9; n++) {
      const x = 4 + n * 38 - roll, up = back(clamp((t - 0.5 - Math.max(0, n) * 0.22) / 0.35)) * (1 - over(t, 5, 5.5));
      if (x < -40 || x > W || up <= 0.05 || t < 0.5 + Math.max(0, n) * 0.22) continue;
      const y = 7 + (1 - up) * 34, c = [C.orange, C.blue, C.green, C.violet][(n + 4) % 4];
      g.rect(x - 1, y - 1, 34, 27, NONE);
      g.rect(x, y, 32, 25, C.white);
      g.rect(x, y, 32, 6, c);
      if (n % 3 === 0) for (let q = 0; q < 4; q++) g.rect(x + 5 + q * 6, y + 22 - (4 + (q * 5 + n * 3) % 10), 4, 4 + (q * 5 + n * 3) % 10, c);
      else if (n % 3 === 1) g.disc(x + 16, y + 15, 6.5, (u, v) => Math.atan2(v - y - 15, u - x - 16) < 0.6 ? c : mix(c, C.white, 0.5));
      else for (let q = 0; q < 4; q++) g.rect(x + 4, y + 9 + q * 4, [22, 18, 24, 12][q], 2, 12172996);
    }
  })
];

// ../../../../../home/claude/tools/src/app/pixels/tools-convert.ts
var plate = (g, s, t, a, b, c = C.black, x = 58, y = 12) => tag(g, s, x, y, c, 2, back(span(t, a, a + 0.3)) * (1 - over(t, b - 0.3, b)));
var CONVERT = [
  {
    id: "pages-to-pictures",
    title: "Pages become pictures",
    tier: "common",
    tools: ["pdf-to-images"],
    about: ["pdf", "image"],
    seconds: 5.6,
    start: () => (g, t) => WORD.forEach((l, i) => {
      const a = over(t, 0.3 + i * 0.22, 0.95 + i * 0.22) - over(t, 3.6 + i * 0.2, 4.25 + i * 0.2), k = Math.cos(a * Math.PI), w = l.w * Math.max(0.04, Math.abs(k)), x = mid(i) - w / 2, shut = a <= 0;
      if (shut) {
        g.letter(i, g.ink);
        return;
      }
      if (k > 0) {
        g.rect(x, 0, w, 40, mix(paper(g), g.dark ? 2434341 : 16777215, 0));
        g.letter(i, C.black, { sx: Math.abs(k) });
      } else {
        g.rect(x, 0, w, 40, (u, v) => {
          const p = (u - x) / w;
          return u <= x || u >= x + w - 1.01 || v < 1 || v > 38 ? C.white : photo((i + p) / 5, v / 40, t);
        });
      }
    })
  },
  {
    id: "stack-up",
    title: "Pictures on a page",
    tier: "common",
    tools: ["images-to-pdf"],
    about: ["image", "pdf"],
    seconds: 5.8,
    start: () => (g, t) => {
      const swap = stay(t, 0.1, 5.5, 0.4), pack = over(t, 2.6, 3.3) * (1 - over(t, 4.3, 5));
      WORD.forEach((l, i) => {
        const f = out(span(t, 0.2 + i * 0.3, 0.7 + i * 0.3)) * (1 - over(t, 5, 5.5)), dx = (58 - mid(i)) * pack, h = 34 * f;
        g.letter(i, swap > 0.3 && f > 0 ? (_x, y2) => y2 > 39 * f ? g.ink : NONE : g.ink);
        if (f <= 0) return;
        const x = l.x + dx + (l.w - 22) / 2 * pack, w = l.w + (22 - l.w) * pack, y = 3 + (1 - f) * -30 + (i - 2) * 0.8 * pack;
        g.rect(x - 1, y - 1, w + 2, h + 2, NONE);
        g.rect(x, y, w, h, C.white);
        g.rect(x + 2, y + 2, w - 4, h - 8, (u, v) => photo((u - x) / w * 0.7 + i * 0.06, (v - y) / h * 1.15, i));
      });
      if (pack > 0.9) {
        g.rect(43, 0, 30, 40, NONE);
        sheet(g, 44, 1, 28, 38, C.blue, false);
        g.rect(47, 7, 22, 14, (x, y) => photo((x - 47) / 22, (y - 7) / 14));
        tag(g, "PDF", 58, 25, C.red, 1);
      }
    }
  },
  {
    id: "just-the-words",
    title: "Just the words",
    tier: "common",
    tools: ["pdf-to-text"],
    about: ["pdf", "text"],
    seconds: 5.8,
    start: (seed) => (g, t) => {
      const drain = over(t, 0.4, 3) * 44, fill_ = over(t, 4.6, 5.5) * 44;
      g.word((_x, y) => y >= drain || y < fill_ - 2 ? g.ink : NONE);
      const S = "TOOLSABCDEFGH1234";
      for (let n = 0; n < 46; n++) {
        const col = n % 23, row = Math.floor(n / 23), a = 0.5 + rnd(n, seed) * 2, p = span(t, a, a + 0.9), y = -6 + (row ? 27 : 34) * bounce(p) + 6;
        if (p <= 0 || t > 4.6 + col * 0.03) continue;
        text(g, S[n * 7 % S.length].replace(/[MNW]/, "A"), col * 5 + 1, y - (row ? 0 : 1), p < 1 ? C.blue : g.dark ? C.white : C.black, 1, true);
      }
      if (t > 3.3 && t < 4.7) plate(g, "TXT", t, 3.3, 4.7, C.blue, 58, 5);
    }
  },
  {
    id: "word-for-word",
    title: "Word for word",
    tier: "common",
    tools: ["pdf-to-word", "document-studio"],
    about: ["pdf", "text"],
    seconds: 6,
    start: () => (g, t) => {
      const n = Math.floor((t - 0.5) / 0.85), live = t > 0.5 && t < 4.75, slant = live && n === 1 ? 0.22 : 0, p = Math.min(1, (t - 0.5) % 0.85 / 0.2);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const l = letterAt(Math.round(x + (y - 20) * slant * p), y);
        if (l >= 0) g.dot(x, y, live && n === 3 ? LAMPS[l % 4] : t > 2.2 && t < 5.3 ? mix(g.ink, C.blue, n === 2 ? p : 1 - over(t, 4.75, 5.3)) : g.ink);
      }
      if (live && n === 0) {
        for (const d of [1, 2]) for (let y = 0; y < H; y++) for (let x = W - 1; x > 0; x--) if (d <= 2 * p && letterAt(x - d, y) >= 0 && letterAt(x, y) < 0) g.dot(x, y, g.ink);
      }
      if (live && n === 2) {
        g.rect(0, 35, 116 * p, 5, NONE);
        g.rect(0, 37, 116 * p, 2, C.red);
      }
      const bar = stay(t, 0.2, 5.6, 0.3);
      if (bar > 0) {
        const y = 41 - 12 * bar;
        g.rect(33, y - 1, 51, 13, NONE);
        g.rect(34, y, 49, 12, C.deep);
        ["B", "I", "U", "A"].forEach((s, k) => {
          const x = 37 + k * 12;
          if (live && n === k) g.rect(x - 1, y + 1, 9, 10, C.white);
          text(g, s, x + (s === "I" ? 3 : 2), y + 3, live && n === k ? C.deep : C.white);
          if (s === "U") g.rect(x + 2, y + 9, 3, 1, live && n === k ? C.deep : C.white);
        });
      }
    }
  },
  {
    id: "cells",
    title: "Into cells",
    tier: "common",
    tools: ["pdf-to-excel", "sheet-studio"],
    about: ["pdf", "number"],
    seconds: 6,
    start: () => (g, t) => {
      const p = stay(t, 0.2, 5.6, 0.8), lines = over(t, 0.3, 1.3);
      g.word((x, y) => dither(x, y, p) ? mix(g.ink, C.leaf, 0.85) : g.ink);
      if (p <= 0) return;
      const grid_ = g.dark ? 9079434 : 12434877;
      for (let x = 0; x <= W; x += 23) for (let y = 0; y < H * lines * (p === 1 ? 1 : p); y++) g.dot(Math.min(W - 1, x), y, grid_);
      for (let y = 0; y <= H; y += 10) for (let x = 0; x < W * lines * p; x++) g.dot(x, Math.min(H - 1, y), grid_);
      const k = Math.floor((t - 1.3) / 0.22);
      if (t > 1.3 && t < 5.3) {
        for (let n2 = 0; n2 < Math.min(k, 15); n2++) {
          if (t > 4.95 + n2 * 0.02) continue;
          const cx = n2 % 5, cy = Math.floor(n2 / 5), v = `${Math.floor(rnd(n2, 2) * 89 + 10)}`;
          g.rect(cx * 23 + 1, cy * 10 + 1, 22, 9, paper(g));
          text(g, v, cx * 23 + 13, cy * 10 + 3, C.black);
        }
        const n = Math.min(14, k), done = k > 14;
        g.frame(done ? 92 : n % 5 * 23, done ? 30 : Math.floor(n / 5) * 10, 24, 11, C.green);
        if (done) {
          g.rect(0, 31, 115, 8, C.leaf);
          text(g, "=TOTAL", 4, 33, C.white);
          text(g, `${Array.from({ length: 15 }, (_, i) => Math.floor(rnd(i, 2) * 89 + 10)).reduce((a, b) => a + b)}`, 100, 33, C.white);
        }
      }
    }
  },
  {
    id: "next-slide",
    title: "Next slide",
    tier: "common",
    tools: ["pdf-to-powerpoint", "slides-studio"],
    about: ["pdf"],
    seconds: 6.2,
    start: () => (g, t) => {
      const at = over(t, 0.5, 1) + over(t, 2, 2.5) + over(t, 3.5, 4) + over(t, 5, 5.5), off = (n) => Math.round((n - at) * W);
      for (const n of [0, 4]) if (Math.abs(off(n)) < W) {
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) g.dot(x + off(n), y, g.ink);
      }
      for (const [n, c] of [[1, C.orange], [2, C.deep], [3, C.violet]]) {
        const x = off(n);
        if (Math.abs(x) >= W) continue;
        g.rect(x, 0, W, H, c);
        if (n === 1) for (let k = 0; k < 6; k++) {
          const h = 28 * [0.35, 0.5, 0.42, 0.7, 0.82, 1][k] * back(span(t, 1 + k * 0.08, 1.4 + k * 0.08));
          g.rect(x + 14 + k * 15, 36 - h, 11, h, k === 5 ? C.gold : C.white);
        }
        if (n === 2) {
          const a = over(t, 2.5, 3.1) * TAU;
          g.disc(x + 32, 20, 16, (u, v) => {
            const d = (Math.atan2(v - 20, u - x - 32) + TAU + 1.57) % TAU;
            return d > a ? NONE : d < 2.4 ? C.gold : d < 4 ? C.red : C.white;
          });
          for (let k = 0; k < 3; k++) {
            g.rect(x + 60, 8 + k * 10, 6, 6, [C.gold, C.red, C.white][k]);
            g.rect(x + 70, 10 + k * 10, [34, 24, 30][k], 2, C.white);
          }
        }
        if (n === 3) {
          small(g, x + 23, 6, 70, 24, C.white);
          g.rect(x + 38, 34, 40, 2, C.gold);
        }
        for (let k = 0; k < 3; k++) g.rect(x + 53 + k * 4, 38, 2, 1, k === n - 1 ? C.white : C.black);
      }
    }
  },
  {
    id: "view-source",
    title: "View source",
    tier: "common",
    tools: ["pdf-to-html"],
    about: ["pdf", "dev"],
    seconds: 5.8,
    start: () => (g, t) => {
      const p = stay(t, 0.2, 5.5, 0.5), k = 1 - 0.36 * p;
      small(g, 16 * p, 12 * p, W * k, H * k, g.ink);
      if (p < 0.4) return;
      const s = clamp((p - 0.4) / 0.6), c = (n2) => LAMPS[Math.floor(t * 2 + n2) % 4];
      for (const [d, x] of [[-1, 1], [1, 102]]) {
        for (let j = 0; j < 14; j++) {
          const u = Math.abs(j - 6.5);
          g.rect(x + (d < 0 ? u * 0.9 : 8 - u * 0.9) + (1 - s) * d * 14, 18 + j, 3, 1, C.red);
        }
        if (d > 0) g.line(x - 8 + (1 - s) * 14, 32, x - 3 + (1 - s) * 14, 17, C.red, 2);
      }
      const n = Math.floor((t - 0.9) * 9);
      if (t > 0.9 && t < 5) {
        text(g, "<H1>TOOLS</H1>".slice(0, clamp(n, 0, 14)), 30, 3, c(0));
        if (n % 4 < 2) g.rect(30 + (n > 0 ? textWidth("<H1>TOOLS</H1>".slice(0, clamp(n, 1, 14))) + 2 : 0), 2, 1, 7, g.ink);
      }
    }
  },
  {
    id: "key-value",
    title: "Keys and values",
    tier: "common",
    tools: ["pdf-to-json"],
    about: ["pdf", "dev"],
    seconds: 5.8,
    start: () => (g, t) => {
      const p = stay(t, 0.2, 5.5, 0.5);
      if (p === 0) {
        g.word();
        return;
      }
      const rows = ['"T":1', '"O":2', '"O":3', '"L":4', '"S":5'];
      WORD.forEach((_, i) => {
        const a = over(t, 0.3 + i * 0.2, 0.8 + i * 0.2) * (1 - over(t, 4.6 + i * 0.1, 5.1 + i * 0.1)), k = 1 - 0.78 * a, col = i < 3 ? 0 : 1, row = i < 3 ? i : i - 3, X = 26 + col * 44, Y = 9 + row * 12;
        g.letter(i, a > 0.8 ? LAMPS[i % 4] : g.ink, { sx: k, sy: k, dx: (X - mid(i)) * a, dy: (Y - 20) * a, foot: 0.5 });
        if (a > 0.95) {
          g.rect(X - 8, Y - 5, 32, 10, NONE);
          text(g, rows[i].slice(0, clamp(Math.floor((t - 0.8 - i * 0.2) * 16), 0, 5)), X - 7, Y - 2, LAMPS[i % 4]);
        }
      });
      const b = clamp(p * 1.4 - 0.4);
      if (b > 0) for (const d of [0, 1]) {
        const x = d ? 112 : 3, s = d ? -1 : 1, h = 36 * b, y = 20 - h / 2;
        g.rect(Math.min(x, x + s * 5), y, 6, 2, g.ink);
        g.rect(x, y, 2, h / 2 - 2, g.ink);
        g.rect(x - (d ? -1 : 2), 19, 3, 2, g.ink);
        g.rect(x, y + h / 2 + 2, 2, h / 2 - 2, g.ink);
        g.rect(Math.min(x, x + s * 5), y + h - 2, 6, 2, g.ink);
      }
    }
  },
  {
    id: "jpg-blocks",
    title: "Eight by eight",
    tier: "common",
    tools: ["image-to-jpg"],
    about: ["image"],
    seconds: 5.6,
    start: () => (g, t) => {
      const block = (x, y) => (x >> 3) + (y >> 3) * 15, turn2 = (x, y) => {
        const a = 0.3 + rnd(block(x, y)) * 1.4, b = 4 + rnd(block(x, y), 3) * 1.2;
        return over(t, a, a + 0.25) * (1 - over(t, b, b + 0.25));
      };
      g.word((x, y) => {
        const p = turn2(x, y);
        return p > 0.5 ? picture((x >> 3 << 3) + 4 + ((x & 7) - 4) * 0.4, (y >> 3 << 3) + 4 + ((y & 7) - 4) * 0.4) : p > 0 ? C.white : g.ink;
      });
      if (t > 1.8 && t < 4.2) {
        const n = frameOf(t, 6), x = n * 3 % 14 * 8, y = n * 2 % 5 * 8;
        if (letterAt(x + 4, y + 4) >= 0) g.frame(x, y, 8, 8, C.gold);
      }
      plate(g, "JPG", t, 1.8, 4.2, C.yellow, 58, 11);
    }
  },
  {
    id: "png-clear",
    title: "Nothing behind it",
    tier: "common",
    tools: ["image-to-png"],
    about: ["image"],
    seconds: 5.6,
    start: () => (g, t) => {
      const wipe = over(t, 0.3, 1.7) * 132 - 8, back_2 = over(t, 4, 5.3) * 132 - 8, sweep = (t - 2) * 90;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x + (y >> 2) * 2 < wipe && x + (y >> 2) * 2 >= back_2) g.dot(x, y, clear(g, x, y));
      g.word((x, y) => Math.abs(x + y * 0.6 - sweep) < 5 ? C.white : x < wipe && x >= back_2 ? mix(hue(x / W * 0.8 + 0.5), g.ink, 0.1) : g.ink);
      for (const x of [wipe, back_2]) if (x > 0 && x < W) {
        g.rect(x - 1, 0, 6, H, NONE);
        g.rect(x, 0, 4, H, C.pink);
        g.rect(x + 1, 0, 1, H, C.white);
      }
    }
  },
  {
    id: "webp-web",
    title: "Spun for the web",
    tier: "common",
    tools: ["image-to-webp"],
    about: ["image"],
    seconds: 6,
    start: () => (g, t) => {
      const grow = over(t, 0.3, 2.2), gone = over(t, 4.9, 5.7), cx = 104, cy = 5, c = g.dark ? 14674418 : 8360869, spin = (x, y2) => {
        if (!dither(x, y2, gone) && !(letterAt(x, y2) >= 0 && false)) g.dot(x, y2, letterAt(x, y2) >= 0 ? mix(g.ink, C.blue, 0.75) : c);
      };
      g.word();
      for (let k = 0; k < 11; k++) {
        const a = 1.2 + k * 0.205, n = 120 * clamp(grow * 1.6 - k * 0.05);
        for (let r = 0; r < n; r++) spin(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r));
      }
      for (let q = 1; q < 11; q++) {
        if (grow < 0.4 + q * 0.05) break;
        for (let k = 0; k < 10; k++) for (let s = 0; s <= 1; s += 0.05) {
          const a = 1.2 + (k + s) * 0.205, r = q * 11 - Math.sin(s * Math.PI) * 2.4;
          spin(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r));
        }
      }
      const y = -8 + 22 * over(t, 0.8, 1.8) + Math.sin(t * 2.4) * 3 * over(t, 1.8, 2.2) - 26 * over(t, 4.4, 5.1);
      if (y > -7) g.line(cx, 0, cx, Math.max(0, y), c);
      g.sprite(["k.k..k.k", ".k.kk.k.", "..kkkk..", "kkrkkrkk", "..kkkk..", ".k.kk.k.", "k..k..k."], cx - 4, y, { k: C.black, r: C.red }, { edge: true });
    }
  },
  {
    id: "avif-feather",
    title: "Light as a feather",
    tier: "common",
    tools: ["image-to-avif"],
    about: ["image"],
    seconds: 6,
    start: () => (g, t) => {
      const up = stay(t, 0.4, 5.4, 1), y = Math.sin(t * 2.2) * 3 * up;
      WORD.forEach((_, i) => g.letter(i, mix(g.ink, C.blue, up * 0.35), { dy: Math.round(-3 * up + Math.sin(t * 2.6 + i * 0.8) * 3 * up), sy: 1 - 0.2 * up, foot: 0.4 }));
      const p = over(t, 0.6, 1.8) * (1 - over(t, 4.3, 5.2)), fx = 58 + Math.sin(t * 1.6) * 30, fy = 34 + (1 - p) * 14 + y * 0.4;
      for (let k = -13; k < 14; k++) {
        const w = Math.round(4.6 * Math.sqrt(1 - (k / 14) ** 2)), bend = k * -0.42 + k * k * 0.012 - 2;
        g.rect(fx + k, fy + bend - w / 2 - 1, 1, w + 2, NONE);
        g.rect(fx + k, fy + bend - w / 2, 1, w, k % 4 === 0 ? C.sky : C.white);
        g.dot(fx + k, fy + bend, C.blue);
      }
      if (p > 0.9) {
        const kb = Math.round(420 - 380 * over(t, 1.8, 3));
        tag(g, `${kb}KB`, 58, 1, kb < 60 ? C.green : C.black, 1);
      }
    }
  },
  {
    id: "gif-reaction",
    title: "Two hundred and fifty-six",
    tier: "common",
    tools: ["image-to-gif"],
    about: ["image"],
    seconds: 5.4,
    start: () => (g, t) => {
      const f = Math.floor(t * 8), p = stay(t, 0.2, 5, 0.6);
      g.word((x, y) => {
        if (!dither(x, y, p)) return g.ink;
        const v = (Math.sin(x * 0.09 + f * 0.8) + Math.sin(y * 0.2 - f * 0.8) + Math.sin((x + y) * 0.07 + f * 0.4) + 3) / 6 * 7, n = Math.floor(v) + (dither(x, y, v % 1) ? 1 : 0);
        return [2821972, 11214693, 16732009, 16744770, 16767557, 4843500, 3369180, 2821972][n % 8];
      });
      if (p === 1) tag(g, "GIF", 58, 12, C.black, 2);
    }
  },
  {
    id: "bmp-raw",
    title: "Every single pixel",
    tier: "common",
    tools: ["image-to-bmp"],
    about: ["image"],
    seconds: 5.8,
    start: () => (g, t) => {
      const cols = 29, rows = 10, clean = over(t, 0.2, 0.7), n = span(t, 0.7, 4.2) * cols * rows, gone = over(t, 4.7, 5.5);
      g.word((x, y) => {
        const k2 = (rows - 1 - (y >> 2)) * cols + (x >> 2), edge2 = (x & 3) === 3 || (y & 3) === 3;
        return k2 < n ? edge2 && !dither(x, y, gone) ? NONE : k2 > n - 9 ? C.gold : mix(g.ink, LAMPS[(k2 * 7 + (k2 >> 3)) % 4], 0.85 * (1 - gone)) : dither(x, y, clean) ? g.faint : g.ink;
      });
      const k = Math.floor(n);
      if (n > 0 && n < cols * rows) {
        const x = k % cols * 4, y = (rows - 1 - Math.floor(k / cols)) * 4;
        g.rect(x - 1, y - 1, 6, 6, NONE);
        g.rect(x, y, 4, 4, C.red);
      }
    }
  },
  {
    id: "ico-nested",
    title: "Every size at once",
    tier: "common",
    tools: ["image-to-ico"],
    about: ["image"],
    seconds: 5.6,
    start: () => (g, t) => {
      const sizes = [1, 0.62, 0.38, 0.23, 0.13], p = (k) => back(span(t, 0.4 + k * 0.4, 0.75 + k * 0.4)) * (1 - over(t, 4.6 - k * 0.2, 4.95 - k * 0.2));
      sizes.forEach((s, k) => {
        const q = k ? p(k) : 1;
        if (q <= 0.02) return;
        const w = W * s * q, h = H * s * q, x = 58 - w / 2, y = 20 - h / 2;
        if (k) {
          g.rect(x - 2, y - 2, w + 4, h + 4, NONE);
          g.rect(x - 1, y - 1, w + 2, h + 2, LAMPS[k - 1]);
        }
        small(g, x, y, w, h, k ? k === 2 ? C.white : C.black : g.ink);
      });
    }
  },
  {
    id: "icns-dock",
    title: "Bouncing in the dock",
    tier: "common",
    tools: ["image-to-icns"],
    about: ["image"],
    seconds: 6,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 5.7, 0.6), px = -10 + over(t, 1, 2.7) * 90, jump = t > 3 && t < 4.7 ? Math.abs(Math.sin((t - 3) * 5.5)) * 10 : 0;
      if (on2 > 0) g.rect(3, 40 - 9 * on2, 110, 9 * on2, g.dark ? 4868682 : 14277081);
      WORD.forEach((l, i) => {
        const near2 = clamp(1 - Math.abs(px - mid(i)) / 34) * (t > 0.9 && t < 4.9 ? 1 : 0) * (1 - over(t, 4.6, 5)), k = 1 - 0.48 * on2 + 0.3 * near2 * on2, up = i === 3 ? jump : 0, h = 40 * k, w = Math.max(l.w * k, 13 * on2 + l.w * k * (1 - on2));
        if (on2 > 0.5) {
          const x = mid(i) - w / 2 - 1, y = 38 - h - up;
          g.rect(x - 1, y - 1, w + 4, h + 2, NONE);
          g.rect(x, y, w + 2, h, LAMPS[i % 4]);
          g.letter(i, i % 4 === 1 ? C.white : C.black, { sx: k * 0.72, sy: k * 0.72, dy: -2 - h * 0.14 - up, foot: 1 });
        } else g.letter(i, g.ink, { sx: k, sy: k, dy: -2 * on2 });
      });
      if (on2 === 1 && t < 3) g.sprite(["o....", "oo...", "ooo..", "oooo.", "ooooo", "oo...", ".oo.."], px, 26, { o: C.red }, { edge: true });
    }
  },
  {
    id: "psd-layers",
    title: "Layer by layer",
    tier: "common",
    tools: ["image-to-psd"],
    about: ["image"],
    seconds: 6.2,
    start: () => (g, t) => {
      const p = over(t, 0.4, 1.5) * (1 - over(t, 4.6, 5.7)), hide = Math.floor((t - 2) / 0.55), n = 4;
      if (p === 0) {
        g.word();
        return;
      }
      for (let k = 0; k < n; k++) {
        const squash = 1 - 0.55 * p, dy = (n - 1 - k) * 7.2 * p, lean = 0.55 * p, c = k === n - 1 ? g.ink : LAMPS[k];
        if (t > 2 && t < 4.2 && hide % n === k) continue;
        const fill = k < n - 1;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const v = (y - dy) / squash, u = (x - 58 + (v - 20) * lean) / (1 - 0.2 * p) + 58;
          if (v < 0 || v >= H || u < 0 || u >= W) continue;
          const l = letterAt(Math.floor(u), Math.floor(v)) >= 0;
          if (l) g.dot(x, y, c);
          else if (fill && p > 0.5 && (u < 1.2 || u > W - 1.5 || v < 1.5 || v > H - 2)) g.dot(x, y, c);
        }
      }
      if (p === 1) for (let k = 0; k < n; k++) {
        const seen = !(t > 2 && t < 4.2 && hide % n === k);
        g.rect(108, 4 + (n - 1 - k) * 8, 7, 5, NONE);
        g.rect(109, 5 + (n - 1 - k) * 8, 5, 3, seen ? k === n - 1 ? g.ink : LAMPS[k] : g.faint);
        if (seen) g.dot(111, 6 + (n - 1 - k) * 8, NONE);
      }
    }
  },
  {
    id: "tga-arcade",
    title: "Textures",
    tier: "common",
    tools: ["image-to-tga"],
    about: ["image"],
    seconds: 6,
    start: () => (g, t) => {
      const brick = (x, y) => (y & 7) === 7 || (x + (y >> 3) % 2 * 6) % 12 === 11 ? 7039851 : mix(11027503, 12999487, rnd(x >> 2, y >> 2)), wood = (x, y) => x % 8 === 7 ? 5058324 : mix(9067051, 11565631, (Math.sin(y * 0.5 + Math.sin(x) * 2) + 1) / 2), metal = (x, y) => x % 12 === 2 && y % 12 === 2 ? 14673386 : x % 12 === 0 || y % 12 === 0 ? 5134689 : mix(8095632, 9674921, rnd(x, y)), grass = (x, y) => y < 12 + rnd(x, 1) * 5 ? mix(C.green, C.leaf, rnd(x, y)) : mix(8014882, 6240792, rnd(x >> 1, y >> 1)), lava = (x, y) => {
        const v = Math.sin(x * 0.3 + t * 2) + Math.sin(y * 0.35 - t * 1.6) + Math.sin((x + y) * 0.2 + t);
        return v > 1.1 ? C.gold : v > 0.1 ? C.orange : v > -0.9 ? C.red : 3805457;
      }, skins = [brick, wood, metal, grass, lava];
      g.word((x, y) => {
        const i = letterAt(x, y), a = 0.3 + i * 0.3, b = 4.4 + i * 0.15;
        return dither(x >> 1, y >> 1, span(t, a, a + 0.4) * 1.01) && t > a && !dither(x >> 1, y >> 1, t > b ? span(t, b, b + 0.5) * 1.01 : 0) ? skins[i](x, y) : g.ink;
      });
    }
  },
  {
    id: "qoi-okay",
    title: "Quite OK",
    tier: "common",
    tools: ["image-to-qoi"],
    about: ["image"],
    seconds: 5.4,
    start: () => (g, t) => {
      const n = span(t, 0.3, 1.8) * W * 10, gone = over(t, 4.4, 5.1);
      g.word((x, y) => {
        const k = (y >> 2) * W + x;
        return k < n && !dither(x, y, gone) ? k > n - 24 ? C.white : LAMPS[((y >> 2) * 3 + letterAt(x, y)) % 4] : g.ink;
      });
      const p = back(span(t, 2, 2.4)) * (1 - into(span(t, 4, 4.4)));
      if (p > 0.05) g.sprite(["....bb...", "...bbb...", "...bbb...", "..bbb....", "c.bbbbbbb", "c.bbbbbbb", "c.bbbbbb.", "c.bbbbbb.", "c.bbbbb.."], 49, 41 - 32 * p + (t > 2.4 && t < 3.4 ? Math.round(Math.sin(t * 12)) : 0), { b: C.gold, c: C.blue }, { edge: true, scale: 2 });
    }
  },
  {
    id: "pnm-numbers",
    title: "By the numbers",
    tier: "common",
    tools: ["image-to-pnm"],
    about: ["image", "number"],
    seconds: 5.8,
    start: () => (g, t) => {
      const show4 = (i, j) => over(t, 0.3 + (i + j * 2) * 0.05, 0.5 + (i + j * 2) * 0.05) * (1 - over(t, 4 + (i + j * 2) * 0.05, 4.2 + (i + j * 2) * 0.05));
      const done = /* @__PURE__ */ new Set();
      for (let j = 0; j < 5; j++) for (let i = 0; i < 15; i++) {
        const x = i * 8 + (i > 2 ? 1 : 0) + (i > 5 ? 1 : 0) + (i > 8 ? 1 : 0) + (i > 10 ? 1 : 0), y = j * 8, l = letterAt(x + 3, y + 3) >= 0, p = show4(i, j);
        if (p <= 0) continue;
        done.add(j * 15 + i);
        g.rect(x, y, 8, 8, NONE);
        const k = Math.max(0, 1 - p * 2);
        if (k > 0 && l) g.rect(x + 4 - 4 * k, y, 8 * k, 8, g.ink);
        if (p > 0.5) text(g, l ? "1" : "0", x + 2, y + 2, l ? LAMPS[letterAt(x + 3, y + 3) % 4] : g.faint);
      }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const l = letterAt(x, y);
        if (l < 0) continue;
        const a = x - WORD[l].x, i = [0, 3, 6, 9, 11][l] + (a >> 3);
        if (!done.has((y >> 3) * 15 + i)) g.dot(x, y, g.ink);
      }
    }
  },
  {
    id: "traced",
    title: "Traced",
    tier: "common",
    tools: ["image-to-svg"],
    about: ["vector", "image"],
    seconds: 6,
    start: () => (g, t) => {
      const p = stay(t, 0.2, 5.7, 0.5), scan = over(t, 1.2, 3.8) * 124 - 4;
      g.word((x, y) => dither(x, y, p) ? g.faint : g.ink);
      if (p < 0.3) return;
      const star = (x, y) => {
        let best = 9;
        for (const [cx, r] of [[21, 15], [58, 17], [95, 15]]) {
          const d = Math.hypot(x - cx, y - 20), a = Math.atan2(y - 20, x - cx) + 1.57, k = r * (0.72 + 0.28 * Math.cos(a * 5));
          best = Math.min(best, d / k);
        }
        return best;
      };
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const done = x < scan, X = done ? x : (x >> 2 << 2) + 2, Y = done ? y : (y >> 2 << 2) + 2, d = star(X + 0.5, Y + 0.5);
        if (d < 1 && dither(x, y, p)) {
          const rim = done && (star(x - 0.6, y) >= 1 || star(x + 1.6, y) >= 1 || star(x, y - 0.6) >= 1 || star(x, y + 1.6) >= 1);
          g.dot(x, y, rim ? C.red : done ? C.gold : mix(C.gold, C.brown, rnd(x >> 2, y >> 2) * 0.6));
        }
      }
      if (scan > 0 && scan < W) {
        g.rect(scan - 1, 0, 3, H, NONE);
        g.rect(scan, 0, 1, H, C.blue);
      }
      if (t > 3.9 && t < 5.2) for (const cx of [21, 58, 95]) for (let k = 0; k < 5; k++) {
        const a = k / 5 * TAU - 1.57, r = cx === 58 ? 17 : 15;
        g.rect(cx + Math.cos(a) * r - 1, 20 + Math.sin(a) * r - 1, 3, 3, C.white);
        g.frame(cx + Math.cos(a) * r - 1, 20 + Math.sin(a) * r - 1, 3, 3, C.red);
      }
    }
  },
  {
    id: "one-long-line",
    title: "One long line",
    tier: "common",
    tools: ["image-to-base64"],
    about: ["image", "dev"],
    seconds: 6,
    start: () => {
      const S = "DATA:IMAGE/PNG;BASE64".replace(";", ":") + ",IVBORW0KGGOAAAANSUHEUGAA".replace(",", "/") + "AB4X7F2K9QZ0", rows = [0, 1, 2, 3, 4, 5];
      return (g, t) => {
        const eat = over(t, 0.3, 2.2) * 130 - 6, back_2 = over(t, 3.8, 5.5) * 130 - 6;
        g.word((x) => x < eat && x >= back_2 ? NONE : g.ink);
        const line = /* @__PURE__ */ new Map();
        const fake = { rect: (x, y, w, h, c) => {
          for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) line.set(j * 1e3 + i, c);
        } };
        for (const r of rows) {
          const s = (S + S).slice(r * 13 % 40), sh = Math.floor(t * 24 * (r % 2 ? 1 : 0.6)) % 4;
          text(fake, s.slice(0, 27), 1 - sh, 1 + r * 7 - (r > 2 ? 1 : 0), LAMPS[r % 4]);
        }
        for (const [k, c] of line) {
          const y = Math.floor(k / 1e3), x = k % 1e3;
          if (x < eat && x >= back_2 && x < W) g.dot(x, y, letterAt(x, y) >= 0 ? c : mix(c, g.dark ? 2434341 : 16777215, 0.72));
        }
        for (const x of [eat, back_2]) if (x > 0 && x < W) {
          g.rect(x - 1, 0, 5, H, NONE);
          g.rect(x, 0, 3, H, g.ink);
        }
      };
    }
  },
  {
    id: "off-the-phone",
    title: "Off the phone",
    tier: "common",
    tools: ["heic-to-jpg"],
    about: ["image"],
    seconds: 6,
    start: () => (g, t) => {
      const p = stay(t, 0.2, 5.7, 0.5), snap = t > 1.4 && t < 1.7, go = over(t, 2, 2.9) * (1 - over(t, 4.7, 5.2));
      g.word((_x, _y) => mix(g.ink, g.faint, p), [1]);
      ring(g, 37, 20, [12, 20, 4 * p], [4 + 5 * p, 12 + 3 * p, 0], g.ink);
      if (p > 0.6) {
        g.rect(28, 5, 18, 30, (x, y) => snap ? C.white : photo((x - 28) / 18, (y - 5) / 30, t));
        g.rect(34, 2, 6, 1, NONE);
        g.disc(37, 37.5, 1, snap ? C.red : NONE);
      }
      if (go > 0) {
        const x = 36 + 46 * go, w = 6 + 24 * go, h = 6 + 24 * go, y = 20 - h / 2 - Math.sin(go * Math.PI) * 6;
        g.rect(x - w / 2 - 2, y - 2, w + 4, h + 8, NONE);
        g.rect(x - w / 2 - 1, y - 1, w + 2, h + 6, C.white);
        g.rect(x - w / 2, y, w, h, (u, v) => photo((u - x + w / 2) / w, (v - y) / h, t));
        if (go === 1) {
          tag(g, t < 3.4 ? "HEIC" : "JPG", x, 27, t < 3.4 ? C.grey : C.green, 1);
          if (t > 3.5) tick(g, 101, 17, C.green, 1);
        }
      }
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/tools-pdf.ts
var L = (i) => WORD[i];
var laid = (x, y, x1, dark) => x < x1 ? y === 0 || y === H - 1 || x === 0 ? 10132122 : dark ? 15921906 : 15986918 : NONE;
var PDF = [
  {
    id: "one-canvas",
    title: "One canvas",
    tier: "common",
    tools: ["studio"],
    about: ["pdf", "image", "vector"],
    seconds: 5.6,
    start: () => (g, t) => {
      const on2 = (i) => stay(t, 0.3 + i * 0.25, 4.6 + i * 0.15, 0.3);
      WORD.forEach((l2, i) => {
        const p = on2(i);
        g.letter(i, g.ink);
        if (p <= 0) return;
        const h = Math.round(40 * p);
        g.rect(l2.x, 0, l2.w, h, (x, y) => {
          const u = (x - l2.x) / l2.w, v = y / 40, c = LAMPS[[0, 3, 1, 2, 0][i]];
          if (x === l2.x || x === l2.x + l2.w - 1 || y === 0 || y === h - 1) return c;
          if (i === 0) return y % 5 === 3 && x > l2.x + 2 && u < [0.85, 0.7, 0.9, 0.5][Math.floor(y / 5) % 4] && t * 60 > y * 2 + x - l2.x ? C.blue : paper(g);
          if (i === 1) return photo(u, v, t);
          if (i === 2) {
            const d = Math.hypot(x - l2.x - 11.5, y - 20);
            return d < 8.5 && d > 6.5 ? C.red : Math.abs(y - 20) < 1 && d > 8 ? C.blue : paper(g);
          }
          if (i === 3) return x % 5 === 0 || y % 6 === 0 ? 12171705 : (Math.floor(x / 5) + Math.floor(y / 6)) % 3 === 0 ? C.green : paper(g);
          const w = Math.sin(x * 0.5 + t * 3) * 5 + 20 + (x - l2.x - 12) * 0.6;
          return Math.abs(y - w) < 2 ? C.violet : paper(g);
        });
      });
      const k = clamp(Math.floor((t - 0.4) / 0.8), 0, 4), l = L(k), m = over(t, 0.4 + k * 0.8, 0.7 + k * 0.8), from3 = L(Math.max(0, k - 1));
      if (t > 0.4 && t < 4.7) pointer(g, from3.x + from3.w - 5 + (l.x + l.w - from3.x - from3.w) * m, 27, C.red);
    }
  },
  {
    id: "desk",
    title: "On the desk",
    tier: "common",
    tools: ["pdf-studio"],
    about: ["pdf"],
    seconds: 6,
    start: () => (g, t) => {
      const sheetEdge = over(t, 0.1, 0.8) * 118 * (1 - over(t, 5.2, 5.85)), draw2 = over(t, 0.9, 1.7), ringP = over(t, 1.9, 2.9), stamp = t - 3.4, off = over(t, 4.7, 5.2);
      g.rect(0, 0, W, H, (x, y) => laid(x, y, sheetEdge, g.dark));
      g.word((x) => x < sheetEdge ? C.black : g.ink);
      const keep = (x, y) => !dither(x, y, off);
      for (let x = 1; x < 24 * draw2; x++) for (const y of [36, 37]) if (keep(x, y)) g.dot(x, y - Math.round(Math.sin(x * 0.6)), C.blue);
      for (let k = 0; k < 130 * ringP; k++) {
        const a = k / 125 * TAU - 1.2, x = 62 + Math.cos(a) * (16 + k * 0.02), y = 20 + Math.sin(a) * 17;
        if (keep(Math.round(x), Math.round(y))) g.rect(x, y, 2, 2, C.red);
      }
      if (stamp > 0) {
        const drop = into(clamp(stamp / 0.22)), y = -14 + 26 * drop;
        if (stamp > 0.22) {
          for (let j = 12; j < 25; j++) for (let x = 87; x < 114; x++) if ((j < 14 || j > 22 || x < 89 || x > 111) && rnd(x, j) > 0.12 && keep(x, j)) g.dot(x, j, C.green);
        }
        if (stamp > 0.22 && off < 0.5) text(g, "DONE", 93, 16, C.green);
        if (stamp < 0.8) {
          const up = stamp > 0.4 ? (stamp - 0.4) * 70 : 0;
          g.rect(86, y - 6 - up, 29, 8, NONE);
          g.rect(87, y - 5 - up, 27, 6, C.brown);
          g.rect(97, y - 13 - up, 7, 8, 7029795);
        }
      }
      const pen = t < 1.8 ? [24 * draw2, 34] : [62 + Math.cos(ringP * TAU - 1.2) * 17, 20 + Math.sin(ringP * TAU - 1.2) * 17];
      if (t > 0.8 && t < 3.1) g.sprite([".....yy", "....yyy", "...yyy.", "..yyy..", ".kyy...", "kk....."], pen[0], pen[1] - 6, { y: t < 1.8 ? C.blue : C.red, k: C.black }, { edge: true });
    }
  },
  {
    id: "merge",
    title: "Merge",
    tier: "common",
    tools: ["merge-pdfs"],
    about: ["pdf"],
    seconds: 5,
    start: () => (g, t) => {
      const apart = Math.round(13 * over(t, 0.2, 0.9) * (1 - into(span(t, 2.1, 2.45)))), papers = stay(t, 0.1, 4.4, 0.5), one2 = t > 2.45, flash = one2 ? 1 - span(t, 2.45, 3.1) : 0;
      for (const [x, w, d, c] of [[0, 60, -apart, C.red], [60, 56, apart, C.blue]]) g.rect(x + d, 20 - 20 * papers, w, 40 * papers, (i, j) => j < 21 - 20 * papers || j > 18 + 20 * papers || i === x + d || i === x + d + w - 1 ? one2 ? Math.abs(i - 60) < 3 ? paper(g) : C.green : c : paper(g));
      for (let i = 0; i < 5; i++) for (let y = 0; y < 40; y++) for (let x = L(i).x; x < L(i).x + L(i).w; x++) if (letterAt(x, y) === i) {
        const d = x < 60 ? -apart : apart;
        g.dot(x + d, y, Math.abs(y - 19.5) < 20 * papers ? C.black : g.ink);
      }
      if (flash > 0) for (let y = 0; y < 40; y++) {
        const r = (1 - flash) * 30;
        for (const s of [-1, 1]) if (dither(y, y >> 2, flash)) g.rect(60 + s * r, y, 2, 1, C.gold);
      }
      if (one2 && t < 4.2) tick(g, 53, 14, C.green, 2);
    }
  },
  {
    id: "zip",
    title: "Zipped together",
    tier: "common",
    tools: ["interleave-pdfs"],
    about: ["pdf"],
    seconds: 5,
    start: () => (g, t) => {
      const open = over(t, 0.2, 1.3), zip = over(t, 1.9, 4) * 150 - 14;
      for (let y = 0; y < 40; y++) {
        const odd = Math.floor(y / 4) % 2;
        for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) {
          const shut = clamp((zip - x) / 14), d = Math.round(34 * open * (1 - ease(shut)) * (odd ? 1 : -1) * (0.35 + 0.65 * x / W));
          g.dot(x + (t < 1.9 ? Math.round(34 * open * (odd ? 1 : -1) * (0.35 + 0.65 * x / W)) : d), y, shut < 1 && open > 0.02 ? mix(g.ink, odd ? C.red : C.blue, Math.min(1, open * 1.2) * (1 - shut * 0.7)) : g.ink);
        }
      }
      if (t > 1.8 && t < 4.1) {
        g.rect(zip - 3, 13, 11, 14, NONE);
        g.rect(zip - 2, 14, 7, 12, C.gold);
        g.rect(zip, 17, 3, 6, NONE);
        g.rect(zip + 5, 18, 5, 4, C.yellow);
      }
    }
  },
  {
    id: "chop",
    title: "Every few pages",
    tier: "common",
    tools: ["split-pdf-into-files"],
    about: ["pdf"],
    seconds: 5.2,
    start: () => (g, t) => {
      const cuts = [24.5, 49.5, 74.5, 91.5], at = (k) => 0.5 + k * 0.5, close = over(t, 3.6, 4.4);
      WORD.forEach((_, i) => {
        let d = 0;
        cuts.forEach((_c, k) => {
          const p = back(span(t, at(k) + 0.12, at(k) + 0.4));
          d += (i > k ? 1 : -1) * p * 1.7;
        });
        d *= 1 - close;
        g.letter(i, t > at(Math.min(i, 3)) + 0.12 && close < 0.5 ? mix(g.ink, LAMPS[i % 4], 0.8 * (1 - over(t, at(Math.min(i, 3)) + 0.6, 3.4))) : g.ink, { dx: Math.round(d), sx: 1 - 0.06 * Math.min(1, Math.abs(d)) });
      });
      cuts.forEach((x, k) => {
        const f = t - at(k);
        if (f < -0.3 || f > 0.55) return;
        const y = f < 0.12 ? -30 + 40 * into(clamp((f + 0.3) / 0.42)) : 10 - 46 * into(clamp((f - 0.2) / 0.35));
        g.rect(x - 7, y - 11, 15, 32, NONE);
        g.rect(x - 6, y - 10, 13, 6, C.brown);
        g.rect(x - 5, y - 4, 11, 20, 11121853);
        for (let j = 0; j < 4; j++) g.rect(x - 5, y + 16 + j, 11 - j * 3, 1, C.white);
      });
    }
  },
  {
    id: "weigh",
    title: "By the megabyte",
    tier: "common",
    tools: ["split-pdf-by-size"],
    about: ["pdf"],
    seconds: 5.6,
    start: () => (g, t) => {
      const read = span(t, 0.4, 3.4) * W, part2 = (x) => Math.floor(x / 39), shut = over(t, 4.3, 5.2);
      for (let k = 0; k < 3; k++) {
        const done = over(t, 0.4 + (k + 1), 0.7 + (k + 1)), drop = Math.round(done > 0 ? 3 * Math.sin(done * Math.PI) : 0);
        for (let y = 0; y < 40; y++) for (let x = k * 39; x < Math.min(W, k * 39 + 39); x++) if (letterAt(x, y) >= 0) {
          const c = x < read ? LAMPS[[0, 3, 1][k]] : g.ink;
          g.dot(x + Math.round((k - 1) * 2 * done * (1 - shut)), y + drop, dither(x, y, shut) ? g.ink : c);
        }
      }
      if (t > 0.3 && t < 4.6) {
        const full = clamp(read % 39 / 39), up = stay(t, 0.3, 4.5, 0.25);
        g.rect(30, 27 + 14 * (1 - up), 56, 13, NONE);
        g.frame(31, 28 + 14 * (1 - up), 54, 11, g.dark ? C.white : C.black);
        g.rect(33, 30 + 14 * (1 - up), 50 * (read >= W ? 1 : full), 7, full > 0.8 || read >= W ? C.red : C.green);
        if (up === 1) text(g, `${Math.min(3, part2(read) + 1)}/3`, 51, 31, g.dark ? C.white : C.black, 1);
      }
    }
  },
  {
    id: "claw",
    title: "Claw machine",
    tier: "common",
    tools: ["extract-pdf-pages"],
    about: ["pdf"],
    seconds: 6.4,
    start: () => (g, t) => {
      const x = t < 3 ? 104 - 42 * over(t, 0.2, 1) : 62, first2 = Math.min(over(t, 1, 1.5), 1 - over(t, 1.9, 2.3)), slip = t > 1.6 && t < 2 ? Math.sin((t - 1.6) / 0.4 * Math.PI) * 6 : 0, second = over(t, 2.6, 3), lift = over(t, 3.3, 4) * (1 - bounce(span(t, 4.8, 5.4))), y = -26 + 28 * Math.max(first2, second) * (1 - over(t, 5, 5.5)) + 12 * over(t, 0.3, 0.9) * (1 - over(t, 5, 5.5)) * (1 - Math.max(first2, second)) - lift * 8, grab = t > 1.5 && t < 1.75 || t > 3.1 && t < 4.8;
      g.word(g.ink, [2]);
      g.letter(2, lift > 0.02 || t > 3.1 && t < 4.9 ? C.gold : g.ink, { dy: -Math.round(slip), sy: 1 - lift * 0.5, sx: 1 - lift * 0.3, foot: 1 - lift * 0.85 });
      if (lift > 0.3) for (const [a, b] of [[54, 1], [70, 0]]) g.rect(a, 30 - frameOf(t, 8) % 2 * b, 1, 4, C.gold);
      if (t < 5.6) {
        g.rect(x - 1, -2, 3, y + 6, C.grey);
        g.rect(x - 7, y + 3, 15, 6, NONE);
        g.rect(x - 6, y + 4, 13, 4, C.red);
        const w = grab ? 7 : 11;
        for (const s of [-1, 1]) {
          g.line(x + s * 5, y + 8, x + s * w, y + 13, NONE, 4);
          g.line(x + s * w, y + 13, x + s * (w - 3), y + 19, NONE, 4);
          g.line(x + s * 5, y + 8, x + s * w, y + 13, 11121853, 2);
          g.line(x + s * w, y + 13, x + s * (w - 3), y + 19, 11121853, 2);
        }
      }
    }
  },
  {
    id: "bin",
    title: "In the bin",
    tier: "common",
    tools: ["remove-pdf-pages"],
    about: ["pdf"],
    seconds: 6,
    start: (seed) => (g, t) => {
      const crush = over(t, 0.4, 1.1), fly = span(t, 1.4, 2.2), bin = stay(t, 0.2, 5.2, 0.35), again = over(t, 3.9, 4.7), bx = 62, x = 104 - (104 - bx) * fly, y = 24 - Math.sin(fly * Math.PI) * 34 + fly * 4;
      g.word(g.ink, [2, 4]);
      g.letter(2, g.ink, { sy: 1 - 0.35 * bin });
      if (t < 0.4 || again >= 1) g.letter(4, g.ink);
      else if (crush < 0.7) g.letter(4, g.ink, { sx: 1 - crush * 0.6, sy: 1 - crush * 0.7, foot: 0.6 });
      else if (again > 0) g.letter(4, dither(1, 1, again) ? g.ink : C.green, { sy: back(again), sx: 0.4 + 0.6 * again });
      if (crush >= 0.7 && fly < 1) {
        g.disc(x, y, 7, NONE);
        g.disc(x, y, 6, (i, j) => rnd(Math.floor((i - x) * Math.cos(t * 9) + (j - y) * Math.sin(t * 9)) >> 1, seed) > 0.5 ? paper(g) : 11908533);
        g.rect(x - 1, y - 2, 4, 1, C.black);
        g.rect(x - 3, y + 1, 4, 1, C.black);
      }
      const b = 40 - 14 * bin, lid = t > 1.3 && t < 2.25 ? 5 : 0, jig = t > 2.2 && t < 2.6 ? Math.round(Math.sin(t * 50)) : 0;
      if (bin > 0) {
        g.rect(bx - 9 + jig, b - 1, 19, 16, NONE);
        for (let j = 0; j < 14; j++) g.rect(bx - 7 + Math.floor(j / 6) + jig, b + 1 + j, 15 - Math.floor(j / 6) * 2, 1, (i) => (i - bx - jig + 70) % 4 === 0 ? C.wine : C.red);
        g.rect(bx - 9 + jig, b - 1 - lid, 19, 2, C.red);
        g.rect(bx - 2 + jig, b - 3 - lid, 5, 2, C.red);
      }
    }
  },
  {
    id: "reorder",
    title: "Cup shuffle",
    tier: "common",
    tools: ["reorder-pdf-pages"],
    about: ["pdf"],
    seconds: 5.8,
    start: () => {
      const swaps = [[0, 4], [1, 3], [0, 2], [0, 2], [1, 3], [0, 4]], where = [[0, 1, 2, 3, 4]];
      for (const [a, b] of swaps) {
        const now = [...where.at(-1)];
        [now[a], now[b]] = [now[b], now[a]];
        where.push(now);
      }
      return (g, t) => {
        const at = clamp((t - 0.4) / 0.8, 0, 6), n = Math.min(5, Math.floor(at)), p = ease(at - n), from3 = where[n], to = where[n + 1], order = [0, 1, 2, 3, 4].sort((a, b) => +(from3.indexOf(a) !== to.indexOf(a)) - +(from3.indexOf(b) !== to.indexOf(b)));
        for (const i of order) {
          const a = from3.indexOf(i), b = to.indexOf(i), moves = a !== b && p > 0 && p < 1, up = moves ? Math.sin(p * Math.PI) * (a < b ? 1 : -1) : 0;
          g.letter(i, moves ? a < b ? C.blue : C.yellow : g.ink, { dx: Math.round(mid(a) + (mid(b) - mid(a)) * p - mid(i)), sy: 1 - Math.abs(up) * 0.3, sx: 1 - Math.abs(up) * 0.15, foot: up > 0 ? 0 : 1 });
        }
      };
    }
  },
  {
    id: "turn",
    title: "Quarter turns",
    tier: "common",
    tools: ["rotate-pdf"],
    about: ["pdf"],
    seconds: 5.2,
    start: () => (g, t) => WORD.forEach((_, i) => {
      const at = [0.3, 1.25, 2.2, 3.15].map((a2) => a2 + i * 0.13), n = at.filter((a2) => t >= a2 + 0.4).length, p = back(span(t, at[Math.min(3, n)], at[Math.min(3, n)] + 0.4)), a = (n + (n < 4 ? p : 0)) * TAU / 4;
      if (n >= 4 || t < at[0]) {
        g.letter(i, g.ink);
        return;
      }
      const turning = p > 0 && p < 1;
      turned(g, i, a, turning ? LAMPS[(i + n) % 4] : g.ink, { s: 0.62 + 0.38 * Math.abs(Math.cos(a)) ** 6 });
    })
  },
  {
    id: "carousel",
    title: "Back to front",
    tier: "common",
    tools: ["reverse-pdf-pages"],
    about: ["pdf"],
    seconds: 5.4,
    start: () => (g, t) => {
      const p = t < 2.4 ? over(t, 0.3, 2) / 2 : 0.5 + over(t, 3, 4.9) / 2, a = p * TAU, all2 = WORD.map((_, i) => {
        const x = mid(i) - 58;
        return { i, x: x * Math.cos(a), z: x * Math.sin(a) / 58 };
      }).sort((m, n) => m.z - n.z);
      for (const { i, x, z } of all2) {
        const s = 1 + z * 0.28, near2 = clamp((z + 1) / 2);
        if (Math.abs(z) < 0.01) g.letter(i, g.ink, { dx: Math.round(58 + x - mid(i)) });
        else {
          g.letter(i, NONE, { dx: 58 + x - mid(i), sx: s * 0.9 + 0.1, sy: s, foot: 0.5 });
          g.letter(i, mix(g.faint, near2 > 0.5 ? C.blue : g.ink, near2), { dx: 58 + x - mid(i), sx: s * 0.9, sy: Math.min(1, s * 0.95), foot: 0.5 });
        }
      }
    }
  },
  {
    id: "copies",
    title: "Duplicates",
    tier: "common",
    tools: ["duplicate-pdf-pages"],
    about: ["pdf"],
    seconds: 4.8,
    start: () => (g, t) => {
      const n = 5, fan = over(t, 0.3, 1.5) * (1 - over(t, 3.2, 4.4));
      for (let k = n; k > 0; k--) {
        const d = k * fan;
        if (d < 0.3) continue;
        const s = Math.sin(t * 3 - k * 0.7) * fan, c = LAMPS[k % 4];
        for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) {
          const px = x + Math.round(d * 3.2 * s), py = y + Math.round(d * 1.7 * Math.cos(t * 3 - k * 0.7));
          g.dot(px, py, c);
        }
        if (fan > 0.2) {
          for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0 && (letterAt(x - 1, y) < 0 || letterAt(x, y - 1) < 0)) g.dot(x + Math.round((d - 0.5) * 3.2 * s), y + Math.round((d - 0.5) * 1.7 * Math.cos(t * 3 - k * 0.7)), NONE);
        }
      }
      g.word();
    }
  },
  {
    id: "blank-page",
    title: "A blank slips in",
    tier: "common",
    tools: ["insert-blank-pdf-pages"],
    about: ["pdf"],
    seconds: 5.2,
    start: () => (g, t) => {
      const room = over(t, 0.3, 0.9) * (1 - over(t, 4.2, 4.8)), gap = 17 * room, down = back(span(t, 0.9, 1.5)) * (1 - into(span(t, 3.7, 4.2))), k = 1 - gap * 1.1 / W;
      WORD.forEach((_, i) => g.letter(i, g.ink, { sx: k, dx: (mid(i) - 58) * (k - 1) * 0.4 + (i < 2 ? -gap / 2 : gap / 2) * (1 - Math.abs(mid(i) - 49.5) / 130) - (i < 2 ? 0 : (mid(i) - 49.5) * (1 - k) * 0.9) + (i < 2 ? (49.5 - mid(i)) * (1 - k) * 0.9 : 0) }));
      if (down > 0.02) {
        const y = -42 + 43 * down, x = 41, w = 17;
        g.rect(x - 1, y - 1, w + 2, 40, NONE);
        g.rect(x, y, w, 38, paper(g));
        for (let j = 0; j < 38; j++) for (const i of [0, w - 1]) if ((j + frameOf(t, 8)) % 6 < 3) g.dot(x + i, y + j, C.blue);
        for (let i = 0; i < w; i++) for (const j of [0, 37]) if ((i + frameOf(t, 8)) % 6 < 3) g.dot(x + i, y + j, C.blue);
        if (t > 1.5) {
          const s = 5 + Math.round(Math.sin(t * 6));
          g.rect(x + 8 - s / 2 - 1, y + 18, s + 3, 3, C.green);
          g.rect(x + 7, y + 19 - s / 2 - 1, 3, s + 3, C.green);
        }
      }
    }
  },
  {
    id: "sweep",
    title: "Blanks swept out",
    tier: "common",
    tools: ["remove-blank-pdf-pages"],
    about: ["pdf"],
    seconds: 5.6,
    start: () => (g, t) => {
      const come = over(t, 0.2, 0.9), bx = -20 + span(t, 1.4, 4) * 170, spots = [20, 44, 69, 88];
      g.word();
      spots.forEach((x0, k) => {
        const hit3 = bx + 8 > x0, x = hit3 ? bx + 10 + k * 1.5 : x0, y = hit3 ? 26 - Math.abs(Math.sin(t * 9 + k)) * 13 : 12 - (1 - come) * 50 + Math.round(Math.sin(t * 3 + k));
        if (x > W + 6) return;
        sheet(g, x - 6, y, 13, 17, C.blue, false);
        if (!hit3 && come === 1) text(g, "?", x - 1, y + 6, C.red);
      });
      if (bx > -18 && bx < W + 14) {
        const s = Math.round(Math.sin(t * 14) * 3);
        g.line(bx - 10 + s, 0, bx + 1, 27, NONE, 5);
        g.line(bx - 10 + s, 0, bx + 1, 27, C.brown, 3);
        g.rect(bx - 6, 26, 17, 14, NONE);
        for (let j = 0; j < 13; j++) g.rect(bx - 4 - j / 4, 27 + j, 12 + j / 2, 1, (x) => (x + j) % 3 ? C.gold : C.yellow);
        g.rect(bx - 4, 27, 12, 2, C.red);
      }
    }
  },
  {
    id: "trim",
    title: "Trimmed to size",
    tier: "common",
    tools: ["crop-pdf-pages"],
    about: ["pdf"],
    seconds: 5.4,
    start: () => (g, t) => {
      const page2 = stay(t, 0.1, 5.1, 0.5), m = 6, fall = (k) => Math.max(0, t - (1.9 + k * 0.35)), dark = paper(g);
      const strips = [[0, 0, W, m], [W - m, 0, m, 40], [0, 40 - m, W, m], [0, 0, m, 40]];
      const inner = (x, y) => strips.every(([a, b, w, h], k) => fall(k) <= 0 || x < a || y < b || x >= a + w || y >= b + h);
      if (page2 > 0) g.rect(0, 0, W, 40, (x, y) => dither(x, y, page2) && inner(x, y) ? dark : NONE);
      g.word((x, y) => page2 > 0.5 && inner(x, y) ? C.black : page2 > 0.5 ? NONE : g.ink);
      if (t > 1 && t < 3.6) for (const [x, y, sx, sy] of [[m, m, -1, -1], [W - m - 1, m, 1, -1], [m, 39 - m, -1, 1], [W - m - 1, 39 - m, 1, 1]]) {
        const p = Math.round(5 * over(t, 1, 1.4));
        g.rect(Math.min(x, x + sx * p), y, p + 1, 1, C.red);
        g.rect(x, Math.min(y, y + sy * p), 1, p + 1, C.red);
      }
      strips.forEach(([a, b, w, h], k) => {
        const f = fall(k);
        if (f <= 0 || f > 1.2) return;
        const dx = [0, 1, 0, -1][k] * f * 16, dy = f * f * 60 + [-1, 0, 1, 0][k] * f * 12 - Math.sin(Math.min(1, f * 4) * Math.PI) * 3;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          const x = a + i, y = b + j;
          g.dot(x + dx, y + dy + Math.sin(i * 0.1 + f * 9) * 1.5, letterAt(x, y) >= 0 ? 7829367 : 14211288);
        }
      });
      if (t > 3.6 && page2 < 0.6) g.word((x, y) => dither(x, y, 1 - page2) || inner(x, y) ? g.ink : NONE);
      else if (t > 3.8) g.word((x, y) => inner(x, y) ? C.black : dither(x, y, over(t, 3.9, 4.6)) ? g.ink : NONE);
    }
  },
  {
    id: "a4",
    title: "A4 to letter",
    tier: "common",
    tools: ["resize-pdf-pages"],
    about: ["pdf"],
    seconds: 5.8,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 5.4, 0.55), at = over(t, 1.7, 2.3) - over(t, 3.6, 4.2), w = 116 - on2 * (88 - 6 * at), h = 40 - on2 * (1 + 3 * at), x = 58 - w / 2, y = 20 - h / 2, k = on2 > 0.4 ? 1 : 0;
      if (on2 > 0.1) {
        g.rect(x, y, w, h, (i, j) => dither(i, j, on2 * 1.4) ? paper(g) : NONE);
        g.frame(x, y, w, h, C.blue);
      }
      const m = 3 * on2;
      small(g, x + m, y + (h - (w - m * 2) * 40 / 116) / 2 * on2 + m * (1 - on2), w - m * 2, 40 - (40 - (w - 6) * 40 / 116) * on2, k ? C.black : g.ink);
      if (on2 > 0.9) {
        for (let j = Math.round(y + 27); j < y + h - 3; j += 3) g.rect(x + 4, j, w - 8, 1, 11579568);
        tag(g, "A4", 22, 11, at < 0.5 ? C.blue : g.soft, 2);
        tag(g, "LTR", 95, 11, at > 0.5 ? C.red : g.soft, 2);
        const ax = 58 + (at - 0.5) * 4;
        for (const s of [-1, 1]) {
          g.rect(ax + s * (w / 2 + 3) - 1, 19, 3, 3, C.gold);
        }
      }
    }
  },
  {
    id: "four-up",
    title: "Four to a sheet",
    tier: "common",
    tools: ["nup-pdf-sheet"],
    about: ["pdf"],
    seconds: 5.4,
    start: () => (g, t) => {
      const p = over(t, 0.4, 1.3) * (1 - over(t, 4, 4.9)), w = 116 - 60 * p, h = 40 - 21 * p;
      if (p > 0.05) g.rect(0, 0, W, 40, (x, y) => dither(x, y, p * 1.1) ? Math.abs(x - 57.5) < 1 || Math.abs(y - 19.5) < 1 ? 12171705 : paper(g) : NONE);
      const spots = [[0, 0], [60, 0], [0, 21], [60, 21]];
      spots.forEach(([x, y], k) => {
        const come = k ? over(t, 1.2 + k * 0.3, 1.5 + k * 0.3) * (1 - over(t, 3.5 + (3 - k) * 0.15, 3.7 + (3 - k) * 0.15)) : 1;
        if (come > 0) small(g, x * p + w * (1 - come) / 2, y * p + h * (1 - come), w * come, h * come, p > 0.5 ? [C.black, C.blue, C.red, C.leaf][k] : g.ink);
      });
      if (t > 2.4 && t < 3.6) for (let k = 0; k < 4; k++) text(g, `${k + 1}`, spots[k][0] + 50, spots[k][1] + 1, C.yellow, 1);
    }
  },
  {
    id: "aloud",
    title: "Read out loud",
    tier: "common",
    tools: ["read-pdf-aloud"],
    about: ["pdf", "audio"],
    seconds: 5.8,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 5.4, 0.5), talk = t > 0.9 && t < 4.9 ? Math.abs(Math.sin(t * 8) * 0.6 + Math.sin(t * 13) * 0.4) : 0, said = Math.floor((t - 1) / 0.8);
      WORD.forEach((_, i) => {
        if (i !== 1) g.letter(i, said >= 0 && t < 4.9 && [0, 2, 3, 4][said % 4] === i ? C.gold : g.ink);
      });
      const cy = 20, hh = 4 * on2 + 12 * (1 - on2) + 6 * talk;
      ring(g, 37, cy, [12, 20 - 6 * on2 + 3 * talk, 9 * on2], [4 + 3 * on2, Math.max(1, hh - 3 * on2), 5 * on2], on2 > 0.3 ? (x, y) => dither(x, y, on2) ? C.red : g.ink : g.ink);
      if (on2 > 0.9 && talk > 0.25) {
        g.rect(33, 20 - hh + 4, 8, 2, C.white);
        g.disc(37, 20 + hh - 5, 2.6, C.pink);
      }
      if (t > 0.9 && t < 4.9) for (let k = 0; k < 3; k++) {
        const r = (t * 1.5 + k / 3) % 1 * 22 + 10;
        for (let a = -0.6; a <= 0.6; a += 0.03) for (const s of [1, -1]) {
          const x = 37 + s * Math.cos(a) * (r + 6), y = 20 + Math.sin(a) * r;
          if (letterAt(Math.round(x), Math.round(y)) < 0) g.rect(x, y, 1, 2, k % 2 ? C.blue : C.yellow);
        }
      }
    }
  },
  {
    id: "marked-up",
    title: "Red pen",
    tier: "common",
    tools: ["annotate-pdf"],
    about: ["pdf"],
    seconds: 5.8,
    start: () => {
      const lines = [Array.from({ length: 50 }, (_, k) => {
        const a = k / 46 * TAU - 2;
        return [62 + Math.cos(a) * 15, 20 + Math.sin(a) * 18];
      }), Array.from({ length: 24 }, (_, k) => [108 - k * 1.2, 4 + k * 0.35 + Math.sin(k * 0.12) * 3]), [[86, 5], [81, 12], [88, 15]], Array.from({ length: 40 }, (_, k) => [1 + k * 0.6, 35 + Math.sin(k * 0.7) * 2]), Array.from({ length: 30 }, (_, k) => {
        const a = k / 29 * Math.PI;
        return [104 - Math.cos(a) * 7, 22 + Math.sin(a) * 6];
      })];
      const total = lines.reduce((n, l) => n + l.length, 0);
      return (g, t) => {
        g.word();
        const n = span(t, 0.3, 4) * total, gone = span(t, 4.8, 5.6);
        let left = n, tip;
        for (const pass of [0, 1]) {
          left = n;
          for (const l of lines) {
            for (let k = 1; k < l.length && k < left; k++) {
              const [a, b] = l[k - 1], [x, y] = l[k];
              const paint = (c) => (i, j) => dither(i, j, gone) ? g.get(i, j) : c;
              g.line(a, b, x, y, paint(pass ? C.red : NONE), pass ? 2 : 4);
              tip = l[k];
            }
            left -= l.length;
            if (left <= 0) break;
          }
        }
        if (n >= total) {
          for (const x of [100, 107]) if (!gone) g.rect(x, 14, 2, 4, C.red);
        }
        if (tip && t < 4.1) g.sprite([".....rr", "....rrr", "...rrr.", "..rrr..", ".krr...", "kk....."], tip[0], tip[1] - 6, { r: C.wine, k: C.black }, { edge: true });
      };
    }
  },
  {
    id: "form",
    title: "All boxes ticked",
    tier: "common",
    tools: ["fill-pdf-form"],
    about: ["pdf"],
    seconds: 5.4,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 5, 0.4);
      WORD.forEach((l, i) => {
        const at = 0.8 + i * 0.55, done = t > at + 0.12;
        g.letter(i, mix(g.ink, g.faint, on2));
        if (on2 <= 0.2) return;
        const w = l.w, h = Math.round(40 * Math.min(1, on2 * 1.2)), y = 20 - h / 2;
        g.frame(l.x, y, w, h, done ? C.green : C.blue);
        g.frame(l.x + 1, y + 1, w - 2, h - 2, done ? C.green : C.blue);
        const p = back(span(t, at, at + 0.22)), s = i === 3 ? 1 : 2;
        if (p > 0 && on2 > 0.8) {
          if (i === 4) {
            const q2 = clamp((t - at) / 0.5);
            for (let k2 = 0; k2 < 20 * q2; k2++) g.rect(94 + k2, 22 + Math.sin(k2 * 0.9) * 5, 2, 2, C.blue);
          } else tick(g, mid(i) - 4 * s, 20 - 3 * s + (1 - p) * -8, C.green, s);
        }
      });
      const k = clamp(Math.floor((t - 0.5) / 0.55), 0, 4), q = over(t, 0.5 + k * 0.55, 0.75 + k * 0.55), a = mid(Math.max(0, k - 1)), b = mid(k);
      if (t > 0.5 && t < 3.9) pointer(g, a + (b - a) * q + 3, 24 + Math.abs(Math.sin(t * 6)) * 3, C.yellow);
    }
  },
  {
    id: "whiteout",
    title: "Correction tape",
    tier: "common",
    tools: ["whiteout-pdf"],
    about: ["pdf"],
    seconds: 5.8,
    start: () => (g, t) => {
      const rows = [0, 13, 26], ends = rows.map((_, k) => ease(span(t, 0.3 + k * 0.55, 0.8 + k * 0.55)) * (W + 4)), again = span(t, 2.7, 4.9) * (W + 4), tape = g.dark ? 3815994 : 15000804;
      g.word((x, y) => {
        const k = Math.min(2, Math.floor(y / 13.4));
        return x < again - 2 ? g.ink : x < ends[k] ? NONE : g.ink;
      });
      const gone = over(t, 5, 5.5);
      rows.forEach((y, k) => {
        for (let j = y; j < y + 14 && j < 40; j++) for (let x = 0; x < Math.min(W, ends[k]); x++) if (g.get(x, j) === NONE && !dither(x, j, gone)) g.dot(x, j, (j === y || x % 9 === 0) && rnd(x, j) > 0.5 ? mix(tape, C.grey, 0.25) : tape);
        if (t > 0.3 + k * 0.55 && t < 0.84 + k * 0.55) {
          const x = ends[k];
          g.rect(x - 3, y - 1, 17, 15, NONE);
          g.rect(x - 2, y, 15, 13, C.blue);
          g.disc(x + 5, y + 6, 4, C.white);
          g.disc(x + 5, y + 6, 2, C.deep);
        }
      });
      if (t > 2.7 && t < 4.95) {
        const y = 20 + Math.sin(t * 22) * 13;
        g.sprite(["......yy", ".....yyy", "....yyy.", "...yyy..", "..yyy...", ".kyy....", "kk......"], again, y - 7, { y: C.yellow, k: g.dark ? C.white : C.black }, { edge: true });
      }
    }
  },
  {
    id: "redacted",
    title: "Top secret",
    tier: "common",
    tools: ["redact-pdf"],
    about: ["pdf"],
    seconds: 5.8,
    start: () => (g, t) => {
      const bars = [[0, 0, 74, 12], [28, 14, 88, 12], [0, 28, 66, 12], [74, 28, 42, 12], [82, 0, 34, 12], [0, 14, 22, 12]], ink = g.dark ? 15132390 : 1052688, hit3 = t - 2.9, out_ = t > 4.6;
      g.word();
      bars.forEach(([x, y, w, h], k) => {
        const a = 0.3 + k * 0.32, p = into(span(t, a, a + 0.22)), q = over(t, 4.6 + k * 0.09, 5 + k * 0.09);
        if (p <= 0 || q >= 1) return;
        const x0 = x + w * q, w0 = w * p * (1 - q);
        g.rect(x0 - 1, y - 1, w0 + 2, h + 2, NONE);
        g.rect(x0, y, w0, h, ink);
      });
      if (hit3 > 0 && !out_) {
        const s = hit3 < 0.16 ? 1 + (1 - hit3 / 0.16) * 0.5 : 1, w = 74 * s, h = 17 * s, x = 58 - w / 2, y = 20 - h / 2;
        g.rect(x - 2, y - 2, w + 4, h + 4, NONE);
        g.rect(x, y, w, h, C.red);
        g.rect(x + 2, y + 2, w - 4, h - 4, g.dark ? 2434341 : C.white);
        if (s === 1) {
          text(g, "SECRET", 58 - textWidth("SECRET", 2) / 2, 15, C.red, 2);
        }
      }
    }
  },
  {
    id: "page-numbers",
    title: "Page numbers",
    tier: "common",
    tools: ["add-page-numbers"],
    about: ["pdf"],
    seconds: 5.2,
    start: () => (g, t) => {
      const end = over(t, 4.3, 4.8);
      WORD.forEach((_, i) => {
        const a = 0.4 + i * 0.32, p = back(span(t, a, a + 0.3)) * (1 - end), hop = t > a && t < a + 0.3 ? Math.sin((t - a) / 0.3 * Math.PI) * 5 : 0;
        g.letter(i, g.ink, { dy: -Math.round(hop) });
        if (p > 0.1) {
          const n = t < 2.4 ? i + 1 : i + 1 + Math.min(94, Math.floor((t - 2.4) * 60)), s = `${n}`, w = textWidth(s, 2) + 6, h = 14 * p;
          g.rect(mid(i) - w / 2 - 1, 39 - h, w + 2, h + 1, NONE);
          g.rect(mid(i) - w / 2, 40 - h, w, h, LAMPS[i % 4]);
          if (p > 0.8) text(g, s, mid(i) - w / 2 + 3, 28, i % 4 === 1 ? C.white : C.black, 2);
        }
      });
    }
  },
  {
    id: "numbering-stamp",
    title: "Numbering stamp",
    tier: "common",
    tools: ["bates-numbering-pdf"],
    about: ["pdf"],
    seconds: 5.6,
    start: () => (g, t) => {
      const k = Math.floor((t - 0.3) / 0.72), p = (t - 0.3) % 0.72 / 0.72, x = (n) => mid(clamp(n, 0, 4)), gone = over(t, 4.7, 5.3);
      let sag = 0;
      if (k >= 0 && k < 5 && p > 0.5 && p < 0.8) sag = Math.sin((p - 0.5) / 0.3 * Math.PI) * 0.22;
      WORD.forEach((_, i) => {
        g.letter(i, g.ink, { sy: i === k ? 1 - sag : 1 });
        if (i < k || i === k && p > 0.65) {
          const s = `00${i + 1}`, w = textWidth(s);
          if (gone < 1) {
            g.rect(x(i) - w / 2 - 2, 15, w + 3, 9, (a, b) => dither(a, b, gone) ? g.get(a, b) : NONE);
            if (gone < 0.5) text(g, s, x(i) - w / 2, 17, C.blue);
          }
        }
      });
      if (k >= 0 && k < 5) {
        const cx = x(k - 1) + (x(k) - x(k - 1)) * ease(clamp(p / 0.4)), y = p < 0.4 ? -9 : p < 0.62 ? -9 + 22 * into((p - 0.4) / 0.22) : 13 - 26 * ease(clamp((p - 0.66) / 0.34));
        g.rect(cx - 9, y - 13, 19, 16, NONE);
        g.rect(cx - 8, y - 4, 17, 6, 6052956);
        g.rect(cx - 6, y - 8, 13, 4, C.red);
        g.rect(cx - 2, y - 13, 5, 5, C.brown);
      }
    }
  },
  {
    id: "watermark",
    title: "Watermark",
    tier: "common",
    tools: ["watermark-pdf"],
    about: ["pdf"],
    seconds: 5.4,
    start: () => {
      const plate2 = new Uint8Array(W * H), fake = { rect: (x, y, w, h) => {
        for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
          const v = Math.round(j - (i - 58) * 0.16);
          for (const d of [0, 1]) if (i >= 0 && i < W && v + d >= 0 && v + d < H) plate2[(v + d) * W + i] = 1;
        }
      } };
      text(fake, "DRAFT", 58 - textWidth("DRAFT", 4) / 2, 10, 0, 4);
      return (g, t) => {
        const on2 = stay(t, 0.3, 5, 1.1), sweep = (t * 60 - 90) % 170;
        g.word();
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (plate2[y * W + x] && dither(x, y, on2 * 1.1)) {
          const lit = Math.abs(x + y * 0.5 - sweep) < 6 && t > 1.5;
          g.dot(x, y, lit ? C.white : letterAt(x, y) >= 0 ? C.blue : mix(C.blue, g.dark ? 2434341 : C.white, 0.45));
        }
      };
    }
  },
  {
    id: "press-down",
    title: "Hydraulic press",
    tier: "common",
    tools: ["compress-pdf"],
    about: ["pdf"],
    seconds: 6,
    start: (seed) => (g, t) => {
      const come = over(t, 0.2, 0.9), squeeze = over(t, 1, 2.7), open = over(t, 3.6, 4), spring = t > 3.7 ? 1 - Math.exp(-(t - 3.7) * 3.4) * Math.cos((t - 3.7) * 15) : 0, k = t < 3.7 ? 1 - 0.68 * squeeze : 0.32 + 0.68 * spring, shake = t > 1.4 && t < 3.5 ? Math.round(Math.sin(t * 70) * 0.7) : 0;
      WORD.forEach((_, i) => g.letter(i, squeeze > 0.7 && t < 3.9 ? mix(g.ink, C.red, (squeeze - 0.7) * 2.4 * (1 - open)) : g.ink, { sy: Math.min(1, k), sx: 1 + (1 - k) * 0.03, foot: 0.5, dx: shake }));
      const half = 20 * k + open * 24 + (1 - come) * 22;
      if (t < 4.6) for (const s of [-1, 1]) {
        const y = s < 0 ? 20 - half : 20 + half;
        g.rect(0, s < 0 ? y - 30 : y, W, 30, NONE);
        if (half < 22) {
          g.rect(3, s < 0 ? y - 5 : y + 1, 110, 4, (x) => Math.floor((x + (s < 0 ? 0 : 5)) / 5) % 2 ? C.gold : C.black);
          g.rect(48, s < 0 ? y - 30 : y + 5, 20, 25, 9213598);
        }
      }
      if (squeeze > 0.8 && t < 3.6) for (let n = 0; n < 8; n++) {
        const f = (t * 3 + rnd(n)) % 1, s = n % 2 ? 1 : -1;
        g.dot(58 + s * (57 + f * 0), 20 + (rnd(n, seed) - 0.5) * 10 + f * f * 8, C.gold);
      }
    }
  },
  {
    id: "chained",
    title: "Under lock and key",
    tier: "common",
    tools: ["protect-pdf"],
    about: ["pdf"],
    seconds: 6,
    start: () => (g, t) => {
      const pull = over(t, 0.3, 1.5) * (1 - over(t, 4.7, 5.6)), lock = bounce(span(t, 1.5, 2.1)) * (1 - into(span(t, 4.4, 4.8))), shut = t > 2.4 && t < 4.4;
      g.word();
      const link = (x, y, k) => {
        if (k % 2) {
          g.rect(x - 3, y - 2, 7, 5, NONE);
          g.rect(x - 2, y - 1, 5, 3, 9213598);
          g.rect(x - 1, y, 3, 1, NONE);
        } else {
          g.rect(x - 2, y - 1, 5, 3, NONE);
          g.rect(x - 2, y, 5, 1, C.white);
        }
      };
      for (const s of [0, 1]) for (let k = 0; k * 4.4 < 122 * pull; k++) {
        const u = k * 4.4 / 122;
        link(Math.round(s ? 118 - u * 122 : -2 + u * 122), Math.round(3 + u * 34 + Math.sin(u * Math.PI) * 2 * Math.sin(t * 7) * (shut ? 0 : 1)), k);
      }
      if (lock > 0) {
        const y = -18 + 28 * lock, up = shut ? 0 : 3;
        g.rect(48, y - 1 - up, 20, 25, NONE);
        ring(g, 58, y + 6 - up, [7, 7, 7], [4, 5, 4], 9213598);
        g.rect(50, y + 7, 16, 14, C.yellow);
        g.rect(50, y + 7, 16, 2, C.gold);
        g.disc(57.5, y + 13, 2, C.black);
        g.rect(57, y + 14, 2, 4, C.black);
        if (t > 2.4 && t < 2.7) for (let a = 0; a < 8; a++) g.line(58 + Math.cos(a * TAU / 8) * 13, y + 11 + Math.sin(a * TAU / 8) * 13, 58 + Math.cos(a * TAU / 8) * 17, y + 11 + Math.sin(a * TAU / 8) * 17, C.white);
      }
    }
  },
  {
    id: "unlocked",
    title: "The right key",
    tier: "common",
    tools: ["unlock-pdf"],
    about: ["pdf"],
    seconds: 5.8,
    start: () => (g, t) => {
      const hole = stay(t, 0.2, 4.3, 0.4), kx = -34 + 58 * out(span(t, 0.6, 1.4)) - into(span(t, 3.4, 3.9)) * 60, turn2 = over(t, 1.8, 2.3), open = t - 2.4;
      g.word((x) => open > 0 && Math.abs(Math.abs(x - 37) - open * 60) < 9 ? C.green : g.ink);
      if (hole > 0) {
        g.rect(33, 8, 8, 24, (x, y) => {
          const d = Math.hypot(x - 36.5, y - 15);
          return d < 3.6 || y > 15 && y < 27 && Math.abs(x - 36.5) < 1.2 + (y - 15) * 0.17 || !dither(x, y, hole) ? NONE : mix(g.ink, C.gold, 0.8);
        });
      }
      if (t > 0.6 && t < 4) {
        const y = 17, k = Math.max(0.2, Math.abs(Math.cos(turn2 * Math.PI)));
        g.rect(kx - 23, y - 7, 15, 15, NONE);
        ring(g, kx - 16, y + 0.5, [7, 7 * k, 7], [3.5, 3.5 * k, 3.5], C.gold);
        g.rect(kx - 9, y - 2, 21, 5, NONE);
        g.rect(kx - 9, y - 1, 20, 3, C.gold);
        for (const x of [4, 8]) g.rect(kx + x, y + 1, 2, Math.round(5 * k) * (turn2 > 0.5 ? -1 : 1) + (turn2 > 0.5 ? 5 : 0), C.gold);
      }
      if (open > 0 && open < 1.4) for (let n = 0; n < 12; n++) {
        const a = n / 12 * TAU, r = 8 + out(open / 1.4) * 22;
        g.rect(37 + Math.cos(a) * r, 18 + Math.sin(a) * r * 0.8, 2, 2, n % 2 ? C.gold : C.green);
      }
    }
  },
  {
    id: "mended",
    title: "Mended",
    tier: "common",
    tools: ["repair-pdf"],
    about: ["pdf"],
    seconds: 6.2,
    start: (seed) => {
      const crack = (y) => 62 + [0, 3, -2, 4, 1, 6, 0, -4, 2, -1][(Math.floor(y / 4) + seed) % 10];
      return (g, t) => {
        const split = over(t, 0.4, 0.65) * (1 - over(t, 3.9, 4.4)), weld = span(t, 1.6, 3.9) * 40, tilt = split * 5;
        for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) {
          const s = x < crack(y) ? -1 : 1, d = Math.round(s * tilt * (0.6 + (s > 0 ? y : 40 - y) / 60)), dy = Math.round(split * (s < 0 ? 1.5 : -1.5));
          g.dot(x + d, y + dy, y < weld && Math.abs(x - crack(y)) < 3 && t < 5.4 ? mix(C.orange, g.ink, clamp((weld - y) / 34 + over(t, 4.2, 5.4))) : g.ink);
        }
        if (t > 0.4 && t < 0.8) for (let n = 0; n < 12; n++) {
          const p = (t - 0.4) / 0.4;
          g.dot(crack(n * 3) + (rnd(n) - 0.5) * 40 * p, n * 3.3 + p * p * 14, g.soft);
        }
        if (t > 1.5 && t < 4) {
          const y = Math.min(38, weld), x = crack(Math.floor(y));
          g.line(x + 4, y - 4, x + 18, y - 18, NONE, 6);
          g.line(x + 4, y - 4, x + 18, y - 18, 7307148, 4);
          g.line(x + 1, y - 1, x + 4, y - 4, C.orange, 2);
          for (let n = 0; n < 11; n++) {
            const a = rnd(n, frameOf(t, 24)) * TAU, r = rnd(n, frameOf(t, 24) + 9) * 9;
            g.dot(x + Math.cos(a) * r, y + Math.sin(a) * r, n % 3 ? C.gold : C.white);
          }
          g.disc(x, y, 1.6, C.white);
        }
        if (t > 4.4 && t < 5.5) {
          const p = back(span(t, 4.4, 4.7)) * (1 - over(t, 5.2, 5.5));
          tick(g, 51, 20 - 7 * p, C.green, 2);
        }
      };
    }
  },
  {
    id: "spot-it",
    title: "Spot the difference",
    tier: "common",
    tools: ["compare-pdfs"],
    about: ["pdf"],
    seconds: 6,
    start: () => (g, t) => {
      const bar = t < 3 ? -4 + over(t, 0.3, 1.5) * 118 - over(t, 1.9, 2.8) * 56 : 58 - over(t, 4.7, 5.5) * 64, old = (x, y) => {
        if (x < 24) return letterAt(x, y) === 0 && !(y < 8 && x < 8);
        if (x >= 25 && x < 49) return letterAt(x, y) === 1 || x > 32 && x < 41 && Math.abs(y - 20 + (x - 36.5) * 1.6) < 3;
        if (x >= 75 && x < 91) return letterAt(x, y) === 3 || x < 91 && y > 15 && y < 24;
        return letterAt(x, y) >= 0;
      };
      for (let y = 0; y < 40; y++) for (let x = 0; x < W; x++) if (x < bar ? old(x, y) : letterAt(x, y) >= 0) g.dot(x, y, x < bar ? mix(g.ink, C.blue, 0.35) : g.ink);
      if (bar > -3) {
        g.rect(bar - 1, 0, 4, 40, NONE);
        g.rect(bar, 0, 2, 40, C.gold);
        g.rect(bar - 3, 16, 8, 8, NONE);
        g.rect(bar - 2, 17, 6, 6, C.gold);
      }
      for (const [k, x, y, w, h] of [[0, 0, 0, 9, 9], [1, 31, 9, 12, 22], [2, 81, 13, 11, 13]]) if (t > 1.9 && x + w < bar + 60 && bar > x + w && (frameOf(t, 5) + k) % 4 > 0) g.frame(x, y, w, h, C.red);
    }
  },
  {
    id: "reading-machine",
    title: "Reading machine",
    tier: "common",
    tools: ["ocr-image-to-text"],
    about: ["pdf", "text"],
    seconds: 6,
    start: (seed) => (g, t) => {
      const noisy = stay(t, 0.1, 5.2, 0.6), k = Math.floor((t - 0.8) / 0.7);
      g.word((x, y) => noisy > 0 && rnd(x + frameOf(t, 8) * 3, y + seed) < noisy * 0.3 && !(letterAt(x, y) <= k - 1) ? g.faint : g.ink);
      for (let n = 0; n < 26 * noisy; n++) {
        const x = rnd(n, 3) * W, y = rnd(n, 5) * H;
        if (letterAt(Math.floor(x), Math.floor(y)) < 0 && x > (k > 0 ? L(clamp(k - 1, 0, 4)).x + L(clamp(k - 1, 0, 4)).w : 0)) g.dot(x, y, g.faint);
      }
      if (k >= 0 && k < 5) {
        const l = L(k), was = L(Math.max(0, k - 1)), p = over(t, 0.8 + k * 0.7, 1.02 + k * 0.7), x = was.x + (l.x - was.x) * p, w = was.w + (l.w - was.w) * p;
        for (const [i, j, a, b] of [[x, 0, 1, 1], [x + w - 1, 0, -1, 1], [x, 39, 1, -1], [x + w - 1, 39, -1, -1]]) {
          g.rect(Math.min(i, i + a * 5), j, 6, 1, C.green);
          g.rect(Math.min(i, i + a * 5), j + b, 6, 1, C.green);
          g.rect(i, Math.min(j, j + b * 5), 1, 6, C.green);
          g.rect(i + a, Math.min(j, j + b * 5), 1, 6, C.green);
        }
        const y = (t - 0.8) % 0.7 / 0.7 * 40;
        g.rect(x, y, w, 1, C.green);
      }
      "TOOLS".split("").forEach((c, i) => {
        const p = back(span(t, 1.35 + i * 0.7, 1.6 + i * 0.7)) * (1 - over(t, 5.1, 5.5));
        if (p > 0.1) {
          g.rect(mid(i) - 5, 30 - 1, 11, 12, NONE);
          g.rect(mid(i) - 4, 40 - 10 * p, 9, 10, C.green);
          if (p > 0.9) text(g, c, mid(i) - 1, 32, C.black);
        }
      });
    }
  },
  {
    id: "find-text",
    title: "Searchable",
    tier: "common",
    tools: ["ocr-searchable-pdf"],
    about: ["pdf", "text"],
    seconds: 5.8,
    start: () => (g, t) => {
      const bar = over(t, 0.2, 0.7), sel = over(t, 1.7, 3) * 118, clear2 = over(t, 4.4, 5.2) * 118, on2 = (x) => x < sel && x >= clear2;
      g.rect(0, 0, W, 40, (x) => on2(x) ? C.blue : NONE);
      g.word((x) => on2(x) ? C.white : g.ink);
      if (sel > 0 && clear2 < 117) {
        const x = clamp(sel, 0, 113);
        if (t < 4.4) {
          g.rect(x - 1, 0, 4, 40, NONE);
          g.rect(x, 0, 2, 40, C.gold);
          g.rect(x - 2, 0, 6, 1, C.gold);
          g.rect(x - 2, 39, 6, 1, C.gold);
        }
      }
      const up = bar * (1 - over(t, 4.6, 5.1)), y = 41 - 14 * up;
      if (up > 0) {
        g.rect(62, y - 1, 54, 15, NONE);
        g.rect(63, y, 52, 13, paper(g));
        g.frame(63, y, 52, 13, C.black);
        const s = "TOOLS".slice(0, clamp(Math.floor((t - 0.8) / 0.16), 0, 5));
        text(g, s, 67, y + 4, C.black);
        if (frameOf(t, 4) % 2 || t < 1.7) g.rect(68 + (s ? textWidth(s) : 0), y + 3, 1, 7, C.red);
        ring(g, 106, y + 6, [3.5, 3.5, 3.5], [2, 2, 2], C.red);
        g.line(108, y + 8, 111, y + 11, C.red, 2);
        if (t > 3) text(g, "1/1", 89, y + 4, C.leaf);
      }
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/tools-rest.ts
var CAKE = ["..................", ".wwwwwwwwwwwwwwww.", "wwpwwwpwwwpwwwpwww", "pppppppppppppppppp", "bbbbbbbbbbbbbbbbbb", "pppppppppppppppppp", "bbbbbbbbbbbbbbbbbb", "bbbbbbbbbbbbbbbbbb"];
var leafy = (g, x, y, d, s) => {
  for (let k = 0; k < 7 * s; k++) {
    const w = Math.round(Math.sin((k + 1) / (7 * s + 1) * Math.PI) * 3 * s);
    g.rect(x + d * k, y - k * 0.35 - w / 2, 1, w, k % 3 ? C.green : C.leaf);
  }
};
var REST = [
  // Text.
  {
    id: "shift-key",
    title: "tOOlS",
    tier: "common",
    tools: ["case-converter"],
    about: ["text"],
    seconds: 5.4,
    start: () => (g, t) => {
      const press = (a) => t > a && t < a + 0.22 ? 1 : 0, k = over(t, 0.9, 1.3) - over(t, 2.2, 2.6) + over(t, 3.1, 3.5) - over(t, 4.2, 4.6), down = press(0.8) || press(2.1) || press(3) || press(4.1), on2 = stay(t, 0.2, 5.1, 0.3);
      WORD.forEach((_, i) => {
        const s = i === 4 ? 1 + 0.25 * k : 1 - 0.36 * k;
        if (i === 4) {
          g.letter(4, mix(g.ink, C.red, k), { sy: s, foot: 1 });
        } else g.letter(i, mix(g.ink, C.blue, k), { sx: 1 - 0.2 * k, sy: s, foot: 1 });
      });
      const y = 41 - 14 * on2 + down * 2;
      if (on2 > 0) {
        g.rect(40, y - 1, 37, 16, NONE);
        g.rect(41, y, 35, 12, g.dark ? C.white : 15263976);
        g.rect(41, y + 10, 35, 3 - down * 2, 10132122);
        text(g, "SHIFT", 52, y + 3, C.black);
        for (let j = 0; j < 4; j++) g.rect(47 - j, y + 3 + j, j * 2 + 1, 1, C.red);
        g.rect(46, y + 6, 3, 3, C.red);
      }
    }
  },
  {
    id: "squeegee",
    title: "Wiped clean",
    tier: "common",
    tools: ["clean-text"],
    about: ["text"],
    seconds: 5.8,
    start: (seed) => {
      const spots = Array.from({ length: 34 }, (_, k) => [rnd(k, seed) * W, rnd(k, seed + 5) * H, 1 + rnd(k, seed + 9) * 2.6, k]);
      return (g, t) => {
        const dirt = over(t, 0.1, 1.1), x = -14 + span(t, 1.7, 4.1) * 170;
        g.word((u, v) => {
          const d = u - x;
          return d < 0 && d > -26 && Math.floor(d * 0.5 + v * 0.5) % 9 === 0 ? C.white : g.ink;
        });
        for (const [a, b, r, k] of spots) if (k / 34 < dirt && a > x + 5) {
          g.disc(a, b, r, k % 3 ? C.brown : C.leaf);
          if (k % 4 === 0) g.rect(a - 5, b, 10, 1, C.brown);
        }
        if (x > -13 && x < W + 14) {
          for (let k = 0; k < 9; k++) {
            const a = x + 7 + rnd(k, frameOf(t, 9)) * 9, b = rnd(k, 4) * H;
            g.disc(a, b, 1.5 + rnd(k) * 2, C.sky);
            g.dot(a - 1, b - 1, C.white);
          }
          g.rect(x - 1, 0, 9, H, NONE);
          g.rect(x, 0, 3, H, C.black);
          g.rect(x + 3, 0, 4, H, C.blue);
          g.rect(x - 14, 17, 14, 6, NONE);
          g.rect(x - 14, 18, 14, 4, C.red);
        }
      };
    }
  },
  {
    id: "sorted-lines",
    title: "In order",
    tier: "common",
    tools: ["line-tools"],
    about: ["text"],
    seconds: 6,
    start: (seed) => {
      const len = [62, 104, 38, 88, 50].map((v, k) => v + Math.floor(rnd(k, seed) * 9)), order = [0, 1, 2, 3, 4].sort((a, b) => len[a] - len[b]);
      return (g, t) => {
        const p = over(t, 0.3, 1) * (1 - over(t, 4.7, 5.5)), sort = over(t, 1.7, 2.9) * (1 - over(t, 4.2, 4.9));
        for (let k = 0; k < 5; k++) {
          const to = order.indexOf(k), y = Math.round((k + (to - k) * sort) * 8), gap = p > 0.5 ? 1 : 0;
          for (let x = 0; x < W; x++) for (let j = 0; j < 8 - gap; j++) {
            const l = letterAt(x, k * 8 + j) >= 0, bar = x < len[k], use = dither(x, j, p) ? bar : l;
            if (use) g.dot(x, y + j, dither(x, j, p) ? LAMPS[k % 4] : g.ink);
          }
          if (p === 1) text(g, `${(sort > 0.5 ? to : k) + 1}`, 3, y + 1, k % 4 === 1 ? C.white : C.black);
        }
      };
    }
  },
  {
    id: "four-for-three",
    title: "Three in, four out",
    tier: "common",
    tools: ["base64-encode-and-decode"],
    about: ["text", "dev"],
    seconds: 6,
    start: () => {
      const code = "VE9PTHM=", cell = W / 8;
      return (g, t) => WORD.concat().length && [...code].forEach((c, k) => {
        const p = over(t, 0.4 + k * 0.17, 0.75 + k * 0.17) * (1 - over(t, 4 + k * 0.15, 4.35 + k * 0.15)), x0 = Math.round(k * cell), w = Math.round((k + 1) * cell) - x0, y0 = Math.round(H * p);
        for (let y = 0; y < H; y++) for (let x = x0; x < x0 + w; x++) if (y >= y0 && letterAt(x, y) >= 0) g.dot(x, y, g.ink);
        if (p > 0) {
          const y = y0 - H, hc = LAMPS[k % 4], cw = textWidth(c, 2);
          g.rect(x0, y, w - 1, H, NONE);
          g.rect(x0, y + 6, w - 1, 28, hc);
          text(g, c, x0 + (w - 1 - cw) / 2, y + 15, bright(hc) ? C.black : C.white, 2);
          if (p < 1) g.rect(x0, y0, w, 1, C.gold);
        }
      });
    }
  },
  {
    id: "chain-link",
    title: "Links",
    tier: "common",
    tools: ["url-encode-and-decode"],
    about: ["text", "dev"],
    seconds: 6,
    start: () => (g, t) => {
      const p = over(t, 0.3, 1.3) * (1 - over(t, 4.6, 5.7)), near2 = over(t, 1.4, 2) * (1 - over(t, 4.2, 4.7));
      g.word((x) => mix(g.ink, g.faint, p) + 0 * x, [1, 2]);
      const at = (s) => 49.5 + s * (12.5 + 8 * p - 9 * near2 + (t > 2 && t < 2.3 ? Math.sin((t - 2) * 20) : 0)), size = [12 + 4 * p, 20 - 10 * p, 9 * p], hole = [4 + 6 * p, 12 - 8 * p, 4 * p];
      if (p === 0) {
        g.letter(1);
        g.letter(2);
        return;
      }
      ring(g, at(-1), 20, size, hole, mix(g.ink, C.blue, p));
      ring(g, at(1), 20, size, hole, (x, y) => near2 > 0.6 && x < 52 && y < 20 && g.get(x, y) !== NONE && g.get(x, y) !== g.ink ? g.get(x, y) : mix(g.ink, C.green, p));
      if (t > 2.4 && t < 4.3) {
        const s = t < 3.3 ? "A%20B" : "A B";
        tag(g, s, 100, 1, t < 3.3 ? C.red : C.green, 1);
      }
    }
  },
  // Developer.
  {
    id: "blender",
    title: "Into the blender",
    tier: "common",
    tools: ["hash-generator"],
    about: ["dev"],
    seconds: 6.2,
    start: (seed) => {
      const HEX = "0123456789ABCDEF";
      return (g, t) => {
        const p = over(t, 0.4, 1.6), out_ = over(t, 4.6, 5.7), mixed = p * (1 - out_), spin = t * 14;
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) {
          const n = rnd(x >> 1, (y >> 1) + seed), a = n * TAU + spin * (0.6 + n), r = 4 + rnd(x >> 1, y >> 1) * 13, u = 58 + Math.cos(a) * r * 1.5, v = 20 + Math.sin(a) * r, m = clamp(mixed * 1.5 - rnd(y >> 1, x >> 1) * 0.5);
          if (m === 0) g.dot(x, y, g.ink);
          else if (((x ^ y) & 1) === 0 || m < 0.5) {
            const done = t > 3 && t < 4.7;
            if (!done) g.dot(x + (u - x) * m, y + (v - y) * m, mix(g.ink, LAMPS[letterAt(x, y) % 4], m));
          }
        }
        if (t > 3 && t < 4.7) {
          const s = Array.from({ length: 24 }, (_, k) => HEX[Math.floor(rnd(k, t < 3.6 + k * 0.03 ? frameOf(t, 16) : seed) * 16)]);
          s.forEach((c, k) => text(g, c, 4 + k % 12 * 9.3, 8 + Math.floor(k / 12) * 15, LAMPS[k % 4], 2));
        }
      };
    }
  },
  {
    id: "one-of-a-kind",
    title: "One of a kind",
    tier: "common",
    tools: ["uuid-generator"],
    about: ["dev"],
    seconds: 5.8,
    start: (seed) => {
      const HEX = "0123456789ABCDEF";
      return (g, t) => WORD.forEach((l, i) => {
        const p = over(t, 0.3 + i * 0.12, 0.6 + i * 0.12) * (1 - over(t, 4.5 + i * 0.12, 4.9 + i * 0.12));
        g.letter(i, g.ink, { sx: 1 - p });
        if (p <= 0.1) return;
        const w = l.w * p, x = mid(i) - w / 2;
        g.rect(x, 0, w, H, g.dark ? 3815994 : 15132390);
        g.rect(x, 0, w, 1, LAMPS[i % 4]);
        g.rect(x, 39, w, 1, LAMPS[i % 4]);
        if (p < 1) return;
        const stop = 1.4 + i * 0.4, roll = t < stop, off = roll ? Math.floor(t * 60) % 12 : 0, cols = i === 3 ? 1 : 2;
        for (let r = -1; r < 4; r++) for (let c = 0; c < cols; c++) {
          const y = 2 + r * 13 + off;
          if (y < 1 || y > 28) continue;
          text(g, HEX[Math.floor(rnd(r * 9 + c + i * 31, roll ? frameOf(t, 14) : seed) * 16)], mid(i) - (cols * 8 - 2) / 2 + c * 8, y, roll ? g.soft : LAMPS[i % 4], 2);
        }
      });
    }
  },
  {
    id: "ticket",
    title: "Three-part ticket",
    tier: "common",
    tools: ["jwt-decoder"],
    about: ["dev"],
    seconds: 6,
    start: () => (g, t) => {
      const come = over(t, 0.2, 0.9), tear = over(t, 1.4, 1.8) * (1 - over(t, 4, 4.4)), gone = over(t, 4.8, 5.6), parts = [[0, 34, C.red, "HEAD"], [36, 44, C.violet, "DATA"], [82, 34, C.blue, "SIGN"]];
      g.word((x, y) => y < 40 * come && !dither(x, y, gone) ? NONE : g.ink);
      parts.forEach(([x0, w, c, s], k) => {
        const dx = 0, dy = [2, -2, 2][k] * tear;
        for (let y = 0; y < 40 * come; y++) for (let x = x0; x < x0 + w; x++) {
          if (dither(x, y, gone)) continue;
          const notch = Math.hypot(k === 0 ? x : 99, y - 20) < 4 || Math.hypot(k === 2 ? x - 115 : 99, y - 20) < 4;
          if (notch) continue;
          const l = letterAt(x, y) >= 0;
          g.dot(x + dx, y + dy, l ? c : mix(c, g.dark ? 2434341 : 16777215, 0.72));
        }
        if (come === 1 && gone === 0) tag(g, s, x0 + w / 2, 15 + dy, C.black, 1);
        if (k && come === 1 && gone < 0.5) for (let y = 1; y < 40; y += 4) g.rect(x0 - 2, y, 1, 2, g.soft);
      });
      if (t > 2.4 && t < 4.5) tick(g, 91, 24, C.green, 2);
    }
  },
  {
    id: "clock-hands",
    title: "Round the clock",
    tier: "common",
    tools: ["timestamp-converter"],
    about: ["dev", "number"],
    seconds: 6,
    start: () => (g, t) => {
      const p = over(t, 0.3, 1.1) * (1 - over(t, 4.7, 5.6)), n = 1798761600 + Math.floor(over(t, 1.2, 4.6) * 31536e3), v = over(t, 1.1, 4.7) * TAU;
      g.word((_x, _y) => mix(g.ink, g.faint, p), [1, 2]);
      for (const i of [1, 2]) {
        round(g, i, p, 12, 9.5, mix(g.ink, i === 1 ? C.blue : C.red, p));
        if (p === 1) {
          for (let k = 0; k < 12; k += 3) g.rect(mid(i) + Math.cos(k / 12 * TAU) * 8 - 0.5, 20 + Math.sin(k / 12 * TAU) * 8 - 0.5, 1, 1, g.ink);
          const a = v * (i === 1 ? 6 : 14) - TAU / 4, b = v * (i === 1 ? 0.5 : 14 / 12) - TAU / 4;
          g.line(mid(i), 20, mid(i) + Math.cos(a) * 8, 20 + Math.sin(a) * 8, g.ink);
          g.line(mid(i), 20, mid(i) + Math.cos(b) * 5, 20 + Math.sin(b) * 5, C.gold, 2);
        }
      }
      const up = stay(t, 1.1, 4.8, 0.25);
      if (up > 0) {
        const y = 41 - 8 * up;
        g.rect(36, y - 1, 45, 10, NONE);
        text(g, `${n}`, 39, y + 1, C.green);
      }
    }
  },
  {
    id: "pattern",
    title: "It matches",
    tier: "common",
    tools: ["regex-tester"],
    about: ["dev", "text"],
    seconds: 5.8,
    start: () => (g, t) => {
      const n = clamp(Math.floor((t - 1) / 0.4), -1, 4), hit3 = t > 2.3 && t < 5.1, p = stay(t, 0.2, 5.5, 0.3), pulse = hit3 ? Math.abs(Math.sin((t - 2.3) * 4)) : 0;
      WORD.forEach((_, i) => g.letter(i, hit3 && (i === 1 || i === 2) ? mix(C.green, C.gold, pulse * 0.5) : mix(g.ink, g.soft, p)));
      if (t > 1 && t < 2.6) {
        const l = WORD[clamp(n, 0, 4)];
        g.frame(l.x, 0, l.w, H, [1, 2].includes(n) ? C.green : C.red);
        g.frame(l.x + 1, 1, l.w - 2, H - 2, [1, 2].includes(n) ? C.green : C.red);
      }
      if (hit3) {
        g.frame(24, 0, 51, H, C.gold);
        g.frame(25, 1, 49, H - 2, NONE);
      }
      if (p > 0.1) {
        const s = "/O+/G".slice(0, clamp(Math.floor((t - 0.3) * 8), 0, 5));
        if (s) tag(g, s, 49.5, 14, C.black, 1, p);
      }
    }
  },
  {
    id: "red-green",
    title: "Plus and minus",
    tier: "common",
    tools: ["text-diff"],
    about: ["text", "dev"],
    seconds: 6,
    start: () => (g, t) => {
      const p = stay(t, 0.3, 5.6, 0.6), pick = over(t, 2.7, 3.4), k = 1 - 0.52 * p, topY = 0;
      if (p === 0) {
        g.word();
        return;
      }
      const y2 = 21 * p + (0 - 21 * p) * 0;
      void topY;
      const bad = [0, 1, 3, 3, 4];
      if (p > 0.2) {
        g.rect(0, 0, W, 19, (x2, y) => dither(x2, y, p) ? mix(C.red, g.dark ? 2434341 : 16777215, 0.72) : NONE);
        let x = 14;
        bad.forEach((l) => {
          const w = WORD[l].w * 0.72;
          g.letter(l, l === 3 && x > 48 && x < 62 && false ? C.red : C.red, { sx: 0.72, sy: 0.4, foot: 0, dx: x + w / 2 - mid(l), dy: 1.5 });
          x += w + 2;
        });
        g.rect(3, 9, 7, 2, C.red);
        if (pick > 0) g.rect(12, 9, 96 * pick, 2, g.ink);
      }
      if (p > 0.8) g.rect(0, 20, W, 20, mix(C.green, g.dark ? 2434341 : 16777215, 0.72));
      WORD.forEach((_, i) => g.letter(i, mix(g.ink, C.green, p), { sx: 1 - 0.28 * p, sy: k, foot: 1, dx: (12 + 58 * 0.82 - 58 + (mid(i) - 58) * -0.2) * p, dy: -1 * p + (y2 - y2) }));
      if (p > 0.8) {
        g.rect(3, 29, 7, 2, C.green);
        g.rect(5.5, 26.5, 2, 7, C.green);
      }
    }
  },
  {
    id: "braces-commas",
    title: "Braces to commas",
    tier: "common",
    tools: ["json-and-csv-converter"],
    about: ["dev"],
    seconds: 6,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 5.7, 0.6), x = 58 + Math.sin(over(t, 1.2, 4.6) * TAU) * 46;
      g.word((u, v) => !dither(u, v, on2) ? g.ink : u < x ? C.blue : (u - Math.floor(x)) % 12 === 0 || v % 8 === 7 ? NONE : C.green);
      if (on2 > 0.8) {
        g.rect(x - 4, 0, 9, H, NONE);
        g.rect(x - 1, 0, 3, H, C.gold);
        if (x > 16) text(g, "{", x - 14, 13, C.white, 3, true);
        if (x < 98) {
          text(g, ",", x + 7, 0, C.white);
          for (const y of [9, 19, 29]) g.rect(x + 7, y, 6, 3, C.white);
        }
      }
    }
  },
  {
    id: "can-you-read-it",
    title: "Can you read this?",
    tier: "common",
    tools: ["color-contrast-checker"],
    about: ["dev", "image"],
    seconds: 6,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 5.7, 0.4), v = over(t, 1, 2.6) - over(t, 3.2, 4.8), bg = mix(g.dark ? 1118481 : 16777215, g.dark ? 10263708 : 4868682, v), r = 21 - 19.4 * v, ok = r >= 4.5;
      g.rect(0, 0, W, H, (x, y) => dither(x, y, on2) ? bg : NONE);
      g.word();
      const s = `${r.toFixed(1)}:1`;
      if (on2 === 1) {
        tag(g, s, 45, 11, ok ? C.green : C.red, 2);
        g.rect(84, 10, 21, 20, NONE);
        g.rect(85, 11, 19, 18, ok ? C.green : C.red);
        if (ok) text(g, r > 7 ? "AAA" : "AA", 95 - textWidth(r > 7 ? "AAA" : "AA") / 2, 17, C.black);
        else cross(g, 88, 14, C.white, 2);
      }
    }
  },
  // Calculators.
  {
    id: "percent",
    title: "Per cent",
    tier: "common",
    tools: ["percentage-calculator"],
    about: ["number"],
    seconds: 6,
    start: () => (g, t) => {
      const p = over(t, 0.3, 1.1) * (1 - over(t, 4.8, 5.6)), v = over(t, 1.2, 2.3) * 0.75 + over(t, 2.7, 3.4) * 0.25, y = 40 - 40 * v;
      const c = (_x, u) => p < 1 ? g.ink : u >= y ? C.green : g.faint;
      g.word(c, [1, 2]);
      if (p < 1 && p > 0) g.word((_x, _y) => mix(g.ink, g.faint, t < 2 ? p : 0), [1, 2]);
      for (const [i, dx, dy] of [[1, 2, -10], [2, -2, 10]]) {
        const cx = mid(i) + dx * p, w = 12 - 4 * p, h = 20 - 12 * p;
        ring(g, cx, 20 + dy * p, [w, h, 7 * p], [4 - 0.5 * p, 12 - 8.5 * p, 3.5 * p], mix(g.ink, C.blue, p));
      }
      if (p > 0.2) g.line(36 + 27 * (1 - p) * 0.5, 39, 36 + 28 * p, 39 - 38 * p, C.red, 4);
      if (p === 1) tag(g, `${Math.round(v * 100)}`, 98, 0, v === 1 ? C.green : C.black, 1);
    }
  },
  {
    id: "home-loan",
    title: "Month by month",
    tier: "common",
    tools: ["emi-calculator"],
    about: ["number"],
    seconds: 6.4,
    start: () => (g, t) => {
      const p = over(t, 0.2, 0.9) * (1 - over(t, 5.5, 6.2)), n = clamp(Math.floor((t - 1.2) / 0.42), 0, 8), paid = n / 8;
      g.word(mix(g.ink, g.faint, p * 0.8), [2]);
      g.letter(2, (x, y) => 40 - (y - 0) <= paid * 40 && p === 1 ? y > 28 && x > 58 && x < 66 ? NONE : C.green : mix(g.ink, C.gold, p * 0.6), { sy: 1 - 0.38 * p });
      if (p > 0.3) {
        for (let j = 0; j < 14 * p; j++) g.rect(62 - j * 1.25 - 1, 3 + j + (1 - p) * 8, j * 2.5 + 2, 1, paid === 1 ? C.green : C.red);
        g.rect(69, 3, 4, 7 * p, C.wine);
        if (p === 1) {
          g.rect(58, 28, 8, 12, C.brown);
          g.dot(64, 34, C.gold);
        }
        if (paid === 1) for (let k = 0; k < 3; k++) {
          const f = (t + k / 3) % 1;
          g.disc(71 + f * 5, 2 - f * 6 + 2, 1 + f * 1.5, g.soft);
        }
      }
      if (t > 1 && t < 4.7) {
        const f = (t - 1.2) % 0.42 / 0.42, from3 = n % 2 ? 6 : 110;
        const x = from3 + (62 - from3) * f, y = 16 - Math.sin(f * Math.PI) * 12 + f * 8;
        if (t > 1.2) coin(g, x, y, t * 12);
      }
    }
  },
  {
    id: "receipt",
    title: "Plus tax",
    tier: "common",
    tools: ["gst-calculator"],
    about: ["number"],
    seconds: 6.2,
    start: () => (g, t) => {
      const p = over(t, 0.3, 2.4), end = into(span(t, 4.7, 5.4)), len = 42 * p, y0 = -4 - end * 50, rows = [["TEA", "20"], ["PEN", "80"], ["GST", "18"]];
      g.word();
      const x0 = 28;
      if (p > 0 && end < 1) {
        const top = Math.round(y0 - 42 + len + 4);
        g.rect(x0 - 1, 0, 60, Math.max(0, top + 42), NONE);
        g.rect(x0, Math.max(0, top), 58, Math.max(0, Math.min(41, top + 41)), paper(g));
        for (let k = 0; k < 58; k += 4) {
          g.rect(x0 + k, top + 41, 2, 1, paper(g));
        }
        rows.forEach(([a, b], k) => {
          const y2 = top + 5 + k * 8;
          if (y2 < -5) return;
          const c = k === 2 ? C.red : C.black;
          text(g, a, x0 + 4, y2, c);
          text(g, b, x0 + 54 - textWidth(b), y2, c);
        });
        const y = top + 28;
        g.rect(x0 + 4, y, 50, 1, C.black);
        text(g, "₹", x0 + 4, y + 3, C.leaf, 1);
        text(g, "118", x0 + 54 - textWidth("118", 1), y + 3, C.leaf);
        if (t < 2.4) g.rect(x0 - 4, 0, 66, 2, frameOf(t, 14) % 2 ? C.gold : g.soft);
      }
    }
  },
  {
    id: "birthday",
    title: "One year older",
    tier: "common",
    tools: ["age-and-date-difference"],
    about: ["number"],
    seconds: 6.4,
    start: (seed) => (g, t) => {
      const p = back(span(t, 0.2, 0.8)) * (1 - over(t, 5.6, 6.1)), blow = t > 3.2, age = 1 + Math.floor(rnd(seed) * 8);
      g.word((_x, y) => y > 41 - 17 * clamp(p) ? NONE : mix(g.ink, g.faint, 0.4 * stay(t, 0.3, 6.2, 0.4)));
      if (p > 0.02) {
        const y = 42 - 18 * p;
        g.rect(29, y - 1, 58, 20, NONE);
        for (let k = 0; k < 3; k++) g.sprite(CAKE, 31 + k * 18, y, { w: C.white, p: C.pink, b: 14725242 }, { scale: 1 });
        g.rect(31, y + 8, 54, 9, (x, v) => (v - Math.round(y)) % 5 === 1 ? C.pink : (x + v) % 9 === 0 ? LAMPS[x % 4] : 15913896);
        for (let k = 0; k < Math.min(8, age); k++) {
          const x = 36 + k * 6, lit = Math.floor((t - 1) / 0.18) >= k && !(blow && t > 3.2 + k * 0.05);
          g.rect(x - 1, y - 10, 4, 11, NONE);
          g.rect(x, y - 7, 2, 8, LAMPS[k % 4]);
          if (lit) {
            g.rect(x, y - 10 - (frameOf(t, 9) + k) % 2, 2, 3, C.gold);
            g.dot(x, y - 9, C.orange);
          } else if (blow && t < 4.4) g.dot(x + Math.sin(t * 8 + k), y - 9 - (t - 3.2) * 12, g.soft);
        }
      }
      if (t > 3.4 && t < 5.7) for (let k = 0; k < 40; k++) {
        const f = t - 3.4 - rnd(k) * 0.5;
        if (f > 0) g.rect(rnd(k, 2) * W, -3 + f * 26 * (0.7 + rnd(k, 3) * 0.6), 2, 2 - frameOf(t + k, 8) % 2, LAMPS[k % 4]);
      }
    }
  },
  {
    id: "tape-measure",
    title: "Tape measure",
    tier: "common",
    tools: ["unit-converter"],
    about: ["number"],
    seconds: 6,
    start: () => (g, t) => {
      const p = out(span(t, 0.4, 2.2)) * (1 - into(span(t, 4.4, 5))), inch = t > 3, x1 = 14 + 101 * p, up = stay(t, 0.1, 5.5, 0.3), y = 41 - 15 * up;
      g.word((_x, yy) => yy > y - 2 && up > 0 ? NONE : g.ink);
      if (up <= 0) return;
      g.rect(14, y + 2, Math.max(0, x1 - 14), 10, C.gold);
      const step = inch ? 13 : 5;
      for (let k = 0; k * step < x1 - 16; k++) {
        const big = inch || k % 5 === 0;
        g.rect(15 + k * step, y + 2, 1, big ? 5 : 3, C.black);
        if (big && k && 15 + k * step + 4 < x1) text(g, `${inch ? k : k}`, 17 + k * step - (inch ? 0 : 9), y + 6, inch ? C.red : C.black);
        if (inch) {
          for (const q of [3, 6, 9]) if (k * step + q < x1 - 16) g.rect(15 + k * step + q, y + 2, 1, q === 6 ? 3 : 2, C.black);
        }
      }
      g.rect(x1 - 1, y + 1, 2, 13, C.grey);
      g.rect(0, y - 1, 15, 17, NONE);
      g.rect(0, y, 14, 15, C.red);
      g.disc(6.5, y + 7, 4, C.white);
      g.disc(6.5, y + 7, 2, C.black);
      if (t > 1.8 && t < 4.4) tag(g, inch ? "11.4IN" : "29CM", 58, 6, inch ? C.red : C.black, 2);
    }
  },
  {
    id: "in-words",
    title: "In words",
    tier: "common",
    tools: ["number-to-words"],
    about: ["number", "text"],
    seconds: 6.2,
    start: () => (g, t) => {
      const on2 = over(t, 0.2, 0.7) * (1 - over(t, 5.3, 6)), say = [["1", "ONE"], ["12", "TWELVE"], ["100", "HUNDRED"], ["1000", "THOUSAND"]], n = clamp(Math.floor((t - 0.7) / 1.12), 0, 3), q = (t - 0.7) % 1.12 / 1.12, [a, b] = say[n];
      g.word((x, y) => dither(x, y, on2) ? NONE : g.ink);
      if (on2 < 0.9) return;
      const flip = span(q, 0.3, 0.5), w = flip > 0.5, k = Math.abs(1 - flip * 2), s = w ? b : a, sc = w ? b.length > 7 ? 3 : b.length > 5 ? 3 : 4 : 6, tw = textWidth(s, sc), h = 5 * sc;
      const fake = [];
      text({ rect: (x, y, u, v) => fake.push([x, y, u, v]) }, s, 58 - tw / 2, 20 - h / 2, 0, sc);
      for (const [x, y, u, v] of fake) g.rect(x, 20 + (y - 20) * k, u, Math.max(1, v * k), w ? C.blue : C.gold);
    }
  },
  {
    id: "money-plant",
    title: "Money plant",
    tier: "common",
    tools: ["sip-calculator"],
    about: ["number"],
    seconds: 6.4,
    start: () => (g, t) => {
      const p = stay(t, 0.3, 6, 0.5), up = over(t, 0.8, 4.2) * (1 - over(t, 5.3, 6)), pour = t > 0.7 && t < 4.4;
      g.word(mix(g.ink, g.faint, p * 0.6), [3]);
      g.letter(3, mix(g.ink, C.leaf, p));
      for (let k = 0; k < 7; k++) {
        const s = clamp(up * 8 - k);
        if (s > 0) {
          const y = 33 - k * 4.8, d = k % 2 ? 1 : -1;
          leafy(g, d > 0 ? 83 : 75, y, d, s * 1.1);
          if (s === 1 && up > 0.5 + k * 0.06) coin(g, d > 0 ? 92 : 65, y - 3, t * 3 + k);
        }
      }
      if (pour) {
        const x = 40, y = 4 + Math.sin(t * 3);
        g.rect(x - 11, y - 1, 26, 13, NONE);
        g.rect(x - 8, y, 13, 11, C.blue);
        g.rect(x - 11, y + 2, 3, 6, C.blue);
        g.rect(x - 9, y + 3, 1, 4, NONE);
        g.line(x + 5, y + 8, x + 13, y + 2, C.blue, 2);
        for (let k = 0; k < 7; k++) {
          const f = (t * 1.5 + k / 7) % 1;
          g.rect(x + 14 + f * 20, y + 2 + f * f * 32, 1, 2, C.sky);
        }
      }
    }
  },
  {
    id: "doubling",
    title: "It doubles",
    tier: "common",
    tools: ["compound-interest"],
    about: ["number"],
    seconds: 6,
    start: () => (g, t) => {
      const n = [1, 2, 4, 8, 16, 32], k = clamp(Math.floor((t - 0.6) / 0.6), -1, 5), on2 = stay(t, 0.2, 5.7, 0.4), away2 = into(span(t, 4.7, 5.6));
      g.word(mix(g.ink, g.faint, on2 * 0.7));
      if (k < 0) return;
      const many = n[k], fresh = n[Math.max(0, k - 1)];
      for (let i = 0; i < many; i++) {
        const col = i % 11, row = Math.floor(i / 11), x = 8 + col * 10, y = 34 - row * 11, p = i < fresh && k > 0 ? 1 : bounce(span(t - 0.6 - k * 0.6, 0, 0.45));
        coin(g, x, y - (1 - p) * 40 + away2 * (60 + col * 3), i < fresh ? 0 : (1 - p) * 8);
      }
      if (away2 === 0) tag(g, `X${many}`, 100, 2, C.black, 1);
    }
  },
  {
    id: "price-tag",
    title: "Half price",
    tier: "common",
    tools: ["discount-calculator"],
    about: ["number"],
    seconds: 6,
    start: () => (g, t) => {
      const come = bounce(span(t, 0.3, 1)) * (1 - into(span(t, 4.9, 5.4))), a = Math.sin(t * 5) * Math.exp(-(t - 1) * 0.7) * 0.5 * (t > 0.9 ? 1 : 0) + (t > 2.2 ? Math.sin((t - 2.2) * 9) * Math.exp(-(t - 2.2) * 2) * 0.4 : 0), sale = t > 2.2;
      g.word();
      const ax = 62, ay = 4 - (1 - come) * 44;
      if (come <= 0.02) return;
      const cos = Math.cos(a), sin2 = Math.sin(a), c = sale ? C.red : C.gold;
      for (let y = -4; y < 46; y++) for (let x = 20; x < 105; x++) {
        const u = (x - ax) * cos + (y - ay) * sin2, v = (y - ay) * cos - (x - ax) * sin2;
        const w = v < 6 ? 4 + v * 2 : 17, inn = v >= -1 && v <= 31 && Math.abs(u) <= w;
        if (inn) g.dot(x, y, NONE);
        if (v >= 0 && v <= 30 && Math.abs(u) <= w - 1 && Math.hypot(u, v - 4) > 2) g.dot(x, y, c);
      }
      const cx = ax - sin2 * 19, cy = ay + cos * 18, s = sale ? "50%" : "100";
      text(g, s, cx - textWidth(s, 2) / 2, cy - 5, sale ? C.white : C.black, 2);
      if (sale && t < 2.6) for (let k = 0; k < 10; k++) {
        const d = k / 10 * TAU, r = 18 + (t - 2.2) * 50;
        g.rect(cx + Math.cos(d) * r, cy + Math.sin(d) * r, 2, 2, C.gold);
      }
    }
  },
  {
    id: "weighing-scale",
    title: "On the scale",
    tier: "common",
    tools: ["bmi-calculator"],
    about: ["number"],
    seconds: 5.8,
    start: () => (g, t) => {
      const up = stay(t, 0.2, 5.4, 0.4), on2 = t > 0.8 && t < 4.8 ? 1 - Math.exp(-(t - 0.8) * 2.4) * Math.cos((t - 0.8) * 9) : 0, sag = 3 * on2 * up, h = 13 * up;
      WORD.forEach((_, i) => g.letter(i, g.ink, { sy: 1 - 0.33 * up, foot: 0, dy: Math.max(0, sag) * 0.7 }));
      if (up > 0.1) {
        const y = 41 - h + sag * 0.4;
        g.rect(0, y - 2, W, 16, NONE);
        g.rect(4, y - 1, 108, 3, C.grey);
        g.rect(8, y + 2, 100, 12, g.dark ? 15000804 : 3815994);
        for (let x = 0; x < 60; x++) g.rect(28 + x, y + 4, 1, 3, x < 15 ? C.blue : x < 30 ? C.green : x < 45 ? C.yellow : C.red);
        const nx = 28 + clamp(on2, 0, 1.4) * 24;
        g.rect(nx - 1, y + 3, 3, 9, g.dark ? 15000804 : 3815994);
        g.rect(nx, y + 3, 1, 9, g.dark ? C.black : C.white);
      }
    }
  },
  {
    id: "calendar",
    title: "Tear off a day",
    tier: "common",
    tools: ["date-calculator"],
    about: ["number"],
    seconds: 6,
    start: () => (g, t) => {
      const p = back(span(t, 0.2, 0.8)) * (1 - over(t, 5.3, 5.8)), k = Math.floor((t - 1.1) / 0.42), n = clamp(k + 1, 0, 8), f = (t - 1.1) % 0.42 / 0.42;
      g.word(mix(g.ink, g.soft, p));
      if (p <= 0.05) return;
      const w = 36 * Math.min(1, p), x = 58 - w / 2, page2 = (dx, dy, d, shade = 0) => {
        g.rect(x + dx - 1, 6 + dy, w + 2, 34, NONE);
        g.rect(x + dx, 7 + dy, w, 32, mix(paper(g), 10066329, shade));
        const s = `${d}`;
        if (p > 0.9) text(g, s, 58 + dx - textWidth(s, 4) / 2, 13 + dy, d === 1 ? C.red : C.black, 4);
      };
      page2(0, 0, (24 + n - 1) % 31 + 1);
      if (k >= 0 && k < 8) page2(f * f * 46 * (k % 2 ? 1 : -1), -Math.sin(f * 2) * 6 + f * f * 40, (24 + n - 2) % 31 + 1, f * 0.4);
      g.rect(x - 1, 0, w + 2, 9, NONE);
      g.rect(x, 0, w, 8, C.red);
      for (const q of [0.22, 0.72]) {
        g.rect(x + w * q, 0, 2, 5, C.white);
      }
    }
  },
  {
    id: "binary",
    title: "Ones and zeros",
    tier: "common",
    tools: ["number-base-converter"],
    about: ["number", "dev"],
    seconds: 6,
    start: (seed) => (g, t) => {
      const on2 = over(t, 0.2, 0.8) * (1 - over(t, 5.2, 5.8)), n = Math.min(31, Math.floor(span(t, 0.9, 4.8) * 32));
      void seed;
      WORD.forEach((_, i) => {
        const bit = n >> 4 - i & 1, lit = on2 > 0.5 && t > 0.9 && t < 5;
        g.letter(i, mix(g.ink, lit && bit ? C.gold : g.faint, on2));
        if (lit) {
          const f = i === 3 ? 2 : 3, s = `${bit}`;
          const w = textWidth(s, f);
          g.rect(mid(i) - w / 2 - 2, 18 - 3, w + 4, 5 * f + 5, NONE);
          text(g, s, mid(i) - w / 2, 18, bit ? C.gold : g.soft, f);
        }
      });
      if (on2 === 1 && t > 0.9 && t < 5) tag(g, `${n}`, 104, 0, C.red, 1);
    }
  },
  // Students.
  {
    id: "graduation",
    title: "Hats off",
    tier: "common",
    tools: ["cgpa-to-percentage"],
    about: ["number"],
    seconds: 6,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 5.7, 0.4), toss = span(t, 2, 4.2), hats = [0, 1, 2, 3, 4];
      WORD.forEach((_, i) => g.letter(i, t > 2 && t < 5.2 ? LAMPS[i % 4] : g.ink, { sy: 1 - 0.3 * on2 }));
      for (const i of hats) {
        const h = Math.sin(toss * Math.PI) * (11 + i % 3 * 4), land = i === 4 ? 17 : 12, y = land - 3 - h - (1 - on2) * 30, w = i === 3 ? 8 : 11, a = toss > 0 && toss < 1 ? Math.cos(toss * TAU * 1.5 + i) : 1, x = mid(i);
        g.rect(x - w - 1, y - 3, w * 2 + 3, 9, NONE);
        g.rect(x - w * 0.55, y + 1, w * 1.1, 4, 3096422);
        for (let j = -2; j < 3; j++) {
          const q = (w - Math.abs(j) * 4) * Math.max(0.3, Math.abs(a));
          g.rect(x - q, y + j * 0.6, q * 2, 1, 4019088);
        }
        g.line(x, y, x + w - 2, y + 1, C.gold);
        g.rect(x + w - 2, y + 1, 1, 5, C.gold);
      }
      if (t > 4.2 && t < 5.4) tag(g, "A+", 58, 20, C.red, 2, back(span(t, 4.2, 4.5)));
    }
  },
  {
    id: "late-again",
    title: "Late again",
    tier: "common",
    tools: ["attendance-calculator"],
    about: ["number"],
    seconds: 6.4,
    start: () => (g, t) => {
      const away2 = over(t, 0.2, 0.8), back_2 = span(t, 3.5, 4.2), x = 40 * (away2 - out(back_2)), hop = back_2 > 0 && back_2 < 1 ? Math.abs(Math.sin(back_2 * 14)) * 6 : 0;
      WORD.forEach((_, i) => {
        if (i < 4) {
          const up = t > 1 + i * 0.5 && t < 1.25 + i * 0.5 ? 1 : 0;
          g.letter(i, g.ink, { sy: 1 - up * 0.1 });
        } else g.letter(4, t > 3.5 && t < 5.2 ? C.red : g.ink, { dx: x, dy: -Math.round(hop) });
        if (t > 1.05 + i * 0.5 && t < 5.7 && i < 4) tick(g, mid(i) - 4, 17 + (1 - back(span(t, 1.05 + i * 0.5, 1.25 + i * 0.5))) * 6, C.green, 1);
      });
      if (t > 2.9 && t < 3.7) text(g, "?", 101, 13, C.red, 3);
      if (t > 4.4 && t < 5.7) tick(g, 100, 17, C.yellow, 1);
      if (back_2 > 0 && t < 4.6) for (let k = 0; k < 3; k++) g.rect(112 - k * 2 + x * 0.2, 14 + k * 9, 4, 1, g.soft);
    }
  },
  {
    id: "quoted",
    title: "Said who?",
    tier: "common",
    tools: ["citation-generator"],
    about: ["text"],
    seconds: 5.8,
    start: () => (g, t) => {
      const p = stay(t, 0.2, 5.5, 0.5), k = 1 - 0.3 * p;
      small(g, W * (1 - k) / 2, 6 * p, W * k, H * k, g.ink);
      const q = (x, y, s) => {
        for (const d of [0, 7]) {
          g.rect(x + d, y, 5 * s, 5 * s, C.blue);
          g.rect(x + d + (y > 9 ? 3 : 0), y + (y > 9 ? 5 : -3), 2, 3, C.blue);
        }
      };
      if (p > 0.5) {
        const s = back(clamp(p * 2 - 1));
        q(1, 7, s);
        q(102, 14, s);
      }
      const n = Math.floor((t - 1.2) * 13), line = "JPXO, TOOLS, 2026.";
      if (t > 1.2 && t < 5) {
        text(g, line.slice(0, clamp(n, 0, 18)), 24, 35 - 1, g.soft);
        if (t > 2.9) {
          text(g, "(1)", 99, 2, C.red);
        }
        if (n < 20 && n % 4 < 2) g.rect(24 + textWidth(line.slice(0, clamp(n, 1, 18))) + 2, 33, 1, 7, C.gold);
      }
    }
  },
  {
    id: "admit-card",
    title: "Admit card",
    tier: "common",
    tools: ["exam-photo-and-signature"],
    about: ["image"],
    seconds: 6,
    start: () => (g, t) => {
      const p = over(t, 0.2, 1) * (1 - over(t, 4.9, 5.7)), k = 1 - 0.62 * p;
      if (p > 0.1) {
        g.rect(0, 0, W, H, (x, y) => dither(x, y, p * 1.1) ? paper(g) : NONE);
        if (p > 0.7) g.frame(0, 0, W, H, C.deep);
        if (p > 0.9) g.rect(1, 1, W - 2, 4, C.deep);
      }
      small(g, 34 * p, 8 * p, W * k, H * k, p > 0.4 ? C.black : g.ink);
      if (p < 1) return;
      const ph = back(span(t, 1.1, 1.4));
      if (ph > 0.1) {
        g.rect(5, 8, 24 * Math.min(1, ph), 27, C.sky);
        if (ph > 0.9) {
          ring(g, 17, 19, [6, 7, 0], [2, 3, 0], C.black);
          g.rect(8, 28, 18, 7, C.deep);
          for (const x of [13, 20]) g.dot(x, 17, C.white);
        }
        g.frame(5, 8, 24 * Math.min(1, ph), 27, C.black);
      }
      const s = span(t, 1.7, 2.7) * 38;
      g.rect(36, 36, 40, 1, 12303291);
      for (let i = 0; i < s; i++) g.rect(37 + i, 31 + Math.sin(i * 0.62) * 4 * Math.cos(i * 0.13), 1, 2, C.deep);
      const st = span(t, 3, 3.2);
      if (st > 0) {
        const r = 11 + (1 - st) * 10;
        for (let a = 0; a < 80; a++) for (const q of [r, r - 3]) g.dot(96 + Math.cos(a / 80 * TAU) * q, 21 + Math.sin(a / 80 * TAU) * q, C.red);
        if (st === 1) text(g, "OK", 93, 19, C.red);
      }
    }
  },
  // Everyday.
  {
    id: "qr-code",
    title: "Scan me",
    tier: "common",
    tools: ["qr-code"],
    about: ["text"],
    seconds: 6,
    start: (seed) => {
      const cell = (x, y) => rnd(x, y + seed % 97) > 0.5, eye = (x, y, x0, y0) => {
        const u = x - x0, v = y - y0;
        if (u < -1 || v < -1 || u > 7 || v > 7) return void 0;
        if (u < 0 || v < 0 || u > 6 || v > 6) return false;
        return u === 0 || v === 0 || u === 6 || v === 6 || u > 1 && u < 5 && v > 1 && v < 5;
      };
      return (g, t) => {
        const at = (x, y) => {
          const a = 0.2 + rnd(x, y + 40) * 1.1, b = 4.5 + rnd(x, y + 41) * 1;
          return t >= a && t < b;
        };
        for (let y = 0; y < 20; y++) for (let x = 0; x < 58; x++) {
          const q = at(x, y);
          for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
            const px = x * 2 + i, py = y * 2 + j;
            if (!q) {
              if (letterAt(px, py) >= 0) g.dot(px, py, g.ink);
              continue;
            }
            const u = x - 19, in_ = u >= 0 && u < 20;
            const e = in_ ? eye(u, y, 0, 0) ?? eye(u, y, 13, 0) ?? eye(u, y, 0, 13) : void 0;
            if (in_ && (e ?? cell(u, y))) g.dot(px, py, g.ink);
          }
        }
        if (t > 1.8 && t < 4.2) {
          const y = 20 + Math.sin((t - 1.8) * 4) * 18;
          g.rect(34, y, 48, 1, C.red);
          for (const [x, yy, a, b] of [[33, 0, 1, 1], [82, 0, -1, 1], [33, 39, 1, -1], [82, 39, -1, -1]]) {
            g.rect(Math.min(x, x + a * 6), yy, 7, 2 * b > 0 ? 1 : 1, C.green);
            g.rect(x, Math.min(yy, yy + b * 6), 1, 7, C.green);
          }
          if (t > 3.2) {
            tick(g, 92, 14, C.green, 2);
          }
        }
      };
    }
  },
  {
    id: "rgb-mix",
    title: "Red, green, blue",
    tier: "common",
    tools: ["color-converter"],
    about: ["image", "dev"],
    seconds: 6,
    start: () => (g, t) => {
      const r = 21 * over(t, 0.2, 1) * (1 - over(t, 4.9, 5.7)), near2 = over(t, 1.2, 2.2) * (1 - over(t, 3.6, 4.7)), a = t * 1.3;
      const on2 = [0, 1, 2].map((k) => [58 + (k - 1) * 38 * (1 - near2) + Math.cos(a + k * TAU / 3) * 13 * near2, 20 + Math.sin(a + k * TAU / 3) * 9 * near2]);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let c = 0, any = false;
        on2.forEach(([cx, cy], k) => {
          if (Math.hypot(x - cx, y - cy) < r) {
            c |= [16726832, 3465306, 3107839][k] & (k === 0 ? 16711680 : k === 1 ? 65280 : 255);
            any = true;
          }
        });
        const l = letterAt(x, y) >= 0;
        if (any) {
          if (l) g.dot(x, y, c === 16769279 ? C.white : c);
          else if (dither(x, y, 0.35)) g.dot(x, y, c);
        } else if (l) g.dot(x, y, g.ink);
      }
    }
  },
  {
    id: "time-zones",
    title: "Day here, night there",
    tier: "common",
    tools: ["time-zone-converter"],
    about: ["number"],
    seconds: 6.4,
    start: () => (g, t) => {
      const on2 = stay(t, 0.2, 6.1, 0.6), x = 58 + Math.cos(t * 1.1) * 60;
      for (let y = 0; y < H; y++) for (let u = 0; u < W; u++) {
        const l = letterAt(u, y) >= 0;
        if (!dither(u, y, on2)) {
          if (l) g.dot(u, y, g.ink);
          continue;
        }
        const day2 = u < x + Math.sin(y * 0.12) * 5;
        if (l) g.dot(u, y, day2 ? C.black : C.gold);
        else g.dot(u, y, day2 ? mix(9426687, 14218239, y / 40) : rnd(u, y) > 0.985 ? C.white : 1515594);
      }
      if (on2 === 1) {
        g.disc(x - 24, 9, 6, C.gold);
        g.disc(x - 24, 9, 4, C.yellow);
        g.disc(x + 26, 9, 6, 16052440);
        g.disc(x + 29, 7, 5, 1515594);
        const h = Math.floor(t * 2) % 12 + 1;
        tag(g, `${h}:00`, 18, 29, C.black, 1);
        tag(g, `${(h + 5) % 12 + 1}:30`, 98, 29, C.white, 1);
      }
    }
  },
  {
    id: "dice-roll",
    title: "Roll the dice",
    tier: "common",
    tools: ["random-picker-and-teams"],
    about: ["number"],
    seconds: 6,
    start: (seed) => {
      const pips = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]], end = [1 + Math.floor(rnd(seed) * 6), 1 + Math.floor(rnd(seed, 3) * 6)], win = Math.floor(rnd(seed, 5) * 5);
      return (g, t) => {
        const p = over(t, 0.2, 0.8) * (1 - over(t, 5.2, 5.8)), run2 = t > 2.4 && t < 4.6 ? Math.floor(14 * out(span(t, 2.4, 3.9))) : -1, lit = run2 < 0 ? -1 : (run2 - 14 + win + 15) % 5;
        WORD.forEach((_, i) => {
          if (i !== 1 && i !== 2) g.letter(i, lit === i ? C.gold : g.ink);
        });
        for (const i of [1, 2]) {
          const roll = t > 0.8 && t < 2.1, a = roll ? (t - 0.8) * 9 * (i === 1 ? 1 : -1) : 0, hop = roll ? Math.abs(Math.sin((t - 0.8) * 4.8)) * 7 : 0, n = roll ? 1 + (frameOf(t, 9) + i * 2) % 6 : end[i - 1], c = lit === i ? C.gold : mix(g.ink, i === 1 ? C.red : C.blue, p);
          if (p < 1) {
            ring(g, mid(i), 20, [12, 20 - 8 * p, 3 * p], [4 * (1 - p), 12 - 12 * p, 0], c);
            continue;
          }
          const cos = Math.cos(a), sin2 = Math.sin(a);
          for (let y = 0; y < H; y++) for (let x = Math.floor(mid(i) - 17); x < mid(i) + 17; x++) {
            const u = (x - mid(i) + 0.5) * cos + (y - 20 + hop) * sin2, v = (y - 20 + hop) * cos - (x - mid(i) + 0.5) * sin2;
            if (Math.abs(u) > 11.5 || Math.abs(v) > 11.5 || Math.abs(u) + Math.abs(v) > 21) continue;
            const dot = pips[n].some((q) => Math.hypot(u - (q % 3 - 1) * 6.5, v - (Math.floor(q / 3) - 1) * 6.5) < 2.1);
            g.dot(x, y, dot ? lit === i ? C.black : C.white : c);
          }
        }
      };
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/wild.ts
var PLATES = [
  // The s becomes the wings and the fists.
  [[92, 8, 24, 8], [66, 5, 19, 6], 1],
  [[92, 32, 24, 8], [31, 5, 19, 6], 1],
  [[92, 16, 8, 8], [77, 11, 9, 5], 2],
  [[108, 24, 8, 8], [30, 11, 9, 5], 2],
  // The stems are the legs, the foot of the L is one of the feet.
  [[8, 8, 8, 16], [48, 24, 8, 8], 1],
  [[8, 24, 8, 16], [46, 31, 10, 9], 1],
  [[75, 0, 8, 20], [60, 24, 8, 8], 1],
  [[75, 20, 8, 20], [60, 31, 10, 9], 1],
  [[83, 32, 8, 8], [67, 36, 6, 4], 1],
  [[16, 0, 8, 8], [43, 36, 6, 4], 1],
  // The outer sides of the Os are the arms.
  [[25, 0, 8, 20], [35, 11, 8, 9], 1],
  [[25, 20, 8, 20], [35, 20, 7, 11], 1],
  [[66, 0, 8, 20], [73, 11, 8, 9], 1],
  [[66, 20, 8, 20], [74, 20, 7, 11], 1],
  // Their inner sides close up into the chest, their ends into neck and belt.
  [[41, 0, 8, 40], [43, 10, 15, 14], 0],
  [[50, 0, 8, 40], [58, 10, 15, 14], 0],
  [[33, 0, 8, 8], [54, 8, 4, 4], 1],
  [[58, 0, 8, 8], [58, 8, 4, 4], 1],
  [[33, 32, 8, 8], [50, 22, 8, 4], 1],
  [[58, 32, 8, 8], [58, 22, 8, 4], 1],
  // The bar of the T is the head.
  [[0, 0, 16, 8], [50, 0, 16, 9], 2]
];
function robot(g, t) {
  const n = PLATES.length, go = t < 5.6;
  const seams = Math.min(span(t, 0.1, 0.6), 1 - span(t, 9.1, 9.5)), steady = clamp(Math.min(span(t, 3.1, 3.3), 1 - span(t, 6.9, 7.1)));
  const live = t > 3.3 && t < 6.9, step = live && t > 4.9 && t < 6.3 ? Math.sin((t - 4.9) * 9) : 0, nod = live && t > 3.6 && t < 4.6 ? Math.round(Math.sin((t - 3.6) * TAU) * 2) : 0, wave = live && t > 4 && t < 5.2;
  const jolt = t > 0.25 && t < 0.7 ? Math.round(Math.sin(t * 70)) : t > 3 && t < 3.25 ? 1 : 0, breath = live ? Math.round(Math.sin(t * 5) * 0.5) : 0;
  if (seams <= 0) {
    g.word();
    return;
  }
  PLATES.forEach(([a, b, flips], k) => {
    const wait = k * 7 % n / n, p = go ? span(t, 0.7 + wait * 1.1, 1.9 + wait * 1.1) : 1 - span(t, 6.9 + (1 - wait) * 1.1, 8 + (1 - wait) * 1.1);
    const px = ease(span(p, 0.1, 0.6)), py = ease(span(p, 0.42, 0.95)), size = ease(span(p, 0.3, 0.8)), turn2 = Math.cos(ease(span(p, 0.1, 0.9)) * Math.PI * flips);
    let [w, h] = [a[2] + (b[2] - a[2]) * size, a[3] + (b[3] - a[3]) * size], x = a[0] + a[2] / 2 + (b[0] + b[2] / 2 - a[0] - a[2] / 2) * px, y2 = a[1] + a[3] / 2 + (b[1] + b[3] / 2 - a[1] - a[3] / 2) * py;
    w *= Math.max(0.12, Math.abs(turn2));
    y2 += jolt * (k % 2 ? 1 : -1) * +(p === 0) + jolt * +(p === 1);
    if (steady === 1) {
      const leg = k >= 4 && k <= 9, right = [6, 7, 8].includes(k), arm = [12, 13].includes(k);
      if (leg) y2 -= Math.max(0, right ? step : -step) * 3;
      else y2 += breath;
      if (k === n - 1) x += nod;
      if (arm && wave) {
        if (k === 13) {
          y2 -= 17;
          x += 4 + Math.sin(t * 16) * 2.4;
        }
      }
    }
    const x0 = Math.round(x - w / 2), y0 = Math.round(y2 - h / 2), W0 = Math.max(1, Math.round(w)), H0 = Math.max(1, Math.round(h)), face2 = turn2 < 0 ? g.soft : g.ink, moving = p > 0;
    if (moving) g.rect(x0 - 1, y0 - 1, W0 + 2, H0 + 2, NONE);
    g.rect(x0, y0, W0, H0, face2);
    if (W0 > 3 && H0 > 3) {
      if (dither(k, k >> 2, seams)) {
        g.frame(x0, y0, W0, H0, moving ? mix(face2, g.dark ? C.white : C.black, 0.35) : g.soft);
        if (moving) g.rect(x0 + 1, y0 + H0 - 2, W0 - 2, 1, g.soft);
      }
      g.dot(x0 + 1, y0 + 1, moving ? LAMPS[k % 4] : C.yellow);
      if (W0 > 6) g.dot(x0 + W0 - 2, y0 + 1, moving ? LAMPS[k % 4] : C.yellow);
    }
    if (p > 0.1 && p < 0.9 && (k + Math.floor(t * 15)) % 4 === 0) {
      g.dot(x0 - 2, y0 + H0, C.gold);
      g.dot(x0 + W0 + 1, y0 + H0 + 1, C.orange);
    }
  });
  if (steady === 0) return;
  const hx = 50 + nod, on2 = Math.floor(steady * 4) >= 2, y = breath;
  g.rect(hx + 2, 3 + y, 12, 4, C.black);
  if (on2) {
    const blink = t % 1.7 < 0.1, look = nod;
    if (!blink) {
      g.rect(hx + 3 + Math.max(0, look), 4 + y, 3, 2, C.blue);
      g.rect(hx + 9 + Math.min(0, look) + (look > 0 ? 1 : 0), 4 + y, 3, 2, C.blue);
    }
    g.rect(hx + 1, y, 2, 2, C.red);
    g.rect(hx + 13, y, 2, 2, C.red);
  }
  g.disc(57.5, 16.5 + y, 5, C.black);
  g.disc(57.5, 16.5 + y, 3.8, on2 ? hue(t * 0.5) : C.grey);
  g.disc(57.5, 16.5 + y, 1.5, C.white);
  for (let k = 0; k < 3; k++) {
    g.rect(46, 13 + k * 3 + y, 4, 1, k === Math.floor(t * 8) % 3 ? C.gold : C.black);
    g.rect(66, 13 + k * 3 + y, 4, 1, k === Math.floor(t * 8 + 1) % 3 ? C.red : C.black);
  }
  if (t > 6.2 && t < 6.9) {
    for (const x of [36, 80]) for (let j = 0; j < 9; j++) if (rnd(j, t * 15 | 0) > 0.25) g.rect(x - 2 + rnd(j, t * 15 | 0) * 2, 17 + j * 2, 4 - j * 0.35, 2, j < 3 ? C.white : j < 6 ? C.gold : C.orange);
  }
  if (wave && t > 4.2) {
    for (let k = 0; k < 3; k++) if (Math.floor(t * 9) % 3 >= k) g.line(90 + k * 4, 4, 92 + k * 4, 14, k % 2 ? C.yellow : C.blue);
  }
}
function tentacle(g, root, reach, t, k, c, spot) {
  const n = 46, side = k % 2 ? 1 : -1, at = (q) => [root + Math.sin(q * 3.6 + t * 2.2 + k) * 7 * q + side * q * q * 9, 42 - q * reach + Math.max(0, q - 0.75) * 34 * +(reach > 26)];
  for (const pass of [0, 1, 2]) for (let j = 0; j <= n; j++) {
    const q = j / n, [x, y] = at(q), r = 4.4 * (1 - q * 0.78);
    if (pass === 0) g.disc(x, y, r + 1, NONE);
    else if (pass === 1) g.disc(x, y, r, c);
    else if (j % 5 === 2) g.disc(x + side * r * 0.45, y, Math.max(0.4, r * 0.32), spot);
  }
}
var WILD = [
  {
    id: "starry-night",
    title: "The Starry Night",
    tier: "rare",
    about: ["image"],
    seconds: 7.5,
    start: (seed) => {
      const stars = [[10, 5], [36, 4], [28, 24], [54, 21], [78, 9], [96, 12]], eddies = [[44, 17, 13], [66, 14, 11]];
      return (g, t) => {
        const wipe = ease(span(t, 0.3, 1.8)) * 150 - 15, back_2 = ease(span(t, 5.8, 7.2)) * 150 - 15, blues = [1321052, 2050708, 3897540, 8368860, 15260826];
        g.word((x, y) => {
          const edge2 = x + (y - 20) * 0.5 + rnd(x, y) * 8;
          if (edge2 > wipe || edge2 < back_2) return g.ink;
          let a = Math.sin(x * 0.06 + 1) * 3 + y * 0.55, near2 = 9;
          for (const [ex, ey, r] of eddies) {
            const d = Math.hypot(x - ex, (y - ey) * 1.15);
            if (d < r) a = d * 1.15 - Math.atan2(y - ey, x - ex) * 1.6;
          }
          a -= t * 3.4;
          const moon = Math.hypot(x - 107, y - 13);
          for (const [sx, sy] of stars) near2 = Math.min(near2, Math.hypot(x - sx, y - sy) - Math.sin(t * 5 + sx) * 0.5);
          if (moon < 5 && Math.hypot(x - 109.5, y - 11.5) > 3.6) return C.gold;
          if (moon < 9 + Math.sin(t * 3)) return Math.floor(moon - t * 4) % 2 ? 15915109 : 14268490;
          if (near2 < 1.6) return 16774856;
          if (near2 < 5) return Math.floor(near2 - t * 4) % 2 ? 15915109 : blues[3];
          if (x > 7 && x < 16 && y > 8 + Math.abs(x - 11.5) * 3 + Math.sin(y + t * 3)) return (x + y) % 3 ? 1454367 : 3103285;
          const hill = 33 + Math.sin(x * 0.09) * 2.5;
          if (y > hill) return y < hill + 1 ? 2842536 : rnd(x >> 1, y >> 1) > 0.9 ? C.gold : 1254217;
          return blues[Math.floor(((Math.sin(a) + 1) / 2 + rnd(x >> 1, (y >> 1) + seed) * 0.24) * 3.6)];
        });
      };
    }
  },
  {
    id: "kraken",
    title: "Release the Kraken",
    tier: "rare",
    about: ["pdf", "dev"],
    seconds: 8,
    start: (seed) => (g, t) => {
      const sea = 7 * hold(t, 0.1, 7.7, 0.9), up = ease(span(t, 0.9, 2.2)) * (1 - ease(span(t, 5.8, 6.8))), pull = ease(span(t, 2.9, 4.4)) * (1 - back(span(t, 5.7, 6.4))), sway = Math.sin(t * 9) * up;
      WORD.forEach((_, i) => g.letter(i, g.ink, { dy: Math.round((i === 2 ? 26 : i === 1 || i === 3 ? 8 : 3) * pull + sway * (i % 2 ? 1 : -1) * 0.8), dx: Math.round(sway * 0.7) }));
      const c = 9321359, spot = 15902408;
      const eye = hold(t, 3.4, 5.6, 0.3);
      if (eye > 0.3) {
        g.disc(62, 13, 11 * eye, NONE);
        g.disc(62, 13, 10 * eye, c);
        g.disc(62, 13, 7 * eye, C.gold);
        const look = Math.sin(t * 3) * 3;
        g.rect(61 + look, 13 - 5 * eye, 2, 10 * eye, C.black);
        g.rect(58, 9, 2, 2, C.white);
        if (t > 4.4 && t < 4.55) g.disc(62, 13, 8, c);
      }
      if (up > 0.02) [6, 27, 47, 79, 104].forEach((x, k) => tentacle(g, x, up * (30 + rnd(k, seed) * 9), t, k, c, spot));
      for (let x = 0; x < W; x++) {
        const h = sea + Math.sin(x * 0.2 + t * 5) * 1.3 * Math.min(1, sea / 3);
        for (let y = Math.max(0, Math.round(40 - h)); y < 40; y++) g.dot(x, y, y < 41 - h ? C.sky : dither(x, y, 0.35) ? C.blue : C.deep);
      }
    }
  },
  {
    id: "black-hole",
    title: "Black hole",
    tier: "rare",
    about: ["dev", "number"],
    seconds: 7.6,
    start: (seed) => {
      const bits = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (letterAt(x, y) >= 0) bits.push([x, y, Math.hypot(x - 57.5, (y - 19.5) * 1.6), Math.atan2((y - 19.5) * 1.6, x - 57.5)]);
      return (g, t) => {
        const core = hold(t, 0.5, 4.5, 0.7), bang = t - 4.5;
        if (bang < 0) {
          for (const [x, y, r, a] of bits) {
            const p = into(span(t, 0.7 + r * 0.032, 2.1 + r * 0.034));
            if (p >= 1) continue;
            const q = r * (1 - p), b = a + p * 5.5 + (p > 0 ? p * t : 0);
            g.dot(p ? 57.5 + Math.cos(b) * q : x, p ? 19.5 + Math.sin(b) * q / 1.6 : y, p > 0.72 ? C.gold : p > 0.45 ? C.orange : g.ink);
          }
          if (core > 0) {
            const ring2 = (front) => {
              for (let k = 0; k < 150; k++) {
                const a = k / 150 * TAU + t * 3, r = (14 + rnd(k) * 12) * core, y = Math.sin(a) * r * 0.22;
                if (front === y > 0) g.dot(57.5 + Math.cos(a) * r, 19.5 + y, rnd(k, 3) > 0.6 ? C.gold : rnd(k, 3) > 0.25 ? C.orange : C.white);
              }
            };
            ring2(false);
            g.disc(57.5, 19.5, 10.5 * core, C.orange);
            g.disc(57.5, 19.5, 9.5 * core, C.gold);
            g.disc(57.5, 19.5, 8.3 * core, 328965);
            ring2(true);
          }
          return;
        }
        const flash = 1 - span(t, 4.5, 4.85);
        for (const [x, y, r, a] of bits) {
          const k = rnd(x, y), p = out(span(t, 4.5, 5.3 + k * 1.4)), over2 = Math.sin(p * Math.PI) * (12 + k * 26), q = r * p + over2, b = a + (1 - p) * 2.4;
          const home = p > 0.985;
          g.dot(home ? x : 57.5 + Math.cos(b) * q, home ? y : 19.5 + Math.sin(b) * q / 1.6, home ? t < 5.6 + k * 1.5 ? hue(k + seed * 0.1) : g.ink : hue(r / 60 + k * 0.2));
        }
        if (flash > 0) g.disc(57.5, 19.5, 60 * (1 - flash), (x, y) => dither(x, y, flash) ? C.gold : g.get(x, y));
      };
    }
  },
  {
    id: "liftoff",
    title: "Liftoff",
    tier: "rare",
    about: ["number", "video"],
    seconds: 8,
    start: (seed) => (g, t) => {
      const shake = t > 0.8 && t < 2.6 ? Math.round(Math.sin(t * 60)) : 0, up = into(span(t, 1.9, 3.3)) * 62, space = hold(t, 2.9, 5.2, 0.5), fall = span(t, 4.8, 6.9), dy = t < 4.8 ? -up : -58 + ease(fall) * 58;
      if (space > 0) {
        for (let k = 0; k < 34; k++) {
          const y = (rnd(k, seed) * 48 + t * (18 + rnd(k, 2) * 60)) % 48 - 4;
          g.rect(rnd(k, 3) * W, y, 1, 1 + rnd(k, 2) * 4 * space, k % 5 ? g.soft : LAMPS[k % 4]);
        }
        const q = span(t, 3, 5.2), x = 128 - q * 150;
        g.disc(x, 21, 10, C.orange);
        g.disc(x - 2, 19, 7, C.yellow);
        for (let i = -17; i < 18; i++) {
          const y = 21 + i * 0.28;
          if (Math.abs(i) > 9 || i * 0.28 > -1) g.rect(x + i, y, 1, 2, C.red);
        }
      }
      const burn = t < 4.8 ? clamp((t - 0.6) * 1.4) : clamp((6.75 - t) * 4) * 0.8;
      WORD.forEach((l, i) => {
        const land = t > 6 ? Math.max(0, 1 - Math.abs(t - 6.95) * 6) * 0.25 : 0;
        g.letter(i, g.ink, { dy: Math.round(dy + shake * (i % 2 ? 1 : -1) * 0.6), sy: 1 - land });
        if (burn) for (let j = 0; j < 22 * burn; j++) {
          const f = Math.floor(t * 15), wide = (i === 0 ? 8 : l.w - 2) * (1 - j / (26 * burn)), y = 40 + dy + j;
          if (t < 1.9) continue;
          const cx = i === 0 ? 12 : mid(i), w = wide * (0.7 + rnd(j, f + i) * 0.5);
          g.rect(cx - w / 2, y, w, 1, j < 5 ? C.white : j < 11 ? C.gold : j < 16 ? C.orange : C.red);
        }
      });
      if (t > 0.6 && t < 3.4 || t > 6 && t < 7.6) for (let k = 0; k < 40; k++) {
        const p = (t * 0.8 + rnd(k)) % 1, s = k % 2 ? 1 : -1, x = mid(k % 5) + s * p * 26, r = 1 + p * 4 * clamp(t - 0.6);
        if (rnd(k, 8) < (t < 4 ? clamp((t - 0.6) * 1.2) * (1 - span(t, 2.8, 3.4)) : span(t, 6, 6.5) * (1 - span(t, 6.8, 7.6)) * 0.7)) g.disc(x, 40 - p * 5 * rnd(k, 4), r, k % 3 ? g.faint : k % 2 ? C.orange : g.soft);
      }
    }
  },
  {
    id: "robot",
    title: "The robot",
    tier: "legendary",
    about: ["dev", "vector"],
    seconds: 9.8,
    start: () => robot
  },
  {
    id: "spectrum",
    title: "Full colour",
    tier: "legendary",
    about: ["image", "video"],
    seconds: 7.6,
    start: (seed) => (g, t) => {
      const lead = ease(span(t, 0.3, 2)) * 150 - 12, tail = ease(span(t, 5.8, 7.3)) * 150 - 12, loud2 = hold(t, 1.4, 6.4, 0.8);
      const paint = (x, y) => {
        const e = x + (rnd(x, y) - 0.5) * 9;
        if (e > lead || e < tail) return g.ink;
        if (e > lead - 5) return C.white;
        const v = x / W * 1.1 + y / 110 + Math.sin(x * 0.07 + t * 2) * 0.09 + Math.sin(y * 0.22 - t * 3) * 0.05 - t * 0.45 + seed * 0.1, step = Math.floor(v * 24), f = v * 24 - step;
        return hue((dither(x, y, f) ? step + 1 : step) / 24, 0.95, 0.58);
      };
      WORD.forEach((l, i) => g.letter(i, paint, { sy: 1 - 0.16 * loud2 * Math.max(0, Math.sin(t * 6 - i * 0.9)), sx: 1 + 0.02 * loud2 * Math.sin(t * 6 - i) }));
      for (let k = 0; k < 9 * loud2; k++) {
        const f = t * 1.6 + rnd(k), n = Math.floor(f), p = f - n, x = rnd(k, n) * 112 + 2, y = rnd(k, n + 50) * 36 + 2, r = Math.sin(p * Math.PI) * 3;
        g.rect(x - r, y, r * 2 + 1, 1, C.white);
        g.rect(x, y - r, 1, r * 2 + 1, C.white);
      }
    }
  },
  {
    id: "midas",
    title: "The Midas touch",
    tier: "legendary",
    about: ["number"],
    seconds: 7.6,
    start: (seed) => (g, t) => {
      const touch = t - 1.2, spread = touch > 0 ? out(span(t, 1.2, 3.2)) * 128 : -9, crumble = span(t, 5.6, 7.2);
      g.word((x, y) => {
        if (Math.hypot(x - 4, y - 6) + (rnd(x, y) - 0.5) * 8 > spread || dither(x, y, crumble * 1.5 - rnd(x >> 3, y >> 3) * 0.5)) return g.ink;
        const i = letterAt(x, y), hi = letterAt(x - 2, y) !== i || letterAt(x, y - 2) !== i, lo = letterAt(x + 2, y) !== i || letterAt(x, y + 2) !== i, glint = (x + y * 0.8 - t * 70 + 400) % 95;
        return glint < 5 ? C.white : hi && !lo ? 16773280 : lo && !hi ? 10116872 : hi ? C.gold : dither(x, y, y / 52) ? 14721040 : C.gold;
      });
      const p = t < 1.2 ? out(span(t, 0.3, 1.2)) : 1 - into(span(t, 1.7, 2.3));
      if (p > 0) g.sprite(["yyyy........", "yryy........", "yyyyssssss..", "yrrysssssss.", "yyyyssssssss", "yyyyssssd...", "yryyssssd...", "yyyysssd...."], -15 + p * 15, 3, { y: C.violet, r: C.gold, s: C.skin, d: 13206101 }, { edge: true });
      if (touch > 0 && crumble < 0.6) for (let k = 0; k < 12; k++) {
        const f = t * 1.3 + rnd(k, seed), n = Math.floor(f), q = Math.sin((f - n) * Math.PI) * 3.4, x = rnd(k, n) * 112 + 2, y = rnd(k, n + 9) * 36 + 2;
        if (Math.hypot(x, y) > spread) continue;
        g.rect(x - q, y, q * 2 + 1, 1, C.white);
        g.rect(x, y - q, 1, q * 2 + 1, C.white);
      }
      if (crumble > 0) for (let k = 0; k < 40; k++) {
        const q = crumble * 1.5 - rnd(k) * 0.5;
        if (q > 0 && q < 1) g.dot(rnd(k, 2) * W, q * q * 44, k % 2 ? C.gold : C.yellow);
      }
    }
  }
];

// ../../../../../home/claude/tools/src/app/pixels/cast.ts
var ACTS = [...EVERYDAY, ...PDF, ...IMAGE, ...CONVERT, ...REST, ...SMALL_AUDIO, ...SMALL_DOCS, ...SMALL_IMAGE, ...SMALL_VIDEO, ...SMALL_LAST, ...VIDEO, ...AUDIO, ...STUDIO, ...OFFICE, ...FAMOUS, ...POP, ...MEMES, ...SEASONS, ...WILD];
var ODDS = { common: 60, meme: 14, uncommon: 17, rare: 6, legendary: 3 };
var IN_SEASON = 0.2;
var ON_ASKING = 0.55;
var OWN = 0.75;
var FITTING = 0.6;
var one = (all2, dice) => all2[Math.floor(dice() * all2.length)];
var day = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function ofTool(tool, recent2 = [], dice = Math.random) {
  const own = ACTS.filter((a) => tool && a.tools?.includes(tool)), fresh = own.filter((a) => !recent2.includes(a.id)), other = own.filter((a) => a.id !== recent2[0]);
  return one(fresh.length ? fresh : other.length ? other : own, dice);
}
function draw({ tool, about = [], recent: recent2 = [], date = /* @__PURE__ */ new Date(), dice = Math.random, festival = IN_SEASON } = {}) {
  const acts = ACTS.filter((a) => !a.until || day(date) < a.until), seasons = seasonsAt(date), fresh = (all3) => {
    const left = all3.filter((a) => !recent2.includes(a.id));
    return left.length ? left : all3;
  };
  let at = dice() * 100, tier = Object.keys(ODDS).find((k) => (at -= ODDS[k]) < 0) ?? "common";
  if (!acts.some((a) => a.tier === tier)) tier = "common";
  const own = tool && tier === "common" ? acts.filter((a) => a.tools?.includes(tool) && a.id !== recent2[0]) : [];
  if (own.length && dice() < OWN) return one(fresh(own), dice);
  const festive = tier === "rare" || tier === "legendary" ? [] : acts.filter((a) => a.season && seasons.includes(a.season));
  if (festive.length && dice() < festival) return one(fresh(festive), dice);
  const all2 = acts.filter((a) => !a.season && a.tier === tier), fitting = all2.filter((a) => a.about?.some((k) => about.includes(k)));
  return one(fresh(fitting.length && dice() < FITTING ? fitting : all2), dice);
}

// ../../../../../home/claude/tools/src/app/pixels/play.ts
var KEY2 = "jpxo_pixels";
var RECENT = 10;
var INTRO = 0.45;
var LEAD2 = 1.2;
var loud = (host) => {
  try {
    return localStorage.getItem("jpxo_pixels_sound") === "1" && !!host.closest("[data-phase=home], [data-loud]");
  } catch {
    return false;
  }
};
var running;
function foot(host) {
  const mark = document.createElement("i");
  mark.style.cssText = "display:inline-block;width:0;height:0";
  host.append(mark);
  const box = host.getBoundingClientRect(), y = (mark.getBoundingClientRect().bottom - box.top) * (host.offsetHeight / box.height || 1);
  mark.remove();
  return y / parseFloat(getComputedStyle(host).fontSize);
}
var calm = ["(prefers-reduced-motion: reduce)", "(forced-colors: active)"].map((q) => matchMedia(q));
var recent = () => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY2) ?? "[]");
  } catch {
    return [];
  }
};
var subject = () => {
  const k = window.jpxoAbout?.() ?? "home";
  return k === "home" ? [] : k === "text" ? ["text", "dev"] : [k];
};
var toolOf = (host) => host.dataset.for || location.hash.replace(/^#\/?/, "").split(/[/?]/)[0] || void 0;
var next = (host, wish) => {
  const act2 = wish === "lit" && ofTool(host.dataset.for, recent()) || draw({ ...(!wish || wish === "intro") && { tool: toolOf(host) }, ...(wish === "any" || wish === "intro") && { festival: ON_ASKING }, about: subject(), recent: recent() });
  try {
    sessionStorage.setItem(KEY2, JSON.stringify([act2.id, ...recent()].slice(0, RECENT)));
  } catch {
  }
  return act2;
};
function play(host, id, intro = false, wish) {
  const act2 = id ? ACTS.find((a) => a.id === id) : next(host, wish);
  if (!act2) return void 0;
  running?.stop();
  const canvas = document.createElement("canvas"), brush2 = canvas.getContext("2d");
  if (!brush2) return void 0;
  canvas.width = W;
  canvas.height = H;
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "px";
  canvas.dataset.act = act2.id;
  canvas.style.cssText = `position:absolute;left:0;width:${BOX.width}em;height:${BOX.height}em;pointer-events:none`;
  const grid = new Grid(), picture2 = brush2.createImageData(W, H), paint = act2.start(Math.floor(Math.random() * 1e6)), born = performance.now();
  let raf = 0, last = -1, colour = "", head = 0, end = () => {
  };
  const done = new Promise((ok) => {
    end = ok;
  });
  const show4 = (f) => {
    const now = getComputedStyle(run2.host).color, first2 = !colour;
    if (now !== colour) {
      colour = now;
      const [r, g, b] = now.match(/[\d.]+/g).map(Number);
      grid.theme(r << 16 | g << 8 | b, r + g + b > 382);
    }
    if (first2 && wish) {
      let was = "";
      for (; head < LEAD2 * FPS; head++) {
        grid.wipe();
        paint(grid, head / FPS);
        const is = grid.px.join();
        if (was && is !== was) break;
        was = is;
      }
    }
    if (f % FPS === 0) canvas.style.imageRendering = canvas.clientWidth * devicePixelRatio / W >= 2.5 ? "pixelated" : "auto";
    grid.wipe();
    paint(grid, (f + head) / FPS);
    const p = intro ? f / FPS / INTRO : 1;
    if (p < 1) {
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!dither(x, y, p * 1.7 - x / W * 0.7)) grid.px[y * W + x] = -1;
    }
    for (let i = 0; i < W * H; i++) {
      const c = grid.px[i], o = i * 4;
      picture2.data[o] = c >> 16 & 255;
      picture2.data[o + 1] = c >> 8 & 255;
      picture2.data[o + 2] = c & 255;
      picture2.data[o + 3] = c < 0 ? 0 : 255;
    }
    brush2.putImageData(picture2, 0, 0);
  };
  const frame = (now) => {
    const f = Math.max(0, Math.floor((now - born) / 1e3 * FPS));
    if (f + head >= act2.seconds * FPS || !run2.host.isConnected) {
      run2.stop();
      return;
    }
    if (f !== last) {
      last = f;
      show4(f);
    }
    raf = requestAnimationFrame(frame);
  };
  const run2 = {
    act: act2,
    host,
    done,
    stop: () => {
      cancelAnimationFrame(raf);
      canvas.remove();
      run2.host.classList.remove("has-px");
      if (running === run2) running = void 0;
      end();
    },
    move: (to) => {
      run2.host.classList.remove("has-px");
      run2.host = to;
      to.classList.add("has-px");
      canvas.style.top = `${foot(to) - BOX.height}em`;
      to.append(canvas);
    }
  };
  running = run2;
  run2.move(host);
  frame(born);
  if (loud(host)) void Promise.resolve().then(() => (init_sound(), sound_exports)).then((m) => {
    if (running !== run2) return;
    const hush = m.perform(act2.id, head / FPS + (performance.now() - born) / 1e3);
    if (hush) void done.then(hush);
  }).catch((e) => console.warn("No sound", e));
  return run2;
}

// ../../../../../home/claude/look/preview.ts
init_sound();
var EDITORS = [...OFFICE, ...VIDEO, ...AUDIO, ...STUDIO];
var all;
var file = "./sounds.js";
source(async (name2) => {
  all ??= import(
    /* @vite-ignore */
    file
  ).then((m) => m.default);
  const s = atob((await all)[name2]);
  return Uint8Array.from(s, (c) => c.charCodeAt(0)).buffer;
});
var sound = (on2) => {
  try {
    localStorage.setItem("jpxo_pixels_sound", on2 ? "1" : "0");
  } catch {
  }
  if (on2) wake();
};
export {
  ACTS,
  EDITORS,
  FPS,
  Grid,
  H,
  IN_SEASON,
  ODDS,
  W,
  canHear,
  draw,
  play,
  sound
};
