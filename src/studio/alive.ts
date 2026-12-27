import { effectOf } from '../tools/video/effects';
import { shadeMoves } from '../tools/video/shade';
import type { Fns } from '../tools/media/keys';
import { clipsHere, usesOf } from './clips';
import { walk, type Doc, type Node, type Page } from './model';
import { stirs } from './steps';
import { TIME, timed } from './time';

/* A page stays a page. It gets a timeline once something on it moves, and gives it back when nothing does any more. */

const TIMELY = /\b(?:time|wiggle|noise|random|loopOut|valueAtTime|now)\b/i;
const wander = (f?: Fns) => Object.entries(f ?? {}).filter(([, l]) => l.some((x) => !x.off && x.kind !== 'loop' && x.kind !== 'steps' && (x.kind !== 'formula' || TIMELY.test(x.text)))).map(([k]) => k);
/** Whether an effect on this layer moves by itself. */
export const flickers = (n: Node) => [...(n.nodes ?? []), ...(n.comp ?? [])].some((x) => (!x.off && !!effectOf(x.fx)?.moves) || shadeMoves(x));
/** Everything on a page that moves without points. With `off`, also what is only switched off. */
function movers(p: Page, off = false): Set<string> {
  const out = new Set<string>(); walk(p.nodes, (n) => {
    for (const x of [...(n.nodes ?? []), ...(n.comp ?? [])]) if (((off || !x.off) && effectOf(x.fx)?.moves) || shadeMoves(off ? { ...x, off: undefined } : x)) out.add(`${n.id}/${x.id}`);
    if (stirs(n)) out.add(`${n.id}/ink`); for (const k of wander(n.fns)) out.add(`${n.id}/f/${k}`);
  }); return out;
}
/** Whether anything on a page moves, or would once it is switched on again. */
export function moves(p: Page): boolean { if (movers(p, true).size) return true; let v = false; walk(p.nodes, (n) => { if (timed(n)) v = true; }); return v; }
/** Gives pages their timeline, or takes it back, after a change. A page that is only opened stays as it is, and so does a timeline that somebody asked for. */
export function lively(d: Doc, was: Doc): Doc {
  if (d.pages === was.pages) return d; const old = new Map(was.pages.map((p) => [p.id, p])), gone: string[] = []; let hit = false;
  const pages = d.pages.map((p) => {
    const o = old.get(p.id); if (!o || o === p || p.loose || o.nodes === p.nodes) return p;
    if (!p.time) { if (o.time) return p; const now = movers(p); if (!now.size) return p; const then = movers(o); if ([...now].every((k) => then.has(k))) return p; hit = true; return { ...p, time: { ...TIME, auto: true } }; }
    if (!p.time.auto || !o.time || p.time.marks?.length || p.open !== p.arrive || clipsHere(d, p).length > 1 || !moves(o) || moves(p)) return p;
    hit = true; if (p.open) gone.push(p.open); return { ...p, time: undefined, open: undefined, arrive: undefined };
  });
  if (!hit) return d; const e = { ...d, pages }, over = new Set(gone.filter((id) => !usesOf(e, id))); return over.size ? { ...e, clips: e.clips?.filter((c) => !over.has(c.id)) } : e;
}
