import React, { useEffect, useRef } from 'react';
import { Draw, GH, GW } from './draw';
import { playlist } from './scenes';

const FRAME = 1000 / 14, PLAIN = 2.4;

/** Things that happen to the big TOOLs, with the plain word between them. A click on the letters goes to the next one. Purely decoration. */
export const Wordmark: React.FC<{ on: boolean }> = ({ on }) => {
  const ref = useRef<HTMLCanvasElement>(null), hit = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current, c = el?.getContext('2d'), button = hit.current, word = el?.closest<HTMLElement>('.t-tools'), calm = matchMedia('(prefers-reduced-motion: reduce)'); if (!on || !el || !c || !button || !word) return;
    c.save(); const d = new Draw(c);
    // Time only passes while frames are drawn, so a hidden tab picks up where it was.
    let list = playlist(), at = 0, t = -PLAIN, last = 0, frame = 0, play: ReturnType<(typeof list)[0]['start']> | null = null;
    const plain = () => { d.clear(); delete word.dataset.play; };
    const next = () => { play = null; plain(); if (++at >= list.length) { list = playlist(); at = 0; } };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick); if (now - last < FRAME - 4) return;
      t += Math.min(0.2, (now - last) / 1000); last = now; if (t < 0) return;
      // With another font in its place, the letters would not be where the canvas draws them.
      if (document.getElementById('splash') || !document.fonts.check("1em 'Micro 5'")) { t = -0.5; return; }
      const { id, secs, start } = list[at]; if (t >= secs) { next(); t = -PLAIN; return; }
      play ??= start(); d.clear(); d.ink = getComputedStyle(word).color; play(d, t); word.dataset.play = id;
    };
    const run = () => { cancelAnimationFrame(frame); plain(); if (!calm.matches) frame = requestAnimationFrame((now) => { last = now; tick(now); }); };
    const skip = () => { if (calm.matches) return; if (t >= 0) next(); t = 0; };
    run(); calm.addEventListener('change', run); button.addEventListener('click', skip);
    return () => { cancelAnimationFrame(frame); calm.removeEventListener('change', run); button.removeEventListener('click', skip); plain(); c.restore(); };
  }, [on]);
  return <><canvas ref={ref} className="t-scene" width={GW} height={GH} aria-hidden />{on && <b ref={hit} className="t-hit" aria-hidden />}</>;
};
