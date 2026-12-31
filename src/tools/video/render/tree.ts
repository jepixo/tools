import type { Gpu, Tex } from './gpu';
import { type Net, type Scene, type Thing, wordOf } from './scene';
import { placed, type Stage } from './stage';

/** Finds what a ray meets without looking at every triangle. Boxes hold boxes, and in the end a few triangles.
 *  Each thing has a tree of its own that is built once. When it bends, only its boxes are made to fit again. A small tree over all things is built anew for each picture.
 *  Every box knows where a ray goes on when it meets the box and when it misses, for the six sides a ray can mostly point to, so a shader needs no stack. */
const LEAF = 4, BINS = 12;
interface Branch { tris: Uint32Array; /** Boxes in the order in which they are met: the first half follows right behind. */ first: Int32Array; many: Int32Array; right: Int32Array; axis: Uint8Array; n: number; /** Six numbers a box. */ box: Float32Array; order: Uint32Array; links: Uint32Array; made: number; moved: number; at: string; area: number; pos: Float32Array; /** Where it stands in the pictures: its first box and its first triangle, and the thing it is. */ seat?: [number, number, number]; /** How often it has moved, and when that was last written down. */ turn: number; put: number; /** Which way each corner of the net faces. */ say: Float32Array }
const half = (b: Float32Array, i: number) => { const x = b[i + 3] - b[i], y = b[i + 4] - b[i + 1], z = b[i + 5] - b[i + 2]; return x * y + y * z + z * x; };

/** Splits triangles so that a ray has to look into as few boxes as can be (the surface area rule, with bins). `mid` and `lohi` are of each triangle. */
const grow = (count: number, lohi: Float32Array): Pick<Branch, 'first' | 'many' | 'right' | 'axis' | 'n' | 'box' | 'order'> => {
  const order = new Uint32Array(count), most = Math.max(1, count * 2), first = new Int32Array(most), many = new Int32Array(most), right = new Int32Array(most).fill(-1), axis = new Uint8Array(most), box = new Float32Array(most * 6), mid = new Float32Array(count * 3); let n = 0;
  for (let i = 0; i < count; i++) { order[i] = i; for (let a = 0; a < 3; a++) mid[i * 3 + a] = (lohi[i * 6 + a] + lohi[i * 6 + 3 + a]) / 2; }
  const cnt = new Int32Array(BINS), bb = new Float32Array(BINS * 6), la = new Float32Array(BINS), t = new Float32Array(6), clear = (b: Float32Array, i: number) => { b[i] = b[i + 1] = b[i + 2] = 1e30; b[i + 3] = b[i + 4] = b[i + 5] = -1e30; }, add = (b: Float32Array, i: number, c: Float32Array, j: number) => { for (let a = 0; a < 3; a++) { if (c[j + a] < b[i + a]) b[i + a] = c[j + a]; if (c[j + 3 + a] > b[i + 3 + a]) b[i + 3 + a] = c[j + 3 + a]; } };
  const split = (from: number, to: number): number => {
    const me = n++, k = to - from; clear(box, me * 6); const lo = [1e30, 1e30, 1e30], hi = [-1e30, -1e30, -1e30]; for (let i = from; i < to; i++) { const o = order[i]; add(box, me * 6, lohi, o * 6); for (let a = 0; a < 3; a++) { const m = mid[o * 3 + a]; if (m < lo[a]) lo[a] = m; if (m > hi[a]) hi[a] = m; } }
    first[me] = from; many[me] = k; if (k <= LEAF) return me;
    let best = Infinity, bx = -1, bc = 0; for (let a = 0; a < 3; a++) { const w = hi[a] - lo[a]; if (w < 1e-9) continue; cnt.fill(0); for (let b = 0; b < BINS; b++) clear(bb, b * 6); const s = BINS / w; for (let i = from; i < to; i++) { const o = order[i], b = Math.min(BINS - 1, Math.floor((mid[o * 3 + a] - lo[a]) * s)); cnt[b]++; add(bb, b * 6, lohi, o * 6); }
      clear(t, 0); for (let b = 0, c = 0; b < BINS - 1; b++) { if (cnt[b]) add(t, 0, bb, b * 6); c += cnt[b]; la[b] = c ? half(t, 0) * c : 0; } clear(t, 0); for (let b = BINS - 1, c = 0; b > 0; b--) { if (cnt[b]) add(t, 0, bb, b * 6); c += cnt[b]; if (!c || c === k) continue; const q = la[b - 1] + half(t, 0) * c; if (q < best) { best = q; bx = a; bc = lo[a] + b / s; } } }
    let m = from; if (bx >= 0) { let j = to; while (m < j) { if (mid[order[m] * 3 + bx] < bc) m++; else { const o = order[m]; order[m] = order[--j]; order[j] = o; } } } if (m === from || m === to) { m = (from + to) >> 1; bx = Math.max(0, bx); }
    axis[me] = bx; many[me] = 0; split(from, m); right[me] = split(m, to); return me;
  };
  if (count) split(0, count); return { first, many, right, axis, n, box, order };
};
/** Where to go on, for a ray that mostly points along +x, -x, +y, -y, +z, -z. The half that lies closer is met first. END leaves the tree. */
export const END = 0xffff;
const link = (n: number, first: Int32Array, many: Int32Array, right: Int32Array, axis: Uint8Array, mids: Float32Array, end: number): Uint32Array => {
  const l = new Uint32Array(n * 12); for (let d = 0; d < 6; d++) { const a = d >> 1, back = d & 1, go: [number, number][] = [[0, end]]; while (go.length) { const [i, miss] = go.pop()!; l[i * 12 + d * 2 + 1] = miss; if (many[i]) { l[i * 12 + d * 2] = first[i]; continue; } const p = i + 1, q = right[i], swap = axis[i] === a ? back === 1 : (mids[p * 3 + a] > mids[q * 3 + a]) !== (back === 1), [x, y] = swap ? [q, p] : [p, q]; l[i * 12 + d * 2] = x; go.push([x, y], [y, miss]); } } return l;
};

