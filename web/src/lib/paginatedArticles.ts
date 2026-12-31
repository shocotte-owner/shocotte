import type { ArticleSummary, Paginated } from '@/lib/types';

/** 空の公開記事ページネーション */
export const EMPTY_ARTICLE_PAGINATOR: Paginated<ArticleSummary> = {
  data: [],
  currentPage: 1,
  lastPage: 1,
  total: 0,
  links: [],
};
