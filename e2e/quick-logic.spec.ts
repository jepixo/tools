// What the quick tools work out, without a browser: known answers, odd input and big input.
import { expect, test } from '@playwright/test';
import { doubles, JsonError, readJson, writeJson } from '../src/tools/dev/json';
import { csvToJson, jsonToCsv, markIn, readCsv, writeCsv } from '../src/tools/dev/csv';
import { inWords, onCheque, readNumber } from '../src/tools/calc/words';
import { addTo, addWorking, between, dateOf, dayOf, nextBirthday, today } from '../src/tools/calc/days';
import { counted } from '../src/tools/text/count';
import { toCase, type Case } from '../src/tools/text/case';
import { compare } from '../src/tools/text/diff';
import { aheadOf, clockIn, momentOf, placeOf, places, shared } from '../src/tools/time/zones';

test.describe('json', () => {
  test('every value keeps its own text', () => {
    const s = '{"id":12345678901234567891,"price":1.50,"far":1e5,"small":-0.0,"name":"\\u00e9 \\/ é","list":[],"none":{},"a":[1,[2,{"b":null}],true]}';
    expect(writeJson(readJson(s))).toBe(s); expect(writeJson(readJson(writeJson(readJson(s), '\t')))).toBe(s);
    expect(writeJson(readJson('{"b":[1,{}],"a":{"d":1,"c":[]}}'), '  ', true)).toBe('{\n  "a": {\n    "c": [],\n    "d": 1\n  },\n  "b": [\n    1,\n    {}\n  ]\n}');
    for (const x of ['0', '-1', '"x"', 'null', ' true ', '\ufeff[]', '[1 , 2]', '1E+5']) expect(() => readJson(x), x).not.toThrow();
  });
  test('says the same as JSON.parse about what is JSON', () => {
    const bits = ['{', '}', '[', ']', ',', ':', '"a"', '1', '-', '.5', '01', '1.', 'true', 'nul', ' ', '\n', "'x'", '"', '\\', '1e', '"\\q"', '"\t"', '//']; const differ: string[] = []; let seed = 7; const next = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let n = 0; n < 40_000; n++) { const s = Array.from({ length: 1 + Math.floor(next() * 7) }, () => bits[Math.floor(next() * bits.length)]).join(''); const ok = (f: (x: string) => unknown) => { try { f(s); return true; } catch { return false; } }; if (ok(readJson) !== ok(JSON.parse)) differ.push(s); } expect(differ).toEqual([]);
  });
  test('names that stand twice', () => { expect(doubles(readJson('{"a":1,"b":{"x":1,"x":2},"\\u0061":3}')).sort()).toEqual(['a', 'x']); expect(doubles(readJson('[{"a":1},{"a":2}]'))).toEqual([]); });
  test('where it goes wrong, and why', () => {
    for (const [s, why, line, column] of [['{"a":', 'end', 1, 6], ['', 'end', 1, 1], ['{\n  "a": 1\n  "b": 2\n}', 'comma', 3, 3], ['[1,2,]', 'trailing', 1, 5], ["{'a':1}", 'quote', 1, 2], ['{a:1}', 'quote', 1, 2], ['{"a" 1}', 'colon', 1, 6], ['{} {}', 'extra', 1, 4], ['["abc]', 'string', 1, 2], ['[01]', 'number', 1, 2], ['[1.]', 'number', 1, 2], ['[NaN]', 'odd', 1, 2], ['['.repeat(5000), 'deep', 1, 2002]] as const) {
      let e: unknown; try { readJson(s); } catch (x) { e = x; } expect(e, s).toBeInstanceOf(JsonError); expect([(e as JsonError).why, (e as JsonError).line, (e as JsonError).column], s.slice(0, 30)).toEqual([why, line, column]);
    }
    try { readJson(`{"a":"${'x'.repeat(500)}" "b":1}`); } catch (e) { const x = e as JsonError; expect(x.shown.length).toBeLessThanOrEqual(48); expect(x.shown[x.caret]).toBe('"'); }
  });
});

