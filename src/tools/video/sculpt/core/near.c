/* Finding the nearest place on a mesh, for laying one form onto another. Four faces share a box, two boxes a larger one, and so on. */
#include "base.h"
void OUT(near_make)(Mesh *m) {
  if (m->hb) return; i32 l = (m->nf + 3) / 4, c = 1; while (c < l) c *= 2; m->hn = c; f32 *b = m->hb = NEW(f32, c * 12);
  for (i32 i = 0; i < c; i++) { f32 *o = b + (c + i) * 6; o[0] = o[1] = o[2] = 1e30f; o[3] = o[4] = o[5] = -1e30f; for (i32 f = i * 4; f < i * 4 + 4 && f < m->nf; f++) { const u32 *q = m->f + f * 4; if (q[0] == NONE) continue; for (i32 k = 0; k < 4; k++) if (q[k] != NONE) { const f32 *p = m->p + q[k] * 3; for (i32 a = 0; a < 3; a++) { o[a] = low(o[a], p[a]); o[a + 3] = high(o[a + 3], p[a]); } } } }
  for (i32 i = c - 1; i > 0; i--) { f32 *o = b + i * 6, *x = b + i * 12, *y = x + 6; for (i32 a = 0; a < 3; a++) { o[a] = low(x[a], y[a]); o[a + 3] = high(x[a + 3], y[a + 3]); } }
}
/* The place on a triangle nearest to a point (Ericson). */
IN V ontri(V p, V a, V b, V c, f32 *w) {
  V ab = sub(b, a), ac = sub(c, a), ap = sub(p, a); f32 d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) { w[0] = 1; w[1] = w[2] = 0; return a; } V bp = sub(p, b); f32 d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) { w[1] = 1; w[0] = w[2] = 0; return b; } f32 vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { f32 k = d1 / (d1 - d3); w[0] = 1 - k; w[1] = k; w[2] = 0; return madd(a, ab, k); }
  V cp = sub(p, c); f32 d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) { w[2] = 1; w[0] = w[1] = 0; return c; } f32 vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { f32 k = d2 / (d2 - d6); w[0] = 1 - k; w[1] = 0; w[2] = k; return madd(a, ac, k); } f32 va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { f32 k = (d4 - d3) / ((d4 - d3) + (d5 - d6)); w[0] = 0; w[1] = 1 - k; w[2] = k; return madd(b, sub(c, b), k); }
  f32 s = va + vb + vc; if (!(mag(s) > 1e-30f)) { w[0] = 1; w[1] = w[2] = 0; return a; } f32 q = 1 / s, y = vb * q, z = vc * q; w[0] = 1 - y - z; w[1] = y; w[2] = z; return madd(madd(a, ab, y), ac, z);
}
IN void onface(const Mesh *m, i32 f, V p, Near *r) { const u32 *q = m->f + f * 4; if (q[0] == NONE) return; f32 w[3]; V a = at(m->p, q[0]), c = at(m->p, q[2]), x = ontri(p, a, at(m->p, q[1]), c, w); f32 d = len2(sub(x, p)); if (d < r->d2) { r->d2 = d; r->f = f; r->q = x; r->w[0] = w[0]; r->w[1] = w[1]; r->w[2] = w[2]; r->w[3] = 0; } if (q[3] != NONE) { x = ontri(p, a, c, at(m->p, q[3]), w); d = len2(sub(x, p)); if (d < r->d2) { r->d2 = d; r->f = f; r->q = x; r->w[0] = w[0]; r->w[1] = 0; r->w[2] = w[1]; r->w[3] = w[2]; } } }
IN f32 far2(const f32 *b, V c) { f32 x = high(high(b[0] - c.x, c.x - b[3]), 0), y = high(high(b[1] - c.y, c.y - b[4]), 0), z = high(high(b[2] - c.z, c.z - b[5]), 0); return x * x + y * y + z * z; }
/* `begin` is a face to look at first; if it is close, little else has to be looked at. */
Near nearest(Mesh *m, V p, f32 most2, i32 begin) {
  Near r = {-1, p, most2, {1, 0, 0, 0}}; if (!m->hb) near_make(m); if (begin >= 0 && begin < m->nf) onface(m, begin, p, &r); i32 st[64], n = 0; st[n++] = 1; const f32 *b = m->hb; if (far2(b + 6, p) >= r.d2) return r;
  while (n) { i32 i = st[--n]; if (i != 1 && far2(b + i * 6, p) >= r.d2) continue; if (i >= m->hn) { i32 f = (i - m->hn) * 4; for (i32 e = lowi(f + 4, m->nf); f < e; f++) onface(m, f, p, &r); continue; } i32 x = i * 2, y = x + 1; f32 dx = far2(b + x * 6, p), dy = far2(b + y * 6, p); if (dx < dy) { if (dy < r.d2) st[n++] = y; if (dx < r.d2) st[n++] = x; } else { if (dx < r.d2) st[n++] = x; if (dy < r.d2) st[n++] = y; } }
  return r;
}
/* Along a line both ways: the crossing nearest to where it begins, or 1e30. */
static f32 along(Mesh *m, V o, V d, f32 most, i32 *face, i32 ways) {
  near_make(m); i32 st[64], n = 0; st[n++] = 1; const f32 *b = m->hb; f32 best = most; *face = -1; V inv = v(1 / (mag(d.x) > 1e-20f ? d.x : 1e-20f), 1 / (mag(d.y) > 1e-20f ? d.y : 1e-20f), 1 / (mag(d.z) > 1e-20f ? d.z : 1e-20f)); f32 got = 1e30f;
  while (n) { i32 i = st[--n]; const f32 *x = b + i * 6; if (x[0] > x[3]) continue; f32 a1 = (x[0] - o.x) * inv.x, a2 = (x[3] - o.x) * inv.x, b1 = (x[1] - o.y) * inv.y, b2 = (x[4] - o.y) * inv.y, c1 = (x[2] - o.z) * inv.z, c2 = (x[5] - o.z) * inv.z, t0 = high(high(low(a1, a2), low(b1, b2)), low(c1, c2)), t1 = low(low(high(a1, a2), high(b1, b2)), high(c1, c2)); if (t0 > t1 || t0 > best || t1 < -best) continue; if (!(ways & 1) && t1 < 0) continue; if (!(ways & 2) && t0 > 0) continue; if (i < m->hn) { st[n++] = i * 2; st[n++] = i * 2 + 1; continue; }
    for (i32 f = (i - m->hn) * 4, e = lowi(f + 4, m->nf); f < e; f++) { const u32 *q = m->f + f * 4; if (q[0] == NONE) continue; for (i32 k = 0; k < (q[3] == NONE ? 1 : 2); k++) { V A = at(m->p, q[0]), B = at(m->p, q[1 + k]), C = at(m->p, q[2 + k]), e1 = sub(B, A), e2 = sub(C, A), h = cross(d, e2); f32 z = dot(e1, h); if (mag(z) < 1e-24f) continue; f32 y = 1 / z; V s = sub(o, A); f32 u = dot(s, h) * y; if (u < -1e-4f || u > 1.0001f) continue; V r = cross(s, e1); f32 w = dot(d, r) * y; if (w < -1e-4f || u + w > 1.0001f) continue; f32 t = dot(e2, r) * y; if ((t >= 0 && !(ways & 2)) || (t < 0 && !(ways & 1))) continue; if (mag(t) < best) { best = mag(t); got = t; *face = f; } } } }
  return got;
}
/* Lays the points of one mesh onto another. `far` is how far it may reach, `how`: 0 nearest place, 1 along normals and else nearest, 2 only outwards, 3 only inwards. `what`: 1 form, 2 colour. Points under the mask stay. */
void OUT(lay_on)(Mesh *m, Mesh *to, const f32 *t, f32 most, i32 how, i32 what, f32 by) {
  near_make(to); i32 last = -1; for (i32 i = 0; i < m->nv; i++) {
    f32 k = by * (255 - m->c[i * 4 + 3]) / 255; if (k <= 0 || m->vh[i] == NONE) continue; V p = at(m->p, i), w = at(m->n, i); if (t) { p = turned(t, p); w = unit(sub(turned(t, w), turned(t, v(0, 0, 0)))); } V q; i32 f = -1; f32 bw[4];
    if (how) { f32 g = along(to, p, w, most, &f, how == 2 ? 2 : how == 3 ? 1 : 3); if (f >= 0 && how == 1 && dot(unit(at(to->fn, f)), w) < 0.1f) f = -1; if (f >= 0) { q = madd(p, w, g); Near r = nearest(to, q, 1e30f, f); for (i32 z = 0; z < 4; z++) bw[z] = r.w[z]; f = r.f; } }
    if (f < 0) { if (how > 1) continue; Near r = nearest(to, p, most * most, last); if (r.f < 0) continue; f = r.f; q = r.q; for (i32 z = 0; z < 4; z++) bw[z] = r.w[z]; } last = f;
    if (what & 1) { if (t) { /* back into its own space */ const f32 *a = t; f32 d = a[0] * (a[4] * a[8] - a[5] * a[7]) - a[3] * (a[1] * a[8] - a[2] * a[7]) + a[6] * (a[1] * a[5] - a[2] * a[4]); V o = v(q.x - a[9], q.y - a[10], q.z - a[11]), c0 = v(a[0], a[1], a[2]), c1 = v(a[3], a[4], a[5]), c2 = v(a[6], a[7], a[8]); q = v(dot(o, cross(c1, c2)) / d, dot(o, cross(c2, c0)) / d, dot(o, cross(c0, c1)) / d); } touch(m, i); put(m->p, i, mix(at(m->p, i), q, k)); moved(m, i); }
    if (what & 2) { touch(m, i); const u32 *c = to->f + f * 4; for (i32 z = 0; z < 3; z++) { f32 s = 0; for (i32 e = 0; e < 4; e++) if (c[e] != NONE) s += to->c[c[e] * 4 + z] * bw[e]; m->c[i * 4 + z] = (u8)hold(m->c[i * 4 + z] + (s - m->c[i * 4 + z]) * k + 0.5f, 0, 255); } m->vd[i >> PSHIFT] |= 2; }
  }
}
/* Every face takes the group of the face of the other mesh that its middle is nearest to. */
void OUT(groups_from)(Mesh *m, Mesh *to) { near_make(to); i32 last = -1; for (i32 f = 0; f < m->nf; f++) { const u32 *q = m->f + f * 4; if (q[0] == NONE) continue; V a = mix(at(m->p, q[0]), at(m->p, q[2]), 0.5f); Near r = nearest(to, a, 1e30f, last); if (r.f >= 0) { m->g[f] = to->g[r.f]; last = r.f; } } }
