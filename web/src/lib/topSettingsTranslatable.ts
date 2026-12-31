import type { TopSectionDraft } from '@/lib/topSections';
import {
  getTranslatableFieldValue,
  localeMapToSettingsStorageWire,
  setTranslatableFieldValue,
  wireToLocaleMap,
} from '@/lib/translatableContent';
import type { TranslatableFieldMaps, TranslatableWire } from '@/lib/types';

/** TOP 設定の translatable Wire キー（camelCase） */
export const TOP_SETTINGS_TRANSLATABLE_WIRE_KEYS = [
  'topMetaTitle',
  'topMetaDescription',
] as const;

/** TOP html セクション bodyHtml の locale マップ（section id → locale マップ） */
export type TopSectionBodyHtmlMaps = Record<string, Record<string, string>>;

/**
 * 設定保存値を translatable Wire として読む
 */
export function parseStoredTranslatableWire(raw: string): TranslatableWire {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, string>;
      }
    } catch {
      // プレーン文字列として扱う
    }
  }

  return raw;
}

/**
 * TOP meta 設定値を保存用文字列へ encode する
 *
 * 多言語 OFF でもフォームに残る非主言語（DB 由来）は JSON のまま残す
 */
export function encodeTopMetaSettingValue(
  map: Record<string, string>,
  i18nEnabled: boolean,
  primaryLocale: string,
): string {
  const wire = localeMapToSettingsStorageWire(map, i18nEnabled, primaryLocale);
  if (wire === null) {
    return '';
  }
  if (typeof wire === 'string') {
    return wire;
  }

  return JSON.stringify(wire);
}

/**
 * top_sections JSON から bodyHtml マップを組み立てる
 */
export function bodyHtmlMapsFromSectionsJson(
  json: string,
  primaryLocale: string,
): TopSectionBodyHtmlMaps {
  const maps: TopSectionBodyHtmlMaps = {};

  try {
    const parsed: unknown = JSON.parse(json);
    if (!Array.isArray(parsed)) {
      return maps;
    }

    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') {
        continue;
      }
      const record = entry as Record<string, unknown>;
      const id = typeof record.id === 'string' ? record.id.trim() : '';
      const type = typeof record.type === 'string' ? record.type : '';
      if (id === '' || type !== 'html') {
        continue;
      }

      maps[id] = wireToLocaleMap(
        record.bodyHtml as TranslatableWire,
        primaryLocale,
      );
    }
  } catch {
    return maps;
  }

  return maps;
}

/**
 * 編集中 locale の bodyHtml をセクション列へ反映する
 */
export function applyBodyHtmlMapsToSections(
  sections: TopSectionDraft[],
  maps: TopSectionBodyHtmlMaps,
  editLocale: string,
): TopSectionDraft[] {
  return sections.map((section) => {
    if (section.type !== 'html') {
      return section;
    }

    const map = maps[section.id];

    return {
      ...section,
      bodyHtml: map?.[editLocale] ?? '',
    };
  });
}

/**
 * セクション列の増減に合わせて bodyHtml マップを同期する
 */
export function syncBodyHtmlMapsWithSections(
  maps: TopSectionBodyHtmlMaps,
  sections: TopSectionDraft[],
  primaryLocale: string,
): TopSectionBodyHtmlMaps {
  const next: TopSectionBodyHtmlMaps = {};

  for (const section of sections) {
    if (section.type !== 'html') {
      continue;
    }

    next[section.id] = maps[section.id] ?? {
      [primaryLocale]: section.bodyHtml,
    };
  }

  return next;
}

/**
 * bodyHtml マップを 1 locale 更新する
 */
export function setSectionBodyHtmlValue(
  maps: TopSectionBodyHtmlMaps,
  sectionId: string,
  editLocale: string,
  value: string,
): TopSectionBodyHtmlMaps {
  const current = maps[sectionId] ?? {};

  return {
    ...maps,
    [sectionId]: {
      ...current,
      [editLocale]: value,
    },
  };
}

/**
 * セクション列と bodyHtml マップを top_sections JSON へ serialize する
 */
export function serializeTopSectionsWithBodyHtmlMaps(
  sections: TopSectionDraft[],
  maps: TopSectionBodyHtmlMaps,
  i18nEnabled: boolean,
  primaryLocale: string,
): string {
  return JSON.stringify(
    sections.map((section) => {
      if (section.type === 'articles') {
        return {
          id: section.id,
          type: 'articles',
          limit: section.limit,
        };
      }

      const map = maps[section.id] ?? { [primaryLocale]: section.bodyHtml };
      const bodyHtmlWire = localeMapToSettingsStorageWire(
        map,
        i18nEnabled,
        primaryLocale,
      );

      return {
        id: section.id,
        type: 'html',
        bodyHtml: bodyHtmlWire ?? '',
      };
    }),
  );
}

/**
 * TOP meta translatable マップから表示用文字列を読む
 */
export function topMetaDisplayValue(
  maps: TranslatableFieldMaps,
  fieldKey: 'topMetaTitle' | 'topMetaDescription',
  editLocale: string,
): string {
  return getTranslatableFieldValue(maps, fieldKey, editLocale);
}

/**
 * TOP meta 表示値を translatable マップへ反映する
 */
export function setTopMetaTranslatableValue(
  maps: TranslatableFieldMaps,
  fieldKey: 'topMetaTitle' | 'topMetaDescription',
  editLocale: string,
  value: string,
): TranslatableFieldMaps {
  return setTranslatableFieldValue(maps, fieldKey, editLocale, value);
}
