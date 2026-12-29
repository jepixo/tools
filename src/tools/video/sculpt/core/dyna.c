/* A mesh of triangles that grows finer under the brush where detail is made, and coarser where it is smoothed away. */
#include "base.h"
void corner_on(Mesh *m, u32 c, u32 i) { u32 h = m->vh[i]; if (h == NONE) m->cn[c] = c; else { m->cn[c] = m->cn[h]; m->cn[h] = c; } m->vh[i] = c; }
void corner_off(Mesh *m, u32 c, u32 i) { u32 n = m->cn[c]; if (n == c) { m->vh[i] = NONE; return; } u32 p = n; while (m->cn[p] != c) p = m->cn[p]; m->cn[p] = n; if (m->vh[i] == c) m->vh[i] = p; }
/* The faces that have an edge between two points. */
i32 link_edge(Mesh *m, u32 a, u32 b, u32 *o, i32 most) { i32 n = 0; ROUND(m, a, c) if (after(m, c) == b || before(m, c) == b) { if (n < most) o[n] = c >> 2; n++; } return n; }
static void facemoves(Mesh *m, u32 from, u32 to) {
  u32 *q = m->f + from * 4, *w = m->f + to * 4; for (i32 k = 0; k < 4; k++) { w[k] = q[k]; if (q[k] == NONE) continue; corner_off(m, from * 4 + k, q[k]); corner_on(m, to * 4 + k, q[k]); } q[0] = q[1] = q[2] = q[3] = NONE; put(m->fn, to, at(m->fn, from)); m->g[to] = m->g[from]; m->fl[to] = m->fl[from]; if (m->uv) memcpy(m->uv + to * 8, m->uv + from * 8, 32); if (m->cr) memcpy(m->cr + to * 4, m->cr + from * 4, 4); }
