import type { EcOrderDocumentKind } from '@/modules/ec/EcOrderDocumentPrintBody';
import { EcOrderDocumentPrintPageClient } from '@/modules/ec/EcOrderDocumentPrintPageClient';
import { notFound } from 'next/navigation';
import { match } from 'ts-pattern';

/** 帳票印刷ページの params */
type PageProps = {
  params: Promise<{ id: string; kind: string }>;
};

/**
 * 管理注文帳票の印刷ページ
 */
export default async function EcOrderDocumentPrintPage({ params }: PageProps) {
  const { id, kind: kindRaw } = await params;
  const orderId = Number(id);
  if (!Number.isFinite(orderId) || orderId < 1) {
    notFound();
  }

  const kind = match(kindRaw)
    .with('slip', 'receipt', (value): EcOrderDocumentKind => value)
    .otherwise(() => null);

  if (kind === null) {
    notFound();
  }

  return <EcOrderDocumentPrintPageClient orderId={orderId} kind={kind} />;
}
