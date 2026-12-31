import { match } from 'ts-pattern';

/** 公開ナビのリンク 1 件 */
export type SiteNavLink = {
  type: 'link';
  label: string;
  href: string;
};

/** 公開ナビのプルダウン（子はリンクのみ・1階層） */
export type SiteNavDropdown = {
  type: 'dropdown';
  label: string;
  children: SiteNavLink[];
};

/** 公開サイトのヘッダーナビ 1 件 */
export type SiteNavItem = SiteNavLink | SiteNavDropdown;

/** ナビ未設定時の既定 */
export const DEFAULT_SITE_NAV_ITEMS: SiteNavItem[] = [
  { type: 'link', label: '記事一覧', href: '/articles' },
];

/** オブジェクトからラベル文字列を読む */
function readLabel(entry: object, trim: boolean): string {
  const raw = 'label' in entry ? String(entry.label) : '';
  return trim ? raw.trim() : raw;
}

/** オブジェクトから href 文字列を読む */
function readHref(entry: object, trim: boolean): string {
  const raw = 'href' in entry ? String(entry.href) : '';
  return trim ? raw.trim() : raw;
}

/** JSON 1 件を link に変換 */
function parseNavLinkEntry(
  entry: object,
  forEdit: boolean,
): SiteNavLink | null {
  const label = readLabel(entry, !forEdit);
  const href = readHref(entry, !forEdit);

  if (forEdit) {
    return { type: 'link', label, href };
  }

  if (label === '' || !href.startsWith('/')) {
    return null;
  }

  return { type: 'link', label, href };
}

/** children 配列を link 列に変換 */
function parseNavChildren(entry: object, forEdit: boolean): SiteNavLink[] {
  const raw =
    'children' in entry && Array.isArray(entry.children) ? entry.children : [];
  const children = raw
    .map((child) => {
      if (!child || typeof child !== 'object') {
        return null;
      }
      return parseNavLinkEntry(child, forEdit);
    })
    .filter((child): child is SiteNavLink => child !== null);

  if (forEdit && children.length === 0) {
    return [{ type: 'link', label: '', href: '/' }];
  }

  return children;
}

/** JSON 1 件を SiteNavItem に変換 */
function parseNavItemEntry(
  entry: unknown,
  forEdit: boolean,
): SiteNavItem | null {
  if (!entry || typeof entry !== 'object') {
    return null;
  }

  const typeRaw =
    'type' in entry && typeof entry.type === 'string' ? entry.type : 'link';

  return match(typeRaw)
    .with('dropdown', () => {
      const label = readLabel(entry, !forEdit);
      const children = parseNavChildren(entry, forEdit);

      if (forEdit) {
        return { type: 'dropdown' as const, label, children };
      }

      if (label === '' || children.length === 0) {
        return null;
      }

      return { type: 'dropdown' as const, label, children };
    })
    .with('link', () => parseNavLinkEntry(entry, forEdit))
    .otherwise(() => parseNavLinkEntry(entry, forEdit));
}

/** navItems JSON を配列にパースする共通処理 */
function parseNavItemsArray(
  raw: string | null | undefined,
  forEdit: boolean,
): SiteNavItem[] {
  if (!raw?.trim()) {
    return DEFAULT_SITE_NAV_ITEMS;
  }

  try {
    const parsed: unknown = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return DEFAULT_SITE_NAV_ITEMS;
    }

    const items = parsed
      .map((entry) => parseNavItemEntry(entry, forEdit))
      .filter((item): item is SiteNavItem => item !== null);

    return items.length > 0 ? items : DEFAULT_SITE_NAV_ITEMS;
  } catch {
    return DEFAULT_SITE_NAV_ITEMS;
  }
}

/**
 * 設定の navItems JSON をパース（公開用。不正・空ラベルは既定へ）
 */
export function parseNavItems(raw: string | null | undefined): SiteNavItem[] {
  return parseNavItemsArray(raw, false);
}

/**
 * 管理画面のナビ編集用パース（空ラベル行を保持）
 */
export function parseNavItemsForEdit(
  raw: string | null | undefined,
): SiteNavItem[] {
  return parseNavItemsArray(raw, true);
}

/**
 * navItems を設定保存用 JSON 文字列に直列化
 */
export function serializeNavItems(items: SiteNavItem[]): string {
  return JSON.stringify(items);
}
