/** Keeps the attached files in this browser (IndexedDB), so they are still there after a refresh. Nothing is sent anywhere. */
export interface Kept { files: File[]; text: string; textName: string }
const NONE: Kept = { files: [], text: '', textName: '' };

const db = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('jpxo-files', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('files'); r.result.createObjectStore('text'); };
  r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error);
});
const ask = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

// Each file is stored under a key that grows over time, which keeps their order. Two open tabs only touch the files they know.
const keys = new Map<File, number>(); let last = 0, savedText = '';
/** When a file was put into the workspace. */
export const addedAt = (f: File) => (keys.has(f) ? keys.get(f)! / 1000 : Date.now());
/** What a file is known by for as long as it stays in the workspace, also after a refresh or a new name. The same file added again is another one. */
export const keyOf = (f: File) => keys.get(f);
const nextKey = () => (last = Math.max(last + 1, Date.now() * 1000));

async function read(isLate: () => boolean): Promise<Kept> {
  const d = await db();
  try {
    const t = d.transaction(['files', 'text']);
    const [ids, files, note] = await Promise.all([ask(t.objectStore('files').getAllKeys()), ask(t.objectStore('files').getAll()) as Promise<File[]>, ask(t.objectStore('text').get('text')) as Promise<{ text: string; name: string } | undefined>]);
    if (isLate()) return NONE;
    files.forEach((f, i) => keys.set(f, ids[i] as number)); last = Math.max(0, ...(ids as number[])); savedText = note?.text ?? '';
    return { files, text: savedText, textName: note?.name ?? '' };
  } finally { d.close(); }
}

/** What was attached last time. Storage that is blocked or stuck never holds the app back. */
export function loadKept(): Promise<Kept> {
  let late = false;
  return Promise.race([
    read(() => late).catch((e) => { console.warn('Could not read the kept files', e); return NONE; }),
    new Promise<Kept>((ok) => setTimeout(() => { late = true; ok(NONE); }, 3000)),
  ]);
}

const changed = new Set<File>();
/** A renamed file is a new one to the browser. It keeps its place among the stored ones. */
export function renamed(from: File, to: File) { const k = keys.get(from); if (k === undefined) return; keys.delete(from); keys.set(to, k); changed.delete(from); changed.add(to); }

let queue: Promise<unknown> = Promise.resolve(), asked = false;
/** Brings the stored files in line with the attached ones. Rejects when the browser has no room for them. */
export function keep({ files, text, textName }: Kept): Promise<void> {
  const now = new Set(files);
  const added = files.filter((f) => !keys.has(f)).map((f) => { const k = nextKey(); keys.set(f, k); return [f, k] as const; });
  for (const f of changed) if (now.has(f)) added.push([f, keys.get(f)!]);
  changed.clear();
  const gone = [...keys].filter(([f]) => !now.has(f)).map(([f, k]) => { keys.delete(f); return k; });
  const note = text !== savedText; savedText = text;
  if (!added.length && !gone.length && !note) return Promise.resolve();
  // Asks the browser not to clear these when the disk runs low.
  if (added.length && !asked) { asked = true; void navigator.storage?.persist?.().catch(() => false); }
  const run = async () => {
    const d = await db();
    const write = (work: (t: IDBTransaction) => void) => new Promise<void>((ok, no) => { const t = d.transaction(['files', 'text'], 'readwrite'); t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error); work(t); });
    try {
      if (gone.length || note) await write((t) => { gone.forEach((k) => t.objectStore('files').delete(k)); if (note) { if (text) t.objectStore('text').put({ text, name: textName }, 'text'); else t.objectStore('text').delete('text'); } });
      // One at a time, so a file that is too big does not take the others with it.
      let failed: unknown; for (const [f, k] of added) await write((t) => { t.objectStore('files').put(f, k); }).catch((e) => { failed = e ?? new Error('not stored'); });
      if (failed) throw failed;
    } finally { d.close(); }
  };
  const mine = queue.then(run); queue = mine.catch(() => undefined); return mine;
}
