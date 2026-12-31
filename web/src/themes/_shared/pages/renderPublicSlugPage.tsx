import { buildBreadcrumbItems } from '@/lib/breadcrumb';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import type { SiteSettings } from '@/lib/settings';
import { fetchSettings } from '@/lib/settings';
import { applySiteBreadcrumb } from '@/themes/_shared/breadcrumb/withSiteBreadcrumb';
import type { PublicSlugPageContext } from '@/themes/_shared/loaders/publicSlugPage';
import {
  metadataFromArticlesHub,
  metadataFromFormPage,
  metadataFromStaticPage,
} from '@/themes/_shared/metadata/publicMetadata';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';
import { match, P } from 'ts-pattern';

/**
 * 公開 slug コンテキストから Metadata を組み立てる
 *
 * listPage は記事ハブだけに使う。固定ページとフォームには付けない
 */
export function metadataFromPublicSlugContext(
  ctx: PublicSlugPageContext,
  slug: string,
  settings: Awaited<ReturnType<typeof fetchSettings>>,
  publicI18n?: PublicI18nPayload,
  listPage?: number,
): Metadata {
  return match(ctx)
    .with({ kind: 'page', staticPage: P.not(P.nullish) }, (c) =>
      metadataFromStaticPage(c.staticPage.page, settings, publicI18n),
    )
    .with({ kind: 'articles_hub', articlesHub: P.not(P.nullish) }, (c) =>
      metadataFromArticlesHub(c.articlesHub, settings, publicI18n, listPage),
    )
    .with({ kind: 'form', formPage: P.not(P.nullish) }, (c) =>
      metadataFromFormPage(c.formPage.form, settings, slug, publicI18n),
    )
    .otherwise(() => ({}));
}

/**
 * 公開 slug 向けパンくず（TOP では呼び出し側が省略する）
 *
 * @param ctx      slug 解決結果
 * @param settings 公開 settings
 */
function breadcrumbItemsForPublicSlug(
  ctx: PublicSlugPageContext,
  settings: SiteSettings,
) {
  return match(ctx)
    .with({ kind: 'page', staticPage: P.not(P.nullish) }, (c) =>
      buildBreadcrumbItems(settings, [{ label: c.staticPage.page.title }]),
    )
    .with({ kind: 'articles_hub', articlesHub: P.not(P.nullish) }, (c) =>
      buildBreadcrumbItems(settings, [{ label: c.articlesHub.title }]),
    )
    .with({ kind: 'form', formPage: P.not(P.nullish) }, (c) =>
      buildBreadcrumbItems(settings, [{ label: c.formPage.form.title }]),
    )
    .otherwise(() => null);
}

/**
 * 公開 slug コンテキストをテーマページへ描画する
 *
 * @param ctx              slug 解決結果
 * @param settings         公開 settings
 * @param options
 * @param options.showBreadcrumb TOP 再利用時は false（既定 true）
 */
export function renderPublicSlugPage(
  ctx: PublicSlugPageContext,
  settings: SiteSettings,
  options?: { showBreadcrumb?: boolean },
): ReactElement {
  const showBreadcrumb = options?.showBreadcrumb !== false;
  const items = showBreadcrumb
    ? breadcrumbItemsForPublicSlug(ctx, settings)
    : null;

  const page = match(ctx)
    .with({ kind: 'page', staticPage: P.not(P.nullish) }, (c) => {
      const Page = c.theme.pages.staticPage;
      return <Page {...c.staticPage} />;
    })
    .with({ kind: 'articles_hub', articlesHub: P.not(P.nullish) }, (c) => {
      const Page = c.theme.pages.articlesHub;
      return <Page {...c.articlesHub} />;
    })
    .with({ kind: 'form', formPage: P.not(P.nullish) }, (c) => {
      const Page = c.theme.pages.formPage;
      return <Page {...c.formPage} />;
    })
    .otherwise(() => notFound());

  return applySiteBreadcrumb(page, items, ctx.theme.breadcrumbInLayout);
}
