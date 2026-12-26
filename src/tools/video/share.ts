import { easel, type Asset, type Project } from './model';
import type { Doc } from '../../studio/model';
import { poseDoc } from '../../studio/time';
import { apply, under, type Op } from '../media/merge';
import { stripOf } from './assets';
import { others } from './drawing';
import { drawnIn, keptOf, missing, openVideo, type Drawn, type Kept } from './keep';
import { holds, usedIn } from './lines';
import type { Reels } from './sound';

/* Takes the changes that others make to the library of a video into the one that is here. The project itself is plain data and needs none of this. */

const touches = (ops: Op[]) => ops.some((o) => o.p[0] === 'assets' || o.p[0] === 'designs');
export class Library {
  /** Everything that was in the library since the project was opened, as undoing can bring any of it back. */ private had = new Map<string, Asset>(); private pics = new Map<string, File>();
  constructor(private reels: Reels, private more: (id: string, patch: Partial<Asset>) => void) {}
  reset() { this.had.clear(); this.pics.clear(); }
  private next(l: Asset[], ops: Op[]) { const kept = keptOf(l, this.reels).assets, drawn = drawnIn(l); return { kept, drawn, assets: apply<Kept[]>(kept, under(ops, 'assets')), designs: apply<Drawn[]>(drawn, under(ops, 'designs')) }; }

  /** Reads the files of what is new. */
  async ready(l: Asset[], ops: Op[], files: Map<string, File>) {
    if (!touches(ops)) return; for (const a of l) if (!missing.has(a)) this.had.set(a.id, a); for (const [k, f] of files) if (k.startsWith('~pic/')) this.pics.set(k, f);
    const { drawn, assets, designs } = this.next(l, ops);
    if (designs.length) {
      const { revive, open } = await import('./design'), is = new Set(designs.flatMap((d) => d.pictures.map((p) => p.id))), was = new Map(drawn.map((d) => [d.id, d]));
      for (const d of drawn) for (const p of easel.pictures!(d.doc)) if (!is.has(p.id) && !this.pics.has(`~pic/${p.id}`)) await p.get().then((b) => this.pics.set(`~pic/${p.id}`, new File([b], p.name, { type: b.type }))).catch((e) => console.warn(e));
      for (const d of designs) { const old = was.get(d.id); if (old === d) continue; for (const p of d.pictures) { const f = this.pics.get(`~pic/${p.id}`); if (f) await revive(p, f).catch((e) => console.warn(e)); } if (!old) await Promise.race([open(d.doc), new Promise((ok) => setTimeout(ok, 3000))]).catch((e) => console.warn(e)); }
    }
    const here = new Set(l.flatMap((a) => (missing.has(a) ? [] : [a.id])));
    for (const k of assets) {
      if (here.has(k.id) || this.had.has(k.id)) continue;
      try { const got = await openVideo({ v: 1, project: { clips: [], texts: [], audios: [] } as unknown as Project, shaped: false, assets: k.design ? [] : [k], stills: [], at: 0 }, files, () => undefined); for (const [id, b] of got.made) this.reels.learn(id, b); for (const a of got.assets) this.had.set(a.id, a); } catch (e) { console.warn(e); }
      const doc = k.design && designs.find((d) => d.id === k.design!.doc)?.doc; if (k.design && doc) { const { how: _, design, ...rest } = k; this.had.set(k.id, { ...rest, url: '', design: { doc, page: design!.page } }); }
      const a = this.had.get(k.id); if (a && a.kind !== 'audio') void stripOf(a).then((strip) => { const now = this.had.get(a.id); if (now) this.had.set(a.id, { ...now, strip }); this.more(a.id, { strip }); }).catch((e) => console.warn(e));
    }
  }
  /** The library with the changes in it. Whatever they do not touch stays the very same. */
  put(l: Asset[], ops: Op[]): Asset[] {
    if (!touches(ops)) return l; const { kept, drawn, assets, designs } = this.next(l, ops), was = new Map(kept.map((k) => [k.id, k])), old = new Map(l.map((a) => [a.id, a])), raw = new Map(l.flatMap((a) => (a.design ? [[a.design.doc.id, a.design.doc]] : []))), before = new Map(drawn.map((d) => [d.id, d.doc]));
    const docs = new Map(designs.map((d): [string, Doc] => { const had = raw.get(d.id); if (had && before.get(d.id) === d.doc) return [d.id, had]; const doc = poseDoc(d.doc); others.mine(doc); return [d.id, doc]; }));
    return assets.map((k) => {
      const a = old.get(k.id), gone = !!a && missing.has(a), base = gone || !a ? this.had.get(k.id) ?? a : a, doc = k.design && docs.get(k.design.doc); if (a && !gone && was.get(k.id) === k && (!k.design || doc === a.design?.doc)) return a;
      const { how: _, design, ...rest } = k, o: Asset = { ...rest, url: base?.url ?? '', ...(base?.file && { file: base.file }), ...(base?.strip && { strip: base.strip }), ...(base?.deep && { deep: base.deep }), ...(base?.moving && { moving: base.moving }), ...(design && doc && { design: { doc, page: design.page } }) };
      if (design ? !doc : !base || (base === a && gone)) missing.set(o, k); return o;
    });
  }
}

/** A timeline that has itself inside. */
const round = (p: Project) => !!p.lines?.some((l) => [...usedIn(l.project)].some((k) => holds(p.lines!, k, l.id)));
/** Timelines that are used although they are gone. */
const lost = (now: Project, was: Project) => { const is = new Set(now.lines?.map((l) => l.id)), had = (was.lines ?? []).filter((l) => !is.has(l.id)).map((l) => l.id); if (!had.length) return false; const used = new Set([now, ...(now.lines ?? []).map((l) => l.project)].flatMap((p) => [...usedIn(p)])); return had.some((id) => used.has(id)); };
/** Strips that show a timeline nobody has. */
const empty = (now: Project, was: Project, assets: { id: string }[]) => { const all = (p: Project) => new Set([p, ...(p.lines ?? []).map((l) => l.project)].flatMap((q) => [...usedIn(q)])), is = new Set([...assets.map((a) => a.id), ...(now.lines ?? []).map((l) => l.id)]), had = all(was); return [...all(now)].some((id) => !is.has(id) && !had.has(id)); };
/** Whether what two people did at once can stand together. */
export function fits(was: unknown, now: unknown) { const a = was as { project: Project }, b = now as { project: Project; assets: { id: string }[] }; return a.project === b.project || !(round(b.project) || lost(b.project, a.project) || empty(b.project, a.project, b.assets)); }
