'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { getDictionary, type Dictionary } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

interface I18nContextValue {
  locale: Locale;
  t: Dictionary;
  dir: 'rtl' | 'ltr';
  isRTL: boolean;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const LOCALE_COOKIE = 'sana_lang';

export function I18nProvider({ initialLocale, children }: { initialLocale: Locale; children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    document.documentElement.lang = next;
    document.documentElement.dir = next === 'ar' ? 'rtl' : 'ltr';
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      t: getDictionary(locale),
      dir: locale === 'ar' ? 'rtl' : 'ltr',
      isRTL: locale === 'ar',
      setLocale,
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}

/** Localized name helpers */
export function branchName(
  branch: { nameAr: string; nameEn: string },
  locale: Locale,
): string {
  return locale === 'ar' ? branch.nameAr : branch.nameEn;
}

export function cityName(city: { cityAr: string; cityEn: string }, locale: Locale): string {
  return locale === 'ar' ? city.cityAr || city.cityEn : city.cityEn || city.cityAr;
}
