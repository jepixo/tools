import { createContext } from 'react';
import { menu, type Acts } from './Ctx';

/** What the menu of a slider or knob offers beyond its value: points, functions and the graph editor. Whoever knows the slider's home provides it. */
export const DialActs = createContext<(() => Acts) | null>(null);
let kept: number | null = null;
/** The menu of anything with one value. */
export const dialMenu = (d: { name: string; value: number; min: number; max: number; say: (v: number) => string; def?: number; set: (v: number) => void; type?: (at: HTMLElement) => void }, more?: (() => Acts) | null) => ({
  onContextMenu: (e: React.MouseEvent<HTMLElement>) => {
    const at = e.currentTarget; menu(() => [d.type && { name: 'Type a value', run: () => d.type!(at) }, { name: `Copy ${d.say(d.value)}`, run: () => { kept = d.value; } }, { name: 'Paste the value', off: kept === null, run: () => d.set(Math.min(d.max, Math.max(d.min, kept!))) },
      d.def !== undefined && { name: `Reset to ${d.say(d.def)}`, off: Math.abs(d.value - d.def) < 1e-6, run: () => d.set(d.def!) }, ...(more ? [null, ...more()] : [])], d.name).onContextMenu(e);
  },
});
