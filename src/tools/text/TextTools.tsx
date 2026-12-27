import React, { useState } from 'react';
import { copyToClipboard } from '../../utils/format';
import { Drum } from '../parts/Drum';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';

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