test.describe('csv', () => {
  test('long numbers stay whole, both ways', () => {
    expect(jsonToCsv('[{"phone":919876543210,"id":12345678901234567890,"p":1.50}]', ',').text).toBe('phone,id,p\n919876543210,12345678901234567890,1.50');
    expect(JSON.parse(csvToJson('phone,id,zero,p\n919876543210,12345678901234567890,0123,1.50', ',').text)).toEqual([{ phone: 919876543210, id: '12345678901234567890', zero: '0123', p: '1.50' }]);
  });
  test('cells with signs, quotes and lines in them', () => {
    const rows = [['a', 'b'], ['x, "y"\nz', ' space '], ['', '"'], ['1;2', 'नमस्ते']]; for (const m of [',', ';', '\t', '|']) expect(readCsv(writeCsv(rows, m), m), m).toEqual(rows);
    expect(readCsv('a,b\r\n1,2\r\n', ',')).toEqual([['a', 'b'], ['1', '2']]); expect(readCsv('a,b\n1,', ',')).toEqual([['a', 'b'], ['1', '']]); expect(readCsv('"open,1\n2', ',')).toEqual([['open,1\n2']]); expect(readCsv('', ',')).toEqual([]);
  });
  test('finds the sign between the cells', () => { for (const [s, m] of [['a,b\n1,2', ','], ['a;b\n1,5;2,5', ';'], ['a\tb\n1, 2\t3', '\t'], ['a|b|c\n1|2|3', '|'], ['one\ntwo', ','], ['"a;b";c\n1;2', ';']]) expect(markIn(s), s).toBe(m); });
  test('odd tables', () => {
    expect(JSON.parse(csvToJson('a,a,,b\n1,2,3,4,5\n6', ',').text)).toEqual([{ a: 1, 'a 2': 2, 'column 3': 3, b: 4, 'column 5': 5 }, { a: 6 }]); expect(csvToJson('', ',').text).toBe('[]');
    expect(jsonToCsv('[{"a":1,"b":{"c":[1,2]}},{"d":null,"a":false}]', ',').text).toBe('a,b,d\n1,"{""c"":[1,2]}",\nfalse,,'); expect(jsonToCsv('[1,"x"]', ',').text).toBe('value\n1\nx'); expect(jsonToCsv('[[1,2],["a","b"]]', ';').text).toBe('1;2\na;b'); expect(jsonToCsv('{"a":1}', ',').text).toBe('a\n1'); expect(jsonToCsv('[]', ',').text).toBe('');
    expect(jsonToCsv('[{"__proto__":1,"constructor":2}]', ',').text).toBe('__proto__,constructor\n1,2');
  });
});

test.describe('numbers in words', () => {
  const say = (s: string, way: 'indian' | 'western') => { const n = readNumber(s); return n && inWords(n, way); }, cheque = (s: string, money: 'INR' | 'USD' = 'INR') => onCheque(readNumber(s)!, money, money === 'INR' ? 'indian' : 'western');
  test('both ways of counting', () => {
    for (const [s, indian, western] of [['0', 'zero', 'zero'], ['250000.75', 'two lakh fifty thousand point seven five', 'two hundred fifty thousand point seven five'], ['12345678', 'one crore twenty-three lakh forty-five thousand six hundred seventy-eight', 'twelve million three hundred forty-five thousand six hundred seventy-eight'], ['1000000000000', 'one lakh crore', 'one trillion'], ['-5', 'minus five', 'minus five'], ['.05', 'zero point zero five', 'zero point zero five'], ['1,00,000', 'one lakh', 'one hundred thousand'], ['₹ 500/-', 'five hundred', 'five hundred'], ['Rs. 1 200.50', 'one thousand two hundred point five', 'one thousand two hundred point five'], ['007', 'seven', 'seven'], ['5.00', 'five', 'five'], ['-0', 'zero', 'zero']]) { expect(say(s, 'indian'), s).toBe(indian); expect(say(s, 'western'), s).toBe(western); }
    for (const s of ['', ' ', '.', '-', 'abc', '1e21', '1.2.3', '12a', '9'.repeat(37)]) expect(readNumber(s), s).toBeNull(); expect(say('9'.repeat(36), 'western')).toMatch(/^nine hundred ninety-nine decillion/); expect(say('9'.repeat(36), 'indian')).toMatch(/crore/);
  });
  test('on a cheque', () => {
    for (const [s, want] of [['250000.75', 'Rupees Two Lakh Fifty Thousand and Seventy-Five Paise Only'], ['1', 'Rupees One Only'], ['0.01', 'One Paisa Only'], ['0', 'Rupees Zero Only'], ['1.995', 'Rupees Two Only'], ['1.5', 'Rupees One and Fifty Paise Only'], ['10000000', 'Rupees One Crore Only']]) expect(cheque(s), s).toBe(want);
    expect(cheque('1.01', 'USD')).toBe('One Dollar and One Cent Only'); expect(cheque('250000.75', 'USD')).toBe('Two Hundred Fifty Thousand Dollars and Seventy-Five Cents Only');
  });
});

