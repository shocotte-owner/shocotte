'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { ArticleForm } from '@/components/admin/ArticleForm';
import {
  articleFormInitialFromApi,
  type ArticleApiWire,
} from '@/components/admin/article-form/articleFormTranslatable';
import type { ArticleFormInitial } from '@/components/admin/article-form/articleFormTypes';
import { AdminLoading } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { apiGet } from '@/lib/browserClient';
import { toDatetimeLocal } from '@/lib/datetimeLocal';
import { use, useEffect, useState } from 'react';

/** 記事編集ページ */
export default function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { t } = useAdminI18n();
  const [initial, setInitial] = useState<ArticleFormInitial | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    setLoadError(null);
    setInitial(null);
    apiGet<ArticleApiWire>(`/admin/articles/${id}`)
      .then((article) =>
        setInitial(
          articleFormInitialFromApi(article, {
            id: Number(id),
            publishedAt: toDatetimeLocal(article.publishedAt),
            primaryLocale: 'ja',
          }),
        ),
      )
      .catch((err) => {
        setLoadError(
          err instanceof Error ? err.message : t('ui.errors.loadFailed'),
        );
      });
  }, [id, t]);

  if (loadError) {
    return <AdminAlertBanner tone='error' message={loadError} />;
  }

  if (!initial) {
    return <AdminLoading label={t('ui.common.loading')} />;
  }

  return <ArticleForm initial={initial} />;
}
