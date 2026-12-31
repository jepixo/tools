import React, { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { DialActs, DialFn, dialMenu, typedIn, typedStart } from './dial';
import { IconArrowBackUp, IconArrowForwardUp, IconMoon, IconSun } from '@tabler/icons-react';
import { ToolIcon } from '../../app/ToolIcon';
import type { Theme } from '../../app/theme';
import { LanguageSwitcher, useI18n } from '../../i18n';
import { cx } from '../../ui';
import './mediaStudio.css';
import { clamp, uid } from './small';
import { Select } from './Select';
import { HomeMenu } from './HomeMenu';

export { clamp, uid };


/** The playhead. It moves on every frame, so only what shows it listens to it and the rest of the studio stays still. */
export class Clock {
  t = 0;
  private subs = new Set<() => void>();
  set(t: number) { if (t === this.t) return; this.t = t; this.subs.forEach((f) => f()); }
  sub = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  get = () => this.t;
}
export const useClock = (c: Clock) => useSyncExternalStore(c.sub, c.get);

/** Undo and redo. Edits with the same tag in quick succession, such as one drag of a slider, are one step. */
export function useHistory<T>(first: T, /** Tidies up after every change, knowing what was there before. */ after: (made: T, was: T) => T = (x) => x) {
  const [h, setH] = useState({ past: [] as T[], now: first, next: [] as T[] });
  const last = useRef({ tag: '', at: 0 }), then = useRef(after); then.current = after;
  const edit = useCallback((fn: (v: T) => T, tag = '') => {
    const at = performance.now(), join = !!tag && last.current.tag === tag && at - last.current.at < 900;
    last.current = { tag, at };
    setH((s) => { const made = fn(s.now), now = made === s.now ? made : then.current(made, s.now); return now === s.now ? s : { past: join ? s.past : [...s.past, s.now].slice(-80), now, next: [] }; });
  }, []);
  const undo = useCallback(() => { last.current.tag = ''; setH((s) => (s.past.length ? { past: s.past.slice(0, -1), now: s.past[s.past.length - 1], next: [s.now, ...s.next] } : s)); }, []);
  const redo = useCallback(() => { last.current.tag = ''; setH((s) => (s.next.length ? { past: [...s.past, s.now], now: s.next[0], next: s.next.slice(1) } : s)); }, []);
  /** Starts over with something else, and nothing to take back. */
  const reset = useCallback((now: T) => { last.current.tag = ''; setH({ past: [], now, next: [] }); }, []);
  /** Something that somebody else did. It goes into every step, so that taking one back only takes back what was done here. */
  const rebase = useCallback((fn: (v: T) => T) => setH((s) => { const now = fn(s.now); return { past: s.past.map(fn), now, next: s.next.map(fn) }; }), []);
  return { value: h.now, edit, reset, rebase, undo, redo, canUndo: h.past.length > 0, canRedo: h.next.length > 0 };
}

/** A name that is taken over once it is written, so that what goes by it follows only whole names. */
export const NameBox: React.FC<{ label: string; value: string; className?: string; onName: (v: string) => void }> = ({ label, value, className, onName }) => {
  const [t, setT] = useState<string | null>(null), done = () => { if (t !== null && t.trim() && t.trim() !== value) onName(t.trim()); setT(null); };
  return <input className={className} aria-label={label} spellCheck={false} value={t ?? value} onChange={(e) => setT(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') { done(); e.currentTarget.blur(); } else if (e.key === 'Escape') setT(null); }} />;
};

export function useMedia(query: string) {
  const [on, setOn] = useState(() => matchMedia(query).matches);
  useEffect(() => { const mq = matchMedia(query), f = () => setOn(mq.matches); f(); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f); }, [query]);
  return on;
}

/** Width and height of an element, kept up to date. */
export function useSize(ref: React.RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const read = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect();
  }, [ref]);
  return size;
}

type IconButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { tip: string; keys?: string; on?: boolean };
export const IconButton: React.FC<IconButtonProps> = ({ tip, keys, on, className, children, ...rest }) => (
  <button type="button" className={cx('ms-ico', on && 'is-on', className)} aria-label={tip} aria-pressed={on} data-tip={keys ? `${tip}  ${keys}` : tip} {...rest}>{children}</button>
);

