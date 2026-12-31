import type {
  ArticleFormInitial,
  ArticleFormValues,
} from '@/components/admin/article-form/articleFormTypes';
import {
  ARTICLE_TRANSLATABLE_WIRE_KEYS,
  getTranslatableFieldValue,
  wireRecordToTranslatableMaps,
} from '@/lib/translatableContent';
import type { TranslatableWire } from '@/lib/types';

/** 記事編集 API の translatable 列（管理 Wire） */
export interface ArticleApiWire {
  title: TranslatableWire;
  slug: string;
  body: TranslatableWire;
  excerpt: TranslatableWire;
  status: ArticleFormValues['status'];
  visibility: ArticleFormValues['visibility'];
  publishedAt: string | null;
  updatedAt?: string | null;
  categoryIds?: number[];
  tagIds?: number[];
  metaTitle?: TranslatableWire;
  metaDescription?: TranslatableWire;
}

const TRANSLATABLE_FORM_KEYS = [
  'title',
  'body',
  'excerpt',
  'metaTitle',
  'metaDescription',
] as const;

/** 記事フォームの translatable キー */
type TranslatableFormKey = (typeof TRANSLATABLE_FORM_KEYS)[number];

/**
 * translatable フォームキーか
 */
export function isArticleTranslatableFormKey(
  key: keyof ArticleFormValues,
): key is TranslatableFormKey {
  return (TRANSLATABLE_FORM_KEYS as readonly string[]).includes(key);
}

/**
 * API Wire から記事フォーム初期状態を組み立てる
 */
export function articleFormInitialFromApi(
  api: ArticleApiWire,
  options: {
    id?: number;
    publishedAt: string;
    primaryLocale: string;
  },
): ArticleFormInitial {
  const translatableMaps = wireRecordToTranslatableMaps(
    {
      title: api.title,
      body: api.body,
      excerpt: api.excerpt,
      metaTitle: api.metaTitle,
      metaDescription: api.metaDescription,
    },
    ARTICLE_TRANSLATABLE_WIRE_KEYS,
    options.primaryLocale,
  );

  const values: ArticleFormValues = {
    id: options.id,
    title: getTranslatableFieldValue(
      translatableMaps,
      'title',
      options.primaryLocale,
    ),
    slug: api.slug,
    body: getTranslatableFieldValue(
      translatableMaps,
      'body',
      options.primaryLocale,
    ),
    excerpt: getTranslatableFieldValue(
      translatableMaps,
      'excerpt',
      options.primaryLocale,
    ),
    status: api.status,
    visibility: api.visibility,
    publishedAt: options.publishedAt,
    updatedAt: api.updatedAt ?? undefined,
    categoryIds: api.categoryIds ?? [],
    tagIds: api.tagIds ?? [],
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

  return { values, translatableMaps };
}
