import { MemberEmailVerificationPending } from '@/components/site/MemberEmailVerificationPending';
import { usePublicI18n } from '@/hooks/usePublicI18n';
import { attachBrowserEcGuestOrder } from '@/lib/browserClient/ecOrder';
import { useEffect } from 'react';

/**
 * 確認メール待ち（確認後に完了画面へ戻ると紐付け）
 *
 * @param email      登録メール
 * @param onAttached 紐付け成功時
 */
export function EcOrderCompleteGuestRegisterPending({
  email,
  onAttached,
}: {
  email: string;
  onAttached: () => void;
}) {
  const { t } = usePublicI18n();

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const result = await attachBrowserEcGuestOrder();
        if (!cancelled && result.attached) {
          onAttached();
        }
      } catch {
        // 未ログイン／未確認は想定どおり。案内を残す
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [onAttached]);

  return (
    <MemberEmailVerificationPending
      email={email}
      title={t('ui.ec.guestRegisterHeading')}
      pendingMessage={t('ui.ec.guestRegisterVerificationPending')}
      titleAs='h2'
      titleClassName='text-lg font-semibold'
      className='space-y-4 rounded border border-border px-4 py-4'
      loginLinkClassName='text-sm'
      loginRedirect='/shop/order-complete'
    />
  );
}
