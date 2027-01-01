/* What every part of the sculpting engine stands on: numbers, memory, and the mesh itself.
   There is no C library here. The page hands over sine and its family, and everything lies in one memory that the page can read. */
#pragma once
#include <wasm_simd128.h>
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32; typedef unsigned long long u64; typedef int i32; typedef float f32; typedef double f64;
#define OUT(name) __attribute__((export_name(#name), used)) name
#define IN static inline __attribute__((always_inline))
#define NONE 0xffffffffu
#define NULL ((void *)0)
extern f32 js_sin(f32), js_cos(f32), js_pow(f32, f32), js_exp(f32), js_acos(f32), js_atan2(f32, f32), js_log(f32);
extern void js_say(i32 what, f32 a);

IN f32 sq(f32 x) { return x * x; }
IN f32 root(f32 x) { return __builtin_sqrtf(x); }
IN f32 mag(f32 x) { return __builtin_fabsf(x); }
IN f32 low(f32 a, f32 b) { return a < b ? a : b; }
IN f32 high(f32 a, f32 b) { return a > b ? a : b; }
IN f32 hold(f32 x, f32 a, f32 b) { return x < a ? a : x > b ? b : x; }
IN f32 down(f32 x) { return __builtin_floorf(x); }
IN i32 lowi(i32 a, i32 b) { return a < b ? a : b; }
IN i32 highi(i32 a, i32 b) { return a > b ? a : b; }
IN f32 soft(f32 t) { return t * t * (3 - 2 * t); }

