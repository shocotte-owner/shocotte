/** 会員ゲスト専用パス（ログイン・会員登録） */
const MEMBER_GUEST_AUTH_PATHS = new Set(['/member/login', '/member/register']);

/**
 * href から pathname を取り出す（クエリ・ハッシュ・末尾スラッシュを除く）
 *
 * @param href アンカーの href
 */
function pathnameFromHref(href: string): string | null {
  const trimmed = href.trim();
  if (
    trimmed === '' ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:')
  ) {
    return null;
  }

  try {
    const pathOnly = /^https?:\/\//i.test(trimmed)
      ? new URL(trimmed).pathname
      : (trimmed.split(/[?#]/, 1)[0] ?? '');
    const normalized = pathOnly.replace(/\/+$/, '');

    return normalized === '' ? '/' : normalized;
  } catch {
    return null;
  }
}

/**
 * テキストを HTML テキストノード用にエスケープする
 *
 * @param text 表示文言
 */
function escapeHtmlText(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * ログイン／会員登録へのリンクか
 *
 * @param href アンカーの href
 */
export function isMemberGuestAuthHref(
  href: string | null | undefined,
): boolean {
  if (!href) {
    return false;
  }

  const path = pathnameFromHref(href);

  return path !== null && MEMBER_GUEST_AUTH_PATHS.has(path);
}

/**
 * 公開 HTML 内のログイン／会員登録アンカーをマイページへ差し替える
 *
 * ログイン済み表示用。未ログイン時は呼ばない。ナビ・フッタ列は対象外（本文 HTML のみ）
 *
 * @param html サニタイズ済み HTML
 * @param accountLabel 差し替え後のリンク文言（例: マイページ）
 * @param accountHref 差し替え先（既定 `/member/account`）
 */
export function rewriteMemberGuestAuthLinksInHtml(
  html: string,
  accountLabel: string,
  accountHref = '/member/account',
): string {
  if (
    html === '' ||
    (!html.includes('/member/login') && !html.includes('/member/register'))
  ) {
    return html;
  }

  const escapedLabel = escapeHtmlText(accountLabel);

  return html.replace(
    /<a\b([^>]*)>([\s\S]*?)<\/a>/gi,
    (match, rawAttrs: string) => {
      const hrefMatch = /\bhref\s*=\s*(['"])(.*?)\1/i.exec(rawAttrs);
      if (!hrefMatch || !isMemberGuestAuthHref(hrefMatch[2])) {
        return match;
      }

      const newAttrs = rawAttrs.replace(
        /\bhref\s*=\s*(['"])(.*?)\1/i,
        `href=$1${accountHref}$1`,
      );

      return `<a${newAttrs}>${escapedLabel}</a>`;
    },
  );
}
