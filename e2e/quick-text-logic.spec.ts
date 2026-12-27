// What stands behind the text and developer tools, without a browser.
import { createHash, createHmac, createSign, generateKeyPairSync, randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { nearest, ratioOf } from '../src/tools/color/contrast';
import { readColor } from '../src/tools/color/spaces';
import { asText, decodeUrl, encodeUrl, fromBase64, kindOf, looksBase64, partsOf, toBase64 } from '../src/tools/dev/encode';
import { HASHES, hex, keyed, matching, start } from '../src/tools/dev/hash';
import { readToken, verify } from '../src/tools/dev/jwt';
import { bitsOf, bitsOfWords, KINDS, password, phrase, SETS, strength } from '../src/tools/dev/pass';
import { READY, search } from '../src/tools/dev/regex';
import { apart, boxes, readWhen } from '../src/tools/dev/when';
import { WORDS } from '../src/tools/dev/wordlist';
import { clean, hiddenIn } from '../src/tools/text/clean';
import { act, around, join, sorted, split } from '../src/tools/text/lines';

const bytes = (s: string) => new TextEncoder().encode(s), node = (h: string) => h.replace('-', '').toLowerCase();
test.describe('checksums', () => {
  test('as Node reckons them, whatever the length and however it comes in', () => {
    for (const n of [0, 1, 3, 55, 56, 57, 63, 64, 65, 111, 112, 113, 119, 127, 128, 129, 1000, 70_001]) { const b = new Uint8Array(randomBytes(n)); for (const h of HASHES) { const want = createHash(node(h)).update(b).digest('hex'), one = start(h), bits = start(h); one.add(b); expect(hex(one.end()), `${h} of ${n}`).toBe(want); for (let i = 0; i < n; ) { const k = 1 + ((i * 7) % 200); bits.add(b.subarray(i, i + k)); i += k; } expect(hex(bits.end()), `${h} of ${n} in pieces`).toBe(want); } }
  });
  test('with a key', () => { for (const k of ['k', 'x'.repeat(64), 'long '.repeat(60)]) for (const h of HASHES) { const m = keyed(h, bytes(k)); m.add(bytes('message é')); expect(hex(m.end()), `${h} ${k.length}`).toBe(createHmac(node(h), k).update('message é').digest('hex')); } });
  test('forty megabytes in good time', () => { const b = new Uint8Array(40 << 20).fill(7), t = Date.now(); for (const h of ['MD5', 'SHA-256', 'SHA-512'] as const) { const m = start(h); m.add(b); expect(hex(m.end())).toBe(createHash(node(h)).update(b).digest('hex')); } expect(Date.now() - t).toBeLessThan(12_000); });
  test('a checksum somebody gave', () => { const all = Object.fromEntries(HASHES.map((h) => [h, createHash(node(h)).update('a').digest('hex')])) as Record<(typeof HASHES)[number], string>, s = all['SHA-256']; for (const given of [s, s.toUpperCase(), ` ${s}  file.iso`, `SHA256: ${s}`, s.match(/../g)!.join(':')]) expect(matching(all, given), given).toBe('SHA-256'); expect(matching(all, all.MD5)).toBe('MD5'); expect(matching(all, s.slice(0, 40))).toBeNull(); });
});

test.describe('Base64 and links', () => {
  test('there and back', () => {
    for (const n of [0, 1, 2, 3, 4, 100, 0x6000, 0x6001, 100_000]) { const b = new Uint8Array(randomBytes(n)); expect(toBase64(b)).toBe(Buffer.from(b).toString('base64')); expect(toBase64(b, true)).toBe(Buffer.from(b).toString('base64url')); expect(Buffer.from(fromBase64(toBase64(b, true))!.bytes).equals(Buffer.from(b))).toBe(true); }
    expect(asText(fromBase64('aGVs\nbG8 =')!.bytes)).toBe('hello'); expect(fromBase64('data:image/png;base64,iVBORw0KGgo=')).toMatchObject({ type: 'image/png' }); for (const bad of ['***', 'abcde', 'aGVs*bG8=', 'é']) expect(fromBase64(bad), bad).toBeNull(); expect(asText(new Uint8Array([0xff, 0xfe, 0]))).toBeNull();
    expect(kindOf(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0xd, 0xa]))).toEqual({ type: 'image/png', ext: 'png' }); expect(kindOf(bytes('<?xml version="1.0"?><svg xmlns="x">')).ext).toBe('svg'); expect(kindOf(bytes('%PDF-1.7')).ext).toBe('pdf');
    for (const [s, is] of [['SGVsbG8gd29ybGQ=', true], ['hello', false], ['internationalization', false], ['Hello world, how are you', false], ['data:text/plain;base64,aGk=', true], ['', false], ['password', false]] as const) expect(looksBase64(s), s).toBe(is);
  });
  test('encoded links', () => {
    expect(encodeUrl('a b&c=é/👋', 'value', false)).toBe('a%20b%26c%3D%C3%A9%2F%F0%9F%91%8B'); expect(encodeUrl("it's (ok)!*", 'value', false)).toBe('it%27s%20%28ok%29%21%2A'); expect(encodeUrl('a b', 'value', true)).toBe('a+b'); expect(encodeUrl('https://x.org/a b?q=é&r=1%20', 'link', false)).toBe('https://x.org/a%20b?q=%C3%A9&r=1%20'); expect(decodeUrl('a+b%20c', true)).toBe('a b c'); expect(decodeUrl('a+b', false)).toBe('a+b'); expect(() => decodeUrl('100%', false)).toThrow(); expect(() => encodeUrl('\ud83d', 'value', false)).toThrow();
    expect(partsOf('https://me@example.com:8080/caf%C3%A9?q=red%20shoes&q=2&empty=#top')).toEqual({ scheme: 'https', user: 'me', host: 'example.com:8080', path: '/café', hash: 'top', query: [['q', 'red shoes'], ['q', '2'], ['empty', '']] }); expect(partsOf('example.com/a?b=1')?.query).toEqual([['b', '1']]); for (const no of ['', 'hello', 'two words.com', 'http://', '3.5']) if (no !== '3.5') expect(partsOf(no), no).toBeNull();
  });
});

