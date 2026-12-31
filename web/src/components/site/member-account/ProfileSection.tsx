import {
  AuthFormAlerts,
  AuthFormField,
} from '@/components/auth/AuthFormFields';
import { getApiErrorState } from '@/hooks/useAdminList';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { updateMemberProfile } from '@/lib/browserClient';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { formAlertBanner } from '@/lib/formAlertBanner';
import { formAccentSubmitClass } from '@/lib/formControlClass';
import type { AuthUser } from '@/lib/types';
import { useState } from 'react';

/** プロフィール編集フォーム */
export function ProfileSection({
  profile,
  onUpdated,
}: {
  profile: AuthUser;
  onUpdated: (user: AuthUser) => void;
}) {
  const { t } = usePublicI18n();
  const [name, setName] = useState(profile.name ?? '');
  const [email, setEmail] = useState(profile.email);
  const [banner, setBanner] = useState<string | null>(null);
  const [bannerTone, setBannerTone] = useState<'info' | 'error'>('error');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  /** プロフィール変更を送信する */
  async function submit(e: React.SubmitEvent) {
    e.preventDefault();
    setBanner(null);
    setFieldErrors({});
    setBusy(true);
    try {
      const updated = await updateMemberProfile({
        name: name.trim() === '' ? null : name.trim(),
        email,
      });
      onUpdated(updated);
      setName(updated.name ?? '');
      setBannerTone('info');
      setBanner(t('ui.member.account.profileUpdated'));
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
      <h2 className='font-semibold'>{t('ui.member.account.profileTitle')}</h2>
      <form onSubmit={submit} className='space-y-3' noValidate>
        <AuthFormAlerts
          banner={formAlertBanner(banner, fieldErrors)}
          tone={bannerTone}
        />
        <AuthFormField
          id='account-name'
          label={t('ui.common.nameOptional')}
          value={name}
          onChange={(v) => {
            setName(v);
            clearFormFieldError(setFieldErrors, setBanner, 'name');
          }}
          error={fieldErrors.name}
          disabled={busy}
        />
        <AuthFormField
          id='account-email'
          label={t('ui.common.email')}
          type='email'
          value={email}
          onChange={(v) => {
            setEmail(v);
            clearFormFieldError(setFieldErrors, setBanner, 'email');
          }}
          error={fieldErrors.email}
          required
          disabled={busy}
        />
        <button type='submit' disabled={busy} className={formAccentSubmitClass}>
          {busy ? t('ui.common.saving') : t('ui.common.save')}
        </button>
      </form>
    </section>
  );
}
