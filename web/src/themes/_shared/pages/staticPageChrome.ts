import type { PublicPageData } from '@/lib/types';

/** 通常固定の任意飾り（表示用に trim 済み） */
export type StaticPageChrome = {
  eyebrow: string | null;
  lead: string | null;
  heroMediaUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
};

/**
 * 空でない trim 済み文字列、または null
 */
function trimOrNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? '';

  return trimmed === '' ? null : trimmed;
}

/**
 * 公開固定ページの任意飾りを表示用に正規化する
 */
export function staticPageChromeFromPublicPage(
  page: PublicPageData,
): StaticPageChrome {
  return {
    eyebrow: trimOrNull(page.eyebrow),
    lead: trimOrNull(page.lead),
    heroMediaUrl: trimOrNull(page.heroMediaUrl),
    ctaLabel: trimOrNull(page.ctaLabel),
    ctaHref: trimOrNull(page.ctaHref),
  };
}
