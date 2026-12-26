import { Color } from '../parts/Color';
import React, { useEffect, useState } from 'react';
import { diffLines } from 'diff';
import * as XLSX from 'xlsx';
import { copyToClipboard } from '../../utils/format';
import { Drum } from '../parts/Drum';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';

/* 1. Hash Generator */
export const HashGeneratorTool: React.FC<ToolContextProps> = ({ attachedText }) => {
  const { t, intlLocale } = useI18n();
  const [input, setInput] = useState(attachedText || 'hello world');
  const [hashes, setHashes] = useState<Record<string, string>>({});

  useEffect(() => {
    const data = new TextEncoder().encode(input);
    Promise.all(
      (['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const).map(async (alg) => {
        const buf = await crypto.subtle.digest(alg, data);
        const hex = Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
        return [alg, hex] as const;
      }),
    ).then((entries) => setHashes(Object.fromEntries(entries)));
  }, [input]);

  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea mono" rows={3} aria-label={t('dev.input')} value={input} onChange={(e) => setInput(e.target.value)} />
      {Object.entries(hashes).map(([alg, hex]) => (
        <div key={alg} className="list-item">
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="field-label">{alg}</div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 12, wordBreak: 'break-all' }}>{hex}</div>
          </div>
          <button type="button" className="btn-ghost btn-sm" onClick={() => copyToClipboard(hex)}>{t('common.copy')}</button>
        </div>
      ))}
    </div>
  );
};

/* 2. UUID Generator */
export const UuidGeneratorTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [count, setCount] = useState(5);
  const [list, setList] = useState<string[]>(() => Array.from({ length: 5 }, () => crypto.randomUUID()));
  const gen = () => setList(Array.from({ length: Math.min(100, Math.max(1, count)) }, () => crypto.randomUUID()));
  return (
    <div className="field" style={{ gap: 10 }}>
      <div className="row">
        <input className="input" style={{ maxWidth: 100 }} type="number" aria-label={t('dev.count')} min={1} max={100} value={count} onChange={(e) => setCount(Number(e.target.value))} />
        <button type="button" className="btn" onClick={gen}>{t('dev.generateUuids')}</button>
        <button type="button" className="btn-ghost" onClick={() => copyToClipboard(list.join('\n'))}>{t('dev.copyAll')}</button>
      </div>
      <textarea className="textarea mono" rows={6} readOnly value={list.join('\n')} />
    </div>
  );
};

/* 3. JWT Decoder */
export const JwtDecoderTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, intlLocale } = useI18n();
  const [token, setToken] = useState((preset?.text as string) || attachedText || '');
  let header = '';
  let payload = '';
  let err = '';
  if (token.trim()) {
    try {
      const parts = token.trim().split('.');
      if (parts.length < 2) throw new Error(t('dev.jwtParts'));
      const dec = (s: string) => JSON.stringify(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)))), null, 2);
      header = dec(parts[0]);
      payload = dec(parts[1]);
    } catch (e: any) {
      err = e?.message || t('dev.invalidJwt');
    }
  }
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea mono" rows={3} placeholder={t('dev.jwtPlaceholder')} value={token} onChange={(e) => setToken(e.target.value)} />
      {err && <div className="notice warn">{err}</div>}
      {(header || payload) && (
        <div className="grid-2">
          <div className="field"><span className="field-label">{t('dev.header')}</span><textarea className="textarea mono" rows={6} readOnly value={header} /></div>
          <div className="field"><span className="field-label">{t('dev.payload')}</span><textarea className="textarea mono" rows={6} readOnly value={payload} /></div>
        </div>
      )}
    </div>
  );
};

