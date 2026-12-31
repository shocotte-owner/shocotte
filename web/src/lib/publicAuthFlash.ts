/** 公開認証 flash 用 sessionStorage キー */
export const PUBLIC_AUTH_FLASH_STORAGE_KEY = 'shocotte_public_auth_flash';
/** 公開認証 flash 更新イベント名 */
export const PUBLIC_AUTH_FLASH_EVENT = 'shocotte-public-auth-flash';

/** 公開認証 flash のメッセージとトーン */
export type PublicAuthFlashPayload = {
  message: string;
  tone?: 'success' | 'error';
};

/**
 * sessionStorage から公開認証 flash を読み取りクリア
 */
export function readAndClearPublicAuthFlash(): PublicAuthFlashPayload | null {
  if (typeof sessionStorage === 'undefined') {
    return null;
  }
  try {
    const raw = sessionStorage.getItem(PUBLIC_AUTH_FLASH_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    sessionStorage.removeItem(PUBLIC_AUTH_FLASH_STORAGE_KEY);
    const parsed = JSON.parse(raw) as PublicAuthFlashPayload;
    if (typeof parsed?.message === 'string' && parsed.message.trim() !== '') {
      return { message: parsed.message.trim(), tone: parsed.tone ?? 'success' };
    }
  } catch {
    sessionStorage.removeItem(PUBLIC_AUTH_FLASH_STORAGE_KEY);
  }
  return null;
}

/**
 * 公開認証 flash を sessionStorage に保存
 */
export function storePublicAuthFlashMessage(
  message: string,
  tone: 'success' | 'error' = 'success',
): void {
  if (typeof sessionStorage === 'undefined' || typeof window === 'undefined') {
    return;
  }
  try {
    sessionStorage.setItem(
      PUBLIC_AUTH_FLASH_STORAGE_KEY,
      JSON.stringify({ message, tone }),
    );
    window.dispatchEvent(new Event(PUBLIC_AUTH_FLASH_EVENT));
  } catch {
    /* 保存不可環境は無視 */
  }
}
