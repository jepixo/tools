import { S } from './strings';

/** The splash screen is in index.html, so that it is there before any of this has loaded. */
const splash = () => document.getElementById('splash');

/** Settles once the logo has put itself together and the page's fonts are there, or have taken too long. */
export async function splashReady(): Promise<void> {
  if (!splash()) return;
  const indic = getComputedStyle(document.documentElement).getPropertyValue('--indic').trim();
  const fonts = ["1em 'Micro 5'", '1em Lexend', ...(indic ? [`1em ${indic}`] : [])].map((f) => document.fonts.load(f, `TOOLs ${S.homeLead}`));
  await Promise.all([
    (window as unknown as { jpxoSplash?: Promise<void> }).jpxoSplash,
    Promise.race([Promise.allSettled(fonts), new Promise((ok) => setTimeout(ok, 2500))]),
  ]);
}

let left = false;
/** Takes the splash screen away. The page's own logo and TOOLs start out where the splash had them and move into place. */
export function leaveSplash(): void {
  const el = splash(); if (!el || left) return;
  left = true;
  const page = document.querySelector<HTMLElement>('.landing');
  if (document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.remove(); return; }
  // A studio has no such logo: the word ducks, and the splash is pulled into the corner its menu is in.
  if (!page) {
    el.querySelector('.sp-lockup')!.animate([{ transform: 'none' }, { transform: 'scale(1.06)', offset: 0.35 }, { transform: 'scale(.2) rotate(-8deg)' }], { duration: 420, easing: 'ease-in', fill: 'forwards' });
    el.animate([{ clipPath: 'circle(150% at 30px 30px)' }, { clipPath: 'circle(0 at 30px 30px)' }], { duration: 620, delay: 130, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'both' }).finished.finally(() => el.remove());
    return;
  }
  page.dataset.opening = '';
  setTimeout(() => delete page.dataset.opening, 3000);
  // Two frames later Belt.tsx has measured the title where it really is.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const pairs = [['.sp-mark', '.landing-mark'], ['.sp-word', '.t-tools']].map(([from, to]) => { const a = el.querySelector(from)!, b = page.querySelector<HTMLElement>(to); return { a: a.getBoundingClientRect(), colour: getComputedStyle(a).color, b }; });
    // A pixel animation that began on the splash screen goes on in the page's word.
    (window as unknown as { jpxoPixels?: typeof import('./pixels/play') }).jpxoPixels?.carry(page.querySelector<HTMLElement>('.t-tools'));
    el.remove();
    for (const { a, b, colour } of pairs) {
      const at = b?.getBoundingClientRect(); if (!b || !at?.width) continue;
      const tint = b.matches('.landing-mark') ? { backgroundColor: colour } : {};
      b.animate([{ transformOrigin: '0 0', transform: `translate(${a.left - at.left}px, ${a.top - at.top}px) scale(${a.width / at.width}, ${a.height / at.height})`, ...tint }, { transformOrigin: '0 0', transform: 'none' }], { duration: 800, easing: 'cubic-bezier(.76,0,.24,1)' });
    }
  }));
}
