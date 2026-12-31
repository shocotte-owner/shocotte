'use server';

import type { ArticleFormValues } from '@/components/admin/article-form/articleFormTypes';
import type { PageFormValues } from '@/components/admin/page-form/pageFormTypes';
import { fetchSession } from '@/lib/auth';
import { putPreviewDraft } from '@/lib/themePreview/draftStore';
import {
  canOpenPageThemePreview,
  canOpenThemePreview,
} from '@/lib/themePreview/guard';
import type { TopPreviewFormValues } from '@/lib/themePreview/mapTopDraftToPreview';

/**
 * 記事テーマプレビュー用の下書きを保存する。権限が無ければ null
 *
 * @param values フォーム値
 * @param categoryLabel 代表カテゴリ名
 * @param tagLabel 代表タグ名
 */
export async function createArticlePreviewDraft(
  values: ArticleFormValues,
  categoryLabel: string,
  tagLabel: string,
): Promise<string | null> {
  const session = await fetchSession();
  if (!canOpenThemePreview(session, 'articles.manage')) {
    return null;
  }

  return putPreviewDraft({ kind: 'article', values, categoryLabel, tagLabel });
}

/**
 * 固定ページテーマプレビュー用の下書きを保存する。権限が無ければ null
 *
 * @param values フォーム値
 */
export async function createPagePreviewDraft(
  values: PageFormValues,
): Promise<string | null> {
  const session = await fetchSession();
  if (!canOpenPageThemePreview(session)) {
    return null;
  }

  return putPreviewDraft({ kind: 'page', values });
}

/**
 * TOP テーマプレビュー用の下書きを保存する。権限が無ければ null
 *
 * @param values フォーム値（未保存ドラフト含む）
 */
export async function createTopPreviewDraft(
  values: TopPreviewFormValues,
): Promise<string | null> {
  const session = await fetchSession();
  if (!canOpenThemePreview(session, 'top.manage')) {
    return null;
  }

  return putPreviewDraft({ kind: 'top', values });
}
