import { isEcFullyUntaxed } from '@/lib/ecBuyerCountryTax';

/**
 * 公開注文の行金額
 *
 * 内税は登録価格（税込）。外税は税抜小計に税を足した額
 *
 * @param priceTaxMode  inclusive または exclusive
 * @param lineSubtotal  価格×数量
 * @param lineTaxAmount 行の税額
 */
export function publicEcLineAmount(
  priceTaxMode: string,
  lineSubtotal: number,
  lineTaxAmount: number,
): number {
  if (priceTaxMode === 'exclusive') {
    return lineSubtotal + lineTaxAmount;
  }

  return lineSubtotal;
}

/**
 * 税の行の表示名（全ての行が不課税のときは不課税の文言）
 *
 * @param priceTaxMode inclusive または exclusive
 * @param taxTreatment 注文またはカートの消費税の扱い
 * @param lines        行
 * @param t            公開翻訳
 */
export function publicEcTaxRowLabel(
  priceTaxMode: string,
  taxTreatment: string | null | undefined,
  lines: readonly { fulfillmentType: string }[],
  t: (key: string) => string,
): string {
  return isEcFullyUntaxed(taxTreatment, lines)
    ? t('ui.ec.taxOutsideScope')
    : publicEcTaxLabel(priceTaxMode, t);
}

/**
 * 税の行の表示名
 *
 * @param priceTaxMode inclusive または exclusive
 * @param t            公開翻訳
 */
export function publicEcTaxLabel(
  priceTaxMode: string,
  t: (key: string) => string,
): string {
  return priceTaxMode === 'exclusive'
    ? t('ui.ec.itemsTaxExclusive')
    : t('ui.ec.itemsTaxInclusive');
}
