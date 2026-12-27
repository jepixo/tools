// Pictures of the tools at phone width, for before and after. Not a test, and not for main.
import fs from 'node:fs/promises';
import { body, drop, expect, open } from './kit';
import { test } from '@playwright/test';
const list: [string, ...string[]][] = [
  ...['json-and-csv-converter', 'json-formatter', 'gst-calculator', 'number-to-words', 'text-diff', 'word-counter', 'case-converter', 'time-zone-converter', 'pomodoro-timer', 'age-and-date-difference', 'date-calculator', 'unit-converter', 'qr-code', 'percentage-calculator', 'emi-calculator', 'compound-interest', 'sip-calculator', 'timestamp-converter', 'hash-generator', 'regex-tester', 'jwt-decoder', 'base64-encode-and-decode', 'url-encode-and-decode', 'password-generator', 'citation-generator', 'cgpa-to-percentage', 'bmi-calculator', 'clean-text', 'line-tools', 'color-contrast-checker', 'word-to-pdf', 'powerpoint-to-pdf', 'excel-to-pdf', 'excel-viewer', 'csv-viewer', 'text-on-video', 'extract-audio-from-video', 'sign-pdf', 'read-pdf-aloud'].map((s) => [s] as [string]),
  ...['passport-photo-sheet', 'exam-photo-and-signature', 'resize-image', 'crop-image', 'compress-image', 'images-to-pdf', 'scan-to-pdf', 'ocr-image-to-text', 'sprite-sheet-builder', 'color-palette-from-image', 'favicon-pack', 'watermark-image', 'image-to-svg'].map((s) => [s, 'tall.jpg'] as [string, string]),
  ['gif-maker', 'photo.jpg', 'tall.jpg'], ['apng-maker', 'photo.jpg', 'tall.jpg'], ['compare-pdfs', 'three.pdf', 'five.pdf'], ['merge-pdfs', 'three.pdf', 'five.pdf'],
  ...['compress-pdf', 'pdf-to-excel', 'pdf-to-word', 'pdf-to-powerpoint', 'ocr-searchable-pdf', 'pdf-to-images', 'extract-pdf-pages', 'remove-pdf-pages', 'rotate-pdf', 'reorder-pdf-pages', 'watermark-pdf', 'add-page-numbers', 'bates-numbering-pdf', 'protect-pdf', 'nup-pdf-sheet', 'crop-pdf-pages', 'resize-pdf-pages', 'remove-blank-pdf-pages', 'split-pdf-by-size'].map((s) => [s, 'three.pdf'] as [string, string]),
  ...['trim-audio', 'voice-changer', 'audio-effects', 'convert-audio', 'audio-converter'].map((s) => [s, 'tone.wav'] as [string, string]), ['merge-audio', 'tone.wav', 'stereo.wav'],
];
/** What somebody might type, so that before and after show the same thing: the n-th box of the tool and its text. */
const TYPED: Record<string, [box: number, text: string][]> = {
  'json-formatter': [[0, '{"order": 12345678901234567891, "name": "Asha", "paid": true "city": "Pune"}']], 'json-and-csv-converter': [[0, '[{"name":"Asha","phone":919876543210},{"name":"Ben","phone":14155550123}]']], 'gst-calculator': [[0, '125000']], 'number-to-words': [[0, '250000.75']],
  'text-diff': [[0, 'Milk\nTwo eggs\nBread'], [1, 'Milk\nThree eggs\nBread']], 'word-counter': [[0, 'Dr. Rao paid 3.5 lakh. The bridge opened on time.']], 'case-converter': [[0, 'first line\nsecond line']], 'clean-text': [[0, 'Hello   “world”  &amp; <b>friends</b>\n\n\n\nनमस्ते']], 'line-tools': [[0, 'item 10\nitem 2\nitem 1\nitem 2']],
  'base64-encode-and-decode': [[0, 'Hello, नमस्ते']], 'url-encode-and-decode': [[0, 'https://example.com/shop?q=red%20shoes&size=42&from=mail']], 'hash-generator': [[0, 'hello world']], 'timestamp-converter': [[0, '1766836800']], 'regex-tester': [[2, 'Order 42 on 2026-12-27, order 43 on 2026-12-28']],
  'jwt-decoder': [[0, 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFzaGEiLCJpYXQiOjE3NjY4MzY4MDAsImV4cCI6MTc2Njg0MDQwMH0.c2lnbmF0dXJl']], 'color-contrast-checker': [], 'qr-code': [[0, 'https://example.com']],
};
const PRE = process.env.PRE ?? 'phone';
for (const [slug, ...files] of list) test(slug, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 }); await open(page, slug); if (files.length) { await drop(page, ...files).catch(() => {}); await page.waitForTimeout(1200); }
  const boxes = body(page).locator('textarea:not([readonly]), input.input:not([role=combobox]), input[inputmode]:not([role=combobox])'); if (TYPED[slug]) await boxes.first().waitFor(); for (const [n, text] of TYPED[slug] ?? []) if ((await boxes.count()) > n) await boxes.nth(n).fill(text);
  // The older ones show nothing until their button is pressed.
  if (['json-formatter', 'json-and-csv-converter', 'base64-encode-and-decode', 'url-encode-and-decode', 'compress-pdf', 'pdf-to-excel', 'compare-pdfs', 'passport-photo-sheet', 'exam-photo-and-signature', 'compress-image', 'resize-image'].includes(slug)) await body(page).locator('button.btn').first().click({ timeout: 3000 }).catch(() => {});
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); await expect(body(page)).toBeVisible(); await page.waitForTimeout(3000); await fs.mkdir('shots', { recursive: true }); await page.screenshot({ path: `shots/${PRE}-${slug}.png` });
});
