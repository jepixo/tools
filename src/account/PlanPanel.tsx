import React, { useEffect, useState } from 'react';
import { IconCheck, IconX } from '@tabler/icons-react';
import { ITEMS, STORAGE } from '../../worker/plans';
import { useI18n } from '../i18n';
import { formatBytes } from '../utils/format';
import { useAccount } from './account';
import { CloudError, request } from './cloud';

interface Me { plan: string; paidUntil: number; used: number; room: number }
/** What the address said when PayU sent the payer back: `yes`, `no`, or nothing. */
let came = new URLSearchParams(location.search).get('paid') ?? '';
export const cameFromPaying = () => came;
if (came) history.replaceState(history.state, '', location.pathname + location.hash);

const PHONE = 'jpxo_phone';
const NAME: Record<string, string> = { basic: 'Basic', plus: 'Plus', pro: 'Pro' };

/** Goes to PayU's page, taking along what the server signed. */
async function pay(item: string, phone: string) {
  const { action, fields } = await request<{ action: string; fields: Record<string, string> }>('pay', { method: 'POST', body: JSON.stringify({ item, phone }) });
  const form = Object.assign(document.createElement('form'), { method: 'post', action });
  for (const [name, value] of Object.entries(fields)) form.append(Object.assign(document.createElement('input'), { type: 'hidden', name, value }));
  document.body.append(form); form.submit();
}

interface Payment { txnid: string; item: string; rupees: number; status: string; created: number }

