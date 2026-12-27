import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNull, PDFNumber, PDFPage, PDFPageLeaf, PDFPageTree, PDFRawStream, PDFRef, PDFStream, PDFString, type PDFObject } from 'pdf-lib';

/*
 * Pages of one PDF put into another with what belongs to them: form fields stay fields, bookmarks and links still lead to their pages.
 * Nothing of a page that is left out comes along, so what someone removes is gone from the file and not just out of sight.
 */
const N = (s: string) => PDFName.of(s);
const DEST = N('Dest'), KIDS = N('Kids'), PARENT = N('Parent'), FIELDS = N('Fields'), FT = N('FT'), T = N('T'), TITLE = N('Title');
/** They speak of a map of the whole file, or of a signature that no longer holds. */
const DROPPED = new Set(['StructParents', 'StructParent']);
const INHERITED = ['Resources', 'MediaBox', 'CropBox', 'Rotate'];
const textIn = (o?: PDFObject) => (o instanceof PDFString || o instanceof PDFHexString ? o.decodeText() : undefined);

interface Names { get(o: PDFObject): PDFArray | undefined }
const NAMES = new WeakMap<PDFDocument, Names>();
/** Places in the file that go by a name, in either of the two ways a PDF keeps them. */
function namesIn(src: PDFDocument): Names {
  const had = NAMES.get(src); if (had) return had;
  const c = src.context, found = new Map<string, PDFObject>(), old = c.lookup(src.catalog.get(N('Dests'))), top = c.lookup(src.catalog.get(N('Names')));
  if (old instanceof PDFDict) for (const [k, v] of old.entries()) found.set(k.decodeText(), v);
  const tree = [top instanceof PDFDict ? c.lookup(top.get(N('Dests'))) : undefined], been = new Set<PDFObject>();
  while (tree.length) { const d = tree.pop(); if (!(d instanceof PDFDict) || been.has(d)) continue; been.add(d); const kids = c.lookup(d.get(KIDS)), list = c.lookup(d.get(N('Names'))); if (kids instanceof PDFArray) for (const k of kids.asArray()) tree.push(c.lookup(k)); if (list instanceof PDFArray) for (let i = 0; i + 1 < list.size(); i += 2) { const name = textIn(c.lookup(list.get(i))); if (name !== undefined) found.set(name, list.get(i + 1)); } }
  const names: Names = { get(o) { let v = c.lookup(o); if (v instanceof PDFName) v = c.lookup(found.get(v.decodeText())); else { const s = textIn(v); if (s !== undefined) v = c.lookup(found.get(s)); } if (v instanceof PDFDict) v = c.lookup(v.get(N('D'))); return v instanceof PDFArray ? v : undefined; } };
  NAMES.set(src, names); return names;
}

