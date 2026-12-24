import React, { useLayoutEffect, useRef } from 'react';

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A counter with number drums. The text stays real text, so it can be selected and read out; when it changes, each new
 * character rolls in while the old one rolls out. `each` rolls every character rather than only digits.
 */
export const Drum: React.FC<React.HTMLAttributes<HTMLDivElement> & { each?: boolean }> = ({ each, className = 'stat-val', children, ...rest }) => {
  const text = React.Children.toArray(children).join('');
  const parts = (each ? [...text] : text.match(/\d|\D+/g)) ?? [];
  const box = useRef<HTMLDivElement>(null), was = useRef(parts);
  useLayoutEffect(() => {
    const old = was.current; was.current = parts; const from = parseFloat(old.join('').replace(/[^\d.-]/g, '')), to = parseFloat(text.replace(/[^\d.-]/g, ''));
    if (old.join('') === text || still()) return;
    const up = to >= from ? 1 : -1, digits = (a: string[]) => a.filter((c) => /\d/.test(c)).length, shift = each ? 0 : digits(parts) - digits(old);
    // Compare digits from the right, as a real counter would.
    const olds = old.filter((c) => /\d/.test(c)); let k = 0;
    [...box.current!.children].forEach((el, i) => {
      const digit = /\d/.test(parts[i]), prev = each ? old[i] : digit ? olds[k++ - shift] : parts[i];
      if (prev === parts[i]) return;
      el.setAttribute('data-was', prev ?? ''); el.setAttribute('data-up', String(up));
      el.animate([{ transform: `translateY(${up * 105}%)` }, { transform: 'none' }], { duration: 420 + (each ? i % 12 : i) * 45, easing: 'cubic-bezier(.3,1.45,.5,1)' }).onfinish = () => el.removeAttribute('data-was');
    });
  }, [text]);
  return <div ref={box} className={`${className} drum`} {...rest}>{parts.map((c, i) => <span key={i} className={each || /\d/.test(c) ? 'drum-c' : undefined}>{c}</span>)}</div>;
};
