/** Base64 and links, on bytes. */
export function toBase64(b: Uint8Array, web = false): string {
  // In pieces: a call cannot take millions of arguments.
  let out = ''; for (let i = 0; i < b.length; i += 0x6000) out += btoa(String.fromCharCode(...b.subarray(i, i + 0x6000))); return web ? out.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : out;
}
/** Reads both kinds of Base64, with or without line breaks, padding or a `data:` in front. Null when it is none. */
export function fromBase64(text: string): { bytes: Uint8Array<ArrayBuffer>; type?: string } | null {
  const data = /^\s*data:([^;,\s]*)(?:;[^,]*)?;base64,/i.exec(text), s = (data ? text.slice(data[0].length) : text).replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
  if (!/^[A-Za-z0-9+/]*$/.test(s) || s.length % 4 === 1) return null; try { const bin = atob(s), bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i); return { bytes, type: data?.[1] || undefined }; } catch { return null; }
}
export const asText = (b: Uint8Array): string | null => { try { const s = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(b); return /[\0-\x08\x0e-\x1a\x1c-\x1f]/.test(s) ? null : s; } catch { return null; } };
const KINDS: [RegExp, string, string][] = [[/^89504e47/, 'image/png', 'png'], [/^ffd8ff/, 'image/jpeg', 'jpg'], [/^47494638/, 'image/gif', 'gif'], [/^52494646.{8}57454250/, 'image/webp', 'webp'], [/^52494646.{8}57415645/, 'audio/wav', 'wav'], [/^25504446/, 'application/pdf', 'pdf'], [/^504b0304/, 'application/zip', 'zip'], [/^1f8b/, 'application/gzip', 'gz'], [/^424d/, 'image/bmp', 'bmp'], [/^00000100/, 'image/x-icon', 'ico'], [/^(494433|fffb|fff3)/, 'audio/mpeg', 'mp3'], [/^4f676753/, 'audio/ogg', 'ogg'], [/^.{8}66747970/, 'video/mp4', 'mp4'], [/^774f4632/, 'font/woff2', 'woff2']];
/** What a file is by its first bytes. */
export function kindOf(b: Uint8Array): { type: string; ext: string } { const head = [...b.subarray(0, 16)].map((x) => x.toString(16).padStart(2, '0')).join(''), k = KINDS.find(([r]) => r.test(head)); if (k) return { type: k[1], ext: k[2] }; const s = asText(b.subarray(0, 300)); return s && /<svg[\s>]/i.test(s) ? { type: 'image/svg+xml', ext: 'svg' } : { type: 'application/octet-stream', ext: 'bin' }; }
/** Long enough and shaped so that it is hardly a word somebody wants to encode. */
export function looksBase64(text: string) { const s = text.trim(); if (/^data:[^,]*;base64,/i.test(s)) return true; if (s.length < 8 || /\s/.test(s.replace(/\r?\n/g, ''))) return false; const d = /[=+/\d_-]|[a-z][A-Z]/.test(s) ? fromBase64(s) : null; return !!d && d.bytes.length > 3 && (asText(d.bytes) !== null || kindOf(d.bytes).ext !== 'bin'); }

export type Scope = 'value' | 'link';
export const encodeUrl = (s: string, scope: Scope, plus: boolean) => { const out = scope === 'link' ? encodeURI(s).replace(/%25([0-9a-f]{2})/gi, '%$1').replace(/%5B/g, '[').replace(/%5D/g, ']') : encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`); return plus ? out.replace(/%20/g, '+') : out; };
export const decodeUrl = (s: string, plus: boolean) => decodeURIComponent(plus ? s.replace(/\+/g, ' ') : s);
export interface Parts { host: string; path: string; hash: string; user: string; scheme: string; query: [string, string][] }
/** A link in its parts, each one readable. Null for anything that is no link. */
export function partsOf(text: string): Parts | null {
  const s = text.trim(); if (!s || /\s/.test(s)) return null; const own = /^[a-z][a-z0-9+.-]*:\/\//i.test(s); if (!own && !/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#:]|$)/i.test(s)) return null;
  try { const u = new URL(own ? s : `https://${s}`), read = (x: string) => { try { return decodeURIComponent(x); } catch { return x; } }; return { scheme: own ? u.protocol.replace(':', '') : '', host: u.host, path: u.pathname === '/' ? '' : read(u.pathname), hash: read(u.hash.slice(1)), user: read(u.username), query: [...u.searchParams] }; } catch { return null; }
}
