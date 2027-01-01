/* What a brush does. First it gathers the points under it and how much each one counts, then one of the actions moves or colours them.
   The page decides where, how large and how often. */
#include "base.h"

enum { F_BACK = 1, F_CAVITY = 2, F_GROUP = 4, F_TOPO = 8, F_COLOUR = 16, F_DEPTH = 32, F_SQUARE = 64, F_BEFORE = 128, F_FIXED = 256, F_KEEP = 512, F_LINE = 1024, F_EDGES = 2048, F_TUBE = 4096, F_SIGNED = 8192, F_WRAP = 16384, F_OWNWAY = 32768 };
typedef struct {
  V at; f32 r;          /* 0: middle and radius */
  V way; f32 power;     /* 4: the way it pushes; how far, as a part of the radius */
  V by; f32 turn;       /* 8: how far the hand has moved; an angle */
  V eye; f32 imbed;     /* 12: towards the one who looks; how deep it sits */
  V side; f32 sample;   /* 16: which way is right on the alpha; how much of the radius is looked at for the plane */
  f32 up, down, pinch, lift;       /* 20: how much planes take off and fill; how much it pulls together and raises */
  f32 cavity, back, colour, group; /* 24: how strong each kind of mask is */
  f32 inner, outer, amid, aflat;   /* 28: depth mask; the middle grey of the alpha; how flat it is pressed */
  f32 cr, cg, cb, rgb;             /* 32: colour and how much of it */
  i32 flags; f32 *alpha; i32 aw, ah; /* 36 */
  i32 which, times, mat, seed;     /* 40: the group it began on; how often it smooths; material */
  f32 grain, wide, taper, spare;   /* 44: spare below 0 turns the alpha into its mirror image */
} Dab;
static Dab D;
static f32 lut[258];
Dab *OUT(dab_at)(void) { return &D; }
f32 *OUT(lut_at)(void) { return lut; }
typedef struct { u32 *I; f32 *W; i32 n, cap; V way, mid; } Set;
static Set S[128];
static V *tmp = NULL; static i32 tmpn = 0;
static V *room(i32 n) { if (n > tmpn) { release(tmp); tmpn = n + n / 2 + 1024; tmp = NEW(V, tmpn); } return tmp; }
static u32 *slots = NULL; static i32 slotn = 0;
static u32 *slotroom(i32 n) { if (n > slotn) { release(slots); slotn = n + n / 4; slots = NEW(u32, slotn); } return slots; }
IN f32 falls(f32 t) { f32 x = hold(t, 0, 1) * 256; i32 i = (i32)x; f32 k = x - i; return lut[i] + (lut[i + 1] - lut[i]) * k; }
IN f32 alphaat(f32 a, f32 b) { if (D.flags & F_WRAP) { a -= down(a); b -= down(b); } else if (a < 0 || b < 0 || a > 1 || b > 1) return D.flags & F_SIGNED ? D.amid : 0; f32 x = a * (D.aw - 1), y = b * (D.ah - 1); i32 i = lowi((i32)x, D.aw - 2), j = lowi((i32)y, D.ah - 2); if (i < 0 || j < 0) return D.alpha[0]; f32 u = x - i, w = y - j; const f32 *q = D.alpha + j * D.aw + i; return (q[0] * (1 - u) + q[1] * u) * (1 - w) + (q[D.aw] * (1 - u) + q[D.aw + 1] * u) * w; }

