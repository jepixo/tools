import { apply, diff, type Op } from './merge';

/* Several people, or several tabs, at the same project. One of them leads: it puts all changes in one order and stores the project.
   Everybody shows what the leader confirmed plus their own changes that are still on their way, so nobody waits for anybody.
   How messages travel is left to a `Wire`. Between tabs that is a BroadcastChannel; a connection between devices can take its place. */

export interface Wire { me: string; /** Once the others would notice me going. */ ready: Promise<void>; send(m: Msg): void; /** Calls back once another one is gone, however that happened. */ lost(id: string, on: () => void): void; close(): void }
export type Dial = (room: string, me: string, on: (m: Msg) => void) => Wire;
/** What one of the others is looking at. */
export interface Here { /** Seconds. */ at?: number; /** The ids of what is selected. */ sel?: string[]; /** Which timeline is open. */ place?: string }
export interface Peer extends Here { id: string; /** Which colour they have. */ n: number }
type Files = [string, Blob][];
export type Msg =
  | { k: 'hello'; from: string } | { k: 'wait'; from: string; to: string } | { k: 'full'; from: string; to: string; n: number; body: unknown; files: Files; seq: number; seen: [string, number][]; state: Kept }
  | { k: 'ask'; from: string; i: number; ops: Op[]; files: Files } | { k: 'did'; from: string; by: string; i: number; seq: number; ops: Op[]; files: Files } | { k: 'no'; from: string; to: string; i: number }
  | { k: 'lead'; from: string; body: unknown; seq: number; seen: [string, number][] } | { k: 'here'; from: string; n: number; here: Here; ask?: boolean } | { k: 'kept'; from: string; state: Kept } | { k: 'bye'; from: string };
/** Whether the leader has stored the project. */
export interface Kept { state: string; at: number }

/** What a studio does for it. */
export interface Side {
  /** The project as it is on the screen, and the files in it. */ take: () => { body: unknown; files: [string, () => Blob | Promise<Blob>][] };
  /** Whether the last `put` can be seen in `take`. */ settled: () => boolean;
  /** Gets ready what new files hold. */ ready: (ops: Op[], files: Map<string, File>) => Promise<void>;
  /** Makes changes to what is on the screen. */ put: (ops: Op[]) => void;
  /** Whether two changes that are fine alone can stand together. */ fits: (was: unknown, now: unknown) => boolean;
}

/** Tabs of one browser. Everybody holds a lock with their own name, so the others hear of it even when a tab crashes. */
export const tabs: Dial = (room, me, on) => {
  const line = new BroadcastChannel(`jpxo-together-${room}`), stop = new AbortController(); let free = () => undefined as void; line.onmessage = (e) => on(e.data as Msg);
  const ready = new Promise<void>((held) => { if (!navigator.locks) { held(); return; } void navigator.locks.request(`jpxo-peer-${me}`, () => new Promise<void>((ok) => { free = ok; held(); })).catch(() => held()); });
  return { me, ready, send: (m) => line.postMessage(m), lost: (id, gone) => void navigator.locks?.request(`jpxo-peer-${id}`, { signal: stop.signal }, gone).catch(() => undefined), close: () => { stop.abort(); void ready.then(() => free()); setTimeout(() => line.close(), 0); } };
};
/** Lets everything else have a go. Timers would wait for a second or more in a tab that is in the background. */
const turn = () => new Promise<void>((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(); }; c.port2.postMessage(0); });

const HUES = 6;
export class Room {
  private wire: Wire; private queue: Promise<unknown> = Promise.resolve(); private out: Promise<unknown> = Promise.resolve(); private timer = 0; private closed = false;
  /** What was confirmed, and that with my own changes. Undefined as long as nobody else is here. */ private base: unknown; private view: unknown; private live = false;
  private mine: { i: number; ops: Op[]; files: Files | Promise<Files> }[] = []; private i = 0; private seq = 0; private seen = new Map<string, number>(); private sent = new Set<string>();
  private side: Side | undefined; private here: Here = {}; private n = 0; private kept: Kept = { state: 'saved', at: 0 }; private early: Msg[] | null = null; private joining: { heard: () => void; full: (m: Extract<Msg, { k: 'full' }>) => void } | null = null;
  peers = new Map<string, Peer>(); /** Somebody came, went or moved. */ onPeers: () => void = () => undefined; onKept: (k: Kept) => void = () => undefined;
  constructor(readonly id: string, readonly me: string, public leads: boolean, dial: Dial = tabs) { this.wire = dial(id, me, (m) => this.hear(m)); this.out = this.wire.ready.then(() => { this.held--; }); }
  get alone() { return !this.peers.size; }

