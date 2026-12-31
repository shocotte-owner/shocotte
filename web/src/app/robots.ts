import { getSiteBaseUrl } from '@/lib/siteMetadata';
import type { MetadataRoute } from 'next';

/**
 * クローラ向け robots.txt
 */
export default function robots(): MetadataRoute.Robots {
  const base = getSiteBaseUrl();

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/member', '/shop/receipts'],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}
