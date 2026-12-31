import { ARTICLES_PARENT_PATH } from '@/lib/articleBackNav';
import { publicHref } from '@/lib/publicHref';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import type { ArticleSummary, Paginated } from '@/lib/types';
import type { HomePageProps } from '@/themes/_shared/contracts';
import { TopSectionBlocks } from '@/themes/_shared/TopSectionBlocks';
import Link from 'next/link';
import type { ReactElement } from 'react';
import {
  JournalArticleList,
  JournalFeaturedArticle,
} from '../components/ArticleList';
import { JournalPageIntro } from '../components/PageIntro';
import { journalPageStackClass } from '../shell';

/**
 * TOP の記事（先頭を表紙、残りを索引）
 *
 * @param articles 公開記事ページ
 * @param i18n 公開 i18n
 */
async function JournalTopArticles(
  articles: Paginated<ArticleSummary>,
  i18n: Awaited<ReturnType<typeof fetchPublicI18n>>,
): Promise<ReactElement> {
  const t = createServerPublicTranslate(i18n);
  const [featured, ...rest] = articles.data;
  const listLocale = {
    locale: i18n.locale,
    fallbackLocale: i18n.fallbackLocale,
    primaryLocale: i18n.primaryLocale,
    hrefLocale: i18n,
    listPath: ARTICLES_PARENT_PATH,
  };

  return (
    <section className='space-y-8'>
      {featured ? (
        <JournalFeaturedArticle article={featured} {...listLocale} />
      ) : null}
      {rest.length > 0 ? (
        <JournalArticleList articles={rest} {...listLocale} />
      ) : null}
      {articles.data.length > 0 ? (
        <p className='border-t border-border pt-8 text-center'>
          <Link
            href={publicHref('/articles', i18n)}
            className='text-sm text-muted transition-colors hover:text-accent'
          >
            {t('ui.articles.viewAllShort')}
          </Link>
        </p>
      ) : null}
    </section>
  );
}

/** journal テーマ固有のトップページ（エディトリアル） */
export async function JournalHomePage({
  settings,
  articles,
  sections,
}: HomePageProps) {
  const i18n = await fetchPublicI18n();

  if (sections !== undefined) {
    return (
      <div className={journalPageStackClass}>
        <TopSectionBlocks
          sections={sections}
          renderArticles={(page) => JournalTopArticles(page, i18n)}
        />
      </div>
    );
  }

  const t = createServerPublicTranslate(i18n);

  return (
    <div className={journalPageStackClass}>
      <JournalPageIntro
        title={settings.siteName ?? t('ui.product.defaultSiteName')}
        description={settings.siteDescription ?? undefined}
      />
      {await JournalTopArticles(articles, i18n)}
    </div>
  );
}
