import { fetchArticle } from '@/lib/articles';
import type { ArticleDetailPageProps } from '../contracts';
import { resolveArticleBackNav } from './articleBackNav';

/**
 * 記事詳細ページ用データ取得（null はルート側で notFound）
 *
 * @param slug      記事 slug
 * @param fromParam 遷移元 from クエリ（任意）
 */
export async function loadArticleDetailContext(
  slug: string,
  fromParam?: string | null,
): Promise<ArticleDetailPageProps | null> {
  const [article, backNav] = await Promise.all([
    fetchArticle(slug),
    resolveArticleBackNav(fromParam),
  ]);
  if (!article) {
    return null;
  }

  return {
    article,
    backHref: backNav.backHref,
    backLabel: backNav.backLabel,
  };
}