/* A block that is full gives half of its faces to a new one, cut across its longest side. */
static i32 halved(Mesh *m, i32 b) {
  i32 n = m->nb; mesh_room(m, m->nv, (n + 1) << BSHIFT); m->nb = n + 1; m->nf = (n + 1) << BSHIFT; memset(m->f + (n << BSHIFT) * 4, 255, BLOCK * 16); f32 *x = m->box + b * 6, d[3] = {x[3] - x[0], x[4] - x[1], x[5] - x[2]}; i32 a = d[0] >= d[1] && d[0] >= d[2] ? 0 : d[1] >= d[2] ? 1 : 2; f32 key[BLOCK], mean = 0; i32 f0 = b << BSHIFT;
  for (i32 i = 0; i < BLOCK; i++) { V h = faceheart(m, f0 + i); key[i] = a == 0 ? h.x : a == 1 ? h.y : h.z; mean += key[i] / BLOCK; } i32 t = n << BSHIFT, cnt = 0; for (i32 i = 0; i < BLOCK && cnt < BLOCK * 3 / 4; i++) if (key[i] > mean) { facemoves(m, f0 + i, t + cnt); cnt++; } if (!cnt) for (i32 i = 0; i < BLOCK / 2; i++) facemoves(m, f0 + i, t + cnt++);
  memcpy(m->box + n * 6, m->box + b * 6, 24); m->bd[n] = m->bd[b] = m->bd[b] | 1 | 2 | 4; return n;
}
i32 facenew(Mesh *m, i32 b, u32 x, u32 y, u32 z, i32 like) {
  i32 f = -1; for (i32 t = 0; t < 2 && f < 0; t++) { for (i32 i = b << BSHIFT, e = i + BLOCK; i < e; i++) if (m->f[i * 4] == NONE) { f = i; break; } if (f < 0) halved(m, b); } if (f >= m->nf) m->nf = f + 1;
  u32 *q = m->f + f * 4; q[0] = x; q[1] = y; q[2] = z; q[3] = NONE; for (i32 k = 0; k < 3; k++) corner_on(m, f * 4 + k, q[k]); m->live++; if (like >= 0) { m->g[f] = m->g[like]; m->fl[f] = m->fl[like]; } m->bd[f >> BSHIFT] |= 1 | 2 | 4; m->fs[f] = 0; return f;
}
void facegone(Mesh *m, u32 f) { u32 *q = m->f + f * 4; for (i32 k = 0; k < 4; k++) if (q[k] != NONE) corner_off(m, f * 4 + k, q[k]); q[0] = q[1] = q[2] = q[3] = NONE; m->live--; m->bd[f >> BSHIFT] |= 1 | 2; }
i32 pointnew(Mesh *m) { if (m->nfv) return m->fv[--m->nfv]; mesh_room(m, m->nv + 1, m->nf); m->vh[m->nv] = NONE; return m->nv++; }
static void pointgone(Mesh *m, u32 i) { m->vh[i] = NONE; if (m->nfv == m->cfv) { i32 c = m->cfv * 2 + 1024; m->fv = widen(m->fv, m->cfv * 4, c * 4); m->cfv = c; } m->fv[m->nfv++] = i; }
/* Puts a point on an edge; both faces there become two. */
i32 split_edge(Mesh *m, u32 a, u32 b, V p, f32 k) {
  u32 fs[4]; i32 n = link_edge(m, a, b, fs, 4); if (!n || n > 2) return -1; i32 x = pointnew(m); put(m->p, x, p); put(m->n, x, unit(mix(at(m->n, a), at(m->n, b), k))); m->gn[x] = packed(at(m->n, x)); for (i32 z = 0; z < 4; z++) m->c[x * 4 + z] = (u8)(m->c[a * 4 + z] + (m->c[b * 4 + z] - (i32)m->c[a * 4 + z]) * k + 0.5f); if (m->mt) m->mt[x] = m->mt[a]; if (m->mo) put(m->mo, x, mix(at(m->mo, a), at(m->mo, b), k));
  m->vs[x] = 0; m->ts[x] = 0; if (m->os) { if (m->os[a] == m->stroke || m->os[b] == m->stroke) { touch(m, a); touch(m, b); m->os[x] = 0; touch(m, x); put(m->op, x, mix(at(m->op, a), at(m->op, b), k)); put(m->on, x, unit(mix(at(m->on, a), at(m->on, b), k))); m->lay[x] = (m->lay[a] + m->lay[b]) / 2; } else m->os[x] = 0; } m->vd[x >> PSHIFT] |= 3;
  /* Making a face can move others to a new place, so each one is looked up again. */
  for (i32 i = 0; i < n; i++) { u32 f; if (!link_edge(m, a, b, &f, 1)) break; u32 *q = m->f + f * 4; i32 j = 0; while (!((q[j] == a && q[(j + 1) % 3] == b) || (q[j] == b && q[(j + 1) % 3] == a))) j++; u32 s = q[j], e = q[(j + 1) % 3], o = q[(j + 2) % 3]; i32 g = m->g[f], fl = m->fl[f], bl = f >> BSHIFT; corner_off(m, f * 4 + (j + 1) % 3, e); q[(j + 1) % 3] = x; corner_on(m, f * 4 + (j + 1) % 3, x); m->bd[bl] |= 1 | 2; i32 nf = facenew(m, bl, x, e, o, -1); m->g[nf] = g; m->fl[nf] = fl; (void)s; }
  moved(m, x); moved(m, a); moved(m, b); return x;
}
/* Pulls b into a, which goes to p, if the skin stays whole and no face turns over. */
i32 collapse(Mesh *m, u32 a, u32 b, V p, f32 k, f32 flat) {
  u32 fs[4]; i32 n = link_edge(m, a, b, fs, 4); if (n != 2 && n != 1) return 0; u32 t = ++m->tick; i32 common = 0, na = 0, nb = 0; ROUND(m, a, c) { m->vs[after(m, c)] = t; m->vs[before(m, c)] = t; na++; } u32 seen[96]; i32 ns = 0; ROUND(m, b, c) { nb++; u32 o[2] = {after(m, c), before(m, c)}; for (i32 z = 0; z < 2; z++) { if (m->vs[o[z]] != t || o[z] == a) continue; i32 had = 0; for (i32 y = 0; y < ns; y++) if (seen[y] == o[z]) had = 1; if (!had) { if (ns == 96) return 0; seen[ns++] = o[z]; common++; } } }
  if (common != n || na + nb - 4 > 14 || na + nb - 4 < 3) return 0; if (n == 2) { /* An open edge must not be drawn together from the inside. */ u32 xa = 0, xb = 0; ROUND(m, a, c) xa ^= after(m, c) ^ before(m, c); ROUND(m, b, c) xb ^= after(m, c) ^ before(m, c); if (xa && xb) return 0; if (xb) { p = at(m->p, b); k = 1; } else if (xa) { p = at(m->p, a); k = 0; } }
  for (i32 s = 0; s < 2; s++) { u32 i = s ? b : a, o = s ? a : b; ROUND(m, i, c) { u32 x = after(m, c), y = before(m, c); if (x == o || y == o) continue; V w = cross(sub(at(m->p, x), p), sub(at(m->p, y), p)), had = cross(sub(at(m->p, x), at(m->p, i)), sub(at(m->p, y), at(m->p, i))); f32 l = len(w) * len(had); if (dot(w, had) <= flat * l) return 0; } }
  for (i32 i = 0; i < n; i++) facegone(m, fs[i]); for (;;) { u32 c = m->vh[b]; if (c == NONE) break; corner_off(m, c, b); m->f[c] = a; corner_on(m, c, a); m->bd[(c >> 2) >> BSHIFT] |= 1 | 2; }
  put(m->p, a, p); for (i32 z = 0; z < 4; z++) m->c[a * 4 + z] = (u8)(m->c[a * 4 + z] + (m->c[b * 4 + z] - (i32)m->c[a * 4 + z]) * k + 0.5f); if (m->mo) put(m->mo, a, mix(at(m->mo, a), at(m->mo, b), k)); m->vd[a >> PSHIFT] |= 3; pointgone(m, b); return 1;
}
/* Cuts everything into triangles. */
void OUT(triangles)(Mesh *m) {
  i32 n = 0; for (i32 f = 0; f < m->nf; f++) if (m->f[f * 4] != NONE && m->f[f * 4 + 3] != NONE) n++; i32 had = m->nf; mesh_room(m, m->nv, had + n); i32 w = had; m->nf = had + n; for (i32 f = 0; f < had; f++) { u32 *q = m->f + f * 4; if (q[0] == NONE || q[3] == NONE) continue; u32 *o = m->f + w * 4; i32 cut = len2(sub(at(m->p, q[0]), at(m->p, q[2]))) <= len2(sub(at(m->p, q[1]), at(m->p, q[3]))); m->g[w] = m->g[f]; m->fl[w] = m->fl[f]; const u8 A[2][3] = {{1, 2, 3}, {0, 2, 3}}; const u8 *z = A[cut]; u32 a = q[z[0]], b = q[z[1]], c = q[z[2]]; if (m->uv) { f32 *u = m->uv + f * 8, *x = m->uv + w * 8; for (i32 k = 0; k < 3; k++) { x[k * 2] = u[z[k] * 2]; x[k * 2 + 1] = u[z[k] * 2 + 1]; } if (!cut) { u[4] = u[6]; u[5] = u[7]; } } if (m->cr) { u8 *r = m->cr + f * 4, *x = m->cr + w * 4; if (cut) { x[0] = 0; x[1] = r[2]; x[2] = r[3]; r[2] = 0; } else { x[0] = r[1]; x[1] = r[2]; x[2] = 0; r[1] = 0; r[2] = r[3]; } r[3] = 0; } o[0] = a; o[1] = b; o[2] = c; o[3] = NONE; if (!cut) q[2] = q[3]; q[3] = NONE; w++; }
  m->nb = (m->nf + BLOCK - 1) >> BSHIFT; m->hb = NULL; mesh_ready(m, 1); m->free = 0;
}
/* Makes the triangles under the brush as large as `size`. Gives how many points came or went. */
typedef struct { u32 a, b; i32 next; } Job;
static Job *jobs = NULL; static i32 jobn = 0, jobc = 0, shelf[32];
static void job(Mesh *m, u32 a, u32 b, f32 L2) { f32 d = len2(sub(at(m->p, a), at(m->p, b))); if (d <= L2) return; i32 s = lowi(31, (i32)(4 * js_log(d / L2))); if (jobn == jobc) { i32 c = jobc * 2 + 4096; jobs = widen(jobs, jobc * sizeof(Job), c * sizeof(Job)); jobc = c; } jobs[jobn] = (Job){a, b, shelf[s]}; shelf[s] = jobn++; }
i32 OUT(refine)(Mesh *m, f32 cx, f32 cy, f32 cz, f32 r, f32 size, f32 merge, i32 grows, i32 most) {
  V C = v(cx, cy, cz); f32 R2 = r * r, L2 = size * size; jobn = 0; memset(shelf, 255, sizeof shelf); i32 did = 0;
  if (grows) {
    for (i32 b = 0; b < m->nb; b++) { const f32 *x = m->box + b * 6; if (x[0] > x[3] || far2(x, C) > R2) continue; for (i32 f = b << BSHIFT, e = f + BLOCK; f < e; f++) { const u32 *q = m->f + f * 4; if (q[0] == NONE || m->fl[f] & HIDDEN) continue; V p[3] = {at(m->p, q[0]), at(m->p, q[1]), at(m->p, q[2])}; i32 in = 0; for (i32 k = 0; k < 3; k++) in |= len2(sub(p[k], C)) < R2; if (!in) { f32 w[3]; if (len2(sub(ontri(C, p[0], p[1], p[2], w), C)) > R2) continue; } for (i32 k = 0; k < 3; k++) if (q[k] < q[(k + 1) % 3]) job(m, q[k], q[(k + 1) % 3], L2); } }
    for (i32 s = 31; s >= 0 && did < most;) { i32 j = shelf[s]; if (j < 0) { s--; continue; } Job q = jobs[j]; shelf[s] = q.next; if (m->vh[q.a] == NONE || m->vh[q.b] == NONE) continue; if (m->c[q.a * 4 + 3] == 255 && m->c[q.b * 4 + 3] == 255) continue; V a = at(m->p, q.a), b = at(m->p, q.b); { /* A longer side of the same triangle goes first, or the cuts would never end. */ f32 l = len2(sub(a, b)) * 1.0001f; u32 fs[4], lx = NONE, ly = NONE; i32 n = link_edge(m, q.a, q.b, fs, 4); if (!n || n > 2) continue; for (i32 i = 0; i < n; i++) for (i32 k = 0; k < 3; k++) { u32 x = m->f[fs[i] * 4 + k], y = m->f[fs[i] * 4 + (k + 1) % 3]; f32 e = len2(sub(at(m->p, x), at(m->p, y))); if (e > l) { l = e; lx = x; ly = y; } } if (lx != NONE) { job(m, q.a, q.b, L2); job(m, lx, ly, L2); s = 31; continue; } }
      V na = at(m->n, q.a), nb = at(m->n, q.b), d = sub(b, a), p = mix(a, b, 0.5f); if (dot(na, nb) > 0.6f) p = madd(madd(p, na, -dot(d, na) * 0.125f), nb, dot(d, nb) * 0.125f); i32 x = split_edge(m, q.a, q.b, p, 0.5f); if (x < 0) continue; did++; u32 o[64]; i32 n = 0; ROUND(m, x, c) if (n < 64) o[n++] = after(m, c); for (i32 k = 0; k < n; k++) job(m, o[k], x, L2); if (o[0] > 0 && s < 31) s = 31; }
  }
  if (merge > 0) {
    f32 M2 = sq(size * merge); for (i32 b = 0; b < m->nb && did < most; b++) { const f32 *x = m->box + b * 6; if (x[0] > x[3] || far2(x, C) > R2) continue; for (i32 f = b << BSHIFT, e = f + BLOCK; f < e; f++) for (i32 k = 0; k < 3; k++) { const u32 *q = m->f + f * 4; if (q[0] == NONE || m->fl[f] & HIDDEN) break; u32 a = q[k], c = q[(k + 1) % 3]; V p = at(m->p, a), z = at(m->p, c); if (len2(sub(p, z)) > M2 || len2(sub(p, C)) > R2 || len2(sub(z, C)) > R2) continue; if (m->c[a * 4 + 3] || m->c[c * 4 + 3]) continue; if (m->os) { touch(m, a); } if (collapse(m, a, c, mix(p, z, 0.5f), 0.5f, 0.3f)) { did++; ROUND(m, a, y) moved(m, after(m, y)); moved(m, a); } } }
    /* Points that are gone must not be asked for their normals. */ i32 n = 0; for (i32 j = 0; j < m->ntv; j++) if (m->vh[m->tv[j]] != NONE) m->tv[n++] = m->tv[j]; else m->ts[m->tv[j]] = 0; m->ntv = n; n = 0; for (i32 j = 0; j < m->nhit; j++) if (m->vh[m->hit[j]] != NONE) m->hit[n++] = m->hit[j]; else m->os[m->hit[j]] = 0; m->nhit = n;
  }
  return did;
}
i32 OUT(is_free)(Mesh *m) { return m->free == 0; }
