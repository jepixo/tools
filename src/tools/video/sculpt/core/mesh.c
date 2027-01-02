/* The mesh: making it, who is next to whom, normals, boxes, and finding what a ray meets. */
#include "base.h"

Mesh *OUT(mesh_new)(i32 nv, i32 nf) {
  Mesh *m = ZERO(Mesh, 1); m->nv = nv; m->nf = nf; m->cv = highi(nv, 16); m->cf = (highi(nf, 1) + BLOCK - 1) & ~(BLOCK - 1); m->nb = m->cf >> BSHIFT;
  m->p = ZERO(f32, m->cv * 3); m->n = ZERO(f32, m->cv * 3); m->gn = ZERO(u32, m->cv); m->c = NEW(u8, m->cv * 4); m->f = NEW(u32, m->cf * 4); memset(m->f, 255, m->cf * 16); m->fn = ZERO(f32, m->cf * 3); m->g = ZERO(u16, m->cf); m->fl = ZERO(u8, m->cf);
  for (i32 i = 0; i < m->cv; i++) ((u32 *)m->c)[i] = 0x00ffffffu;
  m->vh = NEW(u32, m->cv); m->cn = NEW(u32, m->cf * 4); m->box = ZERO(f32, m->nb * 6); m->bd = ZERO(u8, m->nb); m->vd = ZERO(u8, (m->cv >> PSHIFT) + 1); m->vs = ZERO(u32, m->cv); m->fs = ZERO(u32, m->cf); m->ts = ZERO(u32, m->cv); m->tv = NEW(u32, m->cv); m->tt = 1; m->free = -1; return m;
}
static void nohistory(Mesh *m) { release(m->op); release(m->on); release(m->oc); release(m->lay); release(m->os); release(m->hit); m->op = m->on = m->lay = NULL; m->oc = NULL; m->os = m->hit = NULL; m->nhit = 0; }
void nonear(Mesh *m) { release(m->hb); m->hb = NULL; m->hn = 0; }
void OUT(mesh_free)(Mesh *m) { if (!m) return; nohistory(m); nonear(m); void *l[] = {m->p, m->n, m->gn, m->c, m->f, m->fn, m->g, m->fl, m->uv, m->cr, m->mt, m->vh, m->cn, m->box, m->bd, m->vd, m->vs, m->fs, m->ts, m->tv, m->mo, m->dt, m->c0, m->fv, m->bp, m->bl, m->cone, m}; for (u32 i = 0; i < sizeof(l) / 4; i++) release(l[i]); }
/* Room for more points and faces, as many as asked and some to spare. */
void OUT(mesh_room)(Mesh *m, i32 nv, i32 nf) {
  m->own = 0;
  if (nv > m->cv) {
    i32 had = m->cv, c = highi(nv, had + had / 2 + 1024); m->cv = c;
#define V_(x, T, k) if (m->x) m->x = widen(m->x, had * (k) * sizeof(T), c * (k) * sizeof(T))
    V_(p, f32, 3); V_(n, f32, 3); V_(gn, u32, 1); V_(c, u8, 4); V_(mt, u8, 1); V_(vh, u32, 1); V_(vs, u32, 1); V_(ts, u32, 1); V_(tv, u32, 1); V_(mo, f32, 3); V_(op, f32, 3); V_(on, f32, 3); V_(oc, u8, 4); V_(lay, f32, 1); V_(os, u32, 1); V_(hit, u32, 1);
    i32 a = (had >> PSHIFT) + 1, b = (c >> PSHIFT) + 1; m->vd = widen(m->vd, a, b); memset(m->vd + a, 3, b - a); memset(m->vs + had, 0, (c - had) * 4); memset(m->ts + had, 0, (c - had) * 4); if (m->os) memset(m->os + had, 0, (c - had) * 4); if (m->mt) memset(m->mt + had, 0, c - had); if (m->mo) memset(m->mo + had * 3, 0, (c - had) * 12);
  }
  if (nf > m->cf) {
    i32 had = m->cf, c = (highi(nf, had + had / 2 + BLOCK * 4) + BLOCK - 1) & ~(BLOCK - 1), b0 = had >> BSHIFT, b1 = c >> BSHIFT; m->cf = c;
    V_(f, u32, 4); V_(fn, f32, 3); V_(g, u16, 1); V_(fl, u8, 1); V_(uv, f32, 8); V_(cr, u8, 4); V_(cn, u32, 4); V_(fs, u32, 1); memset(m->f + had * 4, 255, (c - had) * 16); memset(m->fs + had, 0, (c - had) * 4); memset(m->g + had, 0, (c - had) * 2); memset(m->fl + had, 0, c - had); if (m->uv) memset(m->uv + had * 8, 0, (c - had) * 32); if (m->cr) memset(m->cr + had * 4, 0, (c - had) * 4);
    m->box = widen(m->box, b0 * 24, b1 * 24); m->bd = widen(m->bd, b0, b1); memset(m->bd + b0, 0, b1 - b0);
  }
}
/* Lists the points of each block once, so that a brush looks at none of them twice. What is hidden is left out. */
void owners(Mesh *m) {
  release(m->bp); release(m->bl); m->bp = NEW(u32, m->nb + 1); m->bl = NEW(u32, m->nv + 4); u32 t = ++m->tick, n = 0; for (i32 b = 0; b < m->nb; b++) { m->bp[b] = n; for (i32 f = b << BSHIFT, e = lowi(f + BLOCK, m->nf); f < e; f++) { const u32 *q = m->f + f * 4; if (q[0] == NONE || m->fl[f] & HIDDEN) continue; for (i32 k = 0; k < 4; k++) { u32 i = q[k]; if (i == NONE || m->vs[i] == t) continue; m->vs[i] = t; m->bl[n++] = i; } } } m->bp[m->nb] = n; m->own = 1;
}
/* Who has which corners. */
void OUT(mesh_links)(Mesh *m) {
  m->own = m->cones = 0; memset(m->vh, 255, m->nv * 4); m->live = 0; m->holes = 0;
  for (i32 f = m->nf - 1; f >= 0; f--) { u32 *q = m->f + f * 4; if (q[0] == NONE) { m->holes++; continue; } m->live++; for (i32 k = q[3] == NONE ? 2 : 3; k >= 0; k--) { u32 c = f * 4 + k, i = q[k]; if (m->vh[i] == NONE) { m->cn[c] = c; } else { u32 h = m->vh[i]; m->cn[c] = m->cn[h]; m->cn[h] = c; } m->vh[i] = c; } }
}
IN V wayround(const Mesh *m, u32 i) { V s = v(0, 0, 0); ROUND(m, i, c) { u32 f = c >> 2; s = add(s, at(m->fn, f)); } return unit(s); }
IN void wayput(Mesh *m, u32 i) { V n = wayround(m, i); put(m->n, i, n); m->gn[i] = packed(n); }
void OUT(mesh_ways)(Mesh *m) {
  m->cones = 0;   for (i32 f = 0; f < m->nf; f++) if (m->f[f * 4] != NONE) put(m->fn, f, faceway(m, f));
  memset(m->n, 0, m->nv * 12); for (i32 f = 0; f < m->nf; f++) { const u32 *q = m->f + f * 4; if (q[0] == NONE) continue; V w = at(m->fn, f); for (i32 k = 0, e = q[3] == NONE ? 3 : 4; k < e; k++) put(m->n, q[k], add(at(m->n, q[k]), w)); }
  for (i32 i = 0; i < m->nv; i++) { V n = unit(at(m->n, i)); put(m->n, i, n); m->gn[i] = packed(n); }
}
static void boxed(Mesh *m, i32 b) {
  v128_t lo = wasm_f32x4_splat(1e30f), hi = wasm_f32x4_splat(-1e30f); const u32 *q = m->f + (b << BSHIFT) * 4;
  for (i32 i = 0, e = lowi(BLOCK, m->nf - (b << BSHIFT)); i < e; i++, q += 4) { if (q[0] == NONE) continue; for (i32 k = 0; k < 4; k++) { if (q[k] == NONE) continue; const f32 *p = m->p + q[k] * 3; v128_t x = wasm_f32x4_make(p[0], p[1], p[2], 0); lo = wasm_f32x4_pmin(lo, x); hi = wasm_f32x4_pmax(hi, x); } }
  f32 *o = m->box + b * 6; o[0] = wasm_f32x4_extract_lane(lo, 0); o[1] = wasm_f32x4_extract_lane(lo, 1); o[2] = wasm_f32x4_extract_lane(lo, 2); o[3] = wasm_f32x4_extract_lane(hi, 0); o[4] = wasm_f32x4_extract_lane(hi, 1); o[5] = wasm_f32x4_extract_lane(hi, 2);
}
void OUT(mesh_boxes)(Mesh *m) { m->nb = (m->nf + BLOCK - 1) >> BSHIFT; for (i32 b = 0; b < m->nb; b++) { boxed(m, b); m->bd[b] &= ~1; } nonear(m); }
/* Everything of a kind has to go to the graphics card again. For points 1 and 2, for faces 2 and 4 times 16. */
void OUT(mesh_all)(Mesh *m, i32 what) { if (what & 32) m->own = 0; for (i32 i = 0; i <= m->nv >> PSHIFT; i++) m->vd[i] |= what & 3; for (i32 b = 0; b < m->nb; b++) m->bd[b] |= (what >> 4) & 6; }

