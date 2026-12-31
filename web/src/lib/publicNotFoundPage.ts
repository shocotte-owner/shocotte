import { coreFetchOrNull } from '@/lib/api';
import { PUBLIC_NOT_FOUND_PAGE_SLUG } from '@/lib/publicNotFoundPageSlug';
import type { PublicPageData } from '@/lib/types';

export {
  PUBLIC_MISSING_PATH_RESOLVE_SLUG,
  PUBLIC_NOT_FOUND_PAGE_SLUG,
} from '@/lib/publicNotFoundPageSlug';

/** 公開 `GET /api/public/not-found-page` の Wire（登録時） */
export type PublicNotFoundPageWire = {
  title: string;
  body: string | null;
};

/**
 * 登録済み 404 専用ページを取得する。未登録は null
 */
export async function loadPublicNotFoundPageWire(): Promise<PublicNotFoundPageWire | null> {
  return coreFetchOrNull<PublicNotFoundPageWire>('/public/not-found-page');
}

/**
 * 公開 not-found Wire をテーマ `staticPage` 用の `PublicPageData` に埋める
 *
 * @param wire 公開 API の title / body
 */
export function publicPageDataFromNotFoundPage(
  wire: PublicNotFoundPageWire,
): PublicPageData {
  return {
    title: wire.title,
    slug: PUBLIC_NOT_FOUND_PAGE_SLUG,
    body: wire.body,
    eyebrow: null,
    lead: null,
    heroMediaUrl: null,
    ctaLabel: null,
    ctaHref: null,
    visibility: 'public',
    publishedAt: null,
    metaTitle: null,
    metaDescription: null,
  };
}
