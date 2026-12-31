import type { FooterColumnDraft } from '@/lib/footerSettingsTranslatable';
import type {
  SiteFooterLink,
  SiteFooterLinkColumn,
} from '@/lib/siteFooterLinkColumns';

/** 表示用列 1 件を編集中 locale だけの draft へ */
function columnToDraftAtLocale(
  column: SiteFooterLinkColumn,
  editLocale: string,
): FooterColumnDraft {
  return {
    titleMap: { [editLocale]: column.title },
    links: column.links.map((link) => ({
      labelMap: { [editLocale]: link.label },
      href: link.href,
    })),
  };
}

/** draft を編集中 locale の表示用列へ投影する（削除突き合わせ用） */
function projectForCompare(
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

/** 既存 draft と表示変更を 1 件分マージする */
function mergeColumnChange(
  previous: FooterColumnDraft | undefined,
  column: SiteFooterLinkColumn,
  editLocale: string,
): FooterColumnDraft {
  const prevTitle = previous?.titleMap ?? {};
  const prevLinks = previous?.links ?? [];

  return {
    titleMap: { ...prevTitle, [editLocale]: column.title },
    links: column.links.map((link, linkIndex) => {
      const prevLink = prevLinks[linkIndex];

      return {
        labelMap: {
          ...(prevLink?.labelMap ?? {}),
          [editLocale]: link.label,
        },
        href: link.href,
      };
    }),
  };
}

/** 表示用列が同じか（構造変更の突き合わせ用） */
function columnsEqual(
  a: SiteFooterLinkColumn[],
  b: SiteFooterLinkColumn[],
): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** 末尾 1 件追加としてマージする */
function applyAppendChange(
  drafts: FooterColumnDraft[],
  nextColumns: SiteFooterLinkColumn[],
  editLocale: string,
): FooterColumnDraft[] | null {
  if (nextColumns.length !== drafts.length + 1) {
    return null;
  }

  const prefix = nextColumns.slice(0, drafts.length);
  const appended = nextColumns[nextColumns.length - 1];
  if (!appended) {
    return null;
  }

  return [
    ...prefix.map((column, index) =>
      mergeColumnChange(drafts[index], column, editLocale),
    ),
    columnToDraftAtLocale(appended, editLocale),
  ];
}

/** 1 件削除としてマージする */
function applyRemoveChange(
  drafts: FooterColumnDraft[],
  nextColumns: SiteFooterLinkColumn[],
  editLocale: string,
): FooterColumnDraft[] | null {
  if (nextColumns.length !== drafts.length - 1) {
    return null;
  }

  for (let removed = 0; removed < drafts.length; removed++) {
    const remaining = drafts.filter((_, i) => i !== removed);
    if (columnsEqual(projectForCompare(remaining, editLocale), nextColumns)) {
      return remaining.map((draft, index) =>
        mergeColumnChange(draft, nextColumns[index]!, editLocale),
      );
    }
  }

  return null;
}

/**
 * 表示用列の変更を draft の編集中 locale へ反映する
 *
 * 末尾追加・1 件削除は他 locale の文言を残す。それ以外の長さ変更は編集中 locale だけで組み直す
 */
export function applyFooterLinkColumnsChange(
  drafts: FooterColumnDraft[],
  nextColumns: SiteFooterLinkColumn[],
  editLocale: string,
): FooterColumnDraft[] {
  if (nextColumns.length === drafts.length) {
    return nextColumns.map((column, index) =>
      mergeColumnChange(drafts[index], column, editLocale),
    );
  }

  const appended = applyAppendChange(drafts, nextColumns, editLocale);
  if (appended) {
    return appended;
  }

  const removed = applyRemoveChange(drafts, nextColumns, editLocale);
  if (removed) {
    return removed;
  }

  return nextColumns.map((column) => columnToDraftAtLocale(column, editLocale));
}
