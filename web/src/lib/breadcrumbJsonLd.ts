/**
 * BreadcrumbList JSON-LD 組み立て
 */
import type { BreadcrumbItem } from '@/lib/breadcrumb';
import { getSiteBaseUrl } from '@/lib/siteMetadata';

/**
 * path を絶対 URL にする
 *
 * @param path `/` 始まりの path
 */
function absoluteUrl(path: string): string {
  const base = getSiteBaseUrl();
  if (path === '/') {
    return `${base}/`;
  }

  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * BreadcrumbList の JSON-LD オブジェクトを組み立てる
 *
 * @param items パンくず（1 段以上）
 */
export function buildBreadcrumbListJsonLd(
  items: BreadcrumbItem[],
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => {
      const element: Record<string, unknown> = {
        '@type': 'ListItem',
        position: index + 1,
        name: item.label,
      };
      if (item.href !== undefined && item.href !== '') {
        element.item = absoluteUrl(item.href);
      }

      return element;
    }),
  };
}
