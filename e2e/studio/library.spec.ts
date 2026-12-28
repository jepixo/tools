import { test, expect } from '@playwright/test';
import { Dice, done } from '../../src/tools/audio/library/bench';
import { BOOK } from '../../src/tools/audio/library/book';
import '../../src/tools/audio/library/entries';

/* Every sound of the library, made in full: none is silent, broken, clipped, off its middle, or clicks where it goes round. */
test.describe.configure({ mode: 'parallel' });
const PARTS = 8;

test('every sound has a name and a place of its own', () => {
  expect(BOOK.length).toBeGreaterThan(900);
  expect(new Set(BOOK.map((r) => r.id)).size).toBe(BOOK.length);
  for (const r of BOOK) expect(r.name.length && r.cat.length && r.tags.length, r.id).toBeTruthy();
});

for (let part = 0; part < PARTS; part++) test(`sounds of the library are sound, part ${part + 1} of ${PARTS}`, () => {
  test.setTimeout(240_000); const bad: string[] = [];
  BOOK.forEach((r, i) => {
    if (i % PARTS !== part) return;
    const say = (what: string) => bad.push(`${r.cat}: ${r.name}: ${what}`); const out = done(r.make(new Dice(r.id)), r.loop);
    for (const c of out) {
      let top = 0, sum = 0, all = 0, jump = 0; for (let k = 0; k < c.length; k++) { const v = c[k]!; if (!Number.isFinite(v)) return say('not a number'); top = Math.max(top, Math.abs(v)); sum += v; all += v * v; if (k) jump = Math.max(jump, Math.abs(v - c[k - 1]!)); }
      if (top < 0.05) say(`too quiet, ${top.toFixed(3)}`); if (top > 0.95) say(`too loud, ${top.toFixed(3)}`); if (Math.abs(sum / c.length) > 0.02) say(`off its middle by ${(sum / c.length).toFixed(3)}`); if (Math.sqrt(all / c.length) < 0.002) say('almost nothing in it');
      if (r.loop) { const seam = Math.abs(c[0]! - c[c.length - 1]!); if (seam > Math.max(0.06, jump * 1.15)) say(`clicks where it goes round, ${seam.toFixed(2)}`); if (c.length < 44100) say('too short to go round'); }
      else if (Math.abs(c[c.length - 1]!) > 0.03) say(`stops with a click, ${c[c.length - 1]!.toFixed(2)}`);
    }
  });
  expect(bad).toEqual([]);
});

test('a sound comes out the same every time, and another take differs', () => {
  for (const name of ['Splash', 'Pistol shot', 'Snare', 'Sparkle']) { const r = BOOK.find((x) => x.name === name)!, a = done(r.make(new Dice(r.id)))[0]!, b = done(r.make(new Dice(r.id)))[0]!, c = done(r.make(new Dice(r.id, 1)))[0]!; expect(a.every((v, i) => v === b[i]), name).toBe(true); expect(a.length !== c.length || a.some((v, i) => v !== c[i]), name).toBe(true); }
});