/* 4. Timestamp Converter */
export const TimestampConverterTool: React.FC<ToolContextProps> = ({ preset }) => {
  const { t, intlLocale } = useI18n();
  const [ts, setTs] = useState((preset?.text as string) || String(Math.floor(Date.now() / 1000)));
  const num = ts.trim() ? Number(ts) : NaN;
  const ms = Math.abs(num) > 1e11 ? num : num * 1000;
  const d = Number.isFinite(ms) ? new Date(ms) : null;
  const valid = d && !isNaN(d.getTime());

  return (
    <div className="field" style={{ gap: 10 }}>
      <div className="row">
        <input className="input mono" style={{ maxWidth: 260 }} value={ts} onChange={(e) => setTs(e.target.value)} />
        <button type="button" className="btn-ghost" onClick={() => setTs(String(Math.floor(Date.now() / 1000)))}>{t('dev.nowSec')}</button>
        <button type="button" className="btn-ghost" onClick={() => setTs(String(Date.now()))}>{t('dev.nowMs')}</button>
      </div>
      {valid && (
        <div className="grid-2">
          <div className="stat-card"><div className="stat-label">UTC / ISO</div><Drum style={{ fontSize: 15 }}>{d.toISOString()}</Drum></div>
          <div className="stat-card"><div className="stat-label">{t('dev.localTime')}</div><Drum style={{ fontSize: 15 }}>{d.toLocaleString(intlLocale)}</Drum></div>
        </div>
      )}
    </div>
  );
};

/* 5. Regex Tester */
export const RegexTesterTool: React.FC<ToolContextProps> = ({ attachedText }) => {
  const { t, intlLocale } = useI18n();
  const [pattern, setPattern] = useState('\\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}\\b');
  const [flags, setFlags] = useState('gi');
  const [text, setText] = useState(attachedText || 'Contact support@jepixo.com or sales@example.org');
  let matches: string[] = [];
  let err = '';
  try {
    const re = new RegExp(pattern, flags);
    matches = Array.from(text.matchAll(flags.includes('g') ? re : new RegExp(pattern, `${flags}g`)), (m) => m[0]);
  } catch (e: any) {
    err = e.message;
  }
  return (
    <div className="field" style={{ gap: 10 }}>
      <div className="row">
        <input className="input mono" style={{ flex: 1 }} value={pattern} onChange={(e) => setPattern(e.target.value)} placeholder={t('dev.pattern')} />
        <input className="input mono" style={{ width: 80 }} value={flags} onChange={(e) => setFlags(e.target.value)} placeholder={t('dev.flags')} />
      </div>
      <textarea className="textarea mono" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
      {err ? <div className="notice warn">{err}</div> : <div className="notice">{t('dev.matches', { count: matches.length, list: matches.join(', ') || t('dev.noMatches') })}</div>}
    </div>
  );
};

/* 6. Text Diff */
export const TextDiffTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [a, setA] = useState('Line 1\nLine 2\nLine 3');
  const [b, setB] = useState('Line 1\nLine 2 edited\nLine 3\nLine 4');
  const parts = diffLines(a, b);
  return (
    <div className="field" style={{ gap: 10 }}>
      <div className="grid-2">
        <textarea className="textarea mono" rows={6} aria-label={t('dev.original')} value={a} onChange={(e) => setA(e.target.value)} />
        <textarea className="textarea mono" rows={6} aria-label={t('dev.changed')} value={b} onChange={(e) => setB(e.target.value)} />
      </div>
      <div style={{ borderRadius: 14, padding: 10, fontFamily: 'var(--mono)', fontSize: 12, background: 'var(--well)' }}>
        {parts.map((p, i) => (
          <div key={i} style={{ background: p.added ? 'var(--added)' : p.removed ? 'var(--removed)' : 'transparent', whiteSpace: 'pre-wrap' }}>
            {p.added ? '+ ' : p.removed ? '- ' : '  '}{p.value}
          </div>
        ))}
      </div>
    </div>
  );
};

