import { fetchPublicI18n } from '@/lib/publicI18nServer';
import { isReservedPublicSlug } from '@/lib/publicSlugs';
import { fetchSettings } from '@/lib/settings';
import { loadPublicSlugPageContext } from '@/themes/_shared/loaders/publicSlugPage';
import { parsePublicListPage } from '@/themes/_shared/loaders/resolveSlug';
import {
  metadataForPublicMissing,
  triggerPublicMissingHttpNotFound,
} from '@/themes/_shared/pages/renderPublicNotFoundPage';
import {
  metadataFromPublicSlugContext,
  renderPublicSlugPage,
} from '@/themes/_shared/pages/renderPublicSlugPage';
import type { Metadata } from 'next';

/** 公開 slug ページは動的 */
export const dynamic = 'force-dynamic';

/** 公開 slug ページ params / searchParams */
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};

/**
 * 動的 slug のメタデータ
 *
 * @param params       slug
 * @param searchParams page（articles_hub）
 */
export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const page = parsePublicListPage(query.page);

  if (isReservedPublicSlug(slug)) {
    const [settings, publicI18n] = await Promise.all([
      fetchSettings(),
      fetchPublicI18n(),
    ]);

    return metadataForPublicMissing(settings, publicI18n);
  }

  const [ctx, settings, publicI18n] = await Promise.all([
    loadPublicSlugPageContext(slug, page),
    fetchSettings(),
    fetchPublicI18n(),
  ]);

  if (!ctx) {
    return metadataForPublicMissing(settings, publicI18n);
  }

  return metadataFromPublicSlugContext(ctx, slug, settings, publicI18n, page);
}

/**
 * 公開 slug ページ（固定ページ / 記事ハブ / フォーム）
 *
 * @param params       slug
 * @param searchParams page（articles_hub を Core へ転送）
 */
export default async function PublicSlugPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = await searchParams;
  const page = parsePublicListPage(query.page);

  if (isReservedPublicSlug(slug)) {
    triggerPublicMissingHttpNotFound();
  }

  const [ctx, settings] = await Promise.all([
    loadPublicSlugPageContext(slug, page),
    fetchSettings(),
  ]);
  if (!ctx) {
    triggerPublicMissingHttpNotFound();
  }

  return renderPublicSlugPage(ctx, settings);
}
