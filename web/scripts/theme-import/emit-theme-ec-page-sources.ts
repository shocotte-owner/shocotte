/**
 * EC ページ部品の TSX / index 断片を生成する
 */
import { match } from 'ts-pattern';
import { getThemePartById } from './catalog';
import {
  EC_THEME_PART_IDS,
  ecPageExportNameFromSlug,
  ecPagesPackageKey,
  isEcViewThemePartId,
  type EcThemePartId,
} from './catalog-ec-parts';
import { buildThemePageI18nPreamble } from './emit-theme-i18n-preamble';
import { indentJsxBody } from './emit-theme-indent';
import {
  nextLinkImportLine,
  publicHrefImportLine,
  publicPaginationImportLine,
} from './emit-theme-js-imports';

/**
 * formatPublicEcPrice を使う JSX なら import 行を返す
 *
 * @param jsx 変換済み JSX
 */
function formatPublicEcPriceImportLine(jsx: string): string {
  if (!usesPublicEcPrice(jsx)) {
    return '';
  }
  const stack = jsx.includes('PublicEcPriceStack')
    ? `import { PublicEcPriceStack } from '@/components/site/PublicEcPriceStack';\nimport { publicEcProductPrices } from '@/lib/ecProducts';\n`
    : '';
  const formatted =
    jsx.includes('formatPublicEcPrice(') || jsx.includes('priceLabel')
      ? `import { formatPublicEcPrice } from '@/lib/ecProducts';\n`
      : '';

  return `${stack}${formatted}import { fetchPublicEcCurrencyFormat } from '@/lib/ecCurrencyServer';\n`;
}

/**
 * 価格表示を出す JSX か
 *
 * @param jsx 変換済み JSX
 */
function usesPublicEcPrice(jsx: string): boolean {
  return (
    jsx.includes('formatPublicEcPrice(') ||
    jsx.includes('priceLabel') ||
    jsx.includes('PublicEcPriceStack')
  );
}

/**
 * 価格表示を使うページで通貨設定を読む
 *
 * @param jsx 変換済み JSX
 */
function ecCurrencySetupLine(jsx: string): string {
  return usesPublicEcPrice(jsx)
    ? '  const ecCurrency = await fetchPublicEcCurrencyFormat();\n'
    : '';
}

/**
 * EcAddToCartClient を使う JSX なら import 行を返す
 *
 * @param jsx 変換済み JSX
 */
function ecAddToCartImportLine(jsx: string): string {
  return jsx.includes('EcAddToCartClient')
    ? `import { EcAddToCartClient } from '@/components/site/EcAddToCartClient';\n`
    : '';
}

/**
 * PublicEcProductCarousel を使う JSX なら import 行を返す
 *
 * @param jsx 変換済み JSX
 */
function publicEcProductCarouselImportLine(jsx: string): string {
  return jsx.includes('PublicEcProductCarousel')
    ? `import { PublicEcProductCarousel } from '@/components/site/PublicEcProductCarousel';\n`
    : '';
}

/**
 * PublicEcCampaignBanner を使う JSX なら import 行を返す
 *
 * @param jsx 変換済み JSX
 */
function publicEcCampaignBannerImportLine(jsx: string): string {
  return jsx.includes('PublicEcCampaignBanner')
    ? `import { PublicEcCampaignBanner } from '@/components/site/PublicEcCampaignBanner';\n`
    : '';
}

/**
 * EC view 内側コンポーネントの import 行
 *
 * @param partId EC 部品 ID
 */
function ecViewInnerImportLine(partId: EcThemePartId): string {
  return match(partId)
    .with(
      'page.ec-cart',
      () => "import { EcCartPage } from '@/modules/ec/EcCartPage';\n",
    )
    .with(
      'page.ec-checkout',
      () => "import { EcCheckoutPage } from '@/modules/ec/EcCheckoutPage';\n",
    )
    .with(
      'page.ec-order-complete',
      () =>
        "import { EcOrderCompleteView } from '@/modules/ec/EcOrderCompleteView';\n",
    )
    .with(
      'page.ec-order-history',
      () =>
        "import { EcOrderHistoryView } from '@/modules/ec/EcOrderHistoryView';\n",
    )
    .with(
      'page.ec-order-detail',
      () =>
        "import { EcMemberOrderDetailView } from '@/modules/ec/EcMemberOrderDetailView';\n",
    )
    .with('page.ec-product-list', () => '')
    .with('page.ec-product-detail', () => '')
    .exhaustive();
}

/**
 * EC ページの JSDoc 説明
 *
 * @param partId EC 部品 ID
 */
function ecPageDocLabel(partId: EcThemePartId): string {
  return match(partId)
    .with('page.ec-product-list', () => '商品カタログ一覧ページ')
    .with('page.ec-product-detail', () => '商品詳細ページ')
    .with('page.ec-cart', () => 'カートページ')
    .with('page.ec-checkout', () => 'チェックアウトページ')
    .with('page.ec-order-complete', () => '注文完了ページ')
    .with('page.ec-order-history', () => '会員注文一覧ページ')
    .with('page.ec-order-detail', () => '会員注文詳細ページ')
    .exhaustive();
}

