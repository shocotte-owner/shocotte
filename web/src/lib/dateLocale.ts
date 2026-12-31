import type { Locale } from 'date-fns';
import * as dateFnsLocales from 'date-fns/locale';
import { enUS, ja } from 'date-fns/locale';

import { normalizeLocaleTag } from '@/lib/localeTag';

const DATE_FNS_BY_TAG = buildDateFnsLocaleMap();

/**
 * 公開・管理の日付 UI 用 `date-fns` ロケール
 *
 * 渡された locale を language だけで英語固定に落とさない。
 * date-fns に無いタグだけ `enUS` にフォールバックする。
 *
 * @param locale Admin / 公開の locale コード
 */
export function dateFnsLocale(locale: string | undefined | null): Locale {
  const trimmed = (locale ?? '').trim();
  if (trimmed === '') {
    return ja;
  }

  const tag = normalizeLocaleTag(trimmed).toLowerCase();
  const fromTag = DATE_FNS_BY_TAG[tag];
  if (fromTag !== undefined) {
    return fromTag;
  }

  const primary = tag.split('-')[0] ?? '';
  const fromPrimary = DATE_FNS_BY_TAG[primary];
  if (fromPrimary !== undefined) {
    return fromPrimary;
  }

  return enUS;
}

/**
 * date-fns の Locale 一覧からタグ／言語キーのマップを作る
 */
function buildDateFnsLocaleMap(): Readonly<Record<string, Locale>> {
  const byTag: Record<string, Locale> = {};

  for (const value of Object.values(dateFnsLocales)) {
    if (!isDateFnsLocale(value)) {
      continue;
    }
    byTag[value.code.toLowerCase()] = value;
  }

  for (const loc of Object.values(byTag)) {
    const primary = loc.code.toLowerCase().split('-')[0];
    if (
      primary !== undefined &&
      primary !== '' &&
      byTag[primary] === undefined
    ) {
      byTag[primary] = loc;
    }
  }

  byTag.en = byTag['en-us'] ?? enUS;
  byTag.ja = byTag.ja ?? ja;
  if (byTag['zh-cn'] !== undefined) {
    byTag.zh = byTag['zh-cn'];
  }

  return byTag;
}

/**
 * date-fns の Locale オブジェクトか
 *
 * @param value import した値
 */
function isDateFnsLocale(value: unknown): value is Locale {
  return (
    typeof value === 'object' &&
    value !== null &&
    'code' in value &&
    typeof (value as { code: unknown }).code === 'string' &&
    'localize' in value
  );
}
