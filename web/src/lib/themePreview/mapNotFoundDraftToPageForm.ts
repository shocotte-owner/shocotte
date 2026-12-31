import type { PageFormValues } from '@/components/admin/page-form/pageFormTypes';
import { EMPTY_PAGE_FORM } from '@/components/admin/page-form/pageFormTypes';
import { PUBLIC_NOT_FOUND_PAGE_SLUG } from '@/lib/publicNotFoundPageSlug';

/**
 * 404 設定の編集中 title / body を固定ページプレビュー用のフォーム値へ写す
 *
 * @param title 編集中 locale の見出し
 * @param body  編集中 locale の本文 HTML
 */
export function mapNotFoundDraftToPageForm(
  title: string,
  body: string,
): PageFormValues {
  return {
    ...EMPTY_PAGE_FORM,
    formParts: [],
    title,
    body,
    slug: PUBLIC_NOT_FOUND_PAGE_SLUG,
    pageType: 'normal',
    status: 'published',
    visibility: 'public',
  };
}
