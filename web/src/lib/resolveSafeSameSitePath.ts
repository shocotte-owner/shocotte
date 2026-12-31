/**
 * オープンリダイレクトを防ぐ同一サイト内パスの解決
 */

const FALLBACK_PATH = '/';
const SAFE_ORIGIN = 'https://shocotte.invalid';

/**
 * 制御文字とバックスラッシュを含むか
 *
 * @param value 判定する文字列
 */
function hasUnsafeCharacters(value: string): boolean {
  return /[\u0000-\u001F\u007F\\]/.test(value);
}

/**
 * 先頭が単一 `/` の相対パスか（プロトコル相対 `//` は不可）
 *
 * @param value 判定する文字列
 */
function isAbsoluteSlashPath(value: string): boolean {
  return value.startsWith('/') && !value.startsWith('//');
}

/**
 * `?` / `#` より前のパス部分
 *
 * @param value `/` 始まりの候補
 */
function pathBeforeQueryOrHash(value: string): string {
  const offset = value.search(/[?#]/);

  return offset === -1 ? value : value.slice(0, offset);
}

/**
 * 先頭 `/` の直後がエンコードされた `/` または `\` か（`%2f` / `%5c` と `%25` 重ね）
 *
 * @param path クエリ・ハッシュを除いたパス
 */
function hasObfuscatedLeadingSlash(path: string): boolean {
  return /^\/%(?:25)*(?:2f|5c)/i.test(path);
}

/**
 * `%` のあとに 2 桁 hex が無い（`%25` は合法）
 *
 * @param value 判定する文字列
 */
function hasMalformedPercentEncoding(value: string): boolean {
  return /%(?![0-9A-Fa-f]{2})/.test(value);
}

/**
 * ダミー origin 上で同一サイトのパスとして解釈できるか
 *
 * @param value `/` 始まりの候補
 */
function toSameOriginLocation(value: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(value, SAFE_ORIGIN);
  } catch {
    return null;
  }
  if (parsed.origin !== SAFE_ORIGIN || parsed.username !== '') {
    return null;
  }
  const location = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  if (!isAbsoluteSlashPath(location) || hasUnsafeCharacters(location)) {
    return null;
  }

  return location;
}

/**
 * ログイン後リダイレクトなど、同一サイト内のパスだけを返す
 *
 * `/` 始まりのパス・クエリ・ハッシュのみ許可。スキーム付き・プロトコル相対・
 * バックスラッシュ・制御文字・先頭のエンコードされた区切りは `/` に落とす。
 * クエリ内の正当な `%25` は解かない
 *
 * @param raw クエリ値など。null / 空は `/`
 */
export function resolveSafeSameSitePath(
  raw: string | null | undefined,
): string {
  if (raw == null) {
    return FALLBACK_PATH;
  }
  const trimmed = raw.trim();
  if (trimmed === '') {
    return FALLBACK_PATH;
  }
  if (hasUnsafeCharacters(trimmed) || !isAbsoluteSlashPath(trimmed)) {
    return FALLBACK_PATH;
  }
  if (hasMalformedPercentEncoding(trimmed)) {
    return FALLBACK_PATH;
  }
  if (hasObfuscatedLeadingSlash(pathBeforeQueryOrHash(trimmed))) {
    return FALLBACK_PATH;
  }

  return toSameOriginLocation(trimmed) ?? FALLBACK_PATH;
}
