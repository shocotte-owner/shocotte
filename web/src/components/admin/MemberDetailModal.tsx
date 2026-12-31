import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { MemberDetailProfile } from '@/components/admin/MemberDetailProfile';
import { MemberLoginHistoryPanel } from '@/components/admin/MemberLoginHistoryPanel';
import { useMemberDetailDialogFrame } from '@/components/admin/useMemberDetailDialogFrame';
import { useMemberDetailState } from '@/components/admin/useMemberDetailState';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import type { UserRow } from '@/hooks/useUsersPageState';

/** 会員詳細モーダル */
export function MemberDetailModal({
  user,
  open,
  onClose,
  onVerified,
}: {
  user: UserRow | null;
  open: boolean;
  onClose: () => void;
  onVerified?: () => void;
}) {
  const { t } = useAdminI18n();
  const { detail, withdrawn, canVerify, verification } = useMemberDetailState({
    open,
    user,
    onVerified,
  });
  const closeRef = useMemberDetailDialogFrame(
    open,
    onClose,
    verification.confirmOpen,
  );

  if (!open || user === null || detail === null) {
    return null;
  }

  return (
    <>
      <div
        className='fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4'
        role='presentation'
        onClick={verification.confirmOpen ? undefined : onClose}
      >
        <div
          role='dialog'
          aria-modal='true'
          aria-labelledby='member-detail-title'
          className='flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg bg-white shadow-lg'
          onClick={(e) => e.stopPropagation()}
        >
          <div className='flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:px-6'>
            <h2
              id='member-detail-title'
              className='text-lg font-bold text-slate-900'
            >
              {t('ui.users.memberDetailTitle')}
            </h2>
            <button
              ref={closeRef}
              type='button'
              onClick={onClose}
              disabled={verification.confirmOpen}
              className='rounded border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50'
            >
              {t('ui.common.close')}
            </button>
          </div>

          <div className='space-y-6 overflow-y-auto px-4 py-4 sm:px-6'>
            <MemberDetailProfile
              detail={detail}
              withdrawn={withdrawn}
              canVerify={canVerify}
              verificationBusy={verification.busy}
              onVerify={verification.open}
            />
            {verification.error ? (
              <AdminAlertBanner tone='error' message={verification.error} />
            ) : null}
            <section className='space-y-3'>
              <h3 className='text-sm font-semibold text-slate-900'>
                {t('ui.users.loginHistory')}
              </h3>
              <MemberLoginHistoryPanel userId={user.id} />
            </section>
          </div>
        </div>
      </div>
      <ConfirmDialog
        open={verification.confirmOpen}
        title={t('ui.users.verifyEmailConfirmTitle')}
        message={t('ui.users.verifyEmailConfirmMessage', {
          email: detail.email,
        })}
        confirmLabel={t('ui.users.verifyEmailManually')}
        cancelLabel={t('ui.common.cancel')}
        busyLabel={t('ui.common.processing')}
        tone='primary'
        busy={verification.busy}
        onConfirm={() => void verification.confirm()}
        onCancel={verification.cancel}
      />
    </>
  );
}
