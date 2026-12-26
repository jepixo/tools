import React, { useState } from 'react';
import { copyToClipboard } from '../../utils/format';
import { Drum } from '../parts/Drum';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';

/* 1. Word Counter */
export const WordCounterTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, intlLocale } = useI18n();
  const [text, setText] = useState((preset?.text as string) || attachedText || '');
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;
  const charsNoSpace = text.replace(/\s/g, '').length;
  const sentences = text.trim() ? text.split(/[.!?]+/).filter((s) => s.trim()).length : 0;
  const lines = text ? text.split(/\r?\n/).length : 0;
  const readMin = Math.max(1, Math.ceil(words / 200));

  return (
    <div className="field" style={{ gap: 12 }}>
      <textarea className="textarea" rows={7} placeholder={t('text.pastePlaceholder')} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="grid-3">
        <div className="stat-card"><div className="stat-label">{t('text.words')}</div><Drum>{words}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('text.characters')}</div><Drum>{chars}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('text.noSpaces')}</div><Drum>{charsNoSpace}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('text.sentences')}</div><Drum>{sentences}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('text.lines')}</div><Drum>{lines}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('text.readTime')}</div><Drum>{t('text.minutes', { count: words ? readMin : 0 })}</Drum></div>
      </div>
    </div>
  );
};

/* 2. Case Converter */
export const CaseConverterTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, intlLocale } = useI18n();
  const [text, setText] = useState((preset?.text as string) || attachedText || '');
  const toTitle = (s: string) => s.replace(/[\p{L}\p{N}_]\S*/gu, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
  const toSentence = (s: string) => s.toLowerCase().replace(/(^\s*[\p{L}\p{N}]|[.!?]\s+[\p{L}\p{N}])/gu, (c) => c.toUpperCase());
  const words = (s: string) => s.trim().replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').split(/[\s_-]+/).filter(Boolean);
  const toCamel = (s: string) => words(s).map((w, i) => i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
  const toSnake = (s: string) => words(s).map((w) => w.toLowerCase()).join('_');
  const toKebab = (s: string) => words(s).map((w) => w.toLowerCase()).join('-');

  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea" rows={6} placeholder={t('text.casePlaceholder')} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row">
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(text.toUpperCase())}>UPPERCASE</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(text.toLowerCase())}>lowercase</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(toTitle(text))}>Title Case</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(toSentence(text))}>Sentence case</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(toCamel(text))}>camelCase</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(toSnake(text))}>snake_case</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(toKebab(text))}>kebab-case</button>
        <button type="button" className="btn btn-sm" onClick={() => copyToClipboard(text)}>{t('common.copy')}</button>
      </div>
    </div>
  );
};

/* 3. Clean Text */
export const CleanTextTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, intlLocale } = useI18n();
  const [text, setText] = useState((preset?.text as string) || attachedText || '');
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea" rows={7} placeholder={t('text.messyPlaceholder')} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row">
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim())}>{t('text.collapseSpaces')}</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(text.replace(/\r?\n+/g, ' ').replace(/\s+/g, ' ').trim())}>{t('text.removeBreaks')}</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(text.replace(/<[^>]+>/g, ''))}>{t('text.stripHtml')}</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(text.replace(/[^\x20-\x7E\n\r\t]/g, ''))}>{t('text.stripAscii')}</button>
        <button type="button" className="btn btn-sm" onClick={() => copyToClipboard(text)}>{t('common.copy')}</button>
      </div>
    </div>
  );
};

/* 4. Line Tools */
export const LineToolsTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, intlLocale } = useI18n();
  const [text, setText] = useState((preset?.text as string) || attachedText || '');
  const lines = () => text.split(/\r?\n/);
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea mono" rows={8} placeholder={t('text.onePerLine')} value={text} onChange={(e) => setText(e.target.value)} />
      <div className="row">
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText([...new Set(lines())].join('\n'))}>{t('text.dedupe')}</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(lines().filter((l) => l.trim()).join('\n'))}>{t('text.removeEmpty')}</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(lines().sort((a, b) => a.localeCompare(b)).join('\n'))}>{t('text.sortAz')}</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(lines().sort((a, b) => b.localeCompare(a)).join('\n'))}>{t('text.sortZa')}</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(lines().reverse().join('\n'))}>{t('text.reverse')}</button>
        <button type="button" className="btn-ghost btn-sm" onClick={() => setText(lines().map((l, i) => `${i + 1}. ${l}`).join('\n'))}>{t('text.numberLines')}</button>
        <button type="button" className="btn btn-sm" onClick={() => copyToClipboard(text)}>{t('common.copy')}</button>
      </div>
    </div>
  );
};

/* 5. JSON Formatter */
export const JsonFormatterTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, intlLocale } = useI18n();
  const [input, setInput] = useState((preset?.text as string) || attachedText || '{"hello":"world","items":[1,2,3]}');
  const [err, setErr] = useState('');
  const format = (spaces: number) => {
    try {
      setInput(JSON.stringify(JSON.parse(input), null, spaces));
      setErr('');
    } catch (e: any) {
      setErr(e?.message || t('text.invalidJson'));
    }
  };
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea mono" rows={9} aria-label={t('dev.input')} value={input} onChange={(e) => setInput(e.target.value)} />
      <div className="row">
        <button type="button" className="btn" onClick={() => format(2)}>{t('text.format2')}</button>
        <button type="button" className="btn-ghost" onClick={() => format(0)}>{t('text.minify')}</button>
        <button type="button" className="btn-ghost" onClick={() => copyToClipboard(input)}>{t('common.copy')}</button>
      </div>
      {err && <div className="notice warn">{err}</div>}
    </div>
  );
};

/* 6. Base64 Encode & Decode */
export const Base64Tool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, intlLocale } = useI18n();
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
    } catch { setErr(t('text.invalidBase64')); }
  };
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea mono" rows={4} placeholder={t('text.base64Placeholder')} value={input} onChange={(e) => setInput(e.target.value)} />
      <div className="row">
        <button type="button" className="btn" onClick={encode}>{t('text.encodeBase64')}</button>
        <button type="button" className="btn-ye" onClick={decode}>{t('text.decodeBase64')}</button>
        {output && <button type="button" className="btn-ghost" onClick={() => copyToClipboard(output)}>{t('text.copyOutput')}</button>}
      </div>
      {err && <div className="notice warn">{err}</div>}
      {output && <textarea className="textarea mono" rows={4} readOnly value={output} />}
    </div>
  );
};

/* 7. URL Encode & Decode */
export const UrlEncodeTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, intlLocale } = useI18n();
  const [input, setInput] = useState((preset?.text as string) || attachedText || '');
  const [output, setOutput] = useState('');
  const [err, setErr] = useState('');
  const go = (work: (s: string) => string) => { try { setOutput(work(input)); setErr(''); } catch { setOutput(''); setErr(t('text.invalidUrl')); } };
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea mono" rows={4} placeholder={t('text.urlPlaceholder')} value={input} onChange={(e) => setInput(e.target.value)} />
      <div className="row">
        <button type="button" className="btn" onClick={() => go(encodeURIComponent)}>{t('text.encode')}</button>
        <button type="button" className="btn-ye" onClick={() => go(decodeURIComponent)}>{t('text.decode')}</button>
        {output && <button type="button" className="btn-ghost" onClick={() => copyToClipboard(output)}>{t('common.copy')}</button>}
      </div>
      {err && <div className="notice warn">{err}</div>}
      {output && <textarea className="textarea mono" rows={4} readOnly value={output} />}
    </div>
  );
};
