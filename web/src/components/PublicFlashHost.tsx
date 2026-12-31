'use client';

import { useStoredFlashBanner } from '@/hooks/useStoredFlashBanner';
import {
  PUBLIC_AUTH_FLASH_EVENT,
  readAndClearPublicAuthFlash,
} from '@/lib/publicAuthFlash';
import { AlertBanner } from './AlertBanner';

/** 公開サイト用 flash トースト（ログアウト成功等） */
export function PublicFlashHost() {
  const { flash, dismiss } = useStoredFlashBanner(
    readAndClearPublicAuthFlash,
    PUBLIC_AUTH_FLASH_EVENT,
  );

  if (!flash) {
    return null;
  }

  return (
    <div className='fixed top-4 right-4 z-50 max-w-sm'>
      <AlertBanner
        tone={flash.tone}
        message={flash.message}
        onDismiss={dismiss}
      />
    </div>
  );
}
