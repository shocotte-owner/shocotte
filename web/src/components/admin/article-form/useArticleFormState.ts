import { useAdminBasePath } from '@/components/admin/AdminBasePathProvider';
import type { AdminFormMode } from '@/components/admin/AdminEditPreviewToggle';
import { useAdminForm } from '@/hooks/useAdminForm';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import { adminHref } from '@/lib/adminPath';
import { apiGet } from '@/lib/browserClient';
import {
  wireToTaxonomyOption,
  type TaxonomyOption,
  type TaxonomyTermWire,
} from '@/lib/taxonomyTranslatable';
import {
  ARTICLE_TRANSLATABLE_WIRE_KEYS,
  getTranslatableFieldValue,
  setTranslatableFieldValue,
  translatableMapsToWireRecord,
  wireRecordToTranslatableMaps,
} from '@/lib/translatableContent';
import type { TranslatableFieldMaps } from '@/lib/types';
import { useRouter } from 'next/navigation';
import type React from 'react';
import { useEffect, useState } from 'react';
import { isArticleTranslatableFormKey } from './articleFormTranslatable';
import {
  EMPTY_ARTICLE_FORM,
  type ArticleFormInitial,
  type ArticleFormValues,
} from './articleFormTypes';

/**
 * 編集 locale 切替時に translatable 表示列だけ values へ反映する
 */
function applyTranslatableFieldsToValues(
  prev: ArticleFormValues,
  maps: TranslatableFieldMaps,
  editLocale: string,
): ArticleFormValues {
  return {
    ...prev,
    title: getTranslatableFieldValue(maps, 'title', editLocale),
    body: getTranslatableFieldValue(maps, 'body', editLocale),
    excerpt: getTranslatableFieldValue(maps, 'excerpt', editLocale),
    metaTitle: getTranslatableFieldValue(maps, 'metaTitle', editLocale),
    metaDescription: getTranslatableFieldValue(
      maps,
      'metaDescription',
      editLocale,
    ),
  };
}

/** 記事フォームの状態と保存処理 */
export function useArticleFormState(initial?: ArticleFormInitial) {
  const router = useRouter();
  const basePath = useAdminBasePath();
  const { t } = useAdminI18n();
  const {
    loading: localeLoading,
    loadError: localeLoadError,
    editLocale,
    i18nEnabled,
    primaryLocale,
  } = useContentEditLocale();
  const [values, setValues] = useState<ArticleFormValues>(
    initial?.values ?? EMPTY_ARTICLE_FORM,
  );
  const [translatableMaps, setTranslatableMaps] =
    useState<TranslatableFieldMaps>(
      initial?.translatableMaps ??
        wireRecordToTranslatableMaps(
          {},
          ARTICLE_TRANSLATABLE_WIRE_KEYS,
          primaryLocale,
        ),
    );
  const [mode, setMode] = useState<AdminFormMode>('edit');
  const [categories, setCategories] = useState<TaxonomyOption[]>([]);
  const [tags, setTags] = useState<TaxonomyOption[]>([]);
  const { saving, banner, fieldErrors, submit, clearFieldError } =
    useAdminForm<ArticleFormValues>({
      createPath: '/admin/articles',
      successMessage: t('ui.forms.savedArticle'),
      /** 保存成功時に一覧へ遷移 */
      onSuccess: () => router.push(adminHref('/admin/articles', basePath)),
    });

  useEffect(() => {
    apiGet<{ categories: TaxonomyTermWire[]; tags: TaxonomyTermWire[] }>(
      '/admin/taxonomy',
    ).then((data) => {
      setCategories(
        data.categories.map((term) =>
          wireToTaxonomyOption(term, primaryLocale),
        ),
      );
      setTags(
        data.tags.map((term) => wireToTaxonomyOption(term, primaryLocale)),
      );
    });
  }, [primaryLocale]);

  useEffect(() => {
    setValues((prev) =>
      applyTranslatableFieldsToValues(prev, translatableMaps, editLocale),
    );
  }, [editLocale, translatableMaps]);

  /** フォーム値の 1 項目を更新（translatable 列は locale マップも更新） */
  function set<K extends keyof ArticleFormValues>(
    key: K,
    v: ArticleFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: v }));
    if (isArticleTranslatableFormKey(key)) {
      setTranslatableMaps((prev) =>
        setTranslatableFieldValue(prev, key, editLocale, v as string),
      );
    }
    clearFieldError(String(key));
  }

  /** フォーム全体送信で全 locale マップを含む payload を送る */
  async function onSubmit(e: React.SubmitEvent) {
    e.preventDefault();
    const wireTranslatable = translatableMapsToWireRecord(
      translatableMaps,
      ARTICLE_TRANSLATABLE_WIRE_KEYS,
      i18nEnabled,
      primaryLocale,
    );
    const payload = {
      ...values,
      ...wireTranslatable,
      publishedAt: values.publishedAt || null,
    };
    await submit(payload as ArticleFormValues);
  }

  return {
    localeLoading,
    localeLoadError,
    values,
    set,
    translatableMaps,
    mode,
    setMode,
    categories,
    tags,
    saving,
    banner,
    fieldErrors,
    onSubmit,
  };
}
