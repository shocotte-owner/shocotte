import type { PublicEcProduct } from '@/lib/ecProducts';
import { fetchPublicEcProducts } from '@/lib/ecProducts';
import { fetchEnabledModules, isModuleEnabled } from '@/lib/modules';
import type { Paginated } from '@/lib/types';
import { parsePublicListPage } from '@/themes/_shared/loaders/resolveSlug';

/** 公開カタログ一覧の描画コンテキスト */
export type EcProductListContext = {
  products: Paginated<PublicEcProduct>;
  q: string | null;
};

/**
 * searchParams.q を検索語にする（空は null）
 *
 * @param raw searchParams.q
 */
export function parsePublicCatalogSearchQuery(
  raw?: string | string[],
): string | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();

  return trimmed === '' ? null : trimmed;
}

/**
 * ec 有効時の公開商品一覧。無効・取得失敗は null
 *
 * @param pageRaw searchParams.page
 * @param qRaw searchParams.q
 */
export async function loadEcProductListContext(
  pageRaw?: string | string[],
  qRaw?: string | string[],
): Promise<EcProductListContext | null> {
  const modules = await fetchEnabledModules();
  if (!isModuleEnabled('ec', modules)) {
    return null;
  }

  const page = parsePublicListPage(pageRaw);
  const q = parsePublicCatalogSearchQuery(qRaw);
  const products = await fetchPublicEcProducts(page, q ?? undefined);
  if (products === null) {
    return null;
  }

  return { products, q };
}