test.describe('days', () => {
  const d = (s: string) => dayOf(s)!, iso = (n: number) => dateOf(n).toISOString().slice(0, 10);
  test('today is the day on the clock here', () => { const at = new Date(2026, 11, 27, 0, 30); expect(today(at)).toBe('2026-12-27'); expect(today(new Date(2026, 0, 1, 23, 59))).toBe('2026-01-01'); });
  test('years, months and days', () => {
    for (const [a, b, ...want] of [['2000-06-15', '2026-06-14', 25, 11, 30], ['2000-06-15', '2026-06-15', 26, 0, 0], ['2000-02-29', '2001-02-28', 0, 11, 30], ['2000-02-29', '2001-03-01', 1, 0, 0], ['2000-02-29', '2001-03-02', 1, 0, 1], ['2000-02-29', '2004-02-29', 4, 0, 0], ['2023-01-31', '2023-03-01', 0, 1, 1], ['2023-01-31', '2023-02-28', 0, 0, 28], ['2024-05-05', '2024-05-05', 0, 0, 0], ['1899-12-31', '2026-01-01', 126, 0, 1]] as [string, string, number, number, number][]) expect(between(d(a), d(b)), `${a} ${b}`).toEqual({ years: want[0], months: want[1], days: want[2] });
    // Whatever two days are taken: the parts are never below zero, and adding them up leads back to the later day.
    for (let n = 0; n < 60_000; n++) { const a = d('1950-01-01') + ((n * 7919) % 30_000), b = a + ((n * 104_729) % 20_000), x = between(a, b); if (x.years < 0 || x.months < 0 || x.months > 11 || x.days < 0 || x.days > 30 || (!iso(a).endsWith('02-29') && addTo(a, x.years * 12 + x.months, 'month')! + x.days !== b)) throw new Error(`${iso(a)} ${iso(b)} ${JSON.stringify(x)}`); }
  });
  test('the next birthday', () => { for (const [b, f, want, age] of [['2000-06-15', '2026-12-27', '2027-06-15', 27], ['2000-12-27', '2026-12-27', '2026-12-27', 26], ['2000-02-29', '2026-12-27', '2027-03-01', 27], ['2000-02-29', '2027-12-27', '2028-02-29', 28]] as const) { const x = nextBirthday(d(b), d(f)); expect([iso(x.day), x.age]).toEqual([want, age]); } });
  test('adding', () => {
    for (const [s, n, unit, want] of [['2024-02-28', 1, 'day', '2024-02-29'], ['2026-01-31', 1, 'month', '2026-02-28'], ['2024-01-31', 1, 'month', '2024-02-29'], ['2024-02-29', 1, 'year', '2025-02-28'], ['2026-03-31', -1, 'month', '2026-02-28'], ['2026-12-27', 2, 'week', '2027-01-10'], ['2026-12-25', 1, 'work', '2026-12-28'], ['2026-12-26', 1, 'work', '2026-12-28'], ['2026-12-27', -1, 'work', '2026-12-25'], ['2026-12-25', 10, 'work', '2027-01-08'], ['2026-12-25', -5, 'work', '2026-12-18'], ['2026-12-26', 0, 'work', '2026-12-26']] as const) expect(iso(addTo(d(s), n, unit)!), `${s} ${n} ${unit}`).toBe(want);
    for (let n = -400; n <= 400; n++) { if (!n) continue; let at = d('2026-12-27'), left = Math.abs(n); while (left) { at += Math.sign(n); if (![0, 6].includes(dateOf(at).getUTCDay())) left--; } expect(addWorking(d('2026-12-27'), n), `${n}`).toBe(at); }
    for (const n of [NaN, Infinity, 1e12]) expect(addTo(0, n, 'day')).toBeNull(); expect(addTo(d('2026-01-01'), 1e7, 'year')).toBeNull(); for (const s of ['', '2026-13-01', 'nope', '2026-1-1']) expect(dayOf(s), s).toBeNull();
  });
});

