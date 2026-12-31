import { ARTICLE_BACK_FROM_QUERY } from '@/lib/articleBackNav';
import { buildBreadcrumbItems } from '@/lib/breadcrumb';
import { fetchPublicI18n } from '@/lib/publicI18nServer';
import { fetchSettings } from '@/lib/settings';
import { applySiteBreadcrumb } from '@/themes/_shared/breadcrumb/withSiteBreadcrumb';
import { loadArticleDetailContext } from '@/themes/_shared/loaders/articleDetail';
import { metadataFromArticle } from '@/themes/_shared/metadata/publicMetadata';
import {
  metadataForPublicMissing,
  triggerPublicMissingHttpNotFound,
} from '@/themes/_shared/pages/renderPublicNotFoundPage';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import type { Metadata } from 'next';

/** 記事詳細は常に動的レンダリング */
export const dynamic = 'force-dynamic';

/** 記事詳細 params */
type Params = { slug: string };

/** 記事詳細 searchParams */
type Search = { from?: string };

/** 記事詳細のメタデータ */
export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Search>;
}): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const [ctx, settings, publicI18n] = await Promise.all([
    loadArticleDetailContext(slug, query[ARTICLE_BACK_FROM_QUERY]),
    fetchSettings(),
    fetchPublicI18n(),
  ]);

  if (!ctx) {
    return metadataForPublicMissing(settings, publicI18n);
  }

  return metadataFromArticle(ctx.article, settings, publicI18n);
}

/** 公開サイトの記事詳細 */
export default async function ArticleDetailPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<Search>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const [ctx, settings] = await Promise.all([
    loadArticleDetailContext(slug, query[ARTICLE_BACK_FROM_QUERY]),
    fetchSettings(),
  ]);

  if (!ctx) {
    triggerPublicMissingHttpNotFound();
  }

  const theme = await resolveTheme(settings);
  const Page = theme.pages.articleDetail;
  const items = buildBreadcrumbItems(settings, [
    { label: ctx.backLabel, href: ctx.backHref },
    { label: ctx.article.title },
  ]);

  return applySiteBreadcrumb(
    <Page {...ctx} />,
    items,
    theme.breadcrumbInLayout,
  );
}
