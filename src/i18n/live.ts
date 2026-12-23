import shell from './locales/en/shell';
import studio from './locales/en/studio';
import type { Message } from '.';

// Plain strings for code that runs outside React (menus, commands, file names).
// I18nProvider points this at the active language before anything renders.
const english: Record<string, Message> = { ...shell, ...studio };
let table = english;
export const setLive = (messages: Record<string, Message> | null) => { table = messages ?? english; };

type Strip<K, P extends string> = K extends `${P}.${infer R}` ? R : never;
const live = (prefix: string) => new Proxy({}, {
  get: (_, k) => { const m = table[`${prefix}.${String(k)}`] ?? english[`${prefix}.${String(k)}`]; return typeof m === 'object' ? m.other : m; },
});
export const S = live('shell') as { readonly [K in Strip<keyof typeof shell, 'shell'>]: string };
export const T = live('studio') as { readonly [K in Strip<keyof typeof studio, 'studio'>]: string };
export type Key = keyof typeof T;