/** All things of a scene, ready for rays. */
export class Forest {
  private trees = new Map<string, Branch>(); /** Boxes: two points each. Ways: three. Corners: three a triangle. */ boxes?: Tex; ways?: Tex; corners?: Tex; private sig = ''; private wide = 1024; private b = new Float32Array(0); private w: Uint32Array = new Uint32Array(0); private c = new Float32Array(0); private tops = -1; tris = 0; count = 0; /** Milliseconds the last change took. */ took = 0;
  constructor(private gpu: Gpu, private stage: Stage) {}
  /** Cards of things are smaller on phones, and are as large as the boxes that the stage knows. */ get small() { return this.stage.small; } boundsOf(n: Net) { return this.stage.boundsOf(n); }
  drop() { this.gpu.free(this.boxes, this.ways, this.corners); this.boxes = this.ways = this.corners = undefined; this.sig = ''; this.trees.clear(); this.tops = -1; }
  private build(t: Thing, at: string): Branch {
    const net = t.low ?? t.net, { tris } = net, n = tris.length / 3, m = placed(t), pos = new Float32Array(net.x.length); this.move(net.x, m, pos); const lohi = new Float32Array(n * 6); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { const p = pos[tris[i * 3] * 4 + a], q = pos[tris[i * 3 + 1] * 4 + a], r = pos[tris[i * 3 + 2] * 4 + a]; lohi[i * 6 + a] = Math.min(p, q, r); lohi[i * 6 + 3 + a] = Math.max(p, q, r); }
    const g = grow(n, lohi), mids = new Float32Array(g.n * 3); for (let i = 0; i < g.n; i++) for (let a = 0; a < 3; a++) mids[i * 3 + a] = g.box[i * 6 + a] + g.box[i * 6 + 3 + a]; let area = 0; for (let i = 0; i < g.n; i++) area += half(g.box, i * 6); return { ...g, tris, links: link(g.n, g.first, g.many, g.right, g.axis, mids, END), made: net.made, moved: net.moved, at, area, pos, turn: 1, put: 0, say: new Float32Array(net.x.length / 4) };
  }
  private move(x: Float32Array, m: Float32Array, to: Float32Array) { for (let i = 0; i < x.length; i += 4) { const a = x[i], b = x[i + 1], c = x[i + 2]; to[i] = m[0] * a + m[4] * b + m[8] * c + m[12]; to[i + 1] = m[1] * a + m[5] * b + m[9] * c + m[13]; to[i + 2] = m[2] * a + m[6] * b + m[10] * c + m[14]; } }
  /** Makes the boxes fit things that have moved. */
  private fit(b: Branch): number { const { box, pos, tris, order, first, many, right } = b; let area = 0; for (let i = b.n - 1; i >= 0; i--) { let x0 = 1e30, y0 = 1e30, z0 = 1e30, x1 = -1e30, y1 = -1e30, z1 = -1e30; if (many[i]) { for (let k = first[i], e = k + many[i]; k < e; k++) for (let j = order[k] * 3, f = j + 3; j < f; j++) { const p = tris[j] * 4, x = pos[p], y = pos[p + 1], z = pos[p + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } } else for (const c of [i + 1, right[i]]) { const q = c * 6; x0 = Math.min(x0, box[q]); y0 = Math.min(y0, box[q + 1]); z0 = Math.min(z0, box[q + 2]); x1 = Math.max(x1, box[q + 3]); y1 = Math.max(y1, box[q + 4]); z1 = Math.max(z1, box[q + 5]); } const q = i * 6; box[q] = x0; box[q + 1] = y0; box[q + 2] = z0; box[q + 3] = x1; box[q + 4] = y1; box[q + 5] = z1; area += half(box, q); } return area; }
  /** Takes over what has changed. Says whether anything has. */
  private tab?: Tex;
  /** The table of all things, as a small picture: as single settings it would be more than some phones take. */
  table(d: Float32Array, /** Points in a row, and how large the picture is if it has room for more. */ wide = 8, w = wide, h = 0): Tex { const { gpu } = this, rows = d.length / wide / 4; h = Math.max(h, rows); if (this.tab?.w !== w || this.tab.h !== h) { gpu.free(this.tab); this.tab = gpu.tex(w, h, 'rgba32', { soft: false }); } gpu.rows(this.tab, 0, rows, d, wide); return this.tab; }
  /** Counts up with every change. */ turns = 0;
  follow(s: Scene): boolean {
    const keep = s.things.map((_, k) => k).filter((k) => !s.things[k].catch), things = keep.map((k) => s.things[k]), signs = s.things.map((t) => `${t.id},${wordOf(t.low ?? t.net)},${t.at ? [...t.at].map((x) => x.toFixed(5)) : ''}${t.catch ? '~' : ''}`), sig = signs.join('/'); if (sig === this.sig && this.boxes) return false; this.sig = sig; this.turns++; const now = performance.now(), { gpu } = this;
    const all = things.map((t, k) => { const net = t.ball ? DOT : t.low ?? t.net, at = signs[keep[k]]; let b = this.trees.get(t.id); if (t.ball) { const m = placed(t), box = new Float32Array(6); for (let i = 0; i < 3; i++) { const e = Math.hypot(m[i] * t.ball[0], m[4 + i] * t.ball[1], m[8 + i] * t.ball[2]); box[i] = m[12 + i] - e; box[3 + i] = m[12 + i] + e; } if (!b || b.tris !== DOT.tris) this.trees.set(t.id, (b = this.build({ ...t, net: DOT, low: undefined }, at))); if (b.at !== at || !b.put) b.turn++; b.box = box; b.at = at; return b; } if (!b || b.made !== net.made || b.tris !== net.tris) this.trees.set(t.id, (b = this.build(t, at))); else if (b.at !== at) { this.move(net.x, placed(t), b.pos); b.moved = net.moved; b.at = at; b.turn++; const area = this.fit(b); if (area > b.area * 2.2) this.trees.set(t.id, (b = this.build(t, at))); } return b; }); for (const k of this.trees.keys()) if (!things.some((t) => t.id === k)) this.trees.delete(k);
    // The small tree over all things stands in front. Its leaves lead into the trees of the things.
    const lohi = new Float32Array(all.length * 6); all.forEach((b, i) => lohi.set(b.box.subarray(0, 6), i * 6)); const top = grow(all.length, lohi), one = this.single(top, lohi), n = one.n + all.reduce((a, b) => a + b.n, 0), tris = all.reduce((a, b) => a + b.tris.length / 3, 0); this.tris = tris; this.count = n;
    const W = this.wide, rows = (k: number, per: number) => Math.max(1, Math.ceil(k / Math.floor(W / per))), size = (per: number, k: number, was: { length: number }) => was.length !== W * rows(k, per) * 4 && (grew = true); let grew = false as boolean; if (size(2, n, this.b)) this.b = new Float32Array(W * rows(n, 2) * 4); if (size(3, n, this.w)) this.w = new Uint32Array(W * rows(n, 3) * 4); if (size(3, tris, this.c)) this.c = new Float32Array(W * rows(tris, 3) * 4);
    const { b: B, w: L, c: C } = this, px = W >> 1, p3 = Math.floor(W / 3), spot = (i: number, per: number, q: number) => (Math.floor(i / q) * W + (i % q) * per) * 4, put = (i: number, box: Float32Array, j: number, many: number, stuff: number) => { const o = spot(i, 2, px); for (let a = 0; a < 3; a++) { const lo = box[j + a], hi = box[j + 3 + a]; B[o + a] = lo - Math.abs(lo) * 6e-4 - 1e-5; B[o + 4 + a] = hi + Math.abs(hi) * 6e-4 + 1e-5; } B[o + 3] = many; B[o + 7] = stuff; };
    /* As long as the same trees stand at the same places, only those that have moved are written down again, and only their rows go to the graphics chip. */
    let at = one.n, tri = 0, same = !!this.boxes && !grew && one.n === this.tops; const seats = all.map((b, k): [number, number, number] => { const seat: [number, number, number] = [at, tri, keep[k]]; if (!b.seat || b.seat.some((x, i) => x !== seat[i])) same = false; at += b.n; tri += b.order.length; return seat; }), roots = seats.map((x) => x[0]), fresh: [number, number][][] = [[[0, one.n]], []]; this.tops = one.n;
    all.forEach((b, k) => {
      const [at, tri] = (b.seat = seats[k]); if (same && b.put === b.turn) return; b.put = b.turn; fresh[0].push([at, b.n]); fresh[1].push([tri, b.order.length]);
      for (let i = 0; i < b.n; i++) { put(at + i, b.box, i * 6, b.many[i], keep[k]); if (same) continue; const o = spot(at + i, 3, p3), leaf = b.many[i] > 0; for (let d = 0; d < 6; d++) { L[o + d * 2] = b.links[i * 12 + d * 2] + (leaf ? tri : at); const e = b.links[i * 12 + d * 2 + 1]; L[o + d * 2 + 1] = e === END ? END_ : e + at; } }
      const t = things[k], net = t.ball ? DOT : t.low ?? t.net, m = placed(t), { pos, order, tris: T, say } = b, f = net.face, scale = 1 / (Math.hypot(m[0], m[1], m[2]) || 1); for (let i = 0; i < say.length; i++) { const x = f[i * 4] * scale, y = f[i * 4 + 1] * scale, z = f[i * 4 + 2] * scale; say[i] = small(m[0] * x + m[4] * y + m[8] * z, m[1] * x + m[5] * y + m[9] * z, m[2] * x + m[6] * y + m[10] * z); }
      for (let i = 0; i < order.length; i++) { const o = spot(tri + i, 3, p3), j = order[i] * 3; for (let c = 0; c < 3; c++) { const e = T[j + c], v = e * 4, q = o + c * 4; C[q] = pos[v]; C[q + 1] = pos[v + 1]; C[q + 2] = pos[v + 2]; C[q + 3] = say[e]; } }
    });
    for (let i = 0; i < one.n; i++) { const leaf = one.many[i] > 0; const k0 = leaf ? one.order[one.first[i]] : 0; put(i, one.box, i * 6, leaf ? (things[k0].ball ? -2 : -1) : 0, leaf ? keep[k0] : 0); const o = spot(i, 3, p3); for (let d = 0; d < 6; d++) { L[o + d * 2] = leaf ? roots[one.order[one.first[i]]] : one.links[i * 12 + d * 2]; const e = one.links[i * 12 + d * 2 + 1]; L[o + d * 2 + 1] = e === END ? END_ : e; } }
    const give = (x: Tex | undefined, form: Tex['form'], d: Float32Array | Uint32Array, per: number, parts: [number, number][]): Tex => {
      const h = d.length / W / 4; if (x && x.h === h) { if (!same) { gpu.rows(x, 0, h, d); return x; } const spans: [number, number][] = []; for (const [from, k] of parts) { const a = Math.floor(from / per), b = Math.floor((from + Math.max(1, k) - 1) / per) + 1, last = spans.at(-1); if (last && a <= last[1] + 2) last[1] = Math.max(b, last[1]); else spans.push([a, b]); } for (const [a, b] of spans) gpu.rows(x, a, b - a, d.subarray(a * W * 4, b * W * 4)); return x; }
      if (x) { x.h = h; gpu.fill(x, d, { soft: false }); return x; } return gpu.tex(W, h, form, { data: d, soft: false }); };
    this.boxes = give(this.boxes, 'rgba16', B, px, fresh[0]); this.ways = give(this.ways, 'rgba32u', L, p3, [[0, one.n]]); this.corners = give(this.corners, 'rgba32', C, p3, fresh[1]); this.took = performance.now() - now; return true;
  }
  /** The tree over the things, with one thing in each leaf. */
  private single(g: ReturnType<typeof grow>, lohi: Float32Array) {
    const first: number[] = [], many: number[] = [], right: number[] = [], axis: number[] = [], box: number[] = [], { order } = g; const go = (i: number, from: number, to: number): number => { const me = first.length; first.push(from); many.push(to - from === 1 ? 1 : 0); right.push(-1); axis.push(i >= 0 ? g.axis[i] : 0); const b = [1e30, 1e30, 1e30, -1e30, -1e30, -1e30]; for (let k = from; k < to; k++) for (let a = 0; a < 3; a++) { b[a] = Math.min(b[a], lohi[order[k] * 6 + a]); b[a + 3] = Math.max(b[a + 3], lohi[order[k] * 6 + 3 + a]); } box.push(...b); if (to - from === 1) return me; const inner = i >= 0 && !g.many[i], m = inner ? g.first[g.right[i]] : (from + to) >> 1; go(inner ? i + 1 : -1, from, m); right[me] = go(inner ? g.right[i] : -1, m, to); return me; }; if (order.length) go(0, 0, order.length);
    const n = first.length, B = Float32Array.from(box), mids = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) mids[i * 3 + a] = B[i * 6 + a] + B[i * 6 + 3 + a]; const [F, M, R, A] = [Int32Array.from(first), Int32Array.from(many), Int32Array.from(right), Uint8Array.from(axis)]; return { first: F, many: M, box: B, n, order, links: link(n, F, M, R, A, mids, END) };
  }
}
/** Stands in for the triangles of a ball. */
const DOT: Net = { x: new Float32Array(12), face: new Float32Array(12), tris: Uint32Array.from([0, 1, 2]), moved: 0, made: 0 };
/** What a link says when there is nothing further. */
export const END_ = 0xffffffff;
/** Which way a corner faces, as one whole number that a float can hold. */
const small = (x: number, y: number, z: number) => { const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let a = x / l, b = z / l; if (y < 0) { const c = (1 - Math.abs(b)) * (a < 0 ? -1 : 1); b = (1 - Math.abs(a)) * (b < 0 ? -1 : 1); a = c; } return Math.round((a * 0.5 + 0.5) * 4095) * 4096 + Math.round((b * 0.5 + 0.5) * 4095); };

