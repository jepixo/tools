import React, { useDeferredValue, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n, type I18n } from '../../i18n';
import { triggerDownload } from '../../utils/format';
import { Select } from '../parts/Select';
import { Copy, More, OpenText } from '../parts/quick';
import { csvToJson, jsonToCsv, looksJson, markIn, type Mark } from './csv';
import { doubles, JsonError, readJson, writeJson } from './json';
import './json.css';

/** Where the text stops being JSON, with the line itself and a mark under the place. */
const Trouble: React.FC<{ e: unknown }> = ({ e }) => {
  const { t } = useI18n(); if (!(e instanceof JsonError)) return <div className="notice warn" role="alert">{t('text.invalidJson')}</div>;
  return <div className="notice warn json-wrong" role="alert"><span>{t('q.jsonAt', { line: e.line, column: e.column, why: t(`q.json.${e.why}`, { found: e.found }) })}</span>{e.shown.trim() && <pre>{e.shown}{'\n'}{' '.repeat(e.caret)}▲</pre>}</div>;
};
const Twice: React.FC<{ names: string[]; t: I18n['t'] }> = ({ names, t }) => (names.length ? <div className="notice warn" role="status">{t('q.jsonTwice', { names: names.slice(0, 5).map((n) => `“${n}”`).join(', ') + (names.length > 5 ? ' …' : '') })}</div> : null);

/* JSON Formatter */
export const JsonFormatterTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t } = useI18n(), [input, setInput] = useState((preset?.text as string) || attachedText || ''), [gap, setGap] = useState('  '), [sorted, setSorted] = useState(false), [said, setSaid] = useState<{ wrong?: unknown; twice?: string[]; ok?: boolean }>({});
  const write = (by: string) => { try { const top = readJson(input); setInput(writeJson(top, by, sorted)); setSaid({ twice: doubles(top), ok: true }); } catch (wrong) { setSaid({ wrong }); } };
  const take = (s: string) => { setInput(s); setSaid({}); };
  return (
    <div className="field" style={{ gap: 10 }}>
      <textarea className="textarea grow mono" rows={12} spellCheck={false} aria-label={t('dev.input')} placeholder={'{"name":"Asha","id":12345678901234567}'} value={input} onChange={(e) => take(e.target.value)} />
      {said.wrong !== undefined && <Trouble e={said.wrong} />}{said.twice && <Twice names={said.twice} t={t} />}
      <More><div className="grid-2">
        <label className="field"><span className="field-label">{t('q.indent')}</span><Select label={t('q.indent')} value={gap} onChange={setGap}><option value="  ">{t('q.spaces', { count: 2 })}</option><option value="    ">{t('q.spaces', { count: 4 })}</option><option value={'\t'}>Tab</option></Select></label>
        <label className="row"><input type="checkbox" checked={sorted} onChange={(e) => setSorted(e.target.checked)} /><span>{t('q.sortNames')}</span></label>
      </div></More>
      <div className="row">
        <button type="button" className="btn" disabled={!input.trim()} onClick={() => write(gap)}>{t('q.format')}</button>
        <button type="button" className="btn-ghost" disabled={!input.trim()} onClick={() => write('')}>{t('text.minify')}</button>
        <Copy text={input} disabled={!input} />
        <OpenText accept=".json,.txt,.geojson,.webmanifest,application/json,text/plain" onText={take} />
        {said.ok && <button type="button" className="btn-ghost" onClick={() => triggerDownload(new Blob([input], { type: 'application/json' }), 'formatted.json')}><Download size={16} /> {t('q.download')}</button>}
      </div>
    </div>
  );
};

/* JSON & CSV: which way round it goes shows in the text itself */
export const JsonCsvTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, intlLocale } = useI18n(), [input, setInput] = useState((preset?.text as string) || attachedText || '[{"name":"Asha","phone":919876543210},{"name":"Ben","phone":14155550123}]'), [mark, setMark] = useState<Mark | 'auto'>('auto'), [name, setName] = useState('data');
  const late = useDeferredValue(input), json = looksJson(late);
  const made = useMemo<{ text: string; rows: number; wrong?: unknown }>(() => { if (!late.trim()) return { text: '', rows: 0 }; try { return json ? jsonToCsv(late, mark === 'auto' ? ',' : mark) : csvToJson(late, mark === 'auto' ? markIn(late) : mark); } catch (wrong) { return { text: '', rows: 0, wrong }; } }, [late, mark, json]);
  // Excel takes a CSV for old Windows letters unless it starts with this mark.
  const save = () => triggerDownload(json ? new Blob(['\ufeff', made.text.replace(/\r?\n/g, '\r\n')], { type: 'text/csv' }) : new Blob([made.text], { type: 'application/json' }), `${name}.${json ? 'csv' : 'json'}`);
  return (
    <div className="field" style={{ gap: 12 }}>
      <label className="field"><span className="field-label">{t('q.jsonOrCsv')}</span><textarea className="textarea grow mono" rows={7} spellCheck={false} value={input} onChange={(e) => setInput(e.target.value)} /></label>
      <div className="row"><OpenText accept=".json,.csv,.tsv,.txt,application/json,text/*" onText={(s, n) => { setInput(s); setName(n.replace(/\.[^.]+$/, '')); }} />
        <Select label={t('q.separator')} style={{ maxWidth: 230 }} value={mark} onChange={setMark}><option value="auto">{t('q.sep.auto')}</option><option value=",">{t('q.sep.comma')}</option><option value=";">{t('q.sep.semicolon')}</option><option value={'\t'}>{t('q.sep.tab')}</option></Select></div>
      {made.wrong !== undefined && <Trouble e={made.wrong} />}
      {made.text && <label className="field"><span className="field-label">{t('q.madeRows', { kind: json ? 'CSV' : 'JSON', count: made.rows, rows: made.rows.toLocaleString(intlLocale) })}</span><textarea className="textarea grow mono" rows={9} readOnly value={made.text} /></label>}
      {made.text && <div className="row"><button type="button" className="btn" onClick={save}><Download size={16} /> {t('common.download', { name: json ? 'CSV' : 'JSON' })}</button><Copy text={made.text} /></div>}
    </div>
  );
};
