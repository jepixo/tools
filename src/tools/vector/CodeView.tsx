import React, { useLayoutEffect, useMemo, useRef } from 'react';

const TOKEN = /(<!--[\s\S]*?-->|<[?!][^>]*>)|(<\/?)([\w:.-]+)|([\w:.-]+)(\s*=\s*)("[^"]*"|'[^']*')|(\/?>)/g;
/** Colours for tags, names and values. Long files stay plain so typing stays quick. */
function paint(code: string): React.ReactNode {
  if (code.length > 120_000) return code;
  const out: React.ReactNode[] = []; let at = 0, n = 0;
  for (const m of code.matchAll(TOKEN)) {
    if (m.index > at) out.push(code.slice(at, m.index)); at = m.index + m[0].length;
    if (m[1]) out.push(<i key={n++}>{m[1]}</i>); else if (m[3]) out.push(<i key={n++}>{m[2]}</i>, <b key={n++}>{m[3]}</b>);
    else if (m[4]) out.push(m[4], <i key={n++}>{m[5]}</i>, <em key={n++}>{m[6]}</em>); else out.push(<i key={n++}>{m[7]}</i>);
  }
  out.push(code.slice(at)); return out;
}

/** A text field laid exactly over a coloured copy of its text. */
export const CodeView: React.FC<{ code: string; label: string; bad: boolean; mark?: readonly [number, number]; onCode: (c: string) => void; onCaret: (at: number) => void }> = ({ code, label, bad, mark, onCode, onCaret }) => {
  const field = useRef<HTMLTextAreaElement>(null), box = useRef<HTMLDivElement>(null), shown = useMemo(() => paint(code), [code]);
  // Opens at the shape that was picked on the canvas.
  useLayoutEffect(() => {
    const el = field.current!; if (!mark) return;
    if (matchMedia('(pointer: fine)').matches) { el.focus({ preventScroll: true }); el.setSelectionRange(...mark); }
    const show = () => {
      if (!box.current) return; const pre = box.current.querySelector('pre')!, range = document.createRange(), walk = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT); let left = mark[0], node = walk.nextNode();
      while (node && left >= node.nodeValue!.length) { left -= node.nodeValue!.length; node = walk.nextNode(); }
      if (node) { range.setStart(node, left); range.setEnd(node, left + 1); box.current!.scrollTop += range.getBoundingClientRect().top - box.current!.getBoundingClientRect().top - box.current!.clientHeight / 3; }
    };
    show(); void document.fonts.ready.then(show); // lines break elsewhere once the font is there
  }, []);
  return (
    <div ref={box} className={`vec-code${bad ? ' is-bad' : ''}`}><div>
      <pre aria-hidden>{shown}{'\n'}</pre>
      <textarea ref={field} aria-label={label} aria-invalid={bad} value={code} spellCheck={false} autoCapitalize="off" autoCorrect="off" wrap="soft" onChange={(e) => onCode(e.target.value)} onSelect={(e) => onCaret(e.currentTarget.selectionStart)} />
    </div></div>
  );
};
