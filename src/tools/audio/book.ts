import type { Fns } from '../media/keys';
import type { Book, Prop, Thing, V } from '../media/links';
import type { Works } from '../media/formulas';
import { follow } from '../media/names';
import { baseOf, nowOf, paramsIn, shiftOf, type Owner, type Spot } from './auto';
import type { Studio } from './studio';
import { KINDS, type Device, type Param } from './devices';
import { MASTER, endOf, type Project } from './mixer';

/** Everything a formula can find in a sound project: its tracks, clips and master with their knobs, and the plugins on them. */
const shownBy = (x: Owner, q: Param, t: number) => (baseOf(x, q.id) === undefined ? undefined : nowOf(x, q, t) * (q.scale ?? 1));
const plugs = (fx: Device[]) => { const seen = new Map<string, number>(); return fx.map((d) => { const s = KINDS[d.kind]?.name ?? d.kind, n = (seen.get(s) ?? 0) + 1; seen.set(s, n); return { d, name: n > 1 ? `${s} ${n}` : s }; }); };
/** The knobs of the plugins on something, as `fx:`, the plugin and the knob. */
export const plugProps = (fx: Device[] = []): Prop[] => plugs(fx).flatMap(({ d, name }) => (KINDS[d.kind]?.params ?? []).map((q) => ({ id: `fx:${d.id}:${q.id}`, name: `${name}: ${q.name}`, unit: q.unit, dial: true })));
/** The functions of something and of the plugins on it, by the names a book gives them. */
export const fnsOf = (x: { fns?: Fns }, fx: Device[] = []): Fns | undefined => { const own = fx.filter((d) => d.fns); return own.length ? { ...x.fns, ...Object.fromEntries(own.flatMap((d) => Object.entries(d.fns!).map(([k, l]) => [`fx:${d.id}:${k}`, l]))) } : x.fns; };
export function readPlug(fx: Device[] | undefined, id: string, t: number): V | undefined { const [, dev, k] = id.split(':'), d = fx?.find((x) => x.id === dev), q = d && KINDS[d.kind]?.params.find((x) => x.id === k); return d && q && ((d.p[k] ?? q.def) as number | undefined) !== undefined ? (d.p[k] === undefined && !d.keys?.[k] && !d.fns?.[k] ? q.def : nowOf(d, q, t)) * (q.scale ?? 1) : undefined; }
export function soundThings(p: Project, of: () => number): Thing[] {
  const one = (x: Owner & { fx: Device[] }, id: string, name: string, kind: string, own: () => number, where?: Thing['where'], more: Record<string, [string, () => V]> = {}): Thing => ({ id, name, kind, where,
    props: () => [...paramsIn(p, x).map((q) => ({ id: q.id, name: q.name, unit: q.unit, dial: true })), ...plugProps(x.fx), ...Object.entries(more).map(([k, [n]]) => ({ id: k, name: n }))],
    read: (k) => { if (k.startsWith('fx:')) return readPlug(x.fx, k, own()); if (more[k]) return more[k][1](); const q = paramsIn(p, x).find((y) => y.id === k); return q && shownBy(x, q, own()); }, main: 'gain', fns: () => fnsOf(x, x.fx) });
  return [...p.tracks.flatMap((k) => [one(k.inst ? { ...k, fx: [...k.inst, ...k.fx] } : k, k.id, k.name, 'track', of), ...k.clips.map((c) => one(c, c.id, c.name, 'sound', () => of() - shiftOf(c), { id: k.id, name: k.name }, { start: ['Start', () => c.start], end: ['End', () => endOf(c)], len: ['Length', () => c.to - c.from], playing: ['Is playing', () => of() >= c.start && of() < endOf(c)] }))]), one(p.master, MASTER, 'Master', 'master', of)];
}
/** Formulas follow a track or a clip that got another name. */
const names = (p: Project) => new Map(p.tracks.flatMap((k) => [[k.id, k.name] as const, ...k.clips.map((c) => [c.id, c.name] as const)]));
export const renamedSound = (made: Project, was: Project) => (made.tracks === was.tracks ? made : follow(made, names(was), names(made)));
/** Where a knob is, from the names a book gives to things and their knobs. */
export const spotOf = (t: Thing, id: string): [Spot, string] => { const [fx, dev, k] = id.split(':'); return fx === 'fx' ? [{ home: t.id, dev }, k] : [{ home: t.id }, id]; };
export const soundWorks = (s: Pick<Studio, 'setFns' | 'pick'>): Works => ({ setFns: (t, id, l, tag) => { const [at, k] = spotOf(t, id); s.setFns(at, k, l, tag); }, go: (t) => { if (t.kind === 'track') s.pick(t.id, ''); else if (t.where) s.pick(t.where.id, t.id); } });
/** What was made for a project last, for a few moments of it. */
export const shelf = <P extends object>(by: Book['by'], make: (p: P, t: number) => Omit<Book, 'things' | 'at' | 'time' | 'of' | 'by'> & { things: (of: () => number) => Thing[] }) => {
  const had = new WeakMap<P, Map<number, Book>>(); return function open(p: P, t: number): Book {
    let m = had.get(p); if (!m) had.set(p, (m = new Map())); let b = m.get(t); if (b) return b; if (m.size > 7) m.delete(m.keys().next().value!);
    let list: Thing[] | undefined; const { things, ...x } = make(p, t); b = { ...x, time: t, of: p, by, things: () => (list ??= things(() => t)), at: (n) => open(p, n) }; m.set(t, b); return b;
  };
};
export const audioBook = shelf('audio', (p: Project) => ({ fields: [], sheet: () => undefined, things: (of) => soundThings(p, of) }));
