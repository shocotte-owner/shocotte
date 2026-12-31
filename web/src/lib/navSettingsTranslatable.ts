import type {
  SiteNavDropdown,
  SiteNavItem,
  SiteNavLink,
} from '@/lib/siteNavItems';
import { DEFAULT_SITE_NAV_ITEMS } from '@/lib/siteNavItems';
import {
  localeMapToStoredWire,
  wireToLocaleMap,
} from '@/lib/translatableContent';
import { match } from 'ts-pattern';

export { applyNavItemsChange } from '@/lib/navSettingsApplyChange';

/** 管理編集用リンク（label は locale マップ） */
export type NavLinkDraft = {
  type: 'link';
  labelMap: Record<string, string>;
  href: string;
};

/** 管理編集用プルダウン */
export type NavDropdownDraft = {
  type: 'dropdown';
  labelMap: Record<string, string>;
  children: NavLinkDraft[];
};

/** 管理編集用ナビ 1 件 */
export type NavItemDraft = NavLinkDraft | NavDropdownDraft;

/** JSON 1 件を link draft へ */
function parseNavLinkDraft(entry: object, primaryLocale: string): NavLinkDraft {
  const href =
    'href' in entry && typeof entry.href === 'string' ? entry.href : '/';

  return {
    type: 'link',
    labelMap: wireToLocaleMap(
      'label' in entry ? entry.label : '',
      primaryLocale,
    ),
    href,
  };
}

/** JSON 1 件を draft へ */
function parseNavItemDraft(
  entry: unknown,
  primaryLocale: string,
): NavItemDraft | null {
  if (!entry || typeof entry !== 'object') {
    return null;
  }

  const typeRaw =
    'type' in entry && typeof entry.type === 'string' ? entry.type : 'link';

  return match(typeRaw)
    .with('dropdown', () => {
      const rawChildren =
        'children' in entry && Array.isArray(entry.children)
          ? entry.children
          : [];
      const children = rawChildren
        .filter(
          (child): child is object => !!child && typeof child === 'object',
        )
        .map((child) => parseNavLinkDraft(child, primaryLocale));

      return {
        type: 'dropdown' as const,
        labelMap: wireToLocaleMap(
          'label' in entry ? entry.label : '',
          primaryLocale,
        ),
        children:
          children.length > 0
            ? children
            : [{ type: 'link' as const, labelMap: {}, href: '/' }],
      };
    })
    .with('link', () => parseNavLinkDraft(entry, primaryLocale))
    .otherwise(() => parseNavLinkDraft(entry, primaryLocale));
}

/**
 * 設定 JSON を管理編集用 draft 列へパースする
 */
export function parseNavItemsDraft(
  raw: string | null | undefined,
  primaryLocale: string,
): NavItemDraft[] {
  if (!raw?.trim()) {
    return DEFAULT_SITE_NAV_ITEMS.map((item) =>
      siteNavItemToDraft(item, primaryLocale),
    );
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return DEFAULT_SITE_NAV_ITEMS.map((item) =>
        siteNavItemToDraft(item, primaryLocale),
      );
    }

    const items = parsed
      .map((entry) => parseNavItemDraft(entry, primaryLocale))
      .filter((item): item is NavItemDraft => item !== null);

    return items.length > 0
      ? items
      : DEFAULT_SITE_NAV_ITEMS.map((item) =>
          siteNavItemToDraft(item, primaryLocale),
        );
  } catch {
    return DEFAULT_SITE_NAV_ITEMS.map((item) =>
      siteNavItemToDraft(item, primaryLocale),
    );
  }
}

/** 既定 SiteNavItem を draft へ */
function siteNavItemToDraft(
  item: SiteNavItem,
  primaryLocale: string,
): NavItemDraft {
  return match(item)
    .with({ type: 'link' }, (link) => ({
      type: 'link' as const,
      labelMap: { [primaryLocale]: link.label },
      href: link.href,
    }))
    .with({ type: 'dropdown' }, (dropdown) => ({
      type: 'dropdown' as const,
      labelMap: { [primaryLocale]: dropdown.label },
      children: dropdown.children.map((child) => ({
        type: 'link' as const,
        labelMap: { [primaryLocale]: child.label },
        href: child.href,
      })),
    }))
    .exhaustive();
}

/**
 * draft を編集中 locale の表示用 SiteNavItem 列へ投影する
 */
export function projectNavItemsForEdit(
  drafts: NavItemDraft[],
  editLocale: string,
): SiteNavItem[] {
  return drafts.map((draft) =>
    match(draft)
      .with({ type: 'link' }, (link): SiteNavLink => ({
        type: 'link',
        label: link.labelMap[editLocale] ?? '',
        href: link.href,
      }))
      .with({ type: 'dropdown' }, (dropdown): SiteNavDropdown => ({
        type: 'dropdown',
        label: dropdown.labelMap[editLocale] ?? '',
        children: dropdown.children.map((child): SiteNavLink => ({
          type: 'link',
          label: child.labelMap[editLocale] ?? '',
          href: child.href,
        })),
      }))
      .exhaustive(),
  );
}

/**
 * draft 列を設定保存用 JSON へ serialize する
 */
export function serializeNavItemsDraft(
  drafts: NavItemDraft[],
  i18nEnabled: boolean,
  primaryLocale: string,
): string {
  return JSON.stringify(
    drafts.map((draft) =>
      match(draft)
        .with({ type: 'link' }, (link) => ({
          type: 'link',
          label: localeMapToStoredWire(
            link.labelMap,
            i18nEnabled,
            primaryLocale,
          ),
          href: link.href,
        }))
        .with({ type: 'dropdown' }, (dropdown) => ({
          type: 'dropdown',
          label: localeMapToStoredWire(
            dropdown.labelMap,
            i18nEnabled,
            primaryLocale,
          ),
          children: dropdown.children.map((child) => ({
            type: 'link',
            label: localeMapToStoredWire(
              child.labelMap,
              i18nEnabled,
              primaryLocale,
            ),
            href: child.href,
          })),
        }))
        .exhaustive(),
    ),
  );
}

/**
 * 指定 locale に label 入力があるか
 */
export function hasNavLocaleContent(
  drafts: NavItemDraft[],
  locale: string,
): boolean {
  for (const draft of drafts) {
    if ((draft.labelMap[locale] ?? '').trim() !== '') {
      return true;
    }

    if (draft.type === 'dropdown') {
      for (const child of draft.children) {
        if ((child.labelMap[locale] ?? '').trim() !== '') {
          return true;
        }
      }
    }
  }

  return false;
}
