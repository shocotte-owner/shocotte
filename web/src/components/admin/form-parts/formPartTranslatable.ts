import { localeMapToWire, wireToLocaleMap } from '@/lib/translatableContent';
import type {
  AdminFormPartWire,
  TranslatableOptionsWire,
  TranslatableWire,
} from '@/lib/types';
import { partTypeNeedsOptions } from './formPartTypeHelpers';

/** フォームパーツ 1 件の translatable マップ */
export type FormPartFieldMaps = {
  label: Record<string, string>;
  options: Record<string, string[]>;
};

/** fieldKey をキーにしたフォームパーツ translatable マップ */
export type FormPartTranslatableMaps = Record<string, FormPartFieldMaps>;

/**
 * Wire の label を locale マップへ変換する
 */
export function wireLabelToLocaleMap(
  wire: TranslatableWire | string | undefined,
  primaryLocale: string,
): Record<string, string> {
  if (typeof wire === 'string') {
    return wireToLocaleMap(wire, primaryLocale);
  }

  return wireToLocaleMap(wire, primaryLocale);
}

/**
 * Wire の options を locale マップへ変換する
 */
export function wireOptionsToLocaleMap(
  wire: TranslatableOptionsWire | undefined,
  primaryLocale: string,
): Record<string, string[]> {
  if (wire === null || wire === undefined) {
    return {};
  }

  if (Array.isArray(wire)) {
    return wire.length > 0 ? { [primaryLocale]: [...wire] } : {};
  }

  return { ...wire };
}

/**
 * 編集中 locale の label を読む
 */
export function getFormPartLabelValue(
  maps: FormPartTranslatableMaps,
  fieldKey: string,
  editLocale: string,
): string {
  return maps[fieldKey]?.label?.[editLocale] ?? '';
}

/**
 * 編集中 locale の options を読む
 */
export function getFormPartOptionsValue(
  maps: FormPartTranslatableMaps,
  fieldKey: string,
  editLocale: string,
): string[] {
  return maps[fieldKey]?.options?.[editLocale] ?? [];
}

/**
 * label マップを 1 locale 更新する
 */
export function setFormPartLabelValue(
  maps: FormPartTranslatableMaps,
  fieldKey: string,
  editLocale: string,
  value: string,
): FormPartTranslatableMaps {
  const current = maps[fieldKey] ?? { label: {}, options: {} };

  return {
    ...maps,
    [fieldKey]: {
      ...current,
      label: { ...current.label, [editLocale]: value },
    },
  };
}

/**
 * options マップを 1 locale 更新する
 */
export function setFormPartOptionsValue(
  maps: FormPartTranslatableMaps,
  fieldKey: string,
  editLocale: string,
  options: string[],
): FormPartTranslatableMaps {
  const current = maps[fieldKey] ?? { label: {}, options: {} };

  return {
    ...maps,
    [fieldKey]: {
      ...current,
      options: { ...current.options, [editLocale]: options },
    },
  };
}

/**
 * fieldKey 変更時にマップを引き継ぐ
 */
export function migrateFormPartMapsFieldKey(
  maps: FormPartTranslatableMaps,
  oldKey: string,
  newKey: string,
): FormPartTranslatableMaps {
  if (oldKey === newKey || !maps[oldKey]) {
    return maps;
  }

  const next = { ...maps };
  next[newKey] = maps[oldKey];
  delete next[oldKey];

  return next;
}

/**
 * API Wire からフォームパーツ translatable マップを組み立てる
 */
export function formPartMapsFromWire(
  parts: AdminFormPartWire[],
  primaryLocale: string,
): FormPartTranslatableMaps {
  const maps: FormPartTranslatableMaps = {};
  for (const part of parts) {
    maps[part.fieldKey] = {
      label: wireLabelToLocaleMap(part.label, primaryLocale),
      options: wireOptionsToLocaleMap(part.options, primaryLocale),
    };
  }

  return maps;
}

/**
 * 編集 locale の表示値を formParts へ反映する
 */
export function applyFormPartMapsToParts(
  parts: AdminFormPartWire[],
  maps: FormPartTranslatableMaps,
  editLocale: string,
): AdminFormPartWire[] {
  return parts.map((part) => {
    const fieldMaps = maps[part.fieldKey];
    const labelFromMap = fieldMaps?.label?.[editLocale];
    const label =
      fieldMaps !== undefined
        ? (labelFromMap ?? '')
        : typeof part.label === 'string'
          ? part.label
          : '';

    return {
      ...part,
      label,
      options: partTypeNeedsOptions(part.partType)
        ? fieldMaps !== undefined
          ? getFormPartOptionsValue(maps, part.fieldKey, editLocale)
          : (part.options ?? [])
        : part.options,
    };
  });
}

/**
 * options マップを Wire へ変換する
 */
export function optionsMapToWire(
  map: Record<string, string[]>,
  i18nEnabled: boolean,
  primaryLocale: string,
): TranslatableOptionsWire {
  if (!i18nEnabled) {
    const list = map[primaryLocale] ?? [];
    return list.length === 0 ? null : list;
  }

  const entries = Object.entries(map).filter(([, list]) => list.length > 0);
  if (entries.length === 0) {
    return null;
  }

  return Object.fromEntries(entries);
}

/**
 * 保存 API 向けにフォームパーツ列を Wire へ変換する
 */
export function formPartsWireFromMaps(
  parts: AdminFormPartWire[],
  maps: FormPartTranslatableMaps,
  i18nEnabled: boolean,
  primaryLocale: string,
): AdminFormPartWire[] {
  return parts.map((part) => {
    const fieldMaps = maps[part.fieldKey];
    const labelWire = localeMapToWire(
      fieldMaps?.label ?? {},
      i18nEnabled,
      primaryLocale,
    );

    return {
      ...part,
      label: labelWire ?? '',
      options: partTypeNeedsOptions(part.partType)
        ? optionsMapToWire(fieldMaps?.options ?? {}, i18nEnabled, primaryLocale)
        : part.options,
    };
  });
}

/**
 * 指定 locale に label または options が 1 件でもあるパーツがあるか
 */
export function hasFormPartLocaleContent(
  maps: FormPartTranslatableMaps,
  locale: string,
): boolean {
  return Object.values(maps).some((fieldMaps) => {
    const label = fieldMaps.label[locale]?.trim() ?? '';
    const options = fieldMaps.options[locale] ?? [];

    return label !== '' || options.length > 0;
  });
}

/**
 * パーツ列の増減に合わせてマップを同期する
 */
export function syncFormPartMapsWithParts(
  maps: FormPartTranslatableMaps,
  parts: AdminFormPartWire[],
  primaryLocale: string,
): FormPartTranslatableMaps {
  const next: FormPartTranslatableMaps = {};
  for (const part of parts) {
    next[part.fieldKey] = maps[part.fieldKey] ?? {
      label: {
        [primaryLocale]: typeof part.label === 'string' ? part.label : '',
      },
      options: partTypeNeedsOptions(part.partType)
        ? {
            [primaryLocale]: Array.isArray(part.options) ? part.options : [],
          }
        : {},
    };
  }

  return next;
}