  /** Asks to come in. Null when nobody answers. */
  async join(): Promise<{ body: unknown; files: Map<string, File> } | null> {
    await this.wire.ready; this.early = []; let on = 0, again = 0; const hello = () => this.wire.send({ k: 'hello', from: this.me });
    // Asks more than once, as the one who leads may only just be taking over.
    const got = await new Promise<Extract<Msg, { k: 'full' }> | null>((ok) => { on = window.setTimeout(() => ok(null), 1500); again = window.setInterval(hello, 300); this.joining = { heard: () => { clearInterval(again); clearTimeout(on); on = window.setTimeout(() => ok(null), 120_000); }, full: ok }; hello(); });
    clearTimeout(on); clearInterval(again); this.joining = null; if (!got) { this.early = null; return null; }
    this.base = this.view = got.body; this.seq = got.seq; this.seen = new Map(got.seen); this.n = got.n; this.live = true; this.kept = got.state; this.meet(got.from, 0); this.sent = new Set(got.files.map((f) => f[0])); return { body: got.body, files: new Map(got.files.map(([k, b]) => [k, named(k, b)])) };
  }
  /** The studio shows the project, so from here on changes can come and go. `known` are files that need not be sent. */
  start(side: Side, known: Iterable<string> = []) {
    this.side = side; for (const k of known) this.sent.add(k); const l = this.early ?? []; this.early = null; if (this.live) { this.wire.send({ k: 'here', from: this.me, n: this.n, here: this.here, ask: true }); this.onKept(this.kept); } l.forEach((m) => this.hear(m));
  }

  /* ---------- my own changes ---------- */
  /** Something may have changed here. */
  poke() { if (this.live && !this.timer) this.timer = window.setTimeout(() => { this.timer = 0; this.flush(); }, 40); }
  flush() {
    if (!this.live || !this.side?.settled() || this.closed) return; const { body, files } = this.side.take(), ops = diff(this.view, body); if (!ops.length) { if (this.base === this.view) this.base = body; this.view = body; return; }
    const fresh = files.filter(([k]) => !this.sent.has(k)); fresh.forEach(([k]) => this.sent.add(k)); const i = ++this.i, sending = fresh.length ? Promise.all(fresh.map(async ([k, get]): Promise<[string, Blob]> => [k, await get()])) : []; if (sending instanceof Promise) sending.catch(() => undefined); this.view = body;
    if (this.leads) { this.base = body; this.tell(this.me, i, ops, sending); } else { this.mine.push({ i, ops, files: sending }); void this.send(withFiles(sending, (files) => ({ k: 'ask', from: this.me, i, ops, files }))); }
  }
  private held = 1;
  /** Messages leave in the order they were made, however long their files take. With nothing to wait for they leave at once, as the page may be about to close. */
  private send(make: () => Msg | Promise<Msg>) {
    if (!this.held) { const m = make(); if (!(m instanceof Promise)) { if (!this.closed) this.wire.send(m); return this.out; } make = () => m; }
    this.held++; this.out = this.out.then(async () => { const m = await make(); if (!this.closed) this.wire.send(m); }).catch((e) => console.warn(e)).finally(() => { this.held--; }); return this.out;
  }
  private tell(by: string, i: number, ops: Op[], files: Files | Promise<Files>) { const seq = ++this.seq; this.seen.set(by, i); void this.send(withFiles(files, (files) => ({ k: 'did', from: this.me, by, i, seq, ops, files }))); }

