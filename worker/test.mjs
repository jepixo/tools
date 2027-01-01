/* The server against a database and bucket that live only in memory. Run: npm run test:worker */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { build } from 'esbuild';
import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { convertV4MiniflareOptions, Miniflare } from 'miniflare';

let mf, db, key, other;
const sign = (sub, { aud = 'jepixo-suite', verified = true, exp = '1h', with: k = key } = {}) => new SignJWT({ email: `${sub}@example.com`, email_verified: verified })
  .setProtectedHeader({ alg: 'RS256', kid: 't' }).setSubject(sub).setAudience(aud).setIssuer(`https://securetoken.google.com/${aud}`).setIssuedAt().setExpirationTime(exp).sign(k);
const call = async (who, method, path, { body, headers = {} } = {}) => mf.dispatchFetch(`http://site${path}`, { method, body, headers: { ...headers, ...(who && { authorization: `Bearer ${who.includes('.') ? who : await sign(who)}` }) } });
const bytes = (text) => new TextEncoder().encode(text);
const save = (who, id, { base = 0, files = [], text = 'work' } = {}) => {
  const form = new FormData(); form.set('meta', JSON.stringify({ kind: 'video', name: 'Clip', base, files })); form.set('data', new Blob([text]));
  const made = new Response(form);
  return made.arrayBuffer().then((body) => call(who, 'PUT', `/api/projects/${id}`, { body, headers: { 'content-type': made.headers.get('content-type') } }));
};
const paid = (uid, until = Date.now() + 1e9) => db.prepare("UPDATE users SET plan = 'basic', paid_until = ? WHERE uid = ?").bind(until, uid).run();

before(async () => {
  const pair = await generateKeyPair('RS256'); key = pair.privateKey; other = (await generateKeyPair('RS256')).privateKey;
  const out = await build({ entryPoints: ['worker/test-entry.ts'], bundle: true, write: false, format: 'esm', conditions: ['workerd', 'worker', 'browser'] });
  mf = new Miniflare(convertV4MiniflareOptions({ modules: true, script: out.outputFiles[0].text, compatibilityDate: '2026-04-01', serviceBindings: { ASSETS: (r) => { const p = new URL(r.url).pathname; return p === '/' ? new Response('the app') : p.startsWith('/assets/pro/') ? new Response('studio code') : p === '/docs/404.html' ? new Response('docs missing') : new Response('', { status: 404 }); } }, d1Databases: ['DB'], r2Buckets: ['FILES'], bindings: { PAYU_TEST_KEY: 'key', PAYU_TEST_SALT: 'salt', PAYU_LIVE_KEY: 'live-key', PAYU_LIVE_SALT: 'live-salt', TEST_KEYS: JSON.stringify({ keys: [{ ...(await exportJWK(pair.publicKey)), kid: 't', alg: 'RS256' }] }) } }));
  db = await mf.getD1Database('DB');
  for (const sql of readdirSync('worker/migrations').sort().map((f) => readFileSync(`worker/migrations/${f}`, 'utf8')).join('').replace(/^--.*$/gm, '').split(';')) if (sql.trim()) await db.prepare(sql).run();
});
after(() => mf?.dispose());

test('only a good token for this project gets in', async () => {
  for (const who of [null, 'x.y.z', await sign('a', { aud: 'another' }), await sign('a', { exp: Math.floor(Date.now() / 1000) - 60 }), await sign('a', { with: other })]) assert.equal((await call(who, 'GET', '/api/me')).status, 401);
  assert.equal((await call(await sign('a', { verified: false }), 'GET', '/api/me')).status, 403);
  assert.equal((await call('a', 'GET', '/api/me')).status, 200);
});

test('nothing goes up without a paid plan', async () => {
  assert.equal((await call('free', 'PUT', '/api/files/one', { body: bytes('hello') })).status, 402);
  assert.equal((await save('free', 'p')).status, 402);
});

