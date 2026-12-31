import { articleDetailHref } from '@/lib/articleBackNav';
import type { ResolvePublishedDatePatternOptions } from '@/lib/formatPublishedDate';
import { publicHref, type PublicHrefLocale } from '@/lib/publicHref';
import type { ArticleSummary } from '@/lib/types';
import Link from 'next/link';
import { formatPublishedDate } from './formatDate';

/** 公開日付の解決オプションを組み立てる */
function dateResolveOptions(
  fallbackLocale: string | undefined,
  primaryLocale: string | undefined,
): ResolvePublishedDatePatternOptions | undefined {
  if (fallbackLocale === undefined && primaryLocale === undefined) {
    return undefined;
  }

  return { fallbackLocale, primaryLocale };
}

/**
 * TOP 表紙記事（一覧の先頭 1 件を大きく）
 */
export function JournalFeaturedArticle({
  article,
  listPath,
  locale,
  fallbackLocale,
  primaryLocale,
  hrefLocale,
}: {
  article: ArticleSummary;
  listPath: string;
  locale: string;
  fallbackLocale?: string;
  primaryLocale?: string;
  hrefLocale: PublicHrefLocale;
}) {
  const published = formatPublishedDate(
    article.publishedAt,
    locale,
    dateResolveOptions(fallbackLocale, primaryLocale),
  );

  return (
    <article className='space-y-3 border-b border-border pb-10 md:pb-12'>
      {published !== '' ? (
        <time
          className='block text-[0.6875rem] font-medium tabular-nums tracking-[0.16em] text-accent'
          dateTime={article.publishedAt ?? undefined}
        >
          {published}
        </time>
      ) : null}
      <h2 className='text-balance font-serif text-[1.75rem] font-semibold leading-[1.15] tracking-tight text-foreground sm:text-3xl md:text-[2.25rem]'>
        <Link
          href={publicHref(
            articleDetailHref(article.slug, listPath),
            hrefLocale,
          )}
          className='text-foreground no-underline transition-colors hover:text-accent'
        >
          {article.title}
        </Link>
      </h2>
      {article.excerpt ? (
        <p className='max-w-prose text-base leading-relaxed text-muted sm:text-lg'>
          {article.excerpt}
        </p>
      ) : null}
    </article>
  );
}

/** journal 記事一覧（表紙以外の索引） */
export function JournalArticleList({
  articles,
  listPath,
  locale,
  fallbackLocale,
  primaryLocale,
  hrefLocale,
}: {
  articles: ArticleSummary[];
  listPath: string;
  locale: string;
  fallbackLocale?: string;
  primaryLocale?: string;
  hrefLocale: PublicHrefLocale;
}) {
  const resolveOptions = dateResolveOptions(fallbackLocale, primaryLocale);

  if (articles.length === 0) {
    return null;
  }

  return (
    <ul className='divide-y divide-border'>
      {articles.map((article) => {
        const published = formatPublishedDate(
          article.publishedAt,
          locale,
          resolveOptions,
        );

        return (
          <li key={article.id} className='group py-5 md:py-6'>
            <article className='grid gap-1 sm:grid-cols-[6.5rem_minmax(0,1fr)] sm:gap-x-5'>
              {published !== '' ? (
                <time
                  className='text-[0.6875rem] tabular-nums tracking-wide text-muted sm:pt-1.5'
                  dateTime={article.publishedAt ?? undefined}
                >
                  {published}
                </time>
              ) : (
                <span className='hidden sm:block' aria-hidden />
              )}
              <div className='min-w-0 space-y-1'>
                <h2 className='font-serif text-lg font-semibold leading-snug tracking-tight md:text-xl'>
                  <Link
                    href={publicHref(
                      articleDetailHref(article.slug, listPath),
                      hrefLocale,
                    )}
                    className='text-foreground no-underline transition-colors group-hover:text-accent'
                  >
                    {article.title}
                  </Link>
                </h2>
                {article.excerpt ? (
                  <p className='line-clamp-2 text-sm leading-relaxed text-muted'>
                    {article.excerpt}
                  </p>
                ) : null}
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
