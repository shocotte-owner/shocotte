import type { FormPartTranslatableMaps } from '@/components/admin/form-parts/formPartTranslatable';
import { isPageTranslatableFormKey } from '@/components/admin/page-form/pageFormTranslatable';
import { setTranslatableFieldValue } from '@/lib/translatableContent';
import type { AdminFormPartWire, TranslatableFieldMaps } from '@/lib/types';
import type { Dispatch, SetStateAction } from 'react';
import type { PageFormValues } from './pageFormTypes';

/** 固定ページフォームの値・パーツ更新ハンドラ */
export function createPageFormHandlers(options: {
  editLocale: string;
  values: PageFormValues;
  setValues: Dispatch<SetStateAction<PageFormValues>>;
  setTranslatableMaps: Dispatch<SetStateAction<TranslatableFieldMaps>>;
  clearFieldError: (key: string) => void;
  partMaps: {
    handleFormPartMapsChange: (maps: FormPartTranslatableMaps) => void;
    applyMapsToValues: (
      prev: PageFormValues,
      maps: FormPartTranslatableMaps,
    ) => PageFormValues;
    handleFormPartsChange: (
      parts: AdminFormPartWire[],
      setValues: Dispatch<SetStateAction<PageFormValues>>,
    ) => void;
    handleFormPartChange: (
      index: number,
      part: AdminFormPartWire,
      values: PageFormValues,
      setValues: Dispatch<SetStateAction<PageFormValues>>,
    ) => void;
  };
}) {
  /** フォーム値の 1 項目を更新（translatable 列は locale マップも更新） */
  function set<K extends keyof PageFormValues>(key: K, v: PageFormValues[K]) {
    options.setValues((prev) => {
      const next = { ...prev, [key]: v };
      if (key === 'pageType' && v !== 'articles') {
        next.filterCategoryId = null;
        next.filterTagId = null;
      }
      return next;
    });
    if (isPageTranslatableFormKey(key)) {
      options.setTranslatableMaps((prev) =>
        setTranslatableFieldValue(prev, key, options.editLocale, v as string),
      );
    }
    if (key !== 'formParts') {
      options.clearFieldError(String(key));
    }
  }

  /** ドロワー編集後に translatable マップを反映 */
  function handleFormPartMapsChange(maps: FormPartTranslatableMaps) {
    options.partMaps.handleFormPartMapsChange(maps);
    options.setValues((prev) => options.partMaps.applyMapsToValues(prev, maps));
  }

  /** パーツ行の追加・削除・並び替え */
  function handleFormPartsChange(parts: AdminFormPartWire[]) {
    options.partMaps.handleFormPartsChange(parts, options.setValues);
  }

  /** パーツ行の 1 項目更新 */
  function handleFormPartChange(index: number, part: AdminFormPartWire) {
    options.partMaps.handleFormPartChange(
      index,
      part,
      options.values,
      options.setValues,
    );
  }

  return {
    set,
    handleFormPartMapsChange,
    handleFormPartsChange,
    handleFormPartChange,
  };
}
