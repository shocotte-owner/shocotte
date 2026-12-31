'use server';

import type { BreadcrumbItem } from '@/lib/breadcrumb';
import { resolvePublicBreadcrumbItems } from '@/themes/_shared/loaders/publicBreadcrumb';

/**
 * クライアント遷移後にパンくず items を取り直す
 *
 * @param pathname ブラウザ pathname（locale 付き可）
 * @param search   クエリ（先頭 ? 付き可）
 */
export async function resolvePublicBreadcrumbAction(
  pathname: string,
  search = '',
): Promise<BreadcrumbItem[] | null> {
  return resolvePublicBreadcrumbItems(pathname, search);
}
