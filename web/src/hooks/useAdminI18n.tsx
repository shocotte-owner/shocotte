'use client';

import {
  adminI18nUserMemoKey,
  formatAdminDate,
  formatAdminDateTime,
  interpolateTranslation,
  type AdminTranslateFn,
} from '@/lib/adminI18nHelpers';
import { apiGet, apiMutate } from '@/lib/browserClient';
import type { AuthUser } from '@/lib/types';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

/** 利用可能な管理 locale */
export interface AdminLocaleOption {
  code: string;
  label: string;
}

/** GET /api/admin/i18n の listPerPage */
export interface AdminListPerPageConfig {
  allowed: number[];
  default: number;
}

/** GET /api/admin/i18n の応答 */
export interface AdminI18nPayload {
  locale: string;
  appLocale: string;
  appTimezone: string;
  availableLocales: AdminLocaleOption[];
  listPerPage?: AdminListPerPageConfig;
  translations: Record<string, unknown>;
}

/** 管理 UI i18n コンテキスト */
interface AdminI18nContextValue {
  locale: string;
  appLocale: string;
  appTimezone: string;
  availableLocales: AdminLocaleOption[];
  listPerPageAllowed: number[];
  listPerPageDefault: number;
  listPerPageReady: boolean;
  translations: Record<string, unknown>;
  loading: boolean;
  setLocale: (code: string) => Promise<void>;
  /** モジュール有効化後など、辞書だけ取り直す（画面全体の loading は立てない） */
  reloadTranslations: () => Promise<void>;
  t: AdminTranslateFn;
  formatDateTime: (iso: string) => string;
  formatDate: (iso: string) => string;
}

const AdminI18nContext = createContext<AdminI18nContextValue | null>(null);

/** 辞書から翻訳関数を生成 */
function makeTranslate(
  translations: Record<string, unknown>,
): AdminTranslateFn {
  return (key, params) => translate(translations, key, params);
}

/** APP タイムゾーン＋表示 locale に基づく日時フォーマッタを生成 */
function makeDateFormatters(displayLocale: string, appTimezone: string) {
  /** ISO 日時を管理一覧用に整形 */
  const formatDateTime = (iso: string) =>
    formatAdminDateTime(iso, displayLocale, appTimezone);

  /** ISO 日付を管理一覧用に整形 */
  const formatDate = (iso: string) =>
    formatAdminDate(iso, displayLocale, appTimezone);

  return { formatDateTime, formatDate };
}

/** ネスト key（ui.common.save）で辞書を参照 */
function translate(
  translations: Record<string, unknown>,
  key: string,
  params?: Record<string, string | number>,
): string {
  const parts = key.split('.');
  let cur: unknown = translations;

  for (const part of parts) {
    if (cur === null || typeof cur !== 'object' || !(part in cur)) {
      return key;
    }
    cur = (cur as Record<string, unknown>)[part];
  }

  const resolved = typeof cur === 'string' ? cur : key;

  return interpolateTranslation(resolved, params);
}

const DEFAULT_APP_LOCALE = 'ja';
const DEFAULT_APP_TIMEZONE = 'Asia/Tokyo';

/** UI 表示 locale を解決 */
function resolveUiLocale(
  payload: AdminI18nPayload | null,
  user: AuthUser | null | undefined,
): string {
  if (payload?.locale) {
    return payload.locale;
  }
  if (user?.resolvedAdminLocale) {
    return user.resolvedAdminLocale;
  }

  return DEFAULT_APP_LOCALE;
}

/** GET /api/admin/i18n の listPerPage を解決（未取得時は null） */
function resolveListPerPageConfig(
  payload: AdminI18nPayload | null,
): AdminListPerPageConfig | null {
  const config = payload?.listPerPage;

  if (config === undefined || config.allowed.length === 0) {
    return null;
  }

  return config;
}

/** listPerPage 関連のコンテキスト値 */
function buildListPerPageContext(
  payload: AdminI18nPayload | null,
): Pick<
  AdminI18nContextValue,
  'listPerPageAllowed' | 'listPerPageDefault' | 'listPerPageReady'
> {
  const listPerPage = resolveListPerPageConfig(payload);

  return {
    listPerPageAllowed: listPerPage?.allowed ?? [],
    listPerPageDefault: listPerPage?.default ?? 0,
    listPerPageReady: listPerPage !== null,
  };
}

/** payload とユーザー情報からコンテキスト値を組み立て */
function buildAdminI18nContextValue(
  payload: AdminI18nPayload | null,
  user: AuthUser | null | undefined,
  loading: boolean,
  setLocale: (code: string) => Promise<void>,
  reloadTranslations: () => Promise<void>,
): AdminI18nContextValue {
  const translations = payload?.translations ?? {};
  const locale = resolveUiLocale(payload, user);
  const appLocale = payload?.appLocale ?? DEFAULT_APP_LOCALE;
  const appTimezone = payload?.appTimezone ?? DEFAULT_APP_TIMEZONE;
  const { formatDateTime, formatDate } = makeDateFormatters(
    locale,
    appTimezone,
  );

  return {
    locale,
    appLocale,
    appTimezone,
    availableLocales: payload?.availableLocales ?? [],
    ...buildListPerPageContext(payload),
    translations,
    loading,
    setLocale,
    reloadTranslations,
    t: makeTranslate(translations),
    formatDateTime,
    formatDate,
  };
}

/** 管理 UI 辞書を取得・ユーザー locale 切替を提供 */
export function AdminI18nProvider({
  user,
  children,
}: {
  user?: AuthUser | null;
  children: React.ReactNode;
}) {
  const [payload, setPayload] = useState<AdminI18nPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setPayload(await apiGet<AdminI18nPayload>('/admin/i18n'));
    } finally {
      setLoading(false);
    }
  }, []);

  /** モジュール有効化後など、辞書だけ静かに取り直す */
  const reloadTranslations = useCallback(async () => {
    setPayload(await apiGet<AdminI18nPayload>('/admin/i18n'));
  }, []);

  useEffect(() => {
    void load();
  }, [load, user?.resolvedAdminLocale]);

  const setLocale = useCallback(
    async (code: string) => {
      await apiMutate('PUT', '/admin/i18n/locale', { adminLocale: code });
      await load();
    },
    [load],
  );

  const userMemoKey = adminI18nUserMemoKey(user);
  const value = useMemo(
    () =>
      buildAdminI18nContextValue(
        payload,
        user,
        loading,
        setLocale,
        reloadTranslations,
      ),
    [payload, userMemoKey, loading, setLocale, reloadTranslations], // eslint-disable-line react-hooks/exhaustive-deps -- user は id と表示 locale だけで足りる
  );

  return (
    <AdminI18nContext.Provider value={value}>
      {children}
    </AdminI18nContext.Provider>
  );
}

/** 管理 UI 辞書 hook */
export function useAdminI18n(): AdminI18nContextValue {
  const ctx = useContext(AdminI18nContext);
  if (ctx === null) {
    throw new Error('useAdminI18n must be used within AdminI18nProvider');
  }

  return ctx;
}
