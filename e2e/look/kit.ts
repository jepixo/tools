import { type Page } from '@playwright/test';
import { mkdirSync, appendFileSync } from 'fs';
import { open } from '../kit';
mkdirSync('out', { recursive: true });
export const say = (s: string) => appendFileSync(`out/said-${process.env.TEST_PARALLEL_INDEX ?? 0}.txt`, `${s}\n`);
export const shot = (p: Page, n: string) => p.screenshot({ path: `out/${n}.png` });
export async function enter(p: Page) { p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver|Automatic fallback/.test(m.text())) say(`${m.type()}: ${m.text().slice(0, 400)}`); }); p.on('pageerror', (e) => say(`page: ${e.message} ${e.stack?.slice(0, 400)}`)); await open(p, 'sculpt-studio'); await p.waitForFunction(() => !!(window as any).sculpt?.host, null, { timeout: 60000 }); await p.waitForTimeout(1500); }
/** Drags over the clay; places go from 0 to 1. */
export async function drag(p: Page, pts: number[][], keys: string[] = [], steps = 14) { const b = (await p.locator('.sc-stage canvas').first().boundingBox())!, at = (q: number[]) => [b.x + q[0] * b.width, b.y + q[1] * b.height] as const; for (const k of keys) await p.keyboard.down(k); await p.mouse.move(...at(pts[0])); await p.mouse.down(); for (const q of pts.slice(1)) await p.mouse.move(...at(q), { steps }); await p.mouse.up(); for (const k of keys) await p.keyboard.up(k); await p.waitForTimeout(150); }
export const S = <T>(p: Page, fn: (s: any) => T) => p.evaluate(`(${fn.toString()})(window.sculpt)`) as Promise<T>;
