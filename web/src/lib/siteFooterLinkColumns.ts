/** フッターリンク 1 件 */
export type SiteFooterLink = {
  label: string;
  href: string;
};

/** フッターのリンク列 1 組 */
export type SiteFooterLinkColumn = {
  title: string;
  links: SiteFooterLink[];
};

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

/** オブジェクトから title 文字列を読む */
function readTitle(entry: object, trim: boolean): string {
  const raw = 'title' in entry ? String(entry.title) : '';
  return trim ? raw.trim() : raw;
}

/** JSON 1 件を link に変換 */
function parseFooterLinkEntry(
  entry: object,
  forEdit: boolean,
): SiteFooterLink | null {
  const label = readLabel(entry, !forEdit);
  const href = readHref(entry, !forEdit);

  if (forEdit) {
    return { label, href };
  }

  if (label === '' || !href.startsWith('/')) {
    return null;
  }

  return { label, href };
}

/** links 配列を変換 */
function parseFooterLinks(entry: object, forEdit: boolean): SiteFooterLink[] {
  const raw = 'links' in entry && Array.isArray(entry.links) ? entry.links : [];
  const links = raw
    .map((child) => {
      if (!child || typeof child !== 'object') {
        return null;
      }

      return parseFooterLinkEntry(child, forEdit);
    })
    .filter((child): child is SiteFooterLink => child !== null);

  if (forEdit && links.length === 0) {
    return [{ label: '', href: '/' }];
  }

  return links;
}

/** JSON 1 件を SiteFooterLinkColumn に変換 */
function parseFooterColumnEntry(
  entry: unknown,
  forEdit: boolean,
): SiteFooterLinkColumn | null {
  if (!entry || typeof entry !== 'object') {
    return null;
  }

  const title = readTitle(entry, !forEdit);
  const links = parseFooterLinks(entry, forEdit);

  if (forEdit) {
    return { title, links };
  }

  if (title === '' || links.length === 0) {
    return null;
  }

  return { title, links };
}

/**
 * フッターリンク列 JSON をパースする（公開表示用）
 *
 * @param json nav_items 形式の JSON 文字列
 */
export function parseFooterLinkColumns(
  json: string | null | undefined,
): SiteFooterLinkColumn[] {
  if (!json?.trim()) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(json);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((entry) => parseFooterColumnEntry(entry, false))
      .filter((column): column is SiteFooterLinkColumn => column !== null);
  } catch {
    return [];
  }
}

/**
 * 管理画面編集用にフッターリンク列 JSON をパースする
 *
 * @param json 保存済み JSON
 */
export function parseFooterLinkColumnsForEdit(
  json: string | null | undefined,
): SiteFooterLinkColumn[] {
  if (!json?.trim()) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(json);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map((entry) => parseFooterColumnEntry(entry, true))
      .filter((column): column is SiteFooterLinkColumn => column !== null);
  } catch {
    return [];
  }
}

/**
 * フッターリンク列を JSON 文字列へ直列化する
 *
 * @param columns リンク列
 */
export function serializeFooterLinkColumns(
  columns: SiteFooterLinkColumn[],
): string {
  return JSON.stringify(columns);
}

/**
 * 公開フッターに載せない href か（管理画面パス）
 *
 * @param href リンク先
 * @param adminBasePath 管理 URL 第1セグメント
 */
export function isAdminAreaFooterHref(
  href: string,
  adminBasePath: string,
): boolean {
  const normalized = href.trim().toLowerCase();
  const adminPrefix = `/${adminBasePath.trim().toLowerCase()}`;

  return (
    normalized === adminPrefix ||
    normalized.startsWith(`${adminPrefix}/`) ||
    normalized === '/admin' ||
    normalized.startsWith('/admin/')
  );
}

/**
 * 管理画面リンクを除いたフッター列を返す
 *
 * @param columns リンク列
 * @param adminBasePath 管理 URL 第1セグメント
 */
export function filterPublicFooterLinkColumns(
  columns: SiteFooterLinkColumn[],
  adminBasePath: string,
): SiteFooterLinkColumn[] {
  return columns
    .map((column) => ({
      title: column.title,
      links: column.links.filter(
        (link) => !isAdminAreaFooterHref(link.href, adminBasePath),
      ),
    }))
    .filter((column) => column.links.length > 0);
}
