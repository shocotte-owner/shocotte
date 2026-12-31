import { usePublicI18n } from '@/hooks/usePublicI18n';
import type { PublicEcCheckoutDraft } from '@/lib/ecCheckout';
import { EcCheckoutFieldError } from '@/modules/ec/EcCheckoutFieldError';

/**
 * チェックアウト連絡先フィールド
 *
 * @param draft           下書き
 * @param disabled        送信中など
 * @param fieldErrors     項目エラー
 * @param onDraftChange   下書き変更
 * @param onClearFieldError 該当項目のエラー消去
 */
export function EcCheckoutContactFields({
  draft,
  disabled,
  fieldErrors,
  onDraftChange,
  onClearFieldError,
}: {
  draft: PublicEcCheckoutDraft;
  disabled: boolean;
  fieldErrors: Record<string, string>;
  onDraftChange: (next: PublicEcCheckoutDraft) => void;
  onClearFieldError: (key: string) => void;
}) {
  const { t } = usePublicI18n();

  return (
    <>
      <label className='block text-sm'>
        <span className='mb-1 block text-muted'>
          {t('ui.ec.checkoutContactEmail')}
        </span>
        <input
          type='email'
          required
          disabled={disabled}
          value={draft.contactEmail}
          onChange={(e) => {
            onClearFieldError('contactEmail');
            onDraftChange({ ...draft, contactEmail: e.target.value });
          }}
          className='w-full rounded border border-border bg-background px-3 py-2'
          autoComplete='email'
        />
        <EcCheckoutFieldError message={fieldErrors.contactEmail} />
      </label>
      <label className='block text-sm'>
        <span className='mb-1 block text-muted'>
          {t('ui.ec.checkoutContactName')}
        </span>
        <input
          type='text'
          required
          disabled={disabled}
          value={draft.contactName ?? ''}
          onChange={(e) => {
            onClearFieldError('contactName');
            onDraftChange({
              ...draft,
              contactName: e.target.value === '' ? null : e.target.value,
            });
          }}
          className='w-full rounded border border-border bg-background px-3 py-2'
          autoComplete='name'
        />
        <EcCheckoutFieldError message={fieldErrors.contactName} />
      </label>
    </>
  );
}
