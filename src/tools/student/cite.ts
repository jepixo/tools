/** Citations are English in every style, so nothing here is translated. A run is a stretch of text, in italics or not. */
export type Run = [text: string, italic?: true];
export type Source = 'website' | 'article' | 'book' | 'video';
export const STYLES = ['APA 7', 'MLA 9', 'Chicago', 'Harvard', 'IEEE'] as const;
export type Style = (typeof STYLES)[number];
export interface Entry { kind: Source; authors: string; title: string; inside: string; year: string; date: string; url: string; seen: string; volume: string; issue: string; pages: string; edition: string }
export const NOTHING: Entry = { kind: 'website', authors: '', title: '', inside: '', year: '', date: '', url: '', seen: '', volume: '', issue: '', pages: '', edition: '' };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const mla = (m: number) => (m > 4 && m < 8 ? MONTHS[m - 1] : m === 9 ? 'Sept.' : `${MONTHS[m - 1].slice(0, 3)}.`), ieee = (m: number) => (m > 4 && m < 8 ? MONTHS[m - 1] : m === 9 ? 'Sep.' : `${MONTHS[m - 1].slice(0, 3)}.`);
const day = (iso: string) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso); return m ? { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) } : null; };

interface Person { last: string; first: string }
/** One name a line, or joined with "and" or ";". "Rao, Asha", "Asha Rao" and "World Health Organization" all come out right. */
export function people(text: string): Person[] {
  return text.split(/\n|;|\s+(?:and|&)\s+/i).map((s) => s.trim().replace(/\s+/g, ' ').replace(/,$/, '')).filter(Boolean).map((s) => {
    const comma = s.indexOf(','); if (comma > 0) return { last: s.slice(0, comma).trim(), first: s.slice(comma + 1).trim() };
    const words = s.split(' '), group = /\b(university|organi[sz]ation|institute|ministry|department|government|association|committee|council|agency|foundation|company|inc|ltd|bank|times|news|bbc|who|unicef|nasa|channel|studio|academy|college|school|society|centre|center|google|microsoft)\b/i.test(s);
    if (words.length === 1 || group || words.length > 4) return { last: s, first: '' };
    // "Ludwig van Beethoven" belongs under "van Beethoven".
    let from = words.length - 1; while (from > 1 && /^(van|von|der|den|de|da|di|la|le|bin|al|dos|del)$/i.test(words[from - 1])) from--;
    return { last: words.slice(from).join(' '), first: words.slice(0, from).join(' ') };
  });
}
/** A channel's name is one name, however much it looks like a first and a last one. */
const authorsOf = (e: Entry): Person[] => (e.kind === 'video' ? e.authors.split('\n').map((s) => s.trim()).filter(Boolean).map((last) => ({ last, first: '' })) : people(e.authors));
const letters = (first: string) => first.split(/\s+/).filter(Boolean).map((w) => w.split('-').map((p) => `${[...p][0]?.toUpperCase() ?? ''}.`).join('-')).join(' ');
const back = (p: Person, short: boolean) => (p.first ? `${p.last}, ${short ? letters(p.first) : p.first}` : p.last), fore = (p: Person, short: boolean) => (p.first ? `${short ? letters(p.first) : p.first} ${p.last}` : p.last);
const listed = (all: string[], and: string, comma: boolean) => (all.length < 2 ? (all[0] ?? '') : `${all.slice(0, -1).join(', ')}${comma && all.length > 2 ? ',' : ''} ${and} ${all.at(-1)}`);

