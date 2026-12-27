// Pictures of the tools as they were, at phone width. Not a test, and not for main.
import fs from 'node:fs/promises';
import { body, drop, expect, open } from './kit';
import { test } from '@playwright/test';
const list: [string, ...string[]][] = [
  ...['json-and-csv-converter', 'json-formatter', 'gst-calculator', 'number-to-words', 'text-diff', 'word-counter', 'case-converter', 'time-zone-converter', 'pomodoro-timer', 'age-and-date-difference', 'date-calculator', 'unit-converter', 'qr-code', 'percentage-calculator', 'emi-calculator', 'compound-interest', 'sip-calculator', 'timestamp-converter', 'hash-generator', 'regex-tester', 'jwt-decoder', 'base64-encode-and-decode', 'url-encode-and-decode', 'password-generator', 'citation-generator', 'cgpa-to-percentage', 'bmi-calculator', 'clean-text', 'line-tools', 'color-contrast-checker', 'word-to-pdf', 'powerpoint-to-pdf', 'excel-to-pdf', 'excel-viewer', 'csv-viewer', 'text-on-video', 'extract-audio-from-video'].map((s) => [s] as [string]),
  ...['passport-photo-sheet', 'exam-photo-and-signature', 'resize-image', 'crop-image', 'compress-image', 'images-to-pdf', 'scan-to-pdf', 'ocr-image-to-text', 'sprite-sheet-builder', 'color-palette-from-image', 'favicon-pack', 'watermark-image', 'image-to-svg'].map((s) => [s, 'tall.jpg'] as [string, string]),
  ['gif-maker', 'photo.jpg', 'tall.jpg'], ['apng-maker', 'photo.jpg', 'tall.jpg'], ['compare-pdfs', 'three.pdf', 'five.pdf'], ['merge-pdfs', 'three.pdf', 'five.pdf'],
  ...['compress-pdf', 'pdf-to-excel', 'pdf-to-word', 'pdf-to-powerpoint', 'ocr-searchable-pdf', 'pdf-to-images', 'extract-pdf-pages', 'remove-pdf-pages', 'rotate-pdf', 'reorder-pdf-pages', 'watermark-pdf', 'add-page-numbers', 'bates-numbering-pdf', 'sign-pdf', 'protect-pdf', 'nup-pdf-sheet', 'crop-pdf-pages', 'resize-pdf-pages', 'remove-blank-pdf-pages', 'split-pdf-by-size', 'read-pdf-aloud'].map((s) => [s, 'three.pdf'] as [string, string]),
  ...['trim-audio', 'voice-changer', 'audio-effects', 'convert-audio', 'audio-converter'].map((s) => [s, 'tone.wav'] as [string, string]), ['merge-audio', 'tone.wav', 'stereo.wav'],
];
for (const [slug, ...files] of list) test(slug, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 }); await open(page, slug); if (files.length) { await drop(page, ...files); await page.waitForTimeout(1200); }
  await expect(body(page)).toBeVisible(); await page.waitForTimeout(300); await fs.mkdir('shots', { recursive: true }); await page.screenshot({ path: `shots/before-${slug}.png` });
});
