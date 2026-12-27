import type { Key } from '../media/keys';
/** Follows a part of a video from frame to frame: where it goes, how it grows and how it turns. It watches many small spots inside the window and keeps the movement most of them agree on, so a bit of background or a hand in front does no harm. */
const W = 400, R = 6, MANY = 44;
export interface Seen { t: number; /** How far it has moved since the start, as shares of the picture's width and height. */ dx: number; dy: number; /** Its size against the start. */ size: number; /** Degrees. */ turn: number }
interface Pose { x: number; y: number; /** Size and turn together, as `size * cos` and `size * sin`. */ c: number; s: number }
interface Spot { x: number; y: number; /** What it has to say: spots in the middle of the window count most. */ k: number }
type Grey = Float32Array;

/** Goes to a moment of a video and tells when the picture that is shown there really begins, which can be a little earlier than asked for. */
export async function goTo(el: HTMLVideoElement, t: number, wait: (name: string) => Promise<void>): Promise<number> {
  if (Math.abs(el.currentTime - t) < 1e-3) return t; let shown: number | undefined, tell = () => {}; const seen = new Promise<void>((ok) => { tell = ok; }), id = el.requestVideoFrameCallback?.((_, m) => { shown = m.mediaTime; tell(); }), done = wait('seeked'); el.currentTime = t; await done;
  if (id !== undefined && shown === undefined) { await Promise.race([seen, new Promise((r) => setTimeout(r, 120))]); if (shown === undefined) el.cancelVideoFrameCallback(id); } return shown !== undefined && Math.abs(shown - t) < 0.25 ? shown : t;
}
export async function follow(url: string, from: number, to: number, at: { x: number; y: number; w: number; h: number; turn?: number; round?: boolean }, step: number, onStep: (share: number) => boolean): Promise<{ path: Seen[]; lost: boolean }> {
  const el = document.createElement('video'); el.muted = true; el.playsInline = true; el.preload = 'auto'; el.src = url;
  const wait = (name: string) => new Promise<void>((ok, no) => { const stop = setTimeout(() => no(new Error('The video did not answer')), 8000); el.addEventListener(name, () => { clearTimeout(stop); ok(); }, { once: true }); el.addEventListener('error', () => { clearTimeout(stop); no(new Error('The video could not be read')); }, { once: true }); });
  try {
    await wait('loadeddata'); const H = Math.max(2, Math.round((W * el.videoHeight) / el.videoWidth)), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true })!;
    let at0 = from; const grab = async (t: number): Promise<Grey> => { at0 = await goTo(el, t, wait); g.drawImage(el, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, out = new Float32Array(W * H); for (let i = 0; i < out.length; i++) out[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]; return out; };
    const first = await grab(from), path: Seen[] = [{ t: from, dx: 0, dy: 0, size: 1, turn: 0 }], dir = Math.sign(to - from), all = Math.abs(to - from); let lost = false; const f = follower(first, W, H, { x: at.x * W, y: at.y * H, w: Math.max(12, at.w * W), h: Math.max(12, at.h * H), turn: at.turn ?? 0, round: !!at.round });
    for (let k = step; k <= all + 1e-6; k += step) { const t = from + dir * k, p = f(await grab(t)); if (!p) { lost = true; break; } if (dir * (at0 - path.at(-1)!.t) > 1e-3) path.push({ t: at0, dx: p.x / W, dy: p.y / H, size: Math.hypot(p.c, p.s), turn: (Math.atan2(p.s, p.c) * 180) / Math.PI }); if (!onStep(k / all)) break; }
    for (let i = 1; i < path.length; i++) { let d = path[i].turn - path[i - 1].turn; while (d > 180) { path[i].turn -= 360; d -= 360; } while (d < -180) { path[i].turn += 360; d += 360; } } return { path, lost };
  } finally { el.removeAttribute('src'); el.load(); }
}