function names(all: Person[], style: Style): string {
  if (!all.length) return '';
  if (style === 'APA 7') { const s = all.map((p) => back(p, true)); return s.length === 1 ? s[0] : s.length > 20 ? `${s.slice(0, 19).join(', ')}, . . . ${s.at(-1)}` : `${s.slice(0, -1).join(', ')}, & ${s.at(-1)}`; }
  if (style === 'Harvard') return all.length > 3 ? `${back(all[0], true)} et al.` : listed(all.map((p) => back(p, true)), 'and', false);
  if (style === 'IEEE') return all.length > 6 ? `${fore(all[0], true)} et al.` : listed(all.map((p) => fore(p, true)), 'and', true);
  if (style === 'MLA 9') return all.length > 2 ? `${back(all[0], false)}, et al.` : all.length === 2 ? `${back(all[0], false)}, and ${fore(all[1], false)}` : back(all[0], false);
  const s = all.slice(0, all.length > 10 ? 7 : 10).map((p, i) => (i ? fore(p, false) : back(p, false))); return all.length > 10 ? `${s.join(', ')}, et al.` : s.length === 1 ? s[0] : `${s.slice(0, -1).join(', ')}, and ${s.at(-1)}`;
}
export const ordinal = (s: string) => { const n = parseInt(s, 10); if (!(n > 0) || !/^\s*\d+/.test(s)) return s.trim(); const t = n % 100; return `${n}${t > 10 && t < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`; };
const link = (s: string) => { const u = s.trim(); return !u ? '' : /^10\.\d{4,}\//.test(u) ? `https://doi.org/${u}` : /^doi:\s*/i.test(u) ? `https://doi.org/${u.replace(/^doi:\s*/i, '')}` : u; };
const isDoi = (u: string) => /^https?:\/\/(dx\.)?doi\.org\//i.test(u);

export function cite(entry: Entry, style: Style, no = 1): Run[] {
  const e = Object.fromEntries(Object.entries(entry).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])) as unknown as Entry;
  const by = authorsOf(e), who = names(by, style), url = link(e.url), at = day(e.date), seen = day(e.seen), year = at ? String(at.y) : e.year, web = e.kind === 'website' || e.kind === 'video', site = e.inside || (e.kind === 'video' ? 'YouTube' : ''), pages = e.pages.replace(/\s*[-–—]\s*/g, '–'), edition = e.kind === 'book' && ordinal(e.edition) !== '1st' ? ordinal(e.edition) : '';
  const out: Run[] = [], put = (s: string, italic = false) => { if (s) out.push(italic ? [s, true] : [s]); }, whole = () => out.map((r) => r[0]).join('');
  /** Ends a part with a full stop, unless it already ends with a sign that closes a sentence. */
  const stop = () => { const s = whole().trimEnd(), last = out.at(-1); if (last) last[0] = last[0].trimEnd(); if (s && !/[.?!…]["”’]?$/.test(s)) put('.'); }, gap = () => { if (/\S$/.test(whole())) put(' '); }, quoted = (s: string, end: string) => (/[?!]$/.test(s) ? `“${s}”` : `“${s}${end}”`);

  if (style === 'APA 7') {
    const when = `(${web && at ? `${at.y}, ${MONTHS[at.m - 1]} ${at.d}` : year || 'n.d.'})`, own = e.kind !== 'article', title = () => { put(e.title, own); if (edition) put(` (${edition} ed.)`); if (e.kind === 'video') put(' [Video]'); stop(); };
    if (who) { put(who); stop(); gap(); put(`${when}.`); if (e.title) { gap(); title(); } } else { if (e.title) { title(); gap(); } put(`${when}.`); }
    if (e.kind === 'article' && e.inside) { gap(); put(e.inside, true); if (e.volume) { put(', '); put(e.volume, true); } if (e.issue) put(`${e.volume ? '' : ', '}(${e.issue})`); if (pages) put(`, ${pages}`); stop(); }
    else if (site && site.toLowerCase() !== e.authors.toLowerCase()) { gap(); put(site); stop(); }
    if (url) { gap(); put(url); }
  } else if (style === 'MLA 9') {
    if (who && e.kind !== 'video') { put(who); stop(); gap(); }
    if (e.kind === 'book') put(e.title, true); else if (e.title) put(quoted(e.title, '.')); if (e.kind === 'book') stop(); if (whole()) gap();
    const rest: Run[][] = [], add = (s: string, italic = false) => { if (s) rest.push([italic ? [s, true] : [s]]); };
    if (e.kind === 'book') { if (edition) add(`${edition} ed.`); add(e.inside); add(year); } else { add(site, true); if (e.kind === 'video' && e.authors) add(`uploaded by ${by.map((p) => fore(p, false)).join(' and ')}`); if (e.kind === 'article') { if (e.volume) add(`vol. ${e.volume}`); if (e.issue) add(`no. ${e.issue}`); } add(at && web ? `${at.d} ${mla(at.m)} ${at.y}` : year); if (e.kind === 'article' && pages) add(`${/–|,/.test(pages) ? 'pp.' : 'p.'} ${pages}`); }
    if (url) add(isDoi(url) ? url : url.replace(/^https?:\/\//, '')); rest.forEach((r, i) => { if (i) put(', '); out.push(...r); }); stop(); if (web && seen) put(` Accessed ${seen.d} ${mla(seen.m)} ${seen.y}.`);
  } else if (style === 'Chicago') {
    if (who) { put(who); stop(); gap(); } const long = at ? `${MONTHS[at.m - 1]} ${at.d}, ${at.y}` : year;
    if (e.kind === 'book') { put(e.title, true); stop(); if (edition) put(` ${edition} ed.`); if (e.inside || year) put(` ${[e.inside, year].filter(Boolean).join(', ')}`); stop(); }
    else { if (e.title) put(quoted(e.title, '.')); if (e.kind === 'article') { gap(); put(e.inside, true); if (e.volume) put(` ${e.volume}`); if (e.issue) put(`, no. ${e.issue}`); if (year) put(` (${year})`); if (pages) put(`: ${pages}`); stop(); } else { if (site) { put(` ${site}`); stop(); } if (long) { put(` ${long}`); stop(); } else if (seen) put(` Accessed ${MONTHS[seen.m - 1]} ${seen.d}, ${seen.y}.`); if (e.kind === 'video') put(' Video.'); } }
    if (url) { gap(); put(`${url}.`); }
  } else if (style === 'Harvard') {
    const when = `(${year || 'no date'})`; if (who) { put(who); gap(); put(when); gap(); }
    if (e.kind === 'article') put(e.title && `‘${e.title}’`); else put(e.title, true); if (!who) { gap(); put(when); }
    if (e.kind === 'article') { if (e.inside) { put(', '); put(e.inside, true); } if (e.volume || e.issue) put(`, ${e.volume}${e.issue ? `(${e.issue})` : ''}`); if (pages) put(`, ${/–|,/.test(pages) ? 'pp.' : 'p.'} ${pages}`); stop(); }
    else if (e.kind === 'book') { if (e.title) stop(); if (edition) { gap(); put(`${edition} edn`); } stop(); if (e.inside) { put(` ${e.inside}`); stop(); } }
    else { if (e.kind === 'website' && site && site.toLowerCase() !== e.authors.toLowerCase()) { put(', '); put(site, true); } stop(); if (e.kind === 'video' && at) put(` ${at.d} ${MONTHS[at.m - 1]}.`); }
    if (url) { gap(); put(`Available at: ${url}`); if (seen) put(` (Accessed: ${seen.d} ${MONTHS[seen.m - 1]} ${seen.y})`); put('.'); }
  } else {
    put(`[${no}] `); if (who) put(`${who}${e.kind === 'video' ? '.' : ','} `); const month = at ? `${ieee(at.m)} ${at.d}, ${at.y}` : year;
    if (e.kind === 'book') { put(e.title, true); if (edition) put(`${e.title ? ', ' : ''}${edition} ed.`); else stop(); if (e.inside || year) put(` ${[e.inside, year].filter(Boolean).join(', ')}`); stop(); if (url) put(` [Online]. Available: ${url}`); }
    else if (e.kind === 'article') { put(e.title && quoted(e.title, ',')); if (e.inside) { gap(); put(e.inside, true); } for (const s of [e.volume && `vol. ${e.volume}`, e.issue && `no. ${e.issue}`, pages && `${/–|,/.test(pages) ? 'pp.' : 'p.'} ${pages}`, year]) if (s) put(`, ${s}`); if (isDoi(url)) put(`, doi: ${url.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')}`); stop(); if (url && !isDoi(url)) put(` [Online]. Available: ${url}`); }
    else { if (e.kind === 'video') { put(e.title, true); stop(); } else put(e.title && quoted(e.title, e.inside ? ',' : '.')); if (site && e.kind === 'website') put(` ${site}.`); if (month) put(e.kind === 'video' ? ` (${month}).` : ` ${month}.`); if (seen) put(` Accessed: ${ieee(seen.m)} ${seen.d}, ${seen.y}.`); if (url) put(` [Online${e.kind === 'video' ? ' Video' : ''}]. Available: ${url}`); }
  }
  // An empty part leaves no second space behind.
  let end = ' '; for (const r of out) { if (end === ' ') r[0] = r[0].trimStart(); end = r[0].at(-1) ?? end; }
  return out.filter((r) => r[0]);
}
/** What goes in brackets where the source is used. Chicago works with footnotes, so it has none. */
export function inText(e: Entry, style: Style, no = 1): string {
  if (style === 'IEEE') return `[${no}]`; if (style === 'Chicago') return '';
  const p = authorsOf(e), year = day(e.date)?.y ?? (e.year.trim() || (style === 'APA 7' ? 'n.d.' : 'no date')), and = style === 'APA 7' ? '&' : 'and', who = !p.length ? (e.kind === 'article' || e.kind === 'website' ? `“${e.title.trim().split(/\s+/).slice(0, 4).join(' ')}”` : e.title.trim().split(/\s+/).slice(0, 4).join(' ')) : p.length > (style === 'Harvard' ? 3 : 2) ? `${p[0].last} et al.` : listed(p.map((x) => x.last), and, false);
  return style === 'MLA 9' ? `(${who})` : `(${who}, ${year})`;
}
export const plain = (r: Run[]) => r.map((x) => x[0]).join('');
export const asHtml = (r: Run[]) => r.map(([s, i]) => { const x = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); return i ? `<i>${x}</i>` : x; }).join('');
/** By the first author, as a list of sources stands. IEEE keeps the order in which they were used. */
export const sorted = (list: Entry[], style: Style) => (style === 'IEEE' ? list : [...list].sort((a, b) => plain(cite(a, style)).replace(/^\W+|^(the|a|an) /i, '').localeCompare(plain(cite(b, style)).replace(/^\W+|^(the|a|an) /i, ''), 'en')));