/** Puts pages of `src` at the disposal of `out`, in the order asked for; a page can come more than once. The caller adds them. */
export function lift(out: PDFDocument, src: PDFDocument, picks: number[]): PDFPage[] {
  const from = src.context, to = out.context, pages = src.getPages(), pageAt = new Map(pages.map((p, i) => [p.ref.tag, i])), names = namesIn(src);
  const made: PDFPage[] = [], first = new Map<string, PDFRef>(), seen = new Map<string, PDFRef>(), form = from.lookup(src.catalog.get(N('AcroForm')));

  // The second copy of a page comes in a round of its own, so that its fields do not get mixed up with those of the first.
  const rounds: number[][] = [], times = new Map<number, number>(); picks.forEach((p, at) => { const n = times.get(p) ?? 0; times.set(p, n + 1); (rounds[n] ??= []).push(at); });
  const annotsOf = (leaf: PDFPageLeaf) => { const a = from.lookup(leaf.get(N('Annots'))); return a instanceof PDFArray ? a.asArray() : []; };

  for (const round of rounds) {
    const now = new Map(first); for (const at of round) { const ref = to.nextRef(), tag = pages[picks[at]].ref.tag; now.set(tag, ref); if (!first.has(tag)) first.set(tag, ref); }
    // What hangs on these pages: their annotations, and the fields above those that are parts of a form.
    const own = new Set<string>(), nodes = new Set<string>(), tops = new Set<string>(), mine = new Map<string, PDFRef>();
    for (const at of round) for (const a of annotsOf(pages[picks[at]].node)) {
      if (!(a instanceof PDFRef)) continue; own.add(a.tag); const d = from.lookup(a); if (!(d instanceof PDFDict) || d.get(N('Subtype')) !== N('Widget')) continue;
      let ref = a, dict: PDFDict = d; nodes.add(ref.tag);
      for (;;) { const up = dict.get(PARENT), above = from.lookup(up); if (!(up instanceof PDFRef) || !(above instanceof PDFDict) || above instanceof PDFPageLeaf || nodes.has(up.tag)) { if (!(up instanceof PDFRef && nodes.has(up.tag))) tops.add(ref.tag); break; } ref = up; dict = above; nodes.add(ref.tag); own.add(ref.tag); }
    }

    const queue: [PDFRef, PDFObject, string][] = [];
    const copy = (o: PDFObject | undefined, tag = ''): PDFObject => {
      if (o instanceof PDFRef) {
        if (pageAt.has(o.tag)) return now.get(o.tag) ?? PDFNull;
        const kept = own.has(o.tag) ? mine : seen, had = kept.get(o.tag); if (had) return had;
        const target = from.lookup(o); if (!target || target instanceof PDFPageLeaf || target instanceof PDFPageTree) return PDFNull;
        const ref = to.nextRef(); kept.set(o.tag, ref); queue.push([ref, target, o.tag]); return ref;
      }
      if (o instanceof PDFStream) { const dict = copy(o.dict) as PDFDict; dict.delete(N('Length')); return PDFRawStream.of(dict, o instanceof PDFRawStream ? o.contents : o.getContents()); }
      if (o instanceof PDFDict) {
        const d = PDFDict.withContext(to), field = nodes.has(tag), signed = from.lookup(o.get(FT)) === N('Sig'), goes = o.get(N('S')) === N('GoTo') || o.get(N('Subtype')) === N('Link');
        for (const [k, v] of o.entries()) {
          const key = k.decodeText(); if (DROPPED.has(key) || (signed && key === 'V')) continue;
          if (field && k === KIDS) { const kids = from.lookup(v); d.set(k, to.obj((kids instanceof PDFArray ? kids.asArray() : []).filter((x) => x instanceof PDFRef && nodes.has(x.tag)).map((x) => copy(x)))); continue; }
          const place = goes && (k === DEST || key === 'D') ? names.get(v) : undefined; d.set(k, copy(place ?? v));
        }
        return d;
      }
      if (o instanceof PDFArray) { const a = PDFArray.withContext(to); for (const x of o.asArray()) a.push(copy(x)); return a; }
      return o ?? PDFNull;
    };
    const drain = () => { for (let i = 0; i < queue.length; i++) { const [ref, o, tag] = queue[i]; to.assign(ref, copy(o, tag)); } queue.length = 0; };

    for (const at of round) {
      const { node, ref: was } = pages[picks[at]], leaf = PDFPageLeaf.withContextAndParent(to, to.nextRef());
      for (const [k, v] of node.entries()) if (k !== PARENT && !DROPPED.has(k.decodeText())) leaf.set(k, copy(v));
      for (const key of INHERITED) if (!node.get(N(key))) { const v = node.getInheritableAttribute(N(key)); if (v) leaf.set(N(key), copy(v)); }
      leaf.delete(PARENT); const ref = now.get(was.tag)!; to.assign(ref, leaf); made[at] = PDFPage.of(leaf, ref, out);
    }
    drain();

    if (form instanceof PDFDict && tops.size) {
      let into = to.lookup(out.catalog.get(N('AcroForm'))) as PDFDict | undefined; if (!into) { into = to.obj({ Fields: [] }) as PDFDict; out.catalog.set(N('AcroForm'), to.register(into)); }
      const list = to.lookup(into.get(FIELDS), PDFArray), taken = new Set(list.asArray().map((f) => textIn(to.lookup((to.lookup(f) as PDFDict).get(T))))), look = form.get(N('DA')), side = form.get(N('Q')), all = from.lookup(form.get(FIELDS));
      const order = all instanceof PDFArray ? all.asArray().filter((f): f is PDFRef => f instanceof PDFRef && tops.has(f.tag)) : [];
      for (const f of order) {
        const ref = copy(f) as PDFRef; drain(); const d = to.lookup(ref) as PDFDict, name = textIn(to.lookup(d.get(T))) ?? '';
        // Two fields of one name would be one field with one value.
        if (taken.has(name)) { let n = 2; while (taken.has(`${name} ${n}`)) n++; d.set(T, PDFHexString.fromText(`${name} ${n}`)); taken.add(`${name} ${n}`); } else taken.add(name);
        if (look && !d.get(N('DA'))) d.set(N('DA'), copy(look)); if (side && !d.get(N('Q'))) d.set(N('Q'), copy(side));
        list.push(ref);
      }
      const fonts = from.lookup(form.get(N('DR'))); if (!into.get(N('DR'))) { if (fonts) into.set(N('DR'), copy(fonts)); }
      else if (fonts instanceof PDFDict) { const dr = to.lookup(into.get(N('DR'))) as PDFDict; for (const [kind, v] of fonts.entries()) { const theirs = from.lookup(v), ours = to.lookup(dr.get(kind)); if (!ours) dr.set(kind, copy(v)); else if (theirs instanceof PDFDict && ours instanceof PDFDict) for (const [n, x] of theirs.entries()) if (!ours.get(n)) ours.set(n, copy(x)); } }
      if (look && !into.get(N('DA'))) into.set(N('DA'), copy(look)); const redraw = form.get(N('NeedAppearances')); if (redraw && String(redraw) === 'true') into.set(N('NeedAppearances'), redraw);
      drain();
    }
    if (round === rounds[0]) { marks(out, src, picks.length === pages.length, (d) => { const at = d.get(0); return at instanceof PDFRef && first.has(at.tag) ? (copy(d) as PDFArray) : undefined; }, (o) => copy(o), names); drain(); }
  }
  for (const [get, set] of [['getTitle', 'setTitle'], ['getAuthor', 'setAuthor'], ['getSubject', 'setSubject']] as const) try { const v = src[get](); if (v && !out[get]()) out[set](v); } catch { /* a title that cannot be read is left out */ }
  return made;
}

