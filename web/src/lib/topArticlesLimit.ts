/** TOP articles セクションの表示件数（Core TopArticlesLimit と揃える） */
export const TOP_ARTICLES_LIMIT_DEFAULT = 20;

/** 最小件数 */
export const TOP_ARTICLES_LIMIT_MIN = 1;

/** 最大件数 */
export const TOP_ARTICLES_LIMIT_MAX = 100;

/**
 * 範囲内の件数か
 *
 * @param value 件数
 */
export function isTopArticlesLimitInRange(value: number): boolean {
  return (
    Number.isInteger(value) &&
    value >= TOP_ARTICLES_LIMIT_MIN &&
    value <= TOP_ARTICLES_LIMIT_MAX
  );
}

/**
 * Wire / 下書きの件数を範囲内へ正規化する（不正は既定）
 *
 * @param value 生の件数
 */
export function normalizeTopArticlesLimit(value: unknown): number {
  if (typeof value === 'number' && isTopArticlesLimitInRange(value)) {
    return value;
  }

  if (typeof value === 'string' && /^\d+$/.test(value)) {
    const parsed = Number.parseInt(value, 10);
    if (isTopArticlesLimitInRange(parsed)) {
      return parsed;
    }
  }

  return TOP_ARTICLES_LIMIT_DEFAULT;
}

/**
 * articles セクション列から取得件数を決める（複数時は最大）
 *
 * @param limits 各 articles の limit
 */
export function resolveTopArticlesDisplayLimit(
  limits: readonly number[],
): number {
  if (limits.length === 0) {
    return TOP_ARTICLES_LIMIT_DEFAULT;
  }

  return Math.max(...limits.map((limit) => normalizeTopArticlesLimit(limit)));
}
