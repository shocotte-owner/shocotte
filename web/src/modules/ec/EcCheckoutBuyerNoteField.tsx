import { usePublicI18n } from '@/hooks/usePublicI18n';
import type { PublicEcCheckoutDraft } from '@/lib/ecCheckout';
import { EcCheckoutFieldError } from '@/modules/ec/EcCheckoutFieldError';

/**
 * チェックアウトの購入者自由入力（任意）
 *
 * @param draft             下書き
 * @param disabled          送信中など
 * @param fieldErrors       項目エラー
 * @param onDraftChange     下書き変更
 * @param onClearFieldError 該当項目のエラー消去
 */
export function EcCheckoutBuyerNoteField({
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
    <label className='block text-sm'>
      <span className='mb-1 block text-muted'>
        {t('ui.ec.checkoutBuyerNote')}
      </span>
      <textarea
        disabled={disabled}
        rows={3}
        maxLength={2000}
        value={draft.buyerNote ?? ''}
        onChange={(e) => {
          onClearFieldError('buyerNote');
          onDraftChange({
            ...draft,
            buyerNote: e.target.value === '' ? null : e.target.value,
          });
        }}
        className='w-full rounded border border-border bg-background px-3 py-2'
        placeholder={t('ui.ec.checkoutBuyerNotePlaceholder')}
      />
      <EcCheckoutFieldError message={fieldErrors.buyerNote} />
    </label>
  );
}
