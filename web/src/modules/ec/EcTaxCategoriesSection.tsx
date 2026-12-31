import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { AdminPanel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { storeAdminFlash } from '@/lib/adminFlash';
import { apiMutate } from '@/lib/browserClient';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { EcTaxCategoryCreateForm } from '@/modules/ec/EcTaxCategoryCreateForm';
import { EcTaxCategoryList } from '@/modules/ec/EcTaxCategoryList';
import type { EcTaxCategory } from '@/modules/ec/types';
import { useState } from 'react';

/** 税区分マスタ */
export function EcTaxCategoriesSection({
  items,
  onChanged,
}: {
  items: EcTaxCategory[];
  onChanged: () => void;
}) {
  const { t } = useAdminI18n();
  const [name, setName] = useState('');
  const [ratePercent, setRatePercent] = useState('');
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  /** 追加 */
  async function add(e: React.SubmitEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    setFieldErrors({});
    try {
      await apiMutate('POST', '/admin/ec/tax-categories', {
        name,
        ratePercent,
      });
      setName('');
      setRatePercent('');
      storeAdminFlash(t('ui.ec.taxCategorySaved'));
      onChanged();
    } catch (err) {
      const state = getApiErrorState(err, t);
      setBanner(state.banner);
      setFieldErrors(state.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  /** 削除 */
  async function remove(id: number) {
    setBusy(true);
    setBanner(null);
    try {
      await apiMutate('DELETE', `/admin/ec/tax-categories/${id}`);
      storeAdminFlash(t('ui.ec.taxCategoryDeleted'));
      onChanged();
    } catch (err) {
      setBanner(getApiErrorState(err, t).banner);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminPanel className='bg-white'>
      <h2 className='mb-4 text-lg font-semibold text-zinc-900'>
        {t('ui.ec.taxCategoriesHeading')}
      </h2>
      <AdminFormAlerts banner={formAlertBanner(banner, fieldErrors)} />
      <EcTaxCategoryList
        items={items}
        busy={busy}
        onRemove={(id) => void remove(id)}
        t={t}
      />
      <EcTaxCategoryCreateForm
        name={name}
        ratePercent={ratePercent}
        busy={busy}
        fieldErrors={fieldErrors}
        setName={setName}
        setRatePercent={setRatePercent}
        setBanner={setBanner}
        setFieldErrors={setFieldErrors}
        onSubmit={(e) => void add(e)}
        t={t}
      />
    </AdminPanel>
  );
}