/** A labelled fader, the workspace's heavy block on a rail. Its value can be typed too, and a double click on the name puts it back. */
export const Fader: React.FC<{
  label: string; value: number; min: number; max: number; step?: number; unit?: string; scale?: number; digits?: number; reset?: number; /** Goes between the name and the number. */ extra?: React.ReactNode; onChange: (v: number) => void;
}> = ({ label, value, min, max, step = 0.01, unit = '', scale = 1, digits = 0, reset, extra, onChange }) => {
  const [typed, setTyped] = useState<string>();
  const [lean, setLean] = useState(0);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const p = max > min ? clamp((value - min) / (max - min), 0, 1) : 0;
  const say = (v: number) => `${(v * scale).toFixed(digits)}${unit}`, text = say(value), more = useContext(DialActs), fn = useContext(DialFn);
  const done = () => { if (typed !== undefined) { if (typed !== typedStart(fn, text) || !fn) typedIn(fn, typed, () => { const v = parseFloat(typed.replace(',', '.')); if (Number.isFinite(v)) onChange(clamp(v / scale, min, max)); }); setTyped(undefined); } };
  return (
    <div className={cx('ms-fader', !!extra && 'has-extra')} {...dialMenu({ name: label, value, min, max, say, def: reset, set: onChange, type: (el) => el.querySelector<HTMLInputElement>('.ms-num')?.focus() }, more)}>
      <span onDoubleClick={() => reset !== undefined && onChange(reset)}>{label}</span>{extra}
      <input className={cx('ms-num', fn?.text !== undefined && 'is-driven', !!typed && typed.startsWith('=') && 'is-formula')} aria-label={label} title={fn?.text} value={typed ?? text} onFocus={(e) => { setTyped(typedStart(fn, text)); const el = e.currentTarget; requestAnimationFrame(() => el.select()); }} onChange={(e) => setTyped(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
      <input
        type="range" aria-label={label} min={min} max={max} step={step} value={clamp(value, min, max)} style={{ '--p': p, '--lean': `${lean}deg` } as React.CSSProperties}
        onChange={(e) => {
          const v = Number(e.target.value); setLean(clamp((-(v - value) / (max - min)) * 420, -22, 22)); clearTimeout(timer.current); timer.current = window.setTimeout(() => setLean(0), 70); onChange(v);
        }}
      />
    </div>
  );
};

export function Pick<T extends string>({ label, value, items, onChange }: { label: string; value: T | undefined; items: { value: T; label: React.ReactNode; tip?: string }[]; onChange: (v: T) => void }) {
  const box = useRef<HTMLDivElement>(null);
  // The choice stays in sight when the row around it scrolls.
  useEffect(() => { const on = box.current?.querySelector<HTMLElement>('[aria-checked=true]'), row = box.current?.closest<HTMLElement>('.pn-tools'); if (!on || !row) return; const a = on.getBoundingClientRect(), b = row.getBoundingClientRect(); if (a.right > b.right - 24) row.scrollLeft += a.right - b.right + 28; else if (a.left < b.left) row.scrollLeft -= b.left - a.left + 12; }, [value]);
  return (
    <div ref={box} className="ms-pick" role="radiogroup" aria-label={label}>
      {items.map((it) => <button key={it.value} type="button" role="radio" aria-checked={it.value === value} aria-label={it.tip} data-tip={it.tip} onClick={() => onChange(it.value)}>{it.label}</button>)}
    </div>
  );
}

/** Undo and redo for the row of tools over the timeline. On an upright phone they sit there and not in the bar on top. */
export const UndoContext = React.createContext<{ undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean } | null>(null);
export const UndoKeys: React.FC = () => { const u = useContext(UndoContext), { t } = useI18n(); return u && <><IconButton tip={t('daw.undo')} disabled={!u.canUndo} onClick={u.undo}><IconArrowBackUp size={19} /></IconButton><IconButton tip={t('daw.redo')} disabled={!u.canRedo} onClick={u.redo}><IconArrowForwardUp size={19} /></IconButton></>; };

/** The bar on top of a studio: the way home, its name, the project's name, and what it makes. */
export const TopBar: React.FC<{
  id: string; name: string; project: string; onProject: (v: string) => void; theme: Theme; onTheme: (t: Theme) => void;
  undo: () => void; redo: () => void; canUndo: boolean; canRedo: boolean; /** The button that opens the projects. */ desk?: React.ReactNode; middle?: React.ReactNode; children?: React.ReactNode;
}> = ({ id, name, project, onProject, theme, onTheme, undo, redo, canUndo, canRedo, desk, middle, children }) => {
  const below = useContext(UndoContext);
  const { t } = useI18n();
  return (
    <header className="ms-top">
      <HomeMenu />
      <h1><ToolIcon id={id} /><span>{name}</span></h1>
      {desk}<input className="ms-project" aria-label="Project name" placeholder="Untitled" value={project} spellCheck={false} onChange={(e) => onProject(e.target.value)} />
      {!below && <div className="ms-undo">
        <IconButton tip={t('daw.undo')} keys="Ctrl Z" disabled={!canUndo} onClick={undo}><IconArrowBackUp size={20} /></IconButton>
        <IconButton tip={t('daw.redo')} keys="Ctrl Y" disabled={!canRedo} onClick={redo}><IconArrowForwardUp size={20} /></IconButton>
      </div>}
      {middle}
      <div className="ms-acts">
        <span className="ms-wide"><LanguageSwitcher compact /></span>
        <IconButton className="ms-wide" tip={theme === 'dark' ? 'Light' : 'Dark'} onClick={() => onTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <IconSun size={20} /> : <IconMoon size={20} />}</IconButton>
        {children}
      </div>
    </header>
  );
};

const STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800, 3600, 7200, 18000];
/** Seconds or frames along the top of a timeline. Only the part in view is drawn, so a long project costs the same as a short one. */
export const Ruler: React.FC<{ scroller: React.RefObject<HTMLDivElement | null>; pps: number; pad: number; head: number; width: number; theme: string; onSeek: (t: number) => void; /** Counts in bars: the seconds in one, and in each of its beats. */ bars?: { bar: number; beat: number }; /** When set, labels the ruler with 1-indexed frame numbers at this FPS. */ fps?: number }> = ({ scroller, pps, pad, head, width, theme, onSeek, bars, fps }) => {
  const long = bars?.bar ?? 0, short = bars?.beat ?? 0;
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const box = scroller.current, c = ref.current; if (!box || !c) return;
    const draw = () => {
      const w = Math.max(1, box.clientWidth - head), h = 26, dpr = devicePixelRatio || 1;
      c.width = w * dpr; c.height = h * dpr; c.style.width = `${w}px`;
      const g = c.getContext('2d')!; g.scale(dpr, dpr);
      g.fillStyle = g.strokeStyle = getComputedStyle(c).color; g.font = '400 10.5px Lexend, sans-serif'; g.textBaseline = 'middle';
      if (long) {
        let every = 1; while (every * long * pps < 34) every *= 2; const from = box.scrollLeft - pad, fine = short * pps >= 9 && every === 1; // Which bar it is, and its beats where there is room.
        for (let i = Math.max(0, Math.floor(from / pps / long / every) * every); ; i += every) { const x = Math.round(i * long * pps - from) + 0.5; if (x > w) break; g.globalAlpha = 1; g.beginPath(); g.moveTo(x, 14); g.lineTo(x, h); g.stroke(); g.fillText(String(i + 1), x + 4, 10); if (fine) { g.globalAlpha = 0.4; for (let b = 1; b * short < long - 1e-6; b++) { const y = Math.round((i * long + b * short) * pps - from) + 0.5; g.beginPath(); g.moveTo(y, 20); g.lineTo(y, h); g.stroke(); } } }
        return;
      }
      if (fps) {
        const fSteps = [1, 2, 5, 10, 15, 24, 30, 48, 60, 120, 240, 300, 600, 1200, 3600, 7200];
        const step = fSteps.find((n) => (n / fps) * pps >= 52) ?? 18000;
        const part = step >= 5 ? step / 5 : step, from = box.scrollLeft - pad;
        for (let i = Math.max(0, Math.floor(((from / pps) * fps) / part)); ; i++) {
          const f = i * part, x = Math.round((f / fps) * pps - from) + 0.5; if (x > w) break;
          const big = Math.abs(f % step) < 1e-6 || (i === 0); g.globalAlpha = big ? 1 : 0.4;
          g.beginPath(); g.moveTo(x, big ? 15 : 20); g.lineTo(x, h); g.stroke();
          if (big) g.fillText(String(Math.round(f) + 1), x + 4, 10);
        }
        return;
      }
      const step = STEPS.find((s) => s * pps >= 64) ?? 18000, part = step / 5, from = box.scrollLeft - pad;
      for (let i = Math.max(0, Math.floor(from / pps / part)); ; i++) {
        const s = i * part, x = Math.round(s * pps - from) + 0.5; if (x > w) break;
        const big = i % 5 === 0; g.globalAlpha = big ? 1 : 0.4;
        g.beginPath(); g.moveTo(x, big ? 15 : 20); g.lineTo(x, h); g.stroke();
        if (big) g.fillText(step < 1 ? `${s.toFixed(1)}s` : `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.round(s % 60)).padStart(2, '0')}`, x + 4, 10);
      }
    };
    draw(); box.addEventListener('scroll', draw, { passive: true }); const ro = new ResizeObserver(draw); ro.observe(box);
    return () => { box.removeEventListener('scroll', draw); ro.disconnect(); };
  }, [scroller, pps, pad, head, theme, long, short, fps]);
  const at = (e: React.PointerEvent) => { const box = scroller.current!; onSeek(Math.max(0, (e.clientX - box.getBoundingClientRect().left - head + box.scrollLeft - pad) / pps)); };
  return (
    <div className="ms-ruler" style={{ width }} onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); at(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) at(e); }}>
      <canvas ref={ref} height={26} style={{ left: head }} />
    </div>
  );
};

