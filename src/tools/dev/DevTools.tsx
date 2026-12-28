import React, { useState } from 'react';
import { copyToClipboard } from '../../utils/format';
import type { ToolContextProps } from '../../types/tool';
import { useI18n } from '../../i18n';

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
