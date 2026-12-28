/* The part of the cloth that does the work: everything that happens in the small steps. `solver.ts` puts the numbers into memory and calls `run` once a step.
 * It is C, because four numbers can be worked out at once that way. `build.sh` turns it into `core.ts`.
 * It uses only + - * / and square roots, so every device makes the same film out of the same cloth. */
#include <wasm_simd128.h>
typedef v128_t V; typedef float F; typedef int I;
#define ADD wasm_f32x4_add
#define SUB wasm_f32x4_sub
#define MUL wasm_f32x4_mul
#define DIV wasm_f32x4_div
#define SQRT wasm_f32x4_sqrt
#define ALL wasm_f32x4_splat
#define GET(v, i) wasm_f32x4_extract_lane(v, i)
#define LOAD wasm_v128_load
#define SAVE wasm_v128_store
static inline F root(F x) { return __builtin_sqrtf(x); }
static inline F dot(V a, V b) { V t = MUL(a, b); t = ADD(t, wasm_i32x4_shuffle(t, t, 1, 0, 3, 2)); return GET(t, 0) + GET(t, 2); }
static inline V cross(V a, V b) { V t = SUB(MUL(a, wasm_i32x4_shuffle(b, b, 1, 2, 0, 3)), MUL(b, wasm_i32x4_shuffle(a, a, 1, 2, 0, 3))); return wasm_i32x4_shuffle(t, t, 1, 2, 0, 3); }
static inline F most(F a, F b) { return a > b ? a : b; }
static inline F least(F a, F b) { return a < b ? a : b; }

/* The same order as FIELDS in solver.ts. Places, speeds and pushes have four numbers a point, the last one is 0. */
struct Net {
  I n, count, threads, straight, bends, longs, sewn, touches, room, solids, fine, self, floor, looks, bags;
  F h, gravity, drag, slow, cap, spacing, thick, margin, floorRough, rough, fold, coat;
  V *x, *p, *v, *wind, *air, *from, *goal, *seen; F *w; F *uv; I *of, *mate, *quads;
  I *ta, *tb; F *tl, *ti, *tm, *pulled;
  I *ba, *bm, *bb; F *bi, *bt;
  I *la, *lb; F *ll;
  I *sa, *sb; F *sg, *ss, *sp;
  I *c4; F *cs; I *o4; F *os;
  I *cell, *list, *key; F *flat; I cells;
  F *shapes; I stale; I back;
  I *ofPoint, *ofQuad, *where; V *low, *high, *way; F *wide; I *busy; I patches, whole; V *from2, *to2; F *ws; I *close; F *lain; V *wall, *out, *go; I walls; V *skinAt, *skinOut, *skinGo; I *skinCell; I *bagOf; F *bagAim, *bagHas; F *hold; I beans; F *lag; I fresh;  I *sc; F *st; I *kin; I kins; I *limb; I limbs; I *sd; F *sr; I *sheet, *rel; I rels;
};
#define KIN 8
struct Net net;
struct Net *at(void) { return &net; }

