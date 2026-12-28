import fs from 'node:fs/promises';
import { type Page } from '@playwright/test';
import { got } from './files';
import { file } from '../fixtures';
import { enter, expect } from './kit';

/* What the tests of the design studios share: projects as files, and a studio with nothing kept. */
export interface File { name: string; b: Buffer }
export const inside = (b: Buffer) => { expect(b.subarray(0, 15).toString()).toBe('JPXO project 1\n'); const n = b.readUInt32BE(15), h = JSON.parse(b.subarray(19, 19 + n).toString('utf8')); let from = 19 + n; const parts: Buffer[] = h.sizes.map((s: number) => b.subarray(from, (from += s))); expect(from).toBe(b.length); return { meta: h.meta, design: JSON.parse(h.body).designs[0], files: new Map<string, Buffer>(h.files.map((f: any) => [f.id, parts[f.at]])), parts }; };
export const design = (page: Page, ...files: { name: string; b: Buffer }[]) => page.locator('.ms input[type=file]').first().setInputFiles(files.map((f) => ({ name: f.name, mimeType: '', buffer: f.b })));
/** The project as a file, from the menu. */
export const asFile = async (page: Page) => { await page.locator('.im-menu').click(); await page.getByRole('button', { name: 'Save the project as a file' }).click(); };
export const keep = async (page: Page): Promise<File> => { const [d] = await Promise.all([page.waitForEvent('download'), asFile(page)]), { bytes: b } = await got(d); return { name: d.suggestedFilename(), b }; };
/** A design with one picture on it, saved. */
export const drawn = async (page: Page, slug = 'image-studio') => { await enter(page, slug); await design(page, { name: 'photo.png', b: await fs.readFile(file('photo.png')) }); let f!: File; await expect.poll(async () => inside((f = await keep(page)).b).files.size).toBe(1); return f; };
/** Leaves the studio with nothing kept, so what comes next can only be from the file. */
export const forget = async (page: Page, slug: string) => { await page.goto('/#/'); await page.waitForTimeout(300); await page.evaluate(async () => { for (const k of Object.keys(sessionStorage)) if (k.startsWith('jpxo_open_')) sessionStorage.removeItem(k); for (const n of ['jpxo-studio', 'jpxo-projects']) await new Promise<void>((ok, no) => { const r = indexedDB.deleteDatabase(n); r.onsuccess = () => ok(); r.onerror = r.onblocked = () => no(new Error(`${n} is still in use`)); }); }); await page.reload(); await expect(page.locator('#splash')).toHaveCount(0); if (slug) await enter(page, slug); };
