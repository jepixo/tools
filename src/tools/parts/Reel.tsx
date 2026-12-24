import React, { useLayoutEffect, useRef } from 'react';

/** A fruit-machine reel: names fly past, slow down, and it clunks into place on the winner. */
export const Reel: React.FC<{ names: string[]; winner: string; spin: number }> = ({ names, winner, spin }) => {
  const strip = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null);
  const run = useRef<{ spin: number; list: string[] }>({ spin: 0, list: [] });
  if (run.current.spin !== spin) run.current = { spin, list: [...Array.from({ length: 22 }, (_, i) => names[(i * 7 + spin) % names.length]), winner, names[spin % names.length]] };
  const { list } = run.current, at = list.length - 2;
  useLayoutEffect(() => {
    const row = strip.current!.children[0].clientHeight, end = `translateY(${-(at - 1) * row}px)`; strip.current!.style.transform = end;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { box.current!.dataset.won = ''; return; }
    delete box.current!.dataset.won;
    const a = strip.current!.animate([{ transform: 'translateY(0)', easing: 'cubic-bezier(.12,.75,.2,1)' }, { transform: `translateY(${-(at - 1) * row - row * 0.32}px)`, offset: 0.86, easing: 'ease-in-out' }, { transform: end }], 2100);
    a.onfinish = () => { if (box.current) box.current.dataset.won = ''; }; return () => { a.onfinish = null; a.cancel(); };
  }, [spin]);
  return <div ref={box} className="reel"><span className="sr" role="status">{winner}</span><div ref={strip} aria-hidden>{list.map((n, i) => <div key={i} className={i === at ? 'is-win' : undefined}>{n}</div>)}</div></div>;
};
