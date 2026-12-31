/**
 * 記事詳細の戻り先を公開 resolve で解決する
 */
import {
  type ArticleBackNav,
  ARTICLES_PARENT_PATH,
  articleBackPathToSlug,
  normalizeArticleBackFromPath,
} from '@/lib/articleBackNav';
import { publicHref } from '@/lib/publicHref';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { resolvePublicSlug } from './resolveSlug';

/**
 * 親 /articles の CMS title（無ければ製品文言）
 */
async function resolveArticlesParentBackNav(): Promise<ArticleBackNav> {
  const resolved = await resolvePublicSlug('articles');
  if (resolved !== null && resolved.kind === 'articles_hub') {
    return {
      backHref: ARTICLES_PARENT_PATH,
      backLabel: resolved.data.title,
    };
  }

  const t = createServerPublicTranslate(await fetchPublicI18n());

  return {
    backHref: ARTICLES_PARENT_PATH,
    backLabel: t('ui.articles.listTitle'),
  };
}

/**
 * from クエリ（または無し）から戻り先を解決する
 *
 * 遷移元が articles_hub ならその href（page 含む）＋CMS title。それ以外・不正は親一覧へ
 *
 * @param fromParam searchParams.from
 */
export async function resolveArticleBackNav(
  fromParam: string | null | undefined,
): Promise<ArticleBackNav> {
  const fromHref = normalizeArticleBackFromPath(fromParam);
  const nav =
    fromHref === null
      ? await resolveArticlesParentBackNav()
      : await resolveHubOrParentBackNav(fromHref);

  const publicI18n = await fetchPublicI18n();

  return {
    ...nav,
    backHref: publicHref(nav.backHref, publicI18n),
  };
}

/**
 * from href がハブならその戻り先。それ以外は親一覧
 *
 * @param fromHref 正規化済み from（path または path?page=）
 */
async function resolveHubOrParentBackNav(
  fromHref: string,
): Promise<ArticleBackNav> {
  const slug = articleBackPathToSlug(fromHref);
  const resolved = await resolvePublicSlug(slug);
  if (resolved !== null && resolved.kind === 'articles_hub') {
    return {
      backHref: fromHref,
      backLabel: resolved.data.title,
    };
  }

  return resolveArticlesParentBackNav();
}
