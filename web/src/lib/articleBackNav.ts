/**
 * 記事詳細の「一覧へ戻る」— クエリ形と path 検証
 *
 * 一覧／ハブ → 詳細は `?from=` に一覧の相対 URL（path + 任意で page）。
 * 共通契約は listBackNav（KB-025）
 */
import {
  detailHrefWithListBack,
  LIST_BACK_FROM_QUERY,
  listBackPathname,
  normalizeListBackFrom,
} from '@/lib/listBackNav';

/** 親記事一覧 path */
export const ARTICLES_PARENT_PATH = '/articles';

/** 遷移元クエリキー */
export const ARTICLE_BACK_FROM_QUERY = LIST_BACK_FROM_QUERY;

/**
 * from クエリ値を正規化する。不正なら null
 *
 * 単一セグメント path に加え、許可クエリ（page）付きも受理する
 *
 * @param raw searchParams.from
 */
export function normalizeArticleBackFromPath(
  raw: string | null | undefined,
): string | null {
  const normalized = normalizeListBackFrom(raw);
  if (normalized === null) {
    return null;
  }

  const pathname = listBackPathname(normalized);
  if (!/^\/[A-Za-z0-9][A-Za-z0-9_-]*$/.test(pathname)) {
    return null;
  }

  if (pathname === '/shop') {
    return null;
  }

  return normalized;
}

/**
 * path（クエリ無し）から resolve 用 slug を取る（先頭 / を除く）
 *
 * @param pathOrHref 正規化済み path または path?query
 */
export function articleBackPathToSlug(pathOrHref: string): string {
  return listBackPathname(pathOrHref).replace(/^\//, '');
}

/**
 * ハブ／親一覧の path を組み立てる
 *
 * @param listSlug Page slug（親は articles）
 */
export function articleListPathFromSlug(listSlug: string): string {
  return `/${listSlug}`;
}

/**
 * 記事詳細 URL（遷移元 from 付き）
 *
 * @param articleSlug 記事 slug
 * @param listHref    一覧／ハブ path、または page 付き href（例: /articles?page=2）
 */
export function articleDetailHref(
  articleSlug: string,
  listHref: string,
): string {
  const base = `/articles/${encodeURIComponent(articleSlug)}`;

  return detailHrefWithListBack(base, listHref);
}

/** 戻り先の href とラベル */
export type ArticleBackNav = {
  backHref: string;
  backLabel: string;
};
