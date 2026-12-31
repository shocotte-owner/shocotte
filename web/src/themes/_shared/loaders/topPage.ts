import { coreFetch } from '@/lib/api';
import type { TopPageApiResponse } from '@/lib/types';
import type { TopPageProps } from '../contracts';

/**
 * TOP ページ用データ取得
 */
export async function loadTopPageContext(): Promise<TopPageProps> {
  const response = await coreFetch<TopPageApiResponse>('/public/top');

  return {
    mode: response.mode,
    siteName: response.data.siteName,
    siteDescription: response.data.siteDescription,
    metaTitle: response.data.metaTitle,
    metaDescription: response.data.metaDescription,
    articles: response.data.articles,
    page: response.data.page,
    sections: response.sections ?? [],
  };
}
