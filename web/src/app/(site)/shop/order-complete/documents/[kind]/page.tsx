import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { fetchSettings } from '@/lib/settings';
import { metadataFromEcOrderComplete } from '@/modules/ec/ecOrderCompleteMetadata';
import type { EcOrderDocumentKind } from '@/modules/ec/EcOrderDocumentPrintBody';
import { PublicEcOrderDocumentPrintView } from '@/modules/ec/PublicEcOrderDocumentPrintView';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { match } from 'ts-pattern';

/** 帳票はセッション依存のため常に動的 */
export const dynamic = 'force-dynamic';

/** 帳票印刷ページの params */
type PageProps = {
  params: Promise<{ kind: string }>;
};

/**
 * 公開注文帳票のメタデータ
 */
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { kind: kindRaw } = await params;
  const kind = match(kindRaw)
    .with('slip', 'receipt', (value): EcOrderDocumentKind => value)
    .otherwise(() => null);
  if (kind === null) {
    return {};
  }

  const [settings, publicI18n] = await Promise.all([
    fetchSettings(),
    fetchPublicI18n(),
  ]);
  const t = createServerPublicTranslate(publicI18n);
  const title =
    kind === 'slip'
      ? t('ui.ec.orderDocumentSlipHeading')
      : t('ui.ec.orderDocumentReceiptHeading');

  return metadataFromEcOrderComplete(settings, publicI18n, title);
}

/**
 * 公開注文完了からの帳票印刷（/shop/order-complete/documents/{kind}）
 */
export default async function ShopOrderCompleteDocumentPage({
  params,
}: PageProps) {
  const { kind: kindRaw } = await params;
  const kind = match(kindRaw)
    .with('slip', 'receipt', (value): EcOrderDocumentKind => value)
    .otherwise(() => null);
  if (kind === null) {
    notFound();
  }

  const publicI18n = await fetchPublicI18n();
  const t = createServerPublicTranslate(publicI18n);

  return (
    <PublicEcOrderDocumentPrintView
      kind={kind}
      locale={publicI18n.locale}
      t={t}
      publicI18n={publicI18n}
    />
  );
}
