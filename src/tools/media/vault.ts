import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { keyOf } from '../../app/keep';
import { toast } from '../../ui';
import { uid } from './kit';
import type { Op } from './merge';
import { bundle, unbundle } from './pack';
import { Crowd, Room, type Here, type Side } from './together';

/* Projects of the studios, kept in this browser (IndexedDB) together with the files they use. Nothing is sent anywhere.
   A file is stored once, however many projects and earlier versions use it, and goes when the last of them does. */

/** What the design studios make. */
export type Design = 'image' | 'pdf' | 'vector' | 'write' | 'sheet' | 'slides';
export type Kind = 'video' | 'audio' | 'live' | Design;
export const isDesign = (k: Kind): k is Design => k !== 'video' && k !== 'audio' && k !== 'live';
/** An earlier version of a project. Its body has a record of its own. */
export interface Back { at: number; files: Record<string, number>; length: number }
export interface Meta { id: string; kind: Kind; name: string; made: number; changed: number; /** Seconds. */ length: number; thumb?: string; /** Such as its size in pixels. */ note?: string; /** Its files and how large each is. */ files: Record<string, number>; backs?: Back[]; /** The files in the workspace it was made from. */ from?: number[] }
/** What a studio hands over to be stored. A file is only asked for when it is not stored yet. */
export interface Pack { body: unknown; files: [string, () => Blob | Promise<Blob>][]; length: number; thumb?: string; note?: string }
interface Stored { at: number; file: Blob }

const db = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('jpxo-projects', 1);
  r.onupgradeneeded = () => { for (const s of ['list', 'body', 'backs', 'files']) r.result.createObjectStore(s); };
  r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error ?? new Error('The storage is blocked'));
});
const ask = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
type Store = 'list' | 'body' | 'backs' | 'files';
/** One go at the storage: everything in it happens, or nothing does. */
async function go<T>(stores: Store[], mode: IDBTransactionMode, work: (s: (name: Store) => IDBObjectStore) => Promise<T> | T): Promise<T> {
  const d = await db(); try { const t = d.transaction(stores, mode), done = new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error ?? new Error('Not stored')); }); done.catch(() => undefined); let out: T; try { out = await work((n) => t.objectStore(n)); } catch (e) { try { t.abort(); } catch { /* it already did */ } throw e; } await done; return out; } finally { d.close(); }
}

const hear = new Set<() => void>(), wire = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel('jpxo-projects'), tell = () => { hear.forEach((f) => f()); wire?.postMessage(1); }; wire?.addEventListener('message', () => hear.forEach((f) => f()));
/** Calls back when a project was added, changed or deleted, here or in another tab. */
export const watch = (on: () => void) => { hear.add(on); return () => { hear.delete(on); }; };

export const all = async (kind: Kind) => (await go(['list'], 'readonly', (s) => ask(s('list').getAll()) as Promise<Meta[]>)).filter((m) => m.kind === kind).sort((a, b) => b.changed - a.changed);
/** Every file that some project or earlier version still needs. */
const needed = (l: Meta[]) => new Set(l.flatMap((m) => [m, ...(m.backs ?? [])].flatMap((x) => Object.keys(x.files))));
const keysOf = (l: File[]) => l.flatMap((f) => keyOf(f) ?? []);
/** The project last worked on that was made from these files of the workspace. With a file among them that is in no project yet there is none. */
async function madeOf(list: Meta[], files: File[]): Promise<string | undefined> {
  const found: Meta[] = [];
  for (const f of files) {
    const key = keyOf(f); if (key === undefined) return undefined; const mine = list.filter((m) => m.from?.includes(key));
    // A film or sound project that does not say what it was made from began with the first file in it.
    for (const m of list) { const [id, size] = Object.entries(m.files)[0] ?? []; if (m.from || isDesign(m.kind) || size !== f.size || m.made < key / 1000) continue; const g = ((await go(['files'], 'readonly', (s) => ask(s('files').get(id!)))) as Stored | undefined)?.file; if (g instanceof File && g.name === f.name && g.lastModified === f.lastModified) mine.push(m); }
    if (!mine.length) return undefined; found.push(...mine);
  }
  return found.sort((a, b) => b.changed - a.changed)[0]?.id;
}
export const sizeOf = (m: Meta) => Object.values(m.files).reduce((a, b) => a + b, 0);