/* Puts faces that are close together next to each other, and points too, so that a brush touches little memory. */
static u32 spread(u32 x) { x &= 1023; x = (x | x << 16) & 0x030000ff; x = (x | x << 8) & 0x0300f00f; x = (x | x << 4) & 0x030c30c3; return (x | x << 2) & 0x09249249; }
static void sorted(Mesh *m) {
  i32 nf = m->nf, n = 0; V a = v(1e30f, 1e30f, 1e30f), b = v(-1e30f, -1e30f, -1e30f); for (i32 i = 0; i < m->nv; i++) { V p = at(m->p, i); a = v(low(a.x, p.x), low(a.y, p.y), low(a.z, p.z)); b = v(high(b.x, p.x), high(b.y, p.y), high(b.z, p.z)); }
  f32 k = 1023.f / high(1e-20f, high(high(b.x - a.x, b.y - a.y), b.z - a.z)); u32 *key = NEW(u32, nf), *ord = NEW(u32, nf), *key2 = NEW(u32, nf), *ord2 = NEW(u32, nf);
  for (i32 f = 0; f < nf; f++) { if (m->f[f * 4] == NONE) continue; V h = mul(sub(faceheart(m, f), a), k); key[n] = spread((u32)h.x) | spread((u32)h.y) << 1 | spread((u32)h.z) << 2; ord[n++] = f; }
  for (i32 s = 0; s < 30; s += 10) { u32 cnt[1024]; memset(cnt, 0, sizeof cnt); for (i32 i = 0; i < n; i++) cnt[(key[i] >> s) & 1023]++; u32 sum = 0; for (i32 i = 0; i < 1024; i++) { u32 c = cnt[i]; cnt[i] = sum; sum += c; } for (i32 i = 0; i < n; i++) { u32 j = cnt[(key[i] >> s) & 1023]++; key2[j] = key[i]; ord2[j] = ord[i]; } u32 *t = key; key = key2; key2 = t; t = ord; ord = ord2; ord2 = t; }
  release(key); release(key2); release(ord2);
  u32 *to = NEW(u32, m->cv), nv = 0; memset(to, 255, m->cv * 4); u32 *f2 = NEW(u32, m->cf * 4); memset(f2, 255, m->cf * 16); u16 *g2 = ZERO(u16, m->cf); u8 *l2 = ZERO(u8, m->cf); f32 *uv2 = m->uv ? ZERO(f32, m->cf * 8) : NULL; u8 *cr2 = m->cr ? ZERO(u8, m->cf * 4) : NULL;
  for (i32 j = 0; j < n; j++) { u32 f = ord[j]; for (i32 q = 0; q < 4; q++) { u32 i = m->f[f * 4 + q]; if (i == NONE) continue; if (to[i] == NONE) to[i] = nv++; f2[j * 4 + q] = to[i]; } g2[j] = m->g[f]; l2[j] = m->fl[f]; if (uv2) memcpy(uv2 + j * 8, m->uv + f * 8, 32); if (cr2) memcpy(cr2 + j * 4, m->cr + f * 4, 4); }
  release(m->f); release(m->g); release(m->fl); release(m->uv); release(m->cr); m->f = f2; m->g = g2; m->fl = l2; m->uv = uv2; m->cr = cr2; m->nf = n;
#define GO_(x, T, w) if (m->x) { T *t = NEW(T, m->cv * (w)); for (i32 i = 0; i < m->nv; i++) if (to[i] != NONE) for (i32 q = 0; q < (w); q++) t[to[i] * (w) + q] = m->x[i * (w) + q]; release(m->x); m->x = t; }
  GO_(p, f32, 3) GO_(mo, f32, 3) GO_(mt, u8, 1) { u32 *t = NEW(u32, m->cv), *c = (u32 *)m->c; for (i32 i = 0; i < m->cv; i++) t[i] = 0x00ffffffu; for (i32 i = 0; i < m->nv; i++) if (to[i] != NONE) t[to[i]] = c[i]; release(m->c); m->c = (u8 *)t; }
  m->nv = nv; release(to); release(ord); nohistory(m);
}
/* After the page has filled in places and faces. */
void OUT(mesh_ready)(Mesh *m, i32 sort) { if (sort) sorted(m); mesh_links(m); mesh_ways(m); mesh_boxes(m); m->free = -1; m->nfv = 0; m->ntv = 0; m->tt++; mesh_all(m, 3 | 96); }

