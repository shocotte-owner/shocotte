import { ConfirmDialog } from '@/components/ConfirmDialog';
import { getApiErrorState } from '@/hooks/useAdminList';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { memberWithdraw } from '@/lib/browserClient';
import { localizedSafePublicPath } from '@/lib/localizedSafePublicPath';
import { storePublicAuthFlashMessage } from '@/lib/publicAuthFlash';
import { useState } from 'react';

/** 退会確認セクション */
export function WithdrawSection() {
  const { t, ...i18n } = usePublicI18n();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** 退会処理を実行する */
  async function confirmWithdraw() {
    setBusy(true);
    setError(null);
    try {
      await memberWithdraw();
      storePublicAuthFlashMessage(t('ui.member.flash.withdrawSuccess'));
      window.location.assign(localizedSafePublicPath('/', i18n));
    } catch (err) {
      setError(getApiErrorState(err).banner);
      setBusy(false);
      setConfirmOpen(false);
    }
  }

  return (
    <section className='space-y-3 rounded border border-red-300 p-4'>
      <h2 className='font-semibold text-red-700'>
        {t('ui.member.account.withdrawTitle')}
      </h2>
      <p className='text-sm text-muted'>
        {t('ui.member.account.withdrawDescription')}
      </p>
      {error && <p className='text-sm text-red-600'>{error}</p>}
      <button
        type='button'
        onClick={() => setConfirmOpen(true)}
        className='rounded border border-red-400 px-4 py-2 text-red-700 hover:bg-red-50'
      >
        {t('ui.member.account.withdrawAction')}
      </button>
      <ConfirmDialog
        open={confirmOpen}
        title={t('ui.member.account.withdrawConfirmTitle')}
        message={t('ui.member.account.withdrawConfirmMessage')}
        confirmLabel={t('ui.member.account.withdrawAction')}
        busy={busy}
        onConfirm={() => void confirmWithdraw()}
        onCancel={() => {
          if (!busy) setConfirmOpen(false);
        }}
      />
    </section>
  );
}
