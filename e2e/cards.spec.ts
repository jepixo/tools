// Whether what stands in a card sits where it should, on a phone and on a computer. Not for main.
import fs from 'node:fs/promises'; import { readFileSync } from 'node:fs';
import { test } from '@playwright/test'; import { body, drop, open } from './kit';
const slugs = [...readFileSync('src/registry/tools.tsx', 'utf8').matchAll(/slug:\s*'([^']+)'/g)].map((m) => m[1]).filter((s) => !/studio/.test(s));
const FILES: Record<string, string> = { 'color-palette-from-image': 'photo.png', 'photo-histogram-and-scopes': 'photo.png', 'compress-pdf': 'three.pdf', 'pdf-info': 'three.pdf', 'bpm-finder': 'tone.wav', 'sound-spectrum': 'tone.wav', 'loudness-meter': 'tone.wav' };
const OWN = ['percentage-calculator', 'unit-converter', 'number-to-words', 'timestamp-converter', 'time-zone-converter', 'bmi-calculator', 'gst-calculator', 'emi-calculator', 'color-converter', 'cgpa-to-percentage', 'word-counter', 'age-and-date-difference', 'date-calculator', 'compound-interest', 'sip-calculator', 'color-contrast-checker', ...Object.keys(FILES)];
for (const [i, w] of [360, 1280].entries()) test(`cards at ${w}`, async ({ page }) => {
  test.setTimeout(1500_000); let seen = 0; await fs.mkdir('shots', { recursive: true });
  for (const slug of slugs) { try {
    await page.setViewportSize({ width: w, height: i ? 900 : 780 }); await open(page, slug); if (FILES[slug]) { await drop(page, FILES[slug]).catch(() => {}); await page.waitForTimeout(2500); } await page.waitForTimeout(300);
    const r = await body(page).evaluate((b) => [...b.querySelectorAll<HTMLElement>('.stat-card')].filter((c) => c.offsetWidth).map((c) => { const s = getComputedStyle(c), k = c.getBoundingClientRect(), l = k.left + parseFloat(s.paddingLeft), r = k.right - parseFloat(s.paddingRight), q = document.createRange(); q.selectNodeContents(c); const a = [...q.getClientRects(), ...[...c.querySelectorAll('input,button,select,textarea,svg,canvas')].map((e) => e.getBoundingClientRect())].filter((x) => x.width > 1); const L = Math.min(...a.map((x) => x.left)), R = Math.max(...a.map((x) => x.right)); return { c: c.className, w: Math.round(r - l), left: Math.round(L - l), right: Math.round(r - R), align: s.textAlign, kids: [...c.children].map((e) => Math.round(e.getBoundingClientRect().left - l)) }; }));
    if (r.length) seen++; const odd = r.filter((x) => x.left > 3 || x.right < -3); if (r.length) console.log(`${w} ${slug}: ${r.length} cards${odd.length ? ` ODD ${JSON.stringify(odd.slice(0, 3))}` : ' ok'}`);
    if (OWN.includes(slug)) await page.screenshot({ path: `shots/${i ? 'desk' : 'phone'}-now-${slug}.png` });
  } catch (e) { console.log(`${w} ${slug}: ERROR ${String(e).slice(0, 150)}`); } } console.log(`${w}: ${seen} tools with cards`);
});