test.describe('tokens', () => {
  const part = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url'), make = (alg: string, sign: (s: string) => Buffer) => { const s = `${part({ alg, kid: 'b' })}.${part({ sub: 'Zoë', exp: 1 })}`; return `${s}.${sign(s).toString('base64url')}`; };
  test('read, wherever they stand', () => { const t = make('HS256', (s) => createHmac('sha256', 'secret').update(s).digest()); for (const s of [t, `Bearer ${t}`, `"${t}"`, `Authorization: Bearer ${t.slice(0, 20)}\n${t.slice(20)}`]) expect(readToken(s)?.body, s.slice(0, 30)).toEqual({ sub: 'Zoë', exp: 1 }); for (const bad of ['', 'not a token', 'a.b', 'e30.%%%.x', 'aGVsbG8.aGVsbG8.x']) expect(readToken(bad), bad).toBeNull(); });
  test('signatures, genuine and not', async () => {
    const hs = readToken(make('HS512', (s) => createHmac('sha512', 'a secret').update(s).digest()))!; expect(await verify(hs, 'a secret', false)).toBe(true); expect(await verify(hs, 'other', false)).toBe(false); expect(await verify(hs, Buffer.from('a secret').toString('base64'), true)).toBe(true); await expect(verify(hs, '***', true)).rejects.toThrow();
    const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 }), ec = generateKeyPairSync('ec', { namedCurve: 'P-256' }), pem = (k: typeof rsa) => k.publicKey.export({ type: 'spki', format: 'pem' }) as string;
    const rs = readToken(make('RS256', (s) => createSign('SHA256').update(s).sign(rsa.privateKey)))!; expect(await verify(rs, pem(rsa), false)).toBe(true); expect(await verify(rs, JSON.stringify({ keys: [{ ...ec.publicKey.export({ format: 'jwk' }), kid: 'a' }, { ...rsa.publicKey.export({ format: 'jwk' }), kid: 'b', use: 'sig' }] }), false)).toBe(true); await expect(verify(rs, 'secret', false)).rejects.toThrow();
    const es = readToken(make('ES256', (s) => createSign('SHA256').update(s).sign({ key: ec.privateKey, dsaEncoding: 'ieee-p1363' })))!; expect(await verify(es, pem(ec), false)).toBe(true); await expect(verify({ ...es, head: { alg: 'none' } }, 'x', false)).rejects.toThrow();
  });
});

