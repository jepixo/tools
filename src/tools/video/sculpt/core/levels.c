/* Levels of detail. Dividing cuts every face into four. A higher level remembers how it differs from its smoothed lower one, in a frame that turns with the surface, so work on the large form carries the fine one along. */
#include "base.h"

/* The parts of the faces of a level come in the order of its faces: a quad gives four, a triangle three. */
static i32 partsof(const Mesh *m) { i32 n = 0; for (i32 f = 0; f < m->nf; f++) n += many(m, f); return n; }

/* Where the points of the higher level would lie without any detail of their own. Catmull and Clark's rules; with `smooth` 0 the form stays as it is. */
void OUT(level_plain)(Mesh *l, Mesh *h, f32 *o, i32 smooth) {
  i32 nv = l->nv, n = h->nv, ne = 0; { u32 top = 0; i32 kid = 0; for (i32 f = 0; f < l->nf; f++) { i32 e = many(l, f); for (i32 k = 0; k < e; k++) { u32 x = h->f[(kid + k) * 4 + 1]; if (x > top) top = x; } kid += e; } ne = (i32)top + 1 - nv; }
  u8 *cnt = ZERO(u8, ne + 1), *val = ZERO(u8, nv + 1), *sh = ZERO(u8, nv + 1); f32 *sm = ZERO(f32, nv * 3 + 3); memset(o, 0, n * 12); i32 kid = 0;
  for (i32 f = 0; f < l->nf; f++) { const u32 *q = l->f + f * 4; i32 e = many(l, f); for (i32 k = 0; k < e; k++) { u32 x = h->f[(kid + k) * 4 + 1] - nv; cnt[x]++; if (l->cr && l->cr[f * 4 + k]) cnt[x] |= 128; if (val[q[k]] < 255) val[q[k]]++; } kid += e; }
  kid = 0; for (i32 f = 0; f < l->nf; f++) {
    const u32 *q = l->f + f * 4; i32 e = many(l, f); V c = faceheart(l, f); put(o, h->f[kid * 4 + 2], c); V mids[4]; for (i32 k = 0; k < e; k++) mids[k] = mul(add(at(l->p, q[k]), at(l->p, q[k + 1 == e ? 0 : k + 1])), 0.5f);
    for (i32 k = 0; k < e; k++) {
      u32 x = h->f[(kid + k) * 4 + 1]; u8 s = cnt[x - nv]; i32 hard = !smooth || s != 2; if (hard) put(o, x, mids[k]); else put(o, x, madd(at(o, x), add(mids[k], c), 0.25f));
      if (smooth) { u32 i = q[k]; put(o, i, add(at(o, i), madd(c, add(mids[k], mids[k ? k - 1 : e - 1]), 1))); if (hard) { /* Along an edge that stays sharp only its two ends count. An inner one comes by twice. */ f32 w = (s & 127) >= 2 ? 0.5f : 1; u32 b = q[k + 1 == e ? 0 : k + 1]; put(sm, i, madd(at(sm, i), mids[k], w)); put(sm, b, madd(at(sm, b), mids[k], w)); sh[i] += w == 1 ? 2 : 1; sh[b] += w == 1 ? 2 : 1; } }
    }
    kid += e;
  }
  for (i32 i = 0; i < nv; i++) { V p = at(l->p, i); f32 v_ = val[i]; if (!smooth || !val[i]) put(o, i, p); else if (sh[i] == 4) put(o, i, madd(mul(at(sm, i), 0.125f), p, 0.75f)); else if (sh[i] > 4) put(o, i, p); else put(o, i, mul(madd(mul(at(o, i), 1 / v_), p, v_ - 3), 1 / v_)); }
  release(cnt); release(val); release(sh); release(sm);
}

