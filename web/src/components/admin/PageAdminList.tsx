import { AdminLink } from '@/components/admin/AdminLink';
import { AdminSortableTh } from '@/components/admin/AdminSortableTh';
import {
  AdminBadge,
  AdminDesktopOnly,
  AdminIconActionButton,
  AdminIconActionLink,
  AdminListCard,
  AdminMobileList,
  AdminTable,
  AdminTableBody,
  AdminTableHead,
  AdminTableTd,
  AdminTableTh,
} from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import {
  translateAdminEnum,
  translatePageVisibility,
  type AdminTranslateFn,
} from '@/lib/adminI18nHelpers';
import { adminDetailHrefWithListBack } from '@/lib/adminListBackNav';
import { isArticlesParentPage } from '@/lib/articlesListPage';
import type { AdminListSortProps } from '@/lib/listSort';

/** 固定ページ一覧行 */
export interface AdminPageRow {
  id: number;
  title: string;
  slug: string;
  pageType: string;
  status: string;
  visibility: string;
}

/** 一覧の種別表示（親記事一覧は役割名） */
function pageTypeLabel(t: AdminTranslateFn, row: AdminPageRow): string {
  if (isArticlesParentPage(row)) {
    return t('ui.pages.articlesParentRole');
  }
  if (row.pageType === 'articles') {
    return t('ui.pages.articlesHubRole');
  }
  return translateAdminEnum(t, 'pageType', row.pageType);
}

/** 固定ページ一覧の操作ボタン */
function PageRowActions({
  row,
  editHref,
  onRemove,
}: {
  row: AdminPageRow;
  editHref: string;
  onRemove: (id: number, label?: string) => void;
}) {
  const parent = isArticlesParentPage(row);

  return (
    <div className='flex flex-wrap items-center gap-2'>
      <AdminIconActionLink action='edit' href={editHref} />
      {!parent && (
        <AdminIconActionButton
          action='delete'
          onClick={() => void onRemove(row.id, row.title)}
        />
      )}
    </div>
  );
}

/** 固定ページ一覧テーブル行 */
function PageTableRow({
  row,
  editHref,
  onRemove,
}: {
  row: AdminPageRow;
  editHref: string;
  onRemove: (id: number, label?: string) => void;
}) {
  const { t } = useAdminI18n();

  return (
    <tr>
      <AdminTableTd>
        <AdminLink
          href={editHref}
          className='font-medium text-slate-900 hover:underline'
        >
          {row.title}
        </AdminLink>
        <p className='text-xs text-slate-500'>
          {t('ui.common.slugWithValue', { slug: row.slug })}
        </p>
      </AdminTableTd>
      <AdminTableTd>{pageTypeLabel(t, row)}</AdminTableTd>
      <AdminTableTd>
        <AdminBadge>{translateAdminEnum(t, 'status', row.status)}</AdminBadge>
      </AdminTableTd>
      <AdminTableTd>{translatePageVisibility(t, row.visibility)}</AdminTableTd>
      <AdminTableTd>
        <PageRowActions row={row} editHref={editHref} onRemove={onRemove} />
      </AdminTableTd>
    </tr>
  );
}

/** 固定ページ一覧デスクトップテーブル */
function PageAdminTable({
  rows,
  listHref,
  onRemove,
  sort,
  dir,
  onSort,
}: {
  rows: AdminPageRow[];
  listHref: string;
  onRemove: (id: number, label?: string) => void;
} & AdminListSortProps) {
  const { t } = useAdminI18n();

  return (
    <AdminDesktopOnly>
      <AdminTable>
        <AdminTableHead>
          <tr>
            <AdminSortableTh
              sortKey='title'
              activeSort={sort}
              activeDir={dir}
              onSort={onSort}
            >
              {t('ui.common.title')}
            </AdminSortableTh>
            <AdminSortableTh
              sortKey='pageType'
              activeSort={sort}
              activeDir={dir}
              onSort={onSort}
            >
              {t('ui.common.type')}
            </AdminSortableTh>
            <AdminSortableTh
              sortKey='status'
              activeSort={sort}
              activeDir={dir}
              onSort={onSort}
            >
              {t('ui.forms.status')}
            </AdminSortableTh>
            <AdminSortableTh
              sortKey='visibility'
              activeSort={sort}
              activeDir={dir}
              onSort={onSort}
            >
              {t('ui.lists.visibility')}
            </AdminSortableTh>
            <AdminTableTh>{t('ui.common.actions')}</AdminTableTh>
          </tr>
        </AdminTableHead>
        <AdminTableBody>
          {rows.map((row) => {
            const editHref = adminDetailHrefWithListBack(
              `/admin/pages/${row.id}`,
              listHref,
            );

            return (
              <PageTableRow
                key={row.id}
                row={row}
                editHref={editHref}
                onRemove={onRemove}
              />
            );
          })}
        </AdminTableBody>
      </AdminTable>
    </AdminDesktopOnly>
  );
}

/** 固定ページ一覧（モバイルカード / デスクトップテーブル） */
export function PageAdminList({
  rows,
  listHref,
  onRemove,
  sort,
  dir,
  onSort,
}: {
  rows: AdminPageRow[];
  listHref: string;
  onRemove: (id: number, label?: string) => void;
} & AdminListSortProps) {
  const { t } = useAdminI18n();

  return (
    <>
      <AdminMobileList>
        {rows.map((r) => {
          const editHref = adminDetailHrefWithListBack(
            `/admin/pages/${r.id}`,
            listHref,
          );

          return (
            <AdminListCard
              key={r.id}
              title={
                <AdminLink
                  href={editHref}
                  className='block text-base font-semibold text-slate-900 hover:underline'
                >
                  {r.title}
                </AdminLink>
              }
              subtitle={t('ui.common.slugWithValue', { slug: r.slug })}
              badge={
                <AdminBadge>
                  {translateAdminEnum(t, 'status', r.status)}
                </AdminBadge>
              }
              meta={`${pageTypeLabel(t, r)} · ${translatePageVisibility(t, r.visibility)}`}
              actions={
                <PageRowActions
                  row={r}
                  editHref={editHref}
                  onRemove={onRemove}
                />
              }
            />
          );
        })}
      </AdminMobileList>

      <PageAdminTable
        rows={rows}
        listHref={listHref}
        onRemove={onRemove}
        sort={sort}
        dir={dir}
        onSort={onSort}
      />
    </>
  );
}
