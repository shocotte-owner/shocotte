import type { TranslatableFieldMaps } from '@/lib/types';

/** 記事フォームの初期状態（表示文字列 + locale マップ） */
export interface ArticleFormInitial {
  values: ArticleFormValues;
  translatableMaps: TranslatableFieldMaps;
}

/** 記事フォームの値 */
export interface ArticleFormValues {
  id?: number;
  title: string;
  slug: string;
  body: string;
  excerpt: string;
  status: 'draft' | 'published';
  visibility: 'public' | 'member';
  publishedAt: string;
  /** 編集開始時の updatedAt（更新 PUT の楽観ロック） */
  updatedAt?: string;
  categoryIds: number[];
  tagIds: number[];
  metaTitle: string;
  metaDescription: string;
}

/** 記事フォーム値のセッター */
export type ArticleFormSet = <K extends keyof ArticleFormValues>(
  key: K,
  v: ArticleFormValues[K],
) => void;

/** 空の記事フォーム初期値 */
export const EMPTY_ARTICLE_FORM: ArticleFormValues = {
  title: '',
  slug: '',
  body: '',
  excerpt: '',
  status: 'draft',
  visibility: 'public',
  publishedAt: '',
  categoryIds: [],
  tagIds: [],
  metaTitle: '',
  metaDescription: '',
};