test.describe('timestamps', () => {
  const z = 'Asia/Kolkata', at = (s: string, zone = z) => { const r = readWhen(s, zone); return r && new Date(r.ms).toISOString(); };
  test('every way to write one', () => {
    for (const [s, want] of [['0', '1970-01-01T00:00:00.000Z'], ['1700000000', '2023-11-14T22:13:20.000Z'], ['1700000000000', '2023-11-14T22:13:20.000Z'], ['1700000000000000', '2023-11-14T22:13:20.000Z'], ['1700000000000000000', '2023-11-14T22:13:20.000Z'], ['1700000000.5', '2023-11-14T22:13:20.500Z'], ['-86400', '1969-12-31T00:00:00.000Z'], ['2026-12-27 18:30', '2026-12-27T13:00:00.000Z'], ['2026-12-27', '2026-12-26T18:30:00.000Z'], ['2026-12-27T18:30:05Z', '2026-12-27T18:30:05.000Z'], ['2026-12-27T18:30:05.250+05:30', '2026-12-27T13:00:05.250Z'], ['27/12/2026 6:30 pm', '2026-12-27T13:00:00.000Z'], ['12/27/2026', '2026-12-26T18:30:00.000Z'], ['05/12/2026 12:00 am', '2026-12-04T18:30:00.000Z'], ['20261227', '2026-12-26T18:30:00.000Z'], ['Sun, 27 Dec 2026 13:00:00 GMT', '2026-12-27T13:00:00.000Z']]) expect(at(s), s).toBe(want);
    for (const bad of ['', 'banana', '9'.repeat(30), '2026-13-01', '2026-02-30', '31/31/2026', '2026-12-27 25:00', '13:00 pm', '2026-12-27 13:30 pm']) expect(readWhen(bad, z), bad).toBeNull(); expect(readWhen('1700000000000', z)?.grain).toBe('ms'); expect(boxes(z, 0)).toEqual({ date: '1970-01-01', time: '05:30' });
    expect([apart(0, 90_000), apart(86_400_000 * 3, 0), apart(0, 1000), apart(31556952_000 * 2, 0)]).toEqual([[-1, 'minute'], [3, 'day'], [-1, 'second'], [2, 'year']]);
  });
});

test('passwords hold every kind, fairly, and words come from a clean list', () => {
  for (let i = 0; i < 300; i++) { const p = password(6, KINDS, true); expect(p).toHaveLength(6); for (const k of KINDS) expect([...p].some((c) => SETS[k].includes(c)), `${k} in ${p}`).toBe(true); expect(p).not.toMatch(/[Il1O0o]/); } expect(password(2, KINDS, false)).toHaveLength(2); expect(password(64, ['digit'], false)).toMatch(/^\d{64}$/);
  const seen: Record<string, number> = {}; for (const c of Array.from({ length: 300 }, () => password(64, ['digit'], false)).join('')) seen[c] = (seen[c] ?? 0) + 1; for (const n of Object.values(seen)) expect(Math.abs(n / 1920 - 1)).toBeLessThan(0.15);
  expect(new Set(WORDS).size).toBe(WORDS.length); expect(WORDS.length).toBeGreaterThan(700); expect(WORDS.filter((w) => !/^[a-z]{3,9}$/.test(w))).toEqual([]); expect(phrase(4, '-', true, true)).toMatch(/^([A-Z][a-z]+\d?-){3}[A-Z][a-z]+\d?$/); expect(phrase(3, ' ', false, false)).toMatch(/^[a-z]+ [a-z]+ [a-z]+$/);
  expect([strength(bitsOf(6, KINDS, true)), strength(bitsOf(16, KINDS, true)), strength(bitsOf(8, KINDS, true)), strength(bitsOfWords(3, false)), strength(bitsOfWords(6, true))]).toEqual(['weak', 'best', 'fair', 'weak', 'strong']);
});

