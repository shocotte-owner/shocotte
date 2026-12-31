'use client';

import { resolvePublicBundledTranslations } from '@/lib/publicI18nBundled';
import {
  makePublicTranslate,
  type PublicTranslateFn,
} from '@/lib/publicI18nHelpers';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import { localeSwitchPath } from '@/lib/publicLocalePath';
import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

/** 公開 UI i18n コンテキスト */
interface PublicI18nContextValue {
  locale: string;
  i18nEnabled: boolean;
  primaryLocale: string;
  fallbackLocale: string;
  availableLocales: PublicI18nPayload['availableLocales'];
  translations: Record<string, unknown>;
  t: PublicTranslateFn;
  setLocale: (code: string) => Promise<void>;
}

const PublicI18nContext = createContext<PublicI18nContextValue | null>(null);

/** payload からコンテキスト値を組み立て */
function buildPublicI18nContextValue(
  payload: PublicI18nPayload,
  setLocale: (code: string) => Promise<void>,
): PublicI18nContextValue {
  const translations = resolvePublicBundledTranslations(payload.locale);

  return {
    locale: payload.locale,
    i18nEnabled: payload.i18nEnabled,
    primaryLocale: payload.primaryLocale,
    fallbackLocale: payload.fallbackLocale,
    availableLocales: payload.availableLocales,
    translations,
    t: makePublicTranslate(translations),
    setLocale,
  };
}

/** 公開 UI 辞書を提供する */
export function PublicI18nProvider({
  initial,
  children,
}: {
  initial: PublicI18nPayload;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? '/';
  const [payload, setPayload] = useState<PublicI18nPayload>(initial);

  useEffect(() => {
    setPayload(initial);
  }, [initial]);

  const setLocale = useCallback(
    async (code: string) => {
      if (code === payload.locale) {
        return;
      }

      const allowed = payload.availableLocales.map((item) => item.code);
      if (!allowed.includes(code)) {
        return;
      }

      const search =
        typeof window === 'undefined' ? '' : window.location.search;
      router.push(
        localeSwitchPath({
          pathname,
          search,
          targetLocale: code,
          primaryLocale: payload.primaryLocale,
          availableLocales: allowed,
        }),
      );
    },
    [payload, pathname, router],
  );

  const value = useMemo(
    () => buildPublicI18nContextValue(payload, setLocale),
    [payload, setLocale],
  );

  return (
    <PublicI18nContext.Provider value={value}>
      {children}
    </PublicI18nContext.Provider>
  );
}

/** 公開 UI 辞書 hook */
export function usePublicI18n(): PublicI18nContextValue {
  const ctx = useContext(PublicI18nContext);
  if (ctx === null) {
    throw new Error('usePublicI18n must be used within PublicI18nProvider');
  }

  return ctx;
}
