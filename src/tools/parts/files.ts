import { useRef, useState } from 'react';

/** The ticked files in the order the tool uses them. It can be rearranged, and stays that way while files are ticked, unticked or added. */
export function useFiles(ticked: File[]): [File[], (next: File[]) => void] {
  const [order, setOrder] = useState(ticked);
  const next = [...order.filter((f) => ticked.includes(f)), ...ticked.filter((f) => !order.includes(f))];
  const same = next.length === order.length && next.every((f, i) => f === order[i]);
  if (!same) setOrder(next);
  return [same ? order : next, setOrder];
}

/**
 * State that belongs to certain files, such as a finished download. It is empty again as soon as other files are ticked,
 * and work that was started for the earlier ones can no longer fill it in.
 */
export function useResult<T>(of: unknown, empty: T): [T, (next: T | ((was: T) => T)) => void] {
  const now = useRef(of); now.current = of;
  const [held, setHeld] = useState({ of, value: empty });
  const set = (next: T | ((was: T) => T)) => {
    if (now.current !== of) return;
    setHeld((h) => ({ of, value: typeof next === 'function' ? (next as (was: T) => T)(h.of === of ? h.value : empty) : next }));
  };
  return [held.of === of ? held.value : empty, set];
}
