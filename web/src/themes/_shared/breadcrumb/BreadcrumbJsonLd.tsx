/**
 * BreadcrumbList JSON-LD 用スクリプト要素
 */
import type { BreadcrumbItem } from '@/lib/breadcrumb';
import { buildBreadcrumbListJsonLd } from '@/lib/breadcrumbJsonLd';

/**
 * パンくず JSON-LD の script 要素（SSR）
 *
 * @param items パンくず
 */
export function BreadcrumbJsonLd({ items }: { items: BreadcrumbItem[] }) {
  const jsonLd = buildBreadcrumbListJsonLd(items);

  return (
    <script
      type='application/ld+json'
      dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
    />
  );
}
