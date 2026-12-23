import React, { useState } from 'react';
import { IconCheck, IconWorld } from '@tabler/icons-react';
import { LOCALES, LOCALE_NAMES, useI18n } from '.';
import { ContextMenu } from '../ui';

/** A pill showing the current language, or just a globe where space is tight. */
export const LanguageSwitcher: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const { locale, setLocale, t } = useI18n(); const [at, setAt] = useState<{ x: number; y: number } | null>(null); const label = t('shell.language');
  return (
    <>
      <button type="button" className={compact ? 'ico' : 'chip lang'} aria-haspopup="menu" aria-label={`${label}: ${LOCALE_NAMES[locale]}`} data-tip={label}
        onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt({ x: r.left, y: r.bottom + 6 }); }}><IconWorld size={compact ? 20 : 17} />{!compact && LOCALE_NAMES[locale]}</button>
      {at && <ContextMenu {...at} onClose={() => setAt(null)} entries={LOCALES.map((l) => ({ label: LOCALE_NAMES[l], icon: l === locale ? <IconCheck size={16} /> : undefined, run: () => setLocale(l) }))} />}
    </>
  );
};
