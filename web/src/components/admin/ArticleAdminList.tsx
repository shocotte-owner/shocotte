import { AdminLink } from '@/components/admin/AdminLink';
import {
  AdminOrderRowActions,
  type AdminOrderControls,
} from '@/components/admin/AdminOrderRowActions';
import { AdminSortableTh } from '@/components/admin/AdminSortableTh';
import {
  AdminBadge,
  AdminButton,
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
  translateArticleVisibility,
} from '@/lib/adminI18nHelpers';
import { adminDetailHrefWithListBack } from '@/lib/adminListBackNav';
import type { AdminListSortProps } from '@/lib/listSort';

/** 記事一覧行 */
export interface AdminArticleRow {
  id: number;
  title: string;
  slug: string;
  status: string;
  visibility: string;
  updatedAt: string;
  categoryLabels?: string[];
  tagLabels?: string[];
}

/** タクソノミーラベルを表示用に結合 */
function formatTaxonomyLabels(labels: string[] | undefined): string {
  if (!labels || labels.length === 0) {
    return '—';
  }

  return labels.join(', ');
}

/** 記事一覧の操作（公開は文言、編集・削除はアイコン） */
function ArticleRowActions({
  row,
  editHref,
  onRemove,
  onPublish,
  order,
}: {
  row: AdminArticleRow;
  editHref: string;
  onRemove: (id: number, label?: string) => void;
  onPublish?: (id: number, label?: string) => void;
  order?: AdminOrderControls;
}) {
  const { t } = useAdminI18n();

  if (order) {
    return <AdminOrderRowActions id={row.id} order={order} t={t} />;
  }

  return (
    <div className='flex flex-wrap items-center gap-2'>
      {row.status === 'draft' && onPublish && (
        <AdminButton
          className='px-3 py-1.5'
          onClick={() => onPublish(row.id, row.title)}
        >
          {t('ui.common.publish')}
        </AdminButton>
      )}
      <AdminIconActionLink action='edit' href={editHref} />
      <AdminIconActionButton
        action='delete'
        onClick={() => onRemove(row.id, row.title)}
      />
    </div>
  );
}

/** 記事一覧テーブル行 */
function ArticleTableRow({
  row,
  editHref,
  onRemove,
  onPublish,
  order,
}: {
  row: AdminArticleRow;
  editHref: string;
  onRemove: (id: number, label?: string) => void;
  onPublish?: (id: number, label?: string) => void;
  order?: AdminOrderControls;
}) {
  const { t, formatDate } = useAdminI18n();

  return (
    <tr>
      <AdminTableTd>
        {order ? (
          <span className='font-medium text-slate-900'>{row.title}</span>
        ) : (
          <AdminLink
            href={editHref}
            className='font-medium text-slate-900 hover:underline'
          >
            {row.title}
          </AdminLink>
        )}
        <p className='text-xs text-slate-500'>
          {t('ui.common.slugWithValue', { slug: row.slug })}
        </p>
      </AdminTableTd>
      <AdminTableTd>
        <AdminBadge>{translateAdminEnum(t, 'status', row.status)}</AdminBadge>
      </AdminTableTd>
      <AdminTableTd>
        {translateArticleVisibility(t, row.visibility)}
      </AdminTableTd>
      <AdminTableTd className='max-w-[10rem] truncate text-sm text-slate-600'>
        {formatTaxonomyLabels(row.categoryLabels)}
      </AdminTableTd>
      <AdminTableTd className='max-w-[10rem] truncate text-sm text-slate-600'>
        {formatTaxonomyLabels(row.tagLabels)}
      </AdminTableTd>
      <AdminTableTd>{formatDate(row.updatedAt)}</AdminTableTd>
      <AdminTableTd>
        <ArticleRowActions
          row={row}
          editHref={editHref}
          onRemove={onRemove}
          onPublish={onPublish}
          order={order}
        />
      </AdminTableTd>
    </tr>
  );
}

