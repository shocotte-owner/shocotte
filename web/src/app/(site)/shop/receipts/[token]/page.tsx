import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { fetchSettings } from '@/lib/settings';
import { metadataFromEcGuestReceipt } from '@/modules/ec/ecGuestReceiptMetadata';
import { GuestEcReceiptPrintView } from '@/modules/ec/GuestEcReceiptPrintView';
import type { Metadata } from 'next';

/** トークン領収は常に動的 */
export const dynamic = 'force-dynamic';

/** ゲスト領収ページの params */
type PageProps = {
  params: Promise<{ token: string }>;
};

/**
 * ゲスト継続ユニーク領収のメタデータ（noindex）
 */
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { token } = await params;
  const [settings, publicI18n] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
  ]);
  const t = createServerPublicTranslate(publicI18n);

  return metadataFromEcGuestReceipt(
    settings,
    publicI18n,
    t('ui.ec.orderDocumentReceiptHeading'),
    token,
  );
}

/**
 * ゲスト継続のユニーク領収（/shop/receipts/{token}）
 */
export default async function ShopGuestReceiptPage({ params }: PageProps) {
  const { token } = await params;
  const publicI18n = await fetchPublicI18n();
  const t = createServerPublicTranslate(publicI18n);

  return (
    <GuestEcReceiptPrintView
      token={token}
      locale={publicI18n.locale}
      t={t}
      publicI18n={publicI18n}
    />
  );
}