/** The line that shows the time. It never shows behind the names on the left. On a phone it stays in the middle and the timeline runs under it. */
export const Playhead: React.FC<{ clock: Clock; scroller: React.RefObject<HTMLDivElement | null>; pps: number; pad: number; head: number; centred?: boolean; playing: boolean; /** Optional live readout shown inside the playhead cap (e.g. seconds or frame). */ label?: (t: number) => string }> = ({ clock, scroller, pps, pad, head, centred, playing, label }) => {
  const ref = useRef<HTMLDivElement>(null), cap = useRef<HTMLElement>(null);
  const before = useRef(pps), fmt = useRef(label); fmt.current = label;
  useEffect(() => {
    const box = scroller.current; if (!box) return;
    // Zooming keeps the playhead where it was on the screen.
    if (!centred && before.current !== pps) box.scrollLeft += clock.t * (pps - before.current);
    before.current = pps;
    const place = () => {
      const x = clock.t * pps;
      if (cap.current && fmt.current) cap.current.textContent = fmt.current(clock.t);
      if (centred) { if (Math.abs(box.scrollLeft - x) > 1) { box.scrollLeft = x; delete box.dataset.hand; } return; }
      if (ref.current) ref.current.style.transform = `translateX(${head + pad + x}px)`;
      const seen = pad + x - box.scrollLeft, room = box.clientWidth - head;
      if (playing && (seen > room - 24 || seen < 0)) box.scrollLeft = pad + x - 60;
    };
    place(); return clock.sub(place);
  }, [clock, scroller, pps, pad, head, centred, playing, label]);
  return <><div ref={ref} className={cx('ms-playhead', centred && 'is-centred', !!label && 'has-label')} aria-hidden><i ref={cap} /></div>{head > 0 && !centred && <div className="ms-behind" aria-hidden><i style={{ width: head }} /></div>}</>;
};

