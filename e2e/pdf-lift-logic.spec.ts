// Pages taken from one PDF to another keep their form fields, bookmarks and links, and leave nothing of the others behind.
import { expect, test } from '@playwright/test';
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFNumber, PDFRef, PDFString, StandardFonts } from 'pdf-lib';
import { lift } from '../src/tools/pdf/lift';

const N = PDFName.of.bind(PDFName);
/** A form of four pages: a field on each, one that stands on pages 1 and 3, buttons to choose from, bookmarks in two steps, and links. */
async function form(title = 'Form') {
  const d = await PDFDocument.create(), font = await d.embedFont(StandardFonts.Helvetica), f = d.getForm(), c = d.context; d.setTitle(title);
  const pages = [0, 1, 2, 3].map((i) => { const p = d.addPage([300, 400]); p.drawText(`${title} page ${i + 1} SECRET${i + 1}`, { x: 20, y: 350, size: 12, font }); return p; });
  pages.forEach((p, i) => { const t = f.createTextField(`person.name${i + 1}`); t.setText(`value ${i + 1}`); t.addToPage(p, { x: 20, y: 300, width: 100, height: 20 }); });
  const both = f.createTextField('both'); both.setText('twice'); both.addToPage(pages[0], { x: 20, y: 250, width: 90, height: 20 }); both.addToPage(pages[2], { x: 20, y: 250, width: 90, height: 20 });
  const r = f.createRadioGroup('pick'); r.addOptionToPage('a', pages[1], { x: 20, y: 200, width: 15, height: 15 }); r.addOptionToPage('b', pages[1], { x: 50, y: 200, width: 15, height: 15 }); r.select('b');
  const place = (i: number) => c.obj([pages[i].ref, 'Fit']), root = c.obj({ Type: 'Outlines', Count: 4 }) as PDFDict, rootRef = c.register(root); d.catalog.set(N('Outlines'), rootRef);
  // One, with Two and Three below it; Four by a name; the site.
  const marks = [['One', { Dest: place(0) }], ['Four', { A: { S: 'GoTo', D: PDFString.of('end') } }], ['Site', { A: { S: 'URI', URI: PDFString.of('https://jepixo.com') } }]].map(([t, o]) => { const m = c.obj({ Parent: rootRef, ...(o as object) }) as PDFDict; m.set(N('Title'), PDFHexString.fromText(t as string)); return c.register(m); });
  const kids = [1, 2].map((i) => { const m = c.obj({ Parent: marks[0], Dest: place(i) }) as PDFDict; m.set(N('Title'), PDFHexString.fromText(['', 'Two', 'Three ✓'][i])); return c.register(m); });
  const chain = (list: PDFRef[], above: PDFDict) => { above.set(N('First'), list[0]); above.set(N('Last'), list.at(-1)!); list.forEach((x, i) => { const m = c.lookup(x) as PDFDict; if (i) m.set(N('Prev'), list[i - 1]); if (list[i + 1]) m.set(N('Next'), list[i + 1]); }); }; chain(marks, root); chain(kids, c.lookup(marks[0]) as PDFDict); (c.lookup(marks[0]) as PDFDict).set(N('Count'), PDFNumber.of(2));
  d.catalog.set(N('Names'), c.obj({ Dests: { Kids: [c.register(c.obj({ Names: [PDFString.of('end'), { D: place(3) }] }))] } }));
  pages[0].node.addAnnot(c.register(c.obj({ Type: 'Annot', Subtype: 'Link', Rect: [0, 0, 50, 50], Dest: PDFString.of('end') }))); pages[0].node.addAnnot(c.register(c.obj({ Type: 'Annot', Subtype: 'Link', Rect: [0, 60, 50, 90], A: { S: 'GoTo', D: place(1) } })));
  return PDFDocument.load(await d.save());
}
const make = async (...parts: [PDFDocument, number[]][]) => { const out = await PDFDocument.create(); for (const [src, picks] of parts) lift(out, src, picks).forEach((p) => out.addPage(p)); const bytes = await out.save(); return { doc: await PDFDocument.load(bytes), bytes }; };
/** The bookmarks as "Title>page", with those below in brackets, checked along the way. */
function tree(d: PDFDocument) {
  const c = d.context, at = new Map(d.getPages().map((p, i) => [p.ref.tag, i + 1])), root = c.lookup(d.catalog.get(N('Outlines'))) as PDFDict | undefined; if (!root) return '';
  const read = (above: PDFDict): string => { const out: string[] = []; let before: unknown; for (let ref = above.get(N('First')) as PDFRef | undefined; ref;) { const m = c.lookup(ref) as PDFDict; expect(m.get(N('Prev'))).toBe(before); const dest = c.lookup(m.get(N('Dest'))) as PDFArray | undefined, kids = m.get(N('First')) ? `(${read(m)})` : ''; out.push(`${(c.lookup(m.get(N('Title'))) as PDFHexString).decodeText()}${dest ? `>${at.get((dest.get(0) as PDFRef).tag)}` : ''}${m.get(N('A')) ? '*' : ''}${kids}`); before = ref; const next = m.get(N('Next')) as PDFRef | undefined; if (!next) expect(above.get(N('Last'))).toBe(ref); ref = next; } return out.join(' '); };
  return read(root);
}
const fields = (d: PDFDocument) => d.getForm().getFields().map((f) => `${f.getName()}:${f.acroField.getWidgets().length}`).sort();
const plain = (d: PDFDocument) => d.context.enumerateIndirectObjects().map(([, o]) => { try { return String(o); } catch { return ''; } }).join('\n');
/** Everything written in the page streams, unpacked. */
const written = async (d: PDFDocument) => { const { decodePDFRawStream, PDFRawStream } = await import('pdf-lib'); return d.context.enumerateIndirectObjects().map(([, o]) => { if (!(o instanceof PDFRawStream)) return ''; try { return Buffer.from(decodePDFRawStream(o).decode()).toString('latin1'); } catch { return ''; } }).join('\n').replace(/<([0-9A-F]+)>/g, (_, h) => Buffer.from(h, 'hex').toString('latin1')); };