/** Starts on one picture and gives back a function that finds the same thing in the next ones. */
export function follower(start: Grey, w: number, h: number, box: { x: number; y: number; w: number; h: number; turn: number; round: boolean }) {
  const read = (img: Grey, x: number, y: number) => { if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) return -1; const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, o = j * w + i; return (img[o] * (1 - a) + img[o + 1] * a) * (1 - b) + (img[o + w] * (1 - a) + img[o + w + 1] * a) * b; };
  const inBox = (x: number, y: number, m = 1) => { const a = (-box.turn * Math.PI) / 180, X = (x * Math.cos(a) - y * Math.sin(a)) / (box.w / 2) / m, Y = (x * Math.sin(a) + y * Math.cos(a)) / (box.h / 2) / m; return box.round ? X * X + Y * Y <= 1 : Math.abs(X) <= 1 && Math.abs(Y) <= 1; };
  /** From places around the middle at the start to places in the picture now. */
  const put = (p: Pose, x: number, y: number): [number, number] => [box.x + p.x + p.c * x - p.s * y, box.y + p.y + p.s * x + p.c * y], reach = Math.hypot(box.w, box.h) / 2;
  /** Spots with detail in both directions, spread over the window. */
  const choose = (img: Grey, pose: Pose): Spot[] => {
    const cell = Math.max(5, Math.sqrt((box.w * box.h) / MANY)), best = new Map<string, Spot & { q: number }>(), hop = Math.max(1.5, reach / 60);
    for (let y = -reach; y <= reach; y += hop) for (let x = -reach; x <= reach; x += hop) { if (!inBox(x, y, 1.02)) continue; const [X, Y] = put(pose, x, y); if (X < R + 2 || Y < R + 2 || X > w - R - 3 || Y > h - R - 3) continue; let xx = 0, yy = 0, xy = 0; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const o = Math.round(Y + j) * w + Math.round(X + i), dx = img[o + 1] - img[o - 1], dy = img[o + w] - img[o - w]; xx += dx * dx; yy += dy * dy; xy += dx * dy; } const q = (xx + yy) / 2 - Math.sqrt(((xx - yy) / 2) ** 2 + xy * xy), k = `${Math.floor(x / cell)},${Math.floor(y / cell)}`; if (q > 160 && q > (best.get(k)?.q ?? 0)) best.set(k, { x, y, q, k: Math.exp(-3.5 * ((x / (box.w / 2)) ** 2 + (y / (box.h / 2)) ** 2)) }); }
    return [...best.values()].sort((a, b) => b.q - a.q).slice(0, MANY);
  };
  let ref = start, home: Pose = { x: 0, y: 0, c: 1, s: 0 }, spots = choose(ref, home), pose = home, speed = { x: 0, y: 0, c: 0, s: 0 }; const side = 2 * R + 1, n = side * side;
  /** What a spot should look like now, given how far it has grown and turned since the picture it was taken from. */
  const patch = (p: Spot, now: Pose, gap = 1) => { const [X, Y] = put(home, p.x, p.y), m = now.c ** 2 + now.s ** 2, c = (home.c * now.c + home.s * now.s) / m, s = (home.s * now.c - home.c * now.s) / m, out = new Float32Array(n); let sum = 0, k = 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const v = read(ref, X + (c * i - s * j) * gap, Y + (s * i + c * j) * gap); out[k++] = v; sum += v; } sum /= n; let e = 0; for (k = 0; k < n; k++) { out[k] -= sum; e += out[k] ** 2; } e = Math.sqrt(e) || 1; for (k = 0; k < n; k++) out[k] /= e; return out; };
  const like = (img: Grey, t: Float32Array, X: number, Y: number, gap = 1) => { let a = 0, bb = 0, ab = 0, k = 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const x = X + i * gap, y = Y + j * gap; if (x < 0 || y < 0 || x >= w || y >= h) return -1; const v = img[y * w + x]; a += v; bb += v * v; ab += v * t[k++]; } const e = bb - (a * a) / n; return e > 1 ? ab / Math.sqrt(e) : 0; };
  interface Hit { p: Spot; x: number; y: number; q: number }
  const search = (img: Grey, guess: Pose, r: number): Hit[] => spots.map((p) => { const t = patch(p, guess), [gx, gy] = put(guess, p.x, p.y), X = Math.round(gx), Y = Math.round(gy); let q = -2, bx = X, by = Y; for (let y = Y - r; y <= Y + r; y++) for (let x = X - r; x <= X + r; x++) { const v = like(img, t, x, y); if (v > q) { q = v; bx = x; by = y; } } const peak = (a: number, d: number) => { const z = a - 2 * q + d; return z < -1e-6 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - d)) / z)) : 0; }; return { p, q, x: bx + peak(like(img, t, bx - 1, by), like(img, t, bx + 1, by)), y: by + peak(like(img, t, bx, by - 1), like(img, t, bx, by + 1)) }; });
  /** The size, turn and place that fit a set of spots best. */
  const solve = (l: Hit[]): Pose | null => { let sw = 0, ax = 0, ay = 0, bx = 0, by = 0; for (const h0 of l) { const k = h0.q; sw += k; ax += k * h0.p.x; ay += k * h0.p.y; bx += k * h0.x; by += k * h0.y; } if (sw < 1e-6) return null; ax /= sw; ay /= sw; bx /= sw; by /= sw; let d = 0, c = 0, s = 0; for (const h0 of l) { const x = h0.p.x - ax, y = h0.p.y - ay, X = h0.x - bx, Y = h0.y - by; d += h0.q * (x * x + y * y); c += h0.q * (x * X + y * Y); s += h0.q * (x * Y - y * X); } if (d < 1e-3) return null; c /= d; s /= d; return { c, s, x: bx - box.x - (c * ax - s * ay), y: by - box.y - (s * ax + c * ay) }; };
  const off = (p: Pose, z: Hit) => { const [x, y] = put(p, z.p.x, z.p.y); return Math.hypot(x - z.x, y - z.y); };
  /** Tries pairs of spots, keeps the movement that most others agree with, and then fits all of those. */
  const agree = (hits: Hit[], near: Pose): { pose: Pose; n: number; q: number } | null => {
    const l = hits.filter((z) => z.q > 0.55); if (l.length < 3) return null; let best: Hit[] = [], top = -1; const lim = 1.6;
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const far = Math.hypot(l[i].p.x - l[j].p.x, l[i].p.y - l[j].p.y); if (far < reach * 0.25 || (l.length > 24 && (i * 7 + j * 3) % 4)) continue; const p = solve([l[i], l[j]]); if (!p) continue; const size = Math.hypot(p.c, p.s) / Math.hypot(near.c, near.s); if (size < 0.85 || size > 1.18) continue; const inn = l.filter((z) => off(p, z) < lim), v = inn.reduce((a, z) => a + z.q * z.p.k, 0); if (v > top) { top = v; best = inn; } }
    if (best.length < 3) return null; let p = solve(best); for (let k = 0; k < 2 && p; k++) { const inn = l.filter((z) => off(p!, z) < lim * 0.8); if (inn.length < 3) break; best = inn; p = solve(inn); } return p && { pose: p, n: best.length, q: best.reduce((a, z) => a + z.q, 0) / best.length };
  };
  /** One look at the whole window, for fast movement and for things without detail. */
  const rough = (img: Grey, guess: Pose): { pose: Pose; q: number } => { const gap = Math.max(1, Math.round((Math.min(box.w, box.h) * Math.hypot(guess.c, guess.s)) / side)), t = patch({ x: 0, y: 0, k: 1 }, guess, gap), X = Math.round(box.x + guess.x), Y = Math.round(box.y + guess.y); let q = -2, bx = X, by = Y; const look = (cx: number, cy: number, r: number, hop: number) => { for (let y = cy - r; y <= cy + r; y += hop) for (let x = cx - r; x <= cx + r; x += hop) { const v = like(img, t, x, y, gap) - Math.hypot(x - X, y - Y) * 6e-4; if (v > q) { q = v; bx = x; by = y; } } }; look(X, Y, 42, 3); const [mx, my] = [bx, by]; look(mx, my, 3, 1); return { pose: { ...guess, x: bx - box.x, y: by - box.y }, q }; };
  return (img: Grey): Pose | null => {
    const guess: Pose = { x: pose.x + speed.x, y: pose.y + speed.y, c: pose.c + speed.c, s: pose.s + speed.s }; let found = agree(search(img, guess, 7), guess); const need = Math.max(3, spots.length * 0.22);
    if (!found || found.n < need || found.q < 0.75) { const r = rough(img, guess), second = r.q > 0.45 ? agree(search(img, r.pose, 6), r.pose) : null; if (second && second.n >= need && (!found || second.n * second.q > found.n * found.q)) found = second; else if (!found || found.n < need) { if (r.q < 0.6 || spots.length >= 8) return null; found = { pose: r.pose, n: 0, q: r.q }; } }
    if (found.n) { const fine = agree(search(img, found.pose, 2), found.pose); if (fine && fine.n >= found.n * 0.7) found = fine; }
    const now = found.pose; speed = { x: (now.x - pose.x) * 0.8, y: (now.y - pose.y) * 0.8, c: (now.c - pose.c) * 0.5, s: (now.s - pose.s) * 0.5 }; pose = now;
    if (found.q < 0.8 || (found.n && found.n < spots.length * 0.45)) { const more = choose(img, now); if (more.length >= Math.min(6, spots.length)) { ref = img; home = now; spots = more; } } return now; // it looks different by now, so go on from here
  };
}
/** Leaves out points that lie on the straight line between their neighbours. */
export function thin(path: Seen[], off = 0.0012): Seen[] {
  if (path.length < 3) return path; const a = path[0], b = path.at(-1)!; let far = 0, at = 0;
  path.forEach((p, i) => { const k = (p.t - a.t) / (b.t - a.t || 1), of = (x: 'dx' | 'dy' | 'size' | 'turn') => p[x] - a[x] - (b[x] - a[x]) * k, d = Math.hypot(of('dx'), of('dy'), of('size') * 0.12, of('turn') / 500); if (d > far) { far = d; at = i; } });
  return far <= off ? [a, b] : [...thin(path.slice(0, at + 1), off).slice(0, -1), ...thin(path.slice(at), off)];
}
/** Keyframes that take a window along a path. `v` gives where the window was at the start of it. */
export function windowKeys(path: Seen[], v: (id: string) => number, what: { place: boolean; size: boolean; turn: boolean }): [string, Key[]][] {
  const line = (id: string, of: (p: Seen) => number): [string, Key[]] => [id, path.map((p): Key => ({ t: p.t, v: of(p), how: 'line' }))], fit = (n: number) => Math.min(2, Math.max(0.01, n));
  return [...(what.place ? [line('w.x', (p) => v('w.x') + p.dx), line('w.y', (p) => v('w.y') + p.dy)] : []), ...(what.size ? [line('w.w', (p) => fit(v('w.w') * p.size)), line('w.h', (p) => fit(v('w.h') * p.size))] : []), ...(what.turn ? [line('w.turn', (p) => v('w.turn') + p.turn)] : [])];
}
