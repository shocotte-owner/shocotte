import { resolvePublicBundledTranslations } from '@/lib/publicI18nBundled';
import { translatePublic } from '@/lib/publicI18nHelpers';

/** 部品サンプルから日付形が読めないときの表示パターン（ISO 日付） */
export const FALLBACK_PUBLISHED_DATE_PATTERN = 'YYYY-MM-DD';

/** 公開同梱辞書の記事公開日パターンキー */
export const PUBLIC_PUBLISHED_DATE_FORMAT_KEY = 'ui.dateFormats.published';

/** 公開日パターン（単一 string または locale マップの上書き） */
export type PublishedDatePatterns = string | Readonly<Record<string, string>>;

/** 公開日パターン解決のオプション */
export type ResolvePublishedDatePatternOptions = {
  fallbackLocale?: string;
  primaryLocale?: string;
};

/**
 * 公開同梱辞書から記事公開日の表示パターンを取る
 *
 * @param locale 公開サイトの locale
 * @param fallbackLocale 公開フォールバック locale
 */
export function productPublishedDatePatternForLocale(
  locale: string | undefined,
  fallbackLocale?: string,
): string {
  const fromLocale = readPublishedPatternFromBundled(locale);
  if (fromLocale !== undefined) {
    return fromLocale;
  }

  const fromFallback = readPublishedPatternFromBundled(fallbackLocale);
  if (fromFallback !== undefined) {
    return fromFallback;
  }

  return FALLBACK_PUBLISHED_DATE_PATTERN;
}

/**
 * 主言語のパターンを載せ、他 locale は同梱辞書の値で埋めたマップを返す
 *
 * @param primaryPattern 主言語（またはサンプル）のパターン
 * @param primaryLocale 主言語コード
 * @param localeCodes 埋める locale 一覧（同梱があるもの）
 */
export function publishedDatePatternsWithDefaults(
  primaryPattern: string,
  primaryLocale: string = 'ja',
  localeCodes: readonly string[] = ['ja', 'en'],
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const code of localeCodes) {
    map[code] = productPublishedDatePatternForLocale(code);
  }
  map[primaryLocale] = primaryPattern;

  return map;
}

/**
 * 表示に使う公開日パターン文字列を決める
 *
 * patterns 省略時は同梱辞書。string / Record は呼び出し側の上書き。
 *
 * @param patterns 単一パターンまたは locale マップ（省略＝同梱辞書）
 * @param locale 公開サイトの locale
 * @param options 公開フォールバック／主言語
 */
export function resolvePublishedDatePattern(
  patterns: PublishedDatePatterns | undefined,
  locale?: string,
  options?: ResolvePublishedDatePatternOptions,
): string {
  const productFallback = options?.fallbackLocale ?? options?.primaryLocale;
  const fromOverride = resolveOverridePublishedDatePattern(
    patterns,
    locale,
    options,
  );
  if (fromOverride !== undefined) {
    return fromOverride;
  }

  return productPublishedDatePatternForLocale(locale, productFallback);
}

/**
 * 呼び出し側の上書きからパターンを取る（無い／空なら undefined）
 *
 * @param patterns 上書き（省略可）
 * @param locale 公開サイトの locale
 * @param options 公開フォールバック／主言語
 */
function resolveOverridePublishedDatePattern(
  patterns: PublishedDatePatterns | undefined,
  locale?: string,
  options?: ResolvePublishedDatePatternOptions,
): string | undefined {
  if (patterns === undefined) {
    return undefined;
  }

  if (typeof patterns === 'string') {
    return patterns === '' ? FALLBACK_PUBLISHED_DATE_PATTERN : patterns;
  }

  return pickNonEmpty(
    patterns,
    locale,
    options?.fallbackLocale,
    options?.primaryLocale,
  );
}

/**
 * 公開日をパターンに合わせて整形する
 *
 * patterns を省略すると同梱辞書の `ui.dateFormats.published` を使う。
 * 単一 string / Record は呼び出し側の上書き。
 *
 * @param iso API の ISO 日時。空なら空文字
 * @param patterns 上書きパターン（省略可）
 * @param locale 公開サイトの locale
 * @param options 公開フォールバック／主言語
 */
export function formatPublishedDate(
  iso: string | null | undefined,
  patterns?: PublishedDatePatterns,
  locale?: string,
  options?: ResolvePublishedDatePatternOptions,
): string {
  if (!iso) {
    return '';
  }

  const matched = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!matched) {
    return '';
  }

  const pattern = resolvePublishedDatePattern(patterns, locale, options);

  return applyPublishedDatePattern(matched[1], matched[2], matched[3], pattern);
}

/**
 * 同梱辞書から published パターンを読む（キー欠落は undefined）
 *
 * @param locale locale コード
 */
function readPublishedPatternFromBundled(
  locale: string | undefined,
): string | undefined {
  if (locale === undefined || locale === '') {
    return undefined;
  }

  const resolved = translatePublic(
    resolvePublicBundledTranslations(locale),
    PUBLIC_PUBLISHED_DATE_FORMAT_KEY,
  );
  if (resolved === PUBLIC_PUBLISHED_DATE_FORMAT_KEY || resolved.trim() === '') {
    return undefined;
  }

  return resolved;
}

/**
 * locale マップから非空パターンを優先順で取る
 *
 * @param map locale マップ
 * @param keys 優先順の locale コード
 */
function pickNonEmpty(
  map: Readonly<Record<string, string>>,
  ...keys: Array<string | undefined>
): string | undefined {
  for (const key of keys) {
    if (key === undefined || key === '') {
      continue;
    }
    const value = map[key];
    if (typeof value === 'string' && value !== '') {
      return value;
    }
  }

  return undefined;
}

/**
 * 年月日をパターンへ埋め込む
 *
 * @param year 4 桁年
 * @param month 2 桁月
 * @param day 2 桁日
 * @param pattern 表示パターン
 */
function applyPublishedDatePattern(
  year: string,
  month: string,
  day: string,
  pattern: string,
): string {
  const monthNum = String(Number(month));
  const dayNum = String(Number(day));

  return pattern
    .replaceAll('YYYY', year)
    .replaceAll('MM', month)
    .replaceAll('DD', day)
    .replaceAll('M', monthNum)
    .replaceAll('D', dayNum);
}
