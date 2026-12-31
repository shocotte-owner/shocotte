import {
  AdminFieldError,
  AdminLabel,
  AdminTextarea,
} from '@/components/admin/ui';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import { EcBankTextField } from '@/modules/ec/EcSettingsBankTransferFieldParts';
import type { EcSettings } from '@/modules/ec/types';

/** EC 設定の銀行振込案内欄 */
export function EcSettingsBankTransferFields({
  form,
  busy,
  independentDisabled,
  fieldErrors,
  onPatch,
  t,
}: {
  form: EcSettings;
  busy: boolean;
  independentDisabled: boolean;
  fieldErrors: Record<string, string>;
  onPatch: <K extends keyof EcSettings>(key: K, value: EcSettings[K]) => void;
  t: (key: string) => string;
}) {
  const { editLocale } = useContentEditLocale();

  /** 編集中 locale の案内文を更新する */
  function patchInstructions(value: string) {
    onPatch('bankTransferInstructions', {
      ...form.bankTransferInstructions,
      [editLocale]: value,
    });
  }

  return (
    <fieldset className='space-y-4 border-t border-zinc-200 pt-4'>
      <legend className='text-sm font-semibold text-zinc-900'>
        {t('ui.ec.bankTransferHeading')}
      </legend>
      <EcBankTextField
        id='ec-bank-name'
        label={t('ui.ec.bankTransferBankName')}
        value={form.bankTransferBankName}
        error={fieldErrors.bankTransferBankName}
        disabled={independentDisabled}
        onChange={(value) => onPatch('bankTransferBankName', value)}
      />
      <EcBankTextField
        id='ec-bank-branch'
        label={t('ui.ec.bankTransferBranchName')}
        value={form.bankTransferBranchName}
        error={fieldErrors.bankTransferBranchName}
        disabled={independentDisabled}
        onChange={(value) => onPatch('bankTransferBranchName', value)}
      />
      <EcBankTextField
        id='ec-bank-type'
        label={t('ui.ec.bankTransferAccountType')}
        value={form.bankTransferAccountType}
        error={fieldErrors.bankTransferAccountType}
        disabled={independentDisabled}
        onChange={(value) => onPatch('bankTransferAccountType', value)}
      />
      <EcBankTextField
        id='ec-bank-number'
        label={t('ui.ec.bankTransferAccountNumber')}
        value={form.bankTransferAccountNumber}
        error={fieldErrors.bankTransferAccountNumber}
        disabled={independentDisabled}
        onChange={(value) => onPatch('bankTransferAccountNumber', value)}
      />
      <EcBankTextField
        id='ec-bank-holder'
        label={t('ui.ec.bankTransferAccountHolder')}
        value={form.bankTransferAccountHolder}
        error={fieldErrors.bankTransferAccountHolder}
        disabled={independentDisabled}
        onChange={(value) => onPatch('bankTransferAccountHolder', value)}
      />
      <div>
        <AdminLabel htmlFor='ec-bank-instructions'>
          {t('ui.ec.bankTransferInstructions')}
        </AdminLabel>
        <AdminTextarea
          id='ec-bank-instructions'
          rows={4}
          value={form.bankTransferInstructions[editLocale] ?? ''}
          onChange={(e) => patchInstructions(e.target.value)}
          disabled={busy}
        />
        <AdminFieldError message={fieldErrors.bankTransferInstructions} />
      </div>
    </fieldset>
  );
}
