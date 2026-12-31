import type { AdminTranslateFn } from '@/lib/adminI18nHelpers';
import {
  formatEcCurrencyAmount,
  type EcCurrencyDisplay,
} from '@/lib/ecCurrency';
import { match } from 'ts-pattern';

/** 管理注文の状態キー */
export const EC_ORDER_STATUSES = [
  'pending_payment',
  'paid',
  'preparing',
  'shipped',
  'received',
  'cancelled',
] as const;

/** 管理注文の状態 */
export type EcOrderStatus = (typeof EC_ORDER_STATUSES)[number];

/** 異常系の詳細（cancelled 時） */
export type EcOrderStatusDetail = 'payment_failed' | 'admin_stopped';

/** 決済手段 */
export type EcPaymentMethod =
  | 'bank_transfer'
  | 'card'
  | 'paypal'
  | 'apple_pay'
  | 'google_pay'
  | 'amazon_pay'
  | 'alipay'
  | 'wechat_pay'
  | 'paypay';

/** 決済記録の状態 */
export type EcPaymentStatus = 'pending' | 'succeeded' | 'failed';

/**
 * いまの状態から許可された次状態（順送りのみ。cancelled は含めない）
 *
 * @param status 現在の状態
 */
export function nextEcOrderStatuses(status: EcOrderStatus): EcOrderStatus[] {
  return match(status)
    .with('pending_payment', () => ['paid' as const])
    .with('paid', () => ['preparing' as const])
    .with('preparing', () => ['shipped' as const])
    .with('shipped', () => ['received' as const])
    .with('received', () => [])
    .with('cancelled', () => [])
    .exhaustive();
}

/**
 * 管理キャンセル UI を出すか（`pending_payment` のみ）
 *
 * @param status 現在の状態
 */
export function canCancelEcOrderByAdmin(status: EcOrderStatus): boolean {
  return status === 'pending_payment';
}

/**
 * 領収を出せる注文状態か（支払済み以降）
 */
export function canIssueEcOrderReceipt(status: EcOrderStatus): boolean {
  return match(status)
    .with('paid', 'preparing', 'shipped', 'received', () => true)
    .with('pending_payment', 'cancelled', () => false)
    .exhaustive();
}

/**
 * 注文状態の表示ラベル
 *
 * @param t      管理翻訳
 * @param status 状態キー
 */
export function ecOrderStatusLabel(
  t: AdminTranslateFn,
  status: EcOrderStatus,
): string {
  return t(`ui.ec.orderStatus.${status}`);
}

/**
 * 異常系詳細の表示ラベル
 *
 * @param t      管理翻訳
 * @param detail 詳細キー
 */
export function ecOrderStatusDetailLabel(
  t: AdminTranslateFn,
  detail: EcOrderStatusDetail,
): string {
  return t(`ui.ec.orderStatusDetail.${detail}`);
}

/**
 * 遷移ボタンの表示ラベル
 *
 * @param t      管理翻訳
 * @param target 遷移先
 */
export function ecOrderTransitionLabel(
  t: AdminTranslateFn,
  target: EcOrderStatus,
): string {
  return t(`ui.ec.orderTransition.${target}`);
}

/**
 * 決済手段の表示ラベル
 *
 * @param t      管理翻訳
 * @param method 手段キー
 */
export function ecPaymentMethodLabel(
  t: AdminTranslateFn,
  method: string,
): string {
  const key = `ui.ec.paymentMethod.${method}`;
  const label = t(key);

  return label === key ? method : label;
}

/**
 * 決済状態の表示ラベル
 *
 * @param t      管理翻訳
 * @param status 状態キー
 */
export function ecPaymentStatusLabel(
  t: AdminTranslateFn,
  status: string,
): string {
  const key = `ui.ec.paymentStatus.${status}`;
  const label = t(key);

  return label === key ? status : label;
}

/**
 * 注文金額を通貨設定どおりに整形する
 *
 * 通貨コードはその注文の値。記号か名称かは現在の設定。
 *
 * @param amount       金額
 * @param currencyCode 通貨コード
 * @param display      記号、名称、または未設定
 */
export function formatEcOrderAmount(
  amount: number,
  currencyCode: string,
  display: EcCurrencyDisplay = null,
): string {
  return formatEcCurrencyAmount(amount, currencyCode, display);
}
