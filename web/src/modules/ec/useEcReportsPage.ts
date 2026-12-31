import { useAdminI18n } from '@/hooks/useAdminI18n';
import { getApiErrorState } from '@/hooks/useAdminList';
import { usePaginatedList } from '@/hooks/usePaginatedList';
import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import { apiGet } from '@/lib/browserClient';
import type { EcCurrencyDisplay } from '@/lib/ecCurrency';
import type { AdminListSortProps } from '@/lib/listSort';
import { withListQuery } from '@/lib/pagination';
import type { Paginated } from '@/lib/types';
import {
  buildEcReportsCsv,
  downloadEcReportsCsv,
} from '@/modules/ec/ecReportsCsv';
import type { EcReportPaymentRow, EcSalesReport } from '@/modules/ec/types';
import { useEcCurrencyDisplay } from '@/modules/ec/useEcCurrencyDisplay';
import { useCallback, useEffect, useMemo, useState } from 'react';

/** 今日（ローカル）を Y-m-d にする */
function localDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

/** 当月1日〜今日 */
function defaultReportPeriod(): { from: string; to: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);

  return { from: localDateString(start), to: localDateString(now) };
}

/** 期間が有効か（両方あり・to >= from） */
function isValidPeriod(from: string, to: string): boolean {
  return from !== '' && to !== '' && to >= from;
}

/**
 * 決済一覧を CSV 用に全ページ集める
 *
 * @param from    開始日
 * @param to      終了日
 * @param perPage 1 ページ件数
 * @param sort    並び替え列
 * @param dir     並び替え方向
 */
async function fetchPaymentsForCsv(
  from: string,
  to: string,
  perPage: number,
  sort: string,
  dir: string,
): Promise<EcReportPaymentRow[]> {
  const rows: EcReportPaymentRow[] = [];
  let page = 1;
  let lastPage = 1;

  do {
    const res = await apiGet<Paginated<EcReportPaymentRow>>(
      withListQuery(
        '/admin/ec/reports/payments',
        { from, to, sort, dir, perPage: String(perPage) },
        page,
      ),
    );
    rows.push(...res.data);
    lastPage = res.lastPage ?? 1;
    page += 1;
  } while (page <= lastPage);

  return rows;
}

/**
 * 売上期間集計を取得する
 *
 * @param from 開始日
 * @param to   終了日
 */
async function fetchSalesSummary(
  from: string,
  to: string,
): Promise<EcSalesReport> {
  return apiGet(
    withListQuery('/admin/ec/reports/sales', {
      from,
      to,
    }),
  );
}

/**
 * 集計と決済一覧を CSV として保存する
 *
 * @param summary         売上集計
 * @param from            開始日
 * @param to              終了日
 * @param perPage         1 ページ件数
 * @param sort            並び替え列
 * @param dir             並び替え方向
 * @param t               管理翻訳
 * @param currencyDisplay 通貨表示
 */
async function exportReportsCsv(
  summary: EcSalesReport,
  from: string,
  to: string,
  perPage: number,
  sort: string,
  dir: string,
  t: AdminTranslateFn,
  currencyDisplay: EcCurrencyDisplay,
): Promise<void> {
  const payments = await fetchPaymentsForCsv(from, to, perPage, sort, dir);
  downloadEcReportsCsv(
    buildEcReportsCsv(summary, payments, t, currencyDisplay),
    `ec-reports-${from}_${to}.csv`,
  );
}

/**
 * 下書き期間を適用する。不正ならエラーだけ立てる
 *
 * @param draftFrom       下書き開始日
 * @param draftTo         下書き終了日
 * @param invalidMessage  不正時の文言
 * @param setPeriodError  期間エラー
 * @param setAppliedFrom  適用開始日
 * @param setAppliedTo    適用終了日
 */
function applyDraftPeriod(
  draftFrom: string,
  draftTo: string,
  invalidMessage: string,
  setPeriodError: (value: string | null) => void,
  setAppliedFrom: (value: string) => void,
  setAppliedTo: (value: string) => void,
): void {
  if (!isValidPeriod(draftFrom, draftTo)) {
    setPeriodError(invalidMessage);

    return;
  }
  setPeriodError(null);
  setAppliedFrom(draftFrom);
  setAppliedTo(draftTo);
}

