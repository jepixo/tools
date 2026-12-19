import React, { useState } from 'react';
import { copyToClipboard } from '../../utils/format';
import type { ToolContextProps } from '../../types/tool';

/* 1. Word Counter */
export const WordCounterTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const [text, setText] = useState((preset?.text as string) || attachedText || '');
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;
  const charsNoSpace = text.replace(/\s/g, '').length;
  const sentences = text.trim() ? text.split(/[.!?]+/).filter((s) => s.trim()).length : 0;
  const lines = text ? text.split(/\r?\n/).length : 0;
  const readMin = Math.max(1, Math.ceil(words / 200));

  return (
    <div className="field" style={{ gap: 12 }}>
      <textarea className="textarea" rows={7} placeholder="Paste or type text…" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="grid-3">
        <div className="stat-card"><div className="stat-label">Words</div><div className="stat-val">{words}</div></div>
        <div className="stat-card"><div className="stat-label">Characters</div><div className="stat-val">{chars}</div></div>
        <div className="stat-card"><div className="stat-label">No Spaces</div><div className="stat-val">{charsNoSpace}</div></div>
        <div className="stat-card"><div className="stat-label">Sentences</div><div className="stat-val">{sentences}</div></div>
        <div className="stat-card"><div className="stat-label">Lines</div><div className="stat-val">{lines}</div></div>
        <div className="stat-card"><div className="stat-label">Read Time</div><div className="stat-val">{words ? `${readMin} min` : '0 min'}</div></div>
      </div>
    </div>
  );
};

/* 2. Case Converter */
export const CaseConverterTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const [text, setText] = useState((preset?.text as string) || attachedText || '');
  const toTitle = (s: string) => s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
  const toSentence = (s: string) => s.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, (c) => c.toUpperCase());
  const words = (s: string) => s.trim().replace(/([a-z])([A-Z])/g, '$1 $2').split(/[\s_-]+/).filter(Boolean);
  const toCamel = (s: string) => words(s).map((w, i) => i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
  const toSnake = (s: string) => words(s).map((w) => w.toLowerCase()).join('_');
  const toKebab = (s: string) => words(s).map((w) => w.toLowerCase()).join('-');

  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea" rows={6} placeholder="Enter text to convert…" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row">
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(text.toUpperCase())}>UPPERCASE</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(text.toLowerCase())}>lowercase</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(toTitle(text))}>Title Case</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(toSentence(text))}>Sentence case</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(toCamel(text))}>camelCase</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(toSnake(text))}>snake_case</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(toKebab(text))}>kebab-case</button>
        <button type="button" className="btn btn-sm" onClick={() => copyToClipboard(text)}>Copy</button>
      </div>
    </div>
  );
};

/* 3. Clean Text */
export const CleanTextTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const [text, setText] = useState((preset?.text as string) || attachedText || '');
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea" rows={7} placeholder="Paste messy text…" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row">
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim())}>Collapse Extra Spaces</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(text.replace(/\r?\n+/g, ' ').replace(/\s+/g, ' ').trim())}>Remove Line Breaks</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(text.replace(/<[^>]+>/g, ''))}>Strip HTML Tags</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(text.replace(/[^\x20-\x7E\n\r\t]/g, ''))}>Strip Non-ASCII</button>
        <button type="button" className="btn btn-sm" onClick={() => copyToClipboard(text)}>Copy</button>
      </div>
    </div>
  );
};

/* 4. Line Tools */
export const LineToolsTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const [text, setText] = useState((preset?.text as string) || attachedText || '');
  const lines = () => text.split(/\r?\n/);
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea mono" rows={8} placeholder="One item per line…" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row">
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText([...new Set(lines())].join('\n'))}>Deduplicate</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(lines().filter((l) => l.trim()).join('\n'))}>Remove Empty</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(lines().sort((a, b) => a.localeCompare(b)).join('\n'))}>Sort A→Z</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(lines().sort((a, b) => b.localeCompare(a)).join('\n'))}>Sort Z→A</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(lines().reverse().join('\n'))}>Reverse</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(lines().map((l, i) => `${i + 1}. ${l}`).join('\n'))}>Number Lines</button>
        <button type="button" className="btn btn-sm" onClick={() => copyToClipboard(text)}>Copy</button>
      </div>
    </div>
  );
};

/* 5. JSON Formatter */
export const JsonFormatterTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const [input, setInput] = useState((preset?.text as string) || attachedText || '{"hello":"world","items":[1,2,3]}');
  const [err, setErr] = useState('');
  const format = (spaces: number) => {
    try {
      setInput(JSON.stringify(JSON.parse(input), null, spaces));
      setErr('');
    } catch (e: any) {
      setErr(e?.message || 'Invalid JSON');
    }
  };
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea mono" rows={9} value={input} onChange={(e) => setInput(e.target.value)} />
      <div className="row">
        <button type="button" className="btn" onClick={() => format(2)}>Format (2 spaces)</button>
        <button type="button" className="btn-ghost" onClick={() => format(0)}>Minify</button>
        <button type="button" className="btn-ghost" onClick={() => copyToClipboard(input)}>Copy</button>
      </div>
      {err && <div className="notice warn">{err}</div>}
    </div>
  );
};

/* 6. Base64 Encode & Decode */
export const Base64Tool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const [input, setInput] = useState((preset?.text as string) || attachedText || '');
  const [output, setOutput] = useState('');
  const [err, setErr] = useState('');
  const encode = () => {
    try {
      const bytes = new TextEncoder().encode(input);
      let bin = '';
      bytes.forEach((b) => (bin += String.fromCharCode(b)));
      setOutput(btoa(bin));
      setErr('');
    } catch (e: any) { setErr(e.message); }
  };
  const decode = () => {
    try {
      const bin = atob(input.trim());
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      setOutput(new TextDecoder().decode(bytes));
      setErr('');
    } catch { setErr('Invalid Base64 input'); }
  };
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea mono" rows={4} placeholder="Text or Base64…" value={input} onChange={(e) => setInput(e.target.value)} />
      <div className="row">
        <button type="button" className="btn" onClick={encode}>Encode → Base64</button>
        <button type="button" className="btn-ye" onClick={decode}>Decode Base64 → Text</button>
        {output && <button type="button" className="btn-ghost" onClick={() => copyToClipboard(output)}>Copy Output</button>}
      </div>
      {err && <div className="notice warn">{err}</div>}
      {output && <textarea className="textarea mono" rows={4} readOnly value={output} />}
    </div>
  );
};

/* 7. URL Encode & Decode */
export const UrlEncodeTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const [input, setInput] = useState((preset?.text as string) || attachedText || '');
  const [output, setOutput] = useState('');
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea mono" rows={4} placeholder="URL or text…" value={input} onChange={(e) => setInput(e.target.value)} />
      <div className="row">
        <button type="button" className="btn" onClick={() => setOutput(encodeURIComponent(input))}>Encode</button>
        <button type="button" className="btn-ye" onClick={() => { try { setOutput(decodeURIComponent(input)); } catch { setOutput('Invalid URL encoding'); } }}>Decode</button>
        {output && <button type="button" className="btn-ghost" onClick={() => copyToClipboard(output)}>Copy</button>}
      </div>
      {output && <textarea className="textarea mono" rows={4} readOnly value={output} />}
    </div>
  );
};
