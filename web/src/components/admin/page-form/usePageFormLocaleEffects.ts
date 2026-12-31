import { applyPageTranslatableFieldsToValues } from '@/components/admin/page-form/pageFormHelpers';
import { resolvePageFormPartsForI18n } from '@/components/admin/page-form/pageFormInitial';
import type { PageFormValues } from '@/components/admin/page-form/pageFormTypes';
import type { TranslatableFieldMaps } from '@/lib/types';
import { useEffect } from 'react';
import type { FormPartTranslatableMaps } from './pageFormTranslatable';

/** 編集 locale 変更と i18n ロードに伴うフォーム値の同期 */
export function usePageFormLocaleEffects(options: {
  i18nLoading: boolean;
  t: (key: string) => string;
  isNewPage: boolean;
  editLocale: string;
  translatableMaps: TranslatableFieldMaps;
  formPartMaps: FormPartTranslatableMaps;
  applyMapsToValues: (
    prev: PageFormValues,
    maps: FormPartTranslatableMaps,
  ) => PageFormValues;
  setValues: (updater: (prev: PageFormValues) => PageFormValues) => void;
}) {
  const {
    i18nLoading,
    t,
    isNewPage,
    editLocale,
    translatableMaps,
    formPartMaps,
    applyMapsToValues,
    setValues,
  } = options;

  useEffect(() => {
    if (i18nLoading) {
      return;
    }
    setValues((prev) => {
      const nextParts = resolvePageFormPartsForI18n(
        prev.formParts,
        t,
        isNewPage,
      );
      if (
        nextParts.length === prev.formParts.length &&
        nextParts.every((p, i) => p.label === prev.formParts[i]?.label)
      ) {
        return prev;
      }
      return { ...prev, formParts: nextParts };
    });
  }, [i18nLoading, t, isNewPage, setValues]);

  useEffect(() => {
    setValues((prev) =>
      applyPageTranslatableFieldsToValues(prev, translatableMaps, editLocale),
    );
  }, [editLocale, translatableMaps, setValues]);

  useEffect(() => {
    setValues((prev) => {
      const nextParts = applyMapsToValues(prev, formPartMaps).formParts;
      if (
        nextParts.length === prev.formParts.length &&
        nextParts.every((p, i) => p.label === prev.formParts[i]?.label)
      ) {
        return prev;
      }
      return { ...prev, formParts: nextParts };
    });
  }, [editLocale, formPartMaps, applyMapsToValues, setValues]);
}
