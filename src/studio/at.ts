import type { Page } from './model';
import { drawPage, type Env } from './render';
import { moment, posePage } from './time';
/** Draws a page as it is at `t` seconds, without touching the open document or its clock. All of it happens in this one call, so nothing else can come in between. */
export function drawAt(c: CanvasRenderingContext2D, p: Page, env: Env, t: number, clip = true) { const live = moment.live, onion = moment.onion; moment.live = t; try { drawPage(c, posePage(p, t) as Page, env, clip); } finally { moment.live = live; moment.onion = onion; } }
