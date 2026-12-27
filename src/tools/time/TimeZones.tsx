import React, { useEffect, useMemo, useState } from 'react';
import { IconMoon, IconSun, IconX } from '@tabler/icons-react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';
import { pad } from '../calc/days';
import { Drum } from '../parts/Drum';
import { Select } from '../parts/Select';
import { aheadOf, clockIn, dayStart, here, momentOf, placeOf, places, shared, type Place } from './zones';
import './zones.css';

const KEEP = 'jpxo_zones', FIRST = ['UTC|UTC', 'America/New_York|New York', 'America/Los_Angeles|Los Angeles', 'Europe/London|London', 'Europe/Berlin|Berlin', 'Asia/Kolkata|Kolkata', 'Asia/Tokyo|Tokyo', 'Australia/Sydney|Sydney'];
const kept = (): Place[] => {
  let ids = FIRST; try { const saved = JSON.parse(localStorage.getItem(KEEP) ?? 'null'); if (Array.isArray(saved)) ids = saved.filter((x) => typeof x === 'string').slice(0, 40); } catch { /* storage is off, or holds something else */ }
  return ids.flatMap((id) => placeOf(id) ?? []);
};

/** Clocks that run, for the places someone picked. Setting a time shows that moment everywhere instead. */
export const TimeZoneTool: React.FC<ToolContextProps> = () => {
  const { t, intlLocale } = useI18n(), [mine] = useState(here), [list, setList] = useState(kept), [set, setSet] = useState<number | null>(null), [base, setBase] = useState(mine.id), [now, setNow] = useState(() => Date.now());
  useEffect(() => { const tick = () => setNow((was) => (Math.floor(was / 60_000) === Math.floor(Date.now() / 60_000) ? was : Date.now())), id = setInterval(tick, 1000); document.addEventListener('visibilitychange', tick); return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); }; }, []);
  const change = (next: Place[]) => { setList(next); try { localStorage.setItem(KEEP, JSON.stringify(next.map((p) => p.id))); } catch { /* it stays for this visit */ } };
  // The clock of this place is not shown twice.
  const shown = useMemo(() => [mine, ...list.filter((p) => p.id !== mine.id)], [mine, list]), at = set ?? now, by = shown.find((p) => p.id === base) ?? mine, c = clockIn(by.zone, at);
  const move = (date: string, time: string) => { const [y, m, d] = date.split('-').map(Number), [h, min] = time.split(':').map(Number); if (![y, m, d, h, min].every(Number.isFinite) || y < 1900 || y > 9999) return; setSet(momentOf(by.zone, { y, m, d, h, min })); };
  const date = `${pad(c.y, 4)}-${pad(c.m)}-${pad(c.d)}`, time = `${pad(c.h)}:${pad(c.min)}`, say = (zone: string, ms: number, o: Intl.DateTimeFormatOptions) => new Date(ms).toLocaleString(intlLocale, { timeZone: zone, ...o });
  const apart = (p: Place) => { const m = aheadOf(p.zone, at) - aheadOf(by.zone, at); return m ? `${m > 0 ? '+' : '−'}${Math.floor(Math.abs(m) / 60)}:${pad(Math.abs(m) % 60)} h` : ''; };
  // Everyone at work, or at least awake.
  const zones = shown.map((p) => p.zone).join(), day = dayStart(by.zone, at), good = useMemo(() => { const all = [...new Set(zones.split(','))]; if (all.length < 2) return null; for (const [key, from, to] of [['q.zone.work', 9, 18], ['q.zone.awake', 7, 23]] as const) { const spans = shared(by.zone, all, day, from, to); if (spans.length) return { key, spans }; } return { key: 'q.zone.none' as const, spans: [] }; }, [zones, by.zone, day]);
  const hour = (ms: number) => say(by.zone, ms, { hour: 'numeric', minute: '2-digit' });
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="zone-set">
        <label className="field"><span className="field-label">{t('q.zone.time')}</span><input className="input" type="time" value={time} onChange={(e) => move(date, e.target.value)} /></label>
        <label className="field"><span className="field-label">{t('q.zone.date')}</span><input className="input" type="date" value={date} onChange={(e) => move(e.target.value, time)} /></label>
        <label className="field"><span className="field-label">{t('q.zone.in')}</span><Select label={t('q.zone.in')} value={by.id} onChange={setBase}>{shown.map((p) => <option key={p.id} value={p.id}>{p.id === mine.id ? t('q.zone.here', { city: p.city }) : p.city}</option>)}</Select></label>
        {set !== null && <button type="button" className="btn-ghost" onClick={() => { setSet(null); setNow(Date.now()); }}>{t('q.zone.now')}</button>}
      </div>
      <div className="grid-2">
        {shown.map((p) => { const k = clockIn(p.zone, at), light = k.h >= 6 && k.h < 18; return (
          <div key={p.id} className="stat-card zone-card" data-zone={p.zone}>
            <div className="stat-label">{light ? <IconSun size={15} /> : <IconMoon size={15} />}<b>{p.id === mine.id ? t('q.zone.here', { city: p.city }) : p.city}</b>{apart(p) && <small>{apart(p)}</small>}</div>
            <Drum>{say(p.zone, at, { hour: 'numeric', minute: '2-digit' })}</Drum><span className="zone-day">{say(p.zone, at, { weekday: 'short', day: 'numeric', month: 'short' })}</span>
            {p.id !== mine.id && <button type="button" className="btn-ghost btn-sm zone-off" aria-label={t('q.zone.remove', { city: p.city })} onClick={() => change(list.filter((x) => x.id !== p.id))}><IconX size={15} stroke={2.4} /></button>}
          </div>); })}
      </div>
      <Select label={t('q.zone.add')} value="" onChange={(id) => { const p = placeOf(id); if (p && !shown.some((x) => x.id === p.id)) change([...list, p]); }}><option value="">{t('q.zone.add')}</option>{places().map((p) => <option key={p.id} value={p.id}>{`${p.city}${p.also ? ` · ${p.also}` : ''}`}</option>)}</Select>
      {good && <div className="notice" role="status">{t(good.key, { times: good.spans.map(([a, z]) => `${hour(day + a * 60_000)} – ${hour(day + z * 60_000)}`).join(', '), city: by.city })}</div>}
    </div>
  );
};
