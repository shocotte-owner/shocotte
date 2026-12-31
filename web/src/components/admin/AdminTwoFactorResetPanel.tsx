import { ConfirmDialog } from '@/components/ConfirmDialog';
import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import {
  AdminButton,
  AdminInput,
  AdminLabel,
  AdminPageSection,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { useAdminTwoFactorReset } from '@/hooks/useAdminTwoFactorReset';

/** 管理ユーザー編集から独立した二段階認証のリセット */
export function AdminTwoFactorResetPanel({ userId }: { userId: number }) {
  const flow = useAdminTwoFactorReset(userId);
  const { t } = useAdminI18n();
  if (!flow.result?.canReset && flow.form.phase !== 'result')
    return <AdminFormAlerts banner={flow.form.error} />;
  return (
    <AdminPageSection
      title={t('ui.twoFactorReset.title')}
      description={t('ui.twoFactorReset.description')}
    >
      <div className='space-y-4'>
        <AdminFormAlerts banner={flow.form.error} />
        {flow.form.phase === 'idle' && (
          <div className='space-y-2'>
            <AdminLabel htmlFor='admin-reset-reason'>
              {t('ui.twoFactorReset.reason')}
            </AdminLabel>
            <textarea
              id='admin-reset-reason'
              className='block min-h-24 w-full rounded border border-slate-300 p-2 text-sm'
              maxLength={1000}
              value={flow.form.reason}
              onChange={(event) => flow.patch({ reason: event.target.value })}
            />
            <AdminButton
              type='button'
              disabled={flow.form.reason.trim() === '' || flow.form.busy}
              onClick={() => flow.patch({ confirmation: true })}
            >
              {t('ui.twoFactorReset.reset')}
            </AdminButton>
          </div>
        )}
        <ResetConfirmation flow={flow} />
        <ResetMaterial flow={flow} />
        {flow.result?.canNotify && (
          <AdminButton
            type='button'
            variant='secondary'
            disabled={flow.form.busy}
            onClick={() => void flow.notify()}
          >
            {t('ui.twoFactorReset.notify')}
          </AdminButton>
        )}
        {flow.form.notified && (
          <p role='status' className='text-sm'>
            {t('ui.twoFactorReset.notified')}
          </p>
        )}
      </div>
      <ConfirmDialog
        open={flow.form.confirmation}
        title={t('ui.twoFactorReset.title')}
        message={t('ui.twoFactorReset.warning')}
        confirmLabel={t('ui.settings.adminTwoFactorContinue')}
        cancelLabel={t('ui.common.cancel')}
        onConfirm={() =>
          flow.patch({
            confirmation: false,
            phase: 'password',
            notified: false,
          })
        }
        onCancel={() => flow.patch({ confirmation: false })}
      />
    </AdminPageSection>
  );
}

/** 操作者のパスワードと現在の二段階認証を確認する */
function ResetConfirmation({
  flow,
}: {
  flow: ReturnType<typeof useAdminTwoFactorReset>;
}) {
  const { t } = useAdminI18n();
  const password = flow.form.phase === 'password';
  if (!password && flow.form.phase !== 'code') return null;
  return (
    <form
      className='space-y-3'
      onSubmit={(event) => {
        event.preventDefault();
        void flow.submit();
      }}
    >
      <p className='text-sm'>
        {t(password ? 'ui.security.reauthHint' : 'ui.security.codeHint')}
      </p>
      <AdminLabel htmlFor='admin-reset-confirm'>
        {t(
          password ? 'ui.settings.adminTwoFactorPassword' : 'ui.auth.codeLabel',
        )}
      </AdminLabel>
      <AdminInput
        id='admin-reset-confirm'
        type={password ? 'password' : 'text'}
        autoComplete={password ? 'current-password' : 'one-time-code'}
        value={password ? flow.form.password : flow.form.code}
        onChange={(event) =>
          flow.patch(
            password
              ? { password: event.target.value }
              : { code: event.target.value },
          )
        }
        disabled={flow.form.busy}
        required
      />
      <div className='flex flex-wrap gap-2'>
        <AdminButton type='submit' disabled={flow.form.busy}>
          {t('ui.settings.adminTwoFactorContinue')}
        </AdminButton>
        {!password && flow.form.method === 'email' && (
          <AdminButton
            type='button'
            variant='secondary'
            disabled={flow.form.busy}
            onClick={() => void flow.submit(true)}
          >
            {t('ui.auth.resend')}
          </AdminButton>
        )}
        <AdminButton
          type='button'
          variant='secondary'
          disabled={flow.form.busy}
          onClick={flow.close}
        >
          {t('ui.common.cancel')}
        </AdminButton>
      </div>
    </form>
  );
}

/** 一度だけ表示する復旧コードと有効期限 */
function ResetMaterial({
  flow,
}: {
  flow: ReturnType<typeof useAdminTwoFactorReset>;
}) {
  const { t, formatDateTime } = useAdminI18n();
  if (flow.form.phase !== 'result') return null;
  return (
    <div className='space-y-3'>
      <p role='status' className='text-sm'>
        {t('ui.twoFactorReset.issued')}
      </p>
      <code className='block break-all rounded bg-slate-100 p-3'>
        {flow.result?.recoveryCode}
      </code>
      {flow.result?.recoveryExpiresAt && (
        <p className='text-sm'>
          {t('ui.twoFactorReset.expires', {
            date: formatDateTime(flow.result.recoveryExpiresAt),
          })}
        </p>
      )}
      <p className='text-sm text-amber-800'>
        {t('ui.twoFactorReset.delivery')}
      </p>
      <AdminButton type='button' disabled={flow.form.busy} onClick={flow.close}>
        {t('ui.twoFactorReset.saved')}
      </AdminButton>
    </div>
  );
}