/* Weight, and the push of the air on every square: straight on it pushes hard, along it only rubs. */
static void push(struct Net *s, F h, I airs) {
  V *x = s->x, *v = s->v, *wind = s->wind, slow = ALL(s->slow), g = wasm_f32x4_make(0, -s->gravity * h, 0, 0), hh = ALL(h), cap = ALL(s->cap); F *w = s->w;
  for (I i = 0; i < s->n; i++) if (w[i] > 0) v[i] = ADD(MUL(ADD(v[i], MUL(s->air[i], hh)), slow), g);
  F late = h * (F)airs / (.008f + h * (F)airs);
  if (s->drag > 0 && airs) for (I k = 0, *q = s->quads; k < s->count; k++, q += 4) {
    I a = q[0], b = q[1], c = q[2], d = q[3]; V n = cross(SUB(x[c], x[a]), SUB(x[d], x[b])); F two = root(dot(n, n)); if (two < 1e-12f) continue; n = MUL(n, ALL(1 / two));
    V r = MUL(SUB(ADD(ADD(wind[a], wind[b]), ADD(wind[c], wind[d])), ADD(ADD(v[a], v[b]), ADD(v[c], v[d]))), ALL(.25f)); F fast = root(dot(r, r)), full = dot(MUL(ADD(ADD(wind[a], wind[b]), ADD(wind[c], wind[d])), ALL(.25f)), n);
    /* Air needs a moment to flow around a new shape. Without that each small ripple would be lifted at once, and the wind would shake light cloth faster than the pictures go. What slows the cloth down works at once. */
    F was = s->fresh ? full : s->lag[k] + (full - s->lag[k]) * late, into = dot(r, n) - full + was; s->lag[k] = was;
    /* A quarter for each corner. It never turns the way round that the square goes, however light it is. */
    F share = s->drag * two * .125f * h * (F)airs, wm = (w[a] + w[b] + w[c] + w[d]) * .25f, lim = wm > 0 ? .5f / wm : 0; V j = ADD(MUL(n, ALL(into * least(share * fast * 2, lim))), MUL(r, ALL(least(share * fast * .06f, lim))));
    v[a] = ADD(v[a], MUL(j, ALL(w[a]))); v[b] = ADD(v[b], MUL(j, ALL(w[b]))); v[c] = ADD(v[c], MUL(j, ALL(w[c]))); v[d] = ADD(v[d], MUL(j, ALL(w[d])));
  }
  if (airs) s->fresh = 0;
  F c2 = s->cap * s->cap; for (I i = 0; i < s->n; i++) { F l = dot(v[i], v[i]); if (l > c2) v[i] = MUL(v[i], DIV(cap, ALL(root(l)))); }
}
/* Four threads at once. None of the four shares a point with another. */
static inline void four(struct Net *s, I i, I feel) {
  V *x = s->x, tiny = ALL(1e-12f), none = ALL(0), part = ALL(.3f); F *w = s->ws; I *ta = s->ta, *tb = s->tb, a0 = ta[i], a1 = ta[i + 1], a2 = ta[i + 2], a3 = ta[i + 3], b0 = tb[i], b1 = tb[i + 1], b2 = tb[i + 2], b3 = tb[i + 3];
  V d0 = SUB(x[a0], x[b0]), d1 = SUB(x[a1], x[b1]), d2 = SUB(x[a2], x[b2]), d3 = SUB(x[a3], x[b3]), t0 = wasm_i32x4_shuffle(d0, d1, 0, 4, 1, 5), t1 = wasm_i32x4_shuffle(d2, d3, 0, 4, 1, 5), t2 = wasm_i32x4_shuffle(d0, d1, 2, 6, 3, 7), t3 = wasm_i32x4_shuffle(d2, d3, 2, 6, 3, 7);
  V X = wasm_i64x2_shuffle(t0, t1, 0, 2), Y = wasm_i64x2_shuffle(t0, t1, 1, 3), Z = wasm_i64x2_shuffle(t2, t3, 0, 2), l = ADD(SQRT(ADD(ADD(MUL(X, X), MUL(Y, Y)), MUL(Z, Z))), tiny), l0 = LOAD(s->tl + i), lim = LOAD(s->tm + i), over = SUB(l, lim);
  if (feel) { V f = LOAD(s->pulled + i); SAVE(s->pulled + i, ADD(f, MUL(SUB(DIV(SUB(l, l0), l0), f), part))); }
  V wa = wasm_f32x4_make(w[a0], w[a1], w[a2], w[a3]), wb = wasm_f32x4_make(w[b0], w[b1], w[b2], w[b3]), k = MUL(SUB(l, l0), LOAD(s->ti + i)), hard = DIV(over, ADD(ADD(wa, wb), tiny)); k = wasm_v128_bitselect(wasm_f32x4_pmax(k, hard), k, wasm_f32x4_gt(over, none));
  V e = DIV(k, l), ea = MUL(e, wa), eb = MUL(e, wb);
  x[a0] = SUB(x[a0], MUL(d0, wasm_i32x4_shuffle(ea, ea, 0, 0, 0, 0))); x[a1] = SUB(x[a1], MUL(d1, wasm_i32x4_shuffle(ea, ea, 1, 1, 1, 1))); x[a2] = SUB(x[a2], MUL(d2, wasm_i32x4_shuffle(ea, ea, 2, 2, 2, 2))); x[a3] = SUB(x[a3], MUL(d3, wasm_i32x4_shuffle(ea, ea, 3, 3, 3, 3)));
  x[b0] = ADD(x[b0], MUL(d0, wasm_i32x4_shuffle(eb, eb, 0, 0, 0, 0))); x[b1] = ADD(x[b1], MUL(d1, wasm_i32x4_shuffle(eb, eb, 1, 1, 1, 1))); x[b2] = ADD(x[b2], MUL(d2, wasm_i32x4_shuffle(eb, eb, 2, 2, 2, 2))); x[b3] = ADD(x[b3], MUL(d3, wasm_i32x4_shuffle(eb, eb, 3, 3, 3, 3)));
}
static void threads(struct Net *s, I feel) { I half = s->straight; for (I q = 0; q < s->threads; q += 4) four(s, s->back && q < half ? half - 4 - q : q, feel); }
/* Long threads only stop it from getting too long. */
static void longs(struct Net *s) {
  V *x = s->x; F *w = s->w; for (I i = 0; i < s->longs; i++) { I a = s->la[i], b = s->lb[i]; F sum = w[a] + w[b], l0 = s->ll[i]; V d = SUB(x[a], x[b]); F l2 = dot(d, d); if (sum == 0 || l2 <= l0 * l0) continue; F l = root(l2), e = (l - l0) / (l * sum); x[a] = SUB(x[a], MUL(d, ALL(e * w[a]))); x[b] = ADD(x[b], MUL(d, ALL(e * w[b]))); }
}
/* Three points in a row want to lie on a line. How far the middle one is off is how much it is bent there. */
static void bends(struct Net *s) {
  V *x = s->x, *p = s->p, two = ALL(2); F *w = s->w;
  for (I i = 0; i < s->bends; i++) {
    F d = s->bi[i]; if (d == 0) continue; I a = s->ba[i], m = s->bm[i], b = s->bb[i];
    V k = SUB(MUL(ADD(SUB(x[a], MUL(x[m], two)), x[b]), ALL(d)), MUL(ADD(SUB(p[a], MUL(p[m], two)), p[b]), ALL(s->bt[i])));
    x[a] = SUB(x[a], MUL(k, ALL(w[a]))); x[m] = ADD(x[m], MUL(k, ALL(w[m] * 2))); x[b] = SUB(x[b], MUL(k, ALL(w[b])));
    /* It never folds sharper than a thick thing can. */
    V d2 = SUB(x[a], x[b]); F l2 = dot(d2, d2), lim = s->fold; if (l2 < lim * lim && w[a] + w[b] > 0) { F l = root(l2) + 1e-9f, e = (lim - l) / (l * (w[a] + w[b])); x[a] = ADD(x[a], MUL(d2, ALL(e * w[a]))); x[b] = SUB(x[b], MUL(d2, ALL(e * w[b]))); }
  }
}
/* Seams pull two points together: a gap that gets smaller, and how fast. */
/* Once before the threads and once after them, because what is sewn must not come apart however hard they pull. */
static void sews(struct Net *s, F h, I first) {
  V *x = s->x; F *w = s->w, soft = 1 / (h * h * s->spacing);
  for (I i = 0; i < s->sewn; i++) {
    I a = s->sa[i], b = s->sb[i]; F t = s->st[i];
    /* It holds on between two points of the other edge: `t` of the way from b to c. */
    if (t > 0) {
      if (s->sr[i] > 0) { /* Inside of a square: three points hold it. */ I c = s->sc[i], e3 = s->sd[i]; F r = s->sr[i], u = 1 - t - r, wb = w[b] * u, wc = w[c] * t, wd = w[e3] * r; V d = SUB(SUB(x[a], ADD(MUL(x[b], ALL(u)), MUL(x[c], ALL(t)))), MUL(x[e3], ALL(r))); F l = root(dot(d, d)); if (s->ss[i] < 0) { s->sg[i] = l; continue; } F g = s->sg[i] = first ? most(0, s->sg[i] - s->ss[i] * h) : s->sg[i], sum = w[a] + wb * u + wc * t + wd * r; if (l <= g || l < 1e-9f || sum == 0) continue; F k = (l - g) / sum, e = k / l; x[a] = SUB(x[a], MUL(d, ALL(e * w[a]))); x[b] = ADD(x[b], MUL(d, ALL(e * wb))); x[c] = ADD(x[c], MUL(d, ALL(e * wc))); x[e3] = ADD(x[e3], MUL(d, ALL(e * wd))); if (g == 0 && !first) s->sp[i] += (k * soft - s->sp[i]) * .05f; continue; }
      I c = s->sc[i]; F u = 1 - t, wb = w[b] * u, wc = w[c] * t; V d = SUB(x[a], ADD(MUL(x[b], ALL(u)), MUL(x[c], ALL(t)))); F l = root(dot(d, d)); if (s->ss[i] < 0) { s->sg[i] = l; continue; } F g = s->sg[i] = first ? most(0, s->sg[i] - s->ss[i] * h) : s->sg[i], sum = w[a] + wb * u + wc * t; if (l <= g || l < 1e-9f || sum == 0) continue;
      F k = (l - g) / sum, e = k / l; x[a] = SUB(x[a], MUL(d, ALL(e * w[a]))); x[b] = ADD(x[b], MUL(d, ALL(e * wb))); x[c] = ADD(x[c], MUL(d, ALL(e * wc))); if (g == 0 && !first) s->sp[i] += (k * soft - s->sp[i]) * .05f; continue;
    }
    V d = SUB(x[a], x[b]); F l = root(dot(d, d)); if (s->ss[i] < 0) { s->sg[i] = l; continue; } F g = s->sg[i] = first ? most(0, s->sg[i] - s->ss[i] * h) : s->sg[i], sum = w[a] + w[b]; if (l <= g || l < 1e-9f || sum == 0) continue; F k = (l - g) / sum, e = k / l; x[a] = SUB(x[a], MUL(d, ALL(e * w[a]))); x[b] = ADD(x[b], MUL(d, ALL(e * w[b]))); if (g == 0 && !first) s->sp[i] += (k * soft - s->sp[i]) * .05f;
  }
}

