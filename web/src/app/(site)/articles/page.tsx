import { buildBreadcrumbItems } from '@/lib/breadcrumb';
import { fetchPublicI18n } from '@/lib/publicI18nServer';
import { fetchSettings } from '@/lib/settings';
import { applySiteBreadcrumb } from '@/themes/_shared/breadcrumb/withSiteBreadcrumb';
import { loadArticleListContext } from '@/themes/_shared/loaders/articleList';
import { parsePublicListPage } from '@/themes/_shared/loaders/resolveSlug';
import { metadataFromArticleList } from '@/themes/_shared/metadata/publicMetadata';
import {
  metadataForPublicMissing,
  triggerPublicMissingHttpNotFound,
} from '@/themes/_shared/pages/renderPublicNotFoundPage';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import type { Metadata } from 'next';

/** 記事一覧は常に動的レンダリング */
export const dynamic = 'force-dynamic';

/** 記事一覧の searchParams */
type Search = {
  page?: string | string[];
};

/**
 * 記事一覧ページのメタデータ（親 Page 由来。無ければ欠け Metadata）
 *
 * @param searchParams クエリ（page）
 */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Search>;
}): Promise<Metadata> {
  const query = await searchParams;
  const page = parsePublicListPage(query.page);
  const [settings, ctx, publicI18n] = await Promise.all([
    fetchSettings(),
    loadArticleListContext(page),
    fetchPublicI18n(),
  ]);

  if (ctx === null) {
    return metadataForPublicMissing(settings, publicI18n);
  }

  return metadataFromArticleList(ctx, settings, publicI18n, page);
}

/**
 * 公開サイトの記事一覧（親固定ページを解決してテーマ articleList で描画）
 *
 * @param searchParams クエリ（page を Core resolve へ転送）
 */
export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const query = await searchParams;
  const page = parsePublicListPage(query.page);
  const [settings, ctx] = await Promise.all([
    fetchSettings(),
    loadArticleListContext(page),
  ]);

  if (ctx === null) {
    triggerPublicMissingHttpNotFound();
  }

  const theme = await resolveTheme(settings);
  const Page = theme.pages.articleList;
  const items = buildBreadcrumbItems(settings, [{ label: ctx.title }]);

  return applySiteBreadcrumb(
    <Page {...ctx} />,
    items,
    theme.breadcrumbInLayout,
  );
}
