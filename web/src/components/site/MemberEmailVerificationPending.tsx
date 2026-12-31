import { AuthFormAlerts } from '@/components/auth/AuthFormFields';
import { MemberLoginPageLink } from '@/components/site/LocalizedPublicLink';
import { getApiErrorState } from '@/hooks/useAdminList';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { resendMemberEmailVerification } from '@/lib/browserClient';
import {
  formBorderButtonClass,
  formMutedTextClass,
} from '@/lib/formControlClass';
import { useState, type ElementType } from 'react';

/**
 * 会員登録後の確認メール待ち（再送付き）
 *
 * @param email              登録メール
 * @param title              見出し文言
 * @param pendingMessage     待ち案内（メール表示の直後）
 * @param titleAs            見出し要素
 * @param titleClassName     見出し class
 * @param className          外枠 class
 * @param loginLinkClassName ログイン導線の class
 * @param loginRedirect      ログイン後の戻り先（同一サイト path）
 */
export function MemberEmailVerificationPending({
  email,
  title,
  pendingMessage,
  titleAs: TitleTag = 'h1',
  titleClassName = 'text-xl font-bold',
  className = 'space-y-4',
  loginLinkClassName = 'text-center text-sm',
  loginRedirect,
}: {
  email: string;
  title: string;
  pendingMessage: string;
  titleAs?: ElementType;
  titleClassName?: string;
  className?: string;
  loginLinkClassName?: string;
  loginRedirect?: string;
}) {
  const { t } = usePublicI18n();
  const [banner, setBanner] = useState<string | null>(
    t('ui.member.register.verificationSent'),
  );
  const [bannerTone, setBannerTone] = useState<
    'success' | 'error' | 'warning' | 'info'
  >('success');
  const [busy, setBusy] = useState(false);

  /** 確認メールを再送する */
  async function resend(): Promise<void> {
    setBusy(true);
    setBanner(null);
    try {
      await resendMemberEmailVerification(email);
      setBannerTone('success');
      setBanner(t('ui.member.register.verificationResent'));
    } catch (err) {
      const parsed = getApiErrorState(err);
      setBannerTone('error');
      setBanner(parsed.banner);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={className}>
      <TitleTag className={titleClassName}>{title}</TitleTag>
      <AuthFormAlerts banner={banner} tone={bannerTone} />
      <p className={`text-sm ${formMutedTextClass}`}>
        <span className='font-medium'>{email}</span> {pendingMessage}
      </p>
      <button
        type='button'
        disabled={busy}
        onClick={() => void resend()}
        className={formBorderButtonClass}
      >
        {busy
          ? t('ui.common.submitting')
          : t('ui.member.register.resendVerification')}
      </button>
      <p className={loginLinkClassName}>
        <MemberLoginPageLink redirect={loginRedirect}>
          {t('ui.member.login.toLoginPage')}
        </MemberLoginPageLink>
      </p>
    </div>
  );
}