test('each user reaches their own files and nobody else’s', async () => {
  for (const uid of ['alice', 'bob']) { await call(uid, 'GET', '/api/me'); await paid(uid); }
  assert.equal((await call('alice', 'PUT', '/api/files/pic', { body: bytes('secret picture') })).status, 201);
  assert.equal((await save('alice', 'film', { files: ['pic'], text: 'secret film' })).status, 200);
  const mine = await call('alice', 'GET', '/api/files/pic');
  assert.equal(await mine.text(), 'secret picture'); assert.equal(mine.headers.get('content-disposition'), 'attachment');
  assert.equal(await (await call('alice', 'GET', '/api/projects/film')).text(), 'secret film');
  for (const path of ['/api/files/pic', '/api/projects/film', '/api/files/..%2Falice%2Ff%2Fpic']) assert.notEqual((await call('bob', 'GET', path)).status, 200, path);
  assert.equal((await call('bob', 'DELETE', '/api/projects/film')).status, 404);
  for (const path of ['/api/files', '/api/projects']) assert.deepEqual(await (await call('bob', 'GET', path)).json(), []);
  assert.equal((await save('bob', 'steal', { files: ['pic'] })).status, 400);
  // Bob's file of the same name is his own, and leaves Alice's as it was.
  await call('bob', 'PUT', '/api/files/pic', { body: bytes('bob') });
  assert.equal(await (await call('alice', 'GET', '/api/files/pic')).text(), 'secret picture');
});

test('a save over somebody’s newer one is refused', async () => {
  assert.equal((await save('alice', 'film', { base: 0 })).status, 409);
  assert.deepEqual(await (await save('alice', 'film', { base: 1, files: ['pic'], text: 'second' })).json(), { version: 2 });
  assert.equal((await save('alice', 'film', { base: 1 })).status, 409);
  assert.equal(await (await call('alice', 'GET', '/api/projects/film')).text(), 'second');
});

test('the plan’s room is the limit', async () => {
  await call('full', 'GET', '/api/me'); await paid('full');
  await db.prepare("INSERT INTO files VALUES ('full', 'big', ?, 1, ?)").bind(5 * 1024 ** 3 - 3, Date.now()).run();
  assert.equal((await call('full', 'PUT', '/api/files/more', { body: bytes('12345') })).status, 413);
  assert.equal((await save('full', 'p', { text: '12345' })).status, 413);
});

test('a large file goes up in parts and comes back whole', async () => {
  await call('carol', 'GET', '/api/me'); await paid('carol');
  const PART = 50 * 1024 ** 2, big = new Uint8Array(PART + 10).fill(7);
  const { upload } = await (await call('carol', 'POST', `/api/files/film/parts?size=${big.length}`)).json();
  // Until it is finished it is not there for a project to use.
  assert.deepEqual(await (await call('carol', 'GET', '/api/files')).json(), []);
  assert.equal((await call('bob', 'PUT', `/api/files/film/parts/1?upload=${upload}`, { body: bytes('x') })).status, 404);
  assert.equal((await call('carol', 'PUT', `/api/files/film/parts/3?upload=${upload}`, { body: bytes('x') })).status, 400);
  const sent = [];
  for (const n of [1, 2]) sent.push(await (await call('carol', 'PUT', `/api/files/film/parts/${n}?upload=${upload}`, { body: big.slice((n - 1) * PART, n * PART) })).json());
  assert.equal((await call('carol', 'POST', `/api/files/film/parts?upload=${upload}`, { body: JSON.stringify(sent) })).status, 201);
  assert.equal((await (await call('carol', 'GET', '/api/files/film')).arrayBuffer()).byteLength, big.length);
});

test('after a plan ends the files can still be taken out and deleted', async () => {
  await paid('alice', 1);
  assert.equal((await call('alice', 'GET', '/api/projects/film')).status, 200);
  assert.equal((await save('alice', 'film', { base: 2 })).status, 402);
  assert.equal((await call('alice', 'DELETE', '/api/projects/film')).status, 200);
  assert.equal((await call('alice', 'GET', '/api/projects/film')).status, 404);
});

