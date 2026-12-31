import {
  AdminButton,
  AdminFieldError,
  AdminInput,
  AdminLabel,
  AdminSelect,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useLocaleIndependentFieldsDisabled } from '@/hooks/useLocaleIndependentFieldsDisabled';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { formatEcCurrencyPreview } from '@/lib/ecCurrency';
import { countryOptionLabel } from '@/lib/ecShippingCountryLabel';
import { EcAdminHelpTip } from '@/modules/ec/EcAdminHelpTip';
import { EcSettingsBankTransferFields } from '@/modules/ec/EcSettingsBankTransferFields';
import { EcSettingsBuyerCountryTaxField } from '@/modules/ec/EcSettingsBuyerCountryTaxField';
import { EcSettingsCampaignFields } from '@/modules/ec/EcSettingsCampaignFields';
import { EcSettingsFlatShippingFields } from '@/modules/ec/EcSettingsFlatShippingFields';
import { EcSettingsLegalNoticeFields } from '@/modules/ec/EcSettingsLegalNoticeFields';
import { EcSettingsShopProductsPerPageField } from '@/modules/ec/EcSettingsShopProductsPerPageField';
import { EcSettingsToggleFields } from '@/modules/ec/EcSettingsToggleFields';
import type { EcSettings } from '@/modules/ec/types';

/** EC 設定フォームの入力欄 */
export function EcSettingsFields({
  form,
  busy,
  fieldErrors,
  onPatch,
  t,
}: {
  form: EcSettings;
  busy: boolean;
  fieldErrors: Record<string, string>;
  onPatch: <K extends keyof EcSettings>(key: K, value: EcSettings[K]) => void;
  t: (key: string) => string;
}) {
  const independentDisabled = useLocaleIndependentFieldsDisabled(busy);

  return (
    <div className='space-y-4'>
      <EcSettingsToggleFields
        form={form}
        disabled={independentDisabled}
        onPatch={onPatch}
        t={t}
      />
      <EcSettingsBuyerCountryTaxField
        form={form}
        disabled={independentDisabled}
        fieldErrors={fieldErrors}
        onPatch={onPatch}
        t={t}
      />
      <EcSettingsCommerceFields
        form={form}
        disabled={independentDisabled}
        fieldErrors={fieldErrors}
        onPatch={onPatch}
        t={t}
      />
      <EcSettingsShopProductsPerPageField
        form={form}
        disabled={independentDisabled}
        fieldErrors={fieldErrors}
        onPatch={onPatch}
        t={t}
      />
      <EcSettingsBankTransferFields
        form={form}
        busy={busy}
        independentDisabled={independentDisabled}
        fieldErrors={fieldErrors}
        onPatch={onPatch}
        t={t}
      />
      <EcSettingsLegalNoticeFields
        form={form}
        busy={busy}
        independentDisabled={independentDisabled}
        fieldErrors={fieldErrors}
        onPatch={onPatch}
        t={t}
      />
      <EcSettingsCampaignFields
        form={form}
        busy={busy}
        independentDisabled={independentDisabled}
        fieldErrors={fieldErrors}
        onPatch={onPatch}
        t={t}
      />
      <AdminButton type='submit' disabled={busy} className='w-full sm:w-auto'>
        {t('ui.common.save')}
      </AdminButton>
    </div>
  );
}

