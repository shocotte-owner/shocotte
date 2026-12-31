import { AdminDatePicker } from '@/components/admin/AdminDatePicker';
import {
  AdminFieldError,
  AdminInput,
  AdminLabel,
  AdminSelect,
} from '@/components/admin/ui';
import { EcSettingsCampaignBannerField } from '@/modules/ec/EcSettingsCampaignBannerField';
import { EcSettingsCampaignDiscountLabelField } from '@/modules/ec/EcSettingsCampaignDiscountLabelField';
import type { EcSettings } from '@/modules/ec/types';

/** キャンペーン入力欄の共通 props */
type CampaignFieldProps = {
  form: EcSettings;
  busy: boolean;
  independentDisabled: boolean;
  fieldErrors: Record<string, string>;
  onPatch: <K extends keyof EcSettings>(key: K, value: EcSettings[K]) => void;
  t: (key: string) => string;
};

/** 全体キャンペーン1件。日付の開始と終了、割引、バナー */
export function EcSettingsCampaignFields(props: CampaignFieldProps) {
  const kind = props.form.campaignDiscountType ?? '';

  return (
    <fieldset className='space-y-4 border-t border-zinc-200 pt-4'>
      <legend className='text-sm font-semibold text-zinc-900'>
        {props.t('ui.ec.campaignHeading')}
      </legend>
      <CampaignKindField {...props} />
      {kind === '' ? null : <CampaignValueField {...props} />}
      {kind === '' ? null : <EcSettingsCampaignDiscountLabelField {...props} />}
      {kind === '' ? null : <CampaignPeriodField {...props} />}
      {kind === '' ? null : <EcSettingsCampaignBannerField {...props} />}
    </fieldset>
  );
}

/** 割引なしへ戻すとき、期間とバナーも空にする */
function patchCampaignKind(
  value: string,
  onPatch: CampaignFieldProps['onPatch'],
) {
  if (value !== 'percent' && value !== 'amount') {
    onPatch('campaignDiscountType', null);
    onPatch('campaignDiscountPercent', null);
    onPatch('campaignDiscountAmount', null);
    onPatch('campaignStartsOn', null);
    onPatch('campaignEndsOn', null);
    onPatch('campaignBannerMediaId', null);
    onPatch('campaignBannerMediaPath', null);
    onPatch('campaignBannerText', {});
    onPatch('campaignDiscountLabel', {});
    return;
  }
  onPatch('campaignDiscountType', value);
}

/** 割引の指定 */
function CampaignKindField({
  form,
  independentDisabled,
  fieldErrors,
  onPatch,
  t,
}: CampaignFieldProps) {
  return (
    <div>
      <AdminLabel htmlFor='ec-campaign-type'>
        {t('ui.ec.campaignDiscountType')}
      </AdminLabel>
      <AdminSelect
        id='ec-campaign-type'
        value={form.campaignDiscountType ?? ''}
        onChange={(e) => patchCampaignKind(e.target.value, onPatch)}
        disabled={independentDisabled}
        className='mt-2'
        error={fieldErrors.campaignDiscountType}
      >
        <option value=''>{t('ui.ec.campaignDiscountNone')}</option>
        <option value='percent'>{t('ui.ec.campaignDiscountPercent')}</option>
        <option value='amount'>{t('ui.ec.campaignDiscountAmount')}</option>
      </AdminSelect>
      <AdminFieldError message={fieldErrors.campaignDiscountType} />
    </div>
  );
}

/** 割合または金額 */
function CampaignValueField({
  form,
  independentDisabled,
  fieldErrors,
  onPatch,
  t,
}: CampaignFieldProps) {
  if (form.campaignDiscountType === 'percent') {
    return (
      <div>
        <AdminLabel htmlFor='ec-campaign-percent'>
          {t('ui.ec.campaignDiscountPercent')}
        </AdminLabel>
        <AdminInput
          id='ec-campaign-percent'
          type='number'
          min={0.01}
          max={100}
          step={0.01}
          value={form.campaignDiscountPercent ?? ''}
          onChange={(e) =>
            onPatch(
              'campaignDiscountPercent',
              e.target.value === '' ? null : e.target.value,
            )
          }
          disabled={independentDisabled}
          className='mt-2'
          error={fieldErrors.campaignDiscountPercent}
        />
        <AdminFieldError message={fieldErrors.campaignDiscountPercent} />
      </div>
    );
  }

  return (
    <div>
      <AdminLabel htmlFor='ec-campaign-amount'>
        {t('ui.ec.campaignDiscountAmount')}
      </AdminLabel>
      <AdminInput
        id='ec-campaign-amount'
        type='number'
        min={1}
        step={1}
        value={
          form.campaignDiscountAmount === null
            ? ''
            : String(form.campaignDiscountAmount)
        }
        onChange={(e) =>
          onPatch(
            'campaignDiscountAmount',
            e.target.value === '' ? null : Number(e.target.value),
          )
        }
        disabled={independentDisabled}
        className='mt-2'
        error={fieldErrors.campaignDiscountAmount}
      />
      <AdminFieldError message={fieldErrors.campaignDiscountAmount} />
    </div>
  );
}

/** 開始日と終了日 */
function CampaignPeriodField({
  form,
  independentDisabled,
  fieldErrors,
  onPatch,
  t,
}: CampaignFieldProps) {
  return (
    <div className='grid gap-4 sm:grid-cols-2'>
      <CampaignDateField
        id='ec-campaign-start'
        label={t('ui.ec.campaignStartsOn')}
        value={form.campaignStartsOn}
        maxDate={form.campaignEndsOn}
        error={fieldErrors.campaignStartsOn}
        disabled={independentDisabled}
        onChange={(value) => onPatch('campaignStartsOn', value)}
      />
      <CampaignDateField
        id='ec-campaign-end'
        label={t('ui.ec.campaignEndsOn')}
        value={form.campaignEndsOn}
        minDate={form.campaignStartsOn}
        error={fieldErrors.campaignEndsOn}
        disabled={independentDisabled}
        onChange={(value) => onPatch('campaignEndsOn', value)}
      />
    </div>
  );
}

/** 1つの日付 */
function CampaignDateField({
  id,
  label,
  value,
  minDate,
  maxDate,
  error,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: string | null;
  minDate?: string | null;
  maxDate?: string | null;
  error: string | undefined;
  disabled: boolean;
  onChange: (value: string | null) => void;
}) {
  return (
    <div>
      <AdminLabel htmlFor={id}>{label}</AdminLabel>
      <AdminDatePicker
        id={id}
        value={value ?? ''}
        minDate={minDate ?? undefined}
        maxDate={maxDate ?? undefined}
        onChange={(next) => onChange(next === '' ? null : next)}
        disabled={disabled}
        className='mt-2'
        error={error}
      />
      <AdminFieldError message={error} />
    </div>
  );
}
