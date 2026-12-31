import {
  applyFormPartMapsToParts,
  formPartMapsFromWire,
  formPartsWireFromMaps,
  migrateFormPartMapsFieldKey,
  setFormPartLabelValue,
  setFormPartOptionsValue,
  syncFormPartMapsWithParts,
  type FormPartTranslatableMaps,
} from '@/components/admin/form-parts/formPartTranslatable';
import type {
  PageFormInitial,
  PageFormValues,
} from '@/components/admin/page-form/pageFormTypes';
import { TOP_ARTICLES_LIMIT_DEFAULT } from '@/lib/topArticlesLimit';
import {
  getTranslatableFieldValue,
  PAGE_TRANSLATABLE_WIRE_KEYS,
  wireRecordToTranslatableMaps,
} from '@/lib/translatableContent';
import type { AdminFormPartWire, TranslatableWire } from '@/lib/types';

/** 固定ページ編集 API の translatable 列（管理 Wire） */
export interface PageApiWire {
  title: TranslatableWire;
  slug: string;
  eyebrow?: TranslatableWire;
  lead?: TranslatableWire;
  heroMediaId?: number | null;
  heroMediaPath?: string | null;
  ctaLabel?: TranslatableWire;
  ctaHref?: string | null;
  body: TranslatableWire;
  pageType: PageFormValues['pageType'];
  filterCategoryId?: number | null;
  filterTagId?: number | null;
  articlesPerPage?: number | null;
  status: PageFormValues['status'];
  visibility: PageFormValues['visibility'];
  publishedAt: string | null;
  updatedAt?: string | null;
  formParts?: AdminFormPartWire[];
  successMessage?: TranslatableWire;
  formSendConfirmationEmail?: boolean;
  formConfirmationEmailFieldKey?: string | null;
  formConfirmationEmailFooter?: TranslatableWire;
  metaTitle?: TranslatableWire;
  metaDescription?: TranslatableWire;
}

const TRANSLATABLE_FORM_KEYS = [
  'title',
  'eyebrow',
  'lead',
  'ctaLabel',
  'body',
  'metaTitle',
  'metaDescription',
  'successMessage',
  'formConfirmationEmailFooter',
] as const;

/** 固定ページフォームの translatable キー */
type TranslatableFormKey = (typeof TRANSLATABLE_FORM_KEYS)[number];

/**
 * translatable フォームキーか
 */
export function isPageTranslatableFormKey(
  key: keyof PageFormValues,
): key is TranslatableFormKey {
  return (TRANSLATABLE_FORM_KEYS as readonly string[]).includes(key);
}

/**
 * API Wire から固定ページフォーム初期状態を組み立てる
 */
export function pageFormInitialFromApi(
  api: PageApiWire,
  options: {
    id?: number;
    publishedAt: string;
    primaryLocale: string;
    formParts: AdminFormPartWire[];
  },
): PageFormInitial {
  const translatableMaps = wireRecordToTranslatableMaps(
    {
      title: api.title,
      eyebrow: api.eyebrow,
      lead: api.lead,
      ctaLabel: api.ctaLabel,
      body: api.body,
      metaTitle: api.metaTitle,
      metaDescription: api.metaDescription,
      successMessage: api.successMessage,
      formConfirmationEmailFooter: api.formConfirmationEmailFooter,
    },
    PAGE_TRANSLATABLE_WIRE_KEYS,
    options.primaryLocale,
  );

  const formPartMaps = formPartMapsFromWire(
    options.formParts,
    options.primaryLocale,
  );
  const formParts = applyFormPartMapsToParts(
    options.formParts,
    formPartMaps,
    options.primaryLocale,
  );

  const values: PageFormValues = {
    id: options.id,
    title: getTranslatableFieldValue(
      translatableMaps,
      'title',
      options.primaryLocale,
    ),
    eyebrow: getTranslatableFieldValue(
      translatableMaps,
      'eyebrow',
      options.primaryLocale,
    ),
    lead: getTranslatableFieldValue(
      translatableMaps,
      'lead',
      options.primaryLocale,
    ),
    heroMediaId: api.heroMediaId ?? null,
    heroMediaPath: api.heroMediaPath ?? '',
    ctaLabel: getTranslatableFieldValue(
      translatableMaps,
      'ctaLabel',
      options.primaryLocale,
    ),
    ctaHref: api.ctaHref ?? '',
    slug: api.slug,
    body: getTranslatableFieldValue(
      translatableMaps,
      'body',
      options.primaryLocale,
    ),
    pageType: api.pageType,
    filterCategoryId: api.filterCategoryId ?? null,
    filterTagId: api.filterTagId ?? null,
    articlesPerPage: api.articlesPerPage ?? TOP_ARTICLES_LIMIT_DEFAULT,
    status: api.status,
    visibility: api.visibility,
    publishedAt: options.publishedAt,
    updatedAt: api.updatedAt ?? undefined,
    formParts,
    successMessage: getTranslatableFieldValue(
      translatableMaps,
      'successMessage',
      options.primaryLocale,
    ),
    formSendConfirmationEmail: api.formSendConfirmationEmail ?? true,
    formConfirmationEmailFieldKey: api.formConfirmationEmailFieldKey ?? 'email',
    formConfirmationEmailFooter: getTranslatableFieldValue(
      translatableMaps,
      'formConfirmationEmailFooter',
      options.primaryLocale,
    ),
    metaTitle: getTranslatableFieldValue(
      translatableMaps,
      'metaTitle',
      options.primaryLocale,
    ),
    metaDescription: getTranslatableFieldValue(
      translatableMaps,
      'metaDescription',
      options.primaryLocale,
    ),
  };

  return { values, translatableMaps, formPartMaps };
}

export {
  applyFormPartMapsToParts,
  formPartsWireFromMaps,
  migrateFormPartMapsFieldKey,
  setFormPartLabelValue,
  setFormPartOptionsValue,
  syncFormPartMapsWithParts,
  type FormPartTranslatableMaps,
};
