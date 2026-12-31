import { coreFetch, coreFetchOrNull } from './api';
import type { Article, ArticleSummary, Paginated } from './types';

/**
 * 公開記事一覧を取得
 */
export async function fetchArticles(): Promise<Paginated<ArticleSummary>> {
  return coreFetch<Paginated<ArticleSummary>>('/articles');
}

/**
 * 記事詳細。会員限定を未ログインで引くとコアが 404 → null
 */
export async function fetchArticle(slug: string): Promise<Article | null> {
  return coreFetchOrNull<Article>(`/articles/${encodeURIComponent(slug)}`);
}
