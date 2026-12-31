import { EcCartPage } from '@/modules/ec/EcCartPage';
import { EcCheckoutPage } from '@/modules/ec/EcCheckoutPage';
import { EcMemberOrderDetailView } from '@/modules/ec/EcMemberOrderDetailView';
import { EcOrderCompleteView } from '@/modules/ec/EcOrderCompleteView';
import { EcOrderHistoryView } from '@/modules/ec/EcOrderHistoryView';
import { EcProductDetailPage } from '@/modules/ec/EcProductDetailPage';
import { EcProductListPage } from '@/modules/ec/EcProductListPage';
import type { ThemeEcPages } from '@/themes/_shared/contracts';

/** テーマ未指定時の EC 公開ページフォールバック（製品既定） */
export const defaultEcPages: ThemeEcPages = {
  productList: EcProductListPage,
  productDetail: EcProductDetailPage,
  cart: EcCartPage,
  checkout: EcCheckoutPage,
  orderComplete: EcOrderCompleteView,
  orderHistory: EcOrderHistoryView,
  orderDetail: EcMemberOrderDetailView,
};
