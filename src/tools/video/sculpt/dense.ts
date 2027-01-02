import { denseBy, type Dense } from '../mesh/nodes';
import type { Mesh } from '../mesh/mesh';
import type { Net } from '../render/scene';

/** Sculpts in a project of the 3D and Video studios. One that is dense lies there as a file of plain numbers: first how many faces and points there are, then four corners a face, where the last may be empty, then three numbers a point. */
const NONE = 0xffffffff, MARK = 0x4a585344; let made = 0;
/** Up to this many faces a sculpt is an ordinary mesh there, whose points can be moved one by one. */
export const FEW = 24000;
export const toFile = (f: Uint32Array, p: Float32Array): Blob => new Blob([new Uint32Array([MARK, 1, f.length / 4, p.length / 3]), f as Uint32Array<ArrayBuffer>, p as Float32Array<ArrayBuffer>], { type: 'application/x-jpxo-mesh' });
export const fromFile = (b: ArrayBuffer): { f: Uint32Array; p: Float32Array } => { const h = new Uint32Array(b, 0, 4); if (h[0] !== MARK) throw new Error('This is not a mesh'); return { f: new Uint32Array(b, 16, h[2] * 4), p: new Float32Array(b, 16 + h[2] * 16, h[3] * 3) }; };
/** Triangles and which way each point faces, by the size of the faces round it. */
export const netOf = (f: Uint32Array, p: Float32Array): Net => {
  const n = p.length / 3, many = f.length / 4; let t = 0; for (let i = 0; i < many; i++) t += f[i * 4 + 3] === NONE ? 1 : 2; const x = new Float32Array(n * 4), face = new Float32Array(n * 4), tris = new Uint32Array(t * 3); t = 0;
  for (let i = 0; i < n; i++) { x[i * 4] = p[i * 3]; x[i * 4 + 1] = p[i * 3 + 1]; x[i * 4 + 2] = p[i * 3 + 2]; x[i * 4 + 3] = 1; }
  for (let i = 0; i < many; i++) { const a = f[i * 4], b = f[i * 4 + 1], c = f[i * 4 + 2], d = f[i * 4 + 3], four = d !== NONE, e = four ? d : c, A = a * 3, B = b * 3, C = c * 3, D = e * 3; tris[t++] = a; tris[t++] = b; tris[t++] = c; if (four) { tris[t++] = a; tris[t++] = c; tris[t++] = d; }
    /* Half the cross product of the two diagonals is right for three corners and for four. */ const q = four ? B : A, ux = p[C] - p[A], uy = p[C + 1] - p[A + 1], uz = p[C + 2] - p[A + 2], vx = four ? p[D] - p[q] : p[B] - p[A], vy = four ? p[D + 1] - p[q + 1] : p[B + 1] - p[A + 1], vz = four ? p[D + 2] - p[q + 2] : p[B + 2] - p[A + 2], s = four ? 1 : -1, nx = (uy * vz - uz * vy) * s, ny = (uz * vx - ux * vz) * s, nz = (ux * vy - uy * vx) * s;
    for (let k = 0; k < (four ? 4 : 3); k++) { const o = f[i * 4 + k] * 4; face[o] += nx; face[o + 1] += ny; face[o + 2] += nz; } }
  for (let i = 0; i < n; i++) { const o = i * 4, l = Math.hypot(face[o], face[o + 1], face[o + 2]) || 1; face[o] /= l; face[o + 1] /= l; face[o + 2] /= l; }
  made++; return { x, face, tris, moved: made, made };
};
export const meshOf = (f: Uint32Array, p: Float32Array): Mesh => { const l: number[][] = []; for (let i = 0; i < f.length; i += 4) l.push(f[i + 3] === NONE ? [f[i], f[i + 1], f[i + 2]] : [f[i], f[i + 1], f[i + 2], f[i + 3]]); return { v: Array.from(p), f: l, smooth: l.map(() => 1) }; };
/** What the open project holds, by the name of the file. */
const has = new Map<string, Dense & { raw: { f: Uint32Array; p: Float32Array } }>(), putIn = (id: string, b: ArrayBuffer) => { const raw = fromFile(b); let net: Net | undefined, mesh: Mesh | undefined; has.set(id, { raw, is: id, many: raw.f.length / 4, get net() { return (net ??= netOf(raw.f, raw.p)); }, ...(raw.f.length / 4 <= FEW && { mesh: () => (mesh ??= meshOf(raw.f, raw.p)) }) }); };
denseBy((id) => has.get(id));
/** Reads the file of a dense mesh, so that the scene can show it. */
export const take = async (id: string, file: Blob) => { if (!has.has(id)) putIn(id, await file.arrayBuffer()); };
export const rawOf = (id?: string) => (id ? has.get(id)?.raw : undefined);
