import { KINDS, everywhere, worldFor } from '../api';
import { ACTIONS } from '../pad';
import { Signal } from './run';
import { Basis, Color, Quat, Trans, V2, V3 } from './values';

/** What may come next in a script, worked out from what things really can do, so it never promises anything that is not there. */
export interface Hint { name: string; /** What is put in, and how far the mark goes back into it. */ put: string; back: number; kind: 'does' | 'value' | 'signal' | 'kind' | 'word' | 'thing' | 'action'; /** Of what sort it is, in a word. */ type?: string }
export interface Hints { from: number; l: Hint[] }
const WORDS = 'and as await break class_name const continue elif else enum extends export false for func if in is match not null or pass preload return self signal static super true var while'.split(' '), TURNS: [string, string][] = [['_ready', ''], ['_process', 'delta'], ['_physics_process', 'delta'], ['_input', 'event'], ['_unhandled_input', 'event'], ['_on_body_entered', 'body'], ['_on_body_exited', 'body'], ['_on_timer_timeout', '']];
const SORTS: Record<string, () => object> = { Vector2: () => new V2(), Vector3: () => new V3(), Basis: () => new Basis(), Transform3D: () => new Trans(), Color: () => new Color(), Quaternion: () => new Quat() }, LIST = ['append', 'append_array', 'back', 'clear', 'duplicate', 'erase', 'filter', 'find', 'front', 'has', 'insert', 'is_empty', 'map', 'pick_random', 'pop_back', 'pop_front', 'push_back', 'remove_at', 'reverse', 'shuffle', 'size', 'slice', 'sort', 'sort_custom'];
const world = worldFor(new Map() as never), all = everywhere(), made = new Map<string, Hint[]>();
const hint = (name: string, x: unknown, type?: string): Hint => (typeof x === 'function' ? ('$new' in x ? { name, put: name, back: 0, kind: 'kind' } : { name, put: `${name}()`, back: x.length > 0 ? 1 : 0, kind: 'does' }) : { name, put: name, back: 0, kind: x instanceof Signal ? 'signal' : 'value', type });
const look = (o: object): Hint[] => { const out = new Map<string, Hint>(), read = o as Record<string, unknown>; for (let p: object | null = o; p && p !== Object.prototype; p = Object.getPrototypeOf(p) as object | null) for (const k of Object.getOwnPropertyNames(p)) { if (/^[$_]|^constructor$/.test(k) || out.has(k)) continue; let x: unknown; try { x = Object.getOwnPropertyDescriptor(p, k)?.value ?? read[k]; } catch { /* It can only be read in a game. */ } out.set(k, hint(k, x)); } return [...out.values()]; };
/** Everything that one of a kind has: `Vector3` for a value, `@Input` for what there is one of. */
const inside = (kind: string): Hint[] => { let l = made.get(kind); if (l) return l; if (kind[0] === '@') { const x = all[kind.slice(1)]; l = x && (typeof x === 'object' || typeof x === 'function') ? Object.keys(x).filter((k) => !/^[$_]/.test(k)).map((k) => hint(k, (x as Record<string, unknown>)[k])) : []; } else if (kind === 'Array') l = LIST.map((k) => ({ name: k, put: `${k}()`, back: /^(append|erase|filter|find|has|insert|map|push|remove|slice|sort_c)/.test(k) ? 1 : 0, kind: 'does' as const })); else if (SORTS[kind]) l = look(SORTS[kind]()); else if (KINDS[kind]) l = look(new KINDS[kind]()).map((h) => ({ ...h, type: world.typeOf(kind, h.name)?.replace('()', '') || undefined })); else l = []; made.set(kind, l); return l; };
/** What sort of thing some words of a script stand for. */
const sortOf = (code: string, words: string, on: string, things: Map<string, string>, deep = 0): string | undefined => {
  if (deep > 4) return undefined; const parts = words.match(/\$"[^"]+"|\$[\w/]+|\w+(?:\([^()]*\))?/g); if (!parts) return undefined; let now: string | undefined;
  parts.forEach((p, i) => {
    const name = p.replace(/\(.*$/, ''), call = p !== name; if (i) { now = now && (now[0] === '@' ? world.typeOf(now, name) ?? (call && world.kind(now.slice(1)) && name === 'new' ? now.slice(1) : undefined) : world.typeOf(now, call ? `${name}()` : name)?.replace('()', '')); return; }
    if (p[0] === '$') { const n = p.slice(1).replace(/"/g, '').split('/').at(-1)!; now = things.get(n) ?? (world.kind(n) ? n : 'Node3D'); return; } if (name === 'self') { now = on; return; } if (call && SORTS[name]) { now = name; return; }
    const say = new RegExp(`(?:var|const)\\s+${name}\\s*:\\s*(\\w+)`).exec(code)?.[1] ?? new RegExp(`\\b${name}\\s*:\\s*([A-Z]\\w+)`).exec(code)?.[1]; if (say) { now = say; return; }
    const is = new RegExp(`(?:var|const)\\s+${name}\\s*:?=\\s*([^\\n#]+)`).exec(code)?.[1].trim(); if (is) { now = is[0] === '[' ? 'Array' : /^(pre)?load\(/.test(is) ? 'PackedScene' : sortOf(code, is, on, things, deep + 1); return; }
    now = world.typeOf(on, call ? `${name}()` : name)?.replace('()', '') || (name in all || SORTS[name] ? `@${name}` : undefined);
  }); return now;
};
/** Those that fit best first: what begins with the letters, then what has them in a row, then what has them at all. */
const best = (l: Hint[], word: string): Hint[] => { const w = word.toLowerCase(), some = new RegExp(w.split('').join('.*')), seen = new Set<string>(), score = (n: string) => { const x = n.toLowerCase(); return x === w ? 0 : x.startsWith(w) ? 1 : x.includes(`_${w}`) ? 2 : x.includes(w) ? 3 : x[0] === w[0] && some.test(x) ? 4 : 9; }; const r = l.filter((h) => !seen.has(h.name) && !!seen.add(h.name)).map((h) => [score(h.name), h] as const).filter(([s]) => s < 9).sort((a, b) => a[0] - b[0] || a[1].name.length - b[1].name.length || a[1].name.localeCompare(b[1].name)).slice(0, 40).map(([, h]) => h); return r.length === 1 && r[0].name === word && r[0].kind !== 'does' ? [] : r; };

/** What may stand at a place in a script. `things` are the names in the scene with what they are. */
export const hintsAt = (code: string, at: number, things: Map<string, string>): Hints => {
  const row = code.slice(code.lastIndexOf('\n', at - 1) + 1, at), none = { from: at, l: [] }, on = /^\s*extends\s+(\w+)/m.exec(code)?.[1] ?? 'Node3D', give = (word: string, l: Hint[]): Hints => ({ from: at - word.length, l: best(l, word) });
  let quote = ''; for (let i = 0; i < row.length; i++) { const c = row[i]; if (quote) { if (c === '\\') i++; else if (c === quote) quote = ''; } else if (c === '"' || c === "'") quote = c; else if (c === '#') return none; }
  const thing = /(?:\$"?|get_node\(")([\w ]*)$/.exec(row); if (thing && (quote || !/\s/.test(thing[1]))) return give(thing[1], [...things].map(([name, type]) => ({ name, put: quote || /^\w+$/.test(name) ? name : `"${name}"`, back: 0, kind: 'thing', type })));
  if (quote) { const a = /(?:action\w*|get_axis|get_vector)\((?:[^()]*["'])?(\w*)$/.exec(row); return a ? give(a[1], Object.keys(ACTIONS).map((name) => ({ name, put: name, back: 0, kind: 'action' }))) : none; }
  const turn = /^\s*func\s+(\w*)$/.exec(row); if (turn) return give(turn[1], TURNS.filter(([n]) => !new RegExp(`func\\s+${n}\\b`).test(code)).map(([name, a]) => ({ name, put: `${name}(${a}):\n\t`, back: 0, kind: 'does' })));
  const dot = /((?:\$"[^"]+"|\$[\w/]+|[A-Za-z_]\w*(?:\([^()]*\))?)(?:\.\w+(?:\([^()]*\))?)*)\.(\w*)$/.exec(row); if (dot) { const sort = sortOf(code, dot[1], on, things); return give(dot[2], sort ? inside(sort) : inside('Node3D')); } if (/\.\w*$/.test(row)) return none;
  const word = /(?:^|[^\w.])([A-Za-z_]\w*)$/.exec(row)?.[1]; if (!word || /(?:var|const|signal|enum|class_name|for)\s+\w*$/.test(row)) return none;
  if (/extends\s+\w*$|:\s*[A-Z]\w*$|->\s*\w*$/.test(row)) return give(word, [...Object.keys(KINDS), ...Object.keys(SORTS), 'int', 'float', 'bool', 'String', 'Array', 'Dictionary'].map((name) => ({ name, put: name, back: 0, kind: 'kind' })));
  const mine = [...code.slice(0, at - word.length).matchAll(/\b(var|const|func|signal)\s+(\w+)|\bfor\s+(\w+)|[(,]\s*(\w+)\s*(?=[:,)=])(?=[^\n]*\)[^\n]*:\s*$)/gm)].map((m): Hint => { const name = m[2] ?? m[3] ?? m[4], does = m[1] === 'func'; return { name, put: does ? `${name}()` : name, back: 0, kind: does ? 'does' : m[1] === 'signal' ? 'signal' : 'value' }; }).filter((h) => !/^_/.test(h.name));
  return give(word, [...mine, ...inside(on), ...WORDS.map((name): Hint => ({ name, put: name, back: 0, kind: 'word' })), ...Object.keys(all).map((k) => hint(k, all[k]))]);
};