/** The same in a shader: `meet` gives the closest thing a ray meets, `open` says how much light gets through on the way to a lamp. A thing that light passes through says so in the table: 1 stops all, 0 none. Balls have no triangles here: they are worked out, which is quicker and rounder. */
export const RAYS = `uniform sampler2D BOXES,CORNERS;uniform usampler2D WAYS;uniform sampler2D TAB;uniform int BOXED;
/** What there is to know about a thing: its materials in the first four, what light gets through it in the fifth, and for a ball the way from places in space to places in it. */
vec4 TT(int k,int i){return texelFetch(TAB,ivec2(k,i),0);}
/** The thing a ray starts from, if it cannot meet itself. */
int NOT_=-1;
/** 1 has clear things that gather light keep it all, as that light is counted where it lands. */
int SHUT=0;
/** A clear thing that a ray has just gone through the skin of, and how far it is not looked for again. The ray starts a little before the skin, so that what touches the thing is still found. Where it lies against something, its own skin comes first. */
int LEFT_=-1;float CLOSE_=0.;
struct Hit{float t;vec3 n,g;int stuff;};
vec3 grown(float w){float a=floor(w/4096.),b=w-a*4096.;vec2 q=vec2(a,b)/4095.*2.-1.;vec3 n=vec3(q.x,1.-abs(q.x)-abs(q.y),q.y);if(n.y<0.)n.xz=(1.-abs(n.zx))*vec2(n.x<0.?-1.:1.,n.z<0.?-1.:1.);return normalize(n);}
int side6(vec3 d){vec3 a=abs(d);return a.x>a.y&&a.x>a.z?(d.x<0.?1:0):a.y>a.z?(d.y<0.?3:2):(d.z<0.?5:4);}
#ifdef COUNT
int LOOKS=0;
#endif
Hit meet(vec3 o,vec3 d,float far,float dice){Hit h;h.t=far;h.stuff=-1;vec3 v=1./(d+vec3(equal(d,vec3(0.)))*1e-9),ov=o*v;int s=side6(d);uint i=BOXED>0?0u:${END_}u,back=${END_}u;int tri=-1;float U=0.,V=0.;
  for(int k=0;k<1500;k++){if(i==${END_}u){i=back;back=${END_}u;if(i==${END_}u)break;}
#ifdef COUNT
    LOOKS++;
#endif
    int n=int(i);ivec2 b=ivec2((n&511)<<1,n>>9);vec4 lo=texelFetch(BOXES,b,0),hi=texelFetch(BOXES,b+ivec2(1,0),0);int row=n/341;uvec4 w=texelFetch(WAYS,ivec2((n-row*341)*3+(s>>1),row),0);uvec2 l=(s&1)==0?w.xy:w.zw;
    vec3 p=lo.xyz*v-ov,q=hi.xyz*v-ov,mn=min(p,q),mx=max(p,q);float a=max(max(mn.x,mn.y),max(mn.z,0.)),e=min(min(mx.x,mx.y),min(mx.z,h.t));
    if(a>e){i=l.y;continue;}if(lo.w==0.){i=l.x;continue;}if(lo.w<-1.5){int e=int(hi.w);if(e!=NOT_){vec4 I=TT(5,e),J=TT(6,e),K=TT(7,e);vec3 O=vec3(dot(I,vec4(o,1.)),dot(J,vec4(o,1.)),dot(K,vec4(o,1.))),D=vec3(dot(I.xyz,d),dot(J.xyz,d),dot(K.xyz,d));float A=dot(D,D),B=dot(O,D),C=dot(O,O)-1.,q2=B*B-A*C;if(q2>0.&&!(B>0.&&C>-.02)){q2=sqrt(q2);float z=(-B-q2)/A;if(z<=1e-5||C<0.||(e==LEFT_&&z<CLOSE_))z=(q2-B)/A;if(e==LEFT_&&z<CLOSE_)z=-1.;if(z>0.&&z<h.t){float see=TT(4,e).a;if(see>=1.||see<=0.||fract(dice+float(e)*.618034)<=see){vec3 p1=O+D*z;h.t=z;h.stuff=e;tri=-1;h.g=h.n=normalize(I.xyz*p1.x+J.xyz*p1.y+K.xyz*p1.z);}}}}i=l.y;continue;}if(lo.w<0.){if(int(hi.w)==NOT_){i=l.y;continue;}back=l.y;i=l.x;continue;}
    int many=int(lo.w),f=int(l.x),what=int(hi.w);float see=TT(4,what).a;for(int j=0;j<many;j++){int t=f+j,r=t/341;ivec2 c=ivec2((t-r*341)*3,r);vec3 A=texelFetch(CORNERS,c,0).xyz,E=texelFetch(CORNERS,c+ivec2(1,0),0).xyz-A,F=texelFetch(CORNERS,c+ivec2(2,0),0).xyz-A,P=cross(d,F);float det=dot(E,P);if(abs(det)<1e-12)continue;det=1./det;vec3 T=o-A;float u=dot(T,P)*det;if(u<0.||u>1.)continue;vec3 Q=cross(T,E);float vv=dot(d,Q)*det;if(vv<0.||u+vv>1.)continue;float z=dot(F,Q)*det;if(z<=0.||(what==LEFT_&&z<CLOSE_))continue;if(see<=0.)z-=CLOSE_*.3;if(z>=h.t)continue;
      if(see<1.&&see>0.&&fract(dice+float(t)*.618034)>see)continue;h.t=z;tri=t;U=u;V=vv;h.stuff=what;}
    i=l.y;}
  if(tri>=0){int r=tri/341;ivec2 c=ivec2((tri-r*341)*3,r);vec4 A=texelFetch(CORNERS,c,0),B=texelFetch(CORNERS,c+ivec2(1,0),0),C=texelFetch(CORNERS,c+ivec2(2,0),0);h.g=normalize(cross(B.xyz-A.xyz,C.xyz-A.xyz));h.n=normalize(grown(A.w)*(1.-U-V)+grown(B.w)*U+grown(C.w)*V);if(dot(h.g,h.n)<0.)h.g=-h.g;}return h;}
vec3 open(vec3 o,vec3 d,float far,float dice){vec3 v=1./(d+vec3(equal(d,vec3(0.)))*1e-9),ov=o*v,pass=vec3(1.);int s=side6(d);uint i=BOXED>0?0u:${END_}u,back=${END_}u;
  for(int k=0;k<1500;k++){if(i==${END_}u){i=back;back=${END_}u;if(i==${END_}u)break;}
#ifdef COUNT
    LOOKS++;
#endif
    int n=int(i);ivec2 b=ivec2((n&511)<<1,n>>9);vec4 lo=texelFetch(BOXES,b,0),hi=texelFetch(BOXES,b+ivec2(1,0),0);int row=n/341;uvec4 w=texelFetch(WAYS,ivec2((n-row*341)*3+(s>>1),row),0);uvec2 l=(s&1)==0?w.xy:w.zw;
    vec3 p=lo.xyz*v-ov,q=hi.xyz*v-ov,mn=min(p,q),mx=max(p,q);float a=max(max(mn.x,mn.y),max(mn.z,0.)),e=min(min(mx.x,mx.y),min(mx.z,far));
    if(a>e){i=l.y;continue;}if(lo.w==0.){i=l.x;continue;}if(lo.w<-1.5){int e=int(hi.w);if(e!=NOT_){vec4 I=TT(5,e),J=TT(6,e),K=TT(7,e);vec3 O=vec3(dot(I,vec4(o,1.)),dot(J,vec4(o,1.)),dot(K,vec4(o,1.))),D=vec3(dot(I.xyz,d),dot(J.xyz,d),dot(K.xyz,d));float A=dot(D,D),B=dot(O,D),C=dot(O,O)-1.,q2=B*B-A*C;if(q2>0.&&!(B>0.&&C>-.02)){q2=sqrt(q2);float z=(-B-q2)/A;if(z<=1e-5||C<0.)z=(q2-B)/A;if(z>0.&&z<far){float see=TT(4,e).a;if(see<=0.){if(SHUT>0&&see<0.)return vec3(0.);pass*=TT(4,e).rgb;}else if(see>=1.||fract(dice+float(e)*.618034)<=see)return vec3(0.);}}}i=l.y;continue;}if(lo.w<0.){if(int(hi.w)==NOT_){i=l.y;continue;}back=l.y;i=l.x;continue;}
    int many=int(lo.w),f=int(l.x),what=int(hi.w);float see=TT(4,what).a;for(int j=0;j<many;j++){int t=f+j,r=t/341;ivec2 c=ivec2((t-r*341)*3,r);vec3 A=texelFetch(CORNERS,c,0).xyz,E=texelFetch(CORNERS,c+ivec2(1,0),0).xyz-A,F=texelFetch(CORNERS,c+ivec2(2,0),0).xyz-A,P=cross(d,F);float det=dot(E,P);if(abs(det)<1e-12)continue;det=1./det;vec3 T=o-A;float u=dot(T,P)*det;if(u<0.||u>1.)continue;vec3 Q=cross(T,E);float vv=dot(d,Q)*det;if(vv<0.||u+vv>1.)continue;float z=dot(F,Q)*det;if(z<=0.||z>=far)continue;
      if(see<=0.){if(SHUT>0&&see<0.)return vec3(0.);pass*=TT(4,what).rgb;continue;}if(see<1.&&fract(dice+float(t)*.618034)>see)continue;return vec3(0.);}
    i=l.y;}
  return pass;}
`;
