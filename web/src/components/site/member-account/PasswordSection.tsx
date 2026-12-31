import {
  AuthFormAlerts,
  AuthFormField,
} from '@/components/auth/AuthFormFields';
import { getApiErrorState } from '@/hooks/useAdminList';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { updateMemberPassword } from '@/lib/browserClient';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { formAccentSubmitClass } from '@/lib/formControlClass';
import { memberPasswordNewLabel } from '@/lib/memberPasswordHint';
import type { SiteSettings } from '@/lib/siteSettingsShared';
import { useState } from 'react';

/** パスワード変更フォーム */
export function PasswordSection({ settings }: { settings: SiteSettings }) {
  const { t } = usePublicI18n();
  const passwordLabel = memberPasswordNewLabel(settings, t);
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [banner, setBanner] = useState<string | null>(null);
  const [bannerTone, setBannerTone] = useState<'info' | 'error'>('error');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  /** パスワード変更を送信する */
  async function submit(e: React.SubmitEvent) {
    e.preventDefault();
    setBanner(null);
    setFieldErrors({});
    setBusy(true);
    try {
      await updateMemberPassword({
        currentPassword,
        password,
        passwordConfirmation,
      });
      setCurrentPassword('');
      setPassword('');
      setPasswordConfirmation('');
      setBannerTone('info');
      setBanner(t('ui.member.account.passwordUpdated'));
    } catch (err) {
      const parsed = getApiErrorState(err);
      setBannerTone('error');
      setBanner(parsed.banner);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className='space-y-3 rounded border border-border p-4'>
      <h2 className='font-semibold'>{t('ui.member.account.passwordTitle')}</h2>
      <form onSubmit={submit} className='space-y-3' noValidate>
        <AuthFormAlerts
          banner={formAlertBanner(banner, fieldErrors)}
          tone={bannerTone}
        />
        <AuthFormField
          id='account-current-password'
          label={t('ui.member.account.currentPassword')}
          type='password'
          value={currentPassword}
          onChange={(v) => {
            setCurrentPassword(v);
            clearFormFieldError(setFieldErrors, setBanner, 'currentPassword');
          }}
          error={fieldErrors.currentPassword}
          required
          disabled={busy}
        />
        <AuthFormField
          id='account-password'
          label={passwordLabel}
          type='password'
          value={password}
          onChange={(v) => {
            setPassword(v);
            clearFormFieldError(setFieldErrors, setBanner, 'password');
          }}
          error={fieldErrors.password}
          required
          disabled={busy}
        />
        <AuthFormField
          id='account-password-confirmation'
          label={t('ui.common.passwordConfirm')}
          type='password'
          value={passwordConfirmation}
          onChange={(v) => {
            setPasswordConfirmation(v);
            clearFormFieldError(
              setFieldErrors,
              setBanner,
              'passwordConfirmation',
            );
          }}
          error={fieldErrors.passwordConfirmation}
          required
          disabled={busy}
        />
        <button type='submit' disabled={busy} className={formAccentSubmitClass}>
          {busy
            ? t('ui.member.account.changingPassword')
            : t('ui.member.account.changePassword')}
        </button>
      </form>
    </section>
  );
}
