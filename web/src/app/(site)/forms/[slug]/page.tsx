import { buildBreadcrumbItems } from '@/lib/breadcrumb';
import { fetchPublicI18n } from '@/lib/publicI18nServer';
import { isReservedPublicSlug } from '@/lib/publicSlugs';
import { fetchSettings } from '@/lib/settings';
import { applySiteBreadcrumb } from '@/themes/_shared/breadcrumb/withSiteBreadcrumb';
import { loadPublicSlugPageContext } from '@/themes/_shared/loaders/publicSlugPage';
import { metadataFromFormPage } from '@/themes/_shared/metadata/publicMetadata';
import {
  metadataForPublicMissing,
  triggerPublicMissingHttpNotFound,
} from '@/themes/_shared/pages/renderPublicNotFoundPage';
import type { Metadata } from 'next';

/** 公開フォームは動的 */
export const dynamic = 'force-dynamic';

/** フォームページ params */
type Props = {
  params: Promise<{ slug: string }>;
};

/** フォーム canonical URL のメタデータ */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [ctx, settings, publicI18n] = await Promise.all([
    loadPublicSlugPageContext(slug),
    fetchSettings(),
    fetchPublicI18n(),
  ]);

  if (!ctx?.formPage) {
    return metadataForPublicMissing(settings, publicI18n);
  }

  return metadataFromFormPage(ctx.formPage.form, settings, slug, publicI18n);
}

/** 公開フォーム（canonical URL） */
export default async function PublicFormPage({ params }: Props) {
  const { slug } = await params;

  if (isReservedPublicSlug(slug)) {
    triggerPublicMissingHttpNotFound();
  }

  const [ctx, settings] = await Promise.all([
    loadPublicSlugPageContext(slug),
    fetchSettings(),
  ]);

  if (!ctx?.formPage) {
    triggerPublicMissingHttpNotFound();
  }

  const Page = ctx.theme.pages.formPage;
  const items = buildBreadcrumbItems(settings, [
    { label: ctx.formPage.form.title },
  ]);

  return applySiteBreadcrumb(
    <Page {...ctx.formPage} />,
    items,
    ctx.theme.breadcrumbInLayout,
  );
}
