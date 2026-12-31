/** 列ヘッダークリック時の sort/dir トグル */
export function toggleListSort(
  currentSort: string,
  currentDir: string,
  columnKey: string,
): { sort: string; dir: 'asc' | 'desc' } {
  return {
    sort: columnKey,
    dir: currentSort === columnKey && currentDir === 'asc' ? 'desc' : 'asc',
  };
}

/** 管理一覧のソート state（列ヘッダー ↔ API sort/dir） */
export type AdminListSortProps = {
  sort: string;
  dir: string;
  onSort: (next: { sort: string; dir: 'asc' | 'desc' }) => void;
};