/* ---------- a stroke ---------- */
void OUT(stroke_begin)(Mesh *m) { if (!m->op) { m->op = NEW(f32, m->cv * 3); m->on = NEW(f32, m->cv * 3); m->oc = NEW(u8, m->cv * 4); m->lay = ZERO(f32, m->cv); m->os = ZERO(u32, m->cv); m->hit = NEW(u32, m->cv); m->stroke = 0; } m->stroke++; m->nhit = 0; }
/* Notes how a point was before this stroke changed it. */
void touch(Mesh *m, u32 i) { if (m->os[i] == m->stroke) return; m->os[i] = m->stroke; m->hit[m->nhit++] = i; m->op[i * 3] = m->p[i * 3]; m->op[i * 3 + 1] = m->p[i * 3 + 1]; m->op[i * 3 + 2] = m->p[i * 3 + 2]; m->on[i * 3] = m->n[i * 3]; m->on[i * 3 + 1] = m->n[i * 3 + 1]; m->on[i * 3 + 2] = m->n[i * 3 + 2]; ((u32 *)m->oc)[i] = ((u32 *)m->c)[i]; m->lay[i] = 0; }
void moved(Mesh *m, u32 i) { if (m->ts[i] == m->tt) return; m->ts[i] = m->tt; m->tv[m->ntv++] = i; }
/* Brings normals and boxes up to date with what has moved. */
/* Says that these points are about to change: their form with 1, their colour with 2. */
void OUT(touch_some)(Mesh *m, const u32 *l, i32 n, i32 what) { for (i32 k = 0; k < n; k++) { touch(m, l[k]); if (what & 1) moved(m, l[k]); if (what & 2) m->vd[l[k] >> PSHIFT] |= 2; } }
/* Makes what was added up at these points as long as 1, four at a time, and packs it for the graphics card. */
static void finish(Mesh *m, const u32 *l, i32 n) {
  f32 *N = m->n; u32 *G = m->gn; i32 j = 0; const v128_t one = wasm_f32x4_const_splat(1), least = wasm_f32x4_const_splat(1e-38f), k5 = wasm_f32x4_const_splat(511.f), ten = wasm_i32x4_const_splat(1023);
  for (; j + 4 <= n; j += 4) {
    u32 i0 = l[j], i1 = l[j + 1], i2 = l[j + 2], i3 = l[j + 3]; v128_t a0 = at4(N, i0), a1 = at4(N, i1), a2 = at4(N, i2), a3 = at4(N, i3), p = wasm_i32x4_shuffle(a0, a1, 0, 4, 1, 5), q = wasm_i32x4_shuffle(a2, a3, 0, 4, 1, 5), x = wasm_i32x4_shuffle(p, q, 0, 1, 4, 5), y = wasm_i32x4_shuffle(p, q, 2, 3, 6, 7), z = wasm_i32x4_shuffle(wasm_i32x4_shuffle(a0, a1, 2, 6, 2, 6), wasm_i32x4_shuffle(a2, a3, 2, 6, 2, 6), 0, 1, 4, 5);
    v128_t d = wasm_f32x4_add(wasm_f32x4_add(wasm_f32x4_mul(x, x), wasm_f32x4_mul(y, y)), wasm_f32x4_mul(z, z)), k = wasm_v128_and(wasm_f32x4_div(one, wasm_f32x4_sqrt(wasm_f32x4_pmax(d, least))), wasm_f32x4_gt(d, least)); x = wasm_f32x4_mul(x, k); y = wasm_f32x4_mul(y, k); z = wasm_f32x4_mul(z, k);
    v128_t g = wasm_v128_or(wasm_v128_or(wasm_v128_and(wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_mul(x, k5)), ten), wasm_i32x4_shl(wasm_v128_and(wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_mul(y, k5)), ten), 10)), wasm_i32x4_shl(wasm_v128_and(wasm_i32x4_trunc_sat_f32x4(wasm_f32x4_mul(z, k5)), ten), 20)); wasm_v128_store32_lane(G + i0, g, 0); wasm_v128_store32_lane(G + i1, g, 1); wasm_v128_store32_lane(G + i2, g, 2); wasm_v128_store32_lane(G + i3, g, 3);
    p = wasm_i32x4_shuffle(x, y, 0, 4, 1, 5); q = wasm_i32x4_shuffle(x, y, 2, 6, 3, 7); wasm_v128_store64_lane(N + i0 * 3, p, 0); wasm_v128_store32_lane(N + i0 * 3 + 2, z, 0); wasm_v128_store64_lane(N + i1 * 3, p, 1); wasm_v128_store32_lane(N + i1 * 3 + 2, z, 1); wasm_v128_store64_lane(N + i2 * 3, q, 0); wasm_v128_store32_lane(N + i2 * 3 + 2, z, 2); wasm_v128_store64_lane(N + i3 * 3, q, 1); wasm_v128_store32_lane(N + i3 * 3 + 2, z, 3);
    m->vd[i0 >> PSHIFT] |= 1; m->vd[i1 >> PSHIFT] |= 1; m->vd[i2 >> PSHIFT] |= 1; m->vd[i3 >> PSHIFT] |= 1;
  }
  for (; j < n; j++) { u32 i = l[j]; V w = unit(at(N, i)); put(N, i, w); G[i] = packed(w); m->vd[i >> PSHIFT] |= 1; }
}
static u32 *edge_ = NULL; static i32 edgen = 0;
/* Adds the way of a face to its corners. A point that did not move itself is noted instead: some of its faces are as they were. */
IN i32 spreadway(Mesh *m, const u32 *q, v128_t w, u32 vt, i32 en) { u32 *ts = m->ts, tt = m->tt; f32 *N = m->n; for (i32 e = 0; e < 4; e++) { u32 i = q[e]; if (i == NONE) break; if (ts[i] == tt) put3(N, i, wasm_f32x4_add(at4(N, i), w)); else if (m->vs[i] != vt) { m->vs[i] = vt; edge_[en++] = i; } } return en; }
/* Normals of what has moved. With `near` every face that has to change lies in a block the brush has reached, so those are gone through in order; otherwise one goes round each point. */
static void freshen(Mesh *m, i32 near) {
  i32 n = m->ntv, en = 0; if (edgen < m->cv) { release(edge_); edgen = m->cv; edge_ = NEW(u32, edgen); } u32 *fs = m->fs, *ts = m->ts, tt = m->tt, vt = ++m->tick; const u32 *tv = m->tv; f32 *N = m->n;
  for (i32 j = 0; j < n; j++) { u32 i = tv[j]; N[i * 3] = N[i * 3 + 1] = N[i * 3 + 2] = 0; }
  if (near) { for (i32 b = 0; b < m->nb; b++) { if (!(m->bd[b] & 8)) continue; i32 any = 0; u32 f = b << BSHIFT, e = lowi(f + BLOCK, m->nf); const u32 *q = m->f + f * 4; for (; f < e; f++, q += 4) { if (q[0] == NONE || !((ts[q[0]] == tt) | (ts[q[1]] == tt) | (ts[q[2]] == tt) | (q[3] != NONE && ts[q[3]] == tt))) continue; v128_t w = facefast(m, f); put3(m->fn, f, w); any = 1; en = spreadway(m, q, w, vt, en); } if (any) m->bd[b] |= 17; } }
  else for (i32 j = 0; j < n; j++) { u32 i = tv[j]; ROUND(m, i, c) { u32 f = c >> 2; if (fs[f] == vt) continue; fs[f] = vt; v128_t w = facefast(m, f); put3(m->fn, f, w); m->bd[f >> BSHIFT] |= 17; en = spreadway(m, m->f + f * 4, w, vt, en); } }
  for (i32 j = 0; j < en; j++) { u32 i = edge_[j]; v128_t s = wasm_f32x4_const_splat(0); ROUND(m, i, c) s = wasm_f32x4_add(s, at4(m->fn, c >> 2)); put3(N, i, s); }
  finish(m, tv, n); finish(m, edge_, en); m->ntv = 0; m->tt++; if (m->hb) nonear(m);
}
/* Makes the boxes as small as they can be again. */
void OUT(tighten)(Mesh *m) { for (i32 b = 0; b < m->nb; b++) { if (m->bd[b] & 1) boxed(m, b); m->bd[b] &= ~9; } m->marks = 0; }
void OUT(commit)(Mesh *m) { if (!m->ntv) return; freshen(m, 0); tighten(m); }
/* The same between two marks of a stroke. Boxes may stay a little too large for a while, which changes nothing but how many points are looked at. */
void OUT(commit_mark)(Mesh *m, i32 near) { if (!m->ntv) return; freshen(m, near); if (++m->marks >= 8) tighten(m); else for (i32 b = 0; b < m->nb; b++) m->bd[b] &= ~8; }
/* A form that is only kept, such as another level, needs no room for strokes. */
void OUT(mesh_rest)(Mesh *m) { nohistory(m); nonear(m); release(m->bp); release(m->bl); m->bp = m->bl = NULL; m->own = 0; }
/* A stroke as something that can be taken back: which points, their places, and their colours before it. */
i32 OUT(stroke_many)(Mesh *m) { return m->nhit; }
void OUT(stroke_take)(Mesh *m, u32 *idx, f32 *pos, u32 *col) { for (i32 j = 0; j < m->nhit; j++) { u32 i = m->hit[j]; idx[j] = i; put(pos, j, at(m->op, i)); col[j] = ((u32 *)m->oc)[i]; } }
/* Swaps places and colours with what was kept, so the same piece serves for undo and for redo. */
void OUT(stroke_swap)(Mesh *m, u32 *idx, f32 *pos, u32 *col, i32 n) { for (i32 j = 0; j < n; j++) { u32 i = idx[j]; if (pos) { V a = at(m->p, i); put(m->p, i, at(pos, j)); put(pos, j, a); moved(m, i); } if (col) { u32 c = ((u32 *)m->c)[i]; ((u32 *)m->c)[i] = col[j]; col[j] = c; m->vd[i >> PSHIFT] |= 2; } } commit(m); }

