/* The studios' own code (assets/pro/) is handed only to a browser with a paid plan. The app asks for a cookie with
   its sign-in, and the cookie is what comes with each file. */
export interface GateEnv { DB: D1Database; ASSETS: Fetcher }

const DAY = 24 * 3600 * 1000, NAME = 'jpxo_pro';
const hash = async (text: string) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');

/** The cookie for a signed-in user, or nothing without a paid plan. */
export async function open(env: GateEnv, uid: string, secure: boolean): Promise<{ cookie: string; until: number } | null> {
  const now = Date.now(), until = (await env.DB.prepare('SELECT paid_until FROM users WHERE uid = ?').bind(uid).first<number>('paid_until')) ?? 0;
  if (until <= now) return null;
  const token = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join(''), ends = Math.min(until, now + DAY);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE uid = ? AND expires < ?').bind(uid, now),
    env.DB.prepare('INSERT INTO sessions (token, uid, expires) VALUES (?, ?, ?)').bind(await hash(token), uid, ends),
  ]);
  return { cookie: `${NAME}=${token}; Path=/assets/pro/; Max-Age=${Math.floor((ends - now) / 1000)}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`, until };
}

export async function code(request: Request, env: GateEnv): Promise<Response> {
  const token = new RegExp(`(?:^|;\\s*)${NAME}=([0-9a-f]{64})`).exec(request.headers.get('cookie') ?? '')?.[1], now = Date.now();
  const ok = token && await env.DB.prepare('SELECT 1 FROM sessions s JOIN users u ON u.uid = s.uid WHERE s.token = ?1 AND s.expires > ?2 AND u.paid_until > ?2').bind(await hash(token), now).first();
  if (!ok) return new Response('This studio needs a paid plan.', { status: 403, headers: { 'cache-control': 'no-store' } });
  const got = await env.ASSETS.fetch(request), out = new Response(got.body, got);
  out.headers.set('cache-control', 'private, max-age=3600');
  return out;
}