/* A new level over this one. The points that were there keep their numbers. */
Mesh *OUT(divide)(Mesh *l, i32 smooth) {
  i32 nv = l->nv, kids = partsof(l); u32 *en = NEW(u32, l->nf * 4 + 4); memset(en, 255, l->nf * 16 + 16); i32 ne = 0;
  for (i32 f = 0; f < l->nf; f++) { const u32 *q = l->f + f * 4; i32 e = many(l, f); for (i32 k = 0; k < e; k++) { if (en[f * 4 + k] != NONE) continue; u32 a = q[k], b = q[k + 1 == e ? 0 : k + 1], id = nv + ne++; ROUND(l, a, c) { u32 g = c >> 2, j = c & 3; const u32 *w = l->f + g * 4; i32 z = many(l, g); if (w[j + 1 == z ? 0 : j + 1] == b) en[g * 4 + j] = id; u32 y = j ? j - 1 : z - 1; if (w[y] == b) en[g * 4 + y] = id; } } }
  Mesh *h = mesh_new(nv + ne + l->nf, kids); if (l->uv) h->uv = ZERO(f32, h->cf * 8); if (l->cr) h->cr = ZERO(u8, h->cf * 4); if (l->mt) h->mt = ZERO(u8, h->cv); i32 kid = 0; memcpy(h->c, l->c, nv * 4); if (l->mt) memcpy(h->mt, l->mt, nv);
  for (i32 f = 0; f < l->nf; f++) {
    const u32 *q = l->f + f * 4; i32 e = many(l, f); u32 c = nv + ne + f; i32 s[4] = {0, 0, 0, 0}; for (i32 k = 0; k < e; k++) { for (i32 a = 0; a < 4; a++) s[a] += l->c[q[k] * 4 + a]; } for (i32 a = 0; a < 4; a++) h->c[c * 4 + a] = (u8)((s[a] + e / 2) / e); if (h->mt) h->mt[c] = l->mt[q[0]];
    for (i32 k = 0; k < e; k++) { i32 b = k + 1 == e ? 0 : k + 1, a = k ? k - 1 : e - 1; u32 x = en[f * 4 + k], *w = h->f + (kid + k) * 4; w[0] = q[k]; w[1] = x; w[2] = c; w[3] = en[f * 4 + a]; h->g[kid + k] = l->g[f]; h->fl[kid + k] = l->fl[f]; for (i32 z = 0; z < 4; z++) h->c[x * 4 + z] = (u8)((l->c[q[k] * 4 + z] + l->c[q[b] * 4 + z] + 1) / 2); if (h->mt) h->mt[x] = l->mt[q[k]];
      if (h->cr) { u8 *r = h->cr + (kid + k) * 4, r0 = l->cr[f * 4 + k], r3 = l->cr[f * 4 + a]; r[0] = r0 == 255 ? 255 : r0 ? r0 - 1 : 0; r[3] = r3 == 255 ? 255 : r3 ? r3 - 1 : 0; }
      if (h->uv) { const f32 *u = l->uv + f * 8; f32 *o = h->uv + (kid + k) * 8, m0 = 0, m1 = 0; for (i32 z = 0; z < e; z++) { m0 += u[z * 2] / e; m1 += u[z * 2 + 1] / e; } o[0] = u[k * 2]; o[1] = u[k * 2 + 1]; o[2] = (u[k * 2] + u[b * 2]) / 2; o[3] = (u[k * 2 + 1] + u[b * 2 + 1]) / 2; o[4] = m0; o[5] = m1; o[6] = (u[k * 2] + u[a * 2]) / 2; o[7] = (u[k * 2 + 1] + u[a * 2 + 1]) / 2; } }
    kid += e;
  }
  release(en); level_plain(l, h, h->p, smooth); mesh_links(h); mesh_ways(h); mesh_boxes(h); mesh_all(h, 3 | 96); h->dt = ZERO(f32, h->cv * 3); return h;
}
/* The frame of a point on the plain form, which detail is told in. */
IN void frame(const Mesh *h, u32 i, V *t, V *b, V *n) { *n = at(h->n, i); u32 c = h->vh[i]; V e = c == NONE ? v(1, 0, 0) : sub(at(h->p, after(h, c)), at(h->p, i)); *t = unit(madd(e, *n, -dot(e, *n))); if (len2(*t) < 0.5f) sides(*n, t, b); else *b = cross(*n, *t); }
static void colours_up(Mesh *l, Mesh *h) {
  i32 kid = 0; for (i32 f = 0; f < l->nf; f++) { i32 e = many(l, f); if (l->g[f] != h->g[kid]) for (i32 k = 0; k < e; k++) { h->g[kid + k] = l->g[f]; h->bd[(kid + k) >> BSHIFT] |= 4; } if (l->fl[f] != h->fl[kid]) for (i32 k = 0; k < e; k++) { h->fl[kid + k] = l->fl[f]; h->bd[(kid + k) >> BSHIFT] |= 2; } kid += e; }
  if (!l->c0) return; i32 any = 0; for (i32 i = 0; i < l->nv && !any; i++) any = ((u32 *)l->c)[i] != ((u32 *)l->c0)[i]; if (!any) return;
#define D_(i, z) ((i32)l->c[(i) * 4 + (z)] - (i32)l->c0[(i) * 4 + (z)])
  for (i32 i = 0; i < l->nv; i++) for (i32 z = 0; z < 4; z++) h->c[i * 4 + z] = l->c[i * 4 + z]; u32 t = ++h->tick; kid = 0;
  for (i32 f = 0; f < l->nf; f++) { const u32 *q = l->f + f * 4; i32 e = many(l, f), s[4] = {0, 0, 0, 0}; for (i32 k = 0; k < e; k++) { u32 b = q[k + 1 == e ? 0 : k + 1], x = h->f[(kid + k) * 4 + 1]; for (i32 z = 0; z < 4; z++) { i32 d = D_(q[k], z); s[z] += d; if (h->vs[x] != t) h->c[x * 4 + z] = (u8)hold(h->c[x * 4 + z] + (d + D_(b, z)) * 0.5f, 0, 255); } h->vs[x] = t; } u32 c = h->f[kid * 4 + 2]; for (i32 z = 0; z < 4; z++) h->c[c * 4 + z] = (u8)hold(h->c[c * 4 + z] + s[z] / (f32)e, 0, 255); kid += e; }
}
/* Goes to the higher of two levels: its form follows what was done to the lower one. */
void OUT(level_up)(Mesh *l, Mesh *h, i32 smooth) { level_plain(l, h, h->p, smooth); mesh_ways(h); f32 *q = NEW(f32, h->nv * 3); for (i32 i = 0; i < h->nv; i++) { V t, b, n, d = at(h->dt, i); frame(h, i, &t, &b, &n); put(q, i, add(at(h->p, i), add(add(mul(t, d.x), mul(b, d.y)), mul(n, d.z)))); } memcpy(h->p, q, h->nv * 12); release(q); colours_up(l, h); /* What went up counts as told. */ if (l->c0) memcpy(l->c0, l->c, l->nv * 4); mesh_ways(h); mesh_boxes(h); mesh_all(h, 3 | 96); }
/* Goes to the lower one: it takes its points from the higher, which writes down what is its own. */
void OUT(level_down)(Mesh *l, Mesh *h, i32 smooth) {
  i32 kid = 0; memcpy(l->p, h->p, l->nv * 12); memcpy(l->c, h->c, l->nv * 4); for (i32 f = 0; f < l->nf; f++) { l->g[f] = h->g[kid]; l->fl[f] = h->fl[kid]; kid += many(l, f); }
  f32 *was = NEW(f32, h->nv * 3); memcpy(was, h->p, h->nv * 12); level_plain(l, h, h->p, smooth); mesh_ways(h); for (i32 i = 0; i < h->nv; i++) { V t, b, n, d = sub(at(was, i), at(h->p, i)); frame(h, i, &t, &b, &n); put(h->dt, i, v(dot(d, t), dot(d, b), dot(d, n))); } memcpy(h->p, was, h->nv * 12); release(was);
  if (!l->c0) l->c0 = NEW(u8, l->cv * 4); memcpy(l->c0, l->c, l->nv * 4); mesh_ways(l); mesh_boxes(l); mesh_all(l, 3 | 96); mesh_ways(h);
}
/* Moves the lower level so that its smoothed form meets the higher one as well as it can. */
void OUT(level_cage)(Mesh *l, Mesh *h) { f32 *o = NEW(f32, h->nv * 3); for (i32 t = 0; t < 12; t++) { level_plain(l, h, o, 1); for (i32 i = 0; i < l->nv; i++) put(l->p, i, madd(at(l->p, i), sub(at(h->p, i), at(o, i)), 0.9f)); } release(o); mesh_ways(l); mesh_boxes(l); mesh_all(l, 1); }

