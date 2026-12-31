import { fetchPublicEcProduct, type PublicEcProduct } from '@/lib/ecProducts';
import { fetchEnabledModules, isModuleEnabled } from '@/lib/modules';

/** 公開商品詳細の描画コンテキスト */
export type EcProductDetailContext = {
  product: PublicEcProduct;
};

/**
 * ec 有効時の公開商品詳細。無効・未公開・不存在は null
 *
 * @param slug 商品 slug
 */
export async function loadEcProductDetailContext(
  slug: string,
): Promise<EcProductDetailContext | null> {
  const modules = await fetchEnabledModules();
  if (!isModuleEnabled('ec', modules)) {
    return null;
  }

  const product = await fetchPublicEcProduct(slug);
  if (product === null) {
    return null;
  }

  return { product };
}
