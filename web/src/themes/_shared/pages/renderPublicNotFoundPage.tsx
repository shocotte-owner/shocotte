import { PublicSiteNotFoundDefaultBody } from '@/components/site/PublicSiteNotFoundDefaultBody';
import { buildBreadcrumbItems } from '@/lib/breadcrumb';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import type { PublicI18nPayload } from '@/lib/publicI18nTypes';
import {
  loadPublicNotFoundPageWire,
  publicPageDataFromNotFoundPage,
  type PublicNotFoundPageWire,
} from '@/lib/publicNotFoundPage';
import type { SiteSettings } from '@/lib/settings';
import { fetchSettings } from '@/lib/settings';
import { buildPublicMetadata, plainTextFromHtml } from '@/lib/siteMetadata';
import { applySiteBreadcrumb } from '@/themes/_shared/breadcrumb/withSiteBreadcrumb';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactElement } from 'react';

/**
 * 登録済み 404 をテーマ `staticPage` で描画する。未登録は null
 *
 * `(site)/not-found` および in-place 描画用。ルート `not-found` にはテーマを載せない
 */
export async function renderRegisteredPublicNotFoundPage(): Promise<ReactElement | null> {
  const wire = await loadPublicNotFoundPageWire();
  if (wire === null) {
    return null;
  }

  return renderNotFoundStaticPage(wire);
}

/**
 * 公開の欠けコンテンツ本文（`(site)/not-found` が描画する）
 *
 * 登録あり → テーマ `staticPage`。未登録 → 既定文言
 */
export async function renderPublicMissingOrNotFound(): Promise<ReactElement> {
  const rendered = await renderRegisteredPublicNotFoundPage();
  if (rendered !== null) {
    return rendered;
  }

  return <PublicSiteNotFoundDefaultBody />;
}

/**
 * 公開欠け URL を HTTP 404 にする（`(site)/not-found` へ。テーマ layout 維持）
 *
 * ページ本体から呼び、本文を return して 200 にしない
 */
export function triggerPublicMissingHttpNotFound(): never {
  notFound();
}

/**
 * 欠け URL 向け Metadata（登録時は専用 title。未登録は既定 title。索引しない）
 *
 * @param settings   公開 settings
 * @param publicI18n 公開 i18n（任意）
 */
export async function metadataForPublicMissing(
  settings: SiteSettings,
  publicI18n?: PublicI18nPayload,
): Promise<Metadata> {
  const wire = await loadPublicNotFoundPageWire();
  const i18n = publicI18n ?? (await fetchPublicI18n());
  const robots = { index: false, follow: false } as const;

  if (wire === null) {
    const t = createServerPublicTranslate(i18n);
    const metadata = buildPublicMetadata({
      title: t('ui.siteNotFound.title'),
      description: t('ui.siteNotFound.body'),
      siteName: settings.siteName,
      publicI18n: i18n,
    });

    return { ...metadata, robots };
  }

  const description = plainTextFromHtml(wire.body);
  const metadata = buildPublicMetadata({
    title: wire.title,
    description: description !== '' ? description : undefined,
    siteName: settings.siteName,
    publicI18n: i18n,
  });

  return { ...metadata, robots };
}

/**
 * Wire をテーマ staticPage として描画する
 *
 * @param wire 公開 not-found Wire
 */
async function renderNotFoundStaticPage(
  wire: PublicNotFoundPageWire,
): Promise<ReactElement> {
  const settings = await fetchSettings();
  const theme = await resolveTheme(settings);
  const page = publicPageDataFromNotFoundPage(wire);
  const Page = theme.pages.staticPage;
  const items = buildBreadcrumbItems(settings, [{ label: page.title }]);

  return applySiteBreadcrumb(
    <Page page={page} />,
    items,
    theme.breadcrumbInLayout,
  );
}
