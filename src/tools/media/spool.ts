/* Large files are written to the disk while they are made. A browser keeps a Blob in memory, up to gigabytes of it, before it thinks of the disk. */
const ROOM = 3.2e7, SMALL = 6.4e7, LINGER = 30 * 60_000, me = crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
const lock = (who: string) => `jpxo-spool-${who}`;
let count = 0, shelf: Promise<FileSystemDirectoryHandle | undefined> | undefined;

/** Deletes what tabs left behind that are closed by now. A tab that is still open holds its lock. */
async function sweep(dir: FileSystemDirectoryHandle) {
  const gone = new Map<string, boolean>(), old: string[] = [];
  for await (const name of (dir as unknown as { keys: () => AsyncIterable<string> }).keys()) {
    const who = name.split('~')[0]; if (who === me) continue;
    if (!gone.has(who)) gone.set(who, await navigator.locks.request(lock(who), { ifAvailable: true }, (l) => !!l));
    if (gone.get(who)) old.push(name);
  }
  for (const name of old) await dir.removeEntry(name).catch(() => undefined);
}
/** The folder for it, which no web page but this one sees. Not every browser has it, and a private window may refuse. */
const open = () => (shelf ??= (async () => {
  if (!navigator.storage?.getDirectory || !navigator.locks || !('createWritable' in FileSystemFileHandle.prototype)) return undefined;
  await new Promise<void>((held) => void navigator.locks.request(lock(me), () => { held(); return new Promise(() => undefined); }));
  const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('spool', { create: true }); void sweep(dir).catch(() => undefined); return dir;
})().catch(() => undefined));
if (typeof window !== 'undefined') setTimeout(() => void open(), 8000);

const drop = async (names: string[]) => { const dir = await open(); for (const n of names) await dir?.removeEntry(n).catch(() => undefined); };
/** Once nobody holds the finished file any more it goes, but not at once: it may still be on its way to the downloads. */
const watch = typeof FinalizationRegistry === 'undefined' ? undefined : new FinalizationRegistry<string[]>((names) => setTimeout(() => void drop(names), LINGER));

export interface Spool {
  /** Takes the next piece. It may not be changed afterwards. */ push: (b: Uint8Array) => void;
  size: () => number;
  /** Waits until not much is left to be written. Whoever makes a long file asks for it now and then. */ ready: () => Promise<void>;
  /** The file, with something in front of what was pushed. */ end: (front: BlobPart[], type: string) => Promise<Blob>;
  /** Throws all of it away, unless it was finished. */ stop: () => void;
}
/** Collects a file piece by piece. Small ones stay in memory, and so does whatever the disk has no room for. */
export function spool(): Spool {
  const out: BlobPart[] = [], names: string[] = []; let held: Uint8Array[] = [], room = 0, size = 0, left = 0, full = false, over = false, line = Promise.resolve();
  const save = async (i: number) => {
    const b = out[i] as Blob, dir = full || over ? undefined : await open(); if (!dir) return; const name = `${me}~${count++}`;
    try { const h = await dir.getFileHandle(name, { create: true }), w = await h.createWritable(); try { await w.write(b); await w.close(); } catch (e) { await w.abort().catch(() => undefined); throw e; } const f = await h.getFile(); if (f.size !== b.size) throw new Error('cut short'); out[i] = f; names.push(name); }
    catch { full = true; await dir.removeEntry(name).catch(() => undefined); }
  };
  const pass = () => {
    if (!held.length) return; out.push(new Blob(held as BlobPart[])); held = []; room = 0; if (size < SMALL) return;
    for (; next < out.length; next++) { const i = next; left++; line = line.then(() => save(i)).finally(() => { left--; }); }
  };
  let next = 0;
  return {
    push: (b) => { held.push(b); room += b.length; size += b.length; if (room > ROOM) pass(); }, size: () => size, ready: async () => { if (left > 1) await line; },
    end: async (front, type) => { pass(); await line; over = true; const b = new Blob([...front, ...out], { type }); if (names.length) watch?.register(b, names); return b; },
    stop: () => { if (over) return; over = true; held = []; out.length = 0; void line.then(() => drop(names)); },
  };
}
