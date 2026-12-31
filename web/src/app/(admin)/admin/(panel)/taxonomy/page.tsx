'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import { TaxonomyTermSection } from '@/components/admin/TaxonomyTermSection';
import { AdminLoading, AdminPageSection } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  ContentEditLocaleProvider,
  useContentEditLocale,
} from '@/hooks/useContentEditLocale';
import { apiGet } from '@/lib/browserClient';
import {
  type TaxonomyTermWire,
  wireToTaxonomyTerm,
} from '@/lib/taxonomyTranslatable';
import { useCallback, useEffect, useState } from 'react';

/** タクソノミー API のレスポンス */
interface TaxonomyResponse {
  categories: TaxonomyTermWire[];
  tags: TaxonomyTermWire[];
}

/** カテゴリ・タグ管理 */
export default function AdminTaxonomyPage() {
  return (
    <ContentEditLocaleProvider>
      <AdminTaxonomyPageInner />
    </ContentEditLocaleProvider>
  );
}

/** 編集言語 Provider 内のタクソノミ管理 */
function AdminTaxonomyPageInner() {
  const { t } = useAdminI18n();
  const {
    loading: localeLoading,
    loadError: localeLoadError,
    primaryLocale,
  } = useContentEditLocale();
  const [data, setData] = useState<{
    categories: ReturnType<typeof wireToTaxonomyTerm>[];
    tags: ReturnType<typeof wireToTaxonomyTerm>[];
  } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  /** タクソノミー一覧を取得 */
  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await apiGet<TaxonomyResponse>('/admin/taxonomy');
      setData({
        categories: response.categories.map((term) =>
          wireToTaxonomyTerm(term, primaryLocale),
        ),
        tags: response.tags.map((term) =>
          wireToTaxonomyTerm(term, primaryLocale),
        ),
      });
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : t('ui.errors.loadFailed'),
      );
    } finally {
      setLoading(false);
    }
  }, [primaryLocale, t]);

  useEffect(() => {
    if (localeLoading) {
      return;
    }
    void load();
  }, [localeLoading, load]);

  if (localeLoadError) {
    return <AdminAlertBanner tone='error' message={localeLoadError} />;
  }

  if (localeLoading || loading) {
    return <AdminLoading label={t('ui.common.loading')} />;
  }

  if (loadError || !data) {
    return (
      <AdminPageSection>
        <AdminAlertBanner
          tone='error'
          message={loadError ?? t('ui.errors.loadFailed')}
        />
      </AdminPageSection>
    );
  }

  return (
    <AdminPageSection>
      <div className='mb-4'>
        <ContentEditLocaleSwitcher compact />
      </div>
      <div className='grid gap-6 lg:grid-cols-2'>
        <TaxonomyTermSection
          title={t('ui.taxonomy.category')}
          kind='categories'
          terms={data.categories}
          onChanged={load}
        />
        <TaxonomyTermSection
          title={t('ui.taxonomy.tag')}
          kind='tags'
          terms={data.tags}
          onChanged={load}
        />
      </div>
    </AdminPageSection>
  );
}
