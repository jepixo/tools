import { HUE } from '../../../app/ToolIcon';
import type { Project } from '../mixer';

/* The finished songs by name. Their notes are only fetched when one is opened. */
export interface Listed { name: string; about: string; hue: string; long: string }
export const SONGS: Listed[] = [
  { name: 'The Borrowed Hour', about: 'A crooked waltz: ticking, old wires, a big orchestra', hue: HUE.yellow, long: '1:34' }, { name: 'Faster Than Thought', about: 'One string figure that speeds up until it bursts', hue: HUE.red, long: '2:10' }, { name: 'Platform Four', about: 'Lo-fi for a late train, with rain on the window', hue: HUE.blue, long: '2:06' },
  { name: 'Neon Bazaar', about: 'House with a sitar, a tabla and a drop', hue: HUE.green, long: '1:58' }, { name: 'Glass Elevator', about: 'Trap with bells from a node instrument', hue: HUE.blue, long: '1:36' }, { name: 'Für Elise', about: 'Beethoven, 1810, for felt piano', hue: HUE.yellow, long: '1:00' },
];
export async function compose(name: string): Promise<Project> { const [{ PIECES }, { build }] = await Promise.all([import('./pieces'), import('./build')]), make = PIECES[name]; if (!make) throw new Error(`There is no song called ${name}`); return build(make()); }
