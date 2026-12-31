/** 管理 flash 用 sessionStorage キー */
export const ADMIN_FLASH_STORAGE_KEY = 'shocotte_admin_flash';
/** 管理 flash 更新イベント名 */
export const ADMIN_FLASH_EVENT = 'shocotte-admin-flash';

/** 管理 flash のメッセージとトーン */
export type AdminFlashPayload = {
  message: string;
  tone: 'success' | 'error';
  /** 操作時刻（ISO 8601） */
  at?: string;
};

/**
 * sessionStorage から管理 flash を読み取りクリア
 */
export function readAndClearAdminFlash(): AdminFlashPayload | null {
  if (typeof sessionStorage === 'undefined') {
    return null;
  }
  try {
    const raw = sessionStorage.getItem(ADMIN_FLASH_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    sessionStorage.removeItem(ADMIN_FLASH_STORAGE_KEY);
    const parsed = JSON.parse(raw) as AdminFlashPayload;
    if (typeof parsed?.message === 'string' && parsed.message.trim() !== '') {
      return {
        message: parsed.message.trim(),
        tone: parsed.tone === 'error' ? 'error' : 'success',
        at: typeof parsed.at === 'string' ? parsed.at : undefined,
      };
    }
  } catch {
    sessionStorage.removeItem(ADMIN_FLASH_STORAGE_KEY);
  }
  return null;
}

/**
 * 管理 flash を sessionStorage に保存
 */
export function storeAdminFlash(
  message: string,
  tone: 'success' | 'error' = 'success',
): void {
  if (typeof sessionStorage === 'undefined' || typeof window === 'undefined') {
    return;
  }
  try {
    sessionStorage.setItem(
      ADMIN_FLASH_STORAGE_KEY,
      JSON.stringify({ message, tone, at: new Date().toISOString() }),
    );
    window.dispatchEvent(new Event(ADMIN_FLASH_EVENT));
  } catch {
    /* 保存不可環境は無視 */
  }
}
