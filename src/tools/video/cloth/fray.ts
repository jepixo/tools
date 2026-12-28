/** Where a sheet is torn, as a small picture of it. The net can only split along its own lines, and that shows as steps. So the picture of the cloth does not end where the net ends:
 *  it ends along a wandering line a little inside of it, and from there on only loose threads are left. This says how far each place is from the nearest tear. */
export interface Fray { w: number; h: number; /** Two numbers a point: how close a tear is (255 is on it), and whether it runs along the sheet (255) or up (0). */ d: Uint8Array }
/** Points of the picture for each square of the net, and how many squares far a tear is felt. */
const EACH = 4, REACH = 3;
/** `torn` has six numbers for each side of a square that is open now and was not in the beginning: which sheet, from where to where in metres, and how far open it is. */
export function fray(torn: Float32Array, piece: number, size: readonly [number, number], gap: number): Fray | undefined {
  const w = Math.min(1024, Math.max(2, Math.round((size[0] / gap) * EACH))), h = Math.min(1024, Math.max(2, Math.round((size[1] / gap) * EACH))), sx = size[0] / w, sy = size[1] / h; let all: Float32Array | undefined, flat: Float32Array | undefined;
  for (let i = 0; i < torn.length; i += 6) {
    if (torn[i] !== piece) continue; all ??= new Float32Array(w * h); flat ??= new Float32Array(w * h); const [, u0, v0, u1, v1, much] = torn.subarray(i, i + 6), across = Math.abs(u1 - u0) > Math.abs(v1 - v0), l = Math.sqrt((u1 - u0) ** 2 + (v1 - v0) ** 2), far = gap * REACH + l / 2, a = (u0 + u1) / 2, b = (v0 + v1) / 2;
    for (let y = Math.max(0, Math.floor((b - far) / sy)); y <= Math.min(h - 1, Math.ceil((b + far) / sy)); y++) for (let x = Math.max(0, Math.floor((a - far) / sx)); x <= Math.min(w - 1, Math.ceil((a + far) / sx)); x++) {
      // The pull of a straight piece of line on a place. Along an endless line it is one over how far away that is, and corners pull from two sides, so they come out round.
      const p = (x + 0.5) * sx, q = (y + 0.5) * sy, along = across ? p - Math.min(u0, u1) : q - Math.min(v0, v1), off = Math.max(gap * 0.02, Math.abs(across ? q - b : p - a)), t = ((fan(along / off) - fan((along - l) / off)) / off) * much, o = y * w + x; if (t <= 0) continue; all[o] += t; if (across) flat[o] += t;
    }
  }
  if (!all || !flat) return undefined; const d = new Uint8Array(w * h * 2); for (let o = 0; o < w * h; o++) if (all[o] > 0) { const s = 3.14159 / all[o] / gap; d[o * 2] = Math.round(255 / (1 + s)); d[o * 2 + 1] = Math.round((255 * flat[o]) / all[o]); } return { w, h, d };
}
/** The arc tangent, closely enough. */
const fan = (x: number) => { const a = Math.abs(x), z = a > 1 ? 1 / a : a, r = z * (0.9724 - 0.1919 * z * z); return Math.sign(x) * (a > 1 ? 1.5708 - r : r); };
