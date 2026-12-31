import { AdminAuthenticationMaterial } from '@/components/admin/AdminAuthenticationMaterial';
import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { AuthFormField } from '@/components/auth/AuthFormFields';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { AdminLoginChallenge } from '@/lib/browserClient';
import type { SubmitEvent } from 'react';
import { match } from 'ts-pattern';
import { AdminButton } from './ui';

/** QR、手入力鍵、一度だけのリカバリーコード */
function AdminLoginEnrollmentMaterialView({
  challenge,
}: {
  challenge: AdminLoginChallenge;
}) {
  return (
    <AdminAuthenticationMaterial
      qrSvg={challenge.qrSvg}
      manualKey={challenge.manualKey}
      recoveryCodes={challenge.recoveryCodes}
    />
  );
}

/** コード入力とリカバリーコードへの切替 */
function AdminLoginCodeFields({
  challenge,
  code,
  useRecovery,
  useResetRecovery,
  error,
  disabled,
  onCode,
  onToggleRecovery,
  onToggleResetRecovery,
}: {
  challenge: AdminLoginChallenge;
  code: string;
  useRecovery: boolean;
  useResetRecovery: boolean;
  error?: string;
  disabled: boolean;
  onCode: (value: string) => void;
  onToggleRecovery: () => void;
  onToggleResetRecovery: () => void;
}) {
  const { t } = useAdminI18n();
  const showCode = match(challenge.next)
    .with('verifyEmail', 'verifyCode', 'confirmEnrollment', () => true)
    .otherwise(() => false);
  if (!showCode) return null;
  const label = match({ useResetRecovery, useRecovery })
    .with({ useResetRecovery: true }, () => 'ui.twoFactorReset.code')
    .with({ useRecovery: true }, () => 'ui.auth.recoveryLabel')
    .otherwise(() => 'ui.auth.codeLabel');
  const canRecover = match(challenge.next)
    .with('verifyEmail', 'verifyCode', () => true)
    .otherwise(() => false);

  return (
    <>
      {showCode ? (
        <AuthFormField
          id='admin-login-code'
          label={t(label)}
          value={code}
          onChange={onCode}
          error={error}
          autoComplete='one-time-code'
          required
          disabled={disabled}
          autoFocus
        />
      ) : null}
      {challenge.next === 'verifyCode' && !useResetRecovery ? (
        <div className='space-y-2 text-sm'>
          <button
            type='button'
            className='text-slate-700 underline'
            onClick={onToggleRecovery}
            disabled={disabled}
          >
            {t('ui.auth.recoveryToggle')}
          </button>
          {useRecovery ? (
            <p className='text-slate-600'>{t('ui.auth.recoveryHint')}</p>
          ) : null}
        </div>
      ) : null}
      {canRecover && (
        <div className='space-y-2 text-sm'>
          <button
            type='button'
            className='text-slate-700 underline'
            onClick={onToggleResetRecovery}
            disabled={disabled}
          >
            {t(
              useResetRecovery
                ? 'ui.twoFactorReset.normalCode'
                : 'ui.twoFactorReset.useCode',
            )}
          </button>
          {useResetRecovery && (
            <p className='text-slate-600'>{t('ui.twoFactorReset.loginHint')}</p>
          )}
        </div>
      )}
    </>
  );
}

/**
 * 送信ボタンの文言
 *
 * @param next 次操作
 * @param busy 送信中か
 * @param t 翻訳
 */
function submitLabel(
  next: string,
  busy: boolean,
  t: (key: string) => string,
): string {
  if (busy)
    return t(
      next === 'acknowledgeEnrollment'
        ? 'ui.auth.acknowledging'
        : 'ui.auth.verifying',
    );
  return match(next)
    .with('startEnrollment', () => t('ui.auth.enrollmentStart'))
    .with('acknowledgeEnrollment', () => t('ui.auth.acknowledge'))
    .otherwise(() => t('ui.auth.verify'));
}

/** 追加認証フォームの表示 */
export function AdminLoginChallengeForm({
  challenge,
  code,
  useRecovery,
  useResetRecovery,
  banner,
  codeError,
  busy,
  expired,
  wait,
  showResend,
  destination,
  onCode,
  onToggleRecovery,
  onToggleResetRecovery,
  onSubmit,
  onResend,
  onCancel,
}: {
  challenge: AdminLoginChallenge;
  code: string;
  useRecovery: boolean;
  useResetRecovery: boolean;
  banner: string | null;
  codeError?: string;
  busy: boolean;
  expired: boolean;
  wait: number;
  showResend: boolean;
  destination: string;
  onCode: (value: string) => void;
  onToggleRecovery: () => void;
  onToggleResetRecovery: () => void;
  onSubmit: (event: SubmitEvent) => void;
  onResend: () => void;
  onCancel: () => void;
}) {
  const { t } = useAdminI18n();
  const description =
    destination === ''
      ? t('ui.auth.challengeTitle')
      : t('ui.auth.challengeDescription', { destination });
  const resendLabel =
    wait > 0 ? t('ui.auth.resendWait', { seconds: wait }) : t('ui.auth.resend');

  return (
    <form onSubmit={onSubmit} className='space-y-4' noValidate>
      <AdminFormAlerts banner={banner} />
      {expired ? <AdminFormAlerts banner={t('ui.auth.expired')} /> : null}
      <p className='text-sm text-slate-600'>{description}</p>
      <AdminLoginEnrollmentMaterialView challenge={challenge} />
      <AdminLoginCodeFields
        challenge={challenge}
        code={code}
        useRecovery={useRecovery}
        useResetRecovery={useResetRecovery}
        error={codeError}
        disabled={busy || expired}
        onCode={onCode}
        onToggleRecovery={onToggleRecovery}
        onToggleResetRecovery={onToggleResetRecovery}
      />
      <AdminButton type='submit' disabled={busy || expired} className='w-full'>
        {submitLabel(challenge.next, busy, t)}
      </AdminButton>
      {showResend ? (
        <AdminButton
          type='button'
          variant='secondary'
          className='w-full'
          disabled={busy || expired || wait > 0}
          onClick={onResend}
        >
          {resendLabel}
        </AdminButton>
      ) : null}
      <AdminButton
        type='button'
        variant='secondary'
        className='w-full'
        disabled={busy}
        onClick={onCancel}
      >
        {t('ui.auth.cancel')}
      </AdminButton>
    </form>
  );
}
