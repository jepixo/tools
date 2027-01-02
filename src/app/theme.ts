import { useEffect, useLayoutEffect, useState } from 'react';

export type Theme = 'light' | 'dark';
const KEY = 'jpxo_theme';
const saved = (key = KEY): Theme | null => { try { const v = localStorage.getItem(key); return v === 'light' || v === 'dark' ? v : null; } catch { return null; } };

/** For screens shown outside the workspace. */
export const themeNow = (): Theme => saved() ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

/** Follows the system until the person picks a side. */
export function useTheme(/** A studio with a look of its own keeps its own choice, and begins with this one. */ own?: { key: string; first: Theme }): [Theme, (t: Theme) => void] {
  const [picked, setPicked] = useState(() => (own ? saved(own.key) ?? own.first : saved()));
  const [system, setSystem] = useState<Theme>(() => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)'), on = () => setSystem(mq.matches ? 'dark' : 'light');
    mq.addEventListener('change', on); return () => mq.removeEventListener('change', on);
  }, []);
  const now = picked ?? system;
  // Tips and messages are drawn outside the workspace, so the page itself carries the theme while it is open. The studios have their own look.
  useLayoutEffect(() => { document.documentElement.dataset.ws = now; return () => { delete document.documentElement.dataset.ws; }; }, [now]);
  return [now, (t) => { setPicked(t); try { localStorage.setItem(own?.key ?? KEY, t); } catch { /* storage blocked */ } }];
}
