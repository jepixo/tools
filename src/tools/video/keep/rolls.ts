import type { ColourNode } from '../nodes';
import type { Ask, Shot } from '../fire/fires';
import type { Card } from '../fire/grid';
import { hash } from './clock';
import { Film, shelf } from './films';
import { Packer } from './pictures';

/** What decides how something runs, what only decides how it looks, and what it is made of. */
export interface Words { run: string; look: string; stuff: string }
/** Where a picture is kept, which one it is, and how it has to look. */
export interface Place { film: Film; n: number; word: string }
/** The finished pictures of all simulations of one kind, one film for each node and what it shows. */
export class Rolls {
  private films = new Map<string, Film>(); private packer?: Packer; private last = new Map<string, string>(); private dressed = new WeakMap<Film, string>(); private names = new WeakMap<Shot, number>(); private count = 0;
  constructor(private card: () => Pick<Card, 'g' | 'screen'>) {}
  nameOf(s?: Shot) { if (!s) return 0; let n = this.names.get(s); if (!n) this.names.set(s, (n = ++this.count)); return n; }
  has(layer: string, name: string) { return this.films.has(`${layer}/${name}`); }
  /** Nothing is kept of what changes with every picture that comes from outside, as footage on cloth does: nobody could say later whether it is still the same. */
  place(q: Ask, now: ColourNode[], name: string, beat: number, sig: string, frame: string, size: string, words: (q: Ask, l: ColourNode[]) => Words): Place | undefined {
    const fps = q.fps!, first = Math.ceil(q.from * fps - 1e-3), n = beat - first, of = `${q.layer}/${name}`, outside = [q.behind, ...(q.prints ?? []), ...(q.looks ?? [])].map((s) => this.nameOf(s)).join(); const was = this.last.get(of); this.last.set(of, outside); if (n < 0 || (was !== undefined && was !== outside)) return undefined;
    let film = this.films.get(of); if (!film) { this.packer ??= new Packer(this.card()); film = new Film(of, this.packer, fps); this.films.set(of, film); } const still = { ...q, moving: undefined }, all = `${frame}|${fps}|${q.from}|`, when = (m: number) => { const t = (m + first) / fps; return { q: { ...still, t }, l: q.at(t) }; }, one = q.moving ? '' : all + words(still, now).run; film.set(`${sig}|${all}`, q.moving ? (m) => { const x = when(m); return all + words(x.q, x.l).run; } : () => one);
    const look = `${size}|${outside}`, word = (l: ColourNode[]) => { const w = words(still, l); return hash(`${w.look}|${w.stuff}|${look}`); };
    if (film.graph !== q.at || this.dressed.get(film) !== look) { film.graph = q.at; this.dressed.set(film, look); const w = words(q, q.at(q.from)); film.dress(`${w.look}|${w.stuff}|${look}`, (m) => word(q.at((m + first) / fps))); }
    shelf().at(q.t - q.from, (q.till ?? q.t + 10) - q.from, true); return { film, n, word: word(now) };
  }
  show(p: Parameters<Packer['show']>[0]) { this.packer!.show(p); }
  /** What is ready to be played without any work, for a layer: rows of film time, in seconds from where it begins. */
  rows(layer: string): [number, number][] { return [...this.films].filter(([k]) => k.startsWith(`${layer}/`)).flatMap(([, f]) => f.rows); }
  /** The graphics card has forgotten everything. */
  lost() { this.films.clear(); shelf().spare(); this.packer = undefined; }
  drop() { this.films.forEach((x) => x.drop()); this.films.clear(); }
}
/** While a film plays it shows the pictures that an export has, and nothing between them. So each one is made once. Says which picture that is, or -1. */
export const beatOf = (q: Ask) => (q.how === 'live' && q.fps ? Math.floor(q.t * q.fps + 1e-3) : -1);
