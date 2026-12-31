/**
 * EC 公開ページ部品（任意。会員部品と同型）
 */
import { match } from 'ts-pattern';
import { THEME_PRODUCTS_LIST_MAP_FALLBACK_JSX } from './catalog-list-map-snippets';
import type { ThemePartSlotDefinition } from './catalog-part-slots';
import { pascalCaseFromSlug } from './catalog-slug';

/** EC ページ部品 ID */
export type EcThemePartId =
  | 'page.ec-product-list'
  | 'page.ec-product-detail'
  | 'page.ec-cart'
  | 'page.ec-checkout'
  | 'page.ec-order-complete'
  | 'page.ec-order-history'
  | 'page.ec-order-detail';

/** EC 部品のカタログ順 */
export const EC_THEME_PART_IDS: readonly EcThemePartId[] = [
  'page.ec-product-list',
  'page.ec-product-detail',
  'page.ec-cart',
  'page.ec-checkout',
  'page.ec-order-complete',
  'page.ec-order-history',
  'page.ec-order-detail',
];

/** view 差し込みスロット ID（form ラッパー禁止の対象） */
export const EC_VIEW_SLOT_IDS = [
  'ec-cart-view',
  'ec-checkout-view',
  'ec-order-complete-view',
  'ec-order-history-view',
  'ec-order-detail-view',
] as const;

/** EC 部品向けの共通 HTML 制約 */
export const PAGE_EC_HTML_CONSTRAINTS = [
  '任意部品。無くても取込は成功し、公開では製品既定の EC ページになる',
  '部品 HTML にカート API・在庫判定・決済口・注文状態マシンを書かない',
  'view スロットの内側にログインセッション判定やゲスト可非の分岐を焼かない（製品側）',
  'page.home の html／articles 枠に EC カタログを混ぜない',
] as const;

/** EC view の見出し・リード・戻りリンクを製品 t() に載せる制約文 */
export const EC_VIEW_CHROME_I18N_CONSTRAINT =
  '見出し・リード・戻りリンクの見える文言は製品の主言語（ja）と完全一致させる。取込が t() に写す。言い換えの直書きは拒否する。テーマ固有の短いラベルだけ data-shocotte-i18n-key を付け、そのキーは strings に製品同梱 locale をすべて載せる';

/** view 系部品の追加制約 */
export const PAGE_EC_VIEW_HTML_CONSTRAINTS = [
  '見出しとラッパー class は部品 HTML に書く。view スロットのラッパーは <div>（<form> 禁止。内側の製品コンポーネントがフォームを持つ）',
  'view スロットは空でよい。中身は製品コンポーネントが入る',
  EC_VIEW_CHROME_I18N_CONSTRAINT,
] as const;

/** 商品一覧・詳細向けの追加制約 */
export const PAGE_EC_CATALOG_HTML_CONSTRAINTS = [
  '商品名・価格・在庫を静的なデモ文だけで完成形にしない（差し込みスロットへ渡す。見た目 class は残す）',
  '商品画像は object-cover 等で切り捨てない（全体表示。object-contain 相当）。一覧は主画像サムネ領域必須（未設定は空枠）',
] as const;

/**
 * EC view スロット定義を返す
 *
 * @param slotId スロット ID
 * @param description 説明
 * @param jsxExpression 差し込む既存コンポーネント
 */
function ecViewSlots(
  slotId: (typeof EC_VIEW_SLOT_IDS)[number],
  description: string,
  jsxExpression: string,
): ThemePartSlotDefinition[] {
  return [
    {
      id: slotId,
      description,
      expansion: 'dynamic-inner',
      jsxExpression,
      requiredInInput: true,
    },
  ];
}

/** page.ec-product-list スロット */
export const PAGE_EC_PRODUCT_LIST_SLOTS: ThemePartSlotDefinition[] = [
  {
    id: 'page-eyebrow',
    description: '商品一覧のタイトル上ラベル（任意。空は非表示）',
    expansion: 'dynamic-inner',
    jsxExpression: '{eyebrow}',
    requiredInInput: false,
    omitWhenExpression: 'eyebrow',
  },
  {
    id: 'page-title',
    description: '商品一覧の見出し',
    expansion: 'dynamic-inner',
    jsxExpression: '{title}',
    requiredInInput: false,
  },
  {
    id: 'page-intro',
    description: '商品一覧の intro（sanitizeHtml 済み introBodyHtml）',
    expansion: 'html-body',
    jsxExpression: 'introBodyHtml',
    requiredInInput: false,
  },
  {
    id: 'campaign-banner',
    description:
      'キャンペーンバナー（任意。デザイン考慮。出す枠だけ置く。画像と文言はキャンペーン設定。期間内だけ出す。期間外と中身が空のときは枠を出さない。見た目 class は部品 HTML。文面と画像 URL は焼かない）',
    expansion: 'dynamic-inner',
    jsxExpression: '',
    requiredInInput: false,
  },
  {
    id: 'products',
    description:
      '商品一覧（products.data を map。各行に主画像サムネ必須・未設定は空枠・全体表示）',
    expansion: 'list-map',
    jsxExpression: THEME_PRODUCTS_LIST_MAP_FALLBACK_JSX,
    requiredInInput: true,
  },
  {
    id: 'pagination',
    description:
      'ページ送り（必須。見た目 class は部品 HTML。中身は製品 PublicPagination。lastPage が 1 以下なら非表示）',
    expansion: 'dynamic-inner',
    jsxExpression:
      '<PublicPagination listPath={listPath} paginator={products} locale={publicI18n} t={t} />',
    requiredInInput: true,
  },
];

