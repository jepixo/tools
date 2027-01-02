import { patternOf } from '../../../studio/boards';
import { rebox } from '../../../studio/commands';
import { make, uid as mint } from '../../../studio/model';
import { newDoc } from '../../../studio/store';
import { uid } from '../../media/kit';
import { facts } from '../design';
import { inner, settled } from '../group';
import type { Asset } from '../model';
import type { ColourNode } from '../nodes';
import { bare } from '../shade';
import { gown, tunic } from './drawn';
import { drawnBy, isDrawn, isFitted, readyAs } from './nodes';
import { patternsOf, type Own } from './own';
import { drawnOut, patternsIn, type Put } from './paper';
import { READY, readyMade } from './ready';

/* Between the node graph and the canvas: a Pattern node points at a pattern that is drawn there. */

/** A pattern as a drawing of the video, with these pieces on it. */
export function patternAsset(name: string, own?: Own): { asset: Asset; page: string; put: Put } {
  const { board, page } = patternOf(name), got = own && drawnOut(own, (r, subs, called) => rebox(make.path(r, [], { name: called, fill: '#e9e2d699', stroke: '#293132', strokeW: 1.5 }), subs), mint), full = { ...page, ...(got && { nodes: got.nodes, seams: got.seams }) }, design = { doc: { ...newDoc(name, [full]), boards: [board] }, page: page.id };
  return { asset: { id: uid(), name, kind: 'image', url: '', duration: 0, w: 1000, h: 1000, design, ...(got ? facts(design) : {}) }, page: page.id, put: got?.put ?? {} };
}
/** Points the garment of a node at a pattern and says which one that is. `how` is `new`, `tunic`, `gown`, `jeans`, `jacket`, a drawing and its page, or nothing for the one it has already, or that it is cut from. */
export function pointed(l: ColourNode[], id: string, assets: Asset[], how?: string): { list: ColourNode[]; made?: Asset; asset: string; page: string } | undefined {
  const sewn = (q: ColourNode) => isDrawn(q) || isFitted(q), n = l.find((x) => x.id === id); if (!n) return undefined; const piece = n.op === 'clothcut' ? l.find((q) => q.ins?.cut && bare(q.ins.cut) === n.id && sewn(q)) : sewn(n) ? n : inner(l, n.id).find(sewn), had = n.op === 'clothcut' ? n : piece?.ins?.cut ? l.find((q) => q.id === bare(piece.ins!.cut) && q.op === 'clothcut') : undefined;
  if (!how && had?.asset) { const a = assets.find((x) => x.id === had.asset), p = a?.design && (patternsIn(a.design.doc).find((q) => q.page.id === had.say?.page) ?? patternsIn(a.design.doc)[0]); if (p) return { list: l, asset: had.asset, page: p.page.id }; }
  /* Jeans or a jacket are sewn from the pattern from then on. They begin as they are worn, so that nothing has to be sewn while one watches. */ const now = piece && isFitted(piece) ? { ...piece, v: { ...piece.v, 's.clothpiece.kind': 13, 's.clothpiece.sews': 0, 's.clothpiece.takes': 0.2 } } : piece;
  // How wide and how long they are is up to the pattern now, so a group has no dials for that any more.
  const cutBy = (r: { node: string; dial: string }) => r.node === piece!.id && /^s\.clothpiece\.(loose|long|arm|zip|cuff)$/.test(r.dial), all = now === piece ? l : l.map((x): ColourNode => (x === piece ? now! : x.face?.knobs?.some((k) => k.to.some(cutBy)) ? { ...x, face: { ...x.face, knobs: x.face.knobs.map((k) => ({ ...k, to: k.to.filter((r) => !cutBy(r)) })).filter((k) => k.to.length) } } : x));
  const write = (asset: string, say: Record<string, string>) => { if (had) return all.map((x) => (x.id === had.id ? { ...x, asset, say: { ...x.say, own: '', ...say } } : x)); if (!piece) return l; const cut: ColourNode = { id: uid(), v: {}, kind: 'shade', op: 'clothcut', ins: {}, asset, say, ...(piece.within && { within: piece.within }), ...(piece.pos && { pos: [piece.pos[0] - 230, piece.pos[1] + 90] as [number, number] }) }; return [...all.map((x) => (x.id === piece.id ? { ...x, ins: { ...x.ins, cut: cut.id } } : x)), cut]; };
  if (how?.includes('|')) { const [asset, page] = how.split('|'); return { list: write(asset, { page, put: '' }), asset, page }; }
  const many = patternsOf(assets).length + 1, m = patternAsset(`Pattern${many > 1 ? ` ${many}` : ''}`, how === 'new' ? undefined : how === 'tunic' ? tunic() : how === 'gown' ? gown() : how && how in READY ? READY[how]() : !piece ? tunic() : isFitted(piece) ? readyMade(...readyAs(settled(l), piece)) : drawnBy(l, piece)); return { list: write(m.asset.id, { page: m.page, put: Object.keys(m.put).length ? JSON.stringify(m.put) : '' }), made: m.asset, asset: m.asset.id, page: m.page };
}
