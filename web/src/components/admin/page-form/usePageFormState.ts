import { useAdminBasePath } from '@/components/admin/AdminBasePathProvider';
import type { AdminFormMode } from '@/components/admin/AdminEditPreviewToggle';
import { useAdminForm } from '@/hooks/useAdminForm';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import { adminHref } from '@/lib/adminPath';
import {
  PAGE_TRANSLATABLE_WIRE_KEYS,
  wireRecordToTranslatableMaps,
} from '@/lib/translatableContent';
import { useRouter } from 'next/navigation';
import type React from 'react';
import { useState } from 'react';
import { createPageFormHandlers } from './createPageFormHandlers';
import { initialPageFormValues } from './pageFormInitial';
import { submitPageForm } from './pageFormSubmit';
import type { PageFormInitial, PageFormValues } from './pageFormTypes';
import { usePageFormLocaleEffects } from './usePageFormLocaleEffects';
import { usePageFormPartMaps } from './usePageFormPartMaps';
import { usePageFormTaxonomy } from './usePageFormTaxonomy';

/** 固定ページフォームの状態と保存処理 */
export function usePageFormState(initial?: PageFormInitial) {
  const router = useRouter();
  const basePath = useAdminBasePath();
  const { t, loading: i18nLoading } = useAdminI18n();
  const {
    loading: localeLoading,
    loadError: localeLoadError,
    editLocale,
    i18nEnabled,
    primaryLocale,
  } = useContentEditLocale();
  const [values, setValues] = useState<PageFormValues>(() =>
    initialPageFormValues(initial, t),
  );
  const [translatableMaps, setTranslatableMaps] = useState(
    initial?.translatableMaps ??
      wireRecordToTranslatableMaps(
        {},
        PAGE_TRANSLATABLE_WIRE_KEYS,
        primaryLocale,
      ),
  );
  const { categories, tags } = usePageFormTaxonomy(
    values.pageType,
    primaryLocale,
  );
  const [mode, setMode] = useState<AdminFormMode>('edit');
  const { saving, banner, fieldErrors, submit, clearFieldError } =
    useAdminForm<PageFormValues>({
      createPath: '/admin/pages',
      successMessage: t('ui.forms.savedPage'),
      /** 保存成功時に一覧へ遷移 */
      onSuccess: () => router.push(adminHref('/admin/pages', basePath)),
    });

  const partMaps = usePageFormPartMaps({
    initialMaps: initial?.formPartMaps,
    seedParts: initial?.values?.formParts ?? values.formParts,
    liveParts: values.formParts,
    i18nLoading,
    editLocale,
    primaryLocale,
    clearFieldError,
  });

  usePageFormLocaleEffects({
    i18nLoading,
    t,
    isNewPage: !initial?.values?.id,
    editLocale,
    translatableMaps,
    formPartMaps: partMaps.formPartMaps,
    applyMapsToValues: partMaps.applyMapsToValues,
    setValues,
  });

  const handlers = createPageFormHandlers({
    editLocale,
    values,
    setValues,
    setTranslatableMaps,
    clearFieldError,
    partMaps,
  });

  /** フォーム全体送信で全 locale マップを含む payload を送る */
  async function onSubmit(e: React.SubmitEvent) {
    await submitPageForm(e, {
      values,
      translatableMaps,
      formPartMaps: partMaps.formPartMaps,
      i18nEnabled,
      primaryLocale,
      t,
      submit,
    });
  }

  return {
    localeLoading,
    localeLoadError,
    values,
    set: handlers.set,
    translatableMaps,
    formPartMaps: partMaps.formPartMaps,
    handleFormPartMapsChange: handlers.handleFormPartMapsChange,
    handleFormPartsChange: handlers.handleFormPartsChange,
    handleFormPartChange: handlers.handleFormPartChange,
    categories,
    tags,
    mode,
    setMode,
    saving,
    banner,
    fieldErrors,
    clearFieldError,
    onSubmit,
  };
}
