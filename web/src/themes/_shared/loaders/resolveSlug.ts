import { coreFetchOrNull } from '@/lib/api';
import type { ResolvedPublicContentResponse } from '@/lib/types';

/** 公開 resolve に載せる一覧ページ番号（任意） */
export type ResolvePublicSlugOptions = {
  /** Laravel 標準の page（1 以上）。未指定ならクエリを付けない */
  page?: number;
};

/**
 * 公開 resolve API パス（クエリ付き）を組み立てる
 *
 * @param slug    URL slug
 * @param options page など
 */
export function publicResolveApiPath(
  slug: string,
  options: ResolvePublicSlugOptions = {},
): string {
  const base = `/public/resolve/${encodeURIComponent(slug)}`;
  const page = options.page;
  if (page === undefined || !Number.isInteger(page) || page < 1) {
    return base;
  }

  return `${base}?page=${page}`;
}

/**
 * searchParams の page を 1 以上の整数に正規化する。不正・未指定は undefined
 *
 * @param raw Next searchParams の page 値
 */
export function parsePublicListPage(
  raw: string | string[] | undefined,
): number | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === undefined || value === '') {
    return undefined;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 1) {
    return undefined;
  }

  return parsed;
}

/**
 * slug に対応する公開コンテンツを解決
 *
 * @param slug    URL slug
 * @param options 一覧 page など（articles_hub 用）
 */
export async function resolvePublicSlug(
  slug: string,
  options: ResolvePublicSlugOptions = {},
): Promise<ResolvedPublicContentResponse | null> {
  return coreFetchOrNull<ResolvedPublicContentResponse>(
    publicResolveApiPath(slug, options),
  );
}
