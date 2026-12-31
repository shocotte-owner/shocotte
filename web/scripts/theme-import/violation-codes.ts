/**
 * テーマ取込リンターの機械可読 violation コード
 */
import { THEME_IMPORT_VIOLATION_PREFIX } from './cli-meta';

export { THEME_IMPORT_VIOLATION_PREFIX };

/** violation ペイロード */
export interface ThemeImportViolationPayload {
  code: string;
  fileName?: string;
  slotId?: string;
  partId?: string;
  bindKey?: string;
  bindHrefKey?: string;
  tokenId?: string;
  mode?: string;
  otherFileName?: string;
  slug?: string;
  fieldLabel?: string;
  locale?: string;
  keyword?: string;
  key?: string;
  extractedHtmlRows?: string;
  manifestHtmlRows?: string;
}

/**
 * 機械可読 violation 行を組み立てる
 *
 * @param code 違反コード（例: list_map.empty_template）
 * @param params 置換パラメータ
 */
export function themeImportViolation(
  code: string,
  params: Omit<ThemeImportViolationPayload, 'code'> = {},
): string {
  const payload: ThemeImportViolationPayload = { code, ...params };

  return `${THEME_IMPORT_VIOLATION_PREFIX}${JSON.stringify(payload)}`;
}

/**
 * violation 行からペイロードをパースする
 *
 * @param line CLI の error 行本文（プレフィックス除去前でも可）
 */
export function parseThemeImportViolation(
  line: string,
): ThemeImportViolationPayload | null {
  const trimmed = line.trim();
  const payloadText = trimmed.startsWith(THEME_IMPORT_VIOLATION_PREFIX)
    ? trimmed.slice(THEME_IMPORT_VIOLATION_PREFIX.length)
    : trimmed;

  if (!payloadText.startsWith('{')) {
    return null;
  }

  try {
    const parsed = JSON.parse(payloadText) as ThemeImportViolationPayload;
    if (typeof parsed.code !== 'string' || parsed.code.trim() === '') {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

/**
 * violation 行が指定コードを含むか
 *
 * @param line violation 行
 * @param code 期待するコード
 */
export function themeImportViolationHasCode(
  line: string,
  code: string,
): boolean {
  const payload = parseThemeImportViolation(line);

  return payload?.code === code;
}