/* The middle of the points round one, along its edges. Points on an open edge only look along that edge. */
IN V ring(const Mesh *m, u32 i, const f32 *P) {
  V s = v(0, 0, 0); f32 n = 0; u32 x = 0; ROUND(m, i, c) { u32 a = after(m, c), b = before(m, c); x ^= a ^ b; s = add(s, add(at(P, a), at(P, b))); n += 2; } if (!n) return at(P, i); if (!x) return mul(s, 1 / n);
  u32 seen[64], k = 0; u8 cnt[64]; ROUND(m, i, c) { u32 o[2] = {after(m, c), before(m, c)}; for (i32 e = 0; e < 2; e++) { u32 j = 0; for (; j < k; j++) if (seen[j] == o[e]) break; if (j == k) { if (k == 64) break; seen[k] = o[e]; cnt[k++] = 0; } cnt[j]++; } } s = v(0, 0, 0); n = 0; for (u32 j = 0; j < k; j++) if (cnt[j] == 1) { s = add(s, at(P, seen[j])); n++; } return n > 1 ? mul(s, 1 / n) : at(P, i);
}
V ringof(const Mesh *m, u32 i, const f32 *P) { return ring(m, i, P); }
/* How hollow it is at a point: above 0 in a groove, below on a ridge, as a part of the length of its edges. */
f32 hollow(const Mesh *m, u32 i) { V p = at(m->p, i), q = ring(m, i, m->p); f32 e = 0; i32 n = 0; ROUND(m, i, c) { e += len(sub(at(m->p, after(m, c)), p)); n++; } return n && e > 0 ? dot(sub(q, p), at(m->n, i)) * n / e : 0; }

