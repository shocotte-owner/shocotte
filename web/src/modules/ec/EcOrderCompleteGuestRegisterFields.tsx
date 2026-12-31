import {
  AuthFormAlerts,
  AuthFormField,
} from '@/components/auth/AuthFormFields';
import { clearFormFieldError } from '@/lib/clearFormFieldError';
import { memberPasswordHint } from '@/lib/memberPasswordHint';
import type { SiteSettings } from '@/lib/siteSettingsShared';
import type { Dispatch, SetStateAction } from 'react';

/**
 * 任意登録のメール・氏名・パスワード欄
 */
export function EcOrderCompleteGuestRegisterFields({
  settings,
  email,
  name,
  password,
  banner,
  fieldErrors,
  busy,
  t,
  setEmail,
  setName,
  setPassword,
  setBanner,
  setFieldErrors,
}: {
  settings: SiteSettings;
  email: string;
  name: string;
  password: string;
  banner: string | null;
  fieldErrors: Record<string, string>;
  busy: boolean;
  t: (key: string) => string;
  setEmail: Dispatch<SetStateAction<string>>;
  setName: Dispatch<SetStateAction<string>>;
  setPassword: Dispatch<SetStateAction<string>>;
  setBanner: Dispatch<SetStateAction<string | null>>;
  setFieldErrors: Dispatch<SetStateAction<Record<string, string>>>;
}) {
  return (
    <>
      <AuthFormAlerts banner={banner} />
      <AuthFormField
        id='ec-guest-register-email'
        label={t('ui.common.email')}
        type='email'
        value={email}
        onChange={(v) => {
          setEmail(v);
          clearFormFieldError(setFieldErrors, setBanner, 'email');
        }}
        error={fieldErrors.email}
        autoComplete='email'
        required
        disabled={busy}
      />
      <AuthFormField
        id='ec-guest-register-name'
        label={t('ui.ec.checkoutContactName')}
        type='text'
        value={name}
        onChange={(v) => {
          setName(v);
          clearFormFieldError(setFieldErrors, setBanner, 'name');
        }}
        error={fieldErrors.name}
        autoComplete='name'
        disabled={busy}
      />
      <AuthFormField
        id='ec-guest-register-password'
        label={memberPasswordHint(settings, t)}
        type='password'
        value={password}
        onChange={(v) => {
          setPassword(v);
          clearFormFieldError(setFieldErrors, setBanner, 'password');
        }}
        error={fieldErrors.password}
        autoComplete='new-password'
        required
        disabled={busy}
      />
    </>
  );
}
