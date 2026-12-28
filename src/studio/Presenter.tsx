import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { IconArrowBackUp, IconArrowsMaximize, IconChevronLeft, IconChevronRight, IconDeviceDesktop, IconEraser, IconPencil, IconPointer, IconPresentation, IconSquareFilled, IconX } from '@tabler/icons-react';
import { cx, toast } from '../ui';
import { newCanvas } from './assets';
import { Run, endShow, onShowing, paintEnter, paintRun, reel, showing, tapsOf, withRun } from './present';
import { Deck, type Came, type Out } from './staterun';
import { get } from './store';
import { hit, fitPage } from './Stage';
import { posePage } from './time';
import { find, type Node, type Page, type Tap } from './model';
import { show } from './sheet/formula';
import { linkAt } from './text';
import { docBook } from './book';
import { within } from '../tools/media/links';
import './presenter.css';

const secs = () => performance.now() / 1000;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
type Pen = '' | 'laser' | 'pen';
type Sub = { x: number; y: number }[];
/** Runs a show: which page is up, what moves on it, and what a key or a click does. Nothing of it touches the document. */
class Player {
  pages: Page[]; at: number; deck: Deck; over = false; dark: '' | 'black' | 'white' = ''; ink = new Map<string, Sub[]>(); far: Window | null = null; private farPic: HTMLCanvasElement | null = null;
  private dirty = true; private raf = 0; private skew = 0; private came = secs(); private stood = ''; private felt: string[] = []; private mine = false; private went = false; private trans: { was: HTMLCanvasElement | null; next: HTMLCanvasElement; from: number } | null = null; private under = ''; readonly probe = newCanvas(1, 1).getContext('2d')!; readonly began = secs(); private past: string[] = [];
  constructor(readonly pic: HTMLCanvasElement, readonly marks: HTMLCanvasElement, readonly room: () => { w: number; h: number }, start: string, readonly tell: () => void) {
    this.pages = reel(get().doc, start); this.at = Math.max(0, this.pages.findIndex((p) => p.id === start)); this.deck = new Deck(get().doc); this.enter(null, 'start'); const go = () => { this.frame(); this.raf = requestAnimationFrame(go); }; this.raf = requestAnimationFrame(go);
  }
  stop() { cancelAnimationFrame(this.raf); this.far?.close(); }
  get run() { return this.deck.run; }
  /** The time on the page. It jumps ahead where a transition is cut short. */
  private now() { return secs() + this.skew; } private moved = false;
  private cut() { if (!this.trans) return false; this.trans = null; this.dirty = true; this.skew += Math.max(0, this.came - this.now()); return true; }
  get page() { return this.pages[this.at]; }
  again = () => { this.dirty = true; };
  /** The canvas takes the shape of the page, as large as the room allows. */
  size() { const { w, h } = this.room(), p = this.page, k = Math.min(w / p.w, h / p.h), d = Math.min(devicePixelRatio || 1, 3840 / Math.max(1, Math.max(p.w, p.h) * k)), W = Math.max(1, Math.round(p.w * k * d)), H = Math.max(1, Math.round(p.h * k * d)); for (const c of [this.pic, this.marks]) if (c.width !== W || c.height !== H) { c.width = W; c.height = H; this.dirty = true; } for (const c of [this.pic, this.marks]) { c.style.width = `${p.w * k}px`; c.style.height = `${p.h * k}px`; } }
  private enter(was: HTMLCanvasElement | null, came: Came, ended = false) { this.size(); this.dirty = true; this.under = ''; this.felt = []; this.mine = this.went = false; const e = this.page.enter, now = this.now(); this.trans = null; this.came = e && was ? now + e.long : now; this.deck.arrive(this.page, this.came, came, ended, now); if (!e || !was) return; const next = newCanvas(this.pic.width, this.pic.height), from = this.came; paintRun(next, this.run, from - 1e-3, this.deck.doc, this.again); this.trans = { was, next, from: now }; }
  /** Opens a page: as it begins, or with everything on it done. */
  open(i: number, ended = false, note = true, came: Came = 'jump') { if (i < 0 || i >= this.pages.length) return; const was = newCanvas(this.pic.width, this.pic.height); was.getContext('2d')!.drawImage(this.pic, 0, 0); if (note && i !== this.at) this.past.push(this.page.id); this.over = false; this.at = i; this.enter(ended ? null : was, came, ended); this.tell(); }
  next = () => { if (this.dark) { this.dark = ''; this.dirty = true; return this.tell(); } if (this.over) return endShow(this.page.id); if (this.cut()) return; if (this.deck.next(this.now())) { this.dirty = true; this.follow(); return this.tell(); } this.leave({ out: true }); };
  /** Leaves the page, once whatever wants to happen before that is done. */
  private leave(o: Out, came: Came = o.to ? 'link' : 'next') { this.dirty = true; if (!this.deck.release(o, this.now())) { this.follow(); return this.tell(); } if (o.to) { const i = this.place(o.to); if (i < 0) return void toast('The page this leads to is gone.'); return this.open(i, false, true, came); } if (this.at < this.pages.length - 1) return this.open(this.at + 1, false, true, 'next'); this.over = true; this.tell(); }
  /** Where a page stands in the row. One that is left out of it comes in after the one that is up. */
  private place(id: string) { const i = this.pages.findIndex((p) => p.id === id); if (i >= 0) return i; const p = this.deck.given.pages.find((q) => q.id === id); if (!p) return -1; this.pages = [...this.pages.slice(0, this.at + 1), p, ...this.pages.slice(this.at + 1)]; return this.at + 1; }
  /** Does what the graphs have asked for that only the show itself can do. */
  private follow() { for (let i = 0; i < 40 && this.deck.orders.length && !this.over; i++) { const o = this.deck.orders.shift()!; if ('rest' in o) o.rest(); else if ('out' in o) this.leave(o); else if (o.tap.do === 'next') this.leave({ out: true }); else if (o.tap.do === 'back') this.before(); else this.tap(o.tap); } this.deck.orders = []; }
  /** The page before: the one that one came from, where graphs lead the way. */
  private before() { if (this.deck.ruled) { const id = this.past.pop(), i = this.pages.findIndex((p) => p.id === id); if (i >= 0) return this.open(i, true, false, 'back'); } if (this.at) this.open(this.at - 1, true, true, 'back'); }
  back = () => { if (this.dark) { this.dark = ''; this.dirty = true; return this.tell(); } if (this.over) { this.over = false; this.dirty = true; return this.tell(); } this.cut(); if (this.deck.back(this.now())) { this.dirty = true; this.follow(); return this.tell(); } this.before(); };
  shade(d: 'black' | 'white') { this.dark = this.dark === d ? '' : d; this.tell(); }
  tap(t: Tap, by?: string) {
    if (t.do === 'clip') { if (this.deck.play(t, this.now(), by)) this.dirty = true; else toast('The clip this plays is gone, or finds no layer here.'); } else if (t.do === 'next') this.next(); else if (t.do === 'back') this.back(); else if (t.do === 'first') this.open(0); else if (t.do === 'last') this.open(this.pages.length - 1); else if (t.do === 'end') endShow(this.page.id);
    else if (t.do === 'again') { const id = this.past.pop(), i = this.pages.findIndex((p) => p.id === id); if (i >= 0) this.open(i, true, false, 'back'); }
    else if (t.do === 'page') { if (!this.deck.given.pages.some((q) => q.id === t.to)) return void toast('The page this leads to is gone.'); this.leave({ out: true, to: t.to! }); }
    else if (t.do === 'link' && t.to) { if (/^(https?:|mailto:)/i.test(t.to)) window.open(t.to, '_blank', 'noopener,noreferrer'); else toast('Only web and mail addresses can be opened.'); }
  }
  /** The page as it stands at this moment. */
  private posed(now: number): Page { return withRun(this.run, now, () => within(docBook(this.deck.doc, this.run.time(now)), () => posePage(this.run.page, this.run.time(now), this.deck.doc.fields), this.page.id)); }
  /** The layers under a place on the page that are there at this moment, from the inside out. */
  chain(x: number, y: number): Node[] { if (this.trans || this.over || this.dark) return []; const now = this.now(), p = this.posed(now), n = hit(p.nodes, x, y, 2, this.probe, (k) => !this.run.cue(k, now)?.gone); return n ? tapsOf(p.nodes, n.id) : []; }
  /** The address of the words there, if they have one. */
  link(l: Node[], x: number, y: number) { const n = l[0]; if (n?.type !== 'text') return undefined; const p = this.posed(this.now()), q = find(p.nodes, n.id); if (q?.type !== 'text') return undefined; const a = (-q.rot * Math.PI) / 180, cx0 = q.x + q.w / 2, cy0 = q.y + q.h / 2, dx = x - cx0, dy = y - cy0; return linkAt(q, within(docBook(this.deck.doc, this.run.time(this.now())), () => show(q.text, this.deck.doc.fields), this.page.id), dx * Math.cos(a) - dy * Math.sin(a) + q.w / 2, dx * Math.sin(a) + dy * Math.cos(a) + q.h / 2); }
  /** A click on a place: what lies there answers first, otherwise it goes on. */
  click(x: number, y: number, plain = false) { const l = this.chain(x, y), to = this.link(l, x, y), mine = this.mine; this.mine = false; if (to) return this.tap({ do: 'link', to }); if (plain) { for (const n of l) if (this.old(n)) return; return this.next(); } this.hit(l, mine); }
  /** What a layer does by itself, without a graph. */
  private old(n: Node) { const set = this.run.press(n.id, this.now()); if (set) this.dirty = true; if (n.tap) this.tap(n.tap, n.id); return set || !!n.tap; }
  private hit(l: Node[], mine = false) {
    if (this.trans || this.over || this.dark) return this.next(); this.deck.tap(l.map((n) => n.id), this.now(), (id) => this.old(l.find((q) => q.id === id)!), () => { if (!mine) this.next(); }); this.follow(); this.tell();
  }
  /** Pressed down, held for a while, or let go. A layer that answers keeps the tap to itself. */
  feel(is: 'down' | 'hold' | 'up', x = 0, y = 0, touch = false): boolean { if (is === 'down') { this.mine = false; const l = this.chain(x, y); this.felt = l.map((n) => n.id); if (touch) this.mine = this.reach(this.felt, true); } if (this.trans || this.over || this.dark) return false; const hit = this.deck.touch(is, this.felt, this.now()); if (hit) { this.mine = true; this.follow(); } return hit; }
  key(k: string): boolean { if (this.trans || this.over || this.dark || !this.deck.key(k, this.now())) return false; this.dirty = true; this.follow(); this.tell(); return true; }
  /** The pointer is on other layers than before. */
  private reach(l: string[], touch = false): boolean { const id = l.join(); if (id === this.under) return false; const old = this.under ? this.under.split(',') : []; this.under = id; const now = this.now(), on = l.filter((n) => !old.includes(n)); if (!touch) for (const n of on) if (this.run.press(n, now, 'over')) this.dirty = true; const hit = this.deck.point(now, on, old.filter((n) => !l.includes(n)), touch); this.follow(); return hit; }
  /** The pointer has gone. */
  away() { if (this.under && !this.trans && !this.over && !this.dark) this.reach([]); }
  /** What can be tapped on the page right now, for those who go through it with the Tab key. */
  stops(): Node[] { if (this.trans || this.over || this.dark) return []; const now = this.now(), all = (l: Node[]): Node[] => l.flatMap((n) => (n.hidden || this.run.cue(n, now)?.gone ? [] : [...(n.tap || this.run.waits(n.id) || this.deck.listens(n.id, now, ['tap']) ? [n] : []), ...(n.type === 'group' ? all(n.kids) : [])])); return all(this.posed(now).nodes); }
  press(n: Node) { this.hit([n]); }
  /** Whether a click there does something of its own. Coming onto a layer may set something off as well. */
  point(x: number, y: number) { const l = this.chain(x, y); if (!this.trans && !this.over && !this.dark) this.reach(l.map((n) => n.id)); return l.some((n) => n.tap || this.run.waits(n.id) || this.deck.listens(n.id, this.now())) || !!this.link(l, x, y); }
  private frame() {
    const now = this.now(), was = this.pic.width; this.size(); const t = this.trans; if (t) { const q = (now - t.from) / Math.max(0.05, this.page.enter!.long); if (q >= 1) { this.trans = null; this.dirty = true; } else { paintEnter(this.pic, t.was, t.next, this.page.enter!, Math.max(0, q)); this.dirty = true; return this.mirror(); } }
    if (!this.over && !this.dark) { const at = this.page; this.deck.tick(now); if (this.deck.orders.length) { this.follow(); if (this.page !== at || this.trans) return; } if (this.deck.changed) { this.deck.changed = false; this.dirty = true; } const s = this.deck.stands; if (s !== this.stood) { this.stood = s; this.tell(); } }
    const moves = !this.over && !this.dark && this.deck.moving(now), last = this.moved && !moves; this.moved = moves; // one more picture after the last movement, or it would stop just short of where it goes
    if (this.dirty || moves || last) { this.dirty = false; paintRun(this.pic, this.run, now, this.deck.doc, this.again); this.lines(); this.mirror(); } else if (was !== this.pic.width) this.lines();
    const s = this.page.stay; if (s !== undefined && !this.over && !this.dark && this.deck.ruled) { if (!this.went && now - this.came >= s && !this.deck.busy(now)) { this.went = true; this.leave({ out: true }); } } else if (s !== undefined && !this.over && !this.dark) { const all = this.run.steps + 1; if (now - this.came >= (s * (this.run.at + 1)) / all && !this.run.busy(now)) this.next(); }
  }
  lines() { const g = this.marks.getContext('2d')!, k = this.marks.width / this.page.w; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.marks.width, this.marks.height); g.strokeStyle = '#ff3b30'; g.lineWidth = Math.max(2, this.marks.width / 320); g.lineCap = g.lineJoin = 'round'; for (const l of this.ink.get(this.page.id) ?? []) { g.beginPath(); l.forEach((p, i) => (i ? g.lineTo(p.x * k, p.y * k) : g.moveTo(p.x * k, p.y * k))); if (l.length === 1) g.lineTo(l[0].x * k + 0.1, l[0].y * k); g.stroke(); } this.mirror(); }
  wipe() { this.ink.delete(this.page.id); this.lines(); }
  /** A second window with nothing but the page, for the other screen. */
  second() {
    if (this.far && !this.far.closed) return this.far.focus(); const w = window.open('', 'jpxo-show', 'popup,width=960,height=560'); if (!w) return void toast('The browser kept the second window from opening. Allow it for this site and try again.', 'info', 7000);
    w.document.title = 'Slides'; w.document.body.replaceChildren(); w.document.body.style.cssText = 'margin:0;background:#000;height:100vh;display:grid;place-items:center;overflow:hidden'; const c = w.document.createElement('canvas'); c.style.cssText = 'max-width:100vw;max-height:100vh;width:100%;height:100%;object-fit:contain'; w.document.body.append(c); w.addEventListener('dblclick', () => void w.document.documentElement.requestFullscreen?.()); w.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') this.next(); else if (e.key === 'ArrowLeft' || e.key === 'PageUp') this.back(); }); this.far = w; this.farPic = c; this.mirror(); toast('Drag the new window to the other screen and double-click it to fill that screen.', 'info', 8000);
  }
  mirror() { const c = this.farPic; if (!c || !this.far || this.far.closed) return; if (c.width !== this.pic.width || c.height !== this.pic.height) { c.width = this.pic.width; c.height = this.pic.height; } const g = c.getContext('2d')!; if (this.over || this.dark) { g.fillStyle = this.dark === 'white' ? '#ffffff' : '#000000'; g.fillRect(0, 0, c.width, c.height); return; } g.drawImage(this.pic, 0, 0); g.drawImage(this.marks, 0, 0); }
  /** What comes up with the next click, for the one who speaks. */
  ahead(c: HTMLCanvasElement) { const more = this.run.at < this.run.steps, p = more ? this.page : this.pages[this.at + 1], g = c.getContext('2d')!; if (!p) { c.width = 480; c.height = 270; g.fillStyle = '#000000'; g.fillRect(0, 0, 480, 270); return; } c.width = 480; c.height = Math.round((480 * p.h) / p.w); const r = new Run(p, 0, more ? this.run.at + 1 : false); paintRun(c, r, more ? 60 : 1e-3, this.deck.doc, () => undefined); }
}

