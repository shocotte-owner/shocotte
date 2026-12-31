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
import type { ArticleListPageProps } from '../contracts';

/** 全テーマ共通の記事一覧 UI（フォールバック。見出しは親 Page） */
export async function ArticleListPage({
  title,
  slug,
  eyebrow,
  introHtml,
  articles,
}: ArticleListPageProps) {
  const introBodyHtml = introHtml ? await sanitizeHtml(introHtml) : '';
  const publicI18n = await fetchPublicI18n();
  const t = createServerPublicTranslate(publicI18n);
  const listPath = articleListPathFromSlug(slug);
  const listBackHref = listHrefForBack(listPath, articles.currentPage);

  return (
    <div className='space-y-4'>
      <header className='space-y-3'>
        {eyebrow ? (
          <p className='text-xs font-medium tracking-wide text-muted'>
            {eyebrow}
          </p>
        ) : null}
        <h1 className='text-2xl font-bold'>{title}</h1>
        {introBodyHtml ? (
          <div
            className='prose-theme max-w-none text-muted'
            dangerouslySetInnerHTML={{ __html: introBodyHtml }}
          />
        ) : null}
      </header>
      <ul className='space-y-3'>
        {articles.data.map((a) => (
          <li key={a.id} className='border-b border-border pb-2'>
            <ArticleTaxonomyLabels
              categoryLabel={a.categoryLabel}
              tagLabel={a.tagLabel}
            />
            <Link
              href={publicHref(
                articleDetailHref(a.slug, listBackHref),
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
