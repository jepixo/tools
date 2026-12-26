import { within } from '../tools/media/links';
import { docBook } from './book';
import type { Doc, Node, Page } from './model';
import { drawNode, drawPage, type Env } from './render';
import { moment, posePage } from './time';
/** Draws a page as it is at `t` seconds, without touching the open document or its clock. All of it happens in this one call, so nothing else can come in between. */
export function drawAt(c: CanvasRenderingContext2D, p: Page, env: Env, t: number, clip = true, doc?: Doc) { if (doc) return within(docBook(doc, t), () => { drawAt(c, p, env, t, clip); }); const live = moment.live, onion = moment.onion, len = moment.len; moment.live = t; try { drawPage(c, posePage(p, t, env.fields) as Page, env, clip); } finally { moment.live = live; moment.onion = onion; moment.len = len; } }
/** The same for one layer on its own: how it looks `t` seconds into a stretch of `len` seconds, movements included. */
export function drawNodeAt(c: CanvasRenderingContext2D, n: Node, env: Env, t: number, len: number) { const live = moment.live, was = moment.len; moment.live = t; moment.len = len; try { drawNode(c, n, env); } finally { moment.live = live; moment.len = was; } }
