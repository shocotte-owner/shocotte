import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { AdminPanel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { storeAdminFlash } from '@/lib/adminFlash';
import { apiMutate } from '@/lib/browserClient';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { EcShippingZoneCreateForm } from '@/modules/ec/EcShippingZoneCreateForm';
import { EcShippingZoneList } from '@/modules/ec/EcShippingZoneList';
import type { EcShippingZone } from '@/modules/ec/types';
import React, { useState } from 'react';

/** 配送ゾーンマスタ */
export function EcShippingZonesSection({
  items,
  onChanged,
}: {
  items: EcShippingZone[];
  onChanged: () => void;
}) {
  const { t } = useAdminI18n();
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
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
      await apiMutate('POST', '/admin/ec/shipping-zones', {
        name,
        amount: Number(amount) || 0,
      });
      setName('');
      setAmount('');
      storeAdminFlash(t('ui.ec.shippingZoneSaved'));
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
      await apiMutate('DELETE', `/admin/ec/shipping-zones/${id}`);
      storeAdminFlash(t('ui.ec.shippingZoneDeleted'));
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
        {t('ui.ec.shippingZonesHeading')}
      </h2>
      <AdminFormAlerts banner={formAlertBanner(banner, fieldErrors)} />
      <EcShippingZoneList
        items={items}
        busy={busy}
        onRemove={(id) => void remove(id)}
        t={t}
      />
      <EcShippingZoneCreateForm
        name={name}
        amount={amount}
        busy={busy}
        fieldErrors={fieldErrors}
        setName={setName}
        setAmount={setAmount}
        setBanner={setBanner}
        setFieldErrors={setFieldErrors}
        onSubmit={(e) => void add(e)}
        t={t}
      />
    </AdminPanel>
  );
}