IN f32 boxfar(const f32 *b, V c) { f32 x = high(high(b[0] - c.x, c.x - b[3]), 0), y = high(high(b[1] - c.y, c.y - b[4]), 0), z = high(high(b[2] - c.z, c.z - b[5]), 0); return x * x + y * y + z * z; }
/* Collects the points under the brush into a set. Gives how many. */
i32 OUT(gather)(Mesh *m, i32 set) {
  Set *s = &S[set]; s->n = 0; V C = D.at; f32 square = D.flags & F_SQUARE ? 1.41422f : 1, R = D.r * square, R2 = R * R, ir = 1 / D.r; u32 t = ++m->tick; i32 fl = D.flags; u32 *I = s->I; f32 *W = s->W; i32 n = 0; const f32 *P = m->p; V E = D.eye;
  if (m->free != 0 && !m->own) owners(m); i32 own = m->own && m->free != 0, was = fl & F_BEFORE, tube = fl & F_TUBE; v128_t cx = wasm_f32x4_splat(C.x), cy = wasm_f32x4_splat(C.y), cz = wasm_f32x4_splat(C.z), far4 = wasm_f32x4_splat(R2);
  for (i32 b = 0; b < m->nb; b++) {
    const f32 *bx = m->box + b * 6; if (tube) { V h = v((bx[0] + bx[3]) / 2, (bx[1] + bx[4]) / 2, (bx[2] + bx[5]) / 2), o = sub(h, C); f32 rr = len(v(bx[3] - h.x, bx[4] - h.y, bx[5] - h.z)); if (len(madd(o, E, -dot(o, E))) > R + rr) continue; } else if (boxfar(bx, C) > R2) continue;
    if (n + BLOCK * 4 > s->cap) { i32 c = highi(4096, s->cap * 2); s->I = widen(s->I, n * 4, c * 4); s->W = widen(s->W, n * 4, c * 4); s->cap = c; I = s->I; W = s->W; } m->bd[b] |= 8;
    if (own) {
      const u32 *q = m->bl + m->bp[b], *e = m->bl + m->bp[b + 1];
      if (!was && !tube) for (; q + 4 <= e; q += 4) {
        v128_t a0 = at4(P, q[0]), a1 = at4(P, q[1]), a2 = at4(P, q[2]), a3 = at4(P, q[3]), l = wasm_i32x4_shuffle(a0, a1, 0, 4, 1, 5), h = wasm_i32x4_shuffle(a2, a3, 0, 4, 1, 5), x = wasm_f32x4_sub(wasm_i32x4_shuffle(l, h, 0, 1, 4, 5), cx), y = wasm_f32x4_sub(wasm_i32x4_shuffle(l, h, 2, 3, 6, 7), cy), z = wasm_f32x4_sub(wasm_i32x4_shuffle(wasm_i32x4_shuffle(a0, a1, 2, 6, 2, 6), wasm_i32x4_shuffle(a2, a3, 2, 6, 2, 6), 0, 1, 4, 5), cz), d = wasm_f32x4_add(wasm_f32x4_add(wasm_f32x4_mul(x, x), wasm_f32x4_mul(y, y)), wasm_f32x4_mul(z, z)); u32 in = wasm_i32x4_bitmask(wasm_f32x4_lt(d, far4)); if (!in) continue;
        I[n] = q[0]; W[n] = wasm_f32x4_extract_lane(d, 0); n += in & 1; I[n] = q[1]; W[n] = wasm_f32x4_extract_lane(d, 1); n += in >> 1 & 1; I[n] = q[2]; W[n] = wasm_f32x4_extract_lane(d, 2); n += in >> 2 & 1; I[n] = q[3]; W[n] = wasm_f32x4_extract_lane(d, 3); n += in >> 3;
      }
      for (; q < e; q++) { u32 i = *q; const f32 *a = was && m->os[i] == m->stroke ? m->op + i * 3 : P + i * 3; V o = v(a[0] - C.x, a[1] - C.y, a[2] - C.z); if (tube) o = madd(o, E, -dot(o, E)); f32 d = len2(o); I[n] = i; W[n] = d; n += d < R2; }
      continue;
    }
    const u32 *q = m->f + (b << BSHIFT) * 4; i32 f0 = b << BSHIFT;
    for (i32 k = 0, e = lowi(BLOCK, m->nf - f0) * 4; k < e; k++) { u32 i = q[k]; if (i == NONE || m->vs[i] == t) continue; if (m->fl[f0 + (k >> 2)] & HIDDEN) continue; m->vs[i] = t; const f32 *a = was && m->os[i] == m->stroke ? m->op + i * 3 : P + i * 3; V o = v(a[0] - C.x, a[1] - C.y, a[2] - C.z); if (tube) o = madd(o, E, -dot(o, E)); f32 d = len2(o); if (d >= R2) continue; I[n] = i; W[n++] = d; }
  }
  /* The plane of what is there, from the points near the middle, as they were before this stroke unless it builds up. */
  V N = v(0, 0, 0), M = v(0, 0, 0); f32 sum = 0, sr2 = sq(D.r * high(0.05f, D.sample)); if (!(fl & F_FIXED)) { for (i32 j = 0; j < n; j++) { if (W[j] > sr2) continue; u32 i = I[j]; i32 old = !(fl & F_KEEP) && m->os && m->os[i] == m->stroke; const f32 *q = old ? m->on : m->n; V a = at(q, i); if (dot(a, E) < -0.2f && fl & F_BACK) continue; f32 w = 1 - 0.7f * W[j] / sr2; N = madd(N, a, w); M = madd(M, at(m->p, i), w); sum += w; } }
  if (sum > 0) { N = unit(N); M = mul(M, 1 / sum); if (len2(N) < 0.5f) N = E; } else { N = D.way; M = C; } if (fl & F_OWNWAY) N = D.way; s->way = N; s->mid = M;
  V T = D.side; T = unit(madd(T, N, -dot(T, N))); V B = cross(N, T); if (len2(T) < 0.5f) sides(N, &T, &B); if (D.spare < 0) B = mul(B, -1); f32 flat = D.aflat > 0 ? D.aflat : 1;
  i32 k = 0; f32 bm = D.back; if (!(fl & (F_SQUARE | F_DEPTH | F_CAVITY | F_COLOUR | F_GROUP | 1 << 20)) && !D.alpha && flat >= 1) { /* What most brushes need, and nothing else. */
    for (i32 j = 0; j < n; j++) { u32 i = I[j], mask = m->c[i * 4 + 3]; f32 w = falls(root(W[j]) * ir) * (255 - mask) * (1 / 255.f); if (fl & F_BACK) w *= 1 - bm * (1 - soft(hold(dot(at(m->n, i), E) * 4 + 0.25f, 0, 1))); I[k] = i; W[k] = w; k += w != 0; }
  } else for (i32 j = 0; j < n; j++) {
    u32 i = I[j]; u32 mask = m->c[i * 4 + 3]; if (mask == 255 && !(fl & (1 << 20))) continue; f32 w; const f32 *a = fl & F_BEFORE && m->os[i] == m->stroke ? m->op + i * 3 : P + i * 3; V o = v((a[0] - C.x) * ir, (a[1] - C.y) * ir, (a[2] - C.z) * ir);
    if (fl & F_SQUARE) { f32 x = mag(dot(o, T)), y = mag(dot(o, B)) / flat; if (x > 1 || y > 1) continue; w = falls(high(x, y)); } else if (flat < 1) { f32 x = dot(o, T), y = dot(o, B) / flat, h = dot(o, N), d = x * x + y * y + h * h; if (d >= 1) continue; w = falls(root(d)); } else w = falls(root(W[j]) * ir);
    if (D.alpha) { f32 g = alphaat(dot(o, T) * 0.5f + 0.5f, dot(o, B) * 0.5f / flat + 0.5f); w *= fl & F_SIGNED ? (g - D.amid) * 2 : g; }
    if (!(fl & (1 << 20))) w *= (255 - mask) * (1 / 255.f);
    if (fl & F_BACK) { f32 q = dot(at(m->n, i), E); w *= 1 - bm * (1 - soft(hold(q * 4 + 0.25f, 0, 1))); }
    if (fl & F_DEPTH) { f32 h = dot(o, N); if (h > 0) w *= D.outer > 0 ? 1 - soft(hold(h / D.outer - 0.2f, 0, 1)) : 0; else w *= D.inner > 0 ? 1 - soft(hold(-h / D.inner - 0.2f, 0, 1)) : 0; }
    if (fl & F_CAVITY) { f32 h = hollow(m, i) * 14; w *= D.cavity >= 0 ? 1 - hold(h * D.cavity, 0, 1) : 1 - hold(h * D.cavity, 0, 1); }
    if (fl & F_COLOUR) { const u8 *c = m->c + i * 4; f32 g = (c[0] * 0.3f + c[1] * 0.59f + c[2] * 0.11f) / 255; w *= 1 - D.colour * (1 - g); }
    if (fl & F_GROUP) { i32 in = 0; ROUND(m, i, c) if (m->g[c >> 2] == D.which) { in = 1; break; } if (!in) w *= 1 - D.group; }
    if (w == 0) continue; I[k] = i; W[k++] = w;
  }
  n = k;
  if (fl & F_TOPO && n) { /* Only what one can walk to along the surface without leaving the brush. */
    u32 *sl = slotroom(m->cv), in = ++m->tick; f32 bd = 1e30f; u32 from = I[0]; for (i32 j = 0; j < n; j++) { m->vs[I[j]] = in; sl[I[j]] = j; f32 d = len2(sub(at(m->p, I[j]), C)); if (d < bd) { bd = d; from = I[j]; } }
    u32 got = ++m->tick, *q = (u32 *)room(n); i32 a = 0, e = 0; q[e++] = from; m->vs[from] = got; while (a < e) { u32 i = q[a++]; ROUND(m, i, c) { u32 o = after(m, c); if (m->vs[o] == in) { m->vs[o] = got; q[e++] = o; } o = before(m, c); if (m->vs[o] == in) { m->vs[o] = got; q[e++] = o; } } }
    k = 0; for (i32 j = 0; j < n; j++) if (m->vs[I[j]] == got) { I[k] = I[j]; W[k++] = W[j]; } n = k;
  }
  return s->n = n;
}
f32 *OUT(set_plane)(i32 set) { return &S[set].way.x; }
u32 *OUT(set_points)(i32 set) { return S[set].I; } f32 *OUT(set_weights)(i32 set) { return S[set].W; } i32 OUT(set_many)(i32 set) { return S[set].n; }

