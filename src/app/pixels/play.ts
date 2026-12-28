import { ACTS, draw, ofTool, ON_ASKING } from './cast';
import { BOX, dither, FPS, Grid, H, W, type About, type Act } from './grid';

/** What lies between two of them while nothing is being touched, in seconds: before the first, and from then on. With a tool open it is twice as long. */
const FIRST = [9, 16], NEXT = [25, 60];
/** The page has to be left alone for this long before one begins. */
const QUIET = 3500;
const KEY = 'jpxo_pixels', RECENT = 10;
/** On the splash screen the word builds up out of its pixels while the animation in it is already running. */
const INTRO = .45;
/** Most of them begin with the plain word for a moment. One that somebody asked for leaves that out, but never more than this. */
const LEAD = 1.2;

/** Sound is for whoever asked for it, and only on the home page: a tool that is open has the sound for itself. */
const loud = (host: HTMLElement) => { try { return localStorage.getItem('jpxo_pixels_sound') === '1' && !!host.closest('[data-phase=home], [data-loud]'); } catch { return false; } };

interface Run { act: Act; host: HTMLElement; done: Promise<void>; stop: () => void; move: (to: HTMLElement) => void }
let running: Run | undefined;

/** Where the letters stand, in em from the top of the box. Browsers round a line of text to whole pixels in their own ways, so it is measured. */
function foot(host: HTMLElement): number {
  const mark = document.createElement('i'); mark.style.cssText = 'display:inline-block;width:0;height:0'; host.append(mark);
  const box = host.getBoundingClientRect(), y = (mark.getBoundingClientRect().bottom - box.top) * (host.offsetHeight / box.height || 1); mark.remove();
  return y / parseFloat(getComputedStyle(host).fontSize);
}

const calm = ['(prefers-reduced-motion: reduce)', '(forced-colors: active)'].map((q) => matchMedia(q));
const still = () => calm.some((q) => q.matches);
const recent = (): string[] => { try { return JSON.parse(sessionStorage.getItem(KEY) ?? '[]'); } catch { return []; } };
/** What the open page is about. index.html works it out, as the splash screen needs it first. */
const subject = (): About[] => { const k = (window as { jpxoAbout?: () => string }).jpxoAbout?.() ?? 'home'; return k === 'home' ? [] : k === 'text' ? ['text', 'dev'] : [k as About]; };
/** The tool that is open or in the light: the page says so on its word, and before there is a page the address does. */
const toolOf = (host: HTMLElement) => host.dataset.for || location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] || undefined;
/** `lit` wants one of the tool in the light, `any` just another one, `intro` is for a page that opens. */
type Wish = 'lit' | 'any' | 'intro';
const next = (host: HTMLElement, wish?: Wish) => { const act = (wish === 'lit' && ofTool(host.dataset.for, recent())) || draw({ ...((!wish || wish === 'intro') && { tool: toolOf(host) }), ...((wish === 'any' || wish === 'intro') && { festival: ON_ASKING }), about: subject(), recent: recent() }); try { sessionStorage.setItem(KEY, JSON.stringify([act.id, ...recent()].slice(0, RECENT))); } catch { /* storage is off */ } return act; };

/**
 * Plays one in the word that `host` shows. A canvas exactly as large as the letters lies over them until it is done, and the letters are only made
 * see-through, so nothing on the page moves and the word can still be read out.
 */
export function play(host: HTMLElement, id?: string, intro = false, wish?: Wish): Run | undefined {
  const act = id ? ACTS.find((a) => a.id === id) : next(host, wish); if (!act) return undefined;
  running?.stop();
  const canvas = document.createElement('canvas'), brush = canvas.getContext('2d'); if (!brush) return undefined;
  canvas.width = W; canvas.height = H; canvas.setAttribute('aria-hidden', 'true'); canvas.className = 'px'; canvas.dataset.act = act.id;
  canvas.style.cssText = `position:absolute;left:0;width:${BOX.width}em;height:${BOX.height}em;pointer-events:none`;
  const grid = new Grid(), picture = brush.createImageData(W, H), paint = act.start(Math.floor(Math.random() * 1e6)), born = performance.now();
  let raf = 0, last = -1, colour = '', head = 0, end = () => {}; const done = new Promise<void>((ok) => { end = ok; });

  const show = (f: number) => {
    const now = getComputedStyle(run.host).color, first = !colour;
    if (now !== colour) { colour = now; const [r, g, b] = now.match(/[\d.]+/g)!.map(Number); grid.theme(r << 16 | g << 8 | b, r + g + b > 382); }
    if (first && wish) { let was = ''; for (; head < LEAD * FPS; head++) { grid.wipe(); paint(grid, head / FPS); const is = grid.px.join(); if (was && is !== was) break; was = is; } }
    // Large, the pixels are meant to be seen. Small, they would come out uneven.
    if (f % FPS === 0) canvas.style.imageRendering = canvas.clientWidth * devicePixelRatio / W >= 2.5 ? 'pixelated' : 'auto';
    grid.wipe(); paint(grid, (f + head) / FPS); const p = intro ? f / FPS / INTRO : 1;
    if (p < 1) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!dither(x, y, p * 1.7 - x / W * .7)) grid.px[y * W + x] = -1;
    for (let i = 0; i < W * H; i++) { const c = grid.px[i], o = i * 4; picture.data[o] = c >> 16 & 255; picture.data[o + 1] = c >> 8 & 255; picture.data[o + 2] = c & 255; picture.data[o + 3] = c < 0 ? 0 : 255; }
    brush.putImageData(picture, 0, 0);
  };
  const frame = (now: number) => {
    const f = Math.max(0, Math.floor((now - born) / 1000 * FPS)); if (f + head >= act.seconds * FPS || !run.host.isConnected) { run.stop(); return; }
    if (f !== last) { last = f; show(f); }
    raf = requestAnimationFrame(frame);
  };
  const run: Run = {
    act, host, done,
    stop: () => { cancelAnimationFrame(raf); canvas.remove(); run.host.classList.remove('has-px'); if (running === run) running = undefined; end(); },
    move: (to) => { run.host.classList.remove('has-px'); run.host = to; to.classList.add('has-px'); canvas.style.top = `${foot(to) - BOX.height}em`; to.append(canvas); },
  };
  running = run; run.move(host); frame(born);
  if (loud(host)) void import('./sound').then((m) => { if (running !== run) return; const hush = m.perform(act.id, head / FPS + (performance.now() - born) / 1000); if (hush) void done.then(hush); }).catch((e) => console.warn('No sound', e));
  return run;
}

