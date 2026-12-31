import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { UserRow } from '@/hooks/useUsersPageState';
import { adminUserRoleLabel } from '@/lib/adminI18nHelpers';
import { userDisplayName } from '@/lib/userDisplayName';

/** 会員詳細プロフィール */
export function MemberDetailProfile({
  detail,
  withdrawn,
  canVerify,
  verificationBusy,
  onVerify,
}: {
  detail: UserRow;
  withdrawn: boolean;
  canVerify: boolean;
  verificationBusy: boolean;
  onVerify: () => void;
}) {
  const { t } = useAdminI18n();

  return (
    <dl className='space-y-2 text-sm'>
      <div>
        <dt className='text-slate-500'>{t('ui.users.memberId')}</dt>
        <dd className='font-medium tabular-nums text-slate-900'>{detail.id}</dd>
      </div>
      <div>
        <dt className='text-slate-500'>{t('ui.common.name')}</dt>
        <dd className='font-medium text-slate-900'>
          {userDisplayName(detail.name, detail.email)}
        </dd>
      </div>
      <div>
        <dt className='text-slate-500'>{t('ui.common.mail')}</dt>
        <dd className='text-slate-900'>{detail.email}</dd>
      </div>
      <div>
        <dt className='text-slate-500'>{t('ui.common.role')}</dt>
        <dd className='text-slate-900'>{adminUserRoleLabel(t, detail)}</dd>
      </div>
      <div>
        <dt className='text-slate-500'>{t('ui.common.verification')}</dt>
        <dd className='flex flex-wrap items-center gap-2 text-slate-900'>
          <span>
            {detail.emailVerifiedAt
              ? t('ui.common.verified')
              : t('ui.common.unverified')}
          </span>
          {canVerify ? (
            <button
              type='button'
              disabled={verificationBusy}
              onClick={onVerify}
              className='inline-flex items-center rounded border border-blue-600 bg-blue-600 px-2 py-0.5 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50'
            >
              {t('ui.users.verifyEmailManually')}
            </button>
          ) : null}
        </dd>
      </div>
      {withdrawn ? (
        <div>
          <dt className='text-slate-500'>{t('ui.common.withdrawn')}</dt>
          <dd className='text-slate-900'>{t('ui.common.withdrawn')}</dd>
        </div>
      ) : null}
    </dl>
  );
}
