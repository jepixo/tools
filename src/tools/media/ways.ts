/** Ways of working, for every studio that has them: how a key is written down, and how it is said. */
/** A browser keeps these to itself, so each has another one beside it. */
const TAKEN = new Set(['ctrl+t', 'ctrl+n', 'ctrl+w', 'ctrl+shift+t', 'ctrl+shift+n']);
/** A key with what is held beside it, such as `ctrl+shift+i`. Letters go by what is written on them, and with Alt by where they are, because Alt writes other signs on some keyboards. Keys of the number block are `num1` and so on. */
export function combo(e: { key: string; code: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean }): string {
  const num = /^Numpad(\d)$/.exec(e.code)?.[1] ?? { NumpadDecimal: '.', NumpadAdd: '+', NumpadSubtract: '-', NumpadDivide: '/', NumpadMultiply: '*' }[e.code], k = num ? `num${num === '+' ? 'plus' : num}` : /^[a-z0-9]$/i.test(e.key) ? e.key.toLowerCase() : /^Key[A-Z]$/.test(e.code) && (e.altKey || e.ctrlKey || e.metaKey) ? e.code[3].toLowerCase() : /^Digit\d$/.test(e.code) ? e.code[5] : e.code === 'Backquote' ? '`' : e.key === ' ' ? 'space' : e.key.toLowerCase();
  return `${e.ctrlKey || e.metaKey ? 'ctrl+' : ''}${e.altKey ? 'alt+' : ''}${e.shiftKey ? 'shift+' : ''}${k}`;
}
const SAID: Record<string, string> = { ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift', space: 'Space', arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→', delete: 'Del', backspace: '⌫', enter: 'Enter', escape: 'Esc', tab: 'Tab', home: 'Home' };
export const spelt = (c: string) => c.split('+').map((x) => SAID[x] ?? (x.startsWith('num') ? `Num ${x.slice(3) === 'plus' ? '+' : x.slice(3)}` : x.toUpperCase())).join(' ');
/** The key that asks for something, in words, for menus and tips. */
export const keyFor = (map: Record<string, string>, ask: string) => { const c = Object.keys(map).find((k) => map[k] === ask && !TAKEN.has(k)); return c && spelt(c); };
