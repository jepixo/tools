import { chromium, type FullConfig } from '@playwright/test';
import { degrees, PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import gifenc from 'gifenc';
import fs from 'node:fs';
import path from 'node:path';

export const FILES = path.join(import.meta.dirname, '.files');
/** The path of a generated test file. */
export const file = (name: string) => path.join(FILES, name);

const put = (name: string, data: Uint8Array | string) => fs.writeFileSync(file(name), data);

export async function pdf(pages: number, text = (n: number) => `Test page ${n}`, size: [number, number] = [595, 842]): Promise<Uint8Array> {
  const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let n = 1; n <= pages; n++) doc.addPage(size).drawText(text(n), { x: 50, y: size[1] - 100, size: 24, font });
  return doc.save();
}

/** A 16-bit PCM WAV of a sine tone. */
export function wav(seconds: number, { hz = 440, rate = 44100, channels = 1, level = 0.5 } = {}): Buffer {
  const frames = Math.round(seconds * rate), size = frames * channels * 2, b = Buffer.alloc(44 + size);
  b.write('RIFF', 0); b.writeUInt32LE(36 + size, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(channels, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * channels * 2, 28); b.writeUInt16LE(channels * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(size, 40);
  for (let i = 0; i < frames; i++) { const v = Math.round(Math.sin((2 * Math.PI * hz * i) / rate) * level * 32767); for (let c = 0; c < channels; c++) b.writeInt16LE(v, 44 + (i * channels + c) * 2); }
  return b;
}

export default async function setup(config: FullConfig) {
  fs.mkdirSync(FILES, { recursive: true });
  put('three.pdf', await pdf(3)); put('five.pdf', await pdf(5, (n) => `Other page ${n}`)); put('one.pdf', await pdf(1));
  put('Ünï cödé (1) हिन्दी.pdf', await pdf(2));
  put('big.pdf', await pdf(300)); put('wide.pdf', await pdf(1, undefined, [2000, 500]));

  const blanks = await PDFDocument.create(); const f = await blanks.embedFont(StandardFonts.Helvetica);
  blanks.addPage().drawText('First', { font: f }); blanks.addPage(); blanks.addPage().drawText('Last', { font: f }); put('blanks.pdf', await blanks.save());
  const turned = await PDFDocument.create(); const t = turned.addPage([595, 842]); t.setRotation(degrees(90)); t.drawText('Turned', { x: 50, y: 700 }); put('turned.pdf', await turned.save());
  const form = await PDFDocument.create(); const p = form.addPage([595, 842]); const box = form.getForm().createTextField('name'); box.addToPage(p, { x: 50, y: 700, width: 200, height: 24 });
  form.getForm().createCheckBox('agree').addToPage(p, { x: 50, y: 650, width: 20, height: 20 }); put('form.pdf', await form.save());
  const ink = await PDFDocument.create(); ink.addPage([200, 200]).drawRectangle({ x: 20, y: 20, width: 100, height: 100, color: rgb(1, 0, 0) }); put('ink.pdf', await ink.save());

  put('broken.pdf', '%PDF-1.7\nthis is not really a PDF'); put('empty.pdf', ''); put('broken.png', 'not a picture'); put('empty.png', ''); put('broken.wav', 'not a sound'); put('empty.wav', '');
  // Cut off after its pages: no cross-reference table, which Repair PDF is for.
  const whole = await PDFDocument.load(await pdf(3)); const flat = Buffer.from(await whole.save({ useObjectStreams: false })); put('damaged.pdf', flat.subarray(0, flat.lastIndexOf('xref')));

  put('tone.wav', wav(2)); put('short.wav', wav(0.5, { hz: 880 })); put('stereo.wav', wav(1, { channels: 2, rate: 48000 })); put('blip.wav', wav(0.01)); put('long.wav', wav(600, { rate: 22050 }));

  const { GIFEncoder } = gifenc; const gif = GIFEncoder();
  for (let n = 0; n < 4; n++) gif.writeFrame(new Uint8Array(40 * 30).fill(n), 40, 30, { palette: [[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0]], delay: 100 });
  gif.finish(); put('four.gif', gif.bytes());

  const browser = await chromium.launch({ channel: config.projects[0].use.channel }); const page = await browser.newPage();
  const draw = async (name: string, w: number, h: number, type: string, kind: 'photo' | 'half' | 'noise' | 'text' = 'photo') => {
    const b64 = await page.evaluate(async ([w, h, type, kind]) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!;
      if (kind === 'photo') { const s = g.createLinearGradient(0, 0, w, h); s.addColorStop(0, '#e33'); s.addColorStop(0.5, '#3c6'); s.addColorStop(1, '#23f'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, h / 2, Math.min(w, h) / 4, 0, 7); g.fill(); }
      if (kind === 'half') { g.fillStyle = '#f00'; g.fillRect(0, 0, w / 2, h); }
      if (kind === 'text') { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.font = '48px Arial'; g.fillText('HELLO WORLD', 40, 80); g.fillText('invoice 12345', 40, 160); }
      if (kind === 'noise') { const d = g.createImageData(w, h); for (let i = 0; i < d.data.length; i += 65536) crypto.getRandomValues(d.data.subarray(i, i + 65536)); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255; g.putImageData(d, 0, 0); }
      const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, type, 0.92)); const r = new FileReader();
      return new Promise<string>((ok) => { r.onload = () => ok((r.result as string).split(',')[1]); r.readAsDataURL(blob!); });
    }, [w, h, type, kind] as const);
    put(name, Buffer.from(b64, 'base64'));
  };
  await draw('photo.png', 320, 200, 'image/png'); await draw('photo.jpg', 320, 200, 'image/jpeg'); await draw('photo.webp', 320, 200, 'image/webp'); await draw('tall.jpg', 200, 500, 'image/jpeg');
  await draw('clear.png', 100, 60, 'image/png', 'half'); await draw('dot.png', 1, 1, 'image/png'); await draw('words.png', 480, 200, 'image/png', 'text');
  await draw('noise.jpg', 1600, 1200, 'image/jpeg', 'noise'); await draw('huge.jpg', 8000, 6000, 'image/jpeg');
  await browser.close();
  put('pic.svg', '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80"><rect width="120" height="80" fill="#0a0"/></svg>');
  put('note.txt', 'Just text');

  const words = await PDFDocument.create(); const scan = await words.embedPng(fs.readFileSync(file('words.png'))); words.addPage([480, 200]).drawImage(scan, { x: 0, y: 0, width: 480, height: 200 }); put('scan.pdf', await words.save());
}
