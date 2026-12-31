import type { FormPartTranslatableMaps } from '@/components/admin/form-parts/formPartTranslatable';
import { syncFormPartMapsWithParts } from '@/components/admin/page-form/pageFormTranslatable';
import type { AdminFormPartWire } from '@/lib/types';
import { useEffect } from 'react';

/** 辞書ロード後に新規ページのパーツマップを既定ラベルへ同期 */
export function useFormPartMapI18nSync(options: {
  i18nLoading: boolean;
  hasInitialMaps: boolean;
  liveParts: AdminFormPartWire[];
  primaryLocale: string;
  setFormPartMaps: (
    updater: (prev: FormPartTranslatableMaps) => FormPartTranslatableMaps,
  ) => void;
}): void {
  const {
    i18nLoading,
    hasInitialMaps,
    liveParts,
    primaryLocale,
    setFormPartMaps,
  } = options;

  useEffect(() => {
    if (i18nLoading || hasInitialMaps) {
      return;
    }
    if (
      liveParts.some(
        (part) =>
          typeof part.label === 'string' && part.label.startsWith('ui.'),
      )
    ) {
      return;
    }
    setFormPartMaps((prev) =>
      syncFormPartMapsWithParts(prev, liveParts, primaryLocale),
    );
  }, [i18nLoading, hasInitialMaps, liveParts, primaryLocale, setFormPartMaps]);
}
