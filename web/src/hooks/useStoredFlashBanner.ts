'use client';

import { useEffect, useState } from 'react';

/** sessionStorage 由来 flash の表示内容 */
export type StoredFlashBanner = {
  message: string;
  tone: 'success' | 'error';
  at?: string;
};

/** flash 自動クローズの既定時間（ms） */
export const FLASH_AUTO_DISMISS_MS = 6000;

/**
 * sessionStorage + カスタムイベント経由の flash を読み込み、一定時間で自動クローズ
 */
export function useStoredFlashBanner(
  readAndClear: () => {
    message: string;
    tone?: 'success' | 'error';
    at?: string;
  } | null,
  eventName: string,
  autoDismissMs = FLASH_AUTO_DISMISS_MS,
) {
  const [flash, setFlash] = useState<StoredFlashBanner | null>(null);

  useEffect(() => {
    /** flash メッセージを読み込んで表示する */
    function show() {
      const payload = readAndClear();
      if (payload) {
        setFlash({
          message: payload.message,
          tone: payload.tone === 'error' ? 'error' : 'success',
          at: payload.at,
        });
      }
    }
    show();
    window.addEventListener(eventName, show);
    return () => window.removeEventListener(eventName, show);
  }, [readAndClear, eventName]);

  useEffect(() => {
    if (!flash) {
      return;
    }
    const timer = window.setTimeout(() => setFlash(null), autoDismissMs);
    return () => window.clearTimeout(timer);
  }, [flash, autoDismissMs]);

  /** flash を手動で閉じる */
  function dismiss() {
    setFlash(null);
  }

  return { flash, dismiss };
}
