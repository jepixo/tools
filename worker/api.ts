/* The server: who is asking, what their plan allows, and their own files. Nothing here takes a user's name from the
   request: it comes from the signed token alone, and every row and object is looked up under it. */
import { jwtVerify, type JWTVerifyGetKey } from 'jose';
import { answer, order, type PayEnv } from './pay';
import { STORAGE } from './plans';
import { code, open } from './gate';

export interface Env extends PayEnv { FILES: R2Bucket; ASSETS: Fetcher }

const PROJECT = 'jepixo-suite';
const GB = 1024 ** 3;
/** A request to a Worker may be 100 MB at most, so larger files go up in parts of this size, all but the last. */
export const PART = 50 * 1024 ** 2;
const FILE_MAX = 95 * 1024 ** 2, PROJECT_MAX = 20 * 1024 ** 2;
/** A file no project uses is kept this long, as it may have just gone up for a project that is still to be saved. */
const SPARE = 24 * 3600 * 1000;

class No extends Error { constructor(readonly status: number, message: string, readonly more: object = {}) { super(message); } }
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
/** Always a download, so nothing a user stored can run as a page of this site. */
const download = (body: ReadableStream, more: Record<string, string> = {}) => new Response(body, { headers: { 'content-type': 'application/octet-stream', 'content-disposition': 'attachment', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store', ...more } });

interface User { uid: string; email: string }
async function who(request: Request, keys: JWTVerifyGetKey): Promise<User> {
  const token = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1]; if (!token) throw new No(401, 'sign-in');
  const { payload } = await jwtVerify(token, keys, { issuer: `https://securetoken.google.com/${PROJECT}`, audience: PROJECT, algorithms: ['RS256'], requiredClaims: ['sub', 'exp', 'iat'] }).catch(() => { throw new No(401, 'sign-in'); });
  if (!payload.sub) throw new No(401, 'sign-in');
  if (payload.email_verified !== true) throw new No(403, 'unverified');
  return { uid: payload.sub, email: String(payload.email ?? '') };
}

async function account(env: Env, user: User) {
  await env.DB.prepare('INSERT INTO users (uid, email, created) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(user.uid, user.email, Date.now()).run();
  const row = (await env.DB.prepare('SELECT plan, paid_until FROM users WHERE uid = ?').bind(user.uid).first<{ plan: string; paid_until: number }>())!;
  const used = (await env.DB.prepare(USED).bind(user.uid).first<number>('n'))!;
  return { plan: row.plan, paidUntil: row.paid_until, used, room: row.paid_until > Date.now() ? (STORAGE[row.plan] ?? 0) * GB : 0 };
}
const USED = 'SELECT (SELECT COALESCE(SUM(size), 0) FROM files WHERE uid = ?1) + (SELECT COALESCE(SUM(size), 0) FROM projects WHERE uid = ?1) AS n';

/** Lets go of files that no project uses any more. */
async function sweep(env: Env, uid: string) {
  const { results } = await env.DB.prepare('SELECT id FROM files WHERE uid = ?1 AND created < ?2 AND id NOT IN (SELECT j.value FROM projects p, json_each(p.files) j WHERE p.uid = ?1) LIMIT 500').bind(uid, Date.now() - SPARE).all<{ id: string }>();
  if (!results.length) return;
  await env.FILES.delete(results.map((f) => `u/${uid}/f/${f.id}`));
  await env.DB.batch(results.map((f) => env.DB.prepare('DELETE FROM files WHERE uid = ? AND id = ?').bind(uid, f.id)));
}

/** Takes the room for a file before its bytes arrive, in one step, so uploads side by side cannot both use the last of it. */
async function reserve(env: Env, user: User, id: string, size: number) {
  const { room } = await account(env, user); if (!room) throw new No(402, 'plan');
  await env.DB.prepare('DELETE FROM files WHERE uid = ? AND id = ?').bind(user.uid, id).run();
  const taken = await env.DB.prepare(`INSERT INTO files (uid, id, size, created) SELECT ?1, ?2, ?3, ?4 WHERE (${USED}) + ?3 <= ?5`).bind(user.uid, id, size, Date.now(), room).run();
  if (!taken.meta.changes) throw new No(413, 'full');
}
const forget = (env: Env, uid: string, id: string) => env.DB.prepare('DELETE FROM files WHERE uid = ? AND id = ?').bind(uid, id).run();
const arrived = (env: Env, uid: string, id: string) => env.DB.prepare('UPDATE files SET ready = 1 WHERE uid = ? AND id = ?').bind(uid, id).run();
/** A file never changes under its name, so one that is there already stays. */
const there = async (env: Env, uid: string, id: string) => !!(await env.DB.prepare('SELECT 1 FROM files WHERE uid = ? AND id = ? AND ready = 1').bind(uid, id).first()) && !!(await env.FILES.head(`u/${uid}/f/${id}`));

/** A large file: start with its size, send the parts in order of number, then say which arrived. */
async function parts(request: Request, env: Env, user: User, id: string, part: string | undefined): Promise<Response> {
  const key = `u/${user.uid}/f/${id}`, url = new URL(request.url), upload = url.searchParams.get('upload');
  if (!upload) {
    if (request.method !== 'POST' || part) throw new No(405, 'method');
    const size = Number(url.searchParams.get('size')); if (!Number.isInteger(size) || size <= 0) throw new No(411, 'length');
    if (await there(env, user.uid, id)) return json({ stored: true });
    await reserve(env, user, id, size);
    return json({ upload: (await env.FILES.createMultipartUpload(key)).uploadId }, 201);
  }
  const row = await env.DB.prepare('SELECT size FROM files WHERE uid = ? AND id = ? AND ready = 0').bind(user.uid, id).first<{ size: number }>(); if (!row) throw new No(404, 'missing');
  const multi = env.FILES.resumeMultipartUpload(key, upload);
  if (request.method === 'PUT' && part) {
    const n = Number(part), length = Number(request.headers.get('content-length'));
    // No part past the end, and none longer than a part, so what is stored cannot outgrow the room that was taken.
    if (!request.body || !Number.isInteger(n) || n < 1 || n > Math.ceil(row.size / PART) || !(length > 0 && length <= PART)) throw new No(400, 'part');
    return json(await multi.uploadPart(n, request.body));
  }
  if (request.method !== 'POST' || part) throw new No(405, 'method');
  const sent = (await request.json().catch(() => null)) as R2UploadedPart[] | null; if (!Array.isArray(sent) || !sent.length || sent.length > Math.ceil(row.size / PART)) throw new No(400, 'part');
  const done = await multi.complete(sent).catch(() => { throw new No(400, 'part'); });
  if (done.size !== row.size) { await env.FILES.delete(key); await forget(env, user.uid, id); throw new No(400, 'length'); }
  await arrived(env, user.uid, id);
  return json({ stored: true }, 201);
}

async function files(request: Request, env: Env, user: User, id: string | undefined): Promise<Response> {
  if (!id) {
    if (request.method !== 'GET') throw new No(405, 'method');
    return json((await env.DB.prepare('SELECT id, size FROM files WHERE uid = ? AND ready = 1').bind(user.uid).all()).results);
  }
  const key = `u/${user.uid}/f/${id}`;
  if (request.method === 'GET') {
    const got = await env.FILES.get(key); if (!got) throw new No(404, 'missing');
    return download(got.body);
  }
  if (request.method !== 'PUT') throw new No(405, 'method');
  const size = Number(request.headers.get('content-length'));
  if (!request.body || !Number.isInteger(size) || size <= 0) throw new No(411, 'length');
  if (size > FILE_MAX) throw new No(413, 'too-large');
  if (await there(env, user.uid, id)) return json({ stored: true });
  await reserve(env, user, id, size);
  try { await env.FILES.put(key, request.body); await arrived(env, user.uid, id); }
  catch (e) { await forget(env, user.uid, id); throw e; }
  return json({ stored: true }, 201);
}

interface Saved { version: number; size: number; object: string }
const find = (env: Env, uid: string, id: string) => env.DB.prepare('SELECT version, size, object FROM projects WHERE uid = ? AND id = ?').bind(uid, id).first<Saved>();

async function projects(request: Request, env: Env, user: User, id: string | undefined): Promise<Response> {
  if (!id) {
    if (request.method !== 'GET') throw new No(405, 'method');
    return json((await env.DB.prepare('SELECT id, kind, name, version, size, updated FROM projects WHERE uid = ? ORDER BY updated DESC').bind(user.uid).all()).results);
  }
  const was = await find(env, user.uid, id);
  if (request.method === 'GET') {
    const got = was && await env.FILES.get(was.object); if (!was || !got) throw new No(404, 'missing');
    return download(got.body, { 'x-version': String(was.version) });
  }
  if (request.method === 'DELETE') {
    if (!was) throw new No(404, 'missing');
    await env.DB.prepare('DELETE FROM projects WHERE uid = ? AND id = ?').bind(user.uid, id).run();
    await env.FILES.delete(was.object); await sweep(env, user.uid);
    return json({ deleted: true });
  }
  if (request.method !== 'PUT') throw new No(405, 'method');
  if (!(Number(request.headers.get('content-length')) <= PROJECT_MAX + 1024 * 1024)) throw new No(413, 'too-large');
  const { room, used } = await account(env, user); if (!room) throw new No(402, 'plan');
  const form = await request.formData().catch(() => { throw new No(400, 'form'); });
  const data = form.get('data') as unknown as Blob | string | null;
  let meta: { kind?: unknown; name?: unknown; base?: unknown; files?: unknown };
  try { meta = JSON.parse(String(form.get('meta'))) ?? {}; } catch { throw new No(400, 'form'); }
  const { kind, name, base, files: list } = meta;
  if (!data || typeof data === 'string' || typeof kind !== 'string' || kind.length > 20 || typeof name !== 'string' || name.length > 300 || !Number.isInteger(base) || !Array.isArray(list) || list.length > 5000 || !list.every((f) => typeof f === 'string')) throw new No(400, 'form');
  if (data.size > PROJECT_MAX) throw new No(413, 'too-large');
  if ((was?.version ?? 0) !== base) throw new No(409, 'changed', { version: was?.version ?? 0 });
  if (used - (was?.size ?? 0) + data.size > room) throw new No(413, 'full');
  const wanted = JSON.stringify([...new Set(list)]);
  const missing = (await env.DB.prepare('SELECT value AS id FROM json_each(?2) WHERE value NOT IN (SELECT id FROM files WHERE uid = ?1 AND ready = 1)').bind(user.uid, wanted).all<{ id: string }>()).results;
  if (missing.length) throw new No(400, 'files', { missing: missing.map((m) => m.id) });
  // The new copy goes under a name of its own, and the row is moved to it only if nobody saved in between.
  const object = `u/${user.uid}/p/${crypto.randomUUID()}`, version = (was?.version ?? 0) + 1;
  await env.FILES.put(object, await data.arrayBuffer());
  const done = await (was
    ? env.DB.prepare('UPDATE projects SET kind = ?3, name = ?4, version = ?5, size = ?6, files = ?7, object = ?8, updated = ?9 WHERE uid = ?1 AND id = ?2 AND version = ?10').bind(user.uid, id, kind, name, version, data.size, wanted, object, Date.now(), was.version)
    : env.DB.prepare('INSERT INTO projects (uid, id, kind, name, version, size, files, object, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING').bind(user.uid, id, kind, name, version, data.size, wanted, object, Date.now())
  ).run();
  if (!done.meta.changes) { await env.FILES.delete(object); throw new No(409, 'changed', { version: (await find(env, user.uid, id))?.version ?? 0 }); }
  if (was) await env.FILES.delete(was.object);
  await sweep(env, user.uid);
  return json({ version });
}

/** `keys` are those Google signs its tokens with. The tests bring their own. */
export async function handle(request: Request, env: Env, keys: JWTVerifyGetKey): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname.startsWith('/assets/pro/')) return code(request, env);
  if (!url.pathname.startsWith('/api/')) {
    const got = await env.ASSETS.fetch(request);
    if (got.status !== 404 || request.method !== 'GET' || !request.headers.get('accept')?.includes('text/html')) return got;
    if (!url.pathname.startsWith('/docs/')) return env.ASSETS.fetch(new Request(new URL('/', url), request));
    const page = await env.ASSETS.fetch(new Request(new URL('/docs/404.html', url), request));
    return new Response(page.body, { status: 404, headers: page.headers });
  }
  try {
    // PayU calls these without a sign-in: its signature is what is checked.
    if (request.method === 'POST' && (url.pathname === '/api/pay/return' || url.pathname === '/api/pay/webhook')) {
      const sent = request.headers.get('content-type')?.includes('json') ? await request.json().catch(() => null) : Object.fromEntries(await request.formData().catch(() => new FormData()));
      const good = await answer(env, (sent ?? {}) as Record<string, string>);
      return url.pathname === '/api/pay/return' ? new Response(null, { status: 303, headers: { location: `/?paid=${good ? 'yes' : 'no'}` } }) : json({ good });
    }
    const [, , kind, raw, ...rest] = url.pathname.split('/'), user = await who(request, keys);
    let id: string | undefined; try { id = raw ? decodeURIComponent(raw) : undefined; } catch { throw new No(400, 'id'); }
    const inParts = kind === 'files' && rest[0] === 'parts' && rest.length <= 2;
    if ((rest.length && !inParts) || (id !== undefined && !/^[^/\\\x00-\x1f]{1,200}$/.test(id))) throw new No(400, 'id');
    if (kind === 'me' && !id && request.method === 'GET') return json(await account(env, user));
    if (inParts && id) return await parts(request, env, user, id, rest[1]);
    if (kind === 'pay' && !id && request.method === 'POST') {
      await account(env, user);
      const asked = (await request.json().catch(() => null)) as { item?: unknown; phone?: unknown } | null, made = await order(env, user, asked?.item, asked?.phone, request.headers.get('origin') ?? url.origin);
      return json(made.body, made.status);
    }
    if (kind === 'session' && !id && request.method === 'POST') {
      const made = await open(env, user.uid, url.protocol === 'https:'); if (!made) throw new No(402, 'plan');
      return Response.json({ until: made.until }, { headers: { 'set-cookie': made.cookie, 'cache-control': 'no-store' } });
    }
    if (kind === 'payments' && !id && request.method === 'GET') return json((await env.DB.prepare("SELECT txnid, item, rupees, status, created FROM payments WHERE uid = ? AND status != 'started' ORDER BY created DESC LIMIT 100").bind(user.uid).all()).results);
    if (kind === 'files') return await files(request, env, user, id);
    if (kind === 'projects') return await projects(request, env, user, id);
    throw new No(404, 'missing');
  } catch (e) {
    if (e instanceof No) return json({ error: e.message, ...e.more }, e.status);
    console.error(e); return json({ error: 'server' }, 500);
  }
}
