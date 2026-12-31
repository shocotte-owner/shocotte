import type {
  SiteFooterLink,
  SiteFooterLinkColumn,
} from '@/lib/siteFooterLinkColumns';
import {
  encodeTopMetaSettingValue,
  parseStoredTranslatableWire,
} from '@/lib/topSettingsTranslatable';
import {
  localeMapToStoredWire,
  wireToLocaleMap,
} from '@/lib/translatableContent';

export { applyFooterLinkColumnsChange } from '@/lib/footerSettingsApplyChange';

/** 管理編集用フッターリンク（label は locale マップ） */
export type FooterLinkDraft = {
  labelMap: Record<string, string>;
  href: string;
};

/** 管理編集用フッター列 */
export type FooterColumnDraft = {
  titleMap: Record<string, string>;
  links: FooterLinkDraft[];
};

/** HTML 設定値を locale マップへ読む */
export function parseFooterHtmlMap(
  raw: string | null | undefined,
  primaryLocale: string,
): Record<string, string> {
  return wireToLocaleMap(parseStoredTranslatableWire(raw ?? ''), primaryLocale);
}

/** HTML locale マップを設定保存用文字列へ encode する */
export function encodeFooterHtmlSettingValue(
  map: Record<string, string>,
  i18nEnabled: boolean,
  primaryLocale: string,
): string {
  return encodeTopMetaSettingValue(map, i18nEnabled, primaryLocale);
}

/** JSON 1 件を link draft へ */
function parseFooterLinkDraft(
  entry: object,
  primaryLocale: string,
): FooterLinkDraft {
  const href =
    'href' in entry && typeof entry.href === 'string' ? entry.href : '/';

  return {
    labelMap: wireToLocaleMap(
      'label' in entry ? entry.label : '',
      primaryLocale,
    ),
    href,
  };
}

/** JSON 1 件を column draft へ */
function parseFooterColumnDraft(
  entry: unknown,
  primaryLocale: string,
): FooterColumnDraft | null {
  if (!entry || typeof entry !== 'object') {
    return null;
  }

  const rawLinks =
    'links' in entry && Array.isArray(entry.links) ? entry.links : [];
  const links = rawLinks
    .filter((child): child is object => !!child && typeof child === 'object')
    .map((child) => parseFooterLinkDraft(child, primaryLocale));

  return {
    titleMap: wireToLocaleMap(
      'title' in entry ? entry.title : '',
      primaryLocale,
    ),
    links: links.length > 0 ? links : [{ labelMap: {}, href: '/' }],
  };
}

/**
 * 設定 JSON を管理編集用 draft 列へパースする
 */
export function parseFooterLinkColumnsDraft(
  raw: string | null | undefined,
  primaryLocale: string,
): FooterColumnDraft[] {
  if (!raw?.trim()) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((entry) => parseFooterColumnDraft(entry, primaryLocale))
      .filter((column): column is FooterColumnDraft => column !== null);
  } catch {
    return [];
  }
}

/**
 * draft を編集中 locale の表示用列へ投影する
 */
export function projectFooterLinkColumnsForEdit(
  drafts: FooterColumnDraft[],
  editLocale: string,
): SiteFooterLinkColumn[] {
  return drafts.map((draft) => ({
    title: draft.titleMap[editLocale] ?? '',
    links: draft.links.map((link): SiteFooterLink => ({
      label: link.labelMap[editLocale] ?? '',
      href: link.href,
    })),
  }));
}

/**
 * draft 列を設定保存用 JSON へ serialize する
 */
export function serializeFooterLinkColumnsDraft(
  drafts: FooterColumnDraft[],
  i18nEnabled: boolean,
  primaryLocale: string,
): string {
  return JSON.stringify(
    drafts.map((draft) => ({
      title: localeMapToStoredWire(draft.titleMap, i18nEnabled, primaryLocale),
      links: draft.links.map((link) => ({
        label: localeMapToStoredWire(link.labelMap, i18nEnabled, primaryLocale),
        href: link.href,
      })),
    })),
  );
}

/**
 * 指定 locale にフッター文言入力があるか
 */
export function hasFooterLocaleContent(
  descriptionMap: Record<string, string>,
  copyrightMap: Record<string, string>,
  drafts: FooterColumnDraft[],
  locale: string,
): boolean {
  if ((descriptionMap[locale] ?? '').trim() !== '') {
    return true;
  }

  if ((copyrightMap[locale] ?? '').trim() !== '') {
    return true;
  }

  return drafts.some(
    (draft) =>
      (draft.titleMap[locale] ?? '').trim() !== '' ||
      draft.links.some((link) => (link.labelMap[locale] ?? '').trim() !== ''),
  );
}
