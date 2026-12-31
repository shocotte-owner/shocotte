import type { SettingRow } from '@/components/admin/BasicSiteSettingFields';
import { TOP_SECTIONS_KEY } from '@/components/admin/TopSectionsSettingSection';
import {
  TOP_META_DESCRIPTION_KEY,
  TOP_META_TITLE_KEY,
} from '@/components/admin/TopSeoSettingSection';
import { settingRowValue } from '@/lib/adminSettingsKeys';
import {
  parseTopSectionsForEdit,
  type TopSectionDraft,
} from '@/lib/topSections';
import {
  bodyHtmlMapsFromSectionsJson,
  parseStoredTranslatableWire,
  TOP_SETTINGS_TRANSLATABLE_WIRE_KEYS,
  type TopSectionBodyHtmlMaps,
} from '@/lib/topSettingsTranslatable';
import { wireRecordToTranslatableMaps } from '@/lib/translatableContent';
import type { TranslatableFieldMaps } from '@/lib/types';

/** 設定行から TOP translatable 初期状態を組み立てる */
export function initTopSettingsTranslatableFromRows(
  rows: SettingRow[],
  primaryLocale: string,
): {
  translatableMaps: TranslatableFieldMaps;
  bodyHtmlMaps: TopSectionBodyHtmlMaps;
  sectionStructure: TopSectionDraft[];
} {
  const titleRaw = settingRowValue(rows, TOP_META_TITLE_KEY);
  const descRaw = settingRowValue(rows, TOP_META_DESCRIPTION_KEY);
  const sectionsRaw = settingRowValue(rows, TOP_SECTIONS_KEY, '[]');

  return {
    translatableMaps: wireRecordToTranslatableMaps(
      {
        topMetaTitle: parseStoredTranslatableWire(titleRaw),
        topMetaDescription: parseStoredTranslatableWire(descRaw),
      },
      TOP_SETTINGS_TRANSLATABLE_WIRE_KEYS,
      primaryLocale,
    ),
    bodyHtmlMaps: bodyHtmlMapsFromSectionsJson(sectionsRaw, primaryLocale),
    sectionStructure: parseTopSectionsForEdit(sectionsRaw),
  };
}