/* Everything as it was before this stroke, which goes on. For strokes that are drawn anew with every move. */
void OUT(stroke_back)(Mesh *m) { for (i32 j = 0; j < m->nhit; j++) { u32 i = m->hit[j]; put(m->p, i, at(m->op, i)); ((u32 *)m->c)[i] = ((u32 *)m->oc)[i]; m->lay[i] = 0; moved(m, i); m->vd[i >> PSHIFT] |= 2; } commit(m); m->stroke++; m->nhit = 0; }

/* ---------- what a ray meets ---------- */
IN f32 raybox(const f32 *b, V o, V i, f32 far) { f32 a1 = (b[0] - o.x) * i.x, a2 = (b[3] - o.x) * i.x, b1 = (b[1] - o.y) * i.y, b2 = (b[4] - o.y) * i.y, c1 = (b[2] - o.z) * i.z, c2 = (b[5] - o.z) * i.z, n = high(high(low(a1, a2), low(b1, b2)), low(c1, c2)), f = low(low(high(a1, a2), high(b1, b2)), high(c1, c2)); return f >= high(n, 0) && n < far ? high(n, 0) : -1; }
/* A triangle counts as a little larger than it is, or a ray could slip through between two and hit the far side. */
IN f32 raytri(V o, V d, V a, V b, V c) { V e = sub(b, a), g = sub(c, a), h = cross(d, g); f32 k = dot(e, h); if (mag(k) < 1e-24f) return -1; f32 q = 1 / k; V s = sub(o, a); f32 u = dot(s, h) * q; if (u < -1e-3f || u > 1.001f) return -1; V r = cross(s, e); f32 w = dot(d, r) * q; if (w < -1e-3f || u + w > 1.001f) return -1; f32 t = dot(g, r) * q; return t > 0 ? t : -1; }
f32 hitout[16];
f32 *OUT(hit_at)(void) { return hitout; }
/* The first face on the way that is not hidden. Gives its number or -1; the place, the smooth normal and the distance are in `hit_at`. */
i32 OUT(ray)(Mesh *m, f32 ox, f32 oy, f32 oz, f32 dx, f32 dy, f32 dz, i32 back) {
  V o = v(ox, oy, oz), d = v(dx, dy, dz), inv = v(1 / (dx ? dx : 1e-20f), 1 / (dy ? dy : 1e-20f), 1 / (dz ? dz : 1e-20f)); f32 best = 1e30f; i32 got = -1; static f32 near_[4096]; static i32 who[4096]; i32 n = 0;
  for (i32 b = 0; b < m->nb; b++) { f32 t = raybox(m->box + b * 6, o, inv, best); if (t < 0) continue; if (n < 4096) { i32 j = n++; while (j > 0 && near_[j - 1] > t) { near_[j] = near_[j - 1]; who[j] = who[j - 1]; j--; } near_[j] = t; who[j] = b; } }
  for (i32 j = 0; j < n && near_[j] < best; j++) { i32 b = who[j]; for (i32 f = b << BSHIFT, e = lowi(f + BLOCK, m->nf); f < e; f++) { const u32 *q = m->f + f * 4; if (q[0] == NONE || m->fl[f] & HIDDEN) continue; if (!back && dot(at(m->fn, f), d) > 0) continue; V A = at(m->p, q[0]), C = at(m->p, q[2]); f32 t = raytri(o, d, A, at(m->p, q[1]), C); if (t < 0 && q[3] != NONE) t = raytri(o, d, A, C, at(m->p, q[3])); if (t > 0 && t < best) { best = t; got = f; } } }
  if (got >= 0) { V h = madd(o, d, best); const u32 *q = m->f + got * 4; V s = v(0, 0, 0); f32 cr = 0, cg = 0, cb = 0, sum = 0; u32 near = q[0]; f32 nd = 1e30f; for (i32 k = 0, e = many(m, got); k < e; k++) { f32 e2 = len2(sub(at(m->p, q[k]), h)), w = 1 / (e2 + 1e-12f); s = madd(s, at(m->n, q[k]), w); const u8 *c = m->c + q[k] * 4; cr += c[0] * w; cg += c[1] * w; cb += c[2] * w; sum += w; if (e2 < nd) { nd = e2; near = q[k]; } } s = unit(s); hitout[0] = h.x; hitout[1] = h.y; hitout[2] = h.z; hitout[3] = s.x; hitout[4] = s.y; hitout[5] = s.z; hitout[6] = best; hitout[7] = cr / sum; hitout[8] = cg / sum; hitout[9] = cb / sum; hitout[10] = m->g[got]; hitout[11] = (f32)near; }
  return got;
}
/* The box round everything that is seen. */
void OUT(mesh_box)(Mesh *m, f32 *o, i32 seen) { o[0] = o[1] = o[2] = 1e30f; o[3] = o[4] = o[5] = -1e30f; if (!seen) { for (i32 b = 0; b < m->nb; b++) for (i32 k = 0; k < 3; k++) { o[k] = low(o[k], m->box[b * 6 + k]); o[3 + k] = high(o[3 + k], m->box[b * 6 + 3 + k]); } return; } for (i32 f = 0; f < m->nf; f++) { if (m->f[f * 4] == NONE || m->fl[f] & HIDDEN) continue; for (i32 k = 0; k < 4; k++) { u32 i = m->f[f * 4 + k]; if (i == NONE) continue; for (i32 a = 0; a < 3; a++) { o[a] = low(o[a], m->p[i * 3 + a]); o[3 + a] = high(o[3 + a], m->p[i * 3 + a]); } } } }