test.describe('counting', () => {
  const n = (s: string) => { const c = counted(s); return [c.words, c.chars, c.sentences, c.paragraphs, c.lines]; };
  test('words, sentences and paragraphs', () => {
    for (const [s, ...want] of [['', 0, 0, 0, 0, 0], ['  \n ', 0, 4, 0, 0, 2], ['Hello world. How are you?', 5, 25, 2, 1, 1], ['It costs 3.5 lakh, e.g. at Dr. Rao’s well-known shop. Visit www.jepixo.com now!', 13, 79, 2, 1, 1], ['One\ntwo\n\nthree - four', 4, 21, 3, 3, 4], ['J. Smith went home.', 4, 19, 1, 1, 1], ['नमस्ते दुनिया। आप कैसे हैं?', 5, 27, 2, 1, 1], ['我喜欢读书。', 3, 6, 1, 1, 1]] as [string, ...number[]][]) expect(n(s), s).toEqual(want);
    expect(counted('👋 hi').chars).toBe(4); expect(counted('Tools tools, "tools" and the rest').often).toEqual([['tools', 3]]);
  });
});

test.describe('case', () => {
  test('line by line, signs only part the words', () => {
    for (const [s, to, want] of [['Price (USD)\nitem name\n', 'snake', 'price_usd\nitem_name\n'], ["Don't stop: 50% off!", 'kebab', 'dont-stop-50-off'], ['parseHTMLPage item2Name', 'snake', 'parse_html_page_item2_name'], ['hello big world', 'pascal', 'HelloBigWorld'], ['helloBigWorld', 'constant', 'HELLO_BIG_WORLD'], ['Élan ñandú', 'camel', 'élanÑandú'], ['नमस्ते दुनिया', 'snake', 'नमस्ते_दुनिया'], ['a\r\nb c', 'camel', 'a\r\nbC'], ['***', 'snake', ''], ['HELLO THERE. bye now\nnext line? “yes” (no)', 'sentence', 'Hello there. Bye now\nNext line? “Yes” (no)'], ["so i said i'm in", 'sentence', "So I said I'm in"], ['élan. über', 'sentence', 'Élan. Über'], ['pi is 3.5 now', 'sentence', 'Pi is 3.5 now'], ["don't stop", 'title', "Don't Stop"], ['𐐨𐐩', 'title', '𐐀𐐩']] as [string, Case, string][]) expect(toCase(s, to), `${to}: ${s}`).toBe(want);
    expect(toCase('i y tú', 'sentence', false)).toBe('I y tú');
  });
});

