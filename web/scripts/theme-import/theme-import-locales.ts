/**
 * テーマ取込 manifest の必須 locale（製品同梱 public.php と同型）
 */
import {
  THEME_IMPORT_FALLBACK_LOCALE,
  isValidThemeImportLocaleTag,
} from '@/lib/themeImportLocales';
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const PUBLIC_DICTIONARY_FILE = 'public.php';
/** web コンテナが core/lang を read-only マウントするパス */
const DOCKER_WEB_CORE_LANG_MOUNT = '/core-lang';
/** core コンテナ（Laravel ルート）の lang ディレクトリ */
const DOCKER_CORE_LANG_DIRECTORY = '/var/www/html/lang';

export { isValidThemeImportLocaleTag };

/**
 * web パッケージルート（web/scripts/theme-import から 2 階上）
 */
function resolveWebRootFromScripts(): string | null {
  const moduleDir = import.meta.dirname;
  if (typeof moduleDir !== 'string') {
    return null;
  }

  return resolve(moduleDir, '../..');
}

/**
 * public.php をスキャンする lang ディレクトリを解決する
 *
 * 取込 CLI は core コンテナから web 配下で実行されるため、
 * web から 3 階上の repo 推定だけでは core/lang に届かない
 */
function resolvePublicLangDirectory(): string | null {
  const webRoot = resolveWebRootFromScripts();
  if (webRoot !== null) {
    const monorepoCoreLang = join(resolve(webRoot, '..'), 'core', 'lang');
    if (existsSync(monorepoCoreLang)) {
      return monorepoCoreLang;
    }
  }

  if (existsSync(DOCKER_CORE_LANG_DIRECTORY)) {
    return DOCKER_CORE_LANG_DIRECTORY;
  }

  if (existsSync(DOCKER_WEB_CORE_LANG_MOUNT)) {
    return DOCKER_WEB_CORE_LANG_MOUNT;
  }

  return null;
}

/**
 * core/lang/{locale}/public.php が存在する locale 一覧
 *
 * @return list<string>
 */
export function discoverThemeImportRequiredLocales(): string[] {
  const langDir = resolvePublicLangDirectory();
  if (langDir === null) {
    return [THEME_IMPORT_FALLBACK_LOCALE];
  }

  const codes: string[] = [];
  for (const entry of readdirSync(langDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      continue;
    }

    const code = entry.name;
    const dictPath = join(langDir, code, PUBLIC_DICTIONARY_FILE);
    if (existsSync(dictPath) && isValidThemeImportLocaleTag(code)) {
      codes.push(code);
    }
  }

  codes.sort();

  return codes.length > 0 ? codes : [THEME_IMPORT_FALLBACK_LOCALE];
}
