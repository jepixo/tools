/* Memory: a list of pieces in the order they lie. There are only hundreds of them, as everything large is one array. */
#include "base.h"
extern u8 __heap_base;
typedef struct Bit { u32 size; u32 used; struct Bit *next, *prev; } Bit;
static Bit *first = NULL, *hint = NULL;
#define HEAD 16
static u8 *top(void) { return (u8 *)(__builtin_wasm_memory_size(0) * 65536ul); }
static i32 more(u32 upto) { u32 has = (u32)__builtin_wasm_memory_size(0), want = (upto + 65535u) >> 16; if (want <= has) return 1; u32 by = want - has, wide = by + has / 8; if (__builtin_wasm_memory_grow(0, wide) != (unsigned long)-1) return 1; return __builtin_wasm_memory_grow(0, by) != (unsigned long)-1; }
void *OUT(alloc)(u32 bytes) {
  u32 n = (bytes + 31u) & ~15u; if (!first) { first = (Bit *)(((u32)&__heap_base + 15u) & ~15u); if (!more((u32)first + HEAD * 2)) __builtin_trap(); first->size = (u32)(top() - (u8 *)first) - HEAD; first->used = 0; first->next = first->prev = NULL; }
  Bit *b = first, *best = NULL, *last = first; for (; b; b = b->next) { if (!b->used && b->size >= n && (!best || b->size < best->size)) best = b; last = b; }
  if (!best) {
    if (last->used) { u8 *end = (u8 *)last + HEAD + last->size; if (!more((u32)end + HEAD + n)) { js_say(1, (f32)n); __builtin_trap(); } Bit *q = (Bit *)end; q->size = (u32)(top() - end) - HEAD; q->used = 0; q->prev = last; q->next = NULL; last->next = q; best = q; }
    else { if (!more((u32)last + HEAD + n)) { js_say(1, (f32)n); __builtin_trap(); } last->size = (u32)(top() - (u8 *)last) - HEAD; best = last; }
  }
  if (best->size >= n + HEAD + 64) { Bit *q = (Bit *)((u8 *)best + HEAD + n); q->size = best->size - n - HEAD; q->used = 0; q->prev = best; q->next = best->next; if (q->next) q->next->prev = q; best->next = q; best->size = n; }
  best->used = 1; return (u8 *)best + HEAD;
}
void OUT(release)(void *p) {
  if (!p) return; Bit *b = (Bit *)((u8 *)p - HEAD); b->used = 0; if (b->next && !b->next->used) { b->size += HEAD + b->next->size; b->next = b->next->next; if (b->next) b->next->prev = b; }
  if (b->prev && !b->prev->used) { b->prev->size += HEAD + b->size; b->prev->next = b->next; if (b->next) b->next->prev = b->prev; }
}
void *widen(void *p, u32 had, u32 bytes) { void *q = alloc(bytes); if (p) { memcpy(q, p, had < bytes ? had : bytes); release(p); } return q; }
/* How much is taken. */
f64 OUT(taken)(void) { f64 s = 0; for (Bit *b = first; b; b = b->next) if (b->used) s += b->size; return s; }
void *memcpy(void *a, const void *b, unsigned long n) { __builtin_memcpy_inline(a, b, 0); u8 *x = a; const u8 *y = b; __asm__("local.get %0\nlocal.get %1\nlocal.get %2\nmemory.copy 0, 0" : : "r"(x), "r"(y), "r"(n)); return a; }
void *memmove(void *a, const void *b, unsigned long n) { return memcpy(a, b, n); }
void *memset(void *a, int c, unsigned long n) { __asm__("local.get %0\nlocal.get %1\nlocal.get %2\nmemory.fill 0" : : "r"(a), "r"(c), "r"(n)); return a; }
u32 dice(u32 *s) { u32 x = *s ? *s : 0x9e3779b9u; x ^= x << 13; x ^= x >> 17; x ^= x << 5; return *s = x; }