/* Boxes only grow while a stroke goes on; they are made tight again when normals are. */
static void loosen(Mesh *m, f32 by) { by = root(by) * 1.0001f + 1e-9f; for (i32 b = 0; b < m->nb; b++) if (m->bd[b] & 8) { f32 *x = m->box + b * 6; m->bd[b] |= 1; x[0] -= by; x[1] -= by; x[2] -= by; x[3] += by; x[4] += by; x[5] += by; } }
IN void go(Mesh *m, u32 i, V to, f32 *far) { V p = at(m->p, i); f32 d = len2(sub(to, p)); if (d > *far) *far = d; touch(m, i); put(m->p, i, to); moved(m, i); }

f32 noise3(f32 x, f32 y, f32 z);
enum { DRAW, INFLATE, LAYER, CLAY, PLANE, SMOOTH, RELAX, PINCH, GRAB0, GRAB, SNAKE, ROTATE, SCALE, MORPH, NUDGE, BLOB, ROUGH, SHARPEN, ELASTIC, GRABBEND };
/* Moves the points of a set. */
void OUT(act)(Mesh *m, i32 set, i32 kind) {
  Set *s = &S[set]; i32 n = s->n; u32 *I = s->I; f32 *W = s->W, far = 0, r = D.r, a = D.power * r; V N = s->way, C = D.at, M = s->mid; if (!n) { loosen(m, 0); return; }
  switch (kind) {
    case DRAW: for (i32 j = 0; j < n; j++) { u32 i = I[j]; V p = at(m->p, i), q = madd(p, N, W[j] * a); if (D.pinch) { V o = sub(C, p); o = madd(o, N, -dot(o, N)); if (D.flags & F_LINE) o = madd(o, D.by, -dot(o, D.by)); q = madd(q, o, W[j] * D.pinch); } go(m, i, q, &far); } break;
    case INFLATE: for (i32 j = 0; j < n; j++) { u32 i = I[j]; go(m, i, madd(at(m->p, i), at(m->n, i), W[j] * a), &far); } break;
    /* As high as the stroke is anywhere over it, and no higher, however often it comes by. */
    case LAYER: for (i32 j = 0; j < n; j++) { u32 i = I[j]; touch(m, i); f32 h = W[j] * a, had = m->lay[i]; if (mag(h) <= mag(had) && h * had >= 0) continue; m->lay[i] = h; go(m, i, madd(at(m->op, i), D.flags & F_LINE ? N : at(m->on, i), h), &far); } break;
    /* Fills up to a plane that lies a little above what is there, or digs down to one below. */
    case CLAY: { V top = madd(M, N, a + D.imbed * r); f32 sgn = a < 0 ? -1 : 1, most = mag(a) * 2; for (i32 j = 0; j < n; j++) { u32 i = I[j]; V p = at(m->p, i); f32 h = dot(sub(top, p), N) * sgn; if (h <= 0) continue; if (h > most) h = most; go(m, i, madd(p, N, h * W[j] * sgn), &far); } break; }
    case PLANE: { V top = madd(M, N, D.imbed * r); f32 k = mag(D.power); for (i32 j = 0; j < n; j++) { u32 i = I[j]; V p = at(m->p, i); f32 h = dot(sub(p, top), N), w = low(1, W[j] * k); w *= h > 0 ? D.up : D.down; if (w == 0) continue; go(m, i, madd(p, N, -h * w), &far); } break; }
    case SMOOTH: case RELAX: case SHARPEN: { /* Who is next to whom is looked up once, however often it goes round. */
      static u32 *nl = NULL; static i32 nln = 0; V *q = room(n); i32 *no = (i32 *)slotroom(n + 1), k = 0; f32 by = mag(D.power), sum = 0;
      for (i32 j = 0; j < n; j++) { u32 i = I[j], x = 0; if (k + 68 > nln) { i32 c = highi(n * 5 + 256, nln + nln / 2 + 256); nl = widen(nl, k * 4, c * 4); nln = c; } no[j] = k; if (D.flags & F_EDGES) { /* The borders of groups stay. */ u32 c0 = m->vh[i]; i32 edge = 0; ROUND(m, i, c) if (m->g[c >> 2] != m->g[c0 >> 2]) edge = 1; if (edge) continue; }
        i32 k0 = k; ROUND(m, i, c) { u32 a = after(m, c); x ^= a ^ before(m, c); if (k - k0 < 64) nl[k++] = a; } if (x) { k = k0; u32 seen[64]; i32 e = 0; u8 cnt[64]; ROUND(m, i, c) { u32 o[2] = {after(m, c), before(m, c)}; for (i32 a = 0; a < 2; a++) { i32 b = 0; for (; b < e; b++) if (seen[b] == o[a]) break; if (b == e) { if (e == 64) break; seen[e] = o[a]; cnt[e++] = 0; } cnt[b]++; } } for (i32 b = 0; b < e; b++) if (cnt[b] == 1) nl[k++] = seen[b]; if (k - k0 < 2) k = k0; } } no[n] = k;
      for (i32 j = 0; j < n; j++) { touch(m, I[j]); moved(m, I[j]); } const f32 *P = m->p;
      for (i32 t = 0, e = highi(1, D.times); t < e; t++) { v128_t most = wasm_f32x4_const_splat(0);
        for (i32 j = 0; j < n; j++) { i32 a = no[j], b = no[j + 1]; u32 i = I[j]; v128_t p = at4(P, i); if (a == b) { wasm_v128_store(q + j, p); continue; } v128_t g = wasm_f32x4_const_splat(0); for (i32 c = a; c < b; c++) g = wasm_f32x4_add(g, at4(P, nl[c])); v128_t d = wasm_f32x4_sub(wasm_f32x4_mul(g, wasm_f32x4_splat(1.f / (b - a))), p); f32 w = low(1, W[j] * by) * (kind == SHARPEN ? -0.5f : 1);
          if (kind == RELAX || D.up != D.down) { V dd = v(wasm_f32x4_extract_lane(d, 0), wasm_f32x4_extract_lane(d, 1), wasm_f32x4_extract_lane(d, 2)), N1 = at(m->n, i); if (kind == RELAX) dd = madd(dd, N1, -dot(dd, N1)); if (D.up != D.down) { f32 h = dot(dd, N1); dd = mul(dd, h < 0 ? D.up : D.down); } d = wasm_f32x4_make(dd.x, dd.y, dd.z, 0); }
          d = wasm_f32x4_mul(d, wasm_f32x4_splat(w)); most = wasm_f32x4_pmax(most, wasm_f32x4_abs(d)); wasm_v128_store(q + j, wasm_f32x4_add(p, d)); }
        for (i32 j = 0; j < n; j++) put(m->p, I[j], q[j]); f32 x = wasm_f32x4_extract_lane(most, 0), y = wasm_f32x4_extract_lane(most, 1), z = wasm_f32x4_extract_lane(most, 2); sum += root(x * x + y * y + z * z); } far = sum * sum; break; }
    case PINCH: for (i32 j = 0; j < n; j++) { u32 i = I[j]; V p = at(m->p, i), o = sub(C, p); o = madd(o, N, -dot(o, N)); if (D.flags & F_LINE) o = madd(o, D.by, -dot(o, D.by)); go(m, i, madd(madd(p, o, W[j] * D.power), N, W[j] * D.lift * r), &far); } break;
    /* A stroke that holds on to what it took: everything goes back first, then each copy of the brush adds its share. */
    case GRAB0: for (i32 j = 0; j < n; j++) { u32 i = I[j]; touch(m, i); go(m, i, at(m->op, i), &far); } break;
    case GRAB: for (i32 j = 0; j < n; j++) { u32 i = I[j]; touch(m, i); go(m, i, madd(at(m->p, i), D.by, W[j]), &far); } break;
    /* Bends along: the part that is further out also turns with the pull. */
    case GRABBEND: { V ax = cross(N, D.by); f32 l = len(ax), ang = l > 1e-9f ? js_atan2(l, r) : 0; ax = unit(ax); for (i32 j = 0; j < n; j++) { u32 i = I[j]; touch(m, i); V p = at(m->op, i), o = sub(p, C); f32 t = ang * W[j], c = js_cos(t), z = js_sin(t); V q = add(add(mul(o, c), mul(cross(ax, o), z)), mul(ax, dot(ax, o) * (1 - c))); go(m, i, add(at(m->p, i), add(sub(q, o), mul(D.by, W[j]))), &far); } break; }
    case SNAKE: for (i32 j = 0; j < n; j++) { u32 i = I[j]; V p = at(m->p, i), q = madd(p, D.by, W[j]); if (D.pinch) { V u = unit(D.by), o = sub(C, p); o = madd(o, u, -dot(o, u)); q = madd(q, o, W[j] * D.pinch); } if (D.lift) q = madd(q, N, W[j] * D.lift * r); go(m, i, q, &far); } break;
    case ROTATE: for (i32 j = 0; j < n; j++) { u32 i = I[j]; if (D.flags & F_BEFORE) touch(m, i); V p = D.flags & F_BEFORE ? at(m->op, i) : at(m->p, i), o = sub(p, C); f32 t = D.turn * W[j], c = js_cos(t), z = js_sin(t); V q = add(add(mul(o, c), mul(cross(N, o), z)), mul(N, dot(N, o) * (1 - c))); go(m, i, add(C, q), &far); } break;
    case SCALE: for (i32 j = 0; j < n; j++) { u32 i = I[j]; touch(m, i); V p = at(m->op, i); go(m, i, madd(p, sub(p, C), W[j] * D.power), &far); } break;
    case MORPH: if (m->mo) for (i32 j = 0; j < n; j++) { u32 i = I[j]; go(m, i, mix(at(m->p, i), at(m->mo, i), low(1, W[j] * D.power)), &far); } break;
    case NUDGE: for (i32 j = 0; j < n; j++) { u32 i = I[j]; V b = D.by, w = at(m->n, i); b = madd(b, w, -dot(b, w)); go(m, i, madd(at(m->p, i), b, W[j]), &far); } break;
    case BLOB: for (i32 j = 0; j < n; j++) { u32 i = I[j]; V p = at(m->p, i), o = unit(madd(sub(p, C), N, r * 0.6f)); go(m, i, madd(p, o, W[j] * a), &far); } break;
    case ROUGH: for (i32 j = 0; j < n; j++) { u32 i = I[j]; V p = at(m->p, i); f32 g = D.grain / r; f32 h = noise3(p.x * g + D.seed, p.y * g, p.z * g); go(m, i, madd(p, at(m->n, i), W[j] * a * h), &far); } break;
    case ELASTIC: for (i32 j = 0; j < n; j++) { u32 i = I[j]; touch(m, i); go(m, i, madd(at(m->p, i), at(m->on, i), W[j] * a), &far); } break;
  }
  loosen(m, far);
}
/* Colours the points of a set. One stroke never paints more than its own strength, however slowly it goes, unless it builds up. */
static f32 *pay = NULL; static i32 payn = 0; static u32 paid = 0; static Mesh *payer = NULL;
void OUT(paint)(Mesh *m, i32 set, i32 what) {
  Set *s = &S[set]; if (payn < m->cv) { release(pay); payn = m->cv; pay = ZERO(f32, payn); } if (payer != m || paid != m->stroke) { payer = m; paid = m->stroke; memset(pay, 0, m->nv * 4); }
  for (i32 j = 0; j < s->n; j++) { u32 i = s->I[j]; f32 w = hold(mag(s->W[j]) * D.rgb, 0, 1); if (w <= 0) continue; touch(m, i); u8 *c = m->c + i * 4, *o = m->oc + i * 4; if (D.flags & F_KEEP) { o = c; } else { if (w <= pay[i]) continue; pay[i] = w; }
    if (what == 0) { c[0] = (u8)(o[0] + (D.cr - o[0]) * w + 0.5f); c[1] = (u8)(o[1] + (D.cg - o[1]) * w + 0.5f); c[2] = (u8)(o[2] + (D.cb - o[2]) * w + 0.5f); }
    else if (what == 1) { f32 q = o[3] + w * 255; c[3] = (u8)high(c[3], low(q, 255)); } else if (what == 2) { f32 q = o[3] - w * 255; c[3] = (u8)low(c[3], high(q, 0)); }
    else if (what == 3) { /* softens colours */ f32 r = 0, g = 0, b = 0, n = 0; ROUND(m, i, k) { const u8 *q = m->c + after(m, k) * 4; r += q[0]; g += q[1]; b += q[2]; n++; } if (n) { c[0] = (u8)(c[0] + (r / n - c[0]) * w + 0.5f); c[1] = (u8)(c[1] + (g / n - c[1]) * w + 0.5f); c[2] = (u8)(c[2] + (b / n - c[2]) * w + 0.5f); } }
    else if (what == 4 && m->mt) m->mt[i] = (u8)D.mat; m->vd[i >> PSHIFT] |= 2; }
}
/* Softens or sharpens the mask of a set. */
void OUT(paint_mask)(Mesh *m, i32 set, f32 by) { Set *s = &S[set]; V *q = room(s->n); for (i32 j = 0; j < s->n; j++) { u32 i = s->I[j]; f32 a = 0, n = 0; ROUND(m, i, c) { a += m->c[after(m, c) * 4 + 3] + m->c[before(m, c) * 4 + 3]; n += 2; } q[j].x = n ? m->c[i * 4 + 3] + (a / n - m->c[i * 4 + 3]) * hold(mag(s->W[j]), 0, 1) * by : m->c[i * 4 + 3]; } for (i32 j = 0; j < s->n; j++) { u32 i = s->I[j]; touch(m, i); m->c[i * 4 + 3] = (u8)hold(q[j].x + 0.5f, 0, 255); m->vd[i >> PSHIFT] |= 2; } }

/* Smooth noise without a repeat, from -1 to 1. */
IN f32 lattice(i32 x, i32 y, i32 z) { u32 h = (u32)x * 374761393u + (u32)y * 668265263u + (u32)z * 2147483647u; h = (h ^ (h >> 13)) * 1274126177u; return ((h ^ (h >> 16)) & 0xffff) / 32767.5f - 1; }
f32 noise3(f32 x, f32 y, f32 z) { f32 X = down(x), Y = down(y), Z = down(z); i32 i = (i32)X, j = (i32)Y, k = (i32)Z; f32 a = soft(x - X), b = soft(y - Y), c = soft(z - Z);
#define L_(p, q, w) lattice(i + p, j + q, k + w)
  f32 u = L_(0, 0, 0) * (1 - a) + L_(1, 0, 0) * a, w = L_(0, 1, 0) * (1 - a) + L_(1, 1, 0) * a, e = L_(0, 0, 1) * (1 - a) + L_(1, 0, 1) * a, f = L_(0, 1, 1) * (1 - a) + L_(1, 1, 1) * a; return (u * (1 - b) + w * b) * (1 - c) + (e * (1 - b) + f * b) * c; }
