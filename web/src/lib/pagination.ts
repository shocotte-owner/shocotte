import type { PaginationLink } from '@/lib/types';

/** ページ送りラベル用の翻訳関数（管理・公開とも同じ形） */
export type PaginationTranslateFn = (
  key: string,
  params?: Record<string, string | number>,
) => string;

/** 公開一覧 path 向けに写したページ送り 1 件 */
export type PublicPaginationLink = {
  href: string | null;
  label: string;
  active: boolean;
};

/**
 * 一覧 API パスにページ番号クエリを付与する
 *
 * @param path ベースパス（既存クエリ可）
 * @param page 1 始まりのページ番号
 * @param pageParam クエリキー（Laravel の pageName に合わせる）
 */
export function withPageQuery(
  path: string,
  page: number,
  pageParam = 'page',
): string {
  const question = path.indexOf('?');
  const pathname = question === -1 ? path : path.slice(0, question);
  const search = question === -1 ? '' : path.slice(question + 1);
  const params = new URLSearchParams(search);

  if (page <= 1) {
    params.delete(pageParam);
  } else {
    params.set(pageParam, String(page));
  }

  const qs = params.toString();

  return qs ? `${pathname}?${qs}` : pathname;
}

/**
 * 一覧 API パスにフィルタクエリとページ番号を付与する
 *
 * @param path ベースパス
 * @param params フィルタ等（空文字・undefined は除外）
 * @param page 1 始まりのページ番号
 * @param pageParam ページクエリキー
 */
export function withListQuery(
  path: string,
  params: Record<string, string | undefined>,
  page = 1,
  pageParam = 'page',
): string {
  const question = path.indexOf('?');
  const pathname = question === -1 ? path : path.slice(0, question);
  const search = question === -1 ? '' : path.slice(question + 1);
  const merged = new URLSearchParams(search);

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') {
      merged.delete(key);
    } else {
      merged.set(key, value);
    }
  }

  const base = (() => {
    const qs = merged.toString();

    return qs ? `${pathname}?${qs}` : pathname;
  })();

  return withPageQuery(base, page, pageParam);
}

/**
 * Laravel ページャ link の label を UI 向けに整形
 *
 * @param label API の label 文字列
 * @param t UI 翻訳関数
 */
export function formatPaginationLabel(
  label: string,
  t: PaginationTranslateFn,
): string {
  const decoded = label
    .replace(/&laquo;/g, '«')
    .replace(/&raquo;/g, '»')
    .trim();

  if (/^(«\s*)?(Previous|前へ)$/i.test(decoded)) {
    return t('ui.pagination.previous');
  }

  if (/^(Next|次へ)(\s*»)?$/i.test(decoded)) {
    return t('ui.pagination.next');
  }

  return decoded;
}

/**
 * ページャ link URL からページ番号を取り出す（サーバ／ブラウザ共通）
 *
 * API 絶対 URL・相対 URL のいずれも可。url が無い・不正な page は null
 *
 * @param url リンク URL
 * @param pageParam クエリキー
 */
export function pageFromPaginationUrl(
  url: string | null,
  pageParam = 'page',
): number | null {
  if (!url) {
    return null;
  }

  try {
    const parsed = new URL(url, 'http://localhost');
    const raw = parsed.searchParams.get(pageParam);

    if (raw === null || raw === '') {
      return 1;
    }

    const page = Number.parseInt(raw, 10);

    return Number.isFinite(page) && page > 0 ? page : null;
  } catch {
    return null;
  }
}

/**
 * Laravel ページャ links を公開一覧 path の href に写す
 *
 * API の url は公開 path ではないため、page だけ取り listPath へ付け替える
 *
 * @param listPath 公開一覧 path（例: /articles）
 * @param links Laravel links
 * @param pageParam クエリキー
 */
export function mapPaginatorLinksToListPath(
  listPath: string,
  links: PaginationLink[],
  pageParam = 'page',
): PublicPaginationLink[] {
  return links.map((link) => {
    const page = pageFromPaginationUrl(link.url, pageParam);

    return {
      href: page === null ? null : withPageQuery(listPath, page, pageParam),
      label: link.label,
      active: link.active,
    };
  });
}
