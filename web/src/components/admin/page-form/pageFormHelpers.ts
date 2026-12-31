import { isArticlesParentPage } from '@/lib/articlesListPage';
import {
  getTranslatableFieldValue,
  PAGE_TRANSLATABLE_WIRE_KEYS,
  translatableMapsToWireRecord,
} from '@/lib/translatableContent';
import type { AdminFormPartWire, TranslatableFieldMaps } from '@/lib/types';
import { match } from 'ts-pattern';
import type { PageFormValues } from './pageFormTypes';

/** 非フォーム種別用にフォーム関連フィールドを除去 */
export function stripFormFields(
  values: PageFormValues,
): Omit<
  PageFormValues,
  | 'formParts'
  | 'successMessage'
  | 'formSendConfirmationEmail'
  | 'formConfirmationEmailFieldKey'
  | 'formConfirmationEmailFooter'
> {
  const next = { ...values };
  delete (next as Partial<PageFormValues>).formParts;
  delete (next as Partial<PageFormValues>).successMessage;
  delete (next as Partial<PageFormValues>).formSendConfirmationEmail;
  delete (next as Partial<PageFormValues>).formConfirmationEmailFieldKey;
  delete (next as Partial<PageFormValues>).formConfirmationEmailFooter;
  return next;
}

/** メール入力パーツのみを抽出 */
export function emailPartOptions(
  parts: AdminFormPartWire[],
): AdminFormPartWire[] {
  return parts
    .filter((p) => p.partType === 'input_email')
    .map((part) => ({
      ...part,
      label: typeof part.label === 'string' ? part.label : '',
    }));
}

/**
 * 編集 locale 切替時に translatable 表示列だけ values へ反映する
 */
export function applyPageTranslatableFieldsToValues(
  prev: PageFormValues,
  maps: TranslatableFieldMaps,
  editLocale: string,
): PageFormValues {
  return {
    ...prev,
    title: getTranslatableFieldValue(maps, 'title', editLocale),
    eyebrow: getTranslatableFieldValue(maps, 'eyebrow', editLocale),
    lead: getTranslatableFieldValue(maps, 'lead', editLocale),
    ctaLabel: getTranslatableFieldValue(maps, 'ctaLabel', editLocale),
    body: getTranslatableFieldValue(maps, 'body', editLocale),
    metaTitle: getTranslatableFieldValue(maps, 'metaTitle', editLocale),
    metaDescription: getTranslatableFieldValue(
      maps,
      'metaDescription',
      editLocale,
    ),
    successMessage: getTranslatableFieldValue(
      maps,
      'successMessage',
      editLocale,
    ),
    formConfirmationEmailFooter: getTranslatableFieldValue(
      maps,
      'formConfirmationEmailFooter',
      editLocale,
    ),
  };
}

/** 保存 API 向け payload を組み立てる（フォーム全体送信） */
export function buildPageFormSubmitPayload(options: {
  values: PageFormValues;
  translatableMaps: TranslatableFieldMaps;
  i18nEnabled: boolean;
  primaryLocale: string;
  formParts: AdminFormPartWire[];
}): PageFormValues {
  const publishedAt = options.values.publishedAt || null;
  const wireTranslatable = translatableMapsToWireRecord(
    options.translatableMaps,
    PAGE_TRANSLATABLE_WIRE_KEYS,
    options.i18nEnabled,
    options.primaryLocale,
  );
  const base: PageFormValues = {
    ...options.values,
    ...wireTranslatable,
    heroMediaPath: '',
  };

  return match(options.values.pageType)
    .with('form', () => ({
      ...base,
      formParts: options.formParts,
      publishedAt,
      filterCategoryId: null,
      filterTagId: null,
    }))
    .with('articles', () => {
      const parent = isArticlesParentPage(base);
      return {
        ...stripFormFields(base),
        publishedAt,
        filterCategoryId: parent ? null : base.filterCategoryId,
        filterTagId: parent ? null : base.filterTagId,
        articlesPerPage: base.articlesPerPage,
      };
    })
    .with('normal', () => ({
      ...stripFormFields(base),
      publishedAt,
      filterCategoryId: null,
      filterTagId: null,
    }))
    .exhaustive() as PageFormValues;
}