test.describe('comparing texts', () => {
  const kinds = (a: string, b: string, o = {}) => compare(a, b, o).rows.map((r) => `${{ same: ' ', del: '-', add: '+' }[r.kind]}${r.bits.map((x) => (x.on ? `[${x.text}]` : x.text)).join('')}`);
  test('line by line', () => {
    expect(kinds('Line 1\nLine 2\nLine 3', 'Line 1\nLine 2 edited\nLine 3\nLine 4')).toEqual([' Line 1', '-Line 2', '+Line 2[ edited]', ' Line 3', '+Line 4']); expect(kinds('a\r\nb\r\n', 'a\nb')).toEqual([' a', ' b']); expect(kinds('one\ntwo', 'xyz\ntwo')).toEqual(['-one', '+xyz', ' two']); expect(kinds('', 'a')).toEqual(['+a']);
    expect(kinds('A  b', 'a b ', { spaces: true, caps: true })).toEqual([' a b ']); expect(kinds('A  b c', 'a b d', { spaces: true, caps: true }).filter((l) => /\[/.test(l))).toEqual(['-A  b [c]', '+a b [d]']);
    const r = compare('a\nb\nc', 'a\nc\nd').rows; expect(r.map((x) => [x.a, x.b])).toEqual([[1, 1], [2, undefined], [3, 2], [undefined, 3]]);
  });
  test('two long texts with nothing in common are given up in time', () => { const l = (p: string) => Array.from({ length: 30_000 }, (_, n) => `${p}${n}`).join('\n'), t = performance.now(), x = compare(l('a'), l('b'), {}, 500); expect(performance.now() - t).toBeLessThan(8000); expect([x.gone, x.added]).toEqual([30_000, 30_000]); });
});

test.describe('time zones', () => {
  const at = Date.UTC(2026, 11, 27, 15, 0);
  test('clocks and gaps', () => {
    expect(clockIn('Asia/Kolkata', at)).toEqual({ y: 2026, m: 12, d: 27, h: 20, min: 30 }); expect([aheadOf('Asia/Kathmandu', at), aheadOf('America/New_York', at), aheadOf('America/New_York', Date.UTC(2026, 6, 1)), aheadOf('UTC', at)]).toEqual([345, -300, -240, 0]);
    for (const zone of ['Asia/Kolkata', 'America/New_York', 'Pacific/Auckland', 'Asia/Kathmandu', 'UTC']) for (const c of [{ y: 2026, m: 7, d: 1, h: 0, min: 0 }, { y: 2026, m: 1, d: 31, h: 23, min: 45 }]) expect(clockIn(zone, momentOf(zone, c)), zone).toEqual(c);
    expect(clockIn('America/New_York', momentOf('America/New_York', { y: 2026, m: 3, d: 8, h: 2, min: 30 })).h).toBe(3); expect(momentOf('America/New_York', { y: 2026, m: 11, d: 1, h: 1, min: 30 })).toBe(Date.UTC(2026, 10, 1, 5, 30));
  });
  test('cities are found by the names people use, and old names are the same place', () => { const find = (c: string) => places().find((p) => p.city === c); for (const c of ['Kolkata', 'Mumbai', 'Limerick', 'New York', 'Ho Chi Minh City', 'Kathmandu', 'UTC']) expect(find(c), c).toBeTruthy(); expect(placeOf('Asia/Calcutta|Kolkata')!.id).toBe(placeOf('Asia/Kolkata|Kolkata')!.id); expect(placeOf('Mars/Base|Base')).toBeNull(); expect(placeOf('')).toBeNull(); expect(new Set(places().map((p) => p.id)).size).toBe(places().length); });
  test('hours that suit everyone', () => { const day = Date.UTC(2026, 0, 15, 12); expect(shared('Asia/Kolkata', ['Asia/Kolkata', 'Europe/Dublin'], day, 9, 18)).toEqual([[870, 1080]]); expect(shared('Asia/Kolkata', ['Asia/Kolkata', 'America/Los_Angeles'], day, 9, 18)).toEqual([]); expect(shared('UTC', ['UTC'], day, 9, 18)).toEqual([[540, 1080]]); });
});

test.describe('big input', () => {
  test('a million characters each, in good time', () => {
    const rows = JSON.stringify(Array.from({ length: 50_000 }, (_, id) => ({ id, name: `n${id}` }))), t = performance.now();
    expect(writeJson(readJson(rows))).toBe(rows); const csv = jsonToCsv(rows, ','); expect(csv.rows).toBe(50_000); expect(JSON.parse(csvToJson(csv.text, ',').text)).toEqual(JSON.parse(rows));
    const long = 'The quick brown fox jumps. '.repeat(40_000); expect(counted(long).words).toBe(200_000); expect(toCase(long, 'snake').length).toBeGreaterThan(900_000); expect(performance.now() - t).toBeLessThan(15_000);
    readJson(`"${'x\\n'.repeat(2_000_000)}"`); expect(readCsv(`"${'y'.repeat(3_000_000)}"`, ',')[0][0]).toHaveLength(3_000_000);
  });
});