/** An earlier version is put aside every so often, and older ones are thinned out. */
const EVERY = 10 * 60e3, MOST = 10;
/** Writes a project down. Files go first, one by one, so that a large one cannot take the rest with it. */
async function store(m: Meta, p: Pack): Promise<Meta> {
  const files: Record<string, number> = {}, had = await go(['list', 'files'], 'readonly', async (s) => { const meta = (await ask(s('list').get(m.id))) as Meta | undefined, keys = new Set((await ask(s('files').getAllKeys())) as string[]); return { meta, keys }; });
  for (const [id, get] of p.files) {
    const known = had.keys.has(id) ? had.meta?.files[id] ?? m.files[id] : undefined; if (known !== undefined) { files[id] = known; continue; }
    const file = await get(); files[id] = file.size; if (!had.keys.has(id)) await go(['files'], 'readwrite', (s) => { s('files').put({ at: Date.now(), file } satisfies Stored, id); });
  }
  const next = await go(['list', 'body', 'backs'], 'readwrite', async (s) => {
    const old = (await ask(s('list').get(m.id))) as Meta | undefined, backs = [...(old?.backs ?? [])];
    if (old && Date.now() - (backs.at(-1)?.at ?? old.made) > EVERY) {
      const body = await ask(s('body').get(m.id)); s('backs').put(body, `${m.id}/${old.changed}`); backs.push({ at: old.changed, files: old.files, length: old.length });
      // The one that leaves the smallest hole goes first, so a few old ones stay.
      while (backs.length > MOST) { let at = 1; for (let i = 1; i < backs.length - 1; i++) if (backs[i + 1].at - backs[i - 1].at < backs[at + 1].at - backs[at - 1].at) at = i; s('backs').delete(`${m.id}/${backs[at].at}`); backs.splice(at, 1); }
    }
    const meta: Meta = { ...m, made: old?.made ?? m.made, changed: Date.now(), files, length: p.length, thumb: p.thumb ?? old?.thumb, note: p.note, backs }; s('list').put(meta, m.id); s('body').put(p.body, m.id); return meta;
  });
  // Painting makes a new picture with every stroke, so what no project needs any more goes at once.
  if (isDesign(m.kind)) await go(['list', 'files'], 'readwrite', async (s) => { const keep = needed((await ask(s('list').getAll())) as Meta[]); for (const k of Object.keys(had.meta?.files ?? {})) if (!keep.has(k)) s('files').delete(k); });
  tell(); return next;
}
/** Deletes files nobody needs. New ones are spared: their project may still be on its way. */
const sweep = () => go(['list', 'files'], 'readwrite', async (s) => {
  const keep = needed((await ask(s('list').getAll())) as Meta[]), keys = (await ask(s('files').getAllKeys())) as string[]; for (const k of keys) if (!keep.has(k)) { const f = (await ask(s('files').get(k))) as Stored | undefined; if (!f || Date.now() - f.at > 3600e3) s('files').delete(k); }
});
export async function remove(id: string) {
  await go(['list', 'body', 'backs', 'files'], 'readwrite', async (s) => { const l = (await ask(s('list').getAll())) as Meta[], m = l.find((x) => x.id === id); if (!m) return; const keep = needed(l.filter((x) => x !== m)); for (const k of needed([m])) if (!keep.has(k)) s('files').delete(k); (m.backs ?? []).forEach((b) => s('backs').delete(`${id}/${b.at}`)); s('body').delete(id); s('list').delete(id); }); tell();
}
export const rename = async (id: string, name: string) => { await go(['list'], 'readwrite', async (s) => { const m = (await ask(s('list').get(id))) as Meta | undefined; if (m) s('list').put({ ...m, name }, id); }); tell(); };
/** A second project out of one, or out of an earlier version of it. */
export async function copyOf(id: string, name: string, back?: number): Promise<string> {
  const to = uid(); await go(['list', 'body', 'backs'], 'readwrite', async (s) => { const m = (await ask(s('list').get(id))) as Meta | undefined, b = back === undefined ? undefined : m?.backs?.find((x) => x.at === back), body = await ask(b ? s('backs').get(`${id}/${back}`) : s('body').get(id)); if (!m || !body) throw new Error('This version is gone'); const now = Date.now(); s('list').put({ ...m, id: to, name, made: now, changed: now, files: b?.files ?? m.files, length: b?.length ?? m.length, backs: [] } satisfies Meta, to); s('body').put(body, to); }); tell(); return to;
}
/** Everything needed to open a project. A file that is missing is left out. */
export const read = (id: string) => go(['list', 'body', 'files'], 'readonly', async (s) => {
  const meta = (await ask(s('list').get(id))) as Meta | undefined, body = await ask(s('body').get(id)); if (!meta || body === undefined) return null; const files = new Map<string, File>();
  for (const k of Object.keys(meta.files)) { const f = (await ask(s('files').get(k))) as Stored | undefined; if (f) files.set(k, f.file instanceof File ? f.file : new File([f.file], k, { type: f.file.type })); } return { meta, body, files };
});

