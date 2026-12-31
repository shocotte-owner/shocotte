import type { EcCurrencyDisplay } from '@/lib/ecCurrency';
import { useEffect, useState } from 'react';

/**
 * 管理画面の通貨表示。記号か名称は現在の EC 設定。未取得時は未設定
 */
export function useEcCurrencyDisplay(): EcCurrencyDisplay {
  const [display, setDisplay] = useState<EcCurrencyDisplay>(null);

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/public/ec/currency-format', {
      credentials: 'include',
      cache: 'no-store',
      headers: { accept: 'application/json' },
    })
      .then(async (res) => {
        if (!res.ok) {
          return null;
        }
        const data = (await res.json()) as { currencyDisplay?: string | null };
        const value = data.currencyDisplay;

        return value === 'symbol' || value === 'name' ? value : null;
      })
      .then((next) => {
        if (!cancelled) {
          setDisplay(next);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setDisplay(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return display;
}