const Speaker: React.FC<{ p: Player; tick: number }> = ({ p, tick }) => {
  const pic = useRef<HTMLCanvasElement>(null), [now, setNow] = useState(secs()), [from, setFrom] = useState(p.began); useEffect(() => { const t = setInterval(() => setNow(secs()), 500); return () => clearInterval(t); }, []); useEffect(() => { if (pic.current) p.ahead(pic.current); }, [p, tick]);
  return <aside className="pr-side"><div className="pr-time"><b>{clock(now - from)}</b><button type="button" onClick={() => { setFrom(secs()); setNow(secs()); }}><IconArrowBackUp size={16} />From zero</button><span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div><h2>Next</h2><canvas ref={pic} aria-hidden /><h2>Notes</h2><div className="pr-notes" tabIndex={0}>{p.page.notes || <i>No notes on this page.</i>}</div></aside>;
};

const Show: React.FC<{ start: string }> = ({ start }) => {
  const root = useRef<HTMLDivElement>(null), room = useRef<HTMLDivElement>(null), pic = useRef<HTMLCanvasElement>(null), marks = useRef<HTMLCanvasElement>(null), dot = useRef<HTMLElement>(null), player = useRef<Player | null>(null), [tick, setTick] = useState(0), [tool, setTool] = useState<Pen>(''), [side, setSide] = useState(false), [idle, setIdle] = useState(false), hold = useRef(0), stroke = useRef<Sub | null>(null), down = useRef<{ x: number; y: number } | null>(null), typed = useRef(''), last = useRef(0), pen = useRef(tool); pen.current = tool;
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null; root.current!.focus(); const p = (player.current = new Player(pic.current!, marks.current!, () => ({ w: room.current?.clientWidth || 1, h: room.current?.clientHeight || 1 }), start, () => setTick((n) => n + 1))); setTick(1); if (import.meta.env.DEV) (window as unknown as { __show?: unknown }).__show = p; let full = !!document.fullscreenElement;
    const flips = () => { if (document.fullscreenElement) full = true; else if (full) endShow(p.page.id); };
    const key = (e: KeyboardEvent) => {
      if (e.altKey || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() !== 'p')) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if ((k === ' ' || k === 'Enter') && !typed.current && (e.target as Element).closest?.('.pr-bar button, .pr-side button, .pr-taps button')) { e.stopImmediatePropagation(); return; } if (k === 'Tab') { e.stopImmediatePropagation(); setIdle(false); setTick((n) => n + 1); last.current = Date.now(); return; } e.stopImmediatePropagation(); e.preventDefault(); if (k !== 'Escape' && !e.repeat && !pen.current && p.key(k)) { typed.current = ''; return; }
      if (/^[0-9]$/.test(k)) { typed.current = (typed.current + k).slice(-4); return; } if (k === 'Enter' && typed.current) { const i = +typed.current - 1; typed.current = ''; p.open(Math.max(0, Math.min(p.pages.length - 1, i))); return; } typed.current = '';
      if (e.repeat && !k.startsWith('Arrow')) return; if (k === 'ArrowRight' || k === 'ArrowDown' || k === ' ' || k === 'PageDown' || k === 'Enter' || k === 'n') p.next(); else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'Backspace' || k === 'PageUp') p.back(); else if (k === 'Home') p.open(0); else if (k === 'End') p.open(p.pages.length - 1);
      else if (k === 'b' || k === '.') p.shade('black'); else if (k === 'w' || k === ',') p.shade('white'); else if (k === 's') setSide((v) => !v); else if (k === 'l') setTool((t) => (t === 'laser' ? '' : 'laser')); else if (k === 'p') setTool((t) => (t === 'pen' ? '' : 'pen')); else if (k === 'e') p.wipe(); else if (k === 'Escape') { if (pen.current) setTool(''); else endShow(p.page.id); }
    };
    window.addEventListener('keydown', key, true); document.addEventListener('fullscreenchange', flips); const rest = setInterval(() => { if (Date.now() - last.current > 2600 && !root.current?.querySelector('.pr-bar:hover, .pr-bar :focus-visible')) setIdle(true); }, 400);
    return () => { clearTimeout(hold.current); p.stop(); clearInterval(rest); window.removeEventListener('keydown', key, true); document.removeEventListener('fullscreenchange', flips); back?.focus?.(); const id = p.page.id; requestAnimationFrame(() => fitPage(id)); };
  }, [start]);
  const p = player.current, spot = (e: React.PointerEvent) => { const r = pic.current!.getBoundingClientRect(), k = p!.page.w / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; };
  const move = (e: React.PointerEvent) => { last.current = Date.now(); if (idle && (e.movementX || e.movementY)) setIdle(false); if (!p) return; const d = down.current; if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) clearTimeout(hold.current); if (dot.current) { const r = root.current!.getBoundingClientRect(); dot.current.style.translate = `${e.clientX - r.left}px ${e.clientY - r.top}px`; } const at = spot(e); if (stroke.current) { stroke.current.push(at); p.lines(); return; } if (!tool && e.pointerType !== 'touch') room.current!.style.cursor = p.point(at.x, at.y) ? 'pointer' : ''; };
  const press = (e: React.PointerEvent) => { if (!p || e.button) return; if (tool === 'pen' && !p.over && !p.dark) { stroke.current = [spot(e)]; const l = p.ink.get(p.page.id) ?? []; l.push(stroke.current); p.ink.set(p.page.id, l); e.currentTarget.setPointerCapture(e.pointerId); p.lines(); } else { down.current = { x: e.clientX, y: e.clientY }; if (tool) return; const at = spot(e); p.feel('down', at.x, at.y, e.pointerType === 'touch'); clearTimeout(hold.current); hold.current = window.setTimeout(() => { if (down.current) p.feel('hold'); }, 500); } };
  const lift = (e: React.PointerEvent) => { if (stroke.current) { stroke.current = null; return; } const d = down.current; down.current = null; clearTimeout(hold.current); if (!p || !d) return; if (!tool) p.feel('up'); const dx = e.clientX - d.x, dy = e.clientY - d.y; if (e.pointerType !== 'mouse' && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (dx < 0) p.next(); else p.back(); return; } if (Math.hypot(dx, dy) > 12) return; if (e.pointerType === 'touch') { last.current = Date.now(); setIdle(false); } const at = spot(e); p.click(at.x, at.y, !!tool); };
  const btn = (name: string, icon: React.ReactNode, run: () => void, now?: boolean) => <button type="button" aria-label={name} title={name} aria-pressed={now} onClick={run}>{icon}</button>;
  return <div ref={root} className={cx('pr', side && 'has-side', idle && 'is-idle', tool && `is-${tool}`)} role="dialog" aria-modal="true" aria-label="Slides" tabIndex={-1} onPointerMove={move} onContextMenu={(e) => { e.preventDefault(); p?.back(); }} onWheel={(e) => { const n = Date.now(); if (Math.abs(e.deltaY) < 20 || n - last.current < 250 || (e.target as Element).closest('.pr-side')) return; last.current = n; if (e.deltaY > 0) p?.next(); else p?.back(); }}>
    <div ref={room} className="pr-room" onPointerDown={press} onPointerUp={lift} onPointerLeave={(e) => { if (e.pointerType !== 'touch') p?.away(); }} onPointerCancel={() => { stroke.current = null; down.current = null; clearTimeout(hold.current); }}><canvas ref={pic} /><canvas ref={marks} className="pr-marks" />{p && !tool && <div className="pr-taps" style={{ width: pic.current?.style.width, height: pic.current?.style.height }}>{p.stops().map((n) => <button key={n.id} type="button" aria-label={n.name || 'Layer'} style={{ left: `${(n.x / p.page.w) * 100}%`, top: `${(n.y / p.page.h) * 100}%`, width: `${(n.w / p.page.w) * 100}%`, height: `${(n.h / p.page.h) * 100}%`, rotate: `${n.rot}deg` }} onClick={() => p.press(n)} />)}</div>}{(p?.over || p?.dark) && <div className={cx('pr-dark', p.dark === 'white' && 'is-white')}>{p.over && !p.dark && <p>That was the last one. Click to go back to work.</p>}</div>}</div>
    {side && p && <Speaker p={p} tick={tick} />}{tool === 'laser' && <i ref={dot} className="pr-dot" />}
    <nav className="pr-bar" aria-label="Slides">{btn('Back', <IconChevronLeft size={20} />, () => p?.back())}<span aria-live="polite">{p ? `${p.at + 1} / ${p.pages.length}` : ''}</span>{btn('Next', <IconChevronRight size={20} />, () => p?.next())}<i />{btn('Laser pointer (L)', <IconPointer size={18} />, () => setTool(tool === 'laser' ? '' : 'laser'), tool === 'laser')}{btn('Draw (P)', <IconPencil size={18} />, () => setTool(tool === 'pen' ? '' : 'pen'), tool === 'pen')}{!!p?.ink.get(p.page.id)?.length || tool === 'pen' ? btn('Wipe the drawings (E)', <IconEraser size={18} />, () => p?.wipe()) : null}{btn('Black screen (B)', <IconSquareFilled size={16} />, () => p?.shade('black'), p?.dark === 'black')}{btn('Notes and next page (S)', <IconPresentation size={18} />, () => setSide(!side), side)}{btn('Second window for another screen', <IconDeviceDesktop size={18} />, () => { p?.second(); setSide(true); })}{btn('Fill the screen', <IconArrowsMaximize size={17} />, () => { if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.().catch(() => undefined); })}{btn('End (Esc)', <IconX size={20} />, () => endShow(p?.page.id))}</nav></div>;
};
/** Stands ready to show the pages of whatever is open. */
export const Presenter: React.FC = () => { const on = useSyncExternalStore(onShowing, showing); return on ? createPortal(<Show key={on.page} start={on.page} />, document.body) : null; };
