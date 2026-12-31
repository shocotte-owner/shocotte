import type { TranslatableFieldMaps, TranslatableWire } from '@/lib/types';
import { match } from 'ts-pattern';

/** 記事の translatable Wire キー（管理 API camelCase） */
export const ARTICLE_TRANSLATABLE_WIRE_KEYS = [
  'title',
  'body',
  'excerpt',
  'metaTitle',
  'metaDescription',
] as const;

/** 固定ページの translatable Wire キー（管理 API camelCase） */
export const PAGE_TRANSLATABLE_WIRE_KEYS = [
  'title',
  'eyebrow',
  'lead',
  'ctaLabel',
  'body',
  'metaTitle',
  'metaDescription',
  'successMessage',
  'formConfirmationEmailFooter',
] as const;

/** 記事 translatable Wire キーの型 */
export type ArticleTranslatableWireKey =
  (typeof ARTICLE_TRANSLATABLE_WIRE_KEYS)[number];

/** 固定ページ translatable Wire キーの型 */
export type PageTranslatableWireKey =
  (typeof PAGE_TRANSLATABLE_WIRE_KEYS)[number];

/**
 * 管理フォームの保存方式（d1 で確定）
 *
 * 編集中 locale だけ PATCH せず、フォーム全体を送る。d2 / d3 が全 locale マップを含む payload を組み立てる
 */
export const CONTENT_EDIT_SAVE_STRATEGY = 'fullFormSubmit' as const;

/**
 * Wire 値をフォーム用 locale マップへ変換する
 *
 * JSON 木内の未知形（配列など）は空マップにする
 */
export function wireToLocaleMap(
  wire: unknown,
  primaryLocale: string,
): Record<string, string> {
  return match(wire)
    .with(undefined, () => ({}))
    .with(null, () => ({}))
    .when(
      (value): value is string => typeof value === 'string',
      (value) => ({ [primaryLocale]: value }),
    )
    .when(
      (value): value is Record<string, string> =>
        typeof value === 'object' && value !== null && !Array.isArray(value),
      (value) => ({ ...value }),
    )
    .otherwise(() => ({}));
}

/**
 * フォーム用 locale マップを管理 API Wire へ変換する
 *
 * 記事・固定ページ等。公開多言語 OFF 時は主言語の 1 文字列
 */
export function localeMapToWire(
  map: Record<string, string>,
  i18nEnabled: boolean,
  primaryLocale: string,
): TranslatableWire {
  if (!i18nEnabled) {
    const primary = map[primaryLocale] ?? '';
    return primary === '' ? null : primary;
  }

  const entries = Object.entries(map).filter(([, text]) => text !== '');
  if (entries.length === 0) {
    return null;
  }

  return Object.fromEntries(entries);
}

/**
 * サイト設定保存用 Wire（多言語 OFF でも非主言語の既存値は落とさない）
 *
 * メール・フッター・会員規約・TOP meta 等。DB から読んだ en を再保存で消さない
 */
export function localeMapToSettingsStorageWire(
  map: Record<string, string>,
  i18nEnabled: boolean,
  primaryLocale: string,
): TranslatableWire {
  const entries = Object.entries(map).filter(([, text]) => text !== '');
  if (entries.length === 0) {
    return null;
  }

  if (!i18nEnabled) {
    const hasNonPrimary = entries.some(([locale]) => locale !== primaryLocale);
    if (!hasNonPrimary) {
      const primary = map[primaryLocale] ?? '';
      return primary === '' ? null : primary;
    }
  }

  return Object.fromEntries(entries);
}

/**
 * locale マップから表示用 1 文字列を解決する（優先 locale → フォールバック → 任意非空）
 *
 * @param map            locale マップ
 * @param locale         優先 locale
 * @param fallbackLocale フォールバック locale
 */
export function resolveTranslatableString(
  map: Record<string, string>,
  locale: string,
  fallbackLocale: string,
): string {
  const preferred = map[locale]?.trim();
  if (preferred) {
    return preferred;
  }

  const fallback = map[fallbackLocale]?.trim();
  if (fallback) {
    return fallback;
  }

  for (const text of Object.values(map)) {
    const trimmed = text.trim();
    if (trimmed !== '') {
      return trimmed;
    }
  }

  return '';
}

/**
 * locale マップを JSON 木内の保存 Wire へ（空は空文字）
 *
 * サイト設定のネスト JSON（フッター列など）向け。既存非主言語を落とさない
 */
export function localeMapToStoredWire(
  map: Record<string, string>,
  i18nEnabled: boolean,
  primaryLocale: string,
): string | Record<string, string> {
  const wire = localeMapToSettingsStorageWire(map, i18nEnabled, primaryLocale);
  if (wire === null) {
    return '';
  }

  return wire;
}

/**
 * API レスポンスの translatable 列をフォーム用マップへまとめる
 */
export function wireRecordToTranslatableMaps(
  record: Record<string, TranslatableWire | undefined>,
  fieldKeys: readonly string[],
  primaryLocale: string,
): TranslatableFieldMaps {
  const maps: TranslatableFieldMaps = {};
  for (const key of fieldKeys) {
    maps[key] = wireToLocaleMap(record[key], primaryLocale);
  }

  return maps;
}

/**
 * フォーム用マップを API 送信用 Wire レコードへ変換する（フォーム全体送信）
 */
export function translatableMapsToWireRecord(
  maps: TranslatableFieldMaps,
  fieldKeys: readonly string[],
  i18nEnabled: boolean,
  primaryLocale: string,
): Record<string, TranslatableWire> {
  const record: Record<string, TranslatableWire> = {};
  for (const key of fieldKeys) {
    record[key] = localeMapToWire(maps[key] ?? {}, i18nEnabled, primaryLocale);
  }

  return record;
}

/**
 * 編集中 locale の 1 フィールド値を読む
 */
export function getTranslatableFieldValue(
  maps: TranslatableFieldMaps,
  fieldKey: string,
  editLocale: string,
): string {
  return maps[fieldKey]?.[editLocale] ?? '';
}

/**
 * 編集中 locale の 1 フィールド値を更新する（他 locale は保持）
 */
export function setTranslatableFieldValue(
  maps: TranslatableFieldMaps,
  fieldKey: string,
  editLocale: string,
  value: string,
): TranslatableFieldMaps {
  const fieldMap = { ...(maps[fieldKey] ?? {}), [editLocale]: value };

  return {
    ...maps,
    [fieldKey]: fieldMap,
  };
}

/**
 * 指定 locale に非空の translatable 値が 1 つでもあるか
 */
export function hasTranslatableLocaleContent(
  maps: TranslatableFieldMaps,
  fieldKeys: readonly string[],
  locale: string,
): boolean {
  return fieldKeys.some((key) => (maps[key]?.[locale] ?? '').trim() !== '');
}
