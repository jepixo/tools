import { createContext } from 'react';
import { menu, type Acts } from './Ctx';

/** What the menu of a slider or knob offers beyond its value: points, functions and the graph editor. Whoever knows the slider's home provides it. */
export const DialActs = createContext<(() => Acts) | null>(null);
/** The formula of a slider. Fields read it from here, so that typing an equals sign into any of them gives it one. */
export interface DialFormula { text?: string; put: (text?: string) => void; /** Makes two changes one step to take back. */ one?: (run: () => void) => void }
export const DialFn = createContext<DialFormula | null>(null);
/** What a field shows once it is clicked into. */
export const typedStart = (f: DialFormula | null, shown: string) => (f?.text === undefined ? shown : /^\s*=/.test(f.text) ? f.text.trim() : `=${f.text}`);
/** Takes in what was typed, as a formula if it begins with an equals sign. A plain number takes the place of a formula. */
export const typedIn = (f: DialFormula | null, typed: string, number: () => void) => {
  if (!f) { number(); return; } if (!/^\s*=/.test(typed)) { if (f.text === undefined || !typed.trim()) { if (f.text === undefined) number(); return; } (f.one ?? ((run) => run()))(() => { f.put(); number(); }); return; }
  if (typed.trim() !== typedStart(f, '')) f.put(typed.trim().slice(1).trim() ? typed.trim() : undefined);
};
let kept: number | null = null;
/** The menu of anything with one value. */
export const dialMenu = (d: { name: string; value: number; min: number; max: number; say: (v: number) => string; def?: number; set: (v: number) => void; type?: (at: HTMLElement) => void }, more?: (() => Acts) | null) => ({
  onContextMenu: (e: React.MouseEvent<HTMLElement>) => {
    const at = e.currentTarget; menu(() => [d.type && { name: 'Type a value', run: () => d.type!(at) }, { name: `Copy ${d.say(d.value)}`, run: () => { kept = d.value; } }, { name: 'Paste the value', off: kept === null, run: () => d.set(Math.min(d.max, Math.max(d.min, kept!))) },
      d.def !== undefined && { name: `Reset to ${d.say(d.def)}`, off: Math.abs(d.value - d.def) < 1e-6, run: () => d.set(d.def!) }, ...(more ? [null, ...more()] : [])], d.name).onContextMenu(e);
  },
});
