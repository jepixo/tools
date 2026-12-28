import { type Page } from '@playwright/test';
import { file } from '../fixtures';
import { ALL, at, expect, finger, KEYS, keysOf, lay, press, shut, still, test, type Size } from './kit';

/* Every button can be reached, every small menu fits the screen, and a swipe over a panel scrolls it without turning anything.
   Where nothing can scroll, a swipe on a fader is meant for the fader. */
const TOOLS = ['video', 'audio'] as const; type Tool = (typeof TOOLS)[number]; test.setTimeout(240_000);
const start = async (page: Page, tool: Tool) => (tool === 'video' ? still(page) : void (await lay(page, file('tone.wav'))));
/** Goes through every panel, on a phone also through those one level down. */
async function through(page: Page, phone: boolean, see: (where: string) => Promise<void>) {
  await see('start'); const heads = (await keysOf(page, phone)).filter((n) => !/^(Split|Delete|Copy)$/.test(n)), back = () => page.evaluate(() => document.querySelector<HTMLElement>('.ms-keys button[aria-label="Back"], .pn-crumb[aria-label^="Back to"], .pn-crumb button[aria-label^="Back to"]')?.click());
  for (const h of heads) { await press(page, h, phone); await see(h); if (!phone) continue; if (!(await keysOf(page, true)).length) await shut(page); for (const q of (await keysOf(page, phone)).filter((x) => !heads.includes(x)).slice(0, 22)) { if (!(await press(page, q, phone))) { await press(page, h, phone); await press(page, q, phone); } await see(`${h} / ${q}`); } await back(); await page.waitForTimeout(150); }
  return heads.length;
}
declare global { interface Window { HIT?: EventTarget | null; STOP?: boolean; DONE?: Set<string>; WAS?: string } }

const reachable = (size: Size, tool: Tool) => test(`${tool}: every button gets the click meant for it`, async ({ into }) => {
  const page = await into(tool), phone = size !== 'desktop', hand = await finger(page), done = new Set<string>(), bad: string[] = []; let gone = 0; await start(page, tool);
  await page.evaluate(() => window.addEventListener('click', (e) => { if (window.STOP) { window.HIT = e.target; e.stopImmediatePropagation(); e.preventDefault(); } }, true));
  const panels = await through(page, phone, async (where) => {
    const l = await page.evaluate(() => { const nm = (b: Element) => (b.getAttribute('aria-label') || b.textContent || String(b.className)).trim().slice(0, 24) + '<' + String(b.parentElement!.className).slice(0, 18); return [...document.querySelectorAll('.ms button:not(:disabled), .ms [role=tab], .ms select')].filter((b) => !b.closest('.ms-keys') && !b.matches('.ng-b')).map((b) => { const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, h = document.elementFromPoint(x, y); return { k: nm(b), x, y, ok: r.width > 0 && !!h && b.contains(h) }; }).filter((b) => b.ok); });
    for (const b of l) {
      if (done.has(b.k)) continue; done.add(b.k);
      const now = await page.evaluate((k) => { const nm = (b: Element) => (b.getAttribute('aria-label') || b.textContent || String(b.className)).trim().slice(0, 24) + '<' + String(b.parentElement!.className).slice(0, 18); for (const b of document.querySelectorAll('.ms button:not(:disabled), .ms [role=tab], .ms select')) { if (nm(b) !== k) continue; const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, h = document.elementFromPoint(x, y); if (r.width && h && b.contains(h)) { window.HIT = null; window.STOP = true; return { x, y }; } } return null; }, b.k);
      // What a press before it has put away is not there to be pressed.
      if (!now) { gone++; continue; } if (phone) await hand.tap(now.x, now.y); else await page.mouse.click(now.x, now.y);
      const got = await page.evaluate(async () => { for (let i = 0; i < 12 && !window.HIT; i++) await new Promise((r) => setTimeout(r, 15)); window.STOP = false; const t = (window.HIT as Element | null)?.closest?.('button,[role=tab],select'), nm = (b: Element) => (b.getAttribute('aria-label') || b.textContent || String(b.className)).trim().slice(0, 24) + '<' + String(b.parentElement!.className).slice(0, 18); return t ? nm(t) : window.HIT ? 'something that is no button' : 'no click'; });
      if (got !== b.k) bad.push(`${where}: ${b.k} → ${got}`);
    }
  });
  expect(panels).toBeGreaterThan(3); expect(done.size - gone).toBeGreaterThan(40); expect(bad).toEqual([]);
});

