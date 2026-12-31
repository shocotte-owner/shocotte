import { AdminAuthenticationMaterial } from '@/components/admin/AdminAuthenticationMaterial';
import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import {
  AdminButton,
  AdminInput,
  AdminLabel,
  AdminPageSection,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { useAdminSecurity } from '@/hooks/useAdminSecurity';
import { match } from 'ts-pattern';

/** 本人の現在の認証条件と利用可能な操作 */
export function AdminSecurityOverview({
  flow,
}: {
  flow: ReturnType<typeof useAdminSecurity>;
}) {
  const { t } = useAdminI18n();
  const state = flow.state;
  if (state === null) return null;
  return (
    <AdminPageSection
      title={t('ui.security.title')}
      description={t('ui.security.description')}
    >
      <dl className='space-y-2 text-sm'>
        <div>
          <dt className='font-medium'>{t('ui.security.status')}</dt>
          <dd>
            {t(state.enabled ? 'ui.security.enabled' : 'ui.security.disabled')}
          </dd>
        </div>
        <div>
          <dt className='font-medium'>
            {t('ui.settings.adminTwoFactorMethod')}
          </dt>
          <dd>
            {t(
              state.method === 'totp'
                ? 'ui.settings.adminTwoFactorMethodTotp'
                : 'ui.settings.adminTwoFactorMethodEmail',
            )}
          </dd>
        </div>
        <div>
          <dt className='font-medium'>{t('ui.security.recoveryRemaining')}</dt>
          <dd>{state.recoveryCodesRemaining}</dd>
        </div>
      </dl>
      {state.environmentBypass && (
        <p role='status' className='mt-3 text-sm text-amber-800'>
          {t('ui.security.environmentBypass')}
        </p>
      )}
      <div className='mt-4 flex flex-wrap gap-2'>
        {state.canEnroll && (
          <AdminButton
            type='button'
            disabled={flow.phase !== 'idle'}
            onClick={() => flow.begin('enrollment')}
          >
            {t(state.enrolled ? 'ui.security.reenroll' : 'ui.security.enroll')}
          </AdminButton>
        )}
        {state.canConfirmEmail && (
          <AdminButton
            type='button'
            disabled={flow.phase !== 'idle'}
            onClick={() => flow.begin('email')}
          >
            {t('ui.security.confirmEmail')}
          </AdminButton>
        )}
        {state.canRegenerate && (
          <AdminButton
            type='button'
            variant='secondary'
            disabled={flow.phase !== 'idle'}
            onClick={() => flow.begin('regenerate')}
          >
            {t('ui.security.regenerate')}
          </AdminButton>
        )}
      </div>
    </AdminPageSection>
  );
}

/** 再認証、秘密鍵確認、コードの保存確認を行うフォーム */
export function AdminSecurityConfirmation({
  flow,
}: {
  flow: ReturnType<typeof useAdminSecurity>;
}) {
  const { t } = useAdminI18n();
  if (flow.phase === 'idle') return <AdminFormAlerts banner={flow.error} />;
  return (
    <AdminPageSection title={t('ui.security.confirmTitle')}>
      <form
        className='space-y-4'
        onSubmit={(event) => {
          event.preventDefault();
          void flow.submit();
        }}
      >
        <AdminFormAlerts banner={flow.error} />
        <AdminSecurityHint phase={flow.phase} />
        {flow.intent === 'regenerate' && flow.phase === 'password' && (
          <p className='text-sm text-amber-800'>
            {t('ui.security.regenerateWarning')}
          </p>
        )}
        <AdminAuthenticationMaterial
          qrSvg={flow.material?.qrSvg}
          manualKey={flow.material?.manualKey}
          recoveryCodes={flow.material?.recoveryCodes}
        />
        {flow.material?.maskedDestination && (
          <p className='break-all text-sm'>{flow.material.maskedDestination}</p>
        )}
        <AdminSecurityInput flow={flow} />
        <AdminSecurityActions flow={flow} />
      </form>
    </AdminPageSection>
  );
}

/** パスワードか追加認証コードを入力する */
function AdminSecurityInput({
  flow,
}: {
  flow: ReturnType<typeof useAdminSecurity>;
}) {
  const { t } = useAdminI18n();
  if (flow.phase === 'recovery') return null;
  const password = flow.phase === 'password';
  return (
    <div className='space-y-2'>
      <AdminLabel htmlFor='admin-security-confirm'>
        {t(
          password ? 'ui.settings.adminTwoFactorPassword' : 'ui.auth.codeLabel',
        )}
      </AdminLabel>
      <AdminInput
        id='admin-security-confirm'
        type={password ? 'password' : 'text'}
        autoComplete={password ? 'current-password' : 'one-time-code'}
        value={password ? flow.password : flow.code}
        onChange={(event) =>
          password
            ? flow.setPassword(event.target.value)
            : flow.setCode(event.target.value)
        }
        disabled={flow.busy}
        required
      />
    </div>
  );
}

/** 送信・再送・中止の操作を表示する */
function AdminSecurityActions({
  flow,
}: {
  flow: ReturnType<typeof useAdminSecurity>;
}) {
  const { t } = useAdminI18n();
  const recovery = flow.phase === 'recovery';
  const empty = match(flow.phase)
    .with('password', () => flow.password === '')
    .with('recovery', () => false)
    .otherwise(() => flow.code === '');
  const canResend = match(flow.phase)
    .with('email', () => true)
    .with('reauthCode', () => flow.material?.method === 'email')
    .otherwise(() => false);
  const canCancel = !(recovery && flow.intent === 'regenerate');
  return (
    <div className='flex flex-wrap gap-2'>
      <AdminButton type='submit' disabled={flow.busy || empty}>
        {t(
          recovery
            ? 'ui.security.acknowledge'
            : 'ui.settings.adminTwoFactorContinue',
        )}
      </AdminButton>
      {canResend && (
        <AdminButton
          type='button'
          variant='secondary'
          disabled={flow.busy}
          onClick={() => void flow.resend()}
        >
          {t('ui.auth.resend')}
        </AdminButton>
      )}
      {canCancel && (
        <AdminButton
          type='button'
          variant='secondary'
          disabled={flow.busy}
          onClick={flow.cancel}
        >
          {t('ui.settings.adminTwoFactorCancel')}
        </AdminButton>
      )}
    </div>
  );
}

/** 確認段階に合う説明を表示する */
function AdminSecurityHint({
  phase,
}: {
  phase: ReturnType<typeof useAdminSecurity>['phase'];
}) {
  const { t } = useAdminI18n();
  const key = match(phase)
    .with('password', () => 'reauthHint')
    .with('enrollment', () => 'enrollmentHint')
    .with('email', () => 'emailHint')
    .with('recovery', () => 'recoveryHint')
    .otherwise(() => 'codeHint');
  return <p className='text-sm text-slate-600'>{t(`ui.security.${key}`)}</p>;
}