  /* ---------- those of the others ---------- */
  private hear(m: Msg) {
    if (this.closed || m.from === this.me || ('to' in m && m.to !== this.me)) return;
    if (this.joining) { if (m.k === 'wait') { this.joining.heard(); return; } if (m.k === 'full') { this.joining.full(m); return; } }
    if (this.early) { if (m.k !== 'hello') this.early.push(m); return; }
    if (m.k === 'here') { this.meet(m.from, m.n, m.here); if (m.ask) this.wire.send({ k: 'here', from: this.me, n: this.n, here: this.here }); return; }
    if (m.k === 'bye') { this.miss(m.from); return; } if (m.k === 'kept') { this.kept = m.state; this.onKept(m.state); return; }
    if (m.k === 'hello' && this.leads) this.wire.send({ k: 'wait', from: this.me, to: m.from });
    this.queue = this.queue.then(() => (this.closed ? undefined : this.take(m))).catch((e) => console.warn(e));
  }
  private async take(m: Msg) {
    const { side } = this; if (!side) return;
    if (m.k === 'hello') {
      if (!this.leads || this.peers.has(m.from)) return; await this.calm(); if (!this.live) { this.live = true; this.base = this.view = side.take().body; } else this.flush();
      const used = new Set([this.n, ...[...this.peers.values()].map((p) => p.n)]); let n = 0; while (used.has(n) && n < HUES * 4) n++;
      const body = this.base, { seq } = this, seen = [...this.seen], { files } = side.take(); this.meet(m.from, n); await this.send(async () => ({ k: 'full', from: this.me, to: m.from, n, body, seq, seen, state: this.kept, files: await Promise.all(files.map(async ([k, get]): Promise<[string, Blob]> => { this.sent.add(k); return [k, await get()]; })) })); return;
    }
    if (m.k === 'ask') {
      if (!this.leads || !this.live || m.i !== (this.seen.get(m.from) ?? 0) + 1) return; await side.ready(m.ops, opened(m.files)); m.files.forEach(([k]) => this.sent.add(k)); this.flush(); const now = apply(this.base, m.ops);
      if (!side.fits(this.base, now)) { this.seen.set(m.from, m.i); void this.send(() => ({ k: 'no', from: this.me, to: m.from, i: m.i })); return; } this.base = now; this.tell(m.from, m.i, m.ops, m.files); this.settle(); return;
    }
    if (m.k === 'did') { if (this.leads || m.seq <= this.seq) return; if (m.by !== this.me) await side.ready(m.ops, opened(m.files)); m.files.forEach(([k]) => this.sent.add(k)); this.flush(); this.seq = m.seq; this.seen.set(m.by, m.i); this.base = apply(this.base, m.ops); if (m.by === this.me) this.mine = this.mine.filter((x) => x.i !== m.i); this.settle(); return; }
    if (m.k === 'no') { this.flush(); this.mine = this.mine.filter((x) => x.i !== m.i); this.settle(); return; }
    if (m.k === 'lead') {
      if (this.leads) return; this.flush(); const done = new Map(m.seen).get(this.me) ?? 0; this.seq = m.seq; this.seen = new Map(m.seen); await side.ready(diff(this.base, m.body), new Map()); this.base = m.body; this.mine = this.mine.filter((x) => x.i > done); this.settle();
      for (const x of this.mine) void this.send(withFiles(x.files, (files) => ({ k: 'ask', from: this.me, i: x.i, ops: x.ops, files })));
    }
  }
  /** Waits until the screen shows what was put there. */
  private async calm() { const end = performance.now() + 3000; while (this.side && !this.side.settled() && performance.now() < end) await turn(); }
  /** Shows what was confirmed with my own changes on top. */
  private settle() { const next = this.mine.reduce((s, x) => apply(s, x.ops), this.base), ops = diff(this.view, next); if (!ops.length) return; this.view = next; this.side!.put(ops); }

  /** The one that led is gone, and it is my turn. */
  lead() { this.queue = this.queue.then(() => this.rise()).catch((e) => console.warn(e)); return this.queue; }
  private async rise() {
    if (this.leads || this.closed) return; await this.calm(); this.flush(); this.leads = true; if (!this.live) return; const { mine, base, seq } = this, seen = [...this.seen]; this.mine = []; void this.send(() => ({ k: 'lead', from: this.me, body: base, seq, seen })); for (const x of mine) { this.base = apply(this.base, x.ops); this.tell(this.me, x.i, x.ops, x.files); }
    if (!this.peers.size) this.rest();
  }
  /** Alone again, so there is nobody to tell. */
  private rest() { this.flush(); this.live = false; this.base = this.view = undefined; }

  /* ---------- who is here ---------- */
  private meet(id: string, n: number, here?: Here) { const had = this.peers.get(id); this.peers.set(id, { ...had, id, n, ...here }); if (!had) { this.wire.lost(id, () => this.miss(id)); /* They only have the files that are in use now. */ if (this.side) this.sent = new Set(this.side.take().files.map((f) => f[0])); } this.onPeers(); }
  private miss(id: string) { if (!this.peers.delete(id)) return; if (this.leads && !this.peers.size) { this.queue = this.queue.then(() => { if (!this.peers.size && this.leads) this.rest(); }); } this.onPeers(); }
  private soon = 0;
  /** What I am looking at. */
  look(h: Here) { this.here = h; if (this.live && !this.soon) this.soon = window.setTimeout(() => { this.soon = 0; if (!this.closed) this.wire.send({ k: 'here', from: this.me, n: this.n, here: this.here }); }, 80); }
  keep(k: Kept) { this.kept = k; if (this.live && this.leads) this.wire.send({ k: 'kept', from: this.me, state: k }); }
  /** Goes, once everything is on its way. */
  async leave() { if (this.closed) return; this.flush(); await this.queue; await this.out; this.shut(); }
  shut() { if (this.closed) return; this.wire.send({ k: 'bye', from: this.me }); this.closed = true; clearTimeout(this.timer); clearTimeout(this.soon); this.wire.close(); this.peers.clear(); this.onPeers(); }
}
const withFiles = (l: Files | Promise<Files>, make: (l: Files) => Msg) => () => (l instanceof Promise ? l.then(make) : make(l));
const named = (k: string, b: Blob) => (b instanceof File ? b : new File([b], k, { type: b.type })), opened = (l: Files) => new Map(l.map(([k, b]) => [k, named(k, b)]));

/** Who else is here, for the parts of a studio that show it. */
export class Crowd { list: Peer[] = []; private subs = new Set<() => void>(); sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; }; get = () => this.list; set(l: Peer[]) { if (!l.length && !this.list.length) return; this.list = l; this.subs.forEach((f) => f()); } }
