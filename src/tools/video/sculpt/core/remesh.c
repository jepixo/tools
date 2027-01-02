/* Makes one even skin out of whatever is there: lines run through the form along all three axes, and what is inside is told from how often they enter and leave. Forms that overlap become one, and one can be cut out of another. */
#include "base.h"
typedef struct { f32 x; u32 tri; } Hit; /* tri: number of the triangle times 8, 4: enters */
typedef struct { u32 *from; Hit *h; i32 n0, n1; } Lines;
typedef struct { V a, b, c; u32 who, face; } Tri;
static Tri *T = NULL; static i32 tn = 0;
IN f32 part(V a, i32 k) { return k == 0 ? a.x : k == 1 ? a.y : a.z; }
/* Which side of an edge a point is on. Both faces at the edge get the same answer, so that no line slips through between them. */
IN i32 side(f64 ax, f64 ay, f64 bx, f64 by, f64 x, f64 y) { i32 sw = ax > bx || (ax == bx && ay > by); if (sw) { f64 t = ax; ax = bx; bx = t; t = ay; ay = by; by = t; } i32 s = (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0; return sw ? !s : s; }
static void lines(Lines *L, i32 axis, V o, f32 h, i32 n0, i32 n1) {
  i32 u = (axis + 1) % 3, w = (axis + 2) % 3; u32 *cnt = ZERO(u32, n0 * n1 + 2); f64 ou = part(o, u), ow = part(o, w); L->n0 = n0; L->n1 = n1;
  for (i32 pass = 0; pass < 2; pass++) {
    if (pass) { u32 s = 0; for (i32 i = 0; i <= n0 * n1; i++) { u32 c = cnt[i]; cnt[i] = s; s += c; } L->h = NEW(Hit, s + 1); }
    for (i32 t = 0; t < tn; t++) {
      V p[3] = {T[t].a, T[t].b, T[t].c}; f64 a0 = part(p[0], u), a1 = part(p[0], w), b0 = part(p[1], u), b1 = part(p[1], w), c0 = part(p[2], u), c1 = part(p[2], w); f64 area = (b0 - a0) * (c1 - a1) - (b1 - a1) * (c0 - a0); if (area == 0) continue;
      f64 l0 = a0 < b0 ? a0 : b0, l1 = a1 < b1 ? a1 : b1, m0 = a0 > b0 ? a0 : b0, m1 = a1 > b1 ? a1 : b1; if (c0 < l0) l0 = c0; if (c1 < l1) l1 = c1; if (c0 > m0) m0 = c0; if (c1 > m1) m1 = c1;
      i32 i0 = highi(0, (i32)((l0 - ou) / h)), i1 = lowi(n0 - 1, (i32)((m0 - ou) / h) + 1), j0 = highi(0, (i32)((l1 - ow) / h)), j1 = lowi(n1 - 1, (i32)((m1 - ow) / h) + 1);
      for (i32 j = j0; j <= j1; j++) { f64 y = ow + (f64)j * h; for (i32 i = i0; i <= i1; i++) { f64 x = ou + (f64)i * h; i32 s0 = side(a0, a1, b0, b1, x, y), s1 = side(b0, b1, c0, c1, x, y); if (s0 != s1) continue; if (side(c0, c1, a0, a1, x, y) != s0) continue; if (s0 != (area > 0)) continue; u32 at_ = j * n0 + i; if (!pass) { cnt[at_]++; continue; }
          f64 e0 = ((b0 - x) * (c1 - y) - (b1 - y) * (c0 - x)) / area, e1 = ((c0 - x) * (a1 - y) - (c1 - y) * (a0 - x)) / area; f32 d = (f32)(part(p[0], axis) * e0 + part(p[1], axis) * e1 + part(p[2], axis) * (1 - e0 - e1)); Hit *q = L->h + cnt[at_]++; q->x = (d - part(o, axis)) / h; q->tri = (u32)t * 8 | (area > 0 ? 0 : 4); } }
    }
  }
  /* The starts moved on while filling. */
  for (i32 i = n0 * n1; i > 0; i--) cnt[i] = cnt[i - 1]; cnt[0] = 0; L->from = cnt;
  for (i32 i = 0; i < n0 * n1; i++) { u32 a = cnt[i], b = cnt[i + 1]; for (u32 j = a + 1; j < b; j++) { Hit q = L->h[j]; u32 k = j; while (k > a && L->h[k - 1].x > q.x) { L->h[k] = L->h[k - 1]; k--; } L->h[k] = q; } }
}
static u8 ops[64]; static i32 opn = 0;
/* Whether a place is inside, from how deep it is in each of the forms: added, taken away, or only what both hold. */
IN i32 inside(const i32 *deep) { i32 in = 0; for (i32 k = 0; k < opn; k++) { i32 a = deep[k] != 0; if (ops[k] == 0) in |= a; else if (ops[k] == 1) in &= !a; else in &= a; } return in; }
/* Keeps from each line only where it goes in or comes out of the whole. */
static void merged(Lines *L) {
  u32 w = 0; i32 deep[64]; for (i32 l = 0; l < L->n0 * L->n1; l++) { u32 a = L->from[l], b = L->from[l + 1]; L->from[l] = w; i32 in = 0; for (i32 k = 0; k < opn; k++) deep[k] = 0; for (u32 j = a; j < b; j++) { Hit q = L->h[j]; i32 who = T[q.tri >> 3].who; deep[who] += q.tri & 4 ? 1 : -1; i32 now = inside(deep); if (now != in) { in = now; q.tri = (q.tri & ~4u) | (now ? 4 : 0); L->h[w++] = q; } } if (in) { /* Never came out again: there is a hole in the skin. */ w = L->from[l]; } } L->from[L->n0 * L->n1] = w;
}
/* Where between two neighbours on a line the skin lies. Gives the hit, or nothing. */
IN Hit *between(Lines *L, i32 line, i32 i) { u32 a = L->from[line], b = L->from[line + 1]; Hit *r = NULL; for (; a < b; a++) { f32 x = L->h[a].x; if (x < i) continue; if (x > i + 1) break; r = L->h + a; } return r; }

/* For each of the 256 ways the corners of a cell can be in or out: which edges belong to one piece of the skin. */
static u8 piece[256][12], pieces[256]; static const u8 EA[12] = {0, 2, 4, 6, 0, 1, 4, 5, 0, 1, 2, 3}, EB[12] = {1, 3, 5, 7, 2, 3, 6, 7, 4, 5, 6, 7};
static void tables(void) {
  if (pieces[1]) return; static const u8 FC[6][4] = {{0, 2, 6, 4}, {1, 3, 7, 5}, {0, 1, 5, 4}, {2, 3, 7, 6}, {0, 1, 3, 2}, {4, 5, 7, 6}}; i32 eo[8][8]; for (i32 e = 0; e < 12; e++) eo[EA[e]][EB[e]] = eo[EB[e]][EA[e]] = e;
  for (i32 c = 0; c < 256; c++) { u8 p[12]; for (i32 e = 0; e < 12; e++) p[e] = ((c >> EA[e]) ^ (c >> EB[e])) & 1 ? e : 255; for (i32 f = 0; f < 6; f++) { i32 s[4], x[4], n = 0; for (i32 k = 0; k < 4; k++) { s[k] = (c >> FC[f][k]) & 1; } for (i32 k = 0; k < 4; k++) if (s[k] != s[(k + 1) & 3]) { x[n++] = k; } if (!n) continue; i32 pr[2][2], np = 0; if (n == 2) { pr[np][0] = x[0]; pr[np++][1] = x[1]; } else for (i32 k = 0; k < 4; k++) if (s[k]) { pr[np][0] = k; pr[np++][1] = (k + 3) & 3; }
      for (i32 z = 0; z < np; z++) { i32 a = eo[FC[f][pr[z][0]]][FC[f][(pr[z][0] + 1) & 3]], b = eo[FC[f][pr[z][1]]][FC[f][(pr[z][1] + 1) & 3]]; u8 pa = p[a], pb = p[b]; if (pa != pb) for (i32 e = 0; e < 12; e++) if (p[e] == pb) p[e] = pa; } }
    i32 n = 0; u8 name[12]; memset(name, 255, 12); for (i32 e = 0; e < 12; e++) { if (p[e] == 255) { piece[c][e] = 0; continue; } if (name[p[e]] == 255) name[p[e]] = n++; piece[c][e] = name[p[e]]; } pieces[c] = n; }
}
static Mesh *src[64]; static f32 mats[64][12]; static i32 srcn = 0;
void OUT(remesh_begin)(void) { srcn = opn = 0; tn = 0; }
/* `how`: 0 added, 1 cut out, 2 only what both hold. `only`: 1 leaves hidden faces out. */
void OUT(remesh_with)(Mesh *m, const f32 *t, i32 how) { if (srcn == 64) return; src[srcn] = m; memcpy(mats[srcn], t, 48); ops[srcn] = how; srcn++; opn++; tn += m->nf * 2; }
/* `res` is how many cells the longest side has. Gives a mesh of squares; its points take the colour of what was there, its faces the group. */
Mesh *OUT(remesh)(i32 res, i32 pad, f32 cell) {
  T = NEW(Tri, tn + 1); tn = 0; V lo = v(1e30f, 1e30f, 1e30f), hi = v(-1e30f, -1e30f, -1e30f);
  for (i32 k = 0; k < srcn; k++) { Mesh *m = src[k]; for (i32 f = 0; f < m->nf; f++) { const u32 *q = m->f + f * 4; if (q[0] == NONE) continue; V p[4]; for (i32 e = 0, z = many(m, f); e < z; e++) { p[e] = turned(mats[k], at(m->p, q[e])); if (ops[k] == 0) { lo = v(low(lo.x, p[e].x), low(lo.y, p[e].y), low(lo.z, p[e].z)); hi = v(high(hi.x, p[e].x), high(hi.y, p[e].y), high(hi.z, p[e].z)); } } T[tn++] = (Tri){p[0], p[1], p[2], k, f}; if (q[3] != NONE) T[tn++] = (Tri){p[0], p[2], p[3], k, f}; } }
  if (!tn) { release(T); T = NULL; return NULL; } V d = sub(hi, lo); f32 big = high(high(d.x, d.y), d.z), h = cell > 0 ? cell : big / res; if (big / h > 1500) h = big / 1500; V o = v(lo.x - h * 1.5013f, lo.y - h * 1.5017f, lo.z - h * 1.5019f); i32 nx = (i32)(d.x / h) + 5, ny = (i32)(d.y / h) + 5, nz = (i32)(d.z / h) + 5; (void)pad;
  Lines X, Y, Z; lines(&X, 0, o, h, ny, nz); merged(&X); lines(&Y, 1, o, h, nz, nx); merged(&Y); lines(&Z, 2, o, h, nx, ny); merged(&Z); tables();
  /* Two layers of points in or out, and of the cells between them. */
  i32 row = nx, lay = nx * ny; u8 *in0 = ZERO(u8, lay), *in1 = ZERO(u8, lay), *cf0 = ZERO(u8, lay), *cf1 = ZERO(u8, lay); u32 *id0 = NEW(u32, lay), *id1 = NEW(u32, lay); i32 vc = 65536, fc = 65536, nv = 0, nf = 0; f32 *P = NEW(f32, vc * 3); u32 *C = NEW(u32, vc), *F = NEW(u32, fc * 4); u16 *G = NEW(u16, fc);
  for (i32 k = 0; k < nz; k++) {
    u8 *t = in0; in0 = in1; in1 = t; memset(in1, 0, lay); for (i32 j = 0; j < ny; j++) { i32 l = k * ny + j; for (u32 a = X.from[l]; a + 1 < X.from[l + 1]; a += 2) { i32 e = lowi(nx - 1, (i32)down(X.h[a + 1].x)); for (i32 i = highi(0, (i32)down(X.h[a].x) + 1); i <= e; i++) in1[j * row + i] = 1; } }
    if (!k) continue; i32 z0 = k - 1; t = cf0; cf0 = cf1; cf1 = t; u32 *u = id0; id0 = id1; id1 = u;
    for (i32 j = 0; j + 1 < ny; j++) for (i32 i = 0; i + 1 < nx; i++) {
      i32 c = j * row + i; const u8 *a = in0 + c, *b = in1 + c; i32 cfg = a[0] | a[1] << 1 | a[row] << 2 | a[row + 1] << 3 | b[0] << 4 | b[1] << 5 | b[row] << 6 | b[row + 1] << 7; cf1[c] = cfg; if (cfg == 0 || cfg == 255) continue; i32 np = pieces[cfg]; if (nv + np > vc) { i32 w = vc + vc / 2; P = widen(P, vc * 12, w * 12); C = widen(C, vc * 4, w * 4); vc = w; } id1[c] = nv;
      V s[4] = {{0, 0, 0}, {0, 0, 0}, {0, 0, 0}, {0, 0, 0}}; f32 n[4] = {0, 0, 0, 0}, col[4][4]; memset(col, 0, sizeof col);
      for (i32 e = 0; e < 12; e++) { if (!(((cfg >> EA[e]) ^ (cfg >> EB[e])) & 1)) continue; i32 q = piece[cfg][e], ax = e >> 2, x = i + (EA[e] & 1), y = j + (EA[e] >> 1 & 1), z = z0 + (EA[e] >> 2); Hit *g = ax == 0 ? between(&X, z * ny + y, x) : ax == 1 ? between(&Y, x * nz + z, y) : between(&Z, y * nx + x, z); f32 at_ = g ? g->x : (ax == 0 ? x : ax == 1 ? y : z) + 0.5f; V r = v(x, y, z); if (ax == 0) r.x = at_; else if (ax == 1) r.y = at_; else r.z = at_; s[q] = add(s[q], r); n[q]++;
        if (g) { const Tri *w = T + (g->tri >> 3); const Mesh *m = src[w->who]; const u32 *vq = m->f + w->face * 4; V p = v(o.x + r.x * h, o.y + r.y * h, o.z + r.z * h); f32 sum = 0, cc[4] = {0, 0, 0, 0}; for (i32 zz = 0; zz < 4; zz++) if (vq[zz] != NONE) { V pv = turned(mats[w->who], at(m->p, vq[zz])); f32 k2 = 1 / (len2(sub(pv, p)) + h * h * 1e-4f); sum += k2; for (i32 y2 = 0; y2 < 4; y2++) cc[y2] += m->c[vq[zz] * 4 + y2] * k2; } for (i32 y2 = 0; y2 < 4; y2++) col[q][y2] += cc[y2] / sum; col[q][3] += 0; } else { col[q][0] += 255; col[q][1] += 255; col[q][2] += 255; } }
      for (i32 q = 0; q < np; q++) { V r = mul(s[q], h / n[q]); put(P, nv, v(o.x + r.x, o.y + r.y, o.z + r.z)); C[nv] = (u32)(col[q][0] / n[q] + 0.5f) | (u32)(col[q][1] / n[q] + 0.5f) << 8 | (u32)(col[q][2] / n[q] + 0.5f) << 16 | (u32)(col[q][3] / n[q] + 0.5f) << 24; nv++; }
    }
    /* A square across every step from in to out. */
    if (nf + lay * 3 / 8 + 64 > fc) { }
#define FACE_(a, b, c, d, in_, hit) { if (nf == fc) { i32 w = fc + fc / 2; F = widen(F, fc * 16, w * 16); G = widen(G, fc * 2, w * 2); fc = w; } u32 *q = F + nf * 4; if (in_) { q[0] = a; q[1] = b; q[2] = c; q[3] = d; } else { q[0] = d; q[1] = c; q[2] = b; q[3] = a; } Hit *g_ = hit; G[nf] = g_ ? src[T[g_->tri >> 3].who]->g[T[g_->tri >> 3].face] : 0; nf++; }
    for (i32 j = 1; j + 1 < ny; j++) for (i32 i = 1; i + 1 < nx; i++) {
      i32 c = j * row + i; u8 a = in0[c];
#define ID0(cc, e) (id0[cc] + piece[cf0[cc]][e])
#define ID1(cc, e) (id1[cc] + piece[cf1[cc]][e])
      if (k > 1) { u8 bx = in0[c + 1]; if (a != bx) FACE_(ID0(c - row, 3), ID0(c, 2), ID1(c, 0), ID1(c - row, 1), a, between(&X, z0 * ny + j, i)) u8 by = in0[c + row]; if (a != by) FACE_(ID0(c - 1, 7), ID1(c - 1, 5), ID1(c, 4), ID0(c, 6), a, between(&Y, i * nz + z0, j)) }
      u8 bz = in1[c]; if (a != bz) FACE_(ID1(c - row - 1, 11), ID1(c - row, 10), ID1(c, 8), ID1(c - 1, 9), a, between(&Z, j * nx + i, z0))
    }
  }
  release(in0); release(in1); release(cf0); release(cf1); release(id0); release(id1); release(X.from); release(X.h); release(Y.from); release(Y.h); release(Z.from); release(Z.h); release(T); T = NULL; if (!nf) { release(P); release(C); release(F); release(G); return NULL; }
  Mesh *m = mesh_new(nv, nf); memcpy(m->p, P, nv * 12); memcpy(m->c, C, nv * 4); memcpy(m->f, F, nf * 16); memcpy(m->g, G, nf * 2); release(P); release(C); release(F); release(G); mesh_ready(m, 1); return m;
}
/* Lets the squares spread evenly over the skin, without leaving it. `to` keeps them on a form. */
void OUT(even_out)(Mesh *m, i32 times, f32 by, Mesh *to) { V *q = NEW(V, m->nv); for (i32 t = 0; t < times; t++) { for (i32 i = 0; i < m->nv; i++) { V p = at(m->p, i), d = sub(ringof(m, i, m->p), p), n = at(m->n, i); q[i] = madd(p, madd(d, n, -dot(d, n)), by); } i32 last = -1; for (i32 i = 0; i < m->nv; i++) { V p = q[i]; if (to) { Near r = nearest(to, p, 1e30f, last); if (r.f >= 0) { p = r.q; last = r.f; } } put(m->p, i, p); } mesh_ways(m); } release(q); mesh_boxes(m); }
/* A mean over the whole mesh: 0 keeps nothing, and with `back` it swells again after each round so that it does not shrink (Taubin). */
void OUT(smooth_all)(Mesh *m, i32 times, f32 by, i32 back, i32 masked, i32 borders) {
  V *q = NEW(V, m->nv); u8 *hold_ = ZERO(u8, m->nv); if (borders) for (i32 i = 0; i < m->nv; i++) { u32 a = m->vh[i]; if (a == NONE) continue; ROUND(m, i, c) if (m->g[c >> 2] != m->g[a >> 2]) hold_[i] = 1; }
  for (i32 t = 0; t < times * (back ? 2 : 1); t++) { f32 k = back && t & 1 ? -by * 1.04f : by; for (i32 i = 0; i < m->nv; i++) { V p = at(m->p, i); f32 w = masked ? (255 - m->c[i * 4 + 3]) / 255.f : 1; q[i] = w > 0 && !hold_[i] ? madd(p, sub(ringof(m, i, m->p), p), k * w) : p; } for (i32 i = 0; i < m->nv; i++) put(m->p, i, q[i]); }
  release(q); release(hold_); mesh_ways(m); mesh_boxes(m); mesh_all(m, 1);
}