interface Mark { dict: PDFDict; dest?: PDFArray; act?: PDFObject; shut: boolean; kids: Mark[] }
/** The bookmarks whose pages came along, below what `out` has already. One without its page stays only as a heading for others. */
function marks(out: PDFDocument, src: PDFDocument, everything: boolean, dest: (d: PDFArray) => PDFArray | undefined, copy: (o: PDFObject) => PDFObject, names: Names) {
  const from = src.context, to = out.context, root = from.lookup(src.catalog.get(N('Outlines'))); if (!(root instanceof PDFDict)) return;
  const been = new Set<PDFObject>();
  const read = (above: PDFDict, depth: number): Mark[] => {
    const list: Mark[] = []; if (depth > 60) return list;
    for (let d = from.lookup(above.get(N('First'))); d instanceof PDFDict && !been.has(d); d = from.lookup(d.get(N('Next')))) {
      been.add(d); const kids = read(d, depth + 1), a = from.lookup(d.get(N('A'))), goes = a instanceof PDFDict && a.get(N('S')) === N('GoTo'), place = d.get(DEST) ?? (goes ? (a as PDFDict).get(N('D')) : undefined), at = place && names.get(place), mine = at && dest(at), count = from.lookup(d.get(N('Count')));
      if (mine || kids.length || (a && !goes) || (everything && !place)) list.push({ dict: d, dest: mine, act: a && !goes ? d.get(N('A')) : undefined, shut: count instanceof PDFNumber && count.asNumber() < 0, kids });
    }
    return list;
  };
  const list = read(root, 0); if (!list.length) return;
  let top = to.lookup(out.catalog.get(N('Outlines'))) as PDFDict | undefined, ref = out.catalog.get(N('Outlines')) as PDFRef;
  if (!top) { top = to.obj({ Type: 'Outlines', Count: 0 }) as PDFDict; ref = to.register(top); out.catalog.set(N('Outlines'), ref); }
  /** Hangs marks below another one and says how many of them show. */
  const hang = (above: PDFDict, at: PDFRef, some: Mark[]): number => {
    let shown = 0, last = above.get(N('Last')) as PDFRef | undefined;
    for (const m of some) {
      const d = to.obj({}) as PDFDict, r = to.register(d), name = m.dict.get(TITLE); d.set(TITLE, name ? copy(from.lookup(name)!) : PDFHexString.fromText('')); d.set(PARENT, at);
      if (m.dest) d.set(DEST, m.dest); if (m.act) d.set(N('A'), copy(m.act)); for (const k of ['C', 'F']) { const v = m.dict.get(N(k)); if (v) d.set(N(k), copy(v)); }
      if (last) { (to.lookup(last) as PDFDict).set(N('Next'), r); d.set(N('Prev'), last); } else above.set(N('First'), r); above.set(N('Last'), r); last = r; shown++;
      if (m.kids.length) { const n = hang(d, r, m.kids); d.set(N('Count'), PDFNumber.of(m.shut ? -n : n)); if (!m.shut) shown += n; }
    }
    return shown;
  };
  const more = hang(top, ref, list); top.set(N('Count'), PDFNumber.of(((to.lookup(top.get(N('Count'))) as PDFNumber | undefined)?.asNumber() ?? 0) + more));
}
