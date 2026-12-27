import type { ToolDefinition } from '../types/tool';
import { classifyFile, takes } from '../utils/matcher';
import { extOf } from '../utils/suggest';

/** What a tool makes: one PDF or one file out of all of them, or a file for each. The rest work on a single file, or on two to compare. */
const PDF = new Set(['pdf-merge', 'pdf-interleave', 'img2pdf', 'scan2pdf']);
const ONE = new Set(['audio-merge', 'gif-maker', 'apng-maker', 'sprite-sheet', 'video-merge', 'video-music', 'video-green', 'video-logo', 'video-pip', 'video-slideshow', 'video-still', 'slides-video']);
const EACH = new Set(['pdf-compress', 'pdf-protect', 'pdf-unlock', 'pdf-repair', 'pdf-wm', 'pdf-num', 'pdf-bates', 'pdf2img', 'ocr-text', 'ocr-pdf', 'word2pdf', 'ppt2pdf', 'xlsx2pdf']);
export const makes = (id: string): 'pdf' | 'one' | 'each' | 'compare' | 'single' =>
  PDF.has(id) ? 'pdf' : ONE.has(id) ? 'one' : id === 'pdf-compare' ? 'compare' : id === 'gif-frames' || id === 'audio-convert' || id === 'audio-converter' || id === 'extract-audio' || id === 'heic2jpg' || id === 'raw2jpg' || EACH.has(id) || (id.startsWith('photo-') && id !== 'photo-retouch' && id !== 'photo-text') || (id.startsWith('img-') && id !== 'img-crop') ? 'each' : 'single';
/** How many files a tool takes, and how many it needs. */
const most = (id: string) => ({ compare: 2, single: 1, pdf: Infinity, one: Infinity, each: Infinity })[makes(id)];
export const least = (id: string) => (['pdf-merge', 'pdf-interleave', 'pdf-compare', 'audio-merge', 'video-merge'].includes(id) ? 2 : 1);

/** Files a tool can work with, so they get a tick box. */
export const usable = (t: ToolDefinition, f: File) => { const k = classifyFile(f); if (t.id === 'svg-editor') return extOf(f) === 'svg'; return takes(t, f) || (makes(t.id) === 'pdf' && (k === 'pdf' || k === 'image')); };
/** Files a tool is meant for, so they are ticked by themselves. */
const meant = (t: ToolDefinition, f: File) => usable(t, f) && takes(t, f) && (t.id === 'gif-frames' ? extOf(f) === 'gif' : t.id === 'gif-video' ? ['gif', 'webp', 'apng', 'png'].includes(extOf(f)) : t.id === 'heic2jpg' ? extOf(f) === 'heic' : true);

/** The ticks someone set themselves for a tool. Without any, the tool's own choice counts. */
export interface Ticks { id: string; files: File[] }
export function ticked(t: ToolDefinition, files: File[], own?: Ticks): File[] {
  if (own?.id !== t.id) return files.filter((f) => meant(t, f)).slice(0, most(t.id));
  const on = own.files.filter((f) => files.includes(f));
  return most(t.id) === Infinity ? files.filter((f) => on.includes(f)) : on;
}
/** Ticks or unticks a file. A tool with no room left lets go of the one ticked longest ago. */
export const toggle = (t: ToolDefinition, on: File[], f: File): Ticks => ({ id: t.id, files: on.includes(f) ? on.filter((x) => x !== f) : [...on, f].slice(-most(t.id)) });
/** New files join the ticked ones: those the tool is meant for, or all it can use when they were given to the tool itself. */
export function join(t: ToolDefinition, on: File[], fresh: File[], given: boolean): Ticks | undefined {
  const fit = fresh.filter((f) => (given ? usable(t, f) : meant(t, f)));
  return fit.length ? { id: t.id, files: [...on, ...fit].slice(-most(t.id)) } : undefined;
}
