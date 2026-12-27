import { asText, fromBase64 } from './encode';
export interface Token { head: Record<string, unknown>; body: unknown; signed: string; signature: Uint8Array<ArrayBuffer> }
/** The parts of a token, or null. It may stand behind "Bearer" or in quotes. */
export function readToken(text: string): Token | null {
  const s = text.replace(/^[\s\S]*\bbearer\s+/i, '').replace(/\s+/g, ''), m = /([\w-]{4,})\.([\w-]*)\.([\w-]*)/.exec(s) ?? /([\w-]{4,})\.([\w-]{2,})/.exec(s); if (!m) return null;
  const json = (c: string) => { const b = fromBase64(c), x = b && new TextDecoder().decode(b.bytes); return x ? JSON.parse(x) : undefined; };
  try { const head = json(m[1]); if (!head || typeof head !== 'object') return null; const raw = fromBase64(m[2]); let body: unknown; try { body = json(m[2]); } catch { body = raw ? asText(raw.bytes) : null; } if (body === undefined || body === null) return null; return { head, body, signed: `${m[1]}.${m[2]}`, signature: fromBase64(m[3] ?? '')?.bytes ?? new Uint8Array() }; } catch { return null; }
}
const SHA = { 256: 'SHA-256', 384: 'SHA-384', 512: 'SHA-512' } as const, CURVE = { 256: 'P-256', 384: 'P-384', 512: 'P-521' } as const;
/** Checks the signature with a shared secret, a public key in PEM, or a JWK or the set it stands in. Throws when the key does not suit. */
export async function verify(t: Token, key: string, coded: boolean): Promise<boolean> {
  const alg = String(t.head.alg ?? ''), n = Number(alg.slice(-3)) as 256, kind = alg.slice(0, 2), data = new TextEncoder().encode(t.signed), k = key.trim(); if (!SHA[n] && alg !== 'EdDSA') throw new Error('alg');
  const how = kind === 'HS' ? { name: 'HMAC', hash: SHA[n] } : kind === 'RS' ? { name: 'RSASSA-PKCS1-v1_5', hash: SHA[n] } : kind === 'PS' ? { name: 'RSA-PSS', hash: SHA[n] } : kind === 'ES' ? { name: 'ECDSA', namedCurve: CURVE[n] } : { name: 'Ed25519' }; let own: CryptoKey;
  if (k.startsWith('{')) { const j = JSON.parse(k), jwk = Array.isArray(j.keys) ? (j.keys.find((x: { kid?: string }) => x.kid === t.head.kid) ?? j.keys[0]) : j; delete jwk.key_ops; delete jwk.use; delete jwk.d; own = await crypto.subtle.importKey('jwk', jwk, how, false, ['verify']); }
  else if (kind === 'HS') { const raw = coded ? fromBase64(k)?.bytes : new TextEncoder().encode(key); if (!raw?.length) throw new Error('key'); own = await crypto.subtle.importKey('raw', raw, how, false, ['verify']); }
  else { const b = fromBase64(k.replace(/-----[^-]+-----/g, '')); if (!b || !/PUBLIC KEY/.test(k)) throw new Error('key'); own = await crypto.subtle.importKey('spki', b.bytes, how, false, ['verify']); }
  return crypto.subtle.verify(kind === 'PS' ? { name: 'RSA-PSS', saltLength: n / 8 } : kind === 'ES' ? { name: 'ECDSA', hash: SHA[n] } : how.name, own, t.signature, data);
}
export const TIMES = ['iat', 'nbf', 'exp', 'auth_time'] as const;
