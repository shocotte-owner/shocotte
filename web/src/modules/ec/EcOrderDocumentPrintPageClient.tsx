'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import {
  AdminButton,
  AdminButtonLink,
  AdminLoading,
  AdminPageSection,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { apiGet } from '@/lib/browserClient';
import {
  EcOrderDocumentPrintBody,
  type EcOrderDocumentKind,
} from '@/modules/ec/EcOrderDocumentPrintBody';
import { EcSubNavFrame } from '@/modules/ec/EcSubNavFrame';
import type { EcOrderDetail } from '@/modules/ec/types';
import { useCallback, useEffect, useState } from 'react';
import { match } from 'ts-pattern';

/** 帳票 API の応答 */
type DocumentPayload = {
  kind: EcOrderDocumentKind;
  order: EcOrderDetail;
};

/**
 * 管理通常帳票の印刷ページ
 */
export function EcOrderDocumentPrintPageClient({
  orderId,
  kind,
}: {
  orderId: number;
  kind: EcOrderDocumentKind;
}) {
  const { t, locale, formatDateTime } = useAdminI18n();
  const [payload, setPayload] = useState<DocumentPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setPayload(
        await apiGet<DocumentPayload>(
          `/admin/ec/orders/${orderId}/documents/${kind}`,
        ),
      );
    } catch (err) {
      setLoadError(getApiErrorState(err, t).banner);
      setPayload(null);
    } finally {
      setLoading(false);
    }
  }, [orderId, kind, t]);

  useEffect(() => {
    void load();
  }, [load]);

  const title = match(kind)
    .with('slip', () => t('ui.ec.orderDocumentSlipHeading'))
    .with('receipt', () => t('ui.ec.orderDocumentReceiptHeading'))
    .exhaustive();

  if (loading) {
    return (
      <EcSubNavFrame>
        <AdminLoading label={t('ui.common.loading')} />
      </EcSubNavFrame>
    );
  }

  if (loadError !== null || payload === null) {
    return (
      <EcSubNavFrame>
        <AdminPageSection
          title={title}
          description={t('ui.pageMeta.ecOrderDocument.description')}
          actions={
            <AdminButtonLink
              href={`/admin/ec/orders/${orderId}`}
              variant='secondary'
              className='w-full sm:w-auto'
            >
              {t('ui.ec.orderDocumentBackToOrder')}
            </AdminButtonLink>
          }
        >
          <AdminAlertBanner
            tone='error'
            message={loadError ?? t('ui.common.error')}
          />
        </AdminPageSection>
      </EcSubNavFrame>
    );
  }

  return (
    <EcSubNavFrame>
      <AdminPageSection
        title={title}
        description={t('ui.pageMeta.ecOrderDocument.description')}
        actions={
          <>
            <AdminButtonLink
              href={`/admin/ec/orders/${orderId}`}
              variant='secondary'
              className='w-full sm:w-auto print:hidden'
            >
              {t('ui.ec.orderDocumentBackToOrder')}
            </AdminButtonLink>
            <AdminButton
              className='w-full sm:w-auto print:hidden'
              onClick={() => window.print()}
            >
              {t('ui.ec.orderDocumentPrint')}
            </AdminButton>
          </>
        }
      >
        <EcOrderDocumentPrintBody
          order={payload.order}
          kind={payload.kind}
          locale={locale}
          formatDateTime={formatDateTime}
          t={t}
        />
      </AdminPageSection>
    </EcSubNavFrame>
  );
}
