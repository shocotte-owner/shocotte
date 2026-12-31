import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { SiteSettings } from '@/lib/settings';
import { buildPublicMetadata, plainTextFromHtml } from '@/lib/siteMetadata';
import type { Article, PublicFormData, PublicPageData } from '@/lib/types';
import type { TopPageProps } from '@/themes/_shared/contracts';
import type { Metadata } from 'next';

/** 公開 SEO タイトル（専用フィールド優先） */
function publicSeoTitle(fallback: string, metaTitle?: string | null): string {
  return metaTitle?.trim() || fallback;
}

/** 公開 SEO 説明（専用フィールド優先） */
function publicSeoDescription(
  fallback: string,
  metaDescription?: string | null,
): string {
  return metaDescription?.trim() || fallback;
}

/**
 * 記事詳細の Metadata
 */
export function metadataFromArticle(
  article: Article,
  settings: SiteSettings,
  publicI18n?: PublicI18nPayload,
): Metadata {
  const description = publicSeoDescription(
    article.excerpt?.trim() || plainTextFromHtml(article.body),
    article.metaDescription,
  );

  return buildPublicMetadata({
    title: publicSeoTitle(article.title, article.metaTitle),
    description,
    siteName: settings.siteName,
    canonical: `/articles/${article.slug}`,
    publicI18n,
  });
}

/**
 * 固定ページの Metadata
 */
export function metadataFromStaticPage(
  page: PublicPageData,
  settings: SiteSettings,
  publicI18n?: PublicI18nPayload,
): Metadata {
  return buildPublicMetadata({
    title: publicSeoTitle(page.title, page.metaTitle),
    description: publicSeoDescription(
      plainTextFromHtml(page.body),
      page.metaDescription,
    ),
    siteName: settings.siteName,
    canonical: `/${page.slug}`,
    publicI18n,
  });
}

/**
 * 記事一覧ハブの Metadata
 *
 * listPage が 2 以上のとき、そのページを canonical にする
 */
export function metadataFromArticlesHub(
  hub: {
    title: string;
    slug: string;
    introHtml: string;
    metaTitle?: string | null;
    metaDescription?: string | null;
  },
  settings: SiteSettings,
  publicI18n?: PublicI18nPayload,
  listPage?: number,
): Metadata {
  return buildPublicMetadata({
    title: publicSeoTitle(hub.title, hub.metaTitle),
    description: publicSeoDescription(
      plainTextFromHtml(hub.introHtml),
      hub.metaDescription,
    ),
    siteName: settings.siteName,
    canonical: `/${hub.slug}`,
    listPage,
    publicI18n,
  });
}

/**
 * フォームページの Metadata
 */
export function metadataFromFormPage(
  form: PublicFormData,
  settings: SiteSettings,
  slug: string,
  publicI18n?: PublicI18nPayload,
): Metadata {
  return buildPublicMetadata({
    title: publicSeoTitle(form.title, form.metaTitle),
    description: publicSeoDescription(
      plainTextFromHtml(form.body),
      form.metaDescription,
    ),
    siteName: settings.siteName,
    canonical: `/forms/${slug}`,
    publicI18n,
  });
}

/**
 * 記事一覧ページ（親 /articles）の Metadata
 *
 * 見出し・説明は親 Page。TOP 専用 top_meta_* は使わない
 * listPage が 2 以上のとき、そのページを canonical にする
 */
export function metadataFromArticleList(
  list: {
    title: string;
    introHtml: string;
    metaTitle?: string | null;
    metaDescription?: string | null;
  },
  settings: SiteSettings,
  publicI18n?: PublicI18nPayload,
  listPage?: number,
): Metadata {
  return buildPublicMetadata({
    title: publicSeoTitle(list.title, list.metaTitle),
    description: publicSeoDescription(
      plainTextFromHtml(list.introHtml),
      list.metaDescription,
    ),
    siteName: settings.siteName,
    canonical: '/articles',
    listPage,
    publicI18n,
  });
}

/**
 * 先頭の空でない文字列
 */
function firstNonEmpty(...values: Array<string | null | undefined>): string {
  return values.find((value) => value?.trim())?.trim() ?? '';
}

/**
 * トップページ専用の検索用タイトルと説明を組み立てる
 * topMetaTitle と topMetaDescription があればそれを使う
 * 説明が空のときはサイト説明、先頭 HTML セクション本文、先頭記事の抜粋の順で補う
 */
function topPageSeoCopy(top: TopPageProps): {
  title: string;
  description: string | undefined;
} {
  const html = top.sections.find((section) => section.type === 'html');
  const fallbackDescription = firstNonEmpty(
    top.siteDescription,
    html ? plainTextFromHtml(html.bodyHtml) : '',
    top.articles?.data[0]?.excerpt,
  );
  const title = publicSeoTitle(top.siteName, top.metaTitle);
  const description = publicSeoDescription(
    fallbackDescription,
    top.metaDescription,
  );

  return {
    title,
    description: description === '' ? undefined : description,
  };
}

/**
 * トップページ（セクション列）の Metadata
 */
export function metadataFromTopPage(
  top: TopPageProps,
  settings: SiteSettings,
  publicI18n?: PublicI18nPayload,
): Metadata {
  const copy = topPageSeoCopy(top);

  return buildPublicMetadata({
    title: copy.title,
    description: copy.description,
    siteName: settings.siteName,
    canonical: '/',
    publicI18n,
  });
}
