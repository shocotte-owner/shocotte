import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  useStoredFlashBanner,
  type StoredFlashBanner,
} from '@/hooks/useStoredFlashBanner';
import { ADMIN_FLASH_EVENT, readAndClearAdminFlash } from '@/lib/adminFlash';
import { useEffect, useState } from 'react';

/** in/out アニメーションの長さ（ms） */
const ANIM_MS = 200;

/**
 * 管理画面用 flash popup（保存/削除成功等）。
 * 画面上部・中央に固定表示し、上から in / 上へ out するアニメーション付き。
 * fixed 配置なので本文レイアウトを押し下げない。
 */
export function AdminFlash() {
  const { formatDateTime } = useAdminI18n();
  const { flash, dismiss } = useStoredFlashBanner(
    readAndClearAdminFlash,
    ADMIN_FLASH_EVENT,
  );
  // exit アニメーションのため、flash が消えても一定時間は内容を保持
  const [rendered, setRendered] = useState<StoredFlashBanner | null>(flash);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (flash) {
      setRendered(flash);
      // 初期状態(-translate-y/opacity-0)を 1 度描画させてから enter へ
      let inner = 0;
      const outer = requestAnimationFrame(() => {
        inner = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(outer);
        cancelAnimationFrame(inner);
      };
    }
    setVisible(false);
    const timer = window.setTimeout(() => setRendered(null), ANIM_MS);
    return () => window.clearTimeout(timer);
  }, [flash]);

  if (!rendered) {
    return null;
  }

  return (
    <div className='pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4'>
      <div
        className={`pointer-events-auto w-full max-w-sm overflow-hidden rounded-xl shadow-2xl ring-1 ring-black/5 transition-all duration-200 ease-out motion-reduce:transition-none ${
          visible ? 'translate-y-0 opacity-100' : '-translate-y-8 opacity-0'
        }`}
      >
        <AdminAlertBanner
          tone={rendered.tone}
          message={rendered.message}
          detail={rendered.at ? formatDateTime(rendered.at) : undefined}
          onDismiss={dismiss}
        />
      </div>
    </div>
  );
}
