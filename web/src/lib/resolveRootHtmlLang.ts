import { isAdminPathname } from '@/lib/adminPath';
import { resolveShocotteAdminPath } from '@/lib/resolveShocotteAdminPath';

/** ルート `<html lang>` 解決の入力 */
export type ResolveRootHtmlLangInput = {
  /** ブラウザに見える pathname（middleware が載せる値） */
  pathname: string;
  /** 管理第1セグメント（env または既定） */
  adminBase: string;
  /** 公開訪問者 locale（`fetchPublicI18n().locale`） */
  publicLocale: string;
};

/**
 * ルート layout の `<html lang>` を決める
 *
 * 管理配下は常に `ja`（Admin locale と混ぜない）。公開は訪問者 locale
 *
 * @param input pathname・管理ベース・公開 locale
 */
export function resolveRootHtmlLang(input: ResolveRootHtmlLangInput): string {
  const adminBase = resolveShocotteAdminPath(input.adminBase);
  if (isAdminPathname(input.pathname, adminBase)) {
    return 'ja';
  }

  const locale = input.publicLocale.trim();
  return locale !== '' ? locale : 'ja';
}
