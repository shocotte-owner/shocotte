/**
 * 公開商品画像の alt（空名時は slug）
 *
 * @param product 公開商品
 */
export function publicEcProductImageAlt(product: {
  name: string;
  slug: string;
}): string {
  const trimmed = product.name.trim();
  return trimmed !== '' ? trimmed : product.slug;
}

/**
 * 一覧用主画像 URL（1 枚目。無ければ null）
 *
 * @param mediaUrls 公開 mediaUrls
 */
export function publicEcProductPrimaryMediaUrl(
  mediaUrls: string[] | undefined,
): string | null {
  const first = mediaUrls?.[0];
  return first !== undefined && first !== '' ? first : null;
}
