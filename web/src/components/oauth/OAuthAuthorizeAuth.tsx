import { AdminFormAlerts } from '@/components/admin/AdminFormAlerts';
import { AdminButton } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { logout } from '@/lib/browserClient';
import { useState } from 'react';

/** 会員セッション中のブロック（接続拒否） */
export function OAuthMemberBlocked({ memberName }: { memberName?: string }) {
  const { t } = useAdminI18n();
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  /** 会員セッションを終了する */
  async function handleMemberLogout() {
    setLogoutBusy(true);
    try {
      await logout();
      window.location.reload();
    } catch (err) {
      setBanner(
        err instanceof Error ? err.message : t('ui.errors.logoutFailed'),
      );
      setLogoutBusy(false);
    }
  }

  return (
    <div className='space-y-4'>
      <AdminFormAlerts
        banner={t('ui.oauth.memberBlocked', {
          name: memberName ?? t('ui.auth.memberNameFallback'),
        })}
        tone='info'
      />
      {banner && <AdminFormAlerts banner={banner} />}
      <AdminButton
        type='button'
        className='w-full'
        disabled={logoutBusy}
        onClick={() => void handleMemberLogout()}
      >
        {logoutBusy ? t('ui.auth.memberLoggingOut') : t('ui.auth.memberLogout')}
      </AdminButton>
    </div>
  );
}
