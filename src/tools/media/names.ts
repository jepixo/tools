import { renamed } from './links';

/* A thing that gets another name keeps the formulas that point at it. */
type Tell = (text: string, /** In curly brackets in the middle of a text. */ inside: boolean) => string;
/** Goes through everything a project holds and gives its formulas new words. What has none stays the very same object. */
export function retold<T>(x: T, tell: Tell): T {
  if (Array.isArray(x)) { let out: unknown[] | null = null; for (let i = 0; i < x.length; i++) { const v = x[i]; if (typeof v !== 'object' || v === null) { if (i > 64 && !out) return x; continue; } const w = retold(v, tell); if (w !== v) (out ??= [...x])[i] = w; } return (out ?? x) as T; }
  if (typeof x !== 'object' || x === null || Object.getPrototypeOf(x) !== Object.prototype) return x;
  const o = x as Record<string, unknown>; let out: Record<string, unknown> | null = null;
  for (const k in o) { const v = o[k]; let w: unknown = v; if (typeof v === 'string') { if (k === 'text' && o.kind === 'formula') w = tell(v, false); else if (k === 't' || k === 'text' || (k === 'value' && 'type' in o && 'name' in o)) w = v[0] === '=' ? tell(v, false) : v.includes('{{') ? v.replace(/\{\{([^{}]+)\}\}/g, (_, s: string) => `{{${tell(s, true)}}}`) : v; else if (k === 'if' || k === 'until' || (k === 'to' && (o.do === 'set' || o.kind === 'set'))) w = v[0] === '=' ? tell(v, false) : v; } else if (typeof v === 'object' && v !== null) w = retold(v, tell); if (w !== v) (out ??= { ...o })[k] = w; }
  return (out ?? x) as T;
}
export type Names = Map<string, string>;
/** Follows every new name between two states. `left` says whether something else still goes by the old one. */
export function follow<T>(made: T, was: Names, now: Names, skip: (inside: string) => boolean = () => false): T {
  const turned: [string, string][] = []; for (const [id, n] of now) { const o = was.get(id); if (o !== undefined && o !== n && o && n) turned.push([o, n]); } if (!turned.length) return made;
  const left = new Set([...now.values()].map((n) => n.toLowerCase())); let x = made;
  for (const [o, n] of turned) if (!left.has(o.toLowerCase()) || o.toLowerCase() === n.toLowerCase()) x = retold(x, (t, inside) => (inside && skip(t.trim()) ? t : renamed(t, o, n)));
  return x;
}
/** The same for a field, which formulas call by an @ and texts by curly brackets. */
export const followField = <T,>(x: T, was: string, name: string): T => {
  const word = /^[\p{L}_][\p{L}\p{N}_]*$/u.test(name) ? name : `'${name.replace(/'/g, "''")}'`, q = was.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), at = new RegExp(`@(?:'${q.replace(/'/g, "''")}'|${q}(?![\\p{L}\\p{N}_]))`, 'gu');
  return retold(x, (t, inside) => (inside && t.trim() === was ? name : t.replace(/\{\{\s*([^}]+?)\s*\}\}/g, (a, k: string) => (k === was ? `{{${name}}}` : a)).replace(at, () => `@${word}`)));
};
