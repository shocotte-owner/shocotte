import { coreFetch } from '@/lib/api';
import type { EcCurrencyFormat } from '@/lib/ecCurrency';

const fallback: EcCurrencyFormat = {
  currencyCode: 'JPY',
  currencyDisplay: null,
};

/**
 * 公開の通貨表示を読む。失敗時は未設定の JPY
 */
export async function fetchPublicEcCurrencyFormat(): Promise<EcCurrencyFormat> {
  try {
    const data = await coreFetch<{
      currencyCode?: string;
      currencyDisplay?: string | null;
    }>('/public/ec/currency-format');
    const display = data.currencyDisplay;

    return {
      currencyCode: data.currencyCode?.trim().toUpperCase() || 'JPY',
      currencyDisplay:
        display === 'symbol' || display === 'name' ? display : null,
    };
  } catch {
    return fallback;
  }
}