/* Air in something sewn shut. It takes up a certain room, and pushes the cloth out all around until it has it. Of what is not quite shut, some of the push gets lost.
 * `bagOf` says for each sheet which bag it is a part of, from 1 on, and below 0 when its front looks into the bag. `bagAim` is the room it wants, and how easily it gives (two numbers a bag). */
static void airs(struct Net *s, F h) {
  V *x = s->x, quarter = ALL(.25f), *way = s->goal; F *w = s->w; I *q = s->quads, *of = s->of;
  for (I b = 0; b < s->bags; b++) {
    F aim = s->bagAim[b * 2], ease = s->bagAim[b * 2 + 1] / (h * h); V mid = ALL(0); I many = 0; for (I k = 0; k < s->count; k++) { I g = s->bagOf[of[q[k * 4]]]; if (g != b + 1 && g != -b - 1) continue; mid = ADD(mid, x[q[k * 4]]); many++; } if (!many) continue; mid = MUL(mid, ALL(1 / (F)many));
    F room = 0, sum = 0; for (I k = 0; k < s->count; k++) {
      I *c = q + k * 4, g = s->bagOf[of[c[0]]]; if (g != b + 1 && g != -b - 1) continue; V n = MUL(cross(SUB(x[c[2]], x[c[0]]), SUB(x[c[3]], x[c[1]])), ALL(g > 0 ? .5f : -.5f)), m = MUL(ADD(ADD(x[c[0]], x[c[1]]), ADD(x[c[2]], x[c[3]])), quarter);
      way[k] = n = MUL(n, quarter); room += dot(SUB(m, mid), n) * (4 / 3.f); sum += dot(n, n) * (w[c[0]] + w[c[1]] + w[c[2]] + w[c[3]]) * 4;
    }
    s->bagHas[b] = room; F lack = aim - room; if (sum < 1e-20f) continue; F l = lack / (sum + ease), top = s->spacing * .12f;
    for (I k = 0; k < s->count; k++) { I *c = q + k * 4, g = s->bagOf[of[c[0]]]; if (g != b + 1 && g != -b - 1) continue; V n = way[k]; F far = root(dot(n, n)) * (l < 0 ? -l : l) * w[c[0]], e = far > top ? l * top / far : l; for (I j = 0; j < 4; j++) x[c[j]] = ADD(x[c[j]], MUL(n, ALL(e * w[c[j]]))); }
  }
}
/* Beans hold on to each other: what lies against them only moves when it is pushed harder than `hold` says, measured from how the whole bag goes. So a bag settles in a heap and keeps its dents. */
static void beans(struct Net *s, F h) {
  V *x = s->x, *p = s->p; F *hold = s->hold, hh = h * h; I *of = s->of; for (I b = 1; b <= s->bags; b++) {
    /* What lies on something carries the rest, and is below 0 in `hold`. */
    V mean = ALL(0), low = ALL(0); I many = 0, lies = 0; for (I i = 0; i < s->n; i++) { I g = s->bagOf[of[i]]; if ((g != b && g != -b) || hold[i] == 0) continue; V d = SUB(x[i], p[i]); mean = ADD(mean, d); many++; if (hold[i] < 0) { low = ADD(low, d); lies++; } } if (!many) continue; if (lies * 40 <= many) mean = MUL(mean, ALL(1 / (F)many)); else { /* It is heavy, so it does not slide far. */ mean = MUL(low, ALL(.98f / (F)lies)); F go = root(dot(mean, mean)), stop = 15 * hh; mean = go > stop ? MUL(mean, ALL(1 - stop / go)) : ALL(0); }
    for (I i = 0; i < s->n; i++) { I g = s->bagOf[of[i]]; if ((g != b && g != -b) || hold[i] == 0 || s->w[i] == 0) continue; V d = SUB(SUB(x[i], p[i]), mean); F l = root(dot(d, d)), most = (hold[i] < 0 ? -hold[i] : hold[i]) * hh; x[i] = l <= most ? ADD(p[i], mean) : SUB(x[i], MUL(d, ALL(most / l))); }
  }
}
/* Where it touches itself */
static I pair(struct Net *s, V *x, I c, I i, I a, I b, I d, F close, I old, I end) {
  V A = x[a], e = SUB(x[b], A), f = SUB(x[d], A), n = cross(e, f); F l2 = dot(n, n); if (l2 < 1e-18f) return c; V r = SUB(x[i], A); F g = dot(r, n) / root(l2); if (g > close || g < -close) return c;
  F v = dot(cross(r, f), n) / l2, w = dot(cross(e, r), n) / l2, u = 1 - v - w; if (v < -.35f || w < -.35f || u < -.35f || c >= s->room) return c;
  /* A point stays on the side of a triangle that it came from, even if it slipped through since. A side counts once the point was over the triangle and not next to it. */
  I in = v > -.02f && w > -.02f && u > -.02f; F side = g < 0 ? -1 : 1; /* 1 or -1: its side is known. 2: they touch, on the side they met. */ I set = s->rels ? s->rel[s->sheet[i] * 64 + s->sheet[a]] : 0; if (s->self > 1 && !set) return c; /* Right on the fold there is no above and below. */ if (s->rels && (s->sheet[a] != s->sheet[b] || s->sheet[a] != s->sheet[d])) return c; for (I k = old; k < end; k++) if (s->o4[k * 4 + 1] == a && s->o4[k * 4 + 2] == b && s->o4[k * 4 + 3] == d) { F was = s->os[k]; if (was == 1 || was == -1) { if (in) side = was; } break; }
  /* Of two sheets that lie on each other it is known which one is above. */ if (set == 1 || set == -1) side = set;
  I *q = s->c4 + c * 4; q[0] = i; q[1] = a; q[2] = b; q[3] = d; s->cs[c] = in ? side : side * .5f; return c + 1;
}
/* Finds the patches of the net, eight squares wide, that could touch another one or themselves. A patch that does not turn by more than a half circle, with those next to it, cannot (Volino and Magnenat-Thalmann 1994). */
static void crowded(struct Net *s, V *x, F near) {
  I n = s->patches, *q = s->quads; V pad = ALL(near * .5f), *low = s->low, *high = s->high, *way = s->way, *up = s->goal; F *wide = s->wide; I *busy = s->busy; for (I i = 0; i < n; i++) { low[i] = ALL(1e9f); high[i] = ALL(-1e9f); way[i] = ALL(0); wide[i] = 1; busy[i] = 0; s->from2[i] = ALL(1e9f); s->to2[i] = ALL(-1e9f); }
  for (I i = 0; i < s->n; i++) { I p = s->ofPoint[i]; low[p] = wasm_f32x4_pmin(low[p], x[i]); high[p] = wasm_f32x4_pmax(high[p], x[i]); }
  for (I i = 0; i < s->count; i++) { I *c = q + i * 4, p = s->ofQuad[i]; V u = cross(SUB(x[c[2]], x[c[0]]), SUB(x[c[3]], x[c[1]])); u = DIV(u, ALL(root(dot(u, u)) + 1e-20f)); up[i] = u; way[p] = ADD(way[p], u); for (I k = 1; k < 4; k++) { low[p] = wasm_f32x4_pmin(low[p], x[c[k]]); high[p] = wasm_f32x4_pmax(high[p], x[c[k]]); } }
  for (I i = 0; i < n; i++) { way[i] = DIV(way[i], ALL(root(dot(way[i], way[i])) + 1e-20f)); low[i] = SUB(low[i], pad); high[i] = ADD(high[i], pad); } for (I i = 0; i < s->count; i++) { I p = s->ofQuad[i]; F c = dot(up[i], way[p]); if (c < wide[p]) wide[p] = c; }
  for (I i = 0; i < n; i++) { I *a = s->where + i * 4; if (wide[i] < .25f) { busy[i] = 1; s->from2[i] = wasm_f32x4_pmin(s->from2[i], low[i]); s->to2[i] = wasm_f32x4_pmax(s->to2[i], high[i]); } for (I j = i + 1; j < n; j++) {
    V apart = wasm_v128_or(wasm_f32x4_gt(low[i], high[j]), wasm_f32x4_gt(low[j], high[i])); if (wasm_v128_any_true(apart)) continue; I *b = s->where + j * 4, dx = a[0] - b[0], dy = a[1] - b[1];
    if (s->whole && a[2] == b[2] && dx <= 1 && dx >= -1 && dy <= 1 && dy >= -1) { F c = least(wide[i], wide[j]), half = (1 + dot(way[i], way[j])) * .5f; if (c > .2f && 1 - c * c < half - .08f) continue; } busy[i] = busy[j] = 1;
    /* Where the others are, for each patch. */ s->from2[i] = wasm_f32x4_pmin(s->from2[i], low[j]); s->to2[i] = wasm_f32x4_pmax(s->to2[i], high[j]); s->from2[j] = wasm_f32x4_pmin(s->from2[j], low[i]); s->to2[j] = wasm_f32x4_pmax(s->to2[j], high[i]);
  } }
}
/* Looks for points that are close to a triangle they do not belong to, and remembers the side they are on. */
static void look(struct Net *s, V *x, F h) {
  I n = s->count, *q = s->quads, *of = s->of, *mate = s->mate, *cell = s->cell, *list = s->list, *key = s->key; F *flat = s->flat, *uv = s->uv; s->looks++;
  F fast = 0; V mean = ALL(0); for (I i = 0; i < s->n; i++) mean = ADD(mean, s->v[i]); mean = DIV(mean, ALL((F)s->n)); for (I i = 0; i < s->n; i++) { V d = SUB(s->v[i], mean); F l = dot(d, d); if (l > fast) fast = l; s->seen[i] = x[i]; }
  /* Far enough that the next small steps need no new look, and no further. */
  F margin = s->margin = least(most(root(fast) * h * 5, s->thick * .5f), s->spacing * .7f), reach = s->spacing * .85f + s->thick + margin, r2 = reach * reach, close = s->thick + margin, near2 = s->spacing * s->spacing * 5.3f;
  V lo = ALL(1e9f), hi = ALL(-1e9f), four = ALL(.25f), *goal = s->goal;
  crowded(s, x, close + s->spacing * .3f); I *busy = s->busy, *pq = s->ofQuad; I all = 0;
  for (I i = 0; i < n; i++) { if (!busy[pq[i]]) continue; V m = MUL(ADD(ADD(x[q[i * 4]], x[q[i * 4 + 1]]), ADD(x[q[i * 4 + 2]], x[q[i * 4 + 3]])), four); s->goal[i] = m; lo = wasm_f32x4_pmin(lo, m); hi = wasm_f32x4_pmax(hi, m); all++; }
  if (!all) { s->touches = 0; return; }
  /* Boxes in rows along X, so that a row of them is one piece of the list. */
  F ax = GET(lo, 0), ay = GET(lo, 1), az = GET(lo, 2), wx = GET(hi, 0) - ax, wy = GET(hi, 1) - ay, wz = GET(hi, 2) - az, size = reach; while ((wx / size + 1) * (wy / size + 1) * (wz / size + 1) > (F)(s->cells - 2)) size *= 1.3f;
  F inv = 1 / size; I nx = (I)(wx * inv) + 1, ny = (I)(wy * inv) + 1, nz = (I)(wz * inv) + 1, slots = nx * ny * nz; for (I i = 0; i <= slots; i++) cell[i] = 0;
  for (I i = 0; i < n; i++) { if (!busy[pq[i]]) continue; V m = s->goal[i]; cell[key[i] = (((I)((GET(m, 2) - az) * inv)) * ny + (I)((GET(m, 1) - ay) * inv)) * nx + (I)((GET(m, 0) - ax) * inv)]++; }
  I sum = 0; for (I i = 0; i < slots; i++) { sum += cell[i]; cell[i] = sum; } cell[slots] = sum;
  /* What is needed of the squares lies side by side, so that four of them are looked at together: their middles, their places on the sheet, and the sheet. */ F *X_ = flat, *Y_ = flat + n, *Z_ = flat + n * 2, *U_ = flat + n * 3, *V_ = flat + n * 4, *S_ = flat + n * 5;
  for (I i = n - 1; i >= 0; i--) { if (!busy[pq[i]]) continue; I e = --cell[key[i]], a = q[i * 4], c = q[i * 4 + 2]; list[e] = i; V m = goal[i]; X_[e] = GET(m, 0); Y_[e] = GET(m, 1); Z_[e] = GET(m, 2); U_[e] = (uv[a * 2] + uv[c * 2]) * .5f; V_[e] = (uv[a * 2 + 1] + uv[c * 2 + 1]) * .5f; S_[e] = (F)of[a]; }
  I c = 0, was = s->touches, at = 0; { I *t = s->c4; s->c4 = s->o4; s->o4 = t; F *f = s->cs; s->cs = s->os; s->os = f; }
  for (I i = 0; i < s->n; i++) {
    I old = at; while (at < was && s->o4[at * 4] <= i) at++; while (old < at && s->o4[old * 4] < i) old++; I home = s->ofPoint[i]; if (!busy[home] || wasm_v128_any_true(wasm_v128_or(wasm_f32x4_lt(x[i], s->from2[home]), wasm_f32x4_gt(x[i], s->to2[home])))) continue;
    F px = GET(x[i], 0) - ax, py = GET(x[i], 1) - ay, pz = GET(x[i], 2) - az, u = uv[i * 2], t = uv[i * 2 + 1], my = (F)of[i]; I j = mate[i], from = c;
    I gx = px > reach ? (I)((px - reach) * inv) : 0, gy = py > reach ? (I)((py - reach) * inv) : 0, gz = pz > reach ? (I)((pz - reach) * inv) : 0, hx = (I)((px + reach) * inv), hy = (I)((py + reach) * inv), hz = (I)((pz + reach) * inv); if (hx >= nx) hx = nx - 1; if (hy >= ny) hy = ny - 1; if (hz >= nz) hz = nz - 1; if (gx > hx) continue;
    V x0 = ALL(GET(x[i], 0)), y0 = ALL(GET(x[i], 1)), z0 = ALL(GET(x[i], 2)), u0 = ALL(u), v0 = ALL(t), my4 = ALL(my), near4 = ALL(near2), r4 = ALL(r2), ju = ALL(0), jv = ju, jo = ju; if (j >= 0) { ju = ALL(uv[j * 2]); jv = ALL(uv[j * 2 + 1]); jo = ALL((F)of[j]); }
    for (I Z = gz; Z <= hz; Z++) { F bz = most(0, most((F)Z * size - pz, pz - (F)(Z + 1) * size)); for (I Y = gy; Y <= hy; Y++) { /* Rows that are out of its reach. */ F by = most(0, most((F)Y * size - py, py - (F)(Y + 1) * size)); if (by * by + bz * bz > r2 * 1.001f) continue;
      I row = (Z * ny + Y) * nx; for (I e = cell[row + gx], end = cell[row + hx + 1]; e < end; e += 4) {
        /* Its own neighbourhood, over a seam too, does not count. */ V dx = SUB(wasm_v128_load(X_ + e), x0), dy = SUB(wasm_v128_load(Y_ + e), y0), dz = SUB(wasm_v128_load(Z_ + e), z0), ue = wasm_v128_load(U_ + e), ve = wasm_v128_load(V_ + e), so = wasm_v128_load(S_ + e), du = SUB(ue, u0), dv = SUB(ve, v0);
        V no = wasm_v128_or(wasm_f32x4_gt(ADD(ADD(MUL(dx, dx), MUL(dy, dy)), MUL(dz, dz)), r4), wasm_v128_and(wasm_f32x4_eq(so, my4), wasm_f32x4_lt(ADD(MUL(du, du), MUL(dv, dv)), near4))); if (j >= 0) { V su = SUB(ue, ju), sv = SUB(ve, jv); no = wasm_v128_or(no, wasm_v128_and(wasm_f32x4_eq(so, jo), wasm_f32x4_lt(ADD(MUL(su, su), MUL(sv, sv)), near4))); }
        I yes = ~wasm_i32x4_bitmask(no) & 15; if (end - e < 4) yes &= (1 << (end - e)) - 1; while (yes) { I k = e + __builtin_ctz(yes); yes &= yes - 1; if (s->kins) { /* What several seams bring together. */ I skip = 0; for (I a = i * KIN, z = a + KIN; a < z && s->kin[a] >= 0; a++) { I m = s->kin[a]; F du = U_[k] - uv[m * 2], dv = V_[k] - uv[m * 2 + 1]; if (of[m] == (I)S_[k] && du * du + dv * dv < near2) { skip = 1; break; } } if (skip) continue; } if (c - from >= 14) break; I *o = q + list[k] * 4; c = pair(s, x, c, i, o[0], o[1], o[2], close, old, at); c = pair(s, x, c, i, o[0], o[2], o[3], close, old, at); }
      } } }
  }
  s->touches = c;
}
static void touch(struct Net *s, F h, I may) {
  V *x = s->x, *p = s->p; F *w = s->w, far = 0; /* Only what moves differently from the rest counts. */ if (!s->stale) { V mean = ALL(0); for (I i = 0; i < s->n; i++) mean = ADD(mean, SUB(p[i], s->seen[i])); mean = DIV(mean, ALL((F)s->n)); for (I i = 0; i < s->n; i++) { V d = SUB(SUB(p[i], s->seen[i]), mean); F l = dot(d, d); if (l > far) far = l; } }
  if (s->stale || (may && far * 4 > s->margin * s->margin)) { look(s, p, h); s->stale = 0; }
  F deep = -s->spacing * .25f; for (I k = 0, *q = s->c4; k < s->touches; k++, q += 4) {
    I i = q[0], a = q[1], b = q[2], c = q[3]; V A = x[a], r = SUB(x[i], A), e = SUB(x[b], A), f = SUB(x[c], A), n = cross(e, f); F l2 = dot(n, n), side = s->cs[k] < 0 ? -1 : 1, g = dot(r, n) * side; if (l2 < 1e-18f || (g > 0 && g * g >= s->thick * s->thick * l2)) continue;
    F one = 1 / l2, v = dot(cross(r, f), n) * one, z = dot(cross(e, r), n) * one, u = 1 - v - z; if (v < -.02f || z < -.02f || u < -.02f) continue; F len = side / root(l2), d = dot(r, n) * len - s->thick; n = MUL(n, ALL(len));
    F wi = w[i], ka = u * w[a], kb = v * w[b], kc = z * w[c], sum = wi + u * ka + v * kb + z * kc; if (sum <= 0) continue;
    /* What slides along is slowed down by how hard it is pressed. */
    V m = SUB(SUB(x[i], p[i]), ADD(ADD(MUL(SUB(A, p[a]), ALL(u)), MUL(SUB(x[b], p[b]), ALL(v))), MUL(SUB(x[c], p[c]), ALL(z)))), t = SUB(m, MUL(n, ALL(dot(m, n)))); F tl = root(dot(t, t)), rub = tl > 1e-12f ? least(s->rough * -d / tl, 1) / sum : 0;
    V j = SUB(MUL(n, ALL(-most(d, deep) / sum)), MUL(t, ALL(rub))); x[i] = ADD(x[i], MUL(j, ALL(wi))); x[a] = SUB(x[a], MUL(j, ALL(ka))); x[b] = SUB(x[b], MUL(j, ALL(kb))); x[c] = SUB(x[c], MUL(j, ALL(kc)));
  }
}

