import { normalizeEscapedHtmlSource } from '@/lib/html/sanitize.shared';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import {
  applyPublicListPageToSeo,
  buildPublicSeoAlternates,
  DEFAULT_PUBLIC_I18N_FOR_SEO,
} from '@/lib/publicSeoAlternates';
import type { Metadata } from 'next';

export {
  DEFAULT_SITE_NAV_ITEMS,
  parseNavItems,
  parseNavItemsForEdit,
  serializeNavItems,
  type SiteNavDropdown,
  type SiteNavItem,
  type SiteNavLink,
} from './siteNavItems';

/**
 * canonical / hreflang を Metadata.alternates に載せる
 */
function applyPublicSeoAlternates(
  metadata: Metadata,
  bareCanonical: string,
  publicI18n?: PublicI18nPayload,
  listPage?: number,
): void {
  const i18n = publicI18n ?? DEFAULT_PUBLIC_I18N_FOR_SEO;
  const seo = applyPublicListPageToSeo(
    buildPublicSeoAlternates(bareCanonical, i18n),
    listPage,
  );
  metadata.alternates = seo.languages
    ? { canonical: seo.canonical, languages: seo.languages }
    : { canonical: seo.canonical };
}

/**
 * Next.js Metadata を組み立てる
 */
export function buildPublicMetadata(options: {
  title?: string;
  description?: string;
  siteName?: string | null;
  /** 無印 pathname（query なし） */
  canonical?: string;
  /** 一覧のページ。2 以上のときだけ canonical / hreflang に page を付ける */
  listPage?: number;
  publicI18n?: PublicI18nPayload;
}): Metadata {
  const siteName = options.siteName?.trim() || 'Shocotte';
  const pageTitle = options.title?.trim();
  const title = pageTitle ? `${pageTitle} | ${siteName}` : siteName;
  const description = options.description?.trim();

  const metadata: Metadata = {
    title,
    openGraph: {
      title: pageTitle || siteName,
      type: 'website',
    },
  };

  if (description) {
    metadata.description = description;
    metadata.openGraph = { ...metadata.openGraph, description };
  }

  if (options.canonical) {
    applyPublicSeoAlternates(
      metadata,
      options.canonical,
      options.publicI18n,
      options.listPage,
    );
  }

  return metadata;
}

/**
 * サイトの公開 URL ベース（末尾スラッシュなし）
 */
export function getSiteBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.SHOCOTTE_FRONT_URL ??
    'http://127.0.0.1:3000';

  return raw.replace(/\/$/, '');
}

/**
 * HTML からプレーンテキスト概要を生成（meta description 用）
 */
export function plainTextFromHtml(
  html: string | null | undefined,
  maxLength = 160,
): string {
  if (!html) {
    return '';
  }

  const text = normalizeEscapedHtmlSource(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength - 1)}…`;
}
