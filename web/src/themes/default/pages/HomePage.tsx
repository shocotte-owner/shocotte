import { articleDetailHref, ARTICLES_PARENT_PATH } from '@/lib/articleBackNav';
import { publicHref } from '@/lib/publicHref';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import type { ArticleSummary, Paginated } from '@/lib/types';
import { ArticleTaxonomyLabels } from '@/themes/_shared/articleTaxonomyLabels';
import type { HomePageProps } from '@/themes/_shared/contracts';
import { HomePage as SharedHomePage } from '@/themes/_shared/pages/HomePage';
import { TopSectionBlocks } from '@/themes/_shared/TopSectionBlocks';
import Link from 'next/link';
import type { ReactElement } from 'react';

/**
 * default TOP の記事一覧（GeneratePress 系の区切りリスト）
 *
 * @param articles 公開記事ページ
 */
async function DefaultTopArticlesList(
  articles: Paginated<ArticleSummary>,
): Promise<ReactElement> {
  const publicI18n = await fetchPublicI18n();
  const t = createServerPublicTranslate(publicI18n);

  return (
    <div>
      <h2 className='default-top-articles-title'>{t('ui.articles.recent')}</h2>
      <ul className='divide-y divide-border'>
        {articles.data.map((article) => (
          <li key={article.id} className='py-3.5 first:pt-0 last:pb-0'>
            <ArticleTaxonomyLabels
              categoryLabel={article.categoryLabel}
              tagLabel={article.tagLabel}
            />
            <Link
              href={publicHref(
                articleDetailHref(article.slug, ARTICLES_PARENT_PATH),
                publicI18n,
              )}
              className='block text-lg font-semibold leading-snug text-foreground no-underline transition-colors hover:text-accent'
            >
              {article.title}
            </Link>
            {article.excerpt ? (
              <p className='mt-1.5 text-[0.9375rem] leading-relaxed text-muted'>
                {article.excerpt}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** default テーマのトップページ */
export async function DefaultHomePage(
  props: HomePageProps,
): Promise<ReactElement> {
  if (props.sections !== undefined) {
    return (
      <TopSectionBlocks
        sections={props.sections}
        renderArticles={DefaultTopArticlesList}
      />
    );
  }

  return <SharedHomePage {...props} />;
}
