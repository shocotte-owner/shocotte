'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminLoading } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { apiGet } from '@/lib/browserClient';
import { EcSettingsForm } from '@/modules/ec/EcSettingsForm';
import { EcShippingZonesSection } from '@/modules/ec/EcShippingZonesSection';
import { EcSubNavFrame } from '@/modules/ec/EcSubNavFrame';
import { EcTaxCategoriesSection } from '@/modules/ec/EcTaxCategoriesSection';
import type {
  EcSettings,
  EcShippingZone,
  EcTaxCategory,
} from '@/modules/ec/types';
import { useCallback, useEffect, useState } from 'react';

/** EC 設定・税区分・配送ゾーンの管理 */
export function EcPageClient() {
  const { t } = useAdminI18n();
  const [settings, setSettings] = useState<EcSettings | null>(null);
  const [taxCategories, setTaxCategories] = useState<EcTaxCategory[]>([]);
  const [shippingZones, setShippingZones] = useState<EcShippingZone[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  /** 一覧・設定を再取得 */
  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [nextSettings, nextTax, nextZones] = await Promise.all([
        apiGet<EcSettings>('/admin/ec/settings'),
        apiGet<EcTaxCategory[]>('/admin/ec/tax-categories'),
        apiGet<EcShippingZone[]>('/admin/ec/shipping-zones'),
      ]);
      setSettings(nextSettings);
      setTaxCategories(nextTax);
      setShippingZones(nextZones);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : t('ui.errors.loadFailed'),
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loadError) {
    return (
      <EcSubNavFrame>
        <AdminAlertBanner tone='error' message={loadError} />
      </EcSubNavFrame>
    );
  }

  if (loading || settings === null) {
    return (
      <EcSubNavFrame>
        <AdminLoading label={t('ui.common.loading')} />
      </EcSubNavFrame>
    );
  }

  return (
    <EcSubNavFrame>
      <div className='space-y-6'>
        <EcSettingsForm initial={settings} onSaved={setSettings} />
        <EcTaxCategoriesSection
          items={taxCategories}
          onChanged={() => void load()}
        />
        <EcShippingZonesSection
          items={shippingZones}
          onChanged={() => void load()}
        />
      </div>
    </EcSubNavFrame>
  );
}
