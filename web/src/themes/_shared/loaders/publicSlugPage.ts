import { fetchSettings } from '@/lib/settings';
import { match } from 'ts-pattern';
import type {
  ArticlesHubProps,
  FormPageProps,
  StaticPageProps,
} from '../contracts';
import { resolveTheme } from '../resolveTheme';
import { resolvePublicSlug } from './resolveSlug';

/** slug ページ描画用コンテキスト */
export interface PublicSlugPageContext {
  theme: Awaited<ReturnType<typeof resolveTheme>>;
  kind: 'page' | 'articles_hub' | 'form';
  canonicalPath?: string;
  staticPage?: StaticPageProps;
  articlesHub?: ArticlesHubProps;
  formPage?: FormPageProps;
}

/**
 * 公開 slug ページ用データ取得
 *
 * @param slug URL slug
 * @param page articles_hub の一覧ページ番号（任意）
 */
export async function loadPublicSlugPageContext(
  slug: string,
  page?: number,
): Promise<PublicSlugPageContext | null> {
  const resolved = await resolvePublicSlug(slug, { page });
  if (!resolved) {
    return null;
  }

  const settings = await fetchSettings();
  const theme = await resolveTheme(settings);

  return match(resolved)
    .with({ kind: 'page' }, (r) => ({
      theme,
      kind: 'page' as const,
      staticPage: { page: r.data },
    }))
    .with({ kind: 'articles_hub' }, (r) => ({
      theme,
      kind: 'articles_hub' as const,
      articlesHub: {
        title: r.data.title,
        slug: r.data.slug,
        eyebrow: r.data.eyebrow,
        introHtml: r.data.introHtml,
        metaTitle: r.data.metaTitle,
        metaDescription: r.data.metaDescription,
        articles: r.data.articles,
      },
    }))
    .with({ kind: 'form' }, (r) => ({
      theme,
      kind: 'form' as const,
      canonicalPath: r.canonicalPath,
      formPage: { form: r.data },
    }))
    .exhaustive();
}
