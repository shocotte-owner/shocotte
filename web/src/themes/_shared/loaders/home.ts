import { fetchArticles } from '@/lib/articles';
import { fetchSettings } from '@/lib/settings';
import type { HomePageProps } from '../contracts';

/**
 * トップページ用データ取得
 */
export async function loadHomeContext(): Promise<HomePageProps> {
  const [settings, articles] = await Promise.all([
    fetchSettings(),
    fetchArticles(),
  ]);

  return { settings, articles };
}
