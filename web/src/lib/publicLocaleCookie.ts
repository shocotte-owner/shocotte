/** 訪問者 locale Cookie 名（Core の PublicLocaleCookie::Visitor と同値） */
export const PUBLIC_LOCALE_COOKIE_NAME = 'shocotte_public_locale';

/** Web→Core の訪問者 locale ヘッダ（Core `PublicLocaleHeader::Visitor` と同値） */
export const PUBLIC_LOCALE_HEADER_NAME = 'X-Shocotte-Public-Locale';

/** 訪問者 locale Cookie の有効期間（秒） */
export const PUBLIC_LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/**
 * 訪問者 locale を cookie から読む（未設定時は null）
 */
export function readPublicLocaleCookie(): string | null {
  if (typeof document === 'undefined') {
    return null;
  }

  const match = document.cookie.match(
    new RegExp(`(^|;\\s*)${PUBLIC_LOCALE_COOKIE_NAME}=([^;]*)`),
  );
  const value = match?.[2]?.trim();

  return value === '' ? null : (value ?? null);
}

/**
 * 訪問者 locale を cookie に保存する
 */
export function writePublicLocaleCookie(locale: string): void {
  if (typeof document === 'undefined') {
    return;
  }

  const trimmed = locale.trim();
  if (trimmed === '') {
    return;
  }

  document.cookie = `${PUBLIC_LOCALE_COOKIE_NAME}=${encodeURIComponent(trimmed)}; path=/; max-age=${PUBLIC_LOCALE_COOKIE_MAX_AGE_SECONDS}; samesite=lax`;
}