test('all pages: every field, bookmark and link', async () => {
  const { doc } = await make([await form(), [0, 1, 2, 3]]);
  expect(fields(doc)).toEqual(['both:2', 'person.name1:1', 'person.name2:1', 'person.name3:1', 'person.name4:1', 'pick:2']); expect(doc.getForm().getTextField('person.name3').getText()).toBe('value 3'); expect(doc.getForm().getRadioGroup('pick').getSelected()).toBe('b'); expect(doc.getTitle()).toBe('Form');
  expect(tree(doc)).toBe('One>1(Two>2 Three ✓>3) Four>4 Site*'); const links = doc.getPage(0).node.Annots()!.asArray().map((a) => doc.context.lookup(a) as PDFDict).filter((a) => a.get(N('Subtype')) === N('Link')); const goes = (a: PDFDict) => (doc.context.lookup(a.get(N('Dest')) ?? (doc.context.lookup(a.get(N('A'))) as PDFDict).get(N('D'))) as PDFArray).get(0); expect(goes(links[0])).toBe(doc.getPage(3).ref); expect(goes(links[1])).toBe(doc.getPage(1).ref);
  doc.getForm().getTextField('both').setText('new'); doc.getForm().flatten(); await doc.save();
});
test('what is left out is gone, down to the last word', async () => {
  const { doc } = await make([await form(), [2, 0]]); expect(fields(doc)).toEqual(['both:2', 'person.name1:1', 'person.name3:1']); expect(tree(doc)).toBe('One>2(Three ✓>1) Site*');
  const text = await written(doc); expect(text).toContain('SECRET1'); expect(text).toContain('SECRET3'); for (const gone of ['SECRET2', 'SECRET4', 'value 2', 'value 4']) { expect(text, gone).not.toContain(gone); expect(plain(doc), gone).not.toContain(gone); }
  const one = await make([await form(), [1]]); expect(fields(one.doc)).toEqual(['person.name2:1', 'pick:2']); expect(tree(one.doc)).toBe('One(Two>1) Site*'); expect(one.doc.getPageCount()).toBe(1); expect(plain(one.doc)).not.toContain('twice');
});
test('a page twice gets fields of its own, and shares what is heavy', async () => {
  const src = await form(), { doc, bytes } = await make([src, [0, 0, 1, 2, 0]]); expect(fields(doc)).toEqual(['both 2:1', 'both 3:1', 'both:2', 'person 2.name1:1', 'person 3.name1:1', 'person.name1:1', 'person.name2:1', 'person.name3:1', 'pick:2']);
  doc.getForm().getTextField('both').setText('A'); expect(doc.getForm().getTextField('both 2').getText()).toBe('twice'); const once = (await make([src, [0, 1, 2]])).bytes; expect(bytes.length).toBeLessThan(once.length * 1.8); expect(tree(doc)).toBe('One>1(Two>3 Three ✓>4) Site*');
});
test('two forms with the same names become one file with both', async () => {
  const { doc } = await make([await form('A'), [0, 1, 2, 3]], [await form('B'), [0, 1, 2, 3]]); expect(fields(doc)).toHaveLength(12); expect(fields(doc)).toContain('person 2.name4:1'); expect(tree(doc)).toBe('One>1(Two>2 Three ✓>3) Four>4 Site* One>5(Two>6 Three ✓>7) Four>8 Site*'); expect(doc.getTitle()).toBe('A');
  const root = doc.context.lookup(doc.catalog.get(N('Outlines'))) as PDFDict; expect((root.get(N('Count')) as PDFNumber).asNumber()).toBe(10);
});
test('a plain PDF stays plain', async () => { const d = await PDFDocument.create(); d.addPage([100, 100]); d.addPage(); const { doc } = await make([await PDFDocument.load(await d.save()), [1, 0]]); expect(doc.catalog.get(N('AcroForm'))).toBeUndefined(); expect(doc.catalog.get(N('Outlines'))).toBeUndefined(); expect(doc.getPage(1).getWidth()).toBe(100); });
test('size and turn that a page has from above come along', async () => { const d = await PDFDocument.create(), p = d.addPage([200, 300]); d.addPage([200, 300]); const c = d.context, top = d.catalog.Pages(); top.set(N('MediaBox'), c.obj([0, 0, 500, 700])); top.set(N('Rotate'), PDFNumber.of(90)); p.node.delete(N('MediaBox')); const { doc } = await make([await PDFDocument.load(await d.save()), [0]]); expect([doc.getPage(0).getWidth(), doc.getPage(0).getRotation().angle]).toEqual([500, 90]); });
test('a thousand pages with bookmarks, in good time', async () => {
  const d = await PDFDocument.create(), c = d.context; for (let i = 0; i < 1000; i++) d.addPage([100, 100]).drawText(`${i}`, { x: 5, y: 5, size: 8 }); const root = c.obj({ Type: 'Outlines' }) as PDFDict, refs = d.getPages().map((p, i) => { const m = c.obj({ Dest: [p.ref, 'Fit'] }) as PDFDict; m.set(N('Title'), PDFHexString.fromText(`m${i}`)); return c.register(m); }); refs.forEach((r, i) => { if (refs[i + 1]) (c.lookup(r) as PDFDict).set(N('Next'), refs[i + 1]); if (i) (c.lookup(r) as PDFDict).set(N('Prev'), refs[i - 1]); }); root.set(N('First'), refs[0]); root.set(N('Last'), refs.at(-1)!); d.catalog.set(N('Outlines'), c.register(root));
  const src = await PDFDocument.load(await d.save()), t = performance.now(), { doc } = await make([src, Array.from({ length: 1000 }, (_, i) => 999 - i)]); expect(tree(doc).startsWith('m0>1000 m1>999')).toBe(true); expect(performance.now() - t).toBeLessThan(15_000);
});
