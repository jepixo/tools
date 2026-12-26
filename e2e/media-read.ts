import type { Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { body, file } from './kit';

type Bytes = { name: string; bytes: Uint8Array };
/** Hands the tool files made on the spot, or generated ones by name. */
export const feed = (page: Page, ...files: (Bytes | string)[]) => page.locator('.dropzone input[type=file]').first()
  .setInputFiles(files.map((f) => ({ name: typeof f === 'string' ? path.basename(f) : f.name, mimeType: mime(typeof f === 'string' ? f : f.name), buffer: typeof f === 'string' ? fs.readFileSync(file(f)) : Buffer.from(f.bytes) })));
const TYPES: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', avif: 'image/avif', gif: 'image/gif', bmp: 'image/bmp', ico: 'image/x-icon', svg: 'image/svg+xml', tiff: 'image/tiff', wav: 'audio/wav', heic: 'image/heic' };
export const mime = (name: string) => TYPES[name.split('.').pop()!] ?? '';

/** The size of a picture and the [r, g, b, a] at points given as fractions of it. */
export const look = (page: Page, f: Bytes, ...points: [number, number][]) => page.evaluate(async ([b64, type, points]) => {
  const bmp = await createImageBitmap(await (await fetch(`data:${type};base64,${b64}`)).blob()), c = new OffscreenCanvas(bmp.width, bmp.height), g = c.getContext('2d')!; g.drawImage(bmp, 0, 0);
  return { w: bmp.width, h: bmp.height, at: points.map(([x, y]) => [...g.getImageData(Math.min(bmp.width - 1, Math.floor(x * bmp.width)), Math.min(bmp.height - 1, Math.floor(y * bmp.height)), 1, 1).data]) };
}, [Buffer.from(f.bytes).toString('base64'), mime(f.name), points] as const);

export const near = (a: number[], b: number[], by = 12) => a.every((v, i) => Math.abs(v - b[i]) <= by);

/** What a 16-bit PCM WAV holds. */
export function heard(b: Buffer) {
  const channels = b.readUInt16LE(22), rate = b.readUInt32LE(24), frames = b.readUInt32LE(40) / channels / 2;
  const at = (frame: number, ch = 0) => b.readInt16LE(44 + (Math.floor(frame) * channels + ch) * 2) / 32768;
  /** The loudest sample between two times. */
  const peak = (from = 0, to = frames / rate) => { let m = 0; for (let i = Math.floor(from * rate); i < Math.min(frames, to * rate); i++) m = Math.max(m, Math.abs(at(i))); return m; };
  /** The pitch between two times, from how often the wave rises through zero. */
  const hz = (from: number, to: number) => { let n = 0; for (let i = Math.max(1, Math.floor(from * rate)); i < to * rate; i++) if (at(i - 1) < 0 && at(i) >= 0) n++; return n / (to - from); };
  return { channels, rate, seconds: frames / rate, at, peak, hz, honest: b.toString('latin1', 0, 4) === 'RIFF' && b.length === 44 + frames * channels * 2 };
}
/** Moves the slider whose label starts with these words. */
export const slide = (page: Page, label: string, value: number) => body(page).locator('.field:not(:has(.field))', { has: page.locator('.field-label', { hasText: new RegExp(`^${label}`, 'i') }) }).locator('input').last().fill(String(value));

/** Takes away the files of the step before. The site keeps them over a reload on purpose. */
export async function clear(page: Page) {
  await page.evaluate(() => new Promise<void>((ok, no) => { const r = indexedDB.open('jpxo-files', 1); r.onerror = no; r.onsuccess = () => { const t = r.result.transaction('files', 'readwrite'); t.objectStore('files').clear(); t.oncomplete = () => { r.result.close(); ok(); }; t.onerror = no; }; }));
  await page.reload();
}
