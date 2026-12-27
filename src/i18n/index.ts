import { createContext, createElement, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import ui from './locales/en/ui';
import shell from './locales/en/shell';
import studio from './locales/en/studio';
import small from './locales/en/small';
import film from './locales/en/film';
import quick from './locales/en/quick';
import apart from './locales/en/apart';
import { setLive } from './live';

export { LanguageSwitcher } from './LanguageSwitcher';
export { localizeMatcherMessage } from './matcherMessage';

export const LOCALES = ['en', 'hi', 'mr', 'ta', 'de', 'es', 'ml'] as const;
export type Locale = (typeof LOCALES)[number];

export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  hi: 'हिन्दी',
  mr: 'मराठी',
  ta: 'தமிழ்',
  de: 'Deutsch',
  es: 'Español',
  ml: 'മലയാളം',
};

export type Message = string | ({ other: string } & Partial<Record<Intl.LDMLPluralRule, string>>);
const english = { ...ui, ...shell, ...studio, ...small, ...film, ...apart, ...quick };
export type MessageKey = keyof typeof english;
export type Messages = Record<MessageKey, Message>;
/** tool id -> [name, description]. English comes from the registry. */
export type ToolMessages = Record<string, readonly [string, string]>;
export interface LocaleBundle {
  messages: Messages;
  tools: ToolMessages;
}

const loaders: Record<Exclude<Locale, 'en'>, () => Promise<{ default: LocaleBundle }>> = {
  hi: () => import('./locales/hi'),
  mr: () => import('./locales/mr'),
  ta: () => import('./locales/ta'),
  de: () => import('./locales/de'),
  es: () => import('./locales/es'),
  ml: () => import('./locales/ml'),
};

const STORAGE_KEY = 'jpxo_locale';
const isLocale = (v: unknown): v is Locale => (LOCALES as readonly string[]).includes(v as string);

export function detectLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // storage unavailable
  }
  for (const tag of navigator.languages ?? [navigator.language]) {
    const base = tag?.toLowerCase().split('-')[0];
    if (isLocale(base)) return base;
  }
  return 'en';
}

type Vars = Record<string, string | number>;

export interface I18n {
  locale: Locale;
  /** Pass to Intl / toLocaleString. Undefined for English: follow the browser. */
  intlLocale: string | undefined;
  setLocale: (next: Locale) => void;
  /** Plural messages choose their form from `vars.count`. */
  t: (key: MessageKey, vars?: Vars) => string;
  /** Localized tool name / description, falling back to the registry's English. */
  toolName: (tool: { id: string; name: string }) => string;
  toolDescription: (tool: { id: string; description: string }) => string;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [wanted, setWanted] = useState<Locale>(detectLocale);
  const [active, setActive] = useState<{ locale: Locale; bundle: LocaleBundle | null } | null>(
    wanted === 'en' ? { locale: 'en', bundle: null } : null,
  );
  const cache = useRef<Partial<Record<Locale, LocaleBundle>>>({});

  useEffect(() => {
    if (wanted === 'en') {
      setActive({ locale: 'en', bundle: null });
      return;
    }
    let cancelled = false;
    const cached = cache.current[wanted];
    (cached ? Promise.resolve({ default: cached }) : loaders[wanted]())
      .then(({ default: bundle }) => {
        cache.current[wanted] = bundle;
        if (!cancelled) setActive({ locale: wanted, bundle });
      })
      .catch(() => {
        if (!cancelled) setActive({ locale: 'en', bundle: null });
      });
    return () => {
      cancelled = true;
    };
  }, [wanted]);

  useEffect(() => {
    if (active) document.documentElement.lang = active.locale;
  }, [active]);

  const value = useMemo<I18n | null>(() => {
    if (!active) return null;
    const { locale, bundle } = active;
    setLive(bundle && bundle.messages);
    const plural = new Intl.PluralRules(locale);
    return {
      locale,
      // Marathi would default to Devanagari digits, unlike the rest of the UI.
      intlLocale: locale === 'en' ? undefined : locale === 'mr' ? 'mr-u-nu-latn' : locale,
      setLocale: (next) => {
        try {
          localStorage.setItem(STORAGE_KEY, next);
        } catch {
          // storage unavailable
        }
        setWanted(next);
      },
      t: (key, vars) => {
        const msg: Message = bundle?.messages[key] ?? english[key] ?? key;
        const text = typeof msg === 'string' ? msg : (msg[plural.select(Number(vars?.count ?? 0))] ?? msg.other);
        return vars ? text.replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name]) : m)) : text;
      },
      toolName: (tool) => bundle?.tools[tool.id]?.[0] ?? tool.name,
      toolDescription: (tool) => bundle?.tools[tool.id]?.[1] ?? tool.description,
    };
  }, [active]);

  // Render nothing for the moment it takes to load a saved non-English dictionary.
  return value ? createElement(I18nContext.Provider, { value }, children) : null;
}

export function useI18n(): I18n {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
