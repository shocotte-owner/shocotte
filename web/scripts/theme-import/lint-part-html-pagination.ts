/**
 * page.article-list / page.articles-hub / page.ec-product-list の pagination スロット必須 lint
 */
import type { ThemePartId } from './catalog';
import { listShocotteSlotIdsFromHtml } from './lint-part-html-tree';
import { themeImportViolation } from './violation-codes';

/** pagination スロットが必須の部品 */
const PAGINATION_REQUIRED_PART_IDS: ReadonlySet<ThemePartId> = new Set([
  'page.article-list',
  'page.articles-hub',
  'page.ec-product-list',
]);

/**
 * 記事一覧・ハブに pagination スロットが無ければ拒否する
 *
 * @param options 部品 ID・HTML・ラベル
 */
export function lintPaginationSlotViolations(options: {
  partId: ThemePartId;
  html: string;
  fileName: string;
}): string[] {
  if (!PAGINATION_REQUIRED_PART_IDS.has(options.partId)) {
    return [];
  }

  const slotIds = listShocotteSlotIdsFromHtml(options.html);
  if (slotIds.includes('pagination')) {
    return [];
  }

  return [
    themeImportViolation('pagination.missing_slot', {
      fileName: options.fileName,
      partId: options.partId,
      slotId: 'pagination',
    }),
  ];
}