/** 記事一覧デスクトップテーブル */
function ArticleAdminTable({
  rows,
  listHref,
  onRemove,
  onPublish,
  order,
  sort,
  dir,
  onSort,
}: {
  rows: AdminArticleRow[];
  listHref: string;
  onRemove: (id: number, label?: string) => void;
  onPublish?: (id: number, label?: string) => void;
  order?: AdminOrderControls;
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
              disabled={order !== undefined}
            >
              {t('ui.common.title')}
            </AdminSortableTh>
            <AdminSortableTh
              sortKey='status'
              activeSort={sort}
              activeDir={dir}
              onSort={onSort}
              disabled={order !== undefined}
            >
              {t('ui.forms.status')}
            </AdminSortableTh>
            <AdminSortableTh
              sortKey='visibility'
              activeSort={sort}
              activeDir={dir}
              onSort={onSort}
              disabled={order !== undefined}
            >
              {t('ui.lists.visibility')}
            </AdminSortableTh>
            <AdminTableTh>{t('ui.lists.categories')}</AdminTableTh>
            <AdminTableTh>{t('ui.lists.tags')}</AdminTableTh>
            <AdminSortableTh
              sortKey='updatedAt'
              activeSort={sort}
              activeDir={dir}
              onSort={onSort}
              disabled={order !== undefined}
            >
              {t('ui.common.updatedAt')}
            </AdminSortableTh>
            <AdminTableTh>{t('ui.common.actions')}</AdminTableTh>
          </tr>
        </AdminTableHead>
        <AdminTableBody>
          {rows.map((row) => {
            const editHref = adminDetailHrefWithListBack(
              `/admin/articles/${row.id}`,
              listHref,
            );

            return (
              <ArticleTableRow
                key={row.id}
                row={row}
                editHref={editHref}
                onRemove={onRemove}
                onPublish={onPublish}
                order={order}
              />
            );
          })}
        </AdminTableBody>
      </AdminTable>
    </AdminDesktopOnly>
  );
}

/** 記事一覧（モバイルカード / デスクトップテーブル） */
export function ArticleAdminList({
  rows,
  listHref,
  onRemove,
  onPublish,
  order,
  sort,
  dir,
  onSort,
}: {
  rows: AdminArticleRow[];
  /** 現在の一覧 URL（from 用） */
  listHref: string;
  onRemove: (id: number, label?: string) => void;
  onPublish?: (id: number, label?: string) => void;
  order?: AdminOrderControls;
} & AdminListSortProps) {
  const { t, formatDate } = useAdminI18n();

  return (
    <>
      <AdminMobileList>
        {rows.map((r) => {
          const editHref = adminDetailHrefWithListBack(
            `/admin/articles/${r.id}`,
            listHref,
          );

          return (
            <AdminListCard
              key={r.id}
              title={
                order ? (
                  <span className='block text-base font-semibold text-slate-900'>
                    {r.title}
                  </span>
                ) : (
                  <AdminLink
                    href={editHref}
                    className='block text-base font-semibold text-slate-900 hover:underline'
                  >
                    {r.title}
                  </AdminLink>
                )
              }
              subtitle={t('ui.common.slugWithValue', { slug: r.slug })}
              badge={
                <AdminBadge>
                  {translateAdminEnum(t, 'status', r.status)}
                </AdminBadge>
              }
              meta={`${translateArticleVisibility(t, r.visibility)} · ${formatTaxonomyLabels(r.categoryLabels)} · ${formatTaxonomyLabels(r.tagLabels)} · ${formatDate(r.updatedAt)}`}
              actions={
                <ArticleRowActions
                  row={r}
                  editHref={editHref}
                  onRemove={onRemove}
                  onPublish={onPublish}
                  order={order}
                />
              }
            />
          );
        })}
      </AdminMobileList>

      <ArticleAdminTable
        rows={rows}
        listHref={listHref}
        onRemove={onRemove}
        onPublish={onPublish}
        order={order}
        sort={sort}
        dir={dir}
        onSort={onSort}
      />
    </>
  );
}