/**
 * 集計があるときだけ CSV を書き出す
 *
 * @param summary         売上集計
 * @param csvBusy         出力中か
 * @param appliedFrom     適用開始日
 * @param appliedTo       適用終了日
 * @param perPage         1 ページ件数
 * @param sort            並び替え列
 * @param dir             並び替え方向
 * @param t               管理翻訳
 * @param currencyDisplay 通貨表示
 * @param setCsvBusy      出力中フラグ
 * @param setSummaryError 失敗バナー
 */
async function runCsvExport(
  summary: EcSalesReport | null,
  csvBusy: boolean,
  appliedFrom: string,
  appliedTo: string,
  perPage: number,
  sort: string,
  dir: string,
  t: AdminTranslateFn,
  currencyDisplay: EcCurrencyDisplay,
  setCsvBusy: (value: boolean) => void,
  setSummaryError: (value: string | null) => void,
): Promise<void> {
  if (!summary || csvBusy) {
    return;
  }
  setCsvBusy(true);
  try {
    await exportReportsCsv(
      summary,
      appliedFrom,
      appliedTo,
      perPage,
      sort,
      dir,
      t,
      currencyDisplay,
    );
  } catch (err) {
    setSummaryError(getApiErrorState(err, t).banner);
  } finally {
    setCsvBusy(false);
  }
}

/** 決済一覧の新しい順／古い順 */
function useEcReportsListSort(): {
  sort: string;
  dir: string;
  sortProps: AdminListSortProps;
} {
  const [sort, setSort] = useState('id');
  const [dir, setDir] = useState('asc');

  /** 新しい順／古い順を切り替える */
  function onSortChange({
    sort: nextSort,
    dir: nextDir,
  }: {
    sort: string;
    dir: 'asc' | 'desc';
  }) {
    setSort(nextSort);
    setDir(nextDir);
  }

  return {
    sort,
    dir,
    sortProps: {
      sort,
      dir,
      onSort: onSortChange,
    },
  };
}

/** 売上・帳票ページの状態と操作 */
export function useEcReportsPage() {
  const { t, locale, formatDateTime } = useAdminI18n();
  const currencyDisplay = useEcCurrencyDisplay();
  const initial = useMemo(() => defaultReportPeriod(), []);
  const [draftFrom, setDraftFrom] = useState(initial.from);
  const [draftTo, setDraftTo] = useState(initial.to);
  const [appliedFrom, setAppliedFrom] = useState(initial.from);
  const [appliedTo, setAppliedTo] = useState(initial.to);
  const [periodError, setPeriodError] = useState<string | null>(null);
  const [summary, setSummary] = useState<EcSalesReport | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [csvBusy, setCsvBusy] = useState(false);
  const { sort, dir, sortProps } = useEcReportsListSort();

  const listQuery = useMemo(
    () => ({ from: appliedFrom, to: appliedTo, sort, dir }),
    [appliedFrom, appliedTo, dir, sort],
  );
  const list = usePaginatedList<EcReportPaymentRow>({
    path: '/admin/ec/reports/payments',
    query: listQuery,
  });

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      setSummary(await fetchSalesSummary(appliedFrom, appliedTo));
    } catch (err) {
      setSummary(null);
      setSummaryError(getApiErrorState(err, t).banner);
    } finally {
      setSummaryLoading(false);
    }
  }, [appliedFrom, appliedTo, t]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  /** 下書き期間を適用する */
  function applyPeriod() {
    applyDraftPeriod(
      draftFrom,
      draftTo,
      t('ui.ec.reportsPeriodInvalid'),
      setPeriodError,
      setAppliedFrom,
      setAppliedTo,
    );
  }

  /** 印刷ダイアログを開く */
  function handlePrint() {
    window.print();
  }

  /** 集計＋全ページ決済を CSV にする */
  async function handleCsvDownload() {
    await runCsvExport(
      summary,
      csvBusy,
      appliedFrom,
      appliedTo,
      list.perPage,
      sort,
      dir,
      t,
      currencyDisplay,
      setCsvBusy,
      setSummaryError,
    );
  }

  return {
    t,
    locale,
    formatDateTime,
    draftFrom,
    draftTo,
    setDraftFrom,
    setDraftTo,
    periodError,
    summary,
    summaryError,
    summaryLoading,
    csvBusy,
    list,
    sort: sortProps,
    applyPeriod,
    handlePrint,
    handleCsvDownload,
  };
}
