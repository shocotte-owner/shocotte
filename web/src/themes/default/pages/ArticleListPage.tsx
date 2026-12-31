import {
  articleDetailHref,
  articleListPathFromSlug,
} from '@/lib/articleBackNav';
import { sanitizeHtml } from '@/lib/html';
import { listHrefForBack } from '@/lib/listBackNav';
import { publicHref } from '@/lib/publicHref';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { ArticleTaxonomyLabels } from '@/themes/_shared/articleTaxonomyLabels';
import type { ArticleListPageProps } from '@/themes/_shared/contracts';
import { PublicPagination } from '@/themes/_shared/PublicPagination';
import Link from 'next/link';
import type { ReactElement } from 'react';

/** default テーマの記事一覧 */
export async function DefaultArticleListPage({
  title,
  slug,
  eyebrow,
  introHtml,
  articles,
}: ArticleListPageProps): Promise<ReactElement> {
  const introBodyHtml = introHtml ? await sanitizeHtml(introHtml) : '';
  const publicI18n = await fetchPublicI18n();
  const t = createServerPublicTranslate(publicI18n);
  const listPath = articleListPathFromSlug(slug);
  const listBackHref = listHrefForBack(listPath, articles.currentPage);

  return (
    <div className='space-y-6'>
      <header className='space-y-2 border-b border-border pb-6'>
        {eyebrow ? (
          <p className='text-xs font-medium uppercase tracking-wide text-muted'>
            {eyebrow}
          </p>
        ) : null}
        <h1 className='text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
          {title}
        </h1>
        {introBodyHtml ? (
          <div
            className='prose-theme max-w-none text-muted'
            dangerouslySetInnerHTML={{ __html: introBodyHtml }}
          />
        ) : null}
      </header>
      <ul className='divide-y divide-border'>
        {articles.data.map((article) => (
          <li key={article.id} className='py-3.5 first:pt-0'>
            <ArticleTaxonomyLabels
              categoryLabel={article.categoryLabel}
              tagLabel={article.tagLabel}
            />
            <Link
              href={publicHref(
                articleDetailHref(article.slug, listBackHref),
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
      {articles.data.length === 0 ? (
        <p className='text-sm text-muted'>{t('ui.articles.empty')}</p>
      ) : null}
      <PublicPagination
        listPath={listPath}
        paginator={articles}
        locale={publicI18n}
        t={t}
      />
    </div>
  );
}
