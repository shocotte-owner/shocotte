import {
  AdminDesktopOnly,
  AdminPanel,
  AdminTable,
  AdminTableBody,
  AdminTableHead,
  AdminTableTd,
  AdminTableTh,
} from '@/components/admin/ui';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { EcCurrencyDisplay } from '@/lib/ecCurrency';
import {
  ecPaymentMethodLabel,
  formatEcOrderAmount,
} from '@/modules/ec/ecOrderStatus';
import type {
  EcSalesReport,
  EcSalesReportMethodBreakdown,
} from '@/modules/ec/types';
import { useEcCurrencyDisplay } from '@/modules/ec/useEcCurrencyDisplay';

/** 決済手段別内訳 */
function EcReportsMethodBreakdown({
  rows,
  currencyCode,
  t,
  currencyDisplay,
}: {
  rows: EcSalesReportMethodBreakdown[];
  currencyCode: string;
  t: AdminTranslateFn;
  currencyDisplay: EcCurrencyDisplay;
}) {
  return (
    <div className='mt-4'>
      <h3 className='text-sm font-medium text-slate-800'>
        {t('ui.ec.reportsByMethod')}
      </h3>
      <AdminDesktopOnly>
        <div className='mt-2'>
          <AdminTable>
            <AdminTableHead>
              <tr>
                <AdminTableTh>{t('ui.ec.reportsCsvMethod')}</AdminTableTh>
                <AdminTableTh>{t('ui.ec.reportsOrderCount')}</AdminTableTh>
                <AdminTableTh>{t('ui.ec.reportsCsvAmount')}</AdminTableTh>
              </tr>
            </AdminTableHead>
            <AdminTableBody>
              {rows.map((row) => (
                <tr key={row.method}>
                  <AdminTableTd>
                    {ecPaymentMethodLabel(t, row.method)}
                  </AdminTableTd>
                  <AdminTableTd>{row.orderCount}</AdminTableTd>
                  <AdminTableTd>
                    {formatEcOrderAmount(
                      row.totalAmount,
                      currencyCode,
                      currencyDisplay,
                    )}
                  </AdminTableTd>
                </tr>
              ))}
            </AdminTableBody>
          </AdminTable>
        </div>
      </AdminDesktopOnly>
      <ul className='mt-2 space-y-2 md:hidden'>
        {rows.map((row) => (
          <li
            key={row.method}
            className='rounded border border-slate-200 px-3 py-2 text-sm'
          >
            <div className='font-medium text-slate-900'>
              {ecPaymentMethodLabel(t, row.method)}
            </div>
            <div className='text-slate-600'>
              {t('ui.ec.reportsOrderCount')}: {row.orderCount}
            </div>
            <div className='text-slate-600'>
              {formatEcOrderAmount(
                row.totalAmount,
                currencyCode,
                currencyDisplay,
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** 売上期間集計の表示 */
export function EcReportsSalesSummary({
  summary,
  t,
}: {
  summary: EcSalesReport;
  t: AdminTranslateFn;
}) {
  const currencyDisplay = useEcCurrencyDisplay();

  return (
    <AdminPanel className='mb-6'>
      <h2 className='text-base font-semibold text-slate-900'>
        {t('ui.ec.reportsSalesHeading')}
      </h2>
      <p className='mt-1 text-sm text-slate-500'>
        {summary.from} – {summary.to}
      </p>
      <dl className='mt-4 grid gap-3 sm:grid-cols-2'>
        <div>
          <dt className='text-xs text-slate-500'>
            {t('ui.ec.reportsOrderCount')}
          </dt>
          <dd className='text-lg font-semibold text-slate-900'>
            {summary.orderCount}
          </dd>
        </div>
        <div>
          <dt className='text-xs text-slate-500'>
            {t('ui.ec.reportsTotalAmount')}
          </dt>
          <dd className='text-lg font-semibold text-slate-900'>
            {formatEcOrderAmount(
              summary.totalAmount,
              summary.currencyCode,
              currencyDisplay,
            )}
          </dd>
        </div>
      </dl>
      {summary.byPaymentMethod.length > 0 ? (
        <EcReportsMethodBreakdown
          rows={summary.byPaymentMethod}
          currencyCode={summary.currencyCode}
          currencyDisplay={currencyDisplay}
          t={t}
        />
      ) : null}
    </AdminPanel>
  );
}
