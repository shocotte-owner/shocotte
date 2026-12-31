import { sanitizeHtml } from '@/lib/html';
import { ArticleTaxonomyLabels } from '@/themes/_shared/articleTaxonomyLabels';
import Link from 'next/link';
import type { ArticleDetailPageProps } from '../contracts';

/** 全テーマ共通の記事詳細 UI（フォールバック） */
export async function ArticleDetailPage({
  article,
  backHref,
  backLabel,
}: ArticleDetailPageProps) {
  const bodyHtml = await sanitizeHtml(article.body);

  return (
    <article className='space-y-4'>
      <ArticleTaxonomyLabels
        categoryLabel={article.categoryLabel}
        tagLabel={article.tagLabel}
      />
      <h1 className='text-2xl font-bold'>{article.title}</h1>
      <div
        className='prose-theme max-w-none'
        dangerouslySetInnerHTML={{
          __html: bodyHtml,
        }}
      />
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
