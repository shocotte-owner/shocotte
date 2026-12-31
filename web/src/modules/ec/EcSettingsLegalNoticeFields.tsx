import { RichTextEditor } from '@/components/admin/RichTextEditor';
import { AdminFieldError, AdminLabel } from '@/components/admin/ui';
import { useContentEditLocale } from '@/hooks/useContentEditLocale';
import type { EcSettings } from '@/modules/ec/types';

/** 注文確定前の案内（スイッチと HTML） */
export function EcSettingsLegalNoticeFields({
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

  /** 編集中 locale の案内 HTML を更新する */
  function patchBody(value: string) {
    onPatch('checkoutLegalNoticeBody', {
      ...form.checkoutLegalNoticeBody,
      [editLocale]: value,
    });
  }

  return (
    <fieldset className='space-y-4 border-t border-zinc-200 pt-4'>
      <label
        className={`flex items-center gap-2 text-sm text-zinc-800 ${
          independentDisabled ? 'opacity-50' : ''
        }`}
      >
        <input
          type='checkbox'
          checked={form.checkoutLegalNoticeEnabled}
          onChange={(e) =>
            onPatch('checkoutLegalNoticeEnabled', e.target.checked)
          }
          disabled={independentDisabled}
        />
        {t('ui.ec.checkoutLegalNoticeEnabled')}
      </label>
      <div>
        <AdminLabel htmlFor='ec-checkout-legal-notice-body'>
          {t('ui.ec.checkoutLegalNoticeBody')}
        </AdminLabel>
        <div
          id='ec-checkout-legal-notice-body'
          className={`mt-2 ${busy ? 'pointer-events-none opacity-50' : ''}`}
        >
          <RichTextEditor
            value={form.checkoutLegalNoticeBody[editLocale] ?? ''}
            onChange={patchBody}
            minHeight='8rem'
          />
        </div>
        <AdminFieldError message={fieldErrors.checkoutLegalNoticeBody} />
      </div>
    </fieldset>
  );
}
