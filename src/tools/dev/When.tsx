import React, { useEffect, useMemo, useState } from 'react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { Drum } from '../parts/Drum';
import { Copy } from '../parts/quick';
import { Select } from '../parts/Select';
import { here, momentOf, places, UTC } from '../time/zones';
import { apart, boxes, readWhen } from './when';

/** A timestamp from a date, or a date from a timestamp: whichever is typed, everything else follows. */
export const TimestampConverterTool: React.FC<ToolContextProps> = ({ preset, attachedText }) => {
  const { t, intlLocale, locale } = useI18n(), [mine] = useState(here), [id, setId] = useState(mine.id), all = useMemo(() => [mine, UTC, ...places().filter((p) => p.id !== mine.id && p.id !== UTC.id)].filter((p, i, a) => a.findIndex((q) => q.id === p.id) === i), [mine]), zone = (all.find((p) => p.id === id) ?? mine).zone;
  const [typed, setTyped] = useState(() => (preset?.text as string) || attachedText.trim().slice(0, 100) || String(Math.floor(Date.now() / 1000))), [now, setNow] = useState(() => Date.now()), found = readWhen(typed, zone), ms = found?.ms, at = ms === undefined ? null : boxes(zone, ms);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  const move = (date: string, time: string) => { const [y, m, d] = date.split('-').map(Number), [h, min] = time.split(':').map(Number); if ([y, m, d, h, min].every(Number.isFinite) && y > 0) setTyped(String(Math.floor(momentOf(zone, { y, m, d, h, min }) / 1000))); };
  const row = (label: string, value: string) => <div className="stat-card with-copy"><div className="stat-label">{label}</div><Drum style={{ fontSize: 17 }}>{value}</Drum><Copy small name={label} text={value} /></div>;
  return (
    <div className="field" style={{ gap: 12 }}>
      <label className="field"><span className="field-label">{t('q.when.any')}</span><input className="input mono" value={typed} placeholder="1766836800, 2026-12-27 18:30" onChange={(e) => setTyped(e.target.value)} /></label>
      <div className="grid-3">
        <label className="field"><span className="field-label">{t('q.zone.date')}</span><input className="input" type="date" max="9999-12-31" value={at?.date ?? ''} onChange={(e) => move(e.target.value, at?.time ?? '00:00')} /></label>
        <label className="field"><span className="field-label">{t('q.zone.time')}</span><input className="input" type="time" value={at?.time ?? ''} onChange={(e) => move(at?.date ?? boxes(zone, Date.now()).date, e.target.value)} /></label>
        <label className="field"><span className="field-label">{t('q.zone.in')}</span><Select label={t('q.zone.in')} value={id} onChange={setId}>{all.map((p) => <option key={p.id} value={p.id}>{p.id === mine.id && p.id !== UTC.id ? t('q.zone.here', { city: p.city }) : p.city}</option>)}</Select></label>
      </div>
      <div className="row"><button type="button" className="btn-ghost" onClick={() => setTyped(String(Math.floor(Date.now() / 1000)))}>{t('q.zone.now')}</button></div>
      {ms === undefined ? !!typed.trim() && <div className="notice warn">{t('q.when.bad')}</div> : <>
        <div className="grid-2">{row(t('q.when.s'), String(Math.floor(ms / 1000)))}{row(t('q.when.ms'), String(Math.trunc(ms)))}{row('UTC / ISO', new Date(ms).toISOString())}{row(t('dev.localTime'), new Date(ms).toLocaleString(intlLocale, { timeZone: zone, weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' }))}</div>
        <p className="quick-note">{new Intl.RelativeTimeFormat(intlLocale ?? locale, { numeric: 'auto' }).format(...apart(ms, now))}{found?.grain && found.grain !== 's' && ` · ${t('q.when.read', { unit: found.grain })}`}</p>
      </>}
    </div>
  );
};