/* Things it falls on */
static F hyp2(F a, F b) { return root(a * a + b * b); }
static F hyp3(F a, F b, F c) { return root(a * a + b * b + c * c); }
/* Two walls that meet, one on the side and one on top, with a small round edge between them. */
static F meet(F e, F ux, F uy, F uz, F f, F vy, F soft, F *n) { F g = e + soft, h = f + soft; if (g > 0 && h > 0) { F l = hyp2(g, h); n[0] = ux * g / l; n[1] = (uy * g + vy * h) / l; n[2] = uz * g / l; return l - soft; } if (e > f) { n[0] = ux; n[1] = uy; n[2] = uz; return e; } n[0] = n[2] = 0; n[1] = vy; return f; }
/* How far a place is outside of a thing, and the way out. */
static F dent(I kind, F a, F b, F c, F x, F y, F z, F *n) {
  if (kind == 0) { F l = hyp3(x / a, y / b, z / c), p = x / (a * a), q = y / (b * b), r = z / (c * c), g = hyp3(p, q, r); if (l < 1e-6f) { n[0] = n[2] = 0; n[1] = 1; return -least(a, least(b, c)); } n[0] = p / g; n[1] = q / g; n[2] = r / g; return (l - 1) * l / g; }
  /* A limb is as thick as its two ends say, which are round. */
  if (kind == 6) { F u = most(-b, least(b, y)), t = (u + b) / (2 * b), l = hyp3(x, y - u, z); if (l < 1e-6f) { n[0] = 1; n[1] = n[2] = 0; return -least(a, c); } n[0] = x / l; n[1] = (y - u) / l; n[2] = z / l; return l - (c + (a - c) * t); }
  if (kind == 1 || kind == 5) { F soft = least(a, least(b, c)) * .08f, e[3] = { __builtin_fabsf(x) - a + soft, __builtin_fabsf(y) - b + soft, __builtin_fabsf(z) - c + soft }, g[3] = { x < 0 ? -1 : 1, y < 0 ? -1 : 1, z < 0 ? -1 : 1 }, o[3]; for (I i = 0; i < 3; i++) o[i] = most(0, e[i]); F l = hyp3(o[0], o[1], o[2]); if (l > 1e-9f) { for (I i = 0; i < 3; i++) n[i] = o[i] / l * g[i]; return l - soft; } I k = e[0] > e[1] ? (e[0] > e[2] ? 0 : 2) : e[1] > e[2] ? 1 : 2; n[0] = n[1] = n[2] = 0; n[k] = g[k]; return e[k] - soft; }
  /* Three walls round about, and one at each end. */
  if (kind == 7) { F e = -1e9f, ux = 0, uz = 1; for (I i = 0; i < 3; i++) { F p = (i == 1 ? 0 : i ? -.8660254f : .8660254f) / a, q = (i == 1 ? -1 : .5f) / c, g = hyp2(p, q), d = (p * x + q * z - .5f) / g; if (d > e) { e = d; ux = p / g; uz = q / g; } } return meet(e, ux, 0, uz, __builtin_fabsf(y) - b, y < 0 ? -1 : 1, least(a, least(b, c)) * .05f, n); }
  F l = hyp2(x / a, z / c), p = x / (a * a), q = z / (c * c), g = hyp2(p, q), t = kind == 4 ? most(0, least(1, .5f - y / (2 * b))) : 1, e, ux, uz; if (l < 1e-6f) { e = -t * least(a, c); ux = 1; uz = 0; } else { e = (l - t) * l / g; ux = p / g; uz = q / g; }
  if (kind == 3) { F r = hyp2(e, y); if (r < 1e-9f) { n[0] = n[2] = 0; n[1] = 1; return -b; } n[0] = ux * e / r; n[1] = y / r; n[2] = uz * e / r; return r - b; }
  F slope = kind == 4 ? least(a, c) / (2 * b) : 0, k = root(1 + slope * slope); return meet(e / k, ux / k, slope / k, uz / k, __builtin_fabsf(y) - b, y < 0 ? -1 : 1, least(a, least(b, c)) * .1f, n);
}
/* A thing at one moment: its place, its three sides as rows, and its size. */
#define ROWS 16
static void hits(struct Net *s, I k) {
  V *x = s->x, *p = s->p; F *w = s->w;
  for (I i = 0; i < s->solids; i++) {
    F *head = s->shapes + i * (4 + ROWS * (s->fine + 1)), *o = head + 4 + ROWS * k, *was = o - ROWS; I kind = (I)head[0], moved = (I)head[2]; F rough = head[1], gap = s->coat + (kind && kind != 6 ? s->spacing * .08f : 0), a = o[12], b = o[13], c = o[14], R = (kind == 6 ? b + most(a, c) : hyp3(a, b, c) * (kind == 3 ? 1.6f : 1)) + gap, n[3]; V mid = wasm_f32x4_make(o[0], o[1], o[2], 0);
    /* Which points are close to it is only looked up now and then. */
    I *l = s->close + i * (s->n + 1), many; if (k % 4 == 1 || k == 1) { F far = R + .04f; V F2 = ALL(far * far); I c = 0, j = 0; V a0 = wasm_i32x4_shuffle(mid, mid, 0, 0, 0, 0), a1 = wasm_i32x4_shuffle(mid, mid, 1, 1, 1, 1), a2 = wasm_i32x4_shuffle(mid, mid, 2, 2, 2, 2);
      for (; j + 4 <= s->n; j += 4) { V p0 = wasm_i32x4_shuffle(x[j], x[j + 1], 0, 4, 1, 5), p1 = wasm_i32x4_shuffle(x[j + 2], x[j + 3], 0, 4, 1, 5), q0 = wasm_i32x4_shuffle(x[j], x[j + 1], 2, 6, 3, 7), q1 = wasm_i32x4_shuffle(x[j + 2], x[j + 3], 2, 6, 3, 7), X = SUB(wasm_i64x2_shuffle(p0, p1, 0, 2), a0), Y = SUB(wasm_i64x2_shuffle(p0, p1, 1, 3), a1), Z = SUB(wasm_i64x2_shuffle(q0, q1, 0, 2), a2); I on = wasm_i32x4_bitmask(wasm_f32x4_lt(ADD(ADD(MUL(X, X), MUL(Y, Y)), MUL(Z, Z)), F2)); while (on) { l[++c] = j + __builtin_ctz(on); on &= on - 1; } } for (; j < s->n; j++) l[++c] = j; l[0] = c; } many = l[0];
    for (I e = 1; e <= many; e++) {
      I j = l[e]; if (w[j] == 0) continue; V r = SUB(x[j], mid); if (dot(r, r) > R * R) continue; F rx = GET(r, 0), ry = GET(r, 1), rz = GET(r, 2), d = dent(kind, a, b, c, o[3] * rx + o[4] * ry + o[5] * rz, o[6] * rx + o[7] * ry + o[8] * rz, o[9] * rx + o[10] * ry + o[11] * rz, n) - gap; if (d >= 0) continue;
      V m = wasm_f32x4_make(o[3] * n[0] + o[6] * n[1] + o[9] * n[2], o[4] * n[0] + o[7] * n[1] + o[10] * n[2], o[5] * n[0] + o[8] * n[1] + o[11] * n[2], 0); x[j] = SUB(x[j], MUL(m, ALL(d))); if (k == s->fine) s->lain[j] = 1; V go = SUB(x[j], p[j]);
      /* The thing takes along what lies on it. */
      if (moved) { r = SUB(x[j], mid); rx = GET(r, 0); ry = GET(r, 1); rz = GET(r, 2); F u = (o[3] * rx + o[4] * ry + o[5] * rz) * was[12] / a, v = (o[6] * rx + o[7] * ry + o[8] * rz) * was[13] / b, z = (o[9] * rx + o[10] * ry + o[11] * rz) * was[14] / c; go = SUB(go, SUB(x[j], wasm_f32x4_make(was[0] + was[3] * u + was[6] * v + was[9] * z, was[1] + was[4] * u + was[7] * v + was[10] * z, was[2] + was[5] * u + was[8] * v + was[11] * z, 0))); }
      V t = SUB(go, MUL(m, ALL(dot(go, m)))); F tl = root(dot(t, t)); if (tl > 1e-12f) x[j] = SUB(x[j], MUL(t, ALL(least(rough * -d / tl, 1))));
    }
  }
  /* A body made of a mesh. Each point has the piece of its skin that is closest, as a flat wall that moves: where it is at the end of the step (and how rough), which way is out (0 if there is none), and how far it goes in the step. */
  if (s->walls) { V *at = s->wall, *out = s->out, *way = s->go; V left = ALL((F)k / (F)s->fine - 1), one = ALL(1 / (F)s->fine); for (I j = 0; j < s->n; j++) { V n = out[j]; if (GET(n, 3) == 0 || w[j] == 0) continue; V q = SUB(x[j], ADD(at[j], MUL(way[j], left))); n = wasm_f32x4_replace_lane(n, 3, 0); F d = dot(q, n) - s->coat; if (d >= 0 || d < -.09f) continue;
    x[j] = SUB(x[j], MUL(n, ALL(d))); if (k == s->fine) s->lain[j] = 1; V go = SUB(SUB(x[j], p[j]), MUL(way[j], one)), t = SUB(go, MUL(n, ALL(dot(go, n)))); F tl = root(dot(t, t)); if (tl > 1e-12f) x[j] = SUB(x[j], MUL(t, ALL(least(GET(at[j], 3) * -d / tl, 1)))); } }
  if (s->floor) for (I j = 0; j < s->n; j++) { F d = GET(x[j], 1) - s->coat; if (d >= 0 || w[j] == 0) continue; V go = wasm_f32x4_replace_lane(SUB(x[j], p[j]), 1, 0); F tl = root(dot(go, go)); x[j] = wasm_f32x4_replace_lane(x[j], 1, s->coat); if (tl > 1e-12f) x[j] = SUB(x[j], MUL(go, ALL(least(s->floorRough * -d / tl, 1)))); }
}

