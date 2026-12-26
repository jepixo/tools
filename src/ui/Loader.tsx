import React, { useEffect, useRef, useState } from 'react';
import { loadingPixels } from '../app/pixels';
import { themeNow } from '../app/theme';
import './loader.css';

const X = 'M412.213 24.1994C390.868 37.3213 365.406 54.0246 355.633 60.9698C296.225 103.656 261.512 118.315 219.592 118.315C185.385 118.315 153.499 108.035 105.417 82.5738C80.7228 69.2054 72.7622 67.1465 67.3536 72.5403C61.6985 78.195 64.004 85.9087 77.3877 105.454C105.417 147.371 115.712 175.906 115.712 213.199C115.712 260.002 103.372 288.291 40.3686 384.972C17.2263 420.713 0 449.77 0 453.119C0 460.326 4.37907 465.458 10.2807 465.458C12.6007 465.458 31.1175 454.149 51.4323 440.258C116.495 396.543 139.13 382.406 168.696 367.486C214.212 344.345 248.679 339.459 289.309 349.739C316.047 356.684 332.519 364.398 360.026 383.421C380.863 397.819 383.691 399.109 389.607 396.543C399.38 392.164 397.843 383.175 382.661 359.251C327.372 271.051 328.909 213.706 389.085 123.448C396.291 112.906 416.345 84.8792 433.832 61.2163C451.32 37.5533 465.457 15.9638 465.457 13.1219C465.457 8.74311 456.975 0 452.596 0C451.827 0 433.818 10.802 412.227 24.1704';
const O = 'M436.958 175.481C458.717 95.6206 517.965 40.7165 598.711 25.48C647.735 16.2856 705.673 25.7427 746.832 49.6483C767.805 61.9951 805.294 99.0357 817.353 119.263C840.161 158.406 847.764 192.031 845.667 246.147C844.88 274.256 843.045 287.391 838.588 301.314C820.237 359.107 786.68 399.3 735.035 424.782C703.575 440.544 686.01 444.747 648.259 446.323C583.243 449.213 528.714 428.46 486.768 384.852C462.125 359.107 448.493 334.151 436.958 293.433C428.831 263.748 428.831 205.954 436.958 175.481Z';
const HUES = ['#3FC8FF', '#FF4A4A', '#3FC557', '#F2AA00'];
export const LOADERS = ['build', 'gears', 'pistons', 'rings', 'tiles', 'loop'] as const;
export type LoaderKind = (typeof LOADERS)[number];

/** A gear with its middle at 0,0 and a tooth pointing right. Gears of the same tooth size fit into each other. */
const TOOTH = 3.6;
const gear = (n: number) => {
  const r = n * TOOTH / 2, at = (a: number, d: number) => `${(Math.cos(a) * d).toFixed(2)} ${(Math.sin(a) * d).toFixed(2)}`, step = 2 * Math.PI / n;
  return `M${Array.from({ length: n }, (_, i) => [[-.29, -1.5], [-.13, 1.2], [.13, 1.2], [.29, -1.5]].map(([a, d]) => at((i + a) * step, r + d)).join('L')).join('L')}Z`;
};
/** The second and third gear sit at an angle around the first, turned so that the teeth meet. */
const GEARS = ([[12, 0], [8, -28], [10, 148]] as const).map(([n, deg], i) => {
  if (!i) return { n, x: 0, y: 0, turn: 0 };
  const far = (12 + n) * TOOTH / 2 + .4, a = deg * Math.PI / 180, meets = deg * 12 / 360;
  return { n, x: Math.cos(a) * far, y: Math.sin(a) * far, turn: deg + 180 - (.5 - meets) * 360 / n };
});
const LOOP = `M${Array.from({ length: 300 }, (_, i) => { const a = i / 300 * 2 * Math.PI; return `${(20 * Math.cos(a) + 14 * Math.cos(4 * a)).toFixed(2)} ${(20 * Math.sin(a) - 14 * Math.sin(4 * a)).toFixed(2)}`; }).join('L')}Z`;