const css = (el: Element, name: string) => getComputedStyle(el).getPropertyValue(name).trim();
/** Loudness over time as rounded bars. `peaks` holds `rate` values a second, `from` and `to` are the seconds in use. */
export const Wave: React.FC<{ peaks: Float32Array; rate: number; from: number; to: number; width: number; height: number; gain?: number; theme: string }> = ({ peaks, rate, from, to, width, height, gain = 1, theme }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const w = Math.round(clamp(width, 1, 16000)); c.width = w; c.height = height;
    const g = c.getContext('2d')!; g.fillStyle = css(c, '--wave') || '#1f1f1f';
    for (let x = 0; x < w; x += 3) {
      const a = Math.floor((from + ((to - from) * x) / w) * rate), b = Math.max(a + 1, Math.floor((from + ((to - from) * (x + 3)) / w) * rate));
      let top = 0; for (let i = a; i < b && i < peaks.length; i++) top = Math.max(top, peaks[i]);
      const h = Math.max(1.5, Math.min(1, top * gain) * (height - 4)); g.fillRect(x, (height - h) / 2, 2, h);
    }
  }, [peaks, rate, from, to, width, height, gain, theme]);
  return <canvas ref={ref} className="ms-wave" aria-hidden />;
};

export function peaksOf(buffer: AudioBuffer, rate: number): Float32Array {
  const step = buffer.sampleRate / rate, out = new Float32Array(Math.ceil(buffer.length / step));
  for (let ch = 0; ch < Math.min(2, buffer.numberOfChannels); ch++) {
    const d = buffer.getChannelData(ch);
    for (let i = 0; i < out.length; i++) { let top = out[i]; for (let j = Math.floor(i * step), end = Math.min(d.length, Math.floor((i + 1) * step)); j < end; j++) { const v = Math.abs(d[j]); if (v > top) top = v; } out[i] = top; }
  }
  return out;
}

