import { fetchArticles } from '@/lib/articles';
import type { SiteSettings } from '@/lib/settings';
import { EMPTY_ARTICLE_PAGE } from '@/lib/themePreview/emptyArticlePage';
import type { TopPreviewFormValues } from '@/lib/themePreview/mapTopDraftToPreview';
import {
  mapTopDraftSectionsToPublic,
  topDraftArticlesLimit,
  topDraftNeedsArticles,
} from '@/lib/themePreview/mapTopDraftToPreview';
import type { PageComponent, TopPageProps } from '@/themes/_shared/contracts';
import { loadPublicSlugPageContext } from '@/themes/_shared/loaders/publicSlugPage';
import { renderPublicSlugPage } from '@/themes/_shared/pages/renderPublicSlugPage';
import type { ReactElement, ReactNode } from 'react';

/**
 * プレビュー用の公開記事一覧。失敗時は空
 */
export async function articlesForTopPreview() {
  try {
    return await fetchArticles();
  } catch {
    return EMPTY_ARTICLE_PAGE;
  }
}

/**
 * 固定ページ表示モードで公開 slug と同じ本文を描けるか
 *
 * @param values   TOP 下書き
 * @param settings 公開設定
 */
export async function tryRenderTopPageModePreview(
  values: TopPreviewFormValues,
  settings: SiteSettings,
): Promise<ReactElement | null> {
  if (values.display !== 'page') {
    return null;
  }

  const slug = values.pageSlug.trim();
  if (slug === '') {
    return null;
  }

  const ctx = await loadPublicSlugPageContext(slug);
  if (!ctx) {
    return null;
  }

  return renderPublicSlugPage(ctx, settings, { showBreadcrumb: false });
}

/**
 * セクション列モード（または page 失敗時）の TopPage props
 *
 * @param values   TOP 下書き
 * @param settings 公開設定
 */
export async function buildTopSectionsPreviewProps(
  values: TopPreviewFormValues,
  settings: SiteSettings,
): Promise<TopPageProps> {
  const needsArticles =
    values.display === 'sections' && topDraftNeedsArticles(values.sections);
  const rawArticles = needsArticles
    ? await articlesForTopPreview()
    : EMPTY_ARTICLE_PAGE;
  const limit = topDraftArticlesLimit(values.sections);
  const articles = needsArticles
    ? {
        ...rawArticles,
        data: rawArticles.data.slice(0, limit),
      }
    : EMPTY_ARTICLE_PAGE;

  return {
    mode: values.display === 'page' ? 'page' : 'sections',
    siteName: settings.siteName ?? '',
    siteDescription: settings.siteDescription ?? '',
    metaTitle: values.metaTitle.trim() === '' ? null : values.metaTitle,
    metaDescription:
      values.metaDescription.trim() === '' ? null : values.metaDescription,
    articles: needsArticles ? articles : undefined,
    sections: mapTopDraftSectionsToPublic(values.sections, articles),
  };
}

/**
 * セクション列プレビュー用の TopPage 要素
 *
 * @param values   TOP 下書き
 * @param settings 公開設定
 * @param TopPage  テーマの topPage
 */
export async function renderTopSectionsPreview(
  values: TopPreviewFormValues,
  settings: SiteSettings,
  TopPage: PageComponent<TopPageProps>,
): Promise<ReactNode> {
  const top = await buildTopSectionsPreviewProps(values, settings);

  return <TopPage {...top} />;
}