/** 税表示・送料・通貨・既定国（locale 非依存） */
function EcSettingsCommerceFields({
  form,
  disabled,
  fieldErrors,
  onPatch,
  t,
}: {
  form: EcSettings;
  disabled: boolean;
  fieldErrors: Record<string, string>;
  onPatch: <K extends keyof EcSettings>(key: K, value: EcSettings[K]) => void;
  t: (key: string) => string;
}) {
  return (
    <>
      <div>
        <div className='flex items-center gap-1.5'>
          <AdminLabel htmlFor='ec-price-tax-mode'>
            {t('ui.ec.priceTaxMode')}
          </AdminLabel>
          <EcAdminHelpTip text={t('ui.ec.priceTaxModeHint')} />
        </div>
        <AdminSelect
          id='ec-price-tax-mode'
          value={form.priceTaxMode}
          onChange={(e) =>
            onPatch(
              'priceTaxMode',
              e.target.value === 'exclusive' ? 'exclusive' : 'inclusive',
            )
          }
          disabled={disabled}
        >
          <option value='inclusive'>{t('ui.ec.priceTaxInclusive')}</option>
          <option value='exclusive'>{t('ui.ec.priceTaxExclusive')}</option>
        </AdminSelect>
        <AdminFieldError message={fieldErrors.priceTaxMode} />
      </div>
      <div>
        <AdminLabel htmlFor='ec-shipping-mode'>
          {t('ui.ec.shippingMode')}
        </AdminLabel>
        <AdminSelect
          id='ec-shipping-mode'
          value={form.shippingMode}
          onChange={(e) => {
            const value = e.target.value;
            if (value === 'flat' || value === 'zone' || value === 'none') {
              onPatch('shippingMode', value);
            }
          }}
          disabled={disabled}
        >
          <option value='none'>{t('ui.ec.shippingModeNone')}</option>
          <option value='flat'>{t('ui.ec.shippingModeFlat')}</option>
          <option value='zone'>{t('ui.ec.shippingModeZone')}</option>
        </AdminSelect>
        <AdminFieldError message={fieldErrors.shippingMode} />
      </div>
      {form.shippingMode === 'flat' ? (
        <EcSettingsFlatShippingFields
          form={form}
          disabled={disabled}
          fieldErrors={fieldErrors}
          onPatch={onPatch}
          t={t}
        />
      ) : null}
      <EcSettingsStorefrontCodeFields
        form={form}
        disabled={disabled}
        fieldErrors={fieldErrors}
        onPatch={onPatch}
        t={t}
      />
    </>
  );
}

/** 通貨コード、国一覧、送付先の既定国 */
function EcSettingsStorefrontCodeFields({
  form,
  disabled,
  fieldErrors,
  onPatch,
  t,
}: {
  form: EcSettings;
  disabled: boolean;
  fieldErrors: Record<string, string>;
  onPatch: <K extends keyof EcSettings>(key: K, value: EcSettings[K]) => void;
  t: AdminTranslateFn;
}) {
  const { locale } = useAdminI18n();
  const knownCodes = Object.keys(form.shippingCountryOptions);
  const defaultMissing =
    form.defaultCountryCode !== '' &&
    !knownCodes.includes(form.defaultCountryCode);

  return (
    <>
      <div>
        <AdminLabel htmlFor='ec-currency'>{t('ui.ec.currencyCode')}</AdminLabel>
        <AdminInput
          id='ec-currency'
          value={form.currencyCode}
          maxLength={3}
          onChange={(e) =>
            onPatch('currencyCode', e.target.value.toUpperCase())
          }
          disabled={disabled}
        />
        <AdminFieldError message={fieldErrors.currencyCode} />
      </div>
      <div>
        <AdminLabel htmlFor='ec-currency-display'>
          {t('ui.ec.currencyDisplay')} (
          {formatEcCurrencyPreview(form.currencyCode, form.currencyDisplay)})
        </AdminLabel>
        <AdminSelect
          id='ec-currency-display'
          value={form.currencyDisplay ?? ''}
          onChange={(e) => {
            const value = e.target.value;
            onPatch(
              'currencyDisplay',
              value === 'symbol' || value === 'name' ? value : null,
            );
          }}
          disabled={disabled}
        >
          <option value=''>{t('ui.ec.currencyDisplayUnset')}</option>
          <option value='symbol'>{t('ui.ec.currencyDisplaySymbol')}</option>
          <option value='name'>{t('ui.ec.currencyDisplayName')}</option>
        </AdminSelect>
        <AdminFieldError message={fieldErrors.currencyDisplay} />
      </div>
      <div>
        <AdminLabel htmlFor='ec-default-country'>
          {t('ui.ec.defaultCountryCode')}
        </AdminLabel>
        <AdminSelect
          id='ec-default-country'
          value={form.defaultCountryCode}
          onChange={(e) => onPatch('defaultCountryCode', e.target.value)}
          disabled={disabled}
        >
          {defaultMissing ? (
            <option value={form.defaultCountryCode}>
              {t('ui.ec.defaultCountryMissingFromList', {
                code: form.defaultCountryCode,
              })}
            </option>
          ) : null}
          {Object.entries(form.shippingCountryOptions).map(([code, names]) => (
            <option key={code} value={code}>
              {countryOptionLabel(names, locale)}
            </option>
          ))}
        </AdminSelect>
        <p className='mt-1 text-xs text-slate-500'>
          {t('ui.ec.defaultCountryCodeHint')}
        </p>
        <AdminFieldError message={fieldErrors.defaultCountryCode} />
      </div>
    </>
  );
}
