import fs from 'node:fs';
import { type Page } from '@playwright/test';
import { type File } from './designs';
import { enter, expect } from './kit';

/* A file made before canvases had sewing patterns (version 0.2.6). It has every kind of shape, texts, a sketchboard, a written document, a spreadsheet and slides.
   Whatever is added to drawings later: a file like this one is read, changed back and saved without a letter of difference. */
export const OLD = fs.readFileSync(new URL('./old/shapes.json', import.meta.url), 'utf8');
/** The document as a project file of one of the studios. */
export const oldFile = (mode: string): File => { const doc = JSON.parse(OLD) as { id: string; name: string }, text = Buffer.from(JSON.stringify({ meta: { kind: 'image', mode, name: doc.name, changed: 1 }, body: JSON.stringify({ v: 1, designs: [{ id: doc.id, doc, pictures: [] }] }), files: [], sizes: [] })), size = Buffer.alloc(4); size.writeUInt32BE(text.length); return { name: 'old.jpxo', b: Buffer.concat([Buffer.from('JPXO project 1\n'), size, text]) }; };
export const openOld = async (page: Page, mode: string) => { await enter(page, `${mode}-studio`); const f = oldFile(mode); await page.locator('.ms input[type=file]').first().setInputFiles({ name: f.name, mimeType: '', buffer: f.b }); await expect(page.locator('.im-boards button[role=tab]')).toHaveCount(5); await page.waitForTimeout(500); };
