import { usePublicI18n } from '@/hooks/usePublicI18n';
import type { PublicEcMemberShippingProfile } from '@/lib/ecMemberShippingProfile';
import { EcCheckoutFieldError } from '@/modules/ec/EcCheckoutFieldError';

/**
 * 送付先の氏名・メール
 *
 * @param profile           プロフィール
 * @param disabled          送信中など
 * @param fieldErrors       項目エラー
 * @param onProfileChange   値変更
 * @param onClearFieldError 該当項目のエラー消去
 */
export function EcShippingProfileContactFields({
  profile,
  disabled,
  fieldErrors,
  onProfileChange,
  onClearFieldError,
}: {
  profile: PublicEcMemberShippingProfile;
  disabled: boolean;
  fieldErrors: Record<string, string>;
  onProfileChange: (next: PublicEcMemberShippingProfile) => void;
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
          disabled={disabled}
          value={profile.email ?? ''}
          onChange={(e) => {
            onClearFieldError('email');
            onProfileChange({
              ...profile,
              email: e.target.value === '' ? null : e.target.value,
            });
          }}
          className='w-full rounded border border-border bg-background px-3 py-2'
          autoComplete='email'
        />
        <EcCheckoutFieldError message={fieldErrors.email} />
      </label>
      <label className='block text-sm'>
        <span className='mb-1 block text-muted'>
          {t('ui.ec.checkoutContactName')}
        </span>
        <input
          type='text'
          disabled={disabled}
          value={profile.name ?? ''}
          onChange={(e) => {
            onClearFieldError('name');
            onProfileChange({
              ...profile,
              name: e.target.value === '' ? null : e.target.value,
            });
          }}
          className='w-full rounded border border-border bg-background px-3 py-2'
          autoComplete='name'
        />
        <EcCheckoutFieldError message={fieldErrors.name} />
      </label>
    </>
  );
}
