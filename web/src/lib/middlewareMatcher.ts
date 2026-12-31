/**
 * Next middleware matcher の除外第1セグメント（プロキシ／内部）
 *
 * 前方一致ではなく、セグメント境界（直後が `/` または終端）で除外する
 */
export const MIDDLEWARE_EXCLUDED_FIRST_SEGMENTS = [
  'api',
  'sanctum',
  'storage',
  '_next',
  'mcp',
] as const;

/**
 * `proxy.ts` の `config.matcher` と同じ文字列（Next は静的リテラル必須のため二重定義）
 *
 * 変更したら `web/src/proxy.ts` の matcher も同じ文字列に揃える
 */
export const MIDDLEWARE_MATCHER =
  '/((?!api(?:/|$)|sanctum(?:/|$)|storage(?:/|$)|_next(?:/|$)|mcp(?:/|$)).*)';

/**
 * matcher パターン（テスト・照合用。実行時の `config.matcher` には使わない）
 */
export function middlewareMatcherPattern(): string {
  return MIDDLEWARE_MATCHER;
}

/**
 * matcher と同じ規則で、middleware がこの pathname を処理するか
 *
 * @param pathname URL pathname（クエリ無し）
 */
export function shouldRunMiddlewareForPath(pathname: string): boolean {
  const normalized =
    pathname === '' || pathname.startsWith('/') ? pathname : `/${pathname}`;
  const pattern = new RegExp(`^${MIDDLEWARE_MATCHER}$`);

  return pattern.test(normalized);
}
