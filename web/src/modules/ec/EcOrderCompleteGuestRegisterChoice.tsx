import {
  formAccentSubmitClass,
  formBorderButtonClass,
  formMutedTextClass,
} from '@/lib/formControlClass';

/**
 * 注文完了の任意会員登録：する／しないの二択
 *
 * @param t 翻訳
 * @param onRegister 会員登録フォームを開く
 * @param onSkip 登録せずに閉じる
 */
export function EcOrderCompleteGuestRegisterChoice({
  t,
  onRegister,
  onSkip,
}: {
  t: (key: string) => string;
  onRegister: () => void;
  onSkip: () => void;
}) {
  return (
    <section className='space-y-3 rounded border border-border px-4 py-4'>
      <div className='flex flex-col gap-2 sm:flex-row sm:flex-wrap'>
        <button
          type='button'
          onClick={onRegister}
          className={`w-full sm:w-auto sm:flex-1 ${formAccentSubmitClass}`}
        >
          {t('ui.ec.guestRegisterCompleteWithAccount')}
        </button>
        <button
          type='button'
          onClick={onSkip}
          className={`w-full sm:w-auto sm:flex-1 ${formBorderButtonClass}`}
        >
          {t('ui.ec.guestRegisterCompleteWithoutAccount')}
        </button>
      </div>
      <p className={`text-sm ${formMutedTextClass}`}>
        {t('ui.ec.guestRegisterSaveNote')}
      </p>
    </section>
  );
}
