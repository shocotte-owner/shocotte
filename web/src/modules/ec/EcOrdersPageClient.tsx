'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminPaginatedListSection } from '@/components/admin/AdminPaginatedListSection';
import { AdminPageSection } from '@/components/admin/ui';
import { useAdminI18n } from '@/hooks/useAdminI18n';
import { EcOrdersListFilters } from '@/modules/ec/EcOrdersListFilters';
import { EcOrdersListView } from '@/modules/ec/EcOrdersListView';
import { EcSubNavFrame } from '@/modules/ec/EcSubNavFrame';
import { useEcOrdersListPage } from '@/modules/ec/useEcOrdersListPage';

/** 注文一覧（検索・ゲストのみ・ページネーション） */
export function EcOrdersPageClient() {
  const { t, formatDateTime } = useAdminI18n();
  const page = useEcOrdersListPage();

  return (
    <EcSubNavFrame>
      <AdminPageSection
        title={t('ui.ec.ordersHeading')}
        description={t('ui.pageMeta.ecOrders.description')}
      >
        {page.list.error ? (
          <AdminAlertBanner tone='error' message={page.list.error} />
        ) : null}
        <EcOrdersListFilters
          q={page.q}
          status={page.status}
          guestOnly={page.guestOnly}
          t={t}
          listSort={page.sort}
          onChange={page.setFilters}
        />
        <AdminPaginatedListSection
          list={{
            rows: page.list.rows,
            total: page.list.total,
            loading: page.list.loading,
            emptyMessage: t('ui.ec.ordersEmpty'),
            links: page.list.links,
            followLink: page.list.followLink,
            perPage: page.list.perPage,
            onPerPageChange: page.list.setPerPage,
          }}
          t={t}
          perPageId='ec-orders-per-page'
        >
          <EcOrdersListView
            rows={page.list.rows}
            listHref={page.list.listHref}
            formatDateTime={formatDateTime}
            t={t}
          />
        </AdminPaginatedListSection>
      </AdminPageSection>
    </EcSubNavFrame>
  );
}