/**
 * 商品一覧の listPath／listBackHref import と setup
 *
 * @param jsxBody 変換済み JSX
 */
function ecProductListPathPreamble(jsxBody: string): {
  imports: string;
  setup: string;
} {
  const usesListPath = jsxBody.includes('listPath');
  const usesListBack = jsxBody.includes('listBackHref');
  const listBackNames: string[] = [];
  if (usesListBack) {
    listBackNames.push('listHrefForBack');
  }
  if (jsxBody.includes('detailHrefWithListBack(')) {
    listBackNames.push('detailHrefWithListBack');
  }

  const imports = [
    usesListPath
      ? `import { shopCatalogListPath } from '@/modules/ec/EcProductCatalogSearchForm';\n`
      : '',
    listBackNames.length > 0
      ? `import { ${listBackNames.join(', ')} } from '@/lib/listBackNav';\n`
      : '',
  ].join('');

  const setup = [
    usesListPath ? `  const listPath = shopCatalogListPath(q);\n` : '',
    usesListBack
      ? `  const listBackHref = listHrefForBack(listPath, products.currentPage);\n`
      : '',
  ].join('');

  return { imports, setup };
}

/**
 * 商品一覧ページの TSX を生成する
 *
 * @param slug テーマ slug
 * @param jsxBody 変換済み JSX
 */
function buildEcProductListPageSource(slug: string, jsxBody: string): string {
  const exportName = ecPageExportNameFromSlug(slug, 'page.ec-product-list');
  const i18n = buildThemePageI18nPreamble(jsxBody, slug);
  const usesEyebrow = jsxBody.includes('{eyebrow}');
  const usesIntro = jsxBody.includes('introBodyHtml');
  const propsLines = [
    '  products,',
    '  q,',
    '  title,',
    ...(usesEyebrow ? ['  eyebrow,'] : []),
    ...(usesIntro ? ['  introHtml,'] : []),
  ];

  const introSetup = usesIntro
    ? `  const introBodyHtml = introHtml ? await sanitizeHtml(introHtml) : '';\n`
    : '';
  const sanitizeImport = usesIntro
    ? `import { sanitizeHtml } from '@/lib/html';\n`
    : '';
  const listPath = ecProductListPathPreamble(jsxBody);

  return `${publicEcCampaignBannerImportLine(jsxBody)}${formatPublicEcPriceImportLine(jsxBody)}${publicHrefImportLine(jsxBody)}${publicPaginationImportLine(jsxBody)}${nextLinkImportLine(jsxBody)}${listPath.imports}${sanitizeImport}${i18n.imports}import type { EcProductListPageProps } from '@/themes/_shared/contracts';

/** ${slug} テーマの${ecPageDocLabel('page.ec-product-list')} */
export async function ${exportName}({
${propsLines.join('\n')}
}: EcProductListPageProps) {
${i18n.setup}${ecCurrencySetupLine(jsxBody)}${listPath.setup}${introSetup}  return (
${indentJsxBody(jsxBody, 4)}
  );
}
`;
}

/**
 * 商品詳細ページの TSX を生成する
 *
 * @param slug テーマ slug
 * @param jsxBody 変換済み JSX
 */
function buildEcProductDetailPageSource(slug: string, jsxBody: string): string {
  const exportName = ecPageExportNameFromSlug(slug, 'page.ec-product-detail');
  const i18n = buildThemePageI18nPreamble(jsxBody, slug);
  const usesDescription = jsxBody.includes('descriptionHtml');
  const sanitizeImport = usesDescription
    ? `import { sanitizeHtml } from '@/lib/html';\n`
    : '';
  const priceImport = formatPublicEcPriceImportLine(jsxBody);

  let setup = `${i18n.setup}${ecCurrencySetupLine(jsxBody)}`;
  if (jsxBody.includes('priceLabel')) {
    setup +=
      '  const priceLabel = formatPublicEcPrice(product.price, publicI18n.locale, ecCurrency);\n';
  }
  if (usesDescription) {
    setup +=
      "  const descriptionHtml = product.description\n    ? await sanitizeHtml(product.description)\n    : '';\n";
  }

  const needsI18nForPrice =
    jsxBody.includes('priceLabel') && i18n.setup.length === 0;
  const priceI18nImports = needsI18nForPrice
    ? `import { fetchPublicI18n } from '@/lib/publicI18nServer';\n`
    : '';
  const priceI18nSetup = needsI18nForPrice
    ? `  const publicI18n = await fetchPublicI18n();\n`
    : '';

  const usesBack = jsxBody.includes('backHref');
  const props = usesBack ? '{ product, backHref }' : '{ product }';

  return `${ecAddToCartImportLine(jsxBody)}${publicEcProductCarouselImportLine(jsxBody)}${priceImport}${publicHrefImportLine(jsxBody)}${nextLinkImportLine(jsxBody)}${sanitizeImport}${priceI18nImports}${i18n.imports}import type { EcProductDetailPageProps } from '@/themes/_shared/contracts';

/** ${slug} テーマの${ecPageDocLabel('page.ec-product-detail')} */
export async function ${exportName}(${props}: EcProductDetailPageProps) {
${priceI18nSetup}${setup}  return (
${indentJsxBody(jsxBody, 4)}
  );
}
`;
}

