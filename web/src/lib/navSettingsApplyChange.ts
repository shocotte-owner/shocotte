import type { NavItemDraft } from '@/lib/navSettingsTranslatable';
import type { SiteNavItem } from '@/lib/siteNavItems';
import { match } from 'ts-pattern';

/** 表示用 SiteNavItem 1 件を編集中 locale だけの draft へ */
function siteNavItemToDraftAtLocale(
  item: SiteNavItem,
  editLocale: string,
): NavItemDraft {
  return match(item)
    .with({ type: 'link' }, (link) => ({
      type: 'link' as const,
      labelMap: { [editLocale]: link.label },
      href: link.href,
    }))
    .with({ type: 'dropdown' }, (dropdown) => ({
      type: 'dropdown' as const,
      labelMap: { [editLocale]: dropdown.label },
      children: dropdown.children.map((child) => ({
        type: 'link' as const,
        labelMap: { [editLocale]: child.label },
        href: child.href,
      })),
    }))
    .exhaustive();
}

/** draft を編集中 locale の表示用列へ投影する（削除突き合わせ用） */
function projectForCompare(
  drafts: NavItemDraft[],
  editLocale: string,
): SiteNavItem[] {
  return drafts.map((draft) =>
    match(draft)
      .with({ type: 'link' }, (link) => ({
        type: 'link' as const,
        label: link.labelMap[editLocale] ?? '',
        href: link.href,
      }))
      .with({ type: 'dropdown' }, (dropdown) => ({
        type: 'dropdown' as const,
        label: dropdown.labelMap[editLocale] ?? '',
        children: dropdown.children.map((child) => ({
          type: 'link' as const,
          label: child.labelMap[editLocale] ?? '',
          href: child.href,
        })),
      }))
      .exhaustive(),
  );
}

/** 既存 draft と表示変更を 1 件分マージする */
function mergeNavItemChange(
  previous: NavItemDraft | undefined,
  item: SiteNavItem,
  editLocale: string,
): NavItemDraft {
  return match(item)
    .with({ type: 'link' }, (link) => {
      const prevMap = previous?.type === 'link' ? previous.labelMap : {};

      return {
        type: 'link' as const,
        labelMap: { ...prevMap, [editLocale]: link.label },
        href: link.href,
      };
    })
    .with({ type: 'dropdown' }, (dropdown) => {
      const prevMap = previous?.type === 'dropdown' ? previous.labelMap : {};
      const prevChildren =
        previous?.type === 'dropdown' ? previous.children : [];

      return {
        type: 'dropdown' as const,
        labelMap: { ...prevMap, [editLocale]: dropdown.label },
        children: dropdown.children.map((child, childIndex) => {
          const prevChild = prevChildren[childIndex];

          return {
            type: 'link' as const,
            labelMap: {
              ...(prevChild?.labelMap ?? {}),
              [editLocale]: child.label,
            },
            href: child.href,
          };
        }),
      };
    })
    .exhaustive();
}

/** 表示用ナビ列が同じか（構造変更の突き合わせ用） */
function siteNavItemsEqual(a: SiteNavItem[], b: SiteNavItem[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** 末尾 1 件追加としてマージする */
function applyAppendChange(
  drafts: NavItemDraft[],
  nextItems: SiteNavItem[],
  editLocale: string,
): NavItemDraft[] | null {
  if (nextItems.length !== drafts.length + 1) {
    return null;
  }

  const prefix = nextItems.slice(0, drafts.length);
  const appended = nextItems[nextItems.length - 1];
  if (!appended) {
    return null;
  }

  return [
    ...prefix.map((item, index) =>
      mergeNavItemChange(drafts[index], item, editLocale),
    ),
    siteNavItemToDraftAtLocale(appended, editLocale),
  ];
}

/** 1 件削除としてマージする */
function applyRemoveChange(
  drafts: NavItemDraft[],
  nextItems: SiteNavItem[],
  editLocale: string,
): NavItemDraft[] | null {
  if (nextItems.length !== drafts.length - 1) {
    return null;
  }

  for (let removed = 0; removed < drafts.length; removed++) {
    const remaining = drafts.filter((_, i) => i !== removed);
    if (
      siteNavItemsEqual(projectForCompare(remaining, editLocale), nextItems)
    ) {
      return remaining.map((draft, index) =>
        mergeNavItemChange(draft, nextItems[index]!, editLocale),
      );
    }
  }

  return null;
}

/**
 * 表示用 SiteNavItem 列の変更を draft の編集中 locale へ反映する
 *
 * 末尾追加・1 件削除は他 locale の label を残す。それ以外の長さ変更は編集中 locale だけで組み直す
 */
export function applyNavItemsChange(
  drafts: NavItemDraft[],
  nextItems: SiteNavItem[],
  editLocale: string,
): NavItemDraft[] {
  if (nextItems.length === drafts.length) {
    return nextItems.map((item, index) =>
      mergeNavItemChange(drafts[index], item, editLocale),
    );
  }

  const appended = applyAppendChange(drafts, nextItems, editLocale);
  if (appended) {
    return appended;
  }

  const removed = applyRemoveChange(drafts, nextItems, editLocale);
  if (removed) {
    return removed;
  }

  return nextItems.map((item) => siteNavItemToDraftAtLocale(item, editLocale));
}