/** For the splash screen. The same one goes on in the page's own word once `carry` is called. `plain` is for a word that can already be seen. */
export const splash = (host: HTMLElement, plain = false) => (still() || running ? undefined : play(host, undefined, !plain, 'intro'));
export function carry(to: HTMLElement | null): void { if (running?.host.closest('#splash') && to) running.move(to); }

const between = ([a, b]: number[]) => (a + Math.random() * (b - a)) * 1000;
/** Someone tapped the word. */
export const tap = (host: HTMLElement): void => { if (!still()) play(host, undefined, false, 'any'); };

/** So many times the main light moves on to another tool before the word shows something. It has to stay on one for a moment to count. */
const TURNS = 3, STAY = 500;
/**
 * Lets one play now and then in a word that is otherwise static. On the home page the main light sets the pace; with a tool open there is one timer
 * between two and nothing else. Returns what ends it.
 */
export function idle(host: HTMLElement): () => void {
  let timer = 0, touched = performance.now(), over = false;
  let turns = 0, stay = 0, seen = host.dataset.for; const home = () => !!host.closest('[data-phase=home]');
  const shown = () => (host.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ?? true) && !document.querySelector('dialog[open]') && !host.getAnimations().length;
  const turn = () => { clearTimeout(stay); stay = window.setTimeout(() => {
    if (host.dataset.for === seen || !home()) return; seen = host.dataset.for; turns++;
    if (turns < TURNS || running || still() || document.hidden || !shown() || document.activeElement?.matches('input:not(:placeholder-shown)')) return;
    turns = 0; play(host, undefined, false, 'lit');
  }, STAY); };
  const light = new MutationObserver(turn); light.observe(host, { attributeFilter: ['data-for'] });
  const touch = () => { touched = performance.now(); }, kinds = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchmove'];
  const wait = (ms: number) => { clearTimeout(timer); if (!over) timer = window.setTimeout(tick, ms); };
  const slow = () => (host.closest('[data-phase=files]') ? 2 : 1);
  const tick = () => {
    if (still() || document.hidden) return; // `wake` goes on from here
    if (home()) return wait(5000);
    const left = QUIET - (performance.now() - touched); if (left > 0) return wait(left);
    // Not over another one, behind an open list, or while the word is on its way somewhere.
    if (running || !shown()) return wait(3000);
    void play(host)?.done.then(() => wait(between(NEXT) * slow()));
  };
  const wake = () => { if (!document.hidden && !still() && !running) wait(between(FIRST) * slow()); };
  kinds.forEach((k) => window.addEventListener(k, touch, { passive: true, capture: true })); document.addEventListener('visibilitychange', wake); calm.forEach((q) => q.addEventListener('change', wake));
  // One that came along from the splash screen counts as the first.
  if (running) void running.done.then(() => wait(between(NEXT) * slow())); else wake();
  return () => {
    over = true; clearTimeout(timer); clearTimeout(stay); light.disconnect(); if (running?.host === host) running.stop();
    kinds.forEach((k) => window.removeEventListener(k, touch, { capture: true })); document.removeEventListener('visibilitychange', wake); calm.forEach((q) => q.removeEventListener('change', wake));
  };
}

/** For a word on a loading screen, which is there to be looked at: one after the other with a short rest. */
export function loop(host: HTMLElement): () => void {
  let timer = 0, over = false;
  const go = () => { if (!over && !still() && !running) void play(host)?.done.then(() => { if (!over) timer = window.setTimeout(go, 2000); }); };
  go(); return () => { over = true; clearTimeout(timer); if (running?.host === host) running.stop(); };
}
