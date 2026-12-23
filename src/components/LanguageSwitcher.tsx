import React from 'react';
import { Languages } from 'lucide-react';
import { LOCALES, LOCALE_NAMES, useI18n, type Locale } from '../i18n';

export const LanguageSwitcher: React.FC = () => {
  const { locale, setLocale, t } = useI18n();
  return (
    <label className="lang-switch">
      <Languages size={15} aria-hidden="true" />
      <select aria-label={t('lang.label')} value={locale} onChange={(e) => setLocale(e.target.value as Locale)}>
        {LOCALES.map((l) => (
          <option key={l} value={l} lang={l}>
            {LOCALE_NAMES[l]}
          </option>
        ))}
      </select>
    </label>
  );
};
