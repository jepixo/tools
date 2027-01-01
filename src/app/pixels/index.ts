/** The pixel animations of the word TOOLs. They are a file of their own, which is not asked for until the page has long settled. */
const later = (host: HTMLElement | null | undefined, ms: number, how: 'idle' | 'loop') => {
  let end: (() => void) | undefined, over = false; if (!host || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return () => {};
  const timer = setTimeout(() => { void import('./play').then((m) => { if (!over) end = m[how](host); }).catch((e) => console.warn('No pixel animations', e)); }, ms);
  return () => { over = true; clearTimeout(timer); end?.(); };
};
export const idlePixels = (host: HTMLElement | null) => later(host, 3000, 'idle');
/** Shows another one at once. */
export const tapPixels = (host: HTMLElement) => void import('./play').then((m) => m.tap(host)).catch((e) => console.warn('No pixel animations', e));
/** Most loads are over before this starts. */
export const loadingPixels = (host: HTMLElement | null | undefined) => later(host, 900, 'loop');
