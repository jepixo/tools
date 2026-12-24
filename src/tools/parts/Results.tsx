import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useI18n } from '../../i18n';
import { triggerDownload } from '../../utils/format';
import './results.css';

export interface Result { blob: Blob; name: string; info: string; /** The result as a picture the browser can show. */ shown: Blob; old?: boolean }

const Card: React.FC<Result> = ({ blob, name, info, shown, old }) => {
  const { t } = useI18n(), [url, setUrl] = useState('');
  useEffect(() => { const u = URL.createObjectURL(shown); setUrl(u); return () => URL.revokeObjectURL(u); }, [shown]);
  return (
    <button type="button" className={`result${old ? ' is-old' : ''}`} disabled={old} aria-label={t('common.download', { name })} onClick={() => triggerDownload(blob, name)}>
      <span className="result-pic">{url && <img src={url} alt="" />}</span>
      <span className="result-text"><b>{name}</b><small>{info}</small></span><Download size={16} />
    </button>
  );
};

/** What came out, one card for each file, in a strip that keeps its height however many there are. `total` counts those still on their way too. */
export const Results: React.FC<{ items: Result[]; total: number }> = ({ items, total }) => {
  const { t } = useI18n(); if (!total) return null;
  return (
    <section className="results" aria-label={t('img.result')}>
      <h3 className="out-title">{t('img.result')}{total > 1 && ` (${total})`}</h3>
      <div className={total === 1 ? 'is-one' : undefined}>{Array.from({ length: total }, (_, i) => (items[i] ? <Card key={i} {...items[i]} /> : <span key={i} className="result is-old"><span className="result-pic" /></span>))}</div>
    </section>
  );
};