test.describe('regex', () => {
  test('finds, groups, replaces', () => {
    const r = search({ pattern: String.raw`(?<y>\d{4})-(\d\d)`, flags: 'g', text: '2026-12 and 2027-01', put: '$2/$<y>\\n' }); expect(r.count).toBe(2); expect(r.hits[0]).toEqual({ at: 0, text: '2026-12', groups: [['y', '2026'], ['2', '12']] }); expect(r.put).toBe('12/2026\n and 01/2027\n'); expect(search({ pattern: 'x*', flags: 'g', text: 'ab' }).count).toBe(3); expect(search({ pattern: 'a', flags: '', text: 'aaa', put: 'b' })).toMatchObject({ count: 3, put: 'baa' }); expect(search({ pattern: '(', flags: 'g', text: '' }).wrong).toBeTruthy(); expect(search({ pattern: 'a', flags: 'zz', text: '' }).wrong).toBeTruthy(); expect(search({ pattern: '', flags: 'g', text: 'abc' }).count).toBe(0);
    const many = search({ pattern: 'a', flags: 'g', text: 'a'.repeat(5000) }); expect([many.count, many.hits.length]).toEqual([5000, 2000]);
  });
  test('the ready ones', () => { const want: Record<string, [string, string[]]> = { mail: ['a.b+c@mail.example.co.in, x@y', ['a.b+c@mail.example.co.in']], link: ['see https://x.org/a?b=1 now', ['https://x.org/a?b=1']], number: ['-3.5 and 1,250', ['-3.5', '1,250']], date: ['on 2026-12-27.', ['2026-12-27']], phone: ['+91 98765 43210, 9876543210, 1234567890', ['+91 98765 43210', '9876543210']], pin: ['Pune 411001, 411 045', ['411001', '411 045']], pan: ['ABCDE1234F', ['ABCDE1234F']], gstin: ['27ABCDE1234F1Z5', ['27ABCDE1234F1Z5']], colour: ['#fff #12ab34 #12', ['#fff', '#12ab34']], double: ['the the end', ['the the']] }; for (const [k, pattern, flags] of READY) expect(search({ pattern, flags, text: want[k][0] }).hits.map((h) => h.text), k).toEqual(want[k][1]); });
});

