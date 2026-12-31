import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { ContentEditLocaleSwitcher } from '@/components/admin/content-edit-locale/ContentEditLocaleSwitcher';
import { AdminPanel } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { ContentEditLocaleProvider } from '@/hooks/useContentEditLocale';
import { storeAdminFlash } from '@/lib/adminFlash';
import { apiMutate } from '@/lib/browserClient';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { EcContentLocaleSummary } from '@/modules/ec/EcContentLocaleSummary';
import { EcSettingsFields } from '@/modules/ec/EcSettingsFields';
import type { EcSettings } from '@/modules/ec/types';
import { useState } from 'react';

/** EC 基本設定フォーム（訪問者向け案内文の編集言語付き） */
export function EcSettingsForm({
  initial,
  onSaved,
}: {
  initial: EcSettings;
  onSaved: (next: EcSettings) => void;
}) {
  return (
    <ContentEditLocaleProvider>
      <EcSettingsFormInner initial={initial} onSaved={onSaved} />
    </ContentEditLocaleProvider>
  );
}

/** 保存 API へ送る EC 設定。国一覧は設定ファイルなので送らない */
function ecSettingsSaveBody(
  form: EcSettings,
): Omit<
  EcSettings,
  | 'shippingCountryOptions'
  | 'campaignBannerMediaPath'
  | 'buyerCountryTaxDefaultCountryListed'
  | 'buyerCountryTaxHasOtherCountry'
> {
  const {
    shippingCountryOptions,
    campaignBannerMediaPath,
    buyerCountryTaxDefaultCountryListed,
    buyerCountryTaxHasOtherCountry,
    ...body
  } = form;
  void shippingCountryOptions;
  void campaignBannerMediaPath;
  void buyerCountryTaxDefaultCountryListed;
  void buyerCountryTaxHasOtherCountry;

  return body;
}

/** Provider 内の EC 基本設定フォーム */
function EcSettingsFormInner({
  initial,
  onSaved,
}: {
  initial: EcSettings;
  onSaved: (next: EcSettings) => void;
}) {
  const { t } = useAdminI18n();
  const [form, setForm] = useState<EcSettings>(initial);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  /** フィールド更新 */
  function patch<K extends keyof EcSettings>(key: K, value: EcSettings[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    clearFormFieldError(setFieldErrors, setBanner, key);
  }

  /** 保存 */
  async function save(e: React.SubmitEvent) {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    setFieldErrors({});
    try {
      const next = await apiMutate<EcSettings>(
        'PUT',
        '/admin/ec/settings',
        ecSettingsSaveBody(form),
      );
      if (next === null) {
        setBanner(t('ui.errors.processFailed'));
        return;
      }
      onSaved(next);
      setForm(next);
      storeAdminFlash(t('ui.ec.settingsSaved'));
    } catch (err) {
      const state = getApiErrorState(err, t);
      setBanner(state.banner);
      setFieldErrors(state.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminPanel className='bg-white'>
      <h2 className='mb-4 text-lg font-semibold text-zinc-900'>
        {t('ui.ec.settingsHeading')}
      </h2>
      <div className='mb-4 space-y-3'>
        <ContentEditLocaleSwitcher compact />
        <EcContentLocaleSummary
          fieldMaps={{
            bankTransferInstructions: form.bankTransferInstructions,
            checkoutLegalNoticeBody: form.checkoutLegalNoticeBody,
            campaignBannerText: form.campaignBannerText,
            campaignDiscountLabel: form.campaignDiscountLabel,
          }}
        />
      </div>
      <form onSubmit={save}>
        <AdminFormAlerts banner={formAlertBanner(banner, fieldErrors)} />
        <EcSettingsFields
          form={form}
          busy={busy}
          fieldErrors={fieldErrors}
          onPatch={patch}
          t={t}
        />
      </form>
    </AdminPanel>
  );
}
