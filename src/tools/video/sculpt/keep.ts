import { load, pack, packSoon } from './file';
import type { Sculpt } from './studio';
import { addThing } from './acts';

/** Keeps every sculpt in this browser, a moment after the hand has come to rest. What one sees in the list lies apart from the forms, so that the list is quick. */
export interface Kept { id: string; name: string; at: number; made: number; points: number; bytes: number; pic?: string }
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('jpxo_sculpt', 2); r.onupgradeneeded = () => { const d = r.result; for (const n of ['heads', 'bodies']) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n); /* Before there was a list, only the last one was kept. */ if (d.objectStoreNames.contains('kept')) { const t = r.transaction!, g = t.objectStore('kept').get('last'); g.onsuccess = () => { const o = g.result as { b: Blob; name: string; at: number } | undefined; if (o) { t.objectStore('heads').put({ id: 'first', name: o.name, at: o.at, made: o.at, points: 0, bytes: o.b.size } satisfies Kept, 'first'); t.objectStore('bodies').put(o.b, 'first'); } d.deleteObjectStore('kept'); }; } }; r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error ?? new Error('The storage is blocked')); });
const go = async <T>(mode: IDBTransactionMode, fn: (s: (n: 'heads' | 'bodies') => IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> => { const db = await open(); try { return await new Promise<T | undefined>((ok, no) => { const t = db.transaction(['heads', 'bodies'], mode), r = fn((n) => t.objectStore(n)); t.oncomplete = () => ok(r ? r.result : undefined); t.onabort = t.onerror = () => no(t.error ?? new Error('Not stored')); }); } finally { db.close(); } };
export const sculpts = async (): Promise<Kept[]> => ((await go('readonly', (s) => s('heads').getAll() as IDBRequest<Kept[]>)) ?? []).sort((a, b) => b.at - a.at);
const LAST = 'jpxo_sculpt_last', last = () => { try { return localStorage.getItem(LAST); } catch { return null; } }, note = (id: string) => { try { localStorage.setItem(LAST, id); } catch { /* private window */ } }, uid = () => Math.random().toString(36).slice(2, 10);

export class Keeper {
  id = uid(); name = 'Untitled sculpt'; private made = Date.now(); private had: number; private timer = 0; private told = false; private going?: Promise<void>; private off: () => void; private hear = new Set<() => void>(); version = 0;
  constructor(readonly s: Sculpt, /** Says what went wrong. */ private say: (words: string) => void) { this.had = s.desk.forms; this.off = s.desk.sub(() => { if (!this.timer && this.had !== s.desk.forms) this.timer = window.setTimeout(this.save, this.wait); }); document.addEventListener('visibilitychange', this.hide); }
  sub = (f: () => void) => { this.hear.add(f); return () => { this.hear.delete(f); }; }; get = () => this.version; private tell() { this.version++; this.hear.forEach((f) => f()); }
  private hide = () => { if (document.hidden && this.timer) void this.now(); };
  /** The larger it is, the longer the hand has to rest: a slow device has better things to do. */
  private save = () => { this.timer = 0; const { s } = this; if (s.hand.doing || s.desk.busy) { this.timer = window.setTimeout(this.save, 1500); return; } if (this.had !== s.desk.forms) void packSoon(s.desk, () => !!s.hand.doing).then((b) => { if (b) return this.write(b); if (!this.timer) this.timer = window.setTimeout(this.save, 2500); }); };
  private async write(ready?: Blob) { if (!ready) await this.going; const { s, id, name, made } = this; this.had = s.desk.forms; const b = ready ?? pack(s.desk), k: Kept = { id, name, at: Date.now(), made, points: s.desk.things.reduce((a, t) => a + t.form.many, 0), bytes: b.size, pic: small(s.picture(240)) }; const before = this.going; this.going = (async () => { await before; await go('readwrite', (q) => { q('heads').put(k, id); q('bodies').put(b, id); }); })().then(() => { note(id); this.told = false; this.wait = 2500 + b.size / 2e4; this.tell(); }, (e) => { console.warn('The sculpt could not be kept', e); if (!this.told) { this.told = true; this.say('This sculpt is too large to keep in the browser. Save it as a file under Files.'); } }); await this.going; }
  private wait = 2500;
  /** Writes down what is not written yet, right away. */
  async now() { clearTimeout(this.timer); this.timer = 0; if (this.had !== this.s.desk.forms) await this.write(); else await this.going; }
  async rename(name: string) { this.name = name; this.tell(); const { id } = this; if ((await sculpts()).some((k) => k.id === id)) await go('readwrite', (q) => { const r = q('heads').get(id); r.onsuccess = () => { if (r.result) q('heads').put({ ...(r.result as Kept), name }, id); }; }); this.tell(); }
  private begin(id: string, name: string, made: number) { this.id = id; this.name = name; this.made = made; this.had = this.s.desk.forms; this.told = false; this.tell(); }
  /** Puts a sculpt on the table. The one that lay there is kept first. */
  async open(id: string) { await this.now(); const k = (await sculpts()).find((q) => q.id === id), b = await go('readonly', (q) => q('bodies').get(id) as IDBRequest<Blob | undefined>); if (!k || !b) throw new Error('This sculpt is gone'); load(this.s.desk, await b.arrayBuffer()); this.begin(id, k.name, k.made); note(id); this.s.fit(true); }
  async openLast() { const id = last() ?? (await sculpts())[0]?.id; if (id) await this.open(id); }
  /** An empty table with one thing to begin on, or with nothing if that comes from somewhere else. */
  async fresh(start: string | undefined = 'ball', name = 'Untitled sculpt') { await this.now(); const d = this.s.desk; d.things.forEach((t) => t.free()); d.things = []; d.active = ''; d.past = []; d.next = []; if (start) { addThing(d, start, start === 'ball' ? 1.35 : 1); d.past = []; } this.begin(uid(), name, Date.now()); this.s.fit(true); }
  /** Takes one out of the browser. What comes back puts it in again. */
  async drop(id: string): Promise<() => Promise<void>> { const k = (await sculpts()).find((q) => q.id === id), b = await go('readonly', (q) => q('bodies').get(id) as IDBRequest<Blob | undefined>); if (id === this.id) { this.had = this.s.desk.forms; clearTimeout(this.timer); this.timer = 0; } await go('readwrite', (q) => { q('heads').delete(id); q('bodies').delete(id); }); if (id === this.id) await this.fresh(); this.tell(); return async () => { if (k && b) await go('readwrite', (q) => { q('heads').put(k, id); q('bodies').put(b, id); }); this.tell(); }; }
  stop() { this.off(); void this.now(); document.removeEventListener('visibilitychange', this.hide); }
}
const small = (c: HTMLCanvasElement) => { try { return c.toDataURL('image/webp', 0.75); } catch { return undefined; } };