/** A project as one file. */
export async function toFile(id: string): Promise<{ blob: Blob; name: string }> {
  const p = await read(id); if (!p) throw new Error('This project is gone'); const { backs: _, from: _f, ...meta } = p.meta, name = `${meta.name || 'project'}.jpxo`, { kind } = meta;
  if (!isDesign(kind)) return { blob: bundle({ ...meta, kind }, p.body, p.files), name };
  const body = p.body as { designs: { doc: { name: string } }[] }, mode = kind === 'image' || kind === 'vector' ? kind : 'pdf';
  return { blob: bundle({ kind: 'image', mode, studio: kind, name: meta.name, changed: meta.changed }, { ...body, designs: body.designs.map((d, i) => (i ? d : { ...d, doc: { ...d.doc, name: meta.name } })) }, p.files), name };
}
export const unpack = (file: Blob) => unbundle<Meta>(file);
/** Writes down a project that came from elsewhere, under its own id. Only the files not stored yet are asked for. */
export const receive = (meta: Meta, body: unknown, get: (id: string) => Promise<Blob>): Promise<Meta> =>
  store({ ...meta, backs: [] }, { body, files: Object.keys(meta.files).map((k) => [k, () => get(k)]), length: meta.length, thumb: meta.thumb, note: meta.note });
export async function fromFile(file: File): Promise<string> {
  const { meta, body, files: all } = await unpack(file);
  // The storage makes its own copy, piece by piece, so a film of many gigabytes never has to fit into memory.
  const id = uid(), now = Date.now(), from = keysOf([file]), files: Pack['files'] = [...all].map(([k, f]) => [k, () => f]); await store({ ...meta, id, made: now, changed: now, files: {}, backs: [], from: from.length ? from : undefined }, { body, files, length: meta.length, thumb: meta.thumb, note: meta.note }); return id;
}

/* ---------- The open project ---------- */
/** While a tab has a project open, no other can write to it. */
const claim = (id: string) => new Promise<(() => void) | null>((ok) => { if (!navigator.locks) { ok(() => undefined); return; } void navigator.locks.request(`jpxo-project-${id}`, { ifAvailable: true }, (l) => (l ? new Promise<void>((free) => ok(free)) : (ok(null), undefined))).catch(() => ok(() => undefined)); });
/** After a refresh the old page can hold on to it for a moment longer. */
const claimed = async (id: string) => { for (let i = 0; i < 6; i++) { const free = await claim(id); if (free) return free; await new Promise((r) => setTimeout(r, 180)); } return null; };
const spot = (kind: string) => `jpxo_open_${kind}`, begun = new WeakSet<File>();
/** Keeps something that is not on the desk as a project of its own. With `front` it is what opens first here. */
export async function keepNew(kind: Kind, name: string, p: Pack, /** True opens it next unless something was open. The name of a studio opens it there next in any case. */ front: boolean | string = false): Promise<void> { const t = Date.now(), id = uid(); await store({ id, kind, name, made: t, changed: t, length: p.length, files: {} }, p); if (typeof front === 'string') noted(front, id); else if (front && !last(kind)) noted(kind, id); }
/** Changes a project that is not open here. What it was stays as an earlier version when that is old enough. `files` are the new ones. */
export async function change(id: string, fn: (body: unknown) => { body: unknown; files: Pack['files'] }, front?: string): Promise<void> { const got = await read(id); if (!got) throw new Error('This project is gone'); const n = fn(got.body), had = Object.keys(got.meta.files).map((k): Pack['files'][number] => [k, () => got.files.get(k) ?? Promise.reject(new Error('A file of this project is missing'))]); await store(got.meta, { body: n.body, files: [...had, ...n.files], length: got.meta.length, note: got.meta.note }); if (front) noted(front, id); }
const noted = (kind: string, id?: string) => { try { if (id) sessionStorage.setItem(spot(kind), id); else sessionStorage.removeItem(spot(kind)); } catch { /* private window */ } }, last = (kind: string) => { try { return sessionStorage.getItem(spot(kind)); } catch { return null; } };

