import {
  normalizeTopArticlesLimit,
  resolveTopArticlesDisplayLimit,
} from '@/lib/topArticlesLimit';
import type { TopSectionDraft } from '@/lib/topSections';
import type {
  ArticleSummary,
  Paginated,
  TopPageMode,
  TopPublicSection,
} from '@/lib/types';
import { match } from 'ts-pattern';

/** TOP プレビュー用のフォーム下書き（未保存含む） */
export type TopPreviewFormValues = {
  display: TopPageMode;
  pageSlug: string;
  sections: TopSectionDraft[];
  metaTitle: string;
  metaDescription: string;
};

/**
 * セクション列に記事一覧枠があるか
 *
 * @param sections 下書きセクション
 */
export function topDraftNeedsArticles(sections: TopSectionDraft[]): boolean {
  return sections.some((section) => section.type === 'articles');
}

/**
 * 下書きから TOP 記事の表示件数を決める
 *
 * @param sections 下書き
 */
export function topDraftArticlesLimit(sections: TopSectionDraft[]): number {
  return resolveTopArticlesDisplayLimit(
    sections.flatMap((section) =>
      section.type === 'articles'
        ? [normalizeTopArticlesLimit(section.limit)]
        : [],
    ),
  );
}

/**
 * 管理下書きセクションを公開 TOP セクション形へ写す
 *
 * @param sections 下書き
 * @param articles 記事一覧枠に載せる公開記事
 */
export function mapTopDraftSectionsToPublic(
  sections: TopSectionDraft[],
  articles: Paginated<ArticleSummary>,
): TopPublicSection[] {
  return sections.map((section) =>
    match(section)
      .with({ type: 'html' }, (html) => ({
        id: html.id,
        type: 'html' as const,
        bodyHtml: html.bodyHtml,
      }))
      .with({ type: 'articles' }, (entry) => {
        const limit = normalizeTopArticlesLimit(entry.limit);
        const sliced: Paginated<ArticleSummary> = {
          ...articles,
          data: articles.data.slice(0, limit),
        };

        return {
          id: entry.id,
          type: 'articles' as const,
          articles: sliced,
        };
      })
      .exhaustive(),
  );
}