/** The current plan, every plan with what it brings, and what was paid. Prices show signed out too. */
export const PlanPanel: React.FC = () => {
  const { t, locale } = useI18n(), { who } = useAccount();
  const [me, setMe] = useState<Me | null>(), [past, setPast] = useState<Payment[]>([]);
  const [phone, setPhone] = useState(() => { try { return localStorage.getItem(PHONE) ?? ''; } catch { return ''; } }), [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  const [period, setPeriod] = useState<'month' | 'year'>('month');
  const [result] = useState(cameFromPaying);
  useEffect(() => {
    came = ''; if (!who) { setMe(undefined); setPast([]); return; }
    void request<Me>('me').then(setMe).catch((e) => { console.warn(e); setMe(null); });
    void request<Payment[]>('payments').then((l) => setPast(Array.isArray(l) ? l : [])).catch((e) => console.warn(e));
  }, [who?.uid]);
  const active = !!me && me.paidUntil > Date.now();
  const day = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }), nameOf = (item: string) => NAME[ITEMS[item]?.plan] ?? t('shell.plan.pass');
  const buy = async (item: string) => {
    if (!who) { setProblem(t('shell.plan.signin')); return; }
    const number = phone.replace(/[\s-]/g, '');
    if (!/^\+?[0-9]{8,15}$/.test(number)) { setProblem(t('shell.plan.number')); return; }
    setBusy(true); setProblem('');
    try { localStorage.setItem(PHONE, number); } catch { /* storage is blocked */ }
    try { await pay(item, number); }
    catch (e) { const code = e instanceof CloudError ? e.code : ''; setProblem(code === 'payments-off' ? t('shell.plan.off') : code === 'lower' ? t('shell.plan.lower') : t('shell.account.error.network')); setBusy(false); }
  };
  const price = (item: string, key: 'month' | 'year' | 'day' | 'week') => <button type="button" className="plan-buy" disabled={busy} onClick={() => void buy(item)}>{t(`shell.plan.${key}`, { price: ITEMS[item].rupees })}</button>;
  const has = (text: string, not = false) => <li className={not ? 'is-not' : undefined}>{not ? <IconX size={16} stroke={2.6} /> : <IconCheck size={16} stroke={2.6} />}<span>{text}</span></li>;
  const card = (i: number, id: string, title: string, big: string, small: string, list: React.ReactNode, actions?: React.ReactNode) => (
    <article className={`plan-card is-${id}${active && me!.plan === id ? ' is-mine' : ''}`} style={{ '--i': i } as React.CSSProperties}>
      <h3>{title}{active && me!.plan === id && <em>{t('shell.plan.current')}</em>}</h3>
      <p className="plan-price"><b>{big}</b><small>{small}</small></p>
      <ul>{list}</ul>
      {actions && <div className="plan-actions">{actions}</div>}
    </article>
  );
  return (
    <div className="plan">
      {result && <p className={`account-note${result === 'yes' ? ' is-good' : ' is-bad'}`} role="status">{t(result === 'yes' ? 'shell.plan.paid' : 'shell.plan.failed')}</p>}
      {who && me === null && <p className="account-note is-bad" role="alert">{t('shell.account.error.network')}</p>}
      {me && <section className="plan-now">
        <p><b>{active ? t('shell.plan.yours', { plan: nameOf(Object.keys(ITEMS).find((k) => ITEMS[k].plan === me.plan) ?? ''), date: day.format(me.paidUntil) }) : t('shell.plan.none')}</b>{active && <span className="plan-left">{new Intl.RelativeTimeFormat(locale, { numeric: 'always' }).format(Math.max(1, Math.ceil((me.paidUntil - Date.now()) / 864e5)), 'day')}</span>}</p>
        {me.room > 0 && <><div className="plan-bar" aria-hidden><i style={{ width: `${Math.min(100, (me.used / me.room) * 100)}%` }} /></div><p className="account-note">{t('shell.plan.used', { used: formatBytes(me.used), room: formatBytes(me.room) })}</p></>}
      </section>}
      <div className="plan-head">
        <h2>{t('shell.plan.choose')}</h2>
        <div className="plan-period" role="group">{(['month', 'year'] as const).map((k) => <button key={k} type="button" aria-pressed={period === k} onClick={() => setPeriod(k)}>{t(k === 'month' ? 'shell.plan.monthly' : 'shell.plan.yearly')}</button>)}</div>
      </div>
      {active && <p className="account-note">{t('shell.plan.carry')}</p>}
      {who && <input type="tel" inputMode="tel" autoComplete="tel" aria-label={t('shell.plan.phone')} placeholder={t('shell.plan.phone')} value={phone} onChange={(e) => { setPhone(e.target.value); setProblem(''); }} />}
      {problem && <p className="account-note is-bad" role="alert">{problem}</p>}
      <div className="plan-cards">
        {card(0, 'free', t('shell.plan.free'), '₹0', '', <>{has(t('shell.plan.f.tools'))}{has(t('shell.plan.f.local'))}{has(t('shell.plan.f.noStudios'), true)}</>)}
        {Object.keys(STORAGE).map((id, n) => {
          const item = `${id}-${period}`, saving = ITEMS[`${id}-month`].rupees * 12 - ITEMS[`${id}-year`].rupees;
          return <React.Fragment key={id}>{card(n + 1, id, NAME[id], `₹${ITEMS[item].rupees}`, period === 'year' ? t('shell.plan.save', { price: saving }) : '', <>{has(t('shell.plan.f.studios'))}{has(t('shell.plan.f.storage', { gb: STORAGE[id] }))}{has(t('shell.plan.f.sync'))}{has(t('shell.plan.f.tools'))}</>, price(item, period))}</React.Fragment>;
        })}
        {card(4, 'pass', t('shell.plan.pass'), `₹${ITEMS.day.rupees}`, '', <>{has(t('shell.plan.f.studios'))}{has(t('shell.plan.f.tools'))}{has(t('shell.plan.f.noStorage'), true)}</>, <>{price('day', 'day')}{price('week', 'week')}</>)}
      </div>
      {who && <>
        <h2>{t('shell.plan.history')}</h2>
        {!past.length && <p className="account-note">{t('shell.plan.nothing')}</p>}
        {!!past.length && <ul className="plan-past">{past.map((x) => <li key={x.txnid}><span><b>{nameOf(x.item)}</b><small>{day.format(x.created)} · {x.txnid}</small></span><span>₹{x.rupees}<small className={x.status === 'paid' ? 'is-good' : 'is-bad'}>{t(x.status === 'paid' ? 'shell.plan.ok' : 'shell.plan.no')}</small></span></li>)}</ul>}
      </>}
    </div>
  );
};
