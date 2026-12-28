import React, { useState } from 'react';
import type { ToolContextProps } from '../../types/tool';
import { useI18n, type MessageKey } from '../../i18n';
import { Drum } from '../parts/Drum';
import { Copy } from '../parts/quick';
import { Select } from '../parts/Select';
import { inWords, MONEY, onCheque, readNumber, type Currency } from './words';

/** Every way of saying it at once, each with its own copy button, so there is nothing to set up. */
export const NumberToWordsTool: React.FC<ToolContextProps> = ({ preset }) => {
  const { t } = useI18n(), [typed, setTyped] = useState((preset?.text as string) || '250000.75'), [money, setMoney] = useState<Currency>('INR'), n = readNumber(typed);
  const say = (label: string, text: string) => <div className="stat-card with-copy"><div className="stat-label">{label}</div><Drum style={{ fontSize: 18 }}>{text}</Drum><Copy small text={text} name={label} /></div>;
  return (
    <div className="field" style={{ gap: 12 }}>
      <div className="grid-2">
        <label className="field"><span className="field-label">{t('calc.number')}</span><input className="input" inputMode="decimal" value={typed} onChange={(e) => setTyped(e.target.value)} /></label>
        <label className="field"><span className="field-label">{t('q.money')}</span><Select label={t('q.money')} value={money} onChange={setMoney}>{(Object.keys(MONEY) as Currency[]).map((c) => <option key={c} value={c}>{t(`q.money.${c}` as MessageKey)}</option>)}</Select></label>
      </div>
      {n ? <>{say(t('q.words.cheque'), onCheque(n, money, money === 'INR' ? 'indian' : 'western'))}{say(t('q.words.indian'), inWords(n, 'indian'))}{say(t('q.words.western'), inWords(n, 'western'))}<p className="quick-note">{t('q.words.english')}</p></>
        : typed.trim() && <div className="notice warn" role="alert">{t('q.words.bad')}</div>}
    </div>
  );
};
