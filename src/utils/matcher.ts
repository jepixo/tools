import type { ToolDefinition } from '../types/tool';
import { rank } from './search';
import { opens, suggest } from './suggest';

export type FileKind = 'pdf' | 'image' | 'audio' | 'video' | 'text' | 'other';

export function classifyFile(file: File): FileKind {
  const t = file.type.toLowerCase();
  const n = file.name.toLowerCase();
  if (t === 'application/pdf' || n.endsWith('.pdf')) return 'pdf';
  if (
    t.startsWith('image/') ||
    /\.(png|jpe?g|webp|avif|gif|bmp|ico|svg|tiff?|heic|heif|psd|tga|qoi|pnm|ppm|pgm|pbm|icns)$/i.test(n)
  ) {
    return 'image';
  }
  if (t.startsWith('video/') || /\.(mp4|m4v|mov|mkv|avi|divx|ogv|3gp|mpe?g|wmv)$/i.test(n)) return 'video';
  if (
    t.startsWith('audio/') ||
    /\.(mp3|wav|ogg|flac|aac|m4a|opus|webm|wma|aiff?)$/i.test(n)
  ) {
    return 'audio';
  }
  if (
    t.startsWith('text/') ||
    /\.(txt|md|json|csv|tsv|xml|html?|css|js|ts|jsx|tsx|log|yaml|yml|ini)$/i.test(n)
  ) {
    return 'text';
  }
  return 'other';
}

/** Whether a tool can open a file. A browser calls every WebM a video, though many hold only sound, so sound tools take those as well. */
export const takes = (t: ToolDefinition, f: File) => { const k = classifyFile(f); return opens(t, f) || !!t.accepts?.some((a) => a === k || (a === 'audio' && k === 'video' && /\.webm$/i.test(f.name))); };

export interface ContentDetection {
  message: string;
  toolIds: string[];
}

export function detectContent(raw: string): ContentDetection | null {
  const s = raw.trim();
  if (!s) return null;

  if (/^eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(s)) {
    return { message: 'Looks like a JWT token. Decode it?', toolIds: ['jwt', 'b64'] };
  }

  if (/^(\{|\[)[\s\S]*(\}|\])$/.test(s)) {
    try {
      JSON.parse(s);
      return { message: 'Valid JSON detected. Format or convert it?', toolIds: ['json', 'jsoncsv', 'b64'] };
    } catch {
      // ignore invalid JSON
    }
  }

  if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s) || /^(rgb|hsl|hsv|hsb)a?\(|^(hwb|(device-)?cmyk|(ok)?lab|(ok)?lch|xyz|color)\([^()]*\)$/i.test(s)) {
    return { message: 'Color value detected.', toolIds: ['color', 'contrast'] };
  }

  if (/^\d{10}(\d{3})?$/.test(s)) {
    const n = Number(s);
    if ((n > 9e8 && n < 3e9) || (n > 9e11 && n < 3e12)) {
      return { message: 'Unix timestamp detected.', toolIds: ['timestamp'] };
    }
  }

  if (/^data:image\//i.test(s)) {
    return { message: 'Base64 image data URL detected.', toolIds: ['img-b64', 'image-convert'] };
  }

  if (/%[0-9A-Fa-f]{2}/.test(s) && !/\s/.test(s)) {
    return { message: 'URL-encoded string detected.', toolIds: ['url', 'b64'] };
  }

  if (s.length >= 24 && /^[A-Za-z0-9+/]+={0,2}$/.test(s) && s.length % 4 === 0) {
    return { message: 'Looks like Base64 text.', toolIds: ['b64', 'jwt'] };
  }

  if (/^https?:\/\/\S+$/i.test(s)) {
    return { message: 'URL detected. Make a QR code or encode it?', toolIds: ['qr', 'url'] };
  }

  const lines = s.split(/\r?\n/);
  if (lines.length >= 2 && lines[0].includes(',') && lines[1].includes(',')) {
    return { message: 'CSV data detected.', toolIds: ['sheet-studio', 'jsoncsv', 'lines', 'clean'] };
  }

  if (s.length > 140 || lines.length >= 4) {
    return { message: 'Text pasted. What would you like to do with it?', toolIds: ['wc', 'clean', 'lines', 'case', 'diff'] };
  }

  return null;
}

export function extractPreset(query: string): Record<string, unknown> {
  const pre: Record<string, unknown> = {};
  const kb = query.match(/(\d+(?:\.\d+)?)\s*(kb|mb)/i);
  if (kb) {
    const val = parseFloat(kb[1]);
    pre.kb = kb[2].toLowerCase() === 'mb' ? Math.round(val * 1024) : Math.round(val);
  }
  const px = query.match(/(\d{2,4})\s*(?:px|pixels?)/i);
  if (px) pre.width = parseInt(px[1], 10);
  const fmt = query.match(/\b(jpg|jpeg|png|webp|avif|gif|bmp|ico|tiff|tga|qoi|pdf)\b/i);
  if (fmt) pre.fmt = fmt[1].toLowerCase() === 'jpg' ? 'jpeg' : fmt[1].toLowerCase();
  return pre;
}

export function matchTools(
  tools: ToolDefinition[],
  query: string,
  attachedFiles: File[],
  attachedText: string,
): {
  message: string;
  results: ToolDefinition[];
  strong: boolean;
  preset: Record<string, unknown>;
} {
  const q = query.trim();
  const preset = extractPreset(q);

  const fileKinds = Array.from(new Set(attachedFiles.map(classifyFile))).filter((k) => k !== 'other');
  const byId = (ids: string[]) => ids.flatMap((id) => tools.find((t) => t.id === id) ?? []);
  // Any attached text gets text tools, even when it is too short to say more about.
  const content = attachedText ? detectContent(attachedText) ?? { message: 'Text pasted. What would you like to do with it?', toolIds: ['wc', 'document-studio', 'case', 'clean', 'qr', 'b64', 'url', 'hash'] } : detectContent(q);

  if (attachedFiles.length > 0 || (content && !q)) {
    let pool = tools;
    if (fileKinds.length > 0 || attachedFiles.some((f) => tools.some((t) => opens(t, f)))) {
      pool = suggest(tools, attachedFiles);
    } else if (content) {
      pool = byId(content.toolIds);
    }

    // A search fits the files first; words that fit none of their tools search everything.
    const scored = q && (!content || attachedText) ? rank(pool, query) : [];
    if (scored.length) {
      return {
        message: `Best matches for “${q}” with your ${attachedFiles.length} file(s):`,
        results: scored.map((s) => s.tool),
        strong: true,
        preset,
      };
    }

    const msg =
      attachedFiles.length > 0
        ? `${attachedFiles.length === 1 ? attachedFiles[0].name : `${attachedFiles.length} files`} attached. Pick a tool:`
        : content!.message;

    if (!q) return { message: msg, results: pool, strong: true, preset };
  }

  if (content && q && !attachedText) {
    const matched = byId(content.toolIds);
    if (matched.length) {
      return { message: content.message, results: matched, strong: true, preset };
    }
  }

  if (q) {
    const scored = rank(tools, query);
    if (scored.length > 0) {
      return {
        message: `Best matches for “${q}”:`,
        results: scored.slice(0, 12).map((s) => s.tool),
        strong: true,
        preset,
      };
    }
    const popular = tools.filter((t) => t.popular);
    return {
      message: `No exact match for “${q}”. Try other words or pick a popular tool:`,
      results: popular,
      strong: false,
      preset,
    };
  }

  return {
    message: 'What do you need? Type it, paste something, or drop a file.',
    results: tools,
    strong: false,
    preset,
  };
}
