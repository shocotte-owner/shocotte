import { AdminAuthenticationMaterial } from '@/components/admin/AdminAuthenticationMaterial';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { AdminLoginConfirmRequest } from '@/hooks/useAdminLoginSettingsConfirm';
import { useAdminLoginSettingsConfirmFlow } from '@/hooks/useAdminLoginSettingsConfirmFlow';
import type { KeyboardEvent } from 'react';
import { match } from 'ts-pattern';
import {
  AdminButton,
  AdminFieldError,
  AdminInput,
  AdminLabel,
  AdminPageSection,
} from './ui';

/** 認証設定を保存する前の確認 */
export function AdminLoginSettingsConfirmPanel({
  request,
  onFinished,
}: {
  request: AdminLoginConfirmRequest | null;
  onFinished: (ok: boolean) => void;
}) {
  if (request === null) {
    return null;
  }

  return (
    <AdminLoginSettingsConfirmBody request={request} onFinished={onFinished} />
  );
}

/** 確認の入力欄。request があるあいだだけマウントする */
function AdminLoginSettingsConfirmBody({
  request,
  onFinished,
}: {
  request: AdminLoginConfirmRequest;
  onFinished: (ok: boolean) => void;
}) {
  const { t } = useAdminI18n();
  const flow = useAdminLoginSettingsConfirmFlow(request, onFinished);

  return (
    <AdminPageSection title={t('ui.settings.adminTwoFactorConfirmTitle')}>
      <div className='space-y-3'>
        <p className='text-sm text-slate-600'>
          {t('ui.settings.adminTwoFactorConfirmIntro')}
        </p>
        <AdminFieldError message={flow.error ?? undefined} />
        <AdminLoginSettingsConfirmStep flow={flow} />
      </div>
    </AdminPageSection>
  );
}

/** いまの段階の入力 */
function AdminLoginSettingsConfirmStep({
  flow,
}: {
  flow: ReturnType<typeof useAdminLoginSettingsConfirmFlow>;
}) {
  return match(flow.phase)
    .with('recovery', () => <RecoveryStep flow={flow} />)
    .with('enrollment', () => <EnrollmentStep flow={flow} />)
    .with('reauth-code', 'destination-code', () => <CodeStep flow={flow} />)
    .otherwise(() => <PasswordStep flow={flow} />);
}

/** 現在のパスワード */
function PasswordStep({
  flow,
}: {
  flow: ReturnType<typeof useAdminLoginSettingsConfirmFlow>;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-3'>
      <p className='text-sm text-slate-600'>
        {t('ui.settings.adminTwoFactorConfirmPassword')}
      </p>
      <AdminLabel htmlFor='admin-two-factor-password'>
        {t('ui.settings.adminTwoFactorPassword')}
      </AdminLabel>
      <AdminInput
        id='admin-two-factor-password'
        type='password'
        autoComplete='current-password'
        value={flow.password}
        onChange={(event) => flow.setPassword(event.target.value)}
        onKeyDown={(event) => submitOnEnter(event, flow.submitPassword)}
        disabled={flow.busy}
      />
      <ConfirmActions
        busy={flow.busy}
        disabled={flow.password === ''}
        onSubmit={() => void flow.submitPassword()}
        onCancel={flow.cancel}
      />
    </div>
  );
}

/** 現在のコード、または変更先のコード */
function CodeStep({
  flow,
}: {
  flow: ReturnType<typeof useAdminLoginSettingsConfirmFlow>;
}) {
  const { t } = useAdminI18n();
  const hint =
    flow.maskedDestination === null
      ? t('ui.settings.adminTwoFactorCodeHint')
      : t('ui.settings.adminTwoFactorEmailHint', {
          destination: flow.maskedDestination,
        });

  return (
    <div className='space-y-3'>
      <p className='text-sm text-slate-600'>
        {t(
          flow.phase === 'reauth-code'
            ? 'ui.settings.adminTwoFactorCurrentCodeHelp'
            : 'ui.settings.adminTwoFactorDestinationCodeHelp',
        )}
      </p>
      <p className='text-sm text-slate-600'>{hint}</p>
      <AdminLabel htmlFor='admin-two-factor-code'>
        {t('ui.auth.codeLabel')}
      </AdminLabel>
      <AdminInput
        id='admin-two-factor-code'
        value={flow.code}
        onChange={(event) => flow.setCode(event.target.value)}
        onKeyDown={(event) => submitOnEnter(event, flow.submitCode)}
        autoComplete='one-time-code'
        disabled={flow.busy}
      />
      <ConfirmActions
        busy={flow.busy}
        disabled={flow.code === ''}
        onSubmit={() => void flow.submitCode()}
        onCancel={flow.cancel}
      />
    </div>
  );
}

/** 新しい認証アプリの QR とコード */
function EnrollmentStep({
  flow,
}: {
  flow: ReturnType<typeof useAdminLoginSettingsConfirmFlow>;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-3'>
      <p className='text-sm text-slate-600'>
        {t('ui.settings.adminTwoFactorEnrollmentHelp')}
      </p>
      <AdminAuthenticationMaterial
        qrSvg={flow.qrSvg}
        manualKey={flow.manualKey}
      />
      <CodeStep flow={flow} />
    </div>
  );
}

/** 一度だけのリカバリーコード */
function RecoveryStep({
  flow,
}: {
  flow: ReturnType<typeof useAdminLoginSettingsConfirmFlow>;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='space-y-3'>
      <p className='text-sm text-slate-600'>
        {t('ui.settings.adminTwoFactorRecoveryHelp')}
      </p>
      <AdminAuthenticationMaterial recoveryCodes={flow.recoveryCodes} />
      <div className='flex flex-wrap gap-2'>
        <AdminButton
          type='button'
          disabled={flow.busy}
          onClick={() => void flow.acknowledge()}
        >
          {t('ui.settings.adminTwoFactorAcknowledge')}
        </AdminButton>
        <AdminButton type='button' variant='secondary' onClick={flow.cancel}>
          {t('ui.settings.adminTwoFactorCancel')}
        </AdminButton>
      </div>
    </div>
  );
}

/** 続ける、キャンセル */
function ConfirmActions({
  busy,
  disabled,
  onSubmit,
  onCancel,
}: {
  busy: boolean;
  disabled: boolean;
  onSubmit: () => void;
  onCancel: () => void;
}) {
  const { t } = useAdminI18n();

  return (
    <div className='flex flex-wrap gap-2'>
      <AdminButton type='button' disabled={busy || disabled} onClick={onSubmit}>
        {t('ui.settings.adminTwoFactorContinue')}
      </AdminButton>
      <AdminButton type='button' variant='secondary' onClick={onCancel}>
        {t('ui.settings.adminTwoFactorCancel')}
      </AdminButton>
    </div>
  );
}

/**
 * 外側の設定フォームが Enter で保存されないようにする
 *
 * @param event キー入力
 * @param submit この段階の送信
 */
function submitOnEnter(
  event: KeyboardEvent<HTMLInputElement>,
  submit: () => Promise<void>,
) {
  if (event.key !== 'Enter') {
    return;
  }
  event.preventDefault();
  void submit();
}
