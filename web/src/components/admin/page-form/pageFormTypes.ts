import type { FormPartTranslatableMaps } from '@/components/admin/form-parts/formPartTranslatable';
import { TOP_ARTICLES_LIMIT_DEFAULT } from '@/lib/topArticlesLimit';
import type { AdminFormPartWire, TranslatableFieldMaps } from '@/lib/types';

/** 固定ページフォームの初期状態（表示文字列 + locale マップ） */
export interface PageFormInitial {
  values: PageFormValues;
  translatableMaps: TranslatableFieldMaps;
  formPartMaps?: FormPartTranslatableMaps;
}

/** 固定ページフォームの値 */
export interface PageFormValues {
  id?: number;
  title: string;
  eyebrow: string;
  lead: string;
  heroMediaId: number | null;
  heroMediaPath: string;
  ctaLabel: string;
  ctaHref: string;
  slug: string;
  body: string;
  pageType: 'normal' | 'articles' | 'form';
  filterCategoryId: number | null;
  filterTagId: number | null;
  articlesPerPage: number;
  status: 'draft' | 'published';
  visibility: 'public' | 'member';
  publishedAt: string;
  /** 編集開始時の updatedAt（更新 PUT の楽観ロック） */
  updatedAt?: string;
  formParts: AdminFormPartWire[];
  successMessage: string;
  formSendConfirmationEmail: boolean;
  formConfirmationEmailFieldKey: string;
  formConfirmationEmailFooter: string;
  metaTitle: string;
  metaDescription: string;
}

/** フォーム値の 1 項目を更新するセッター */
export type PageFormSet = <K extends keyof PageFormValues>(
  key: K,
  v: PageFormValues[K],
) => void;

/** 空の固定ページフォーム初期値（formParts は i18n 到着後に補正） */
export const EMPTY_PAGE_FORM: Omit<PageFormValues, 'formParts'> = {
  title: '',
  eyebrow: '',
  lead: '',
  heroMediaId: null,
  heroMediaPath: '',
  ctaLabel: '',
  ctaHref: '',
  slug: '',
  body: '',
  pageType: 'normal',
  filterCategoryId: null,
  filterTagId: null,
  articlesPerPage: TOP_ARTICLES_LIMIT_DEFAULT,
  status: 'draft',
  visibility: 'public',
  publishedAt: '',
  successMessage: '',
  formSendConfirmationEmail: true,
  formConfirmationEmailFieldKey: 'email',
  formConfirmationEmailFooter: '',
  metaTitle: '',
  metaDescription: '',
};
