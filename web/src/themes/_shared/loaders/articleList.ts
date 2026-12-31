import type { ArticleListPageProps } from '../contracts';
import { resolvePublicSlug } from './resolveSlug';

/**
 * 親の記事一覧（slug=articles）を公開 resolve で取得する
 *
 * 親 Page が無い／非公開のときは null
 *
 * @param page 一覧ページ番号（1 以上。未指定は Core 既定の 1 ページ目）
 */
export async function loadArticleListContext(
  page?: number,
): Promise<ArticleListPageProps | null> {
  const resolved = await resolvePublicSlug('articles', { page });
  if (resolved === null || resolved.kind !== 'articles_hub') {
    return null;
  }

  return {
    title: resolved.data.title,
    slug: resolved.data.slug,
    eyebrow: resolved.data.eyebrow,
    introHtml: resolved.data.introHtml,
    metaTitle: resolved.data.metaTitle,
    metaDescription: resolved.data.metaDescription,
    articles: resolved.data.articles,
  };
}
