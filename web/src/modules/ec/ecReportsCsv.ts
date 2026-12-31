import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import type { EcCurrencyDisplay } from '@/lib/ecCurrency';
import {
  ecPaymentMethodLabel,
  formatEcOrderAmount,
} from '@/modules/ec/ecOrderStatus';
import type { EcReportPaymentRow, EcSalesReport } from '@/modules/ec/types';

/**
 * CSV 1 セルをエスケープする
 *
 * @param value 生値
 */
function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }

  return value;
}

/**
 * 売上集計と決済一覧から CSV 文字列を作る
 *
 * @param summary  売上集計
 * @param payments 決済行
 * @param t        管理翻訳
 * @param display 記号・名称。未設定は null
 */
export function buildEcReportsCsv(
  summary: EcSalesReport,
  payments: EcReportPaymentRow[],
  t: AdminTranslateFn,
  display: EcCurrencyDisplay,
): string {
  const lines: string[] = [];
  lines.push(csvCell(t('ui.ec.reportsCsvSalesSection')));
  lines.push(
    [csvCell(t('ui.ec.reportsPeriodFrom')), csvCell(summary.from)].join(','),
  );
  lines.push(
    [csvCell(t('ui.ec.reportsPeriodTo')), csvCell(summary.to)].join(','),
  );
  lines.push(
    [
      csvCell(t('ui.ec.reportsOrderCount')),
      csvCell(String(summary.orderCount)),
    ].join(','),
  );
  lines.push(
    [
      csvCell(t('ui.ec.reportsTotalAmount')),
      csvCell(
        formatEcOrderAmount(summary.totalAmount, summary.currencyCode, display),
      ),
      csvCell(summary.currencyCode),
    ].join(','),
  );
  lines.push('');
  lines.push(csvCell(t('ui.ec.reportsByMethod')));
  lines.push(
    [
      csvCell(t('ui.ec.reportsCsvMethod')),
      csvCell(t('ui.ec.reportsOrderCount')),
      csvCell(t('ui.ec.reportsCsvAmount')),
    ].join(','),
  );
  for (const row of summary.byPaymentMethod) {
    lines.push(
      [
        csvCell(ecPaymentMethodLabel(t, row.method)),
        csvCell(String(row.orderCount)),
        csvCell(
          formatEcOrderAmount(row.totalAmount, summary.currencyCode, display),
        ),
      ].join(','),
    );
  }
  lines.push('');
  lines.push(csvCell(t('ui.ec.reportsCsvPaymentsSection')));
  lines.push(
    [
      csvCell(t('ui.ec.reportsCsvOrderNumber')),
      csvCell(t('ui.ec.reportsCsvMethod')),
      csvCell(t('ui.ec.reportsCsvPaidAt')),
      csvCell(t('ui.ec.reportsCsvAmount')),
      csvCell(t('ui.ec.reportsCsvCurrency')),
    ].join(','),
  );
  for (const payment of payments) {
    lines.push(
      [
        csvCell(payment.orderNumber ?? ''),
        csvCell(ecPaymentMethodLabel(t, payment.method)),
        csvCell(payment.paidAt ?? ''),
        csvCell(String(payment.amount)),
        csvCell(payment.currencyCode),
      ].join(','),
    );
  }

  return `${lines.join('\n')}\n`;
}

/**
 * CSV をブラウザでダウンロードする
 *
 * @param csv      CSV 本文
 * @param filename ファイル名
 */
export function downloadEcReportsCsv(csv: string, filename: string): void {
  const blob = new Blob([`\uFEFF${csv}`], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
