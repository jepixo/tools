import type { ToolDefinition } from '../types/tool';
import { classifyFile, takes } from './matcher';

const TYPES: Record<string, string> = { jpeg: 'jpg', tif: 'tiff', heif: 'heic', 'svg+xml': 'svg', 'x-icon': 'ico', 'vnd.microsoft.icon': 'ico', 'vnd.adobe.photoshop': 'psd' };
export const extOf = (f: File) => { const e = (f.name.match(/\.([a-z0-9]+)$/i)?.[1] ?? f.type.split('/')[1] ?? '').toLowerCase(); return TYPES[e] ?? e; };
const PHOTO = ['jpg', 'png', 'webp', 'heic', 'avif', 'tiff'];
/** These work on one file at a time, so they come later when several are attached. */
const ONE = new Set(['img-crop', 'palette', 'favicon', 'passport', 'gif-frames', 'pdf-sign', 'pdf-viewer']);

/** What people mostly want to do with files like these, best first. */
function likely(kinds: Set<string>, exts: Set<string>, count: number): string[] {
  const only = (...e: string[]) => [...exts].every((x) => e.includes(x)), many = count > 1;
  if (kinds.has('pdf')) return many ? ['pdf-merge', ...(count === 2 ? ['pdf-compare', 'pdf-interleave'] : ['pdf-interleave']), 'pdf-studio'] : ['pdf-studio', 'pdf-compress', 'pdf-sign', 'pdf2docx', 'pdf-split-n', 'pdf-extract', 'pdf2img', 'pdf-protect'];
  if (kinds.has('video')) return many ? ['video-merge', 'video-pip', 'video-slideshow', 'video-green', 'video-studio'] : ['video-trim', 'video-compress', 'video-studio', 'video-convert', 'video-gif', 'extract-audio', 'video-crop', 'video-resize', 'video-speed', 'video-music', 'video-text', 'video-grade', 'video-mute', 'video-rotate', 'video-subtitles', 'noise-remover', 'volume-boost'];
  if (kinds.has('audio')) return many ? ['audio-merge', 'audio-converter', 'audio-studio'] : ['audio-trim', 'audio-converter', 'volume-boost', 'noise-remover', 'audio-effects', 'audio-speed', 'pitch-shifter', 'bass-boost', 'voice-changer', 'reverb', 'audio-studio'];
  if (only('svg')) return ['svg-editor', 'img-png', ...(many ? ['img2pdf', 'img-jpg', 'img-webp', 'sprite-sheet'] : ['favicon', 'img-jpg', 'img2pdf', 'img-webp']), 'img-ico', 'img-resize'];
  if (only('gif')) return ['gif-frames', 'gif-video', 'img-compress', 'img-webp', 'img-png', 'image-studio'];
  if (only('heic')) return ['heic2jpg', 'img-png', 'img2pdf', 'img-compress', 'img-resize'];
  if (only('jpg', 'png', 'webp', 'avif')) return many ? ['img2pdf', 'img-compress', 'img-resize', 'gif-maker', 'img-webp', 'sprite-sheet', 'image-studio'] : ['image-studio', 'img-compress', 'img-resize', 'img2pdf', 'img-crop', 'ocr-text', exts.has('png') ? 'img-jpg' : 'img-png'];
  return ['img-png', 'img-jpg', 'img2pdf', 'img-compress', 'img-resize', 'image-studio'];
}

/** Are there files of just these two kinds? */
const kindsOf = (files: File[], ...two: string[]) => files.every((f) => two.includes(classifyFile(f)));
const isStudio = (t: ToolDefinition) => (t.component as { studio?: boolean }).studio === true;
/** Whether a tool names this file's ending as one it opens. */
export const opens = (t: ToolDefinition, f: File) => !!t.opens?.includes(extOf(f));
/** The studio made for a file from an office program: the one that opens the fewest other kinds. */
export const studioFor = (tools: ToolDefinition[], f: File) => tools.filter((t) => isStudio(t) && opens(t, f)).sort((a, b) => a.opens!.length - b.opens!.length)[0];