typedef struct { f32 x, y, z; } V;
IN V v(f32 x, f32 y, f32 z) { V r = {x, y, z}; return r; }
IN V at(const f32 *p, u32 i) { return v(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); }
IN void put(f32 *p, u32 i, V a) { p[i * 3] = a.x; p[i * 3 + 1] = a.y; p[i * 3 + 2] = a.z; }
IN V add(V a, V b) { return v(a.x + b.x, a.y + b.y, a.z + b.z); }
IN V sub(V a, V b) { return v(a.x - b.x, a.y - b.y, a.z - b.z); }
IN V mul(V a, f32 k) { return v(a.x * k, a.y * k, a.z * k); }
IN V madd(V a, V b, f32 k) { return v(a.x + b.x * k, a.y + b.y * k, a.z + b.z * k); }
IN V mix(V a, V b, f32 k) { return madd(a, sub(b, a), k); }
IN f32 dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
IN V cross(V a, V b) { return v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
IN f32 len2(V a) { return dot(a, a); }
IN f32 len(V a) { return root(dot(a, a)); }
IN V unit(V a) { f32 l = len(a); return l > 1e-20f ? mul(a, 1 / l) : v(0, 0, 0); }
/* Two directions square to this one. */
IN void sides(V n, V *a, V *b) { *a = unit(cross(mag(n.y) < 0.9f ? v(0, 1, 0) : v(1, 0, 0), n)); *b = cross(n, *a); }

void *memcpy(void *a, const void *b, unsigned long n);
void *memset(void *a, int c, unsigned long n);
void *memmove(void *a, const void *b, unsigned long n);
void *alloc(u32 bytes);
void release(void *p);
/* Room for more of the same, with what was in it. */
void *widen(void *p, u32 had, u32 bytes);
#define NEW(T, n) ((T *)alloc((u32)(n) * sizeof(T)))
#define ZERO(T, n) ((T *)memset(alloc((u32)(n) * sizeof(T)), 0, (u32)(n) * sizeof(T)))

/* Faces come in blocks of 256 places. A block has a box round it, and its own piece of the index buffer. */
#define BLOCK 256
#define BSHIFT 8
/* Points go to the graphics card in pieces of this many. */
#define PIECE 512
#define PSHIFT 9
#define HIDDEN 1
typedef struct {
  i32 nv, nf;          /* points and places for faces in use */
  i32 cv, cf;          /* room for that many */
  i32 nb;              /* blocks */
  i32 live;            /* faces that are really there */
  f32 *p, *n;          /* places and normals of points */
  u32 *gn;             /* normals as the graphics card takes them */
  u8 *c;               /* colour of a point; the fourth number is its mask, 255 is untouchable */
  u32 *f;              /* four points a face, the last one NONE if it has three; a free place has NONE first */
  f32 *fn;             /* normals of faces, as long as their area */
  u16 *g;              /* the group of a face */
  u8 *fl;              /* 1: hidden */
  f32 *uv;             /* eight numbers a face, or nothing */
  u8 *cr;              /* for each corner of a face how sharp the edge is that begins there, or nothing */
  u8 *mt;              /* the material of a point, or nothing */
  u32 *vh, *cn;        /* one corner of each point, and for each corner the next one at the same point: a ring */
  f32 *box;            /* six numbers a block */
  u8 *bd;              /* 1: the box has to be made anew, 2: its triangles have changed, 4: its groups have, 8: a brush has reached it, 16: its faces look another way */
  u8 *vd;              /* a piece of points has changed: 1 places and normals, 2 colours and mask */
  u32 *vs, *fs;        /* when a point and a face were last looked at */
  u32 tick;
  /* What a stroke has touched, and how it was before. */
  f32 *op, *on; u8 *oc; f32 *lay; u32 *os; u32 stroke; u32 *hit; i32 nhit;
  u32 *tv; i32 ntv; u32 *ts; u32 tt; /* moved since normals were last made */
  i32 free;            /* 0: its triangles can be cut and joined while it is worked on */
  u32 *fv; i32 nfv, cfv; /* points that no face uses any more */
  i32 holes;           /* free places for faces */
  f32 *mo;             /* a stored form to go back to */
  f32 *dt; u8 *c0;     /* how this form differs from its smoothed lower one, in the frame of each point; the colours it had when it was left */
  u32 *bp, *bl; i32 own; /* every point that is seen, once, under the first block that uses it; 0 when it has to be made anew */
  f32 *cone; i32 cones; /* which way the faces of a block look: an axis and how far they stray from it; 0 when none was made */
  i32 marks;           /* marks since the boxes were last made tight */
  f32 *hb;             /* boxes for finding the nearest place, made when needed */ i32 hn;
} Mesh;
IN i32 many(const Mesh *m, u32 f) { return m->f[f * 4 + 3] == NONE ? 3 : 4; }
/* Goes round the faces of a point: c is a corner, c >> 2 its face, c & 3 which corner of it. */
#define ROUND(m, i, c) for (u32 c = (m)->vh[i], first_ = c, go_ = c != NONE; go_; c = (m)->cn[c], go_ = c != first_)
IN u32 after(const Mesh *m, u32 c) { u32 f = c & ~3u, k = (c & 3) + 1; return m->f[f + (k == 4 || (k == 3 && m->f[f + 3] == NONE) ? 0 : k)]; }
IN u32 before(const Mesh *m, u32 c) { u32 f = c & ~3u, k = c & 3; return m->f[f + (k ? k - 1 : m->f[f + 3] == NONE ? 2 : 3)]; }
IN V faceway(const Mesh *m, u32 f) { const u32 *q = m->f + f * 4; V a = at(m->p, q[0]), b = at(m->p, q[1]), c = at(m->p, q[2]); return q[3] == NONE ? mul(cross(sub(b, a), sub(c, a)), 0.5f) : mul(cross(sub(c, a), sub(at(m->p, q[3]), b)), 0.5f); }
IN V faceheart(const Mesh *m, u32 f) { const u32 *q = m->f + f * 4; V s = add(add(at(m->p, q[0]), at(m->p, q[1])), at(m->p, q[2])); return q[3] == NONE ? mul(s, 1 / 3.f) : mul(add(s, at(m->p, q[3])), 0.25f); }
/* Three numbers at once. Every array has room for the fourth that is read with them. */
IN v128_t at4(const f32 *p, u32 i) { return wasm_v128_load(p + i * 3); }
IN void put3(f32 *p, u32 i, v128_t a) { p += i * 3; wasm_v128_store64_lane(p, a, 0); wasm_v128_store32_lane(p + 2, a, 2); }
IN v128_t facefast(const Mesh *m, u32 f) { const u32 *q = m->f + f * 4; v128_t a = at4(m->p, q[0]), b = at4(m->p, q[1]), c = at4(m->p, q[2]), e, g; if (q[3] == NONE) { e = wasm_f32x4_sub(b, a); g = wasm_f32x4_sub(c, a); } else { e = wasm_f32x4_sub(c, a); g = wasm_f32x4_sub(at4(m->p, q[3]), b); } v128_t r = wasm_f32x4_sub(wasm_f32x4_mul(e, wasm_i32x4_shuffle(g, g, 1, 2, 0, 3)), wasm_f32x4_mul(wasm_i32x4_shuffle(e, e, 1, 2, 0, 3), g)); return wasm_f32x4_mul(wasm_i32x4_shuffle(r, r, 1, 2, 0, 3), wasm_f32x4_splat(0.5f)); }
IN u32 packed(V n) { i32 x = (i32)(n.x * 511.f), y = (i32)(n.y * 511.f), z = (i32)(n.z * 511.f); return (x & 1023) | (y & 1023) << 10 | (z & 1023) << 20; }
IN V turned(const f32 *t, V a) { return v(t[0] * a.x + t[3] * a.y + t[6] * a.z + t[9], t[1] * a.x + t[4] * a.y + t[7] * a.z + t[10], t[2] * a.x + t[5] * a.y + t[8] * a.z + t[11]); }

Mesh *mesh_new(i32 nv, i32 nf);
void mesh_free(Mesh *m);
void mesh_ready(Mesh *m, i32 sorted);
void mesh_ways(Mesh *m);
void mesh_links(Mesh *m);
void mesh_boxes(Mesh *m);
void mesh_all(Mesh *m, i32 what);
void mesh_room(Mesh *m, i32 nv, i32 nf);
void touch(Mesh *m, u32 i);
void moved(Mesh *m, u32 i);
void commit(Mesh *m);
void owners(Mesh *m);
void mesh_box(Mesh *m, f32 *o, i32 seen);
void flip(Mesh *m);
void smooth_all(Mesh *m, i32 times, f32 by, i32 back, i32 masked, i32 borders);
u32 dice(u32 *s);
V ringof(const Mesh *m, u32 i, const f32 *P);
f32 hollow(const Mesh *m, u32 i);
f32 noise3(f32 x, f32 y, f32 z);
typedef struct { i32 f; V q; f32 d2; f32 w[4]; } Near;
void near_make(Mesh *m);
Near nearest(Mesh *m, V p, f32 most2, i32 begin);
void nonear(Mesh *m);
i32 link_edge(Mesh *m, u32 a, u32 b, u32 *faces, i32 most);
void corner_on(Mesh *m, u32 c, u32 i);
void corner_off(Mesh *m, u32 c, u32 i);
i32 split_edge(Mesh *m, u32 a, u32 b, V p, f32 k);
i32 collapse(Mesh *m, u32 a, u32 b, V p, f32 k, f32 flat);
i32 pointnew(Mesh *m);
i32 facenew(Mesh *m, i32 b, u32 x, u32 y, u32 z, i32 like);
void facegone(Mesh *m, u32 f);
IN f32 chance(u32 *s) { return (dice(s) >> 8) * (1.f / 16777216.f); }
