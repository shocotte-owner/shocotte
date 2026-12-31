/** 注文の消費税の扱い（購入者の国・地域による） */
export type EcTaxTreatment = 'domestic' | 'outside_scope';

/** 不課税の判定に使う行の提供区分 */
interface EcTaxTreatmentLine {
  fulfillmentType: string;
}

/**
 * その行が不課税か（既定国以外の購入者のデジタル商品だけ。物販は常に課税）
 *
 * @param taxTreatment    注文またはカートの消費税の扱い
 * @param fulfillmentType 行の提供区分
 */
export function isEcUntaxedLine(
  taxTreatment: string | null | undefined,
  fulfillmentType: string,
): boolean {
  return taxTreatment === 'outside_scope' && fulfillmentType === 'digital';
}

/**
 * 全ての行が不課税か（税の行の見出しを不課税にするとき）
 *
 * @param taxTreatment 注文またはカートの消費税の扱い
 * @param lines        行
 */
export function isEcFullyUntaxed(
  taxTreatment: string | null | undefined,
  lines: readonly EcTaxTreatmentLine[],
): boolean {
  return (
    lines.length > 0 &&
    lines.every((line) => isEcUntaxedLine(taxTreatment, line.fulfillmentType))
  );
}

/**
 * チェックアウトの国・地域の初期値。国一覧に国が 1 つだけなら、未選択でもその国を選んだ状態にする
 *
 * @param enabled        購入者の国・地域を尋ねるか
 * @param buyerCountry   下書きの国・地域
 * @param countryOptions 国コードをキーにした国一覧
 */
export function initialEcBuyerCountry(
  enabled: boolean,
  buyerCountry: string | null,
  countryOptions: Record<string, unknown>,
): string | null {
  const codes = Object.keys(countryOptions);
  if (!enabled || (buyerCountry ?? '') !== '' || codes.length !== 1) {
    return buyerCountry;
  }

  return codes[0];
}
