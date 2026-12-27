import React, { useEffect, useMemo, useState } from 'react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Copy, More } from '../parts/quick';
import { readToken, TIMES, verify } from './jwt';
import { apart } from './when';
import './dev.css';

export const JwtDecoderTool: React.FC<ToolContextProps> = ({ attachedText, preset }) => {
  const { t, intlLocale, locale } = useI18n(), [text, setText] = useState((preset?.text as string) || attachedText || ''), token = useMemo(() => readToken(text), [text]), [key, setKey] = useState(''), [coded, setCoded] = useState(false), [good, setGood] = useState<boolean | 'bad' | null>(null), [now, setNow] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  useEffect(() => { setGood(null); if (!token || !key.trim()) return; let live = true; verify(token, key, coded).then((ok) => { if (live) setGood(ok); }, () => { if (live) setGood('bad'); }); return () => { live = false; }; }, [token, key, coded]);
  const body = (token?.body && typeof token.body === 'object' ? token.body : {}) as Record<string, unknown>, time = (k: string) => { const v = Number(body[k]); return body[k] !== undefined && Number.isFinite(v) && Math.abs(v) < 8.64e12 ? v * 1000 : null; }, end = time('exp'), from = time('nbf'), ago = (ms: number) => new Intl.RelativeTimeFormat(intlLocale ?? locale, { numeric: 'auto' }).format(...apart(ms, now));
  const times = TIMES.flatMap((k) => { const v = time(k); return v === null ? [] : [[k, v] as const]; });
  return (
    <div className="field" style={{ gap: 12 }}>
      <textarea className="textarea grow mono" rows={4} spellCheck={false} placeholder={t('dev.jwtPlaceholder')} value={text} onChange={(e) => setText(e.target.value)} />
      {!!text.trim() && !token && <div className="notice warn">{t('q.jwt.bad')}</div>}
      {token && <>
        {end !== null && end <= now ? <div className="notice warn" role="status">{t('q.jwt.over', { when: ago(end) })}</div> : from !== null && from > now ? <div className="notice warn" role="status">{t('q.jwt.early', { when: ago(from) })}</div> : <div className="notice ok" role="status">{end !== null ? t('q.jwt.open', { when: ago(end) }) : t('q.jwt.endless')}</div>}
        {times.length > 0 && <dl className="jwt-times">{times.map(([k, ms]) => <React.Fragment key={k}><dt>{t(`q.jwt.${k}`)} <code>{k}</code></dt><dd>{new Date(ms).toLocaleString(intlLocale, { dateStyle: 'medium', timeStyle: 'medium' })} · {ago(ms)}</dd></React.Fragment>)}</dl>}
        <div className="grid-2">{([['dev.payload', token.body], ['dev.header', token.head]] as const).map(([name, v]) => { const s = typeof v === 'string' ? v : JSON.stringify(v, null, 2); return <div key={name} className="field"><div className="row" style={{ justifyContent: 'space-between' }}><span className="field-label">{t(name)}</span><Copy small name={t(name)} text={s} /></div><textarea className="textarea grow mono" rows={Math.min(14, Math.max(5, s.split('\n').length))} readOnly aria-label={t(name)} value={s} /></div>; })}</div>
        <More label={t('q.jwt.check')}>
          <label className="field"><span className="field-label">{t('q.jwt.key')} ({String(token.head.alg ?? '?')})</span><textarea className="textarea grow mono" rows={3} spellCheck={false} autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} /></label>
          {String(token.head.alg).startsWith('HS') && <label className="row quick-tick"><input type="checkbox" checked={coded} onChange={(e) => setCoded(e.target.checked)} /><span>{t('q.jwt.coded')}</span></label>}
          {good !== null && <div className={`notice ${good === true ? 'ok' : 'warn'}`} role="status">{t(good === true ? 'q.jwt.good' : good === 'bad' ? 'q.jwt.badKey' : 'q.jwt.wrong')}</div>}
          <p className="quick-note">{t('q.jwt.stays')}</p>
        </More>
      </>}
    </div>
  );
};