/** page.ec-product-detail スロット */
export const PAGE_EC_PRODUCT_DETAIL_SLOTS: ThemePartSlotDefinition[] = [
  {
    id: 'product-title',
    description: '商品名見出し',
    expansion: 'dynamic-inner',
    jsxExpression: '{product.name}',
    requiredInInput: true,
  },
  {
    id: 'product-price',
    description: '表示用価格（元価格・キャンペーン価格・割引価格）',
    expansion: 'dynamic-inner',
    jsxExpression:
      '{<PublicEcPriceStack {...publicEcProductPrices(product)} currency={ecCurrency} t={t} />}',
    requiredInInput: true,
  },
  {
    id: 'product-body',
    description: '商品説明（任意。sanitizeHtml 済み descriptionHtml）',
    expansion: 'html-body',
    jsxExpression: 'descriptionHtml',
    requiredInInput: false,
  },
  {
    id: 'product-media',
    description:
      '商品画像（任意。0〜3・全体表示・alt＝商品名。空は非表示。通常は img。デザイン考慮: 未指定は mediaUrls を枠へ順に全部出す。並びとはみ出しは親の class。data-shocotte-product-media="carousel" のときだけカルーセル（1枚を <> で送る。枠の見た目は class。枚の切り替えは製品））',
    expansion: 'dynamic-inner',
    jsxExpression: '',
    requiredInInput: false,
  },
  {
    id: 'add-to-cart',
    description: 'カート追加 UI（製品 EcAddToCartClient）',
    expansion: 'dynamic-inner',
    jsxExpression:
      '<EcAddToCartClient productId={product.id} maxQuantity={product.purchaseQuantityCap} />',
    requiredInInput: true,
  },
];

