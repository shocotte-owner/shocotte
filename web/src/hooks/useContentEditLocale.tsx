'use client';

import { useAdminI18n } from '@/hooks/useAdminI18n';
import { apiGet } from '@/lib/browserClient';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

const DEFAULT_PAYLOAD: PublicI18nPayload = {
  locale: 'ja',
  i18nEnabled: false,
  primaryLocale: 'ja',
  fallbackLocale: 'ja',
  availableLocales: [{ code: 'ja', label: '日本語' }],
};

/** 編集言語コンテキスト */
export interface ContentEditLocaleContextValue {
  loading: boolean;
  loadError: string | null;
  i18nEnabled: boolean;
  primaryLocale: string;
  fallbackLocale: string;
  availableLocales: PublicI18nPayload['availableLocales'];
  editLocale: string;
  setEditLocale: (code: string) => void;
  /** 公開多言語 ON かつ locale が 2 件以上のときスイッチャーを出す */
  showSwitcher: boolean;
  reload: () => Promise<void>;
}

const ContentEditLocaleContext =
  createContext<ContentEditLocaleContextValue | null>(null);

/**
 * 記事・固定ページフォーム向けの編集言語状態を提供する
 *
 * Admin locale（管理 UI 表示言語）とは別軸。訪問者向けコンテンツの編集 locale を切り替える
 */
export function ContentEditLocaleProvider({
  children,
  initialPayload,
}: {
  children: React.ReactNode;
  initialPayload?: PublicI18nPayload;
}) {
  const { t } = useAdminI18n();
  const tRef = useRef(t);
  const [payload, setPayload] = useState<PublicI18nPayload>(
    initialPayload ?? DEFAULT_PAYLOAD,
  );
  const [loading, setLoading] = useState(initialPayload === undefined);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [editLocale, setEditLocaleState] = useState(
    initialPayload?.primaryLocale ?? DEFAULT_PAYLOAD.primaryLocale,
  );

  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const load = useCallback(async () => {
    if (initialPayload !== undefined) {
      setPayload(initialPayload);
      setLoading(false);
      setLoadError(null);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const next = await apiGet<PublicI18nPayload>('/public/i18n');
      setPayload(next);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : tRef.current('ui.errors.loadFailed'),
      );
    } finally {
      setLoading(false);
    }
  }, [initialPayload]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    setEditLocaleState(payload.primaryLocale);
  }, [payload.primaryLocale, payload.i18nEnabled]);

  const showSwitcher =
    payload.i18nEnabled && payload.availableLocales.length >= 2;

  const setEditLocale = useCallback(
    (code: string) => {
      if (!payload.availableLocales.some((opt) => opt.code === code)) {
        return;
      }
      setEditLocaleState(code);
    },
    [payload.availableLocales],
  );

  const value = useMemo(
    (): ContentEditLocaleContextValue => ({
      loading,
      loadError,
      i18nEnabled: payload.i18nEnabled,
      primaryLocale: payload.primaryLocale,
      fallbackLocale: payload.fallbackLocale,
      availableLocales: payload.availableLocales,
      editLocale,
      setEditLocale,
      showSwitcher,
      reload: load,
    }),
    [
      loading,
      loadError,
      payload,
      editLocale,
      setEditLocale,
      showSwitcher,
      load,
    ],
  );

  return (
    <ContentEditLocaleContext.Provider value={value}>
      {children}
    </ContentEditLocaleContext.Provider>
  );
}

/** 編集言語コンテキストを読む */
export function useContentEditLocale(): ContentEditLocaleContextValue {
  const ctx = useContext(ContentEditLocaleContext);
  if (ctx === null) {
    throw new Error(
      'useContentEditLocale must be used within ContentEditLocaleProvider',
    );
  }

  return ctx;
}
