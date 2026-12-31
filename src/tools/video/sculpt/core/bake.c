/* Pictures for a coarse mesh out of a fine one: which way the fine surface faces, how far it lies above the coarse one, and its colour. */
#include "base.h"
/* `way`, `hue`: four bytes a point of the picture, `rise`: one number. The last byte of `hue` takes what the masks of the fine mesh say, which is how shade gets in, the last of `way` is 255 where there is something. Row 0 is the top of the picture. */
void OUT(bake)(Mesh *low_, Mesh *fine, i32 size, f32 most, u8 *way, u8 *hue, f32 *rise) {
  if (!low_->uv) return; near_make(fine); i32 last = -1; memset(way, 0, size * size * 4);
  for (i32 f = 0; f < low_->nf; f++) {
    const u32 *q = low_->f + f * 4; if (q[0] == NONE) continue; const f32 *u = low_->uv + f * 8;
    for (i32 h = 0; h < (q[3] == NONE ? 1 : 2); h++) {
      i32 k[3] = {0, 1 + h, 2 + h}; f32 x[3], y[3]; V P[3], N[3]; for (i32 e = 0; e < 3; e++) { x[e] = u[k[e] * 2] * size; y[e] = (1 - u[k[e] * 2 + 1]) * size; P[e] = at(low_->p, q[k[e]]); N[e] = at(low_->n, q[k[e]]); }
      f32 dx1 = x[1] - x[0], dy1 = y[1] - y[0], dx2 = x[2] - x[0], dy2 = y[2] - y[0], area = dx1 * dy2 - dx2 * dy1; if (mag(area) < 1e-9f) continue; f32 r = 1 / area;
      /* The direction in which the picture goes right, on the surface. Its y goes down, so the other one is turned round. */ V a = sub(P[1], P[0]), b = sub(P[2], P[0]), T = mul(sub(mul(a, dy2), mul(b, dy1)), r), B = mul(sub(mul(a, dx2), mul(b, dx1)), r);
      i32 x0 = highi(0, (i32)(low(x[0], low(x[1], x[2])) - 0.5f)), x1 = lowi(size - 1, (i32)(high(x[0], high(x[1], x[2])) + 0.5f)), y0 = highi(0, (i32)(low(y[0], low(y[1], y[2])) - 0.5f)), y1 = lowi(size - 1, (i32)(high(y[0], high(y[1], y[2])) + 0.5f));
      for (i32 j = y0; j <= y1; j++) for (i32 i = x0; i <= x1; i++) {
        f32 cx = i + 0.5f - x[0], cy = j + 0.5f - y[0], s = (cx * dy2 - cy * dx2) * r, t = (cy * dx1 - cx * dy1) * r, w = 1 - s - t; if (s < -1e-4f || t < -1e-4f || w < -1e-4f) continue; i32 o = j * size + i;
        V p = add(add(mul(P[0], w), mul(P[1], s)), mul(P[2], t)), n = unit(add(add(mul(N[0], w), mul(N[1], s)), mul(N[2], t))), z = p; i32 g = -1; f32 d = along(fine, p, n, most, &g, 3); if (g >= 0 && dot(faceway(fine, g), n) <= 0) g = -1; if (g >= 0) z = madd(p, n, d); Near c = nearest(fine, z, 1e30f, g >= 0 ? g : last); if (c.f < 0) continue; last = c.f; if (g < 0) d = dot(sub(c.q, p), n);
        const u32 *v_ = fine->f + c.f * 4; V m = v(0, 0, 0); f32 col[4] = {0, 0, 0, 0}; for (i32 e = 0; e < 4; e++) if (v_[e] != NONE) { m = madd(m, at(fine->n, v_[e]), c.w[e]); for (i32 l = 0; l < 4; l++) col[l] += fine->c[v_[e] * 4 + l] * c.w[e]; } m = unit(m);
        V tx = unit(madd(T, n, -dot(T, n))), ty = cross(n, tx); if (dot(ty, B) > 0) ty = mul(ty, -1); f32 l[3] = {dot(m, tx), dot(m, ty), dot(m, n)}; for (i32 e = 0; e < 3; e++) way[o * 4 + e] = (u8)hold(l[e] * 127.5f + 128, 0, 255); way[o * 4 + 3] = 255; for (i32 e = 0; e < 4; e++) hue[o * 4 + e] = (u8)hold(col[e] + 0.5f, 0, 255); rise[o] = d;
      }
    }
  }
}
/* Goes on past the edges of the pieces, so that no gap shows when the picture is made smaller. */
void OUT(bake_edge)(i32 size, u8 *way, u8 *hue, f32 *rise, i32 wide) {
  u8 *was = NEW(u8, size * size); for (i32 t = 0; t < wide; t++) { for (i32 i = 0; i < size * size; i++) was[i] = way[i * 4 + 3]; for (i32 j = 0; j < size; j++) for (i32 i = 0; i < size; i++) { i32 o = j * size + i; if (was[o]) continue; i32 n = 0, a[8] = {0}; f32 r = 0; for (i32 y = -1; y < 2; y++) for (i32 x = -1; x < 2; x++) { i32 X = i + x, Y = j + y; if (X < 0 || Y < 0 || X >= size || Y >= size) continue; i32 q = Y * size + X; if (!was[q]) continue; n++; for (i32 e = 0; e < 3; e++) a[e] += way[q * 4 + e]; for (i32 e = 0; e < 4; e++) a[4 + e] += hue[q * 4 + e]; r += rise[q]; } if (!n) continue; for (i32 e = 0; e < 3; e++) way[o * 4 + e] = (u8)(a[e] / n); way[o * 4 + 3] = 1; for (i32 e = 0; e < 4; e++) hue[o * 4 + e] = (u8)(a[4 + e] / n); rise[o] = r / n; } } release(was);
}
