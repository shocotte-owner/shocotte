import { AdminFieldError, AdminInput, AdminLabel } from '@/components/admin/ui';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import type { EcSettings } from '@/modules/ec/types';

/** キャンペーンの価格先頭表示名 */
export function EcSettingsCampaignDiscountLabelField({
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
  const { editLocale } = useContentEditLocale();

  return (
    <div>
      <AdminLabel htmlFor='ec-campaign-discount-label'>
        {t('ui.ec.campaignDiscountLabel')}
      </AdminLabel>
      <p className='mt-1 text-sm text-slate-500'>
        {t('ui.ec.campaignDiscountLabelHint')}
      </p>
      <AdminInput
        id='ec-campaign-discount-label'
        value={form.campaignDiscountLabel?.[editLocale] ?? ''}
        maxLength={80}
        onChange={(e) =>
          onPatch('campaignDiscountLabel', {
            ...(form.campaignDiscountLabel ?? {}),
            [editLocale]: e.target.value,
          })
        }
        disabled={busy}
        className='mt-2'
        error={fieldErrors.campaignDiscountLabel}
      />
      <AdminFieldError message={fieldErrors.campaignDiscountLabel} />
    </div>
  );
}
