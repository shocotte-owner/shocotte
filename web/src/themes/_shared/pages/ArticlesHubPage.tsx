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
import { PublicPagination } from '@/themes/_shared/PublicPagination';
import Link from 'next/link';
import type { ArticlesHubProps } from '../contracts';

/** 記事一覧ハブページ */
export async function ArticlesHubPage({
  title,
  slug,
  eyebrow,
  introHtml,
  articles,
}: ArticlesHubProps) {
  const introBodyHtml = introHtml ? await sanitizeHtml(introHtml) : '';
  const publicI18n = await fetchPublicI18n();
  const t = createServerPublicTranslate(publicI18n);
  const listPath = articleListPathFromSlug(slug);
  const listBackHref = listHrefForBack(listPath, articles.currentPage);

  return (
    <div className='space-y-6'>
      <header className='space-y-3'>
        {eyebrow ? (
          <p className='text-xs font-medium tracking-wide text-muted'>
            {eyebrow}
          </p>
        ) : null}
        <h1 className='text-2xl font-bold'>{title}</h1>
        {introBodyHtml && (
          <div
            className='prose-theme max-w-none text-muted'
            dangerouslySetInnerHTML={{
              __html: introBodyHtml,
            }}
          />
        )}
      </header>

      <ul className='divide-y divide-border'>
        {articles.data.map((article) => (
          <li key={article.id} className='py-4 first:pt-0'>
            <ArticleTaxonomyLabels
              categoryLabel={article.categoryLabel}
              tagLabel={article.tagLabel}
            />
            <Link
              href={publicHref(
                articleDetailHref(article.slug, listBackHref),
                publicI18n,
              )}
              className='text-lg font-medium text-accent hover:underline'
            >
              {article.title}
            </Link>
            {article.excerpt && (
              <p className='mt-1 text-sm text-muted'>{article.excerpt}</p>
            )}
          </li>
        ))}
      </ul>

      {articles.data.length === 0 && (
        <p className='text-sm text-muted'>{t('ui.articles.empty')}</p>
      )}
      <PublicPagination
        listPath={listPath}
        paginator={articles}
        locale={publicI18n}
        t={t}
      />
    </div>
  );
}
