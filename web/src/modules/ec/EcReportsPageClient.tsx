'use client';

import { AdminAlertBanner } from '@/components/admin/AdminAlertBanner';
import { AdminPaginatedListSection } from '@/components/admin/AdminPaginatedListSection';
import { AdminButton, AdminPageSection } from '@/components/admin/ui';
import { EcReportsPaymentsListView } from '@/modules/ec/EcReportsPaymentsListView';
import { EcReportsPeriodFilters } from '@/modules/ec/EcReportsPeriodFilters';
import { EcReportsSalesSummary } from '@/modules/ec/EcReportsSalesSummary';
import { EcSubNavFrame } from '@/modules/ec/EcSubNavFrame';
import { useEcReportsPage } from '@/modules/ec/useEcReportsPage';

/** EC 売上・帳票（期間集計＋決済一覧） */
export function EcReportsPageClient() {
  const page = useEcReportsPage();

  return (
    <EcSubNavFrame>
      <AdminPageSection
        title={page.t('ui.ec.reportsHeading')}
        description={page.t('ui.pageMeta.ecReports.description')}
      >
        <EcReportsPeriodFilters
          from={page.draftFrom}
          to={page.draftTo}
          onFromChange={page.setDraftFrom}
          onToChange={page.setDraftTo}
          onApply={page.applyPeriod}
          listSort={page.sort}
          t={page.t}
        />
        {page.periodError ? (
          <AdminAlertBanner tone='error' message={page.periodError} />
        ) : null}
        <div className='mb-4 flex flex-wrap gap-2 print:hidden'>
          <AdminButton
            type='button'
            variant='secondary'
            onClick={page.handlePrint}
          >
            {page.t('ui.ec.reportsPrint')}
          </AdminButton>
          <AdminButton
            type='button'
            variant='secondary'
            onClick={() => {
              void page.handleCsvDownload();
            }}
            disabled={!page.summary || page.csvBusy}
          >
            {page.t('ui.ec.reportsDownloadCsv')}
          </AdminButton>
        </div>
        {page.summaryError ? (
          <AdminAlertBanner tone='error' message={page.summaryError} />
        ) : null}
        {page.summaryLoading && !page.summary ? (
          <p className='mb-4 text-sm text-slate-500'>
            {page.t('ui.common.loading')}
          </p>
        ) : null}
        {page.summary ? (
          <EcReportsSalesSummary summary={page.summary} t={page.t} />
        ) : null}
        <h2 className='mb-3 text-base font-semibold text-slate-900'>
          {page.t('ui.ec.reportsPaymentsHeading')}
        </h2>
        {page.list.error ? (
          <AdminAlertBanner tone='error' message={page.list.error} />
        ) : null}
        <AdminPaginatedListSection
          list={{
            rows: page.list.rows,
            total: page.list.total,
            loading: page.list.loading,
            emptyMessage: page.t('ui.ec.reportsPaymentsEmpty'),
            links: page.list.links,
            followLink: page.list.followLink,
            perPage: page.list.perPage,
            onPerPageChange: page.list.setPerPage,
          }}
          t={page.t}
          perPageId='ec-reports-payments-per-page'
        >
          <EcReportsPaymentsListView
            rows={page.list.rows}
            formatDateTime={page.formatDateTime}
            t={page.t}
          />
        </AdminPaginatedListSection>
      </AdminPageSection>
    </EcSubNavFrame>
  );
}
