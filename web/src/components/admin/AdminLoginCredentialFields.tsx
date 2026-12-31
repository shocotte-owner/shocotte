import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { AuthFormField } from '@/components/auth/AuthFormFields';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import Link from 'next/link';
import React from 'react';
import { AdminButton } from './ui';

/** メールとパスワードの入力 */
export function AdminLoginCredentialFields({
  email,
  password,
  remember,
  busy,
  banner,
  fieldErrors,
  onEmail,
  onPassword,
  onRemember,
  onSubmit,
}: {
  email: string;
  password: string;
  remember: boolean;
  busy: boolean;
  banner: string | null;
  fieldErrors: Record<string, string>;
  onEmail: (value: string) => void;
  onPassword: (value: string) => void;
  onRemember: (value: boolean) => void;
  onSubmit: (event: React.SubmitEvent) => void;
}) {
  const { t } = useAdminI18n();

  return (
    <form onSubmit={onSubmit} className='space-y-4' noValidate>
      <AdminFormAlerts banner={banner} />
      <AuthFormField
        id='admin-email'
        label={t('ui.common.email')}
        type='email'
        value={email}
        onChange={onEmail}
        error={fieldErrors.email}
        autoComplete='username'
        required
        disabled={busy}
        autoFocus
      />
      <AuthFormField
        id='admin-password'
        label={t('ui.common.password')}
        type='password'
        value={password}
        onChange={onPassword}
        error={fieldErrors.password}
        autoComplete='current-password'
        required
        disabled={busy}
        passwordShowLabel={t('ui.common.passwordShow')}
        passwordHideLabel={t('ui.common.passwordHide')}
      />
      <label className='flex items-center gap-2 text-sm text-slate-700'>
        <input
          type='checkbox'
          checked={remember}
          onChange={(event) => onRemember(event.target.checked)}
          disabled={busy}
        />
        {t('ui.auth.rememberMe')}
      </label>
      <AdminButton type='submit' disabled={busy} className='w-full'>
        {busy ? t('ui.auth.loggingIn') : t('ui.auth.login')}
      </AdminButton>
      <p className='text-center text-sm text-slate-500'>
        <Link href='/' className='text-slate-700 hover:underline'>
          {t('ui.common.goToPublicSite')}
        </Link>
      </p>
    </form>
  );
}
