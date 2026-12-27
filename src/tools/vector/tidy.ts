/** Takes out of a drawing what does not show: notes, what editors keep for themselves, hidden and empty parts, names nobody asks for and digits nobody sees. Null if it is no drawing. */
export function tidy(src: string, places: number): string | null {
  const doc = new DOMParser().parseFromString(src.replace(/^\ufeff/, '').trim(), 'image/svg+xml'), root = doc.documentElement; if (root.nodeName !== 'svg' && root.localName !== 'svg' || doc.querySelector('parsererror')) return null;
  if (!root.getAttribute('viewBox')) { const w = parseFloat(root.getAttribute('width') ?? ''), h = parseFloat(root.getAttribute('height') ?? ''); if (w && h && !/%/.test(`${root.getAttribute('width')}${root.getAttribute('height')}`)) root.setAttribute('viewBox', `0 0 ${w} ${h}`); }
  const KEEP = new Set(['http://www.w3.org/2000/svg', null]), walk = doc.createTreeWalker(root, NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_PROCESSING_INSTRUCTION), notes: ChildNode[] = []; while (walk.nextNode()) notes.push(walk.currentNode as ChildNode); notes.forEach((n) => n.remove());
  const all = () => [...root.querySelectorAll('*')], moving = all().some((e) => /^(animate|animateTransform|animateMotion|set|script)$/.test(e.localName)), css = all().filter((e) => e.localName === 'style').map((e) => e.textContent ?? '').join('\n');
  for (const e of all()) if (!KEEP.has(e.namespaceURI) || e.localName === 'metadata' || (!moving && !css && e.getAttribute('display') === 'none' && !e.closest('defs,symbol,clipPath,mask'))) e.remove();
  // What a colour, a use or a style points at keeps its name.
  const text = new XMLSerializer().serializeToString(root), asked = new Set([...text.matchAll(/url\(\s*["']?#([^)"']+)["']?\s*\)|href="#([^"]+)"|(?:begin|end|aria-\w+)="([^"]+)"/g)].flatMap((m) => [m[1], m[2], ...(m[3] ?? '').split(/[\s.;]+/)]).filter(Boolean)); [...css.matchAll(/#([\w-]+)/g)].forEach((m) => asked.add(m[1]));
  const round = (s: string) => s.replace(/-?(?:\d+\.\d+|\.\d+)(?:e[-+]?\d+)?/gi, (n) => { const v = Number(n), r = Math.abs(v) < 1 && Math.abs(v) > 0 && places < 3 ? +v.toFixed(places + 1) : +v.toFixed(places); return String(r).replace(/^(-?)0\./, '$1.'); });
  for (const e of [root, ...all()]) for (const a of [...e.attributes]) {
    if (a.prefix && !['xml', 'xlink', 'xmlns'].includes(a.prefix)) { e.removeAttributeNode(a); continue; } if (a.prefix === 'xmlns' && a.localName !== 'xlink') { e.removeAttributeNode(a); continue; }
    if (a.name === 'id' && !asked.has(a.value) && !moving && e !== root) { e.removeAttribute('id'); continue; } if (/^(data-|sketch)/.test(a.name) && !css.includes(a.name) && !moving || a.name === 'enable-background' || (a.name === 'version' && e === root)) { e.removeAttribute(a.name); continue; }
    if (a.name === 'd') { const v = separated(a.value, places, round); e.setAttribute('d', v); } else if (/^(points|transform|gradientTransform|patternTransform|x|y|x1|y1|x2|y2|cx|cy|r|rx|ry|width|height|dx|dy|stroke-width|stroke-dasharray|stroke-dashoffset|font-size|viewBox)$/.test(a.name)) e.setAttribute(a.name, a.name.endsWith('ransform') ? a.value.replace(/-?\d*\.\d+(?:e[-+]?\d+)?/gi, (n) => String(+Number(n).toFixed(places + 2))).trim() : round(a.value).trim());
    if (!a.value.trim() && ['class', 'style', 'transform'].includes(a.name)) e.removeAttribute(a.name);
  }
  if (!moving) for (let again = true; again; ) { again = false; for (const e of all()) if (/^(g|defs|text|tspan)$/.test(e.localName) && !e.children.length && !(e.textContent ?? '').trim() && !asked.has(e.id) && !e.getAttribute('filter')) { e.remove(); again = true; } }
  if (!moving && !css) for (const e of all().reverse()) if (e.localName === 'g' && !e.attributes.length && e.parentElement) e.replaceWith(...e.childNodes);
  const keep = (n: Node): boolean => !!n.parentElement?.closest('text,style,script,title,desc'), blanks = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT), drop: ChildNode[] = []; while (blanks.nextNode()) if (!keep(blanks.currentNode) && !(blanks.currentNode.textContent ?? '').trim()) drop.push(blanks.currentNode as ChildNode); drop.forEach((n) => n.remove());
  if (![...root.querySelectorAll('*'), root].some((e) => [...e.attributes].some((a) => a.prefix === 'xlink'))) root.removeAttribute('xmlns:xlink');
  return new XMLSerializer().serializeToString(root).replace(/ xmlns:xlink="[^"]*"(?=[^>]* xmlns:xlink=)/g, '');
}
/** A path with fewer digits and without the gaps it does not need. Flags of arcs are read as they are written, also when they touch what follows. */
function separated(d: string, places: number, round: (s: string) => string): string {
  const out: string[] = []; for (const [, c, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*(?:[eE][-+]?\d+[^a-zA-Z]*)*)/g)) {
    const nums: string[] = []; let i = 0; const R = /\s*,?\s*([-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?)/y, F = /\s*,?\s*([01])/y; while (i < rest.length) { const flag = /a/i.test(c) && [3, 4].includes(nums.length % 7), q = flag ? F : R; q.lastIndex = i; const m = q.exec(rest); if (!m) { if (rest.slice(i).trim()) return round(d); break; } nums.push(flag ? m[1] : String(+Number(m[1]).toFixed(places)).replace(/^(-?)0\./, '$1.')); i = q.lastIndex; }
    out.push(c + nums.reduce((s, n, k) => s + (k && !n.startsWith('-') ? ' ' : '') + n, ''));
  } return out.join('');
}
