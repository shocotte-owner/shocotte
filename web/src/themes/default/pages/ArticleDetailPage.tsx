import { sanitizeHtml } from '@/lib/html';
import { ArticleTaxonomyLabels } from '@/themes/_shared/articleTaxonomyLabels';
import type { ArticleDetailPageProps } from '@/themes/_shared/contracts';
import Link from 'next/link';
import type { ReactElement } from 'react';

/** default テーマの記事詳細 */
export async function DefaultArticleDetailPage({
  article,
  backHref,
  backLabel,
}: ArticleDetailPageProps): Promise<ReactElement> {
  const bodyHtml = await sanitizeHtml(article.body);

  return (
    <article className='space-y-6'>
      <header className='space-y-3 border-b border-border pb-6'>
        <ArticleTaxonomyLabels
          categoryLabel={article.categoryLabel}
          tagLabel={article.tagLabel}
        />
        <h1 className='text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
          {article.title}
        </h1>
      </header>
      <div
        className='prose-theme max-w-none'
        dangerouslySetInnerHTML={{
          __html: bodyHtml,
        }}
      />
      <p className='border-t border-border pt-6'>
        <Link
          href={backHref}
          className='text-sm text-muted transition-colors hover:text-accent'
        >
          ← {backLabel}
        </Link>
      </p>
    </article>
  );
}
