import { fetchSession } from '@/lib/auth';
import { memberShopOrdersAdmissionRedirect } from '@/lib/memberShopOrdersAdmission';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import { publicRedirectHref } from '@/lib/publicRedirectHref';
import type { EcOrderDocumentKind } from '@/modules/ec/EcOrderDocumentPrintBody';
import { MemberEcOrderDocumentPrintView } from '@/modules/ec/MemberEcOrderDocumentPrintView';
import { notFound, redirect } from 'next/navigation';
import { match } from 'ts-pattern';

/** 会員帳票は常に動的 */
export const dynamic = 'force-dynamic';

/**
 * 会員注文帳票印刷（/shop/orders/{orderNumber}/documents/{kind}）
 *
 * @param params 注文番号と帳票種別
 */
export default async function ShopMemberOrderDocumentPage({
  params,
}: {
  params: Promise<{ orderNumber: string; kind: string }>;
}) {
  const session = await fetchSession();
  const admission = memberShopOrdersAdmissionRedirect(session.user);
  if (admission !== null) {
    redirect(await publicRedirectHref(admission));
  }

  const { orderNumber, kind: kindRaw } = await params;
  const kind = match(kindRaw)
    .returnType<EcOrderDocumentKind | null>()
    .with('slip', () => 'slip')
    .with('receipt', () => 'receipt')
    .otherwise(() => null);

  if (kind === null) {
    notFound();
  }

  const publicI18n = await fetchPublicI18n();
  const t = createServerPublicTranslate(publicI18n);

  return (
    <MemberEcOrderDocumentPrintView
      orderNumber={orderNumber}
      kind={kind}
      locale={publicI18n.locale}
      t={t}
      publicI18n={publicI18n}
    />
  );
}