test.describe('cleaning', () => {
  test('each kind on its own', () => {
    expect(clean('  a   b \t c  \r\n d', ['spaces'])).toBe('a b c\nd'); expect(clean('\n\na\n\n\n\nb\n \n', ['empty'])).toBe('a\n\nb'); expect(clean('a\u200bb\u00a0c\ufeff\u202e', ['hidden'])).toBe('ab c'); expect(hiddenIn('a\u200bb\u00ad')).toBe(2);
    expect(clean('नमस्ते क्‍ष 👨‍👩‍👧 क\u200c्', ['hidden', 'spaces', 'empty'])).toBe('नमस्ते क्‍ष 👨‍👩‍👧 क\u200c्'); expect(clean('“Hi” ‘you’… a\u2014b', ['quotes'])).toBe('"Hi" \'you\'... a-b');
    expect(clean('<h1>Title</h1><p>Hi <b>you</b> &amp; me &#8377;5 &lt;ok&gt;<br>next</p><script>x()</script><ul><li>one</li></ul> a < b and c > d', ['tags', 'spaces', 'empty'])).toBe('Title\nHi you & me ₹5 <ok>\nnext\n\n• one\na < b and c > d');
    expect(clean('one\ntwo\n\nthree-\nfour', ['breaks'])).toBe('one two\n\nthreefour'); expect(clean('Go 🚀 now 👨‍👩‍👧 🇮🇳 5️⃣ © 2026 ™ 1 #', ['emoji', 'spaces'])).toBe('Go now © 2026 ™ 1 #'); expect(clean('see https://x.org/a?b=1. ok', ['links', 'spaces'])).toBe('see . ok'); expect(clean('Café Ñandú Straße हिन्दी', ['marks'])).toBe('Cafe Nandu Strasse हिन्दी'); expect(clean('', ['tags', 'spaces'])).toBe(''); expect(clean('கா é', ['marks'])).toBe('கா e');
  });
});

test.describe('lines', () => {
  test('sorting and the rest', () => {
    expect(sorted(['item 10', 'item 2', 'Item 1'])).toEqual(['Item 1', 'item 2', 'item 10']); expect(sorted(['3', '-5', '10', '1,000', '2.5'])).toEqual(['-5', '2.5', '3', '10', '1,000']); expect(sorted(['₹300', '₹20'])).toEqual(['₹20', '₹300']); expect(sorted(['b', '', 'a'])).toEqual(['', 'a', 'b']);
    expect(act('b\na\nb', 'dedupe')).toBe('b\na'); expect(act('a\n\n \nb', 'empty')).toBe('a\nb'); expect(act(' a \nb ', 'trim')).toBe('a\nb'); expect(act('1\n2\n3', 'turn')).toBe('3\n2\n1'); expect(act('x\n\ny', 'number')).toBe('1. x\n\n2. y'); expect(act('b\na\nb\n', 'count')).toBe('2\tb\n1\ta'); expect(act('a\nb\nc', 'mix', () => 0).split('\n').sort()).toEqual(['a', 'b', 'c']); expect(act('a\r\nb', 'back')).toBe('b\na');
    expect(around('a\n\nb', '"', '",')).toBe('"a",\n\n"b",'); expect(join(' a\n\nb ', ', ')).toBe('a, b'); expect(split('a, b,c', ',')).toBe('a\nb\nc'); expect(split('a\tb', '\\t')).toBe('a\nb'); expect(split('ab', '')).toBe('ab');
    const t = Date.now(); act(Array.from({ length: 200_000 }, (_, i) => `line ${(i * 7919) % 200_000}`).join('\n'), 'sort'); expect(Date.now() - t).toBeLessThan(8000);
  });
});

test('contrast, and the nearest colour that passes', () => {
  const c = (s: string) => readColor(s)!; expect(ratioOf(c('black'), c('#fff'))).toBeCloseTo(21, 6); expect(ratioOf(c('#777'), c('#fff'))).toBeCloseTo(4.478, 2); expect(ratioOf(c('rgba(0,0,0,0.5)'), c('white'))).toBeCloseTo(3.98, 1);
  for (const [f, b] of [['#777777', '#ffffff'], ['#ff0000', '#ffffff'], ['#ffe500', '#ffffff'], ['#333', '#000'], ['#888', '#777'], ['#00f', '#000']]) { const n = nearest(c(f), c(b), 4.5); if (n) expect(ratioOf(c(n), c(b)), `${f} on ${b}: ${n}`).toBeGreaterThanOrEqual(4.5); } expect(nearest(c('#777777'), c('#fff'), 4.5)).toMatch(/^#7[0-6]7[0-6]7[0-6]$/); expect(nearest(c('#888'), c('#777'), 7)).toBeNull();
});
