import 'server-only';

import { fetchSession } from '@/lib/auth';
import {
  createServerPublicTranslate,
  fetchPublicI18n,
} from '@/lib/publicI18nServer';
import DOMPurify from 'isomorphic-dompurify';

import { localizePublicHtmlHrefs } from './localizePublicHtmlHrefs';
import { rewriteMemberGuestAuthLinksInHtml } from './rewriteMemberGuestAuthLinks';
import {
  HTML_PURIFY_CONFIG,
  normalizeEscapedHtmlSource,
  postProcessSanitizedHtml,
} from './sanitize.shared';

/**
 * 会員ログイン済みなら本文中のログイン／会員登録リンクをマイページへ差し替える
 *
 * @param html サニタイズ済み HTML
 */
async function applyMemberGuestAuthLinkRewrite(html: string): Promise<string> {
  if (
    html === '' ||
    (!html.includes('/member/login') && !html.includes('/member/register'))
  ) {
    return html;
  }

  const session = await fetchSession();
  if (session.user === null || session.user.canAccessBackend) {
    return html;
  }

  const publicI18n = await fetchPublicI18n();
  const t = createServerPublicTranslate(publicI18n);

  return rewriteMemberGuestAuthLinksInHtml(html, t('ui.member.nav.myPage'));
}

/**
 * 公開本文の同一サイトアンカーへ訪問者 locale を付ける
 *
 * @param html サニタイズ済み HTML（会員ゲスト差し替え後）
 */
async function applyPublicHtmlLocaleHrefs(html: string): Promise<string> {
  if (html === '' || !html.includes('href')) {
    return html;
  }

  const publicI18n = await fetchPublicI18n();

  return localizePublicHtmlHrefs(html, publicI18n);
}

/**
 * リッチテキスト HTML をサニタイズして返す（Server Component / API 用）
 *
 * 公開本文では、会員ログイン済みのときログイン／会員登録アンカーをマイページへ差し替える
 * 同一サイトの <a href> には訪問者 locale を付ける（主言語は無印）
 */
export async function sanitizeHtml(
  html: string | null | undefined,
): Promise<string> {
  if (!html) {
    return '';
  }

  const purified = DOMPurify.sanitize(
    normalizeEscapedHtmlSource(html),
    HTML_PURIFY_CONFIG,
  );
  const filtered = postProcessSanitizedHtml(purified);
  const rewritten = await applyMemberGuestAuthLinkRewrite(filtered);

  return applyPublicHtmlLocaleHrefs(rewritten);
}
