'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import {
  getDefaultFormParts,
  resolveFormPartI18nLabels,
} from '@/components/admin/FormPartsEditor';
import { PageForm } from '@/components/admin/PageForm';
import {
  pageFormInitialFromApi,
  type PageApiWire,
} from '@/components/admin/page-form/pageFormTranslatable';
import type { PageFormInitial } from '@/components/admin/page-form/pageFormTypes';
import { AdminLoading } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { apiGet } from '@/lib/browserClient';
import { toDatetimeLocal } from '@/lib/datetimeLocal';
import { use, useEffect, useState } from 'react';

/** 固定ページ編集 */
export default function EditPagePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { t, loading: i18nLoading } = useAdminI18n();
  const [initial, setInitial] = useState<PageFormInitial | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (i18nLoading) {
      return;
    }
    setLoadError(null);
    setInitial(null);
    apiGet<PageApiWire>(`/admin/pages/${id}`)
      .then((p) => {
        const rawParts = p.formParts ?? getDefaultFormParts(t);
        const resolvedParts = resolveFormPartI18nLabels(rawParts, t);

        setInitial(
          pageFormInitialFromApi(p, {
            id: Number(id),
            publishedAt: toDatetimeLocal(p.publishedAt),
            primaryLocale: 'ja',
            formParts: resolvedParts,
          }),
        );
      })
      .catch((err) => {
        setLoadError(
          err instanceof Error ? err.message : t('ui.errors.loadFailed'),
        );
      });
  }, [id, t, i18nLoading]);

  if (loadError) {
    return <AdminAlertBanner tone='error' message={loadError} />;
  }

  if (!initial) {
    return <AdminLoading label={t('ui.common.loading')} />;
  }

  return <PageForm initial={initial} />;
}
