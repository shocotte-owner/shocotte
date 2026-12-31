import { articleDetailHref, ARTICLES_PARENT_PATH } from '@/lib/articleBackNav';
import { sanitizeHtml } from '@/lib/html';
import { publicHref } from '@/lib/publicHref';
import { fetchPublicI18n } from '@/lib/publicI18nServer';
import type { ArticleSummary, Paginated, TopPublicSection } from '@/lib/types';
import { ArticleTaxonomyLabels } from '@/themes/_shared/articleTaxonomyLabels';
import Link from 'next/link';
import React, { ReactNode } from 'react';
import { match } from 'ts-pattern';

/** 記事一覧セクションの描画差し替え */
export type TopArticlesRenderer = (
  articles: Paginated<ArticleSummary>,
) => ReactNode;

/**
 * 公開 TOP のセクション列
 */
export async function TopSectionBlocks({
  sections,
  renderArticles,
}: {
  sections: TopPublicSection[];
  renderArticles?: TopArticlesRenderer;
}): Promise<React.ReactElement> {
  return (
    <div className='space-y-8'>
      {sections.map((section) => (
        <TopSectionBlock
          key={section.id}
          section={section}
          renderArticles={renderArticles}
        />
      ))}
    </div>
  );
}

/**
 * 1 セクション
 */
async function TopSectionBlock({
  section,
  renderArticles,
}: {
  section: TopPublicSection;
  renderArticles?: TopArticlesRenderer;
}): Promise<React.ReactElement> {
  return match(section)
    .with({ type: 'html' }, (html) => <TopHtmlBlock bodyHtml={html.bodyHtml} />)
    .with({ type: 'articles' }, (articles) => (
      <section data-shocotte-section='articles'>
        {renderArticles ? (
          renderArticles(articles.articles)
        ) : (
          <TopArticlesList articles={articles.articles.data} />
        )}
      </section>
    ))
    .exhaustive();
}

/**
 * HTML セクション
 */
async function TopHtmlBlock({
  bodyHtml,
}: {
  bodyHtml: string;
}): Promise<React.ReactElement> {
  const html = await sanitizeHtml(bodyHtml);

  return (
    <section className='prose-theme max-w-none' data-shocotte-section='html'>
      {html ? (
        <div
          dangerouslySetInnerHTML={{
            __html: html,
          }}
        />
      ) : null}
    </section>
  );
}

/**
 * 既定の記事一覧
 */
async function TopArticlesList({
  articles,
}: {
  articles: ArticleSummary[];
}): Promise<React.ReactElement> {
  const publicI18n = await fetchPublicI18n();

  return (
    <ul className='space-y-2'>
      {articles.map((article) => (
        <li key={article.id}>
          <ArticleTaxonomyLabels
            categoryLabel={article.categoryLabel}
            tagLabel={article.tagLabel}
          />
          <Link
            href={publicHref(
              articleDetailHref(article.slug, ARTICLES_PARENT_PATH),
              publicI18n,
            )}
            className='text-accent hover:underline'
          >
            {article.title}
          </Link>
          {article.excerpt ? (
            <p className='text-sm text-muted'>{article.excerpt}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
