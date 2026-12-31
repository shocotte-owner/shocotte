/**
 * サーバ側 redirect 用の公開 path（訪問者 locale 付き）
 */
import 'server-only';

import { localizedSafePublicPath } from '@/lib/localizedSafePublicPath';
import { fetchPublicI18n } from '@/lib/publicI18nServer';

/**
 * 無印の同一サイト path を、いまの訪問者 locale 付きにする
 *
 * @param barePath 保存された無印 path（query 可）
 */
export async function publicRedirectHref(barePath: string): Promise<string> {
  return localizedSafePublicPath(barePath, await fetchPublicI18n());
}
