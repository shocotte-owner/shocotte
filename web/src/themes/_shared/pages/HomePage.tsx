import { articleDetailHref, ARTICLES_PARENT_PATH } from '@/lib/articleBackNav';
import { publicHref } from '@/lib/publicHref';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { ArticleTaxonomyLabels } from '@/themes/_shared/articleTaxonomyLabels';
import { TopSectionBlocks } from '@/themes/_shared/TopSectionBlocks';
import Link from 'next/link';
import type { HomePageProps } from '../contracts';

/** 全テーマ共通のトップページ UI（sections 未指定は旧レイアウト） */
export async function HomePage({
  settings,
  articles,
  sections,
}: HomePageProps) {
  if (sections !== undefined) {
    return <TopSectionBlocks sections={sections} />;
  }

  const publicI18n = await fetchPublicI18n();
  const t = createServerPublicTranslate(publicI18n);

  return (
    <div className='space-y-6'>
      <section>
        <h1 className='text-2xl font-bold'>
          {settings.siteName ?? t('ui.product.defaultSiteName')}
        </h1>
        <p className='text-muted'>{settings.siteDescription ?? ''}</p>
      </section>

      <section className='space-y-3'>
        <h2 className='text-lg font-semibold'>{t('ui.articles.recent')}</h2>
        <ul className='space-y-2'>
          {articles.data.map((a) => (
            <li key={a.id}>
              <ArticleTaxonomyLabels
                categoryLabel={a.categoryLabel}
                tagLabel={a.tagLabel}
              />
              <Link
                href={publicHref(
                  articleDetailHref(a.slug, ARTICLES_PARENT_PATH),
                  publicI18n,
                )}
                className='text-accent hover:underline'
              >
                {a.title}
              </Link>
              {a.excerpt && <p className='text-sm text-muted'>{a.excerpt}</p>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