export type State = 'new' | 'saved' | 'saving' | 'full' | 'failed';
export interface Desk { id?: string; state: State; /** When it was last stored. */ at: number; picking: boolean; /** A project is being opened. */ busy: boolean; pick: (on: boolean) => void; open: (id: string) => Promise<void>; create: (files?: File[]) => Promise<void>; saveNow: () => Promise<void>; kind: Kind; /** Who else has it open. */ crowd: Crowd; /** Tells them what is looked at here. */ look: (h: Here) => void }
/** What a studio does so that a project can be open in several places at once. */
export type Share = Pick<Side, 'take' | 'ready' | 'fits'> & { put: (ops: Op[]) => void };
/** Keeps a studio's work stored while it goes on, as DaVinci Resolve does: there is nothing to press. */
export function useProject(o: { kind: Kind; name: string; /** Whatever is worth storing when it changes. */ live: unknown[]; empty: boolean; pack: () => Pack; /** Puts a stored project on the desk, or an empty one. The last step has to happen at once. */ load: (p: { meta: Meta; body: unknown; files: Map<string, File> } | null) => Promise<() => void>; files: File[]; /** Whether it can do something with a file of the workspace. */ takes?: (f: File) => boolean; begin: (f: File[]) => void; share: Share; /** Which studio this is, where two keep the same kind of project: each goes back to what was open in it. */ slot?: string; /** Lays out something to begin with, where a studio opens without the choice of projects. */ fresh?: () => void; /** False while the studio is still getting ready. */ ready?: boolean; /** True when nothing was changed since it was stored. */ calm?: () => boolean; /** Told what was stored. */ kept?: (p: Pack) => void }): Desk {
  const now = useRef(o); now.current = o; const { kind } = o, slot = o.slot ?? kind;
  const [id, setId] = useState<string>(), [state, setState] = useState<State>('new'), [at, setAt] = useState(0), [picking, setPicking] = useState(false), [busy, setBusy] = useState(false), [epoch, setEpoch] = useState(0);
  const cur = useRef<Meta | null>(null), free = useRef<(() => void) | null>(null), dirty = useRef(0), timer = useRef(0), job = useRef<Promise<void> | null>(null), quiet = useRef(true), told = useRef(false), gone = useRef(false), given = useRef<File[]>([]);
  const room = useRef<Room | null>(null), wait = useRef<AbortController | null>(null), [crowd] = useState(() => new Crowd()), want = useRef(0), [shown, setShown] = useState(0), seen = useRef(0); useLayoutEffect(() => { seen.current = shown; }, [shown]);
  /** From here on others can come in, or I am in with them. */
  const share = useCallback((r: Room, known?: Iterable<string>) => {
    room.current = r; r.onPeers = () => { if (room.current !== r) return; crowd.set([...r.peers.values()]); /* The one who stored it is gone. Nothing counts as saved until I have done it. */ if (r.alone && !r.leads) { dirty.current ||= Date.now(); setState('saving'); } }; r.onKept = (k) => { if (room.current === r && !r.leads) { setState(k.state as State); setAt(k.at); } }; r.onPeers();
    r.start({ take: () => now.current.share.take(), ready: (ops, files) => now.current.share.ready(ops, files), fits: (a, b) => now.current.share.fits(a, b), settled: () => seen.current === want.current, put: (ops) => { want.current++; now.current.share.put(ops); setShown(want.current); } }, known);
  }, [crowd]);
  const look = useCallback((h: Here) => room.current?.look(h), []);
  const save = useCallback(async (): Promise<void> => {
    clearTimeout(timer.current); if (job.current) { await job.current; return save(); } if (!dirty.current) return; dirty.current = 0;
    const run = async () => {
      setState('saving'); let meta = cur.current;
      try {
        // What is handed over is taken before anything waits, so that it belongs together.
        const p = now.current.pack(), name = now.current.name; if (!meta) { const t = Date.now(); meta = { id: uid(), kind, name, made: t, changed: t, length: 0, files: {} }; cur.current = meta; noted(slot, meta.id); setId(meta.id); void navigator.storage?.persist?.().catch(() => false); free.current = await claim(meta.id); if (free.current) share(new Room(meta.id, uid(), true)); }
        const from = [...new Set([...(meta.from ?? []), ...keysOf(given.current)])], next = await store({ ...meta, name, ...(from.length && { from }) }, p); if (cur.current?.id === next.id) cur.current = next; now.current.kept?.(p); told.current = false; setAt(next.changed); setState(dirty.current ? 'saving' : 'saved');
      } catch (e) {
        console.warn('Could not store the project', e); dirty.current ||= Date.now(); const full = e instanceof DOMException && e.name === 'QuotaExceededError'; setState(full ? 'full' : 'failed'); if (!told.current) { told.current = true; toast(full ? 'There is no room left, so this project is not being saved. Delete old projects, or save this one as a file.' : 'This project could not be saved. It will be tried again.', 'bad', 9000); }
        if (!full && !gone.current) timer.current = window.setTimeout(() => void save(), 8000);
      }
    };
    job.current = run(); await job.current; job.current = null;
  }, [kind, slot, share]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (quiet.current) { quiet.current = false; return; } if (room.current) { room.current.poke(); if (!room.current.leads) return; } if (now.current.calm?.()) return; if (now.current.empty && !cur.current) return; const t = Date.now(); if (!dirty.current) dirty.current = t; setState((s) => (s === 'full' || s === 'failed' ? s : 'saving'));
    clearTimeout(timer.current); timer.current = window.setTimeout(() => void save(), t - dirty.current > 4000 ? 0 : 700); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...o.live, o.name, epoch, save]);
  // Something of the others is on the screen now, and what was done here in the meantime can go out.
  useEffect(() => { room.current?.poke(); }, [shown]);
  useEffect(() => { if (room.current?.leads) room.current.keep({ state, at }); }, [state, at]);
  /** Goes from the others. They keep the project open. */
  const part = useCallback(async () => { wait.current?.abort(); wait.current = null; const r = room.current; room.current = null; crowd.set([]); await r?.leave(); }, [crowd]);
  /** Waits for the one who stores the project to go, and does it from then on. */
  const heir = useCallback((r: Room) => {
    const stop = (wait.current = new AbortController()); void navigator.locks?.request(`jpxo-project-${r.id}`, { signal: stop.signal }, () => new Promise<void>((ok) => { void (async () => {
      if (room.current !== r) { ok(); return; } wait.current = null; free.current = ok; await r.lead(); if (room.current !== r) return; const m = (await all(kind).catch(() => [] as Meta[])).find((x) => x.id === r.id); if (room.current !== r) return; if (m) cur.current = m; dirty.current ||= Date.now(); void save();
    })(); })).catch(() => undefined);
  }, [kind, save]);

  /** Lets go of the open project once everything is stored. */
  const leave = useCallback(async () => { await save(); if (dirty.current) throw new Error('not stored'); await part(); free.current?.(); free.current = null; cur.current = null; }, [save, part]);
  const put = useCallback(async (p: Awaited<ReturnType<typeof read>>) => { const last = await now.current.load(p); quiet.current = true; dirty.current = 0; given.current = []; cur.current = p?.meta ?? null; want.current++; last(); setShown(want.current); setId(p?.meta.id); setAt(p?.meta.changed ?? 0); setState(p ? 'saved' : 'new'); setEpoch((n) => n + 1); noted(slot, p?.meta.id); setPicking(false); }, [slot]);
  /** Asks first when the open project could not be stored, as it would be lost. */
  const left = useCallback(async () => { try { await leave(); return true; } catch { if (!confirm('The open project is not saved. Close it anyway?')) return false; dirty.current = 0; await part(); free.current?.(); free.current = null; cur.current = null; return true; } }, [leave, part]);
  const open = useCallback(async (to: string) => {
    if (cur.current?.id === to) { setPicking(false); return; } setBusy(true);
    try { if (!(await left())) return; let got = await claim(to), known: string[] | undefined; if (!got) { await new Promise((r) => setTimeout(r, 180)); got = await claim(to); }
      // Another tab has it, so this one joins in. If nobody answers, that tab may just be closing.
      for (let i = 0; i < 3 && !got; i++) {
        const r = new Room(to, uid(), false), p = await r.join(); if (!p) { r.shut(); got = await claim(to); continue; } const m = (await all(kind)).find((x) => x.id === to), name = (p.body as { name?: string }).name ?? (p.body as { designs?: { doc?: { name?: string } }[] }).designs?.[0]?.doc?.name;
        try { await put({ meta: { ...(m ?? { id: to, kind, made: Date.now(), changed: Date.now(), length: 0, files: {} }), name: name ?? m?.name ?? 'Untitled' }, body: p.body, files: p.files }); } catch (e) { r.shut(); throw e; } share(r, p.files.keys()); heir(r); return;
      }
      if (!got) { if (!confirm('This project is open in another tab that does not answer. Open a copy of it here?')) return; const m = (await all(kind)).find((x) => x.id === to); to = await copyOf(to, `${m?.name || 'Untitled'} copy`); got = await claimed(to); } const p = await read(to); if (!p) { got?.(); toast('This project is gone', 'bad'); return; } known = [...p.files.keys()]; free.current = got; await put(p); share(new Room(to, uid(), true), known); }
    catch (e) { console.warn(e); toast('This project could not be opened', 'bad', 6000); setPicking(true); } finally { setBusy(false); }
  }, [kind, left, put, share, heir]);
  const create = useCallback(async (files?: File[]) => { if (!(await left())) return; await put(null); const mine = files?.filter((f) => now.current.takes?.(f) !== false); if (mine?.length) { given.current = mine; now.current.begin(mine); } }, [left, put]);

  // The first thing on the desk: what was handed over, what was open before a refresh, or the choice of projects.
  const started = useRef(false), out = useRef(0);
  useEffect(() => {
    clearTimeout(out.current); gone.current = false;
    if (!started.current && now.current.ready !== false) { started.current = true; void sweep().catch(() => undefined); void (async () => {
      const files = now.current.files.filter((f) => !begun.has(f) && now.current.takes?.(f) !== false); files.forEach((f) => begun.add(f)); const list = await all(kind).catch((e) => { console.warn(e); return [] as Meta[]; });
      // After a refresh the workspace hands over the same files once more. What was made of them goes on.
      if (files.length) { noted(slot); const made = await madeOf(list, files).catch((e) => { console.warn(e); return undefined; }); if (made) { await open(made); if (!cur.current) setPicking(true); } else { given.current = files; now.current.begin(files); } return; }
      const had = last(slot); if (had && list.some((m) => m.id === had)) { await open(had); if (!cur.current) setPicking(true); return; } if (now.current.fresh) { if (!cur.current && !dirty.current) now.current.fresh(); } else if (list.length && !cur.current && !dirty.current) setPicking(true);
    })(); }
    const flush = () => { if (dirty.current) void save(); }, bye = () => { flush(); room.current?.flush(); room.current?.shut(); }, hide = () => { if (document.hidden) flush(); }, stay = (e: BeforeUnloadEvent) => { if (dirty.current || job.current) { flush(); e.preventDefault(); } };
    document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', bye); window.addEventListener('beforeunload', stay);
    return () => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', bye); window.removeEventListener('beforeunload', stay); out.current = window.setTimeout(() => { gone.current = true; clearTimeout(timer.current); noted(slot); void save().finally(() => { clearTimeout(timer.current); void part().finally(() => { free.current?.(); free.current = null; }); }); }, 0); };
  }, [kind, slot, open, save, part, o.ready]);
  // Files that are handed over later, such as from the workspace while the studio is open.
  useEffect(() => { if (!started.current) return; const l = o.files.filter((f) => !begun.has(f) && now.current.takes?.(f) !== false); if (!l.length) return; l.forEach((f) => begun.add(f)); setPicking(false); given.current = [...given.current, ...l]; now.current.begin(l); }, [o.files]);
  return { id, state, at, picking, busy, pick: setPicking, open, create, saveNow: save, kind, crowd, look };
}
