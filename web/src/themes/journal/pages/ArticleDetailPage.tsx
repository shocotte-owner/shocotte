import { sanitizeHtml } from '@/lib/html';
import { fetchPublicI18n } from '@/lib/publicI18nServer';
import type { ArticleDetailPageProps } from '@/themes/_shared/contracts';
import Link from 'next/link';
import { formatPublishedDate } from '../components/formatDate';
import { journalPageStackClass, journalProseRuleClass } from '../shell';

/** journal テーマの記事詳細 */
export async function JournalArticleDetailPage({
  article,
  backHref,
  backLabel,
}: ArticleDetailPageProps) {
  const bodyHtml = article.body ? await sanitizeHtml(article.body) : '';
  const i18n = await fetchPublicI18n();
  const published = formatPublishedDate(article.publishedAt, i18n.locale, {
    fallbackLocale: i18n.fallbackLocale,
    primaryLocale: i18n.primaryLocale,
  });

  return (
    <article className={journalPageStackClass}>
      <header className='space-y-3'>
        {published !== '' ? (
          <time
            className='text-sm tabular-nums text-muted'
            dateTime={article.publishedAt ?? undefined}
          >
            {published}
          </time>
        ) : null}
        <h1 className='text-balance font-serif text-3xl font-semibold leading-[1.15] tracking-tight text-foreground md:text-4xl lg:text-[2.75rem]'>
          {article.title}
        </h1>
        {article.excerpt ? (
          <p className='text-balance text-lg leading-relaxed text-muted'>
            {article.excerpt}
          </p>
        ) : null}
      </header>

      {bodyHtml ? (
        <div
          className={`journal-prose prose-theme max-w-none ${journalProseRuleClass}`}
          dangerouslySetInnerHTML={{ __html: bodyHtml }}
        />
      ) : null}

      <p>
        <Link
          href={backHref}
          className='text-sm text-muted transition-colors hover:text-foreground'
        >
          ← {backLabel}
        </Link>
      </p>
    </article>
  );
}