/**
 * EC view ページが props ですでに持つ i18n 束縛
 *
 * @param partId EC view 部品 ID
 */
function ecViewProvidedI18nBindings(partId: EcThemePartId): readonly string[] {
  return match(partId)
    .with(
      'page.ec-order-complete',
      () => ['publicI18n', 't', 'locale'] as const,
    )
    .with('page.ec-order-history', () => ['publicI18n', 't', 'locale'] as const)
    .with('page.ec-order-detail', () => ['publicI18n', 't', 'locale'] as const)
    .with('page.ec-cart', () => [] as const)
    .with('page.ec-checkout', () => [] as const)
    .with('page.ec-product-list', () => [] as const)
    .with('page.ec-product-detail', () => [] as const)
    .exhaustive();
}

/**
 * EC view 系ページの TSX を生成する
 *
 * @param slug テーマ slug
 * @param partId EC view 部品 ID
 * @param jsxBody 変換済み JSX
 */
function buildEcViewPageSource(
  slug: string,
  partId: EcThemePartId,
  jsxBody: string,
): string {
  const exportName = ecPageExportNameFromSlug(slug, partId);
  const i18n = buildThemePageI18nPreamble(jsxBody, slug, {
    providedBindings: ecViewProvidedI18nBindings(partId),
  });
  const propsType = match(partId)
    .with('page.ec-cart', () => 'EcCartPageProps')
    .with('page.ec-checkout', () => 'EcCheckoutPageProps')
    .with('page.ec-order-complete', () => 'EcOrderCompletePageProps')
    .with('page.ec-order-history', () => 'EcOrderHistoryPageProps')
    .with('page.ec-order-detail', () => 'EcOrderDetailPageProps')
    .otherwise(() => {
      throw new Error(`not a view part: ${partId}`);
    });
  const propsDestructure = match(partId)
    .with('page.ec-cart', () => '{ cart }')
    .with('page.ec-checkout', () => '{ checkout }')
    .with(
      'page.ec-order-complete',
      () =>
        '{ order, locale, t, publicI18n, memberLoggedIn, showGuestRegister }',
    )
    .with('page.ec-order-history', () => '{ orders, locale, t, publicI18n }')
    .with('page.ec-order-detail', () => '{ order, locale, t, publicI18n }')
    .otherwise(() => {
      throw new Error(`not a view part: ${partId}`);
    });
  const asyncKeyword = i18n.async ? 'async ' : '';

  return `${ecViewInnerImportLine(partId)}${publicHrefImportLine(jsxBody)}${nextLinkImportLine(jsxBody)}${i18n.imports}import type { ${propsType} } from '@/themes/_shared/contracts';

/** ${slug} テーマの${ecPageDocLabel(partId)} */
export ${asyncKeyword}function ${exportName}(${propsDestructure}: ${propsType}) {
${i18n.setup}  return (
${indentJsxBody(jsxBody, 4)}
  );
}
`;
}

/**
 * EC ページ TSX ソースを生成する
 *
 * @param slug テーマ slug
 * @param partId EC 部品 ID
 * @param jsxBody 変換済み JSX
 */
export function buildEcPageSource(
  slug: string,
  partId: EcThemePartId,
  jsxBody: string,
): string {
  return match(partId)
    .with('page.ec-product-list', () =>
      buildEcProductListPageSource(slug, jsxBody),
    )
    .with('page.ec-product-detail', () =>
      buildEcProductDetailPageSource(slug, jsxBody),
    )
    .otherwise((id) => {
      if (!isEcViewThemePartId(id)) {
        throw new Error(`unknown EC part: ${id}`);
      }

      return buildEcViewPageSource(slug, id, jsxBody);
    });
}

/** index.ts へ足す EC ページ断片 */
export interface EcPagesIndexFragments {
  imports: string[];
  themeEntry: string | null;
}

/**
 * 提供された EC 部品から index.ts の import / ecPages を組み立てる
 *
 * @param slug テーマ slug
 * @param convertedParts 変換済み部品（EC キーのみ見る）
 */
export function buildEcPagesIndexFragments(
  slug: string,
  convertedParts: Partial<Record<EcThemePartId, unknown>>,
): EcPagesIndexFragments {
  const imports: string[] = [];
  const entries: string[] = [];

  for (const partId of EC_THEME_PART_IDS) {
    if (convertedParts[partId] === undefined) {
      continue;
    }

    const exportName = ecPageExportNameFromSlug(slug, partId);
    const outputPath = getThemePartById(partId).outputPath.replace(
      /\.tsx$/,
      '',
    );
    imports.push(`import { ${exportName} } from './${outputPath}';`);
    entries.push(`${ecPagesPackageKey(partId)}: ${exportName}`);
  }

  if (entries.length === 0) {
    return { imports: [], themeEntry: null };
  }

  return {
    imports,
    themeEntry: `ecPages: {\n    ${entries.join(',\n    ')}\n  }`,
  };
}
