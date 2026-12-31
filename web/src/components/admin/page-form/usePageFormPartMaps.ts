import { applyPageFormPartRowChange } from '@/components/admin/page-form/pageFormPartMapChange';
import {
  applyFormPartMapsToParts,
  syncFormPartMapsWithParts,
  type FormPartTranslatableMaps,
} from '@/components/admin/page-form/pageFormTranslatable';
import type { PageFormValues } from '@/components/admin/page-form/pageFormTypes';
import { useFormPartMapI18nSync } from '@/components/admin/page-form/useFormPartMapI18nSync';
import type { AdminFormPartWire } from '@/lib/types';
import { useState } from 'react';

/** フォームパーツ translatable マップと行更新ハンドラ */
export function usePageFormPartMaps(options: {
  initialMaps?: FormPartTranslatableMaps;
  seedParts: AdminFormPartWire[];
  liveParts: AdminFormPartWire[];
  i18nLoading: boolean;
  editLocale: string;
  primaryLocale: string;
  clearFieldError: (key: string) => void;
}) {
  const [formPartMaps, setFormPartMaps] = useState<FormPartTranslatableMaps>(
    () => {
      if (options.initialMaps) {
        return options.initialMaps;
      }
      const hasUnresolvedLabels = options.seedParts.some(
        (part) =>
          typeof part.label === 'string' && part.label.startsWith('ui.'),
      );
      if (hasUnresolvedLabels) {
        return {};
      }
      return syncFormPartMapsWithParts(
        {},
        options.seedParts,
        options.primaryLocale,
      );
    },
  );

  useFormPartMapI18nSync({
    i18nLoading: options.i18nLoading,
    hasInitialMaps: options.initialMaps !== undefined,
    liveParts: options.liveParts,
    primaryLocale: options.primaryLocale,
    setFormPartMaps,
  });

  /** フォームパーツ translatable マップを更新し表示列へ反映する */
  function applyMapsToValues(
    prev: PageFormValues,
    maps: FormPartTranslatableMaps,
  ): PageFormValues {
    return {
      ...prev,
      formParts: applyFormPartMapsToParts(
        prev.formParts,
        maps,
        options.editLocale,
      ),
    };
  }

  /** ドロワー編集後の translatable マップ更新 */
  function handleFormPartMapsChange(maps: FormPartTranslatableMaps) {
    setFormPartMaps(maps);
    options.clearFieldError('formParts');
  }

  /** パーツ一覧変更（追加・削除・並び替え） */
  function handleFormPartsChange(
    parts: AdminFormPartWire[],
    setValues: (updater: (prev: PageFormValues) => PageFormValues) => void,
  ) {
    setValues((prev) => ({ ...prev, formParts: parts }));
    setFormPartMaps((prev) =>
      syncFormPartMapsWithParts(prev, parts, options.primaryLocale),
    );
    options.clearFieldError('formParts');
  }

  /** パーツ 1 行の項目更新 */
  function handleFormPartChange(
    index: number,
    part: AdminFormPartWire,
    values: PageFormValues,
    setValues: (updater: (prev: PageFormValues) => PageFormValues) => void,
  ) {
    applyPageFormPartRowChange({
      index,
      part,
      values,
      formPartMaps,
      editLocale: options.editLocale,
      setFormPartMaps,
      setValues,
      applyMapsToValues,
      clearFieldError: options.clearFieldError,
      onPartsListChange: handleFormPartsChange,
    });
  }

  return {
    formPartMaps,
    setFormPartMaps,
    applyMapsToValues,
    handleFormPartMapsChange,
    handleFormPartsChange,
    handleFormPartChange,
  };
}