const fits = (size: Size, tool: Tool) => test(`${tool}: every small menu is on the screen, and nothing in it overlaps`, async ({ into }) => {
  const page = await into(tool), bad: string[] = []; let n = 0; await start(page, tool);
  await through(page, size !== 'desktop', async (where) => {
    const r = await page.evaluate(async () => {
      const out: [string, string][] = [], nm = (b: Element) => b.getAttribute('aria-label') || String(b.className), wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      for (const b of [...document.querySelectorAll<HTMLButtonElement>('.ms .pn-pop-b[popovertarget]')].filter((b) => b.offsetWidth && !b.disabled)) {
        if ((window.DONE ??= new Set()).has(nm(b))) continue; window.DONE.add(nm(b)); b.click(); await wait(230); const p = document.querySelector<HTMLElement>('.pn-pop:popover-open'); if (!p) { out.push([nm(b), 'did not open']); continue; }
        const f = p.getBoundingClientRect(), why: string[] = [], l = [...p.querySelectorAll('button,select,input,label')].map((x) => [x, x.getBoundingClientRect()] as const).filter(([x, q]) => q.width && getComputedStyle(x).opacity !== '0');
        if (f.left < 0 || f.top < 0 || f.right > innerWidth + 1 || f.bottom > innerHeight + 1) why.push('off the screen'); if (p.scrollWidth > p.clientWidth + 3) why.push('scrolls sideways');
        for (const [x] of l) if (x.tagName === 'BUTTON' && (x.scrollHeight > x.clientHeight + 3 || x.scrollWidth > x.clientWidth + 3)) why.push(`spills: ${x.textContent!.slice(0, 20)}`);
        l.forEach(([a, A], i) => l.slice(i + 1).forEach(([c, C]) => { if (!a.contains(c) && !c.contains(a) && Math.min(A.right, C.right) - Math.max(A.left, C.left) > 3 && Math.min(A.bottom, C.bottom) - Math.max(A.top, C.top) > 3) why.push(`overlap: ${a.textContent!.slice(0, 14)} / ${c.textContent!.slice(0, 14)}`); }));
        out.push([nm(b), why.slice(0, 4).join(', ')]); p.hidePopover(); await wait(40);
      } return out;
    }); n += r.length; for (const [k, v] of r) if (v) bad.push(`${where}, ${k}: ${v}`);
  });
  expect(n).toBeGreaterThan(3); expect(bad).toEqual([]);
});

const TURN = '.ms input[type=range], .au-knob > div, .au-eq canvas, .ch-now, .ch-key, .cg-disc, .cg-jog, .cg-num, .cg-curve, .nr-bar, .hz-map, .wp-map, .tint-field, .kf-lines svg, .ms-pick, .ms-select, .tk-row, .au-slide, .au-mini, .au-close, [role=slider], .is-vert', BODY = '.pn-slot.is-open .pn-body, .sw-side .pn-body';
const swipes = (tool: Tool) => test(`${tool}: a swipe scrolls the panel and turns nothing`, async ({ into }) => {
  const page = await into(tool), hand = await finger(page), bad: string[] = []; let n = 0; await start(page, tool);
  const now = () => page.evaluate((tool) => JSON.stringify((tool === 'video' ? window.S() : window.A()).project), tool);
  for (const name of (await keysOf(page, true)).filter((n) => !/^(Split|Delete|Copy)$/.test(n))) {
    await press(page, name, true);
    const spots = await page.evaluate(({ TURN, BODY }) => [...document.querySelectorAll(BODY)].flatMap((b) => { const q = b.getBoundingClientRect(), moves = (x: Element, b: Element) => { for (let e: Element | null = x; e; e = e.parentElement) { if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return true; if (e === b) return false; } return false; }; return [...b.querySelectorAll(TURN)].map((x) => { const r = x.getBoundingClientRect(); return { c: x.getAttribute('aria-label') || x.getAttribute('class') || x.tagName, x: r.x + r.width * 0.4, y: r.y + r.height / 2, ok: r.width > 0 && moves(x, b) && r.y + r.height / 2 > q.y + 8 && r.y + r.height / 2 < q.bottom - 8 }; }); }).filter((s) => s.ok).filter((_, i, l) => i % Math.max(1, Math.ceil(l.length / 7)) === 0), { TURN, BODY });
    for (const s of spots) {
      const was = await now(); await hand.swipe(s.x, s.y, 14, -170); n++; if ((await now()) !== was) bad.push(`${name}: ${s.c}`);
      if (await page.evaluate(() => { const a = document.activeElement as HTMLInputElement | null; const typing = a?.tagName === 'INPUT' && a.type !== 'range'; a?.blur?.(); return typing; })) bad.push(`${name}: ${s.c} began typing`);
      await page.evaluate((BODY) => document.querySelectorAll(BODY.split(', ').flatMap((b) => [b, `${b} *`]).join()).forEach((b) => b.scrollTop && (b.scrollTop = 0)), BODY);
    }
    await page.evaluate((q) => [...document.querySelectorAll<HTMLElement>(q)].find((b) => b.getAttribute('aria-label') === 'Back')?.click(), KEYS.phone);
  }
  expect(n).toBeGreaterThan(5); expect(bad).toEqual([]);
});

for (const size of ALL) test.describe(size, () => { test.use({ size }); for (const tool of TOOLS) { reachable(size, tool); fits(size, tool); if (size !== 'desktop') swipes(tool); } });
at(ALL, () => { for (const tool of TOOLS) test(`${tool}: the page itself never scrolls`, async ({ into }) => { const page = await into(tool); await start(page, tool); expect(await page.evaluate(() => { const d = document.documentElement; return [d.scrollWidth - innerWidth, d.scrollHeight - innerHeight].map((v) => Math.max(0, v)); })).toEqual([0, 0]); }); });
