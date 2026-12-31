/** 通貨の出し方。未設定はコードを末尾に出す */
export type EcCurrencyDisplay = 'symbol' | 'name' | null;

/** 金額整形に使う通貨設定 */
export type EcCurrencyFormat = {
  currencyCode: string;
  currencyDisplay: EcCurrencyDisplay;
};

/**
 * 名称・記号の文字だけを取り出す。画面の ja / en は使わない
 *
 * @param amount 整数金額
 * @param currencyCode 通貨コード
 * @param display 記号か名称
 */
function currencyUnit(
  amount: number,
  currencyCode: string,
  display: 'symbol' | 'name',
): string {
  const locale = currencyCode === 'JPY' ? 'ja' : 'en';
  const parts = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: currencyCode,
    currencyDisplay: display === 'name' ? 'name' : 'narrowSymbol',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).formatToParts(amount);

  return parts
    .filter((part) => part.type === 'currency')
    .map((part) => part.value)
    .join('')
    .trim();
}

/**
 * 金額を通貨設定どおりに整形する
 *
 * 記号は数の前、名称は数の後。未設定はコードを末尾。表示言語では変えない。
 *
 * @param amount 整数金額
 * @param currencyCode 通貨コード
 * @param display 記号、名称、または未設定
 */
export function formatEcCurrencyAmount(
  amount: number,
  currencyCode: string,
  display: EcCurrencyDisplay,
): string {
  const code = currencyCode.trim().toUpperCase() || 'JPY';
  const number = new Intl.NumberFormat('en', {
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(amount);

  if (display !== 'symbol' && display !== 'name') {
    return `${number} ${code}`;
  }

  try {
    const unit = currencyUnit(amount, code, display);
    if (unit === '') {
      return `${number} ${code}`;
    }
    if (display === 'symbol') {
      return `${unit}${number}`;
    }
    const gap = /^\p{Script=Han}+$/u.test(unit) ? '' : ' ';

    return `${number}${gap}${unit}`;
  } catch {
    return `${number} ${code}`;
  }
}

/**
 * 管理画面の見本。金額の位置を ***** にし、単位は設定どおり
 *
 * @param currencyCode 通貨コード
 * @param display 記号、名称、または未設定
 */
export function formatEcCurrencyPreview(
  currencyCode: string,
  display: EcCurrencyDisplay,
): string {
  return formatEcCurrencyAmount(0, currencyCode, display).replace('0', '*****');
}
