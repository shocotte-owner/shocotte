import { coreFetch } from '@/lib/api';
import { fetchPublicI18n } from '@/lib/publicI18nServer';
import { expandPublicSeoPaths } from '@/lib/publicSeoAlternates';
import { getSiteBaseUrl } from '@/lib/siteMetadata';
import type { MetadataRoute } from 'next';

/** sitemap API レスポンス */
interface PublicSitemapResponse {
  pages: string[];
  forms: string[];
  articles: string[];
}

/** 無印 path を絶対 URL にする */
function sitemapUrl(base: string, path: string): string {
  return path === '/' ? `${base}/` : `${base}${path}`;
}

/** 1 つの無印 path を locale 展開して sitemap 行を追加する */
function pushSitemapPaths(
  entries: MetadataRoute.Sitemap,
  base: string,
  barePath: string,
  lastModified: Date,
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
  priority: number,
  publicI18n: Awaited<ReturnType<typeof fetchPublicI18n>>,
): void {
  for (const path of expandPublicSeoPaths(barePath, publicI18n)) {
    entries.push({
      url: sitemapUrl(base, path),
      lastModified,
      changeFrequency,
      priority,
    });
  }
}

/** 公開サイト sitemap */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteBaseUrl();
  const now = new Date();
  const publicI18n = await fetchPublicI18n();

  let data: PublicSitemapResponse = { pages: [], forms: [], articles: [] };

  try {
    data = await coreFetch<PublicSitemapResponse>('/public/sitemap');
  } catch {
    // Core 未起動時は静的 URL のみ
  }

  const entries: MetadataRoute.Sitemap = [];

  pushSitemapPaths(entries, base, '/', now, 'weekly', 1, publicI18n);
  pushSitemapPaths(entries, base, '/articles', now, 'daily', 0.8, publicI18n);

  for (const slug of data.pages) {
    pushSitemapPaths(entries, base, `/${slug}`, now, 'weekly', 0.7, publicI18n);
  }

  for (const slug of data.forms) {
    pushSitemapPaths(
      entries,
      base,
      `/forms/${slug}`,
      now,
      'monthly',
      0.6,
      publicI18n,
    );
  }

  for (const slug of data.articles) {
    pushSitemapPaths(
      entries,
      base,
      `/articles/${slug}`,
      now,
      'weekly',
      0.7,
      publicI18n,
    );
  }

  return entries;
}