/** The tools that can open these files, the most fitting first. Goes by the real file type and by how many there are. */
export function suggest(tools: ToolDefinition[], files: File[]): ToolDefinition[] {
  // Different kinds together: first what uses all of them, then the best for each kind in turn. A tool ticks the files it is meant for.
  const office = files.filter((f) => studioFor(tools, f) || (classifyFile(f) === 'other' && tools.some((t) => opens(t, f)))), groups = [...(['image', 'pdf', 'video', 'audio'] as const).map((k) => files.filter((f) => classifyFile(f) === k && !office.includes(f))), office].filter((g) => g.length);
  if (groups.length === 1 && office.length) {
    // Its own studio, then what people do with such a file, then everything else that opens it.
    const own = new Set(office.map((f) => studioFor(tools, f)?.id)), rank = (t: ToolDefinition) => (own.has(t.id) ? 0 : isStudio(t) ? 3 : t.popular ? 1 : 2);
    return tools.filter((t) => office.every((f) => opens(t, f))).sort((a, b) => rank(a) - rank(b) || (isStudio(a) && isStudio(b) ? a.opens!.length - b.opens!.length : 0));
  }
  if (groups.length > 1) {
    const each = groups.map((g) => suggest(tools, g)), both = files.every((f) => ['image', 'pdf'].includes(classifyFile(f))) ? ['img2pdf', 'unified-studio'] : kindsOf(files, 'video', 'image') ? ['video-slideshow', 'video-logo', 'video-pip'] : kindsOf(files, 'video', 'audio') ? ['video-music'] : kindsOf(files, 'image', 'audio') ? ['video-still', 'video-slideshow'] : [];
    const turns = Array.from({ length: Math.max(...each.map((l) => l.length)) }, (_, i) => each.flatMap((l) => l[i] ?? [])).flat();
    return [...new Set([...both.flatMap((id) => tools.find((t) => t.id === id) ?? []), ...turns])];
  }
  const kinds = new Set(files.map(classifyFile).filter((k) => k !== 'other')), exts = new Set(files.map(extOf)), count = files.length;
  const all = (...e: string[]) => [...exts].every((x) => e.includes(x)), svg = all('svg');
  const every = tools.filter((t) => (svg && t.id === 'vector-studio') || (t.id !== 'svg-editor' || svg) && files.every((f) => classifyFile(f) === 'other' || takes(t, f)));
  const pointless = new Set<string>([
    'unified-studio', // the more exact editor stands in for it
    ...(count > 1 ? [] : ['pdf-merge', 'pdf-interleave', 'pdf-compare', 'audio-merge', 'gif-maker', 'apng-maker', 'sprite-sheet']),
    ...(exts.size === 1 ? [`img-${[...exts][0]}`] : []), // already that type
    ...(kinds.has('video') ? [] : ['video-music', 'video-green', 'video-logo', 'video-pip']), // they work on a film
    ...(kinds.has('video') || kinds.has('image') ? [] : ['video-slideshow']), ...(count > 1 ? [] : ['video-merge']), ...(all('gif', 'webp', 'apng') ? [] : ['gif-video']),
    ...(all('heic') ? ['img-jpg'] : ['heic2jpg']), ...(all('gif') ? [] : ['gif-frames']),
    ...(all(...PHOTO) ? [] : ['img-exif', 'passport', 'exam-photo', 'scan2pdf']),
  ]);
  const first = likely(kinds, exts, count), rank = (t: ToolDefinition) => {
    const i = first.indexOf(t.id); if (i >= 0) return i;
    return 100 + (t.popular ? 0 : 10) + (count > 1 && ONE.has(t.id) ? 20 : 0) + (svg && t.id.startsWith('ocr') ? 40 : 0);
  };
  return every.filter((t) => !pointless.has(t.id)).sort((a, b) => rank(a) - rank(b));
}
