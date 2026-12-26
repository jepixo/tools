import type { Doc } from '../model';
import { htmlBlocks } from './html';
import { documentOf } from './writing';

/** Reads Markdown, with the tables, ticks, crossed out words and footnotes that GitHub knows. It is turned into tags, which `html.ts` reads. */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
type Refs = Map<string, string>;
const LIST = /^( {0,3})([-+*]|\d{1,9}[.)])( +|\t|$)/, HR = /^ {0,3}([-*_])[ \t]*(?:\1[ \t]*){2,}$/, FENCE = /^( {0,3})(`{3,}|~{3,})\s*([^`]*)$/, HEAD = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))??(?:[ \t]+#+)?[ \t]*$/, RULE = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/, TAG = /^ {0,3}<(\/?(?:address|article|aside|blockquote|center|details|dd|div|dl|dt|figure|figcaption|footer|form|h[1-6]|header|hr|li|main|nav|ol|p|pre|section|summary|table|tbody|td|tfoot|th|thead|tr|ul)\b|!--)/i;

export function inline(src: string, refs: Refs): string {
  const kept: string[] = [], keep = (h: string) => `\u0001${kept.push(h) - 1}\u0002`; const url = (u: string) => esc(u.replace(/^<|>$/g, '').trim());
  let s = src.replace(/(`+)([\s\S]*?[^`])\1(?!`)/g, (_, _t, c: string) => keep(`<code>${esc(c.replace(/\n/g, ' ').replace(/^ (.*[^ ].*) $/, '$1'))}</code>`)).replace(/\\([!-/:-@[-`{-~])/g, (_, c: string) => keep(esc(c)));
  s = s.replace(/<((?:https?|mailto|ftp):[^\s<>]+)>/gi, (_, u: string) => keep(`<a href="${esc(u)}">${esc(u.replace(/^mailto:/, ''))}</a>`)).replace(/<([\w.+-]+@[\w-]+(?:\.[\w-]+)+)>/g, (_, u: string) => keep(`<a href="mailto:${u}">${u}</a>`)).replace(/<!--[\s\S]*?-->/g, '').replace(/<\/?[a-z][\w-]*(?:\s+[\w:-]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>/gi, (t) => keep(t)).replace(/&(?:[a-z][a-z0-9]{1,31}|#\d{1,7}|#x[\da-f]{1,6});/gi, (t) => keep(t));
  const LINK = '\\(\\s*(<[^>]*>|(?:[^()\\s]|\\([^()\\s]*\\))*)(?:\\s+(?:"[^"]*"|\'[^\']*\'|\\([^)]*\\)))?\\s*\\)', T = '((?:[^\\[\\]]|\\[[^\\[\\]]*\\])*)';
  s = s.replace(new RegExp(`!\\[${T}\\]${LINK}`, 'g'), (_, a: string, u: string) => keep(`<img src="${url(u)}" alt="${esc(a)}">`)).replace(new RegExp(`!\\[${T}\\](?:\\[([^\\]]*)\\])?`, 'g'), (t, a: string, r?: string) => { const u = refs.get((r || a).toLowerCase().trim()); return u ? keep(`<img src="${esc(u)}" alt="${esc(a)}">`) : t; });
  s = s.replace(/\[\^([^\]\s]+)\]/g, (t, k: string) => { const n = [...refs.keys()].filter((x) => x.startsWith('^')).indexOf(`^${k.toLowerCase()}`); return n < 0 ? t : keep(`<sup>${n + 1}</sup>`); });
  s = s.replace(new RegExp(`\\[${T}\\]${LINK}`, 'g'), (_, a: string, u: string) => `${keep(`<a href="${url(u)}">`)}${a}${keep('</a>')}`).replace(new RegExp(`\\[${T}\\](?:\\[([^\\]]*)\\])?`, 'g'), (t, a: string, r?: string) => { const u = refs.get((r || a).toLowerCase().trim()); return u ? `${keep(`<a href="${esc(u)}">`)}${a}${keep('</a>')}` : t; });
  s = s.replace(/(^|[\s(*_~])((?:https?:\/\/|www\.)[^\s<\u0001]*[^\s<\u0001.,:;!?"')*_~])/gi, (_, p: string, u: string) => `${p}${keep(`<a href="${esc(/^www/i.test(u) ? `https://${u}` : u)}">${esc(u)}</a>`)}`);
  s = esc(s).replace(/(\*\*\*)(?=\S)([\s\S]*?\S)\1/g, '<strong><em>$2</em></strong>').replace(/(\*\*)(?=\S)([\s\S]*?\S\**)\1/g, '<strong>$2</strong>').replace(/(^|[^\p{L}\p{N}_])__(?=\S)([\s\S]*?\S)__(?![\p{L}\p{N}_])/gu, '$1<strong>$2</strong>').replace(/\*(?=[^\s*])([\s\S]*?[^\s*])\*/g, '<em>$1</em>').replace(/(^|[^\p{L}\p{N}_])_(?=\S)([\s\S]*?\S)_(?![\p{L}\p{N}_])/gu, '$1<em>$2</em>').replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>').replace(/==(?=\S)([\s\S]*?\S)==/g, '<mark>$1</mark>');
  s = s.replace(/( {2,}|\\)\n/g, '<br>'); for (let i = 0; i < 4 && s.includes('\u0001'); i++) s = s.replace(/\u0001(\d+)\u0002/g, (_, k: string) => kept[+k]); return s;
}
const cells = (l: string) => { const o: string[] = []; let b = '', code = false; const t = l.trim().replace(/^\|/, '').replace(/([^\\])\|$/, '$1'); for (let i = 0; i < t.length; i++) { if (t[i] === '\\' && t[i + 1] === '|') { b += '|'; i++; } else if (t[i] === '|' && !code) { o.push(b.trim()); b = ''; } else { if (t[i] === '`') code = !code; b += t[i]; } } o.push(b.trim()); return o; };

export function toHtml(src: string): string {
  const refs: Refs = new Map(), feet: string[][] = []; let lines = src.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n'); if (lines[0] === '---') { const e = lines.findIndex((l, i) => i > 0 && /^(---|\.\.\.)\s*$/.test(l)); if (e > 0 && lines.slice(1, e).every((l) => !l.trim() || /^(\s|#|- |[\w-]+\s*:)/.test(l))) lines = lines.slice(e + 1); }
  let fence = ''; lines = lines.filter((l, i) => { const f = FENCE.exec(l); if (f && !fence) fence = f[2]; else if (f && f[2].startsWith(fence) && !f[3]) fence = ''; if (fence) return true; const n = /^ {0,3}\[\^([^\]\s]+)\]:\s*(.*)$/.exec(l); if (n) { refs.set(`^${n[1].toLowerCase()}`, ''); const body = [n[2]]; for (let k = i + 1; k < lines.length && /^( {2,}|\t)\S/.test(lines[k]); k++) { body.push(lines[k].trim()); lines[k] = ''; } feet.push(body); return false; } const r = /^ {0,3}\[([^\]]+)\]:\s*(<[^>]*>|\S+)(?:\s+["'(].*["')])?\s*$/.exec(l); if (r) { refs.set(r[1].toLowerCase().trim(), r[2].replace(/^<|>$/g, '')); return false; } return true; });
  const run = (l: string[], tight = false): string => {
    let o = '', p: string[] = []; const end = () => { if (p.length) { const t = inline(p.join('\n').trim(), refs); o += tight ? t : `<p>${t}</p>`; } p = []; };
    for (let i = 0; i < l.length; i++) {
      const s = l[i]; if (!s.trim()) { end(); continue; } let m: RegExpExecArray | null;
      if ((m = FENCE.exec(s))) { end(); const body: string[] = []; for (i++; i < l.length && !new RegExp(`^ {0,3}${m[2][0]}{${m[2].length},}\\s*$`).test(l[i]); i++) body.push(l[i].replace(new RegExp(`^ {0,${m![1].length}}`), '')); o += `<pre>${esc(body.join('\n')).replace(/^\n/, '\n\n')}</pre>`; continue; }
      if (!p.length && /^( {4}|\t)/.test(s)) { const body: string[] = []; for (; i < l.length && (/^( {4}|\t)/.test(l[i]) || !l[i].trim()); i++) body.push(l[i].replace(/^( {4}|\t)/, '')); i--; o += `<pre>${esc(body.join('\n').trimEnd())}</pre>`; continue; }
      if ((m = HEAD.exec(s))) { end(); o += `<h${m[1].length}>${inline(m[2] ?? '', refs)}</h${m[1].length}>`; continue; }
      if (p.length && (m = /^ {0,3}(=+|-+)[ \t]*$/.exec(s))) { const t = inline(p.join('\n').trim(), refs), h = m[1][0] === '=' ? 1 : 2; p = []; o += `<h${h}>${t}</h${h}>`; continue; }
      if (HR.test(s)) { end(); o += '<hr>'; continue; }
      if (/^ {0,3}>/.test(s)) { end(); const body: string[] = []; for (; i < l.length && l[i].trim() && (/^ {0,3}>/.test(l[i]) || !(LIST.test(l[i]) || HR.test(l[i]) || FENCE.test(l[i]) || HEAD.test(l[i]))); i++) body.push(l[i].replace(/^ {0,3}> ?/, '')); i--; o += `<blockquote>${run(body)}</blockquote>`; continue; }
      if ((m = LIST.exec(s)) && (!p.length || (m[3] && s.trim().length > m[2].length && (!/\d/.test(m[2]) || parseInt(m[2]) === 1)))) {
        end(); const num = /\d/.test(m[2]), kind = m[2].slice(-1), items: string[][] = []; let loose = false; const from = parseInt(m[2]);
        while (i < l.length) { const q = LIST.exec(l[i]); if (!q || /\d/.test(q[2]) !== num || q[2].slice(-1) !== kind || HR.test(l[i])) break; const wide = q[1].length + q[2].length + (q[3] === '\t' ? 1 : Math.min(q[3].length, 4) || 1), body = [l[i].slice(wide)], cut = new RegExp(`^( {${Math.min(wide, 2)},${wide}}|\\t)`); let blank = false; for (i++; i < l.length; i++) { if (!l[i].trim()) { blank = true; body.push(''); continue; } if (cut.test(l[i]) && !(LIST.test(l[i]) && /^ */.exec(l[i])![0].length < Math.min(wide, 2))) { if (blank && !/^\s*$/.test(body.join(''))) loose = true; blank = false; body.push(l[i].replace(cut, '')); continue; } if (blank || LIST.test(l[i]) || HR.test(l[i]) || HEAD.test(l[i]) || FENCE.test(l[i])) break; body.push(l[i].trim()); } if (blank && i < l.length && LIST.test(l[i])) loose = true; items.push(body); }
        i--; const tick = /^\[([ xX])\][ \t]+/; o += `<${num ? `ol start="${from}"` : 'ul'}>${items.map((b) => { const t = tick.exec(b[0]); if (t) b[0] = b[0].slice(t[0].length); return `<li>${t ? `<input type="checkbox"${t[1] === ' ' ? '' : ' checked'}>` : ''}${run(b, !loose || b.length < 2)}</li>`; }).join('')}</${num ? 'ol' : 'ul'}>`; continue;
      }
      if (!p.length && s.includes('|') && l[i + 1] !== undefined && RULE.test(l[i + 1]) && l[i + 1].includes('-') && cells(s).length === cells(l[i + 1]).length) { const al = cells(l[i + 1]).map((c) => (/^:.*:$/.test(c) ? 'center' : /:$/.test(c) ? 'right' : /^:/.test(c) ? 'left' : '')), row = (r: string, tag: string) => { const c = cells(r); return `<tr>${al.map((a, k) => `<${tag}${a ? ` align="${a}"` : ''}>${inline(c[k] ?? '', refs)}</${tag}>`).join('')}</tr>`; }; o += `<table>${row(s, 'th')}`; for (i += 2; i < l.length && l[i].trim() && !/^ {0,3}(>|#{1,6} |```)/.test(l[i]); i++) o += row(l[i], 'td'); i--; o += '</table>'; continue; }
      if (!p.length && TAG.test(s)) { const body: string[] = []; for (; i < l.length && l[i].trim(); i++) body.push(l[i]); o += body.join('\n'); continue; }
      p.push(s.trimStart());
    }
    end(); return o;
  };
  return run(lines) + (feet.length ? `<hr><ol>${feet.map((f) => `<li>${inline(f.join('\n'), refs)}</li>`).join('')}</ol>` : '');
}
export async function readMd(name: string, src: string): Promise<Doc> { return documentOf(name, await htmlBlocks(toHtml(src))); }