/** How far out a timeline can go: far enough to see all of it, however long it is. */
export const widest = (total: number, usual: number) => Math.min(usual, 240 / Math.max(1, total));
/** 04:05, and 5:04:05 past an hour. */
export const brief = (t: number) => { const s = Math.max(0, Math.floor(t)), two = (n: number) => String(n).padStart(2, '0'); return `${s >= 3600 ? `${Math.floor(s / 3600)}:` : ''}${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`; };

/** Zoom runs on a curve, so each step looks the same size. */
export const Zoom: React.FC<{ pps: number; min: number; max: number; label: string; onChange: (v: number) => void }> = ({ pps, min, max, label, onChange }) => {
  const p = clamp(Math.log(pps / min) / Math.log(max / min), 0, 1);
  return <input className="ms-zoom" type="range" aria-label={label} data-tip={label} min={0} max={1} step={0.005} value={p} style={{ '--p': p } as React.CSSProperties} onChange={(e) => onChange(min * (max / min) ** Number(e.target.value))} />;
};

/** A number that can be dragged horizontally to scrub (Shift for 10×), stepped with arrows, or clicked to type. */
export const Count: React.FC<{ label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void }> = ({ label, value, min, max, step = 1, onChange }) => {
  const ref = useRef<HTMLInputElement>(null);
  const drag = useRef<{ x: number; v: number; moved: boolean } | null>(null);
  useEffect(() => { if (ref.current && document.activeElement !== ref.current) ref.current.value = String(value); }, [value]);
  return (
    <input ref={ref} className="ms-field ms-count" inputMode="decimal" aria-label={label} defaultValue={value}
      onPointerDown={(e) => { if (e.button || document.activeElement === e.currentTarget) return; drag.current = { x: e.clientX, v: value, moved: false }; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={(e) => { const s = drag.current; if (!s) return; const dx = e.clientX - s.x; if (!s.moved && Math.abs(dx) < 3) return; s.moved = true; const v = clamp(s.v + Math.round(dx / 2) * step * (e.shiftKey ? 10 : 1), min, max); e.currentTarget.value = String(v); if (v !== value) onChange(v); }}
      onPointerUp={(e) => { const s = drag.current; drag.current = null; if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); if (s?.moved) e.currentTarget.blur(); }}
      onPointerCancel={(e) => { drag.current = null; if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); }}
      onFocus={(e) => { if (!drag.current?.moved) e.currentTarget.select(); }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        else if (e.key === 'Escape') { e.currentTarget.value = String(value); e.currentTarget.blur(); }
        else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); const v = clamp(value + (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1), min, max); e.currentTarget.value = String(v); onChange(v); }
      }}
      onBlur={(e) => { const n = Number(e.target.value.replace(',', '.')); if (Number.isFinite(n) && n > 0) { const v = clamp(n, min, max); e.target.value = String(v); if (v !== value) onChange(v); } else e.target.value = String(value); }} />
  );
};
export const Choose: React.FC<{ label: string; value: string | number; items: [string | number, string][]; onChange: (v: string) => void }> = ({ label, value, items, onChange }) => <label className="ms-line"><span>{label}</span><Select className="ms-field" label={label} value={String(value)} items={items.map(([v, name]) => [String(v), name] as const)} onChange={onChange} /></label>;