/* ---------- for the graphics card ---------- */
/* The triangles of one block, 1536 numbers. A place without a face, or a hidden one, gives triangles without area. */
void OUT(block_tris)(Mesh *m, i32 b, u32 *o) { i32 f = b << BSHIFT; for (i32 i = 0; i < BLOCK; i++, f++, o += 6) { if (f >= m->nf || m->f[f * 4] == NONE || m->fl[f] & HIDDEN) { o[0] = o[1] = o[2] = o[3] = o[4] = o[5] = 0; continue; } const u32 *q = m->f + f * 4; o[0] = q[0]; o[1] = q[1]; o[2] = q[2]; if (q[3] == NONE) { o[3] = o[4] = o[5] = q[2]; } else { o[3] = q[0]; o[4] = q[2]; o[5] = q[3]; } } }
void OUT(blocks_tris)(Mesh *m, i32 b, i32 n, u32 *o) { for (i32 i = 0; i < n; i++) block_tris(m, b + i, o + i * BLOCK * 6); }
/* Runs of pieces that have changed: first, how many, first, how many. Takes the mark off. */
i32 OUT(runs)(u8 *d, i32 n, i32 bit, i32 gap, i32 *o, i32 most) { i32 k = 0; for (i32 i = 0; i < n; i++) { if (!(d[i] & bit)) continue; d[i] &= ~bit; if (k && i - (o[k * 2 - 2] + o[k * 2 - 1]) <= gap) o[k * 2 - 1] = i + 1 - o[k * 2 - 2]; else if (k < most) { o[k * 2] = i; o[k * 2 + 1] = 1; k++; } else o[k * 2 - 1] = i + 1 - o[k * 2 - 2]; } return k; }
/* The cone that all faces of a block look into. A block whose faces look all over gets one that is never turned away. */
static void coned(Mesh *m, i32 b) {
  f32 *o = m->cone + b * 4; i32 a = b << BSHIFT, e = lowi(a + BLOCK, m->nf); v128_t s = wasm_f32x4_const_splat(0); for (i32 f = a; f < e; f++) if (m->f[f * 4] != NONE) s = wasm_f32x4_add(s, at4(m->fn, f)); V n = unit(v(wasm_f32x4_extract_lane(s, 0), wasm_f32x4_extract_lane(s, 1), wasm_f32x4_extract_lane(s, 2))); f32 k = 1; if (len2(n) < 0.5f) k = -1; else for (i32 f = a; f < e; f++) { const u32 *q = m->f + f * 4; if (q[0] == NONE) continue; /* A face with four corners is drawn as two triangles, and each can look its own way. */ V A = at(m->p, q[0]), C = at(m->p, q[2]), w = cross(sub(at(m->p, q[1]), A), sub(C, A)); f32 l = len(w); if (l > 1e-20f) k = low(k, dot(w, n) / l); if (q[3] == NONE) continue; w = cross(sub(C, A), sub(at(m->p, q[3]), A)); l = len(w); if (l > 1e-20f) k = low(k, dot(w, n) / l); } o[0] = n.x; o[1] = n.y; o[2] = n.z; o[3] = k > 0.05f ? root(high(0, 1 - k * k)) + 1e-4f : 2;
}
/* Which blocks a view can see: inside its six planes, and by `which` all, those with a face towards the eye, or those that look away as a whole. The eye is a place if its fourth number is 1, and a direction if it is 0. Gives runs of blocks. */
i32 OUT(seen)(Mesh *m, const f32 *pl, const f32 *eye, i32 which, i32 gap, i32 *o, i32 most) {
  if (which && m->cones != m->nb) { release(m->cone); m->cone = NEW(f32, m->nb * 4); m->cones = m->nb; for (i32 b = 0; b < m->nb; b++) m->bd[b] |= 16; }
  i32 k = 0, before = -9; V E = v(eye[0], eye[1], eye[2]); if (!eye[3]) E = unit(E); for (i32 b = 0; b < m->nb; b++) { const f32 *x = m->box + b * 6; if (x[0] > x[3]) continue; i32 in = 1; for (i32 i = 0; i < 6 && in; i++) { const f32 *q = pl + i * 4; f32 d = q[0] * (q[0] > 0 ? x[3] : x[0]) + q[1] * (q[1] > 0 ? x[4] : x[1]) + q[2] * (q[2] > 0 ? x[5] : x[2]) + q[3]; if (d < 0) in = 0; } if (!in) continue;
    if (which) { if (m->bd[b] & 16) { coned(m, b); m->bd[b] &= ~16; } const f32 *c = m->cone + b * 4; V ax = v(c[0], c[1], c[2]); i32 away; if (eye[3]) { V h = v((x[0] + x[3]) / 2, (x[1] + x[4]) / 2, (x[2] + x[5]) / 2), d = sub(h, E); away = dot(d, ax) >= c[3] * len(d) + len(v(x[3] - h.x, x[4] - h.y, x[5] - h.z)); } else away = -dot(E, ax) >= c[3]; if (away != (which == 2)) { before = -9; continue; } }
    if (k && b - (o[k * 2 - 2] + o[k * 2 - 1]) <= (before >= 0 ? gap : 0)) o[k * 2 - 1] = b + 1 - o[k * 2 - 2]; else if (k < most) { o[k * 2] = b; o[k * 2 + 1] = 1; k++; } else o[k * 2 - 1] = b + 1 - o[k * 2 - 2]; before = b; } return k;
}