/** `tone` 0 is the accent, 1 to 3 are the greys. */
const n = (i: number, tone?: number) => ({ '--i': i, ...(tone !== undefined && { color: `var(--h${tone})` }) }) as React.CSSProperties;
const DRAW: Record<LoaderKind, () => React.ReactNode> = {
  build: () => <><span className="ld-x"><svg viewBox="0 0 466 466"><path d={X} /></svg></span><span className="ld-o"><svg viewBox="430 20 420 430"><path d={O} /></svg></span><span className="ld-word">{[...'TOOLs'].map((c, i) => <b key={i} style={n(i)}>{c}</b>)}</span></>,
  gears: () => <svg viewBox="-60 -40 120 80">{GEARS.map((g, i) => <g key={i} transform={`translate(${g.x} ${g.y}) rotate(${g.turn})`}><g className="ld-gear" style={{ ...n(i, i), animationDuration: `${g.n / 2.4}s` }}><path d={gear(g.n)} /><circle r={g.n * .62} className="ld-hole" /></g></g>)}</svg>,
  pistons: () => <svg viewBox="-60 -40 120 80">{Array.from({ length: 7 }, (_, i) => <g key={i} transform={`translate(${(i - 3) * 15} 0)`}><rect x="-1.5" y="-30" width="3" height="60" rx="1.5" className="ld-rail" /><rect x="-5.5" y="-9" width="11" height="18" rx="5.5" className="ld-head" style={n(i, Math.abs(i - 3))} /></g>)}</svg>,
  rings: () => <svg viewBox="-60 -40 120 80">{[35, 26.5, 18, 9.5].map((r, i) => <g key={r} style={n(i, i)}><circle r={r} className="ld-rail" /><circle r={r} pathLength={100} className="ld-ring" /></g>)}</svg>,
  tiles: () => <svg viewBox="-60 -40 120 80"><g className="ld-tiles">{[0, 1, 2].map((i) => <g key={i} transform={`rotate(${-90 * i})`}><rect x="1.5" y="-31.5" width="30" height="30" rx="8" className="ld-tile" style={n(i, i)} /></g>)}</g></svg>,
  loop: () => <svg viewBox="-60 -40 120 80"><path d={LOOP} className="ld-rail" />{[0, 1, 2, 3].map((i) => <path key={i} d={LOOP} pathLength={100} className="ld-run" style={n(i, i)} />)}</svg>,
};

interface Roll { kind: LoaderKind; accent: string }
const other = <T,>(all: readonly T[], not?: T) => { const left = all.filter((x) => x !== not); return left[Math.floor(Math.random() * left.length)]; };
const roll = (not?: Roll): Roll => ({ kind: other(LOADERS, not?.kind), accent: other(HUES, not?.accent) });
let last: Roll | undefined, ended = -1e9;

/**
 * Greys and one accent. A different animation and accent for every load, though inside a tool the accent is the tool's own colour; one load that follows right on another goes on with the same.
 * `full` is for a load that takes the whole screen: it brings its own background and the logo.
 */
export const Loader: React.FC<{ label: string; full?: boolean; kind?: LoaderKind }> = ({ label, full, kind }) => {
  const [now] = useState((): Roll => (kind ? { kind, accent: HUES[LOADERS.indexOf(kind) % 4] } : last && performance.now() - ended < 1200 ? last : roll(last)));
  useEffect(() => { if (kind) return; last = now; return () => { ended = performance.now(); }; }, [now, kind]);
  const word = useRef<HTMLElement>(null);
  useEffect(() => loadingPixels(word.current), []);
  return (
    <div className={`loader is-${now.kind}${full ? ' is-full' : ''}`} role="status" aria-label={label} data-dark={themeNow() === 'dark' ? '' : undefined} style={{ '--h0': full ? now.accent : `var(--hue, ${now.accent})` } as React.CSSProperties}>
      <div className="ld-stage" aria-hidden>{DRAW[now.kind]()}</div>
      {full && now.kind !== 'build' && <div className="ld-logo" aria-hidden><i /><b ref={word}>TOOLs</b></div>}
    </div>
  );
};