const sha = (parts) => createHash('sha512').update(parts.join('|')).digest('hex');
const buy = async (who, item) => (await call(who, 'POST', '/api/pay', { body: JSON.stringify({ item, phone: '9999999999' }), headers: { origin: 'http://app' } }));
/** What PayU would post back for an order. */
const back = (f, { status = 'success', salt = 'salt', amount = f.amount } = {}) => {
  const hash = sha([salt, status, '', '', '', '', '', '', '', '', '', '', f.email, f.firstname, f.productinfo, amount, f.txnid, f.key]);
  return mf.dispatchFetch('http://site/api/pay/return', { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ ...f, amount, status, hash, mihpayid: '1' }).toString() });
};
const me = async (who) => (await call(who, 'GET', '/api/me')).json();

test('a plan changes only on an answer PayU signed, and once', async () => {
  const { action, fields } = await (await buy('dina', 'basic-month')).json();
  assert.equal(action, 'https://test.payu.in/_payment'); assert.equal(fields.amount, '30.00'); assert.equal(fields.surl, 'http://app/api/pay/return');
  assert.equal(fields.hash, sha(['key', fields.txnid, '30.00', 'basic-month', fields.firstname, fields.email, '', '', '', '', '', '', '', '', '', '', 'salt']));
  for (const bad of [{ salt: 'guess' }, { amount: '1.00' }, { status: 'failure' }]) assert.equal((await back(fields, bad)).headers.get('location'), '/?paid=no');
  assert.equal((await me('dina')).plan, 'free');
  assert.equal((await back(fields)).headers.get('location'), '/?paid=yes');
  const once = await me('dina'); assert.equal(once.plan, 'basic'); assert.ok(once.room > 0);
  await back(fields); assert.equal((await me('dina')).paidUntil, once.paidUntil);
});

test('paying again adds time, a dearer plan keeps what was paid for, and a cheaper one is refused', async () => {
  const pay = async (item) => back((await (await buy('dina', item)).json()).fields);
  const start = (await me('dina')).paidUntil;
  await pay('basic-month'); const twice = (await me('dina')).paidUntil; assert.equal(Math.round((twice - start) / 864e5), 30);
  await pay('pro-month'); const pro = await me('dina'); assert.equal(pro.plan, 'pro'); assert.ok(pro.paidUntil > Date.now() + 35 * 864e5);
  assert.equal((await buy('dina', 'day')).status, 409);
  const past = await (await call('dina', 'GET', '/api/payments')).json();
  assert.ok(past.length >= 3 && past.every((p) => p.status !== 'started'));
  assert.deepEqual(await (await call('bob', 'GET', '/api/payments')).json(), []);
  assert.equal((await buy('dina', 'free-forever')).status, 400);
});

test('a studio’s code goes only to a browser with a paid plan', async () => {
  const file = (cookie) => mf.dispatchFetch('http://site/assets/pro/VideoStudioTool.js', cookie ? { headers: { cookie } } : {});
  assert.equal((await file()).status, 403); assert.equal((await file(`jpxo_pro=${'0'.repeat(64)}`)).status, 403);
  await call('eve', 'GET', '/api/me');
  assert.equal((await call('eve', 'POST', '/api/session')).status, 402);
  await paid('eve');
  const made = await call('eve', 'POST', '/api/session'); assert.equal(made.status, 200);
  const set = made.headers.get('set-cookie'); assert.match(set, /HttpOnly/); assert.match(set, /Path=\/assets\/pro\//);
  const cookie = set.split(';')[0];
  assert.equal(await (await file(cookie)).text(), 'studio code');
  await paid('eve', 1); assert.equal((await file(cookie)).status, 403);
});

test('an address of a page gets the app, and a missing file stays missing', async () => {
  const get = async (path, accept = 'text/html') => { const r = await mf.dispatchFetch(`http://site${path}`, { headers: { accept } }); return [r.status, await r.text()]; };
  assert.deepEqual(await get('/video-studio'), [200, 'the app']);
  assert.deepEqual(await get('/account?paid=yes'), [200, 'the app']);
  assert.deepEqual(await get('/docs/nothing'), [404, 'docs missing']);
  assert.equal((await get('/assets/gone.js', '*/*'))[0], 404);
});
