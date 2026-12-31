'use client';

import { usePublicI18n } from '@/hooks/usePublicI18n';
import { themeI18nContextFromPublicPayload } from '@/lib/themeI18nContext';
import { importThemeI18n } from '@/lib/themeI18nLoad';
import { resolveThemeStringFromDictionary } from '@/lib/themeI18nResolve';
import type {
  ThemeI18nDictionary,
  ThemeI18nTranslateFn,
} from '@/lib/themeI18nTypes';
import { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * テーマ固有文言 hook（製品 t() と併用。上書きしない）
 *
 * @param slug テーマ識別子
 */
export function useThemeI18n(slug: string): {
  ts: ThemeI18nTranslateFn;
  dictionary: ThemeI18nDictionary | null;
  ready: boolean;
} {
  const publicI18n = usePublicI18n();
  const [dictionary, setDictionary] = useState<ThemeI18nDictionary | null>(
    null,
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setReady(false);

    void importThemeI18n(slug).then((loaded) => {
      if (cancelled) {
        return;
      }

      setDictionary(loaded);
      setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const context = useMemo(
    () =>
      themeI18nContextFromPublicPayload({
        locale: publicI18n.locale,
        fallbackLocale: publicI18n.fallbackLocale,
        i18nEnabled: publicI18n.i18nEnabled,
        primaryLocale: publicI18n.primaryLocale,
        availableLocales: publicI18n.availableLocales,
      }),
    [
      publicI18n.locale,
      publicI18n.fallbackLocale,
      publicI18n.i18nEnabled,
      publicI18n.primaryLocale,
      publicI18n.availableLocales,
    ],
  );

  const ts = useCallback<ThemeI18nTranslateFn>(
    (key) => resolveThemeStringFromDictionary(dictionary, key, context),
    [dictionary, context],
  );

  return { ts, dictionary, ready };
}
