import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';

/**
 * 管理フォーム共通のエラー/情報バナー。
 * auth 共通の AuthFormAlerts と同形だが、admin ロケールのラベルを出すため
 * AdminAlertBanner を使う。会員/公開フォームは AuthFormAlerts を使う。
 */
export function AdminFormAlerts({
  banner,
  tone = 'error',
}: {
  banner: string | null;
  tone?: 'error' | 'warning' | 'info';
}) {
  if (!banner) {
    return null;
  }
  return (
    <div className='mb-2'>
      <AdminAlertBanner tone={tone} message={banner} />
    </div>
  );
}