/* 7. JSON <-> CSV Converter */
/** A list or object inside a row stays in its cell, as JSON. */
const flat = (row: unknown) => (row && typeof row === 'object' ? Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v && typeof v === 'object' ? JSON.stringify(v) : v])) : { value: row });
/** A CSV cell as a number or true/false, when it reads back exactly the same. */
const typed = (v: unknown) => {
  const s = String(v);
  if (/^(true|false)$/i.test(s)) return s.toLowerCase() === 'true';
  return /^-?\d+(\.\d+)?$/.test(s) && String(Number(s)) === s ? Number(s) : v;
};

export const JsonCsvTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, intlLocale } = useI18n();
  const [input, setInput] = useState((preset?.text as string) || attachedText || '[{"name":"Alice","age":30},{"name":"Bob","age":25}]');
  const [output, setOutput] = useState('');
  const [err, setErr] = useState('');
  const jsonToCsv = () => {
    try {
      const data = JSON.parse(input);
      const ws = XLSX.utils.json_to_sheet((Array.isArray(data) ? data : [data]).map(flat));
      setOutput(XLSX.utils.sheet_to_csv(ws));
      setErr('');
    } catch (e: any) { setErr(e.message); }
  };
  const csvToJson = () => {
    try {
      // Read as plain text: otherwise 0123 loses its zero and a date becomes a day count.
      const wb = XLSX.read(input, { type: 'string', raw: true });
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]]).map((row) => Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typed(v)])));
      setOutput(JSON.stringify(rows, null, 2));
      setErr('');
    } catch (e: any) { setErr(e.message); }
  };
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea mono" rows={6} aria-label={t('dev.input')} value={input} onChange={(e) => setInput(e.target.value)} />
      <div className="row">
        <button type="button" className="btn" onClick={jsonToCsv}>JSON → CSV</button>
        <button type="button" className="btn-ye" onClick={csvToJson}>CSV → JSON</button>
        {output && <button type="button" className="btn-ghost" onClick={() => copyToClipboard(output)}>{t('common.copy')}</button>}
      </div>
      {err && <div className="notice warn">{err}</div>}
      {output && <textarea className="textarea mono" rows={6} readOnly value={output} />}
    </div>
  );
};

/* 8. Color Contrast Checker */
export const ColorContrastTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n();
  const [fg, setFg] = useState('#0a0a0a');
  const [bg, setBg] = useState('#ffe500');
  const lum = (hex: string) => {
    const given = hex.trim().replace('#', '');
    if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(given)) return NaN;
    const h = given.length === 3 ? given.replace(/./g, '$&$&') : given;
    const rgb = [0, 2, 4].map((i) => {
      const c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const l1 = lum(fg), l2 = lum(bg);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="row">
        <div className="row"><span>{t('dev.foreground')}</span><Color label={t('dev.foreground')} value={fg} onChange={setFg} /><input className="input mono" aria-label={t('dev.foreground')} style={{ width: 95 }} value={fg} onChange={(e) => setFg(e.target.value)} /></div>
        <div className="row"><span>{t('dev.background')}</span><Color label={t('dev.background')} value={bg} onChange={setBg} /><input className="input mono" aria-label={t('dev.background')} style={{ width: 95 }} value={bg} onChange={(e) => setBg(e.target.value)} /></div>
      </div>
      <div style={{ background: bg, color: fg, borderRadius: 14, padding: 18, fontWeight: 700, fontSize: 18 }}>
        {t('dev.sample', { ratio: ratio ? ratio.toFixed(2) : '—' })}
      </div>
      <div className="grid-3">
        <div className="stat-card"><div className="stat-label">{t('dev.ratio')}</div><Drum>{ratio ? `${ratio.toFixed(2)}:1` : '—'}</Drum></div>
        <div className="stat-card"><div className="stat-label">{t('dev.aaNormal')}</div><Drum>{!ratio ? '—' : ratio >= 4.5 ? t('dev.pass') : t('dev.fail')}</Drum></div>
        <div className="stat-card"><div className="stat-label">WCAG AAA</div><Drum>{!ratio ? '—' : ratio >= 7 ? t('dev.pass') : t('dev.fail')}</Drum></div>
      </div>
    </div>
  );
};