/* Finds the piece of skin that is closest to each point. It looks where the skin is when the step begins, as the cloth does, and goes along with it from there: a foot moves by centimetres in a step, and at its end another side of it may be closer. The points of the skin are sorted into cells `size` wide that begin at a, b, c, so nine short rows hold all that can be close. A few of them together make the skin smooth between them. */
void facing(const V *x, V *o, const I *q, I count, I n);
void lay(I X, I Y, I Z, F a, F b, F c, F size, F far) {
  struct Net *s = &net; V *x = s->x, *at = s->skinAt, *out = s->skinOut, *go = s->skinGo, low = wasm_f32x4_make(a, b, c, 0), per = ALL(1 / size); I *cell = s->skinCell; if (s->limbs) facing(x, s->goal, s->quads, s->count, s->n);
  for (I i = 0; i < s->n; i++) {
    s->out[i] = ALL(0); V p = x[i], q = MUL(SUB(p, low), per); F fx = GET(q, 0), fy = GET(q, 1), fz = GET(q, 2); if (!(fx >= 1 && fy >= 1 && fz >= 1 && fx < X - 1 && fy < Y - 1 && fz < Z - 1)) continue;
    I e = ((I)fz * Y + (I)fy) * X + (I)fx;
    /* `skinGo` says in its fourth number what belongs to an arm. Clothes that no arm is in may be pushed aside by one, but it never takes them along from inside: then only the rest of the body counts. That is told by which way both face. */
    for (I bare = 0; bare < 2; bare++) {
      F best = far * far; for (I z = -1; z < 2; z++) for (I y = -1; y < 2; y++) { I r = e + (z * Y + y) * X; for (I j = cell[r - 1], end = cell[r + 2]; j < end; j++) { if (bare && GET(go[j], 3) > 0) continue; V d = SUB(at[j], p); F l = dot(d, d); if (l < best) best = l; } } if (best >= far * far) break;
      V P = ALL(0), N = ALL(0), G = ALL(0); F all = 0, k = 1 / (.00035f + best * .3f); for (I z = -1; z < 2; z++) for (I y = -1; y < 2; y++) { I r = e + (z * Y + y) * X; for (I j = cell[r - 1], end = cell[r + 2]; j < end; j++) { if (bare && GET(go[j], 3) > 0) continue; V d = SUB(at[j], p); F t = 1 - (dot(d, d) - best) * k; if (t <= 0) continue; t *= t; V w = ALL(t); all += t; P = ADD(P, MUL(d, w)); N = ADD(N, MUL(out[j], w)); G = ADD(G, MUL(go[j], w)); } }
      F rough = GET(N, 3), arm = GET(G, 3); N = wasm_f32x4_replace_lane(N, 3, 0); if (!bare && s->limbs && s->limb[i] && arm > 0 && dot(N, s->goal[i]) > -.35f * root(dot(N, N))) continue;
      F l = root(dot(N, N)); if (l < all * .3f) break; V one = ALL(1 / all); s->wall[i] = wasm_f32x4_replace_lane(ADD(p, MUL(ADD(P, G), one)), 3, rough / all); s->out[i] = wasm_f32x4_replace_lane(MUL(N, ALL(1 / l)), 3, 1); s->go[i] = wasm_f32x4_replace_lane(MUL(G, one), 3, 0); break;
    }
  }
}
void run(void) {
  struct Net *s = &net; F h = s->h; I N = s->fine, rest = N > 8 ? 2 : 1; V *x = s->x, *p = s->p, *v = s->v, hh = ALL(h), e = ALL(1 / h); F *w = s->w; s->looks = 0; V *aim = s->from;
  for (I k = 1; k <= N; k++) {
    push(s, h, k & 1 ? 2 : 0); F part = (F)k / (F)N;
    for (I i = 0; i < s->n; i++) { p[i] = x[i]; x[i] = w[i] > 0 ? ADD(x[i], MUL(v[i], hh)) : ADD(x[i], MUL(SUB(aim[i], x[i]), ALL(1 / (F)(N - k + 1)))); } (void)part;
    sews(s, h, 1); if (s->bags) airs(s, h); longs(s); threads(s, k > N - 4); bends(s); sews(s, h, 0); if (s->self) touch(s, h, k % rest == 0); if (s->solids || s->floor || s->walls) hits(s, k); if (s->kins) sews(s, h, 0); if (s->beans) { beans(s, h); if (s->solids || s->floor || s->walls) hits(s, k); }
    for (I i = 0; i < s->n; i++) v[i] = MUL(SUB(x[i], p[i]), e);
  }
}

/* For the picture: a finer net out of the one that moves. Every new point is made of up to nine old ones. */
void finer(const V *x, V *o, const I *start, const I *from, const F *share, I n) { for (I i = 0; i < n; i++) { V s = ALL(0); for (I k = start[i]; k < start[i + 1]; k++) s = ADD(s, MUL(x[from[k]], ALL(share[k]))); o[i] = s; } }
/* Which way each point faces, out of the squares around it. The fourth number stays. */
void facing(const V *x, V *o, const I *q, I count, I n) {
  V keep = wasm_i32x4_make(-1, -1, -1, 0); for (I i = 0; i < n; i++) o[i] = ALL(0); for (I k = 0; k < count; k++, q += 4) { V c = wasm_v128_and(cross(SUB(x[q[2]], x[q[0]]), SUB(x[q[3]], x[q[1]])), keep); for (I j = 0; j < 4; j++) o[q[j]] = ADD(o[q[j]], c); }
  for (I i = 0; i < n; i++) o[i] = DIV(o[i], ALL(root(dot(o[i], o[i])) + 1e-12f));
}