/* Finds the level that this one could have been divided from: points are corners, middles of edges or middles of faces, and that goes on from one face to the next. Gives the lower mesh, and puts this one in its order; or nothing. */
Mesh *OUT(undivide)(Mesh *h) {
  i32 nf = h->nf, nv = h->nv; for (i32 f = 0; f < nf; f++) if (h->f[f * 4] == NONE || h->f[f * 4 + 3] == NONE) return NULL; if (nf % 1 || nf < 4) return NULL;
  u8 *role = ZERO(u8, nv), *done = ZERO(u8, nf); u32 *go = NEW(u32, nf), *trail = NEW(u32, nv); i32 ok = 1;
  for (i32 s = 0; s < nf && ok; s++) { if (done[s]) continue; ok = 0;
    /* A point where other than four edges meet is a corner most of the time, so those are tried first. */
    for (i32 tryk = 0; tryk < 4 && !ok; tryk++) { i32 a = 0, e = 0, nt = 0, bad = 0; go[e++] = s; done[s] = 1; u32 *q0 = h->f + s * 4;
      for (i32 k = 0; k < 4; k++) { u32 i = q0[(k + tryk) & 3]; role[i] = k == 0 ? 1 : k == 2 ? 3 : 2; trail[nt++] = i; }
      while (a < e && !bad) { u32 f = go[a++]; const u32 *q = h->f + f * 4; for (i32 k = 0; k < 4 && !bad; k++) { ROUND(h, q[k], c) { u32 g = c >> 2; if (done[g]) continue; const u32 *w = h->f + g * 4; i32 z = -1; for (i32 j = 0; j < 4; j++) if (role[w[j]] == 1) z = j; else if (role[w[j]] == 3) z = (j + 2) & 3; i32 known = 0; for (i32 j = 0; j < 4; j++) known += role[w[j]] != 0; if (z < 0) continue; if (known < 2) continue; static const u8 R[4] = {1, 2, 3, 2}; for (i32 j = 0; j < 4; j++) { u8 r = R[(j - z) & 3]; if (!role[w[j]]) { role[w[j]] = r; trail[nt++] = w[j]; } else if (role[w[j]] != r) { bad = 1; break; } } if (bad) break; done[g] = 1; go[e++] = g; } } }
      if (!bad) for (i32 j = 0; j < nt && !bad; j++) { u32 i = trail[j]; i32 n = 0; u32 x = 0; ROUND(h, i, c) { n++; x ^= after(h, c) ^ before(h, c); } if (role[i] == 3 && (x || (n != 4 && n != 3))) bad = 1; if (role[i] == 2 && !(n == 4 || (x && n == 2))) bad = 1; }
      if (bad) { for (i32 j = 0; j < nt; j++) role[trail[j]] = 0; for (i32 j = 0; j < e; j++) done[go[j]] = 0; } else ok = 1; } }
  if (!ok) { release(role); release(done); release(go); release(trail); return NULL; }
  i32 nl = 0, lf = 0; u32 *to = trail; for (i32 i = 0; i < nv; i++) { if (role[i] == 1) to[i] = nl++; if (role[i] == 3) lf++; } Mesh *l = mesh_new(nl, lf); u32 *ford = go; i32 fi = 0, ln = 0; u32 *vord = NEW(u32, nv); memset(vord, 255, nv * 4);
  for (i32 i = 0; i < nv; i++) if (role[i] == 1) { put(l->p, to[i], at(h->p, i)); ((u32 *)l->c)[to[i]] = ((u32 *)h->c)[i]; vord[i] = to[i]; }
  for (i32 i = 0; i < nv; i++) if (role[i] == 3) { u32 c0 = h->vh[i]; i32 n = 0; ROUND(h, i, c) n++; u32 f = c0 >> 2; u32 *q = l->f + ln * 4; l->g[ln] = h->g[f]; l->fl[ln] = h->fl[f]; for (i32 k = 0; k < n; k++) { const u32 *w = h->f + f * 4; i32 z = 0; while (role[w[z]] != 1) z++; q[k] = to[w[z]]; ford[fi++] = f; u32 x = w[(z + 1) & 3], next = NONE; ROUND(h, i, c) { u32 g = c >> 2; if (g != f && before(h, c) != x && after(h, c) == x) next = g; else if (g != f && before(h, c) == x) next = g; } f = next == NONE ? f : next; } ln++; }
  /* The higher one in the order that dividing would give. */
  u32 *f2 = NEW(u32, h->cf * 4); memset(f2, 255, h->cf * 16); u16 *g2 = ZERO(u16, h->cf); u8 *l2 = ZERO(u8, h->cf); u32 nn = nl; for (i32 j = 0; j < fi; j++) { const u32 *w = h->f + ford[j] * 4; i32 z = 0; while (role[w[z]] != 1) z++; u32 x = w[(z + 1) & 3]; if (vord[x] == NONE) vord[x] = nn++; } i32 j = 0; for (i32 f = 0; f < ln; f++) { i32 e = many(l, f); u32 c = h->f[ford[j] * 4], *w = h->f + ford[j] * 4; for (i32 k = 0; k < 4; k++) if (role[w[k]] == 3) c = w[k]; vord[c] = nn++; j += e; }
  for (j = 0; j < fi; j++) { const u32 *w = h->f + ford[j] * 4; i32 z = 0; while (role[w[z]] != 1) z++; for (i32 k = 0; k < 4; k++) f2[j * 4 + k] = vord[w[(z + k) & 3]]; g2[j] = h->g[ford[j]]; l2[j] = h->fl[ford[j]]; }
  f32 *p2 = NEW(f32, h->cv * 3); u32 *c2 = NEW(u32, h->cv); for (i32 i = 0; i < nv; i++) if (vord[i] != NONE) { put(p2, vord[i], at(h->p, i)); c2[vord[i]] = ((u32 *)h->c)[i]; } release(h->p); release(h->c); release(h->f); release(h->g); release(h->fl); h->p = p2; h->c = (u8 *)c2; h->f = f2; h->g = g2; h->fl = l2; h->nf = fi; h->nv = nn; release(h->uv); h->uv = NULL; release(h->cr); h->cr = NULL; if (!h->dt) h->dt = ZERO(f32, h->cv * 3);
  release(role); release(done); release(go); release(trail); release(vord); mesh_ready(h, 0); mesh_ready(l, 0); level_down(l, h, 1); return l;
}
