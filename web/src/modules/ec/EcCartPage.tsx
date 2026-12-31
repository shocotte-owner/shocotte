import { EcCartPageClient } from '@/components/site/EcCartPageClient';
import type { EcCartPageProps } from '@/themes/_shared/contracts';

/**
 * 製品既定の公開カート（テーマ部品無し時はフル枠。取込テーマは hideChrome）
 *
 * @param cart       SSR 取得済みカート
 * @param hideChrome テーマ view 差し込み時は true
 */
export function EcCartPage({ cart, hideChrome = false }: EcCartPageProps) {
  return <EcCartPageClient initialCart={cart} hideChrome={hideChrome} />;
}