/** EC ページ部品カタログ */
export const EC_THEME_PART_CATALOG = [
  {
    id: 'page.ec-product-list' as const,
    inputFileName: 'page.ec-product-list.html',
    outputPath: 'pages/EcProductListPage.tsx',
    exportNameSuffix: 'EcProductListPage' as const,
    slots: PAGE_EC_PRODUCT_LIST_SLOTS,
    htmlConstraints: [
      ...PAGE_EC_HTML_CONSTRAINTS,
      ...PAGE_EC_CATALOG_HTML_CONSTRAINTS,
    ],
  },
  {
    id: 'page.ec-product-detail' as const,
    inputFileName: 'page.ec-product-detail.html',
    outputPath: 'pages/EcProductDetailPage.tsx',
    exportNameSuffix: 'EcProductDetailPage' as const,
    slots: PAGE_EC_PRODUCT_DETAIL_SLOTS,
    htmlConstraints: [
      ...PAGE_EC_HTML_CONSTRAINTS,
      ...PAGE_EC_CATALOG_HTML_CONSTRAINTS,
    ],
  },
  {
    id: 'page.ec-cart' as const,
    inputFileName: 'page.ec-cart.html',
    outputPath: 'pages/EcCartPage.tsx',
    exportNameSuffix: 'EcCartPage' as const,
    slots: ecViewSlots(
      'ec-cart-view',
      'カート view の差し込み位置。内側は製品 EcCartPage（hideChrome。見出しとラッパーは部品 HTML）',
      '<EcCartPage cart={cart} hideChrome />',
    ),
    htmlConstraints: [
      ...PAGE_EC_HTML_CONSTRAINTS,
      ...PAGE_EC_VIEW_HTML_CONSTRAINTS,
    ],
  },
  {
    id: 'page.ec-checkout' as const,
    inputFileName: 'page.ec-checkout.html',
    outputPath: 'pages/EcCheckoutPage.tsx',
    exportNameSuffix: 'EcCheckoutPage' as const,
    slots: ecViewSlots(
      'ec-checkout-view',
      'チェックアウト view の差し込み位置。内側は製品 EcCheckoutPage（hideChrome。見出しとラッパーは部品 HTML）',
      '<EcCheckoutPage checkout={checkout} hideChrome />',
    ),
    htmlConstraints: [
      ...PAGE_EC_HTML_CONSTRAINTS,
      ...PAGE_EC_VIEW_HTML_CONSTRAINTS,
    ],
  },
  {
    id: 'page.ec-order-complete' as const,
    inputFileName: 'page.ec-order-complete.html',
    outputPath: 'pages/EcOrderCompletePage.tsx',
    exportNameSuffix: 'EcOrderCompletePage' as const,
    slots: ecViewSlots(
      'ec-order-complete-view',
      '注文完了 view の差し込み位置。内側は製品 EcOrderCompleteView（hideChrome。見出しとラッパーは部品 HTML）',
      '<EcOrderCompleteView order={order} locale={locale} t={t} publicI18n={publicI18n} memberLoggedIn={memberLoggedIn} showGuestRegister={showGuestRegister} hideChrome />',
    ),
    htmlConstraints: [
      ...PAGE_EC_HTML_CONSTRAINTS,
      ...PAGE_EC_VIEW_HTML_CONSTRAINTS,
    ],
  },
  {
    id: 'page.ec-order-history' as const,
    inputFileName: 'page.ec-order-history.html',
    outputPath: 'pages/EcOrderHistoryPage.tsx',
    exportNameSuffix: 'EcOrderHistoryPage' as const,
    slots: ecViewSlots(
      'ec-order-history-view',
      '会員注文一覧 view の差し込み位置。内側は製品 EcOrderHistoryView（hideChrome。見出しとラッパーは部品 HTML）',
      '<EcOrderHistoryView orders={orders} locale={locale} t={t} publicI18n={publicI18n} hideChrome />',
    ),
    htmlConstraints: [
      ...PAGE_EC_HTML_CONSTRAINTS,
      ...PAGE_EC_VIEW_HTML_CONSTRAINTS,
    ],
  },
  {
    id: 'page.ec-order-detail' as const,
    inputFileName: 'page.ec-order-detail.html',
    outputPath: 'pages/EcOrderDetailPage.tsx',
    exportNameSuffix: 'EcOrderDetailPage' as const,
    slots: ecViewSlots(
      'ec-order-detail-view',
      '会員注文詳細 view の差し込み位置。内側は製品 EcMemberOrderDetailView（hideChrome。見出しとラッパーは部品 HTML）',
      '<EcMemberOrderDetailView order={order} locale={locale} t={t} publicI18n={publicI18n} hideChrome />',
    ),
    htmlConstraints: [
      ...PAGE_EC_HTML_CONSTRAINTS,
      ...PAGE_EC_VIEW_HTML_CONSTRAINTS,
    ],
  },
];

/**
 * EC ページ部品 ID か
 *
 * @param id 部品 ID
 */
export function isEcThemePartId(id: string): id is EcThemePartId {
  return (EC_THEME_PART_IDS as readonly string[]).includes(id);
}

/**
 * EC view 差し込み部品か（カート〜注文詳細）
 *
 * @param id 部品 ID
 */
export function isEcViewThemePartId(id: string): boolean {
  return match(id as EcThemePartId | string)
    .with('page.ec-cart', () => true)
    .with('page.ec-checkout', () => true)
    .with('page.ec-order-complete', () => true)
    .with('page.ec-order-history', () => true)
    .with('page.ec-order-detail', () => true)
    .otherwise(() => false);
}

/**
 * slug から EC ページコンポーネント名を導出する
 *
 * @param slug テーマ slug
 * @param partId EC 部品 ID
 */
export function ecPageExportNameFromSlug(
  slug: string,
  partId: EcThemePartId,
): string {
  const suffix = match(partId)
    .with('page.ec-product-list', () => 'EcProductListPage')
    .with('page.ec-product-detail', () => 'EcProductDetailPage')
    .with('page.ec-cart', () => 'EcCartPage')
    .with('page.ec-checkout', () => 'EcCheckoutPage')
    .with('page.ec-order-complete', () => 'EcOrderCompletePage')
    .with('page.ec-order-history', () => 'EcOrderHistoryPage')
    .with('page.ec-order-detail', () => 'EcOrderDetailPage')
    .exhaustive();

  return `${pascalCaseFromSlug(slug)}${suffix}`;
}

/**
 * ThemePackage.ecPages のキー
 *
 * @param partId EC 部品 ID
 */
export function ecPagesPackageKey(
  partId: EcThemePartId,
):
  | 'productList'
  | 'productDetail'
  | 'cart'
  | 'checkout'
  | 'orderComplete'
  | 'orderHistory'
  | 'orderDetail' {
  return match(partId)
    .with('page.ec-product-list', () => 'productList' as const)
    .with('page.ec-product-detail', () => 'productDetail' as const)
    .with('page.ec-cart', () => 'cart' as const)
    .with('page.ec-checkout', () => 'checkout' as const)
    .with('page.ec-order-complete', () => 'orderComplete' as const)
    .with('page.ec-order-history', () => 'orderHistory' as const)
    .with('page.ec-order-detail', () => 'orderDetail' as const)
    .exhaustive();
}
