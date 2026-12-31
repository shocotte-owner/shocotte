import { fetchPublicI18n } from '@/lib/publicI18nServer';
import { fetchSettings } from '@/lib/settings';
import { loadPublicSlugPageContext } from '@/themes/_shared/loaders/publicSlugPage';
import { loadTopPageContext } from '@/themes/_shared/loaders/topPage';
import { metadataFromTopPage } from '@/themes/_shared/metadata/publicMetadata';
import {
  metadataFromPublicSlugContext,
  renderPublicSlugPage,
} from '@/themes/_shared/pages/renderPublicSlugPage';
import { resolveTheme } from '@/themes/_shared/resolveTheme';
import type { Metadata } from 'next';
import { match } from 'ts-pattern';

/** トップページは常に動的レンダリング */
export const dynamic = 'force-dynamic';

/** TOP ページのメタデータ */
export async function generateMetadata(): Promise<Metadata> {
  const [top, settings, publicI18n] = await Promise.all([
    loadTopPageContext(),
    fetchSettings(),
    fetchPublicI18n(),
  ]);

  return match(top.mode)
    .with('page', async () => {
      const slug = top.page?.slug?.trim() ?? '';
      if (slug === '') {
        return metadataFromTopPage(top, settings, publicI18n);
      }

      const ctx = await loadPublicSlugPageContext(slug);
      if (!ctx) {
        return metadataFromTopPage(top, settings, publicI18n);
      }

      return metadataFromPublicSlugContext(ctx, slug, settings, publicI18n);
    })
    .with('sections', async () =>
      metadataFromTopPage(top, settings, publicI18n),
    )
    .exhaustive();
}

/** 公開サイトのトップページ */
export default async function HomePage() {
  const [top, settings] = await Promise.all([
    loadTopPageContext(),
    fetchSettings(),
  ]);

  if (top.mode === 'page') {
    const slug = top.page?.slug?.trim() ?? '';
    if (slug !== '') {
      const ctx = await loadPublicSlugPageContext(slug);
      if (ctx) {
        return renderPublicSlugPage(ctx, settings, { showBreadcrumb: false });
      }
    }
  }

  const theme = await resolveTheme(settings);
  const Page = theme.pages.topPage;

  return <Page {...top} />;
}
