/* A project of any studio as one file: a line that says what it is, the project as text, and then the files and long lists of numbers one after the other.
   A design is written down the same way whether it is a file of its own or part of a video: its document, and its pictures as `~pic/` files. */

export type Studio = 'image' | 'video' | 'audio' | /** A show is kept as a video is, with shots for timelines. */ 'live';
const MARK = 'JPXO project 1\n', LISTS = { Float32Array, Uint8Array, Uint16Array, Float64Array, Int16Array, Uint8ClampedArray }; type Listed = keyof typeof LISTS;
interface Head<M> { meta: M; body: string; files: { id: string; name: string; type: string; at: number }[]; sizes: number[] }

export function bundle<M extends { kind: Studio }>(meta: M, content: unknown, all: Iterable<[string, Blob]>): Blob {
  const parts: Blob[] = [], put = (b: Blob) => parts.push(b) - 1;
  const body = JSON.stringify(content, (_k, v: unknown) => { const kind = ArrayBuffer.isView(v) && (Object.keys(LISTS) as Listed[]).find((n) => v instanceof LISTS[n]); return kind ? { $list: kind, at: put(new Blob([v as unknown as BlobPart])) } : v; }), files = [...all].map(([k, f]) => ({ id: k, name: f instanceof File ? f.name : k, type: f.type, at: put(f) }));
  const text = new TextEncoder().encode(JSON.stringify({ meta, body, files, sizes: parts.map((b) => b.size) })), size = new Uint8Array(4); new DataView(size.buffer).setUint32(0, text.length); return new Blob([MARK, size, text, ...parts], { type: 'application/octet-stream' });
}
async function headOf<M>(file: Blob): Promise<{ head: Head<M>; from: number } | null> {
  if ((await file.slice(0, MARK.length).text()) !== MARK) return null; const at = MARK.length + 4, n = new DataView(await file.slice(MARK.length, at).arrayBuffer()).getUint32(0); if (at + n > file.size) throw new Error('This file is not complete');
  return { head: JSON.parse(await file.slice(at, at + n).text()) as Head<M>, from: at + n };
}
/** What a project file says about itself, without opening it. Null for any other file. */
export const labelOf = async <M extends { kind: Studio }>(file: Blob): Promise<M | null> => (await headOf<M>(file))?.head.meta ?? null;
/** Reads a project file. Its files stay on the disk until they are asked for. */
export async function unbundle<M>(file: Blob): Promise<{ meta: M; body: unknown; files: Map<string, File> }> {
  const got = await headOf<M>(file); if (!got) throw new Error('This is not a project file'); const { head } = got;
  let { from } = got; const spots = head.sizes.map((s) => { const a = from; from += s; return [a, from] as const; }); if (from > file.size) throw new Error('This file is not complete');
  const part = (i: number) => file.slice(...spots[i]), lists: Promise<unknown>[] = [], body = JSON.parse(head.body) as unknown;
  const wake = (o: unknown): unknown => { if (!o || typeof o !== 'object') return o; const l = o as { $list?: Listed; at?: number }; if (l.$list && LISTS[l.$list]) return part(l.at!).arrayBuffer().then((b) => new LISTS[l.$list!](b)); for (const [k, v] of Object.entries(o)) { const w = wake(v); if (w instanceof Promise) lists.push(w.then((x) => { (o as Record<string, unknown>)[k] = x; })); } return o; }; wake(body); await Promise.all(lists);
  return { meta: head.meta, body, files: new Map(head.files.map((f) => [f.id, new File([part(f.at)], f.name, { type: f.type })])) };
}
