import type { SettingRow } from '@/components/admin/BasicSiteSettingFields';
import { TOP_SECTIONS_KEY } from '@/components/admin/TopSectionsSettingSection';
import {
  TOP_META_DESCRIPTION_KEY,
  TOP_META_TITLE_KEY,
} from '@/components/admin/TopSeoSettingSection';
import type { TopSectionDraft } from '@/lib/topSections';
import {
  encodeTopMetaSettingValue,
  serializeTopSectionsWithBodyHtmlMaps,
  type TopSectionBodyHtmlMaps,
} from '@/lib/topSettingsTranslatable';
import type { TranslatableFieldMaps } from '@/lib/types';

/** TOP 設定保存用 Wire マップを組み立てる */
export function buildTopSettingsWireMap(
  rows: SettingRow[],
  translatableMaps: TranslatableFieldMaps,
  sections: TopSectionDraft[],
  bodyHtmlMaps: TopSectionBodyHtmlMaps,
  i18nEnabled: boolean,
  primaryLocale: string,
): Record<string, string | null> {
  const rowMap = Object.fromEntries(rows.map((row) => [row.key, row.value]));

  rowMap[TOP_META_TITLE_KEY] = encodeTopMetaSettingValue(
    translatableMaps.topMetaTitle ?? {},
    i18nEnabled,
    primaryLocale,
  );
  rowMap[TOP_META_DESCRIPTION_KEY] = encodeTopMetaSettingValue(
    translatableMaps.topMetaDescription ?? {},
    i18nEnabled,
    primaryLocale,
  );
  rowMap[TOP_SECTIONS_KEY] = serializeTopSectionsWithBodyHtmlMaps(
    sections,
    bodyHtmlMaps,
    i18nEnabled,
    primaryLocale,
  );

  return rowMap;
}
